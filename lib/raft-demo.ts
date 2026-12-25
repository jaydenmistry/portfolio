import { raftBuild } from '@/lib/raft-build';

/** The state demos/raft/cluster.go sends after every call. */
export type RaftNode = {
  id: number;
  up: boolean;
  /** On the smaller side of a cut network. */
  cut: boolean;
  state: 'follower' | 'pre-candidate' | 'candidate' | 'leader';
  term: number;
  /** The latest value this node has applied, 0 before the first write. */
  value: number;
  log: { index: number; term: number; value: number; committed: boolean }[];
};

export type RaftPacket = {
  id: number;
  from: number;
  to: number;
  kind: 'append' | 'vote' | 'reply';
  entries: number;
  sent: number;
  due: number;
  lost: boolean;
};

export type RaftEvent = {
  id: number;
  kind: 'write' | 'commit' | 'timeout' | 'campaign' | 'elected' | 'stepdown' | 'deposed' | 'crash' | 'restart' | 'cut' | 'heal';
  node: number;
  term: number;
  value: number;
  count: number;
};

export type RaftState = { now: number; waiting: number; nodes: RaftNode[]; packets: RaftPacket[]; events: RaftEvent[] };

/** What each event means, in words. */
export function describeEvent(e: RaftEvent): string {
  const node = `n${e.node}`;
  switch (e.kind) {
    case 'write':
      return e.count
        ? `You wrote x = ${e.value}. There’s no leader right now, so it has to wait.`
        : `You wrote x = ${e.value}, and the leader is copying it to the others.`;
    case 'commit':
      return `x = ${e.value} is committed. ${e.count} of 5 nodes have it saved.`;
    case 'timeout':
      return `${node} hasn’t heard from a leader, so it asks the others if it could win an election.`;
    case 'campaign':
      return `${node} starts an election for term ${e.term}.`;
    case 'elected':
      return `${node} wins with ${e.count} votes and leads term ${e.term}.`;
    case 'stepdown':
      return `${node} can’t reach a majority anymore, so it steps down.`;
    case 'deposed':
      return `${node} learns there’s a newer leader and steps down.`;
    case 'crash':
      return e.count ? `${node} was the leader, and it just crashed.` : `${node} crashed.`;
    case 'restart':
      return `${node} is back, and the leader sends it whatever it missed.`;
    case 'cut':
      return `${node} and n${e.value} are cut off from the other three.`;
    case 'heal':
      return 'The network is back in one piece.';
  }
}

type Call = 'reset' | 'tick' | 'write' | 'crash' | 'restart' | 'isolate' | 'heal';
type RaftWindow = Window & {
  /** From public/raft/wasm_exec.js, which ships with Go. */
  Go?: new () => { importObject: WebAssembly.Imports; run(instance: WebAssembly.Instance): Promise<void> };
  raftDemo?: Record<Call, (arg?: number) => string>;
};

export type Cluster = (call: Call, arg?: number) => RaftState;

// The version is in the URL, so the files can be cached for good (next.config.ts).
const file = (name: string) => `/raft/${name}?v=${raftBuild.version}`;

function loadScript(src: string) {
  return new Promise<void>((resolve, reject) => {
    const script = document.createElement('script');
    script.src = src;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error(`${src} didn’t load`));
    document.head.append(script);
  });
}

async function start(): Promise<Cluster> {
  const w = window as RaftWindow;
  await loadScript(file('wasm_exec.js'));
  if (!w.Go) throw new Error('the Go loader is missing');
  const go = new w.Go();
  const { instance } = await WebAssembly.instantiateStreaming(fetch(file('raft.wasm')), go.importObject);
  // Runs until the page closes. It has set raftDemo by the time this returns.
  void go.run(instance);
  const api = w.raftDemo;
  if (!api) throw new Error('the cluster didn’t start');
  return (call, arg = 0) => JSON.parse(api[call](arg)) as RaftState;
}

let loading: Promise<Cluster> | null = null;

/** Downloads the cluster once. A failed download can be tried again. */
export function loadCluster(): Promise<Cluster> {
  loading ??= start().catch((error: unknown) => {
    loading = null;
    throw error;
  });
  return loading;
}
