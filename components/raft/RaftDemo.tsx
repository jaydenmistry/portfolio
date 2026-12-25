'use client';

import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { AnimatePresence, m } from 'motion/react';
import clsx from 'clsx';
import { PauseIcon, PlayIcon, RestartIcon } from '@/components/icons';
import { describeEvent, loadCluster, type Cluster, type RaftNode, type RaftState } from '@/lib/raft-demo';

/** How long one tick of the cluster's clock lasts. The Go side decides the rest in ticks. */
const TICK_MS = 60;
/** Ticks to run before the first frame, so the first election starts soon after. */
const HEAD_START = 34;

const VIEW = { width: 600, height: 520 };
const NODE_RADIUS = 40;
const SVG = 'http://www.w3.org/2000/svg';

/** Nodes sit on a ring, n1 at the top. Rounded so the server and browser agree. */
const spots = [1, 2, 3, 4, 5].map((id) => {
  const angle = ((id - 1) * 72 - 90) * (Math.PI / 180);
  return { id, x: Math.round(300 + 218 * Math.cos(angle)), y: Math.round(262 + 190 * Math.sin(angle)) };
});
const spot = (id: number) => spots[id - 1];
const pairs = spots.flatMap((a) => spots.filter((b) => b.id > a.id).map((b) => [a, b] as const));

const resting: RaftNode[] = spots.map(({ id }) => ({ id, up: true, cut: false, state: 'follower', term: 0, value: 0, log: [] }));

const roleOf = (n: RaftNode) => {
  if (!n.up) return 'Crashed';
  if (n.state === 'leader') return 'Leader';
  return n.state === 'follower' ? 'Follower' : 'Asking for votes';
};

/** The running leader with the highest term. While the network is cut there can briefly be two. */
const leaderOf = (nodes: RaftNode[]) => nodes.filter((n) => n.up && n.state === 'leader').sort((a, b) => b.term - a.term)[0];

/** Everything but the packets, which are drawn outside React. */
const differs = (a: RaftState, b: RaftState) =>
  a.events.at(-1)?.id !== b.events.at(-1)?.id || JSON.stringify(a.nodes) !== JSON.stringify(b.nodes);

/**
 * Moves the message dots. It runs every frame, so it reuses the circles that
 * are already there instead of going through React.
 */
function drawPackets(layer: SVGGElement, state: RaftState, part: number) {
  let used = 0;
  for (const p of state.packets) {
    const from = spot(p.from);
    const to = spot(p.to);
    const length = Math.hypot(to.x - from.x, to.y - from.y);
    const ux = (to.x - from.x) / length;
    const uy = (to.y - from.y) / length;
    const t = Math.min(1, (state.now + part - p.sent) / (p.due - p.sent));
    const along = NODE_RADIUS + (length - 2 * NODE_RADIUS) * t;
    // Traffic keeps to the right, so requests and replies don't overlap.
    const x = from.x + ux * along - uy * 6;
    const y = from.y + uy * along + ux * 6;
    // A message into a cut network fades out halfway.
    const seen = p.lost ? Math.max(0, 1 - Math.max(0, t - 0.3) * 5) : Math.min(1, t * 8, (1 - t) * 8 + 0.2);

    let dot = layer.children[used++] as SVGCircleElement | undefined;
    if (!dot) {
      dot = document.createElementNS(SVG, 'circle');
      layer.append(dot);
    }
    dot.setAttribute('class', `raft-packet raft-${p.entries > 0 ? 'write' : p.kind}`);
    dot.setAttribute('r', p.entries > 0 ? '8' : p.kind === 'reply' ? '3.5' : '5');
    dot.setAttribute('cx', x.toFixed(1));
    dot.setAttribute('cy', y.toFixed(1));
    dot.setAttribute('opacity', seen.toFixed(2));
  }
  for (; used < layer.children.length; used++) layer.children[used].setAttribute('opacity', '0');
}

/**
 * Five nodes of my key-value store's Raft code, compiled to WebAssembly and
 * running in the page. Nothing downloads until the visitor starts it.
 */
export default function RaftDemo() {
  const [phase, setPhase] = useState<'idle' | 'loading' | 'running' | 'failed'>('idle');
  const [view, setView] = useState<RaftState | null>(null);
  const [paused, setPaused] = useState(false);
  const [onScreen, setOnScreen] = useState(true);
  const [nextValue, setNextValue] = useState(1);
  const cluster = useRef<Cluster | null>(null);
  const latest = useRef<RaftState | null>(null);
  const packets = useRef<SVGGElement>(null);
  const root = useRef<HTMLDivElement>(null);
  const firstControl = useRef<HTMLButtonElement>(null);

  const show = useCallback((state: RaftState) => {
    const before = latest.current;
    latest.current = state;
    if (!before || differs(before, state)) setView(state);
  }, []);

  const begin = useCallback(
    (call: Cluster) => {
      let state = call('reset', Date.now() % 1_000_000);
      for (let i = 0; i < HEAD_START; i++) state = call('tick');
      latest.current = null;
      show(state);
      setNextValue(1);
      setPaused(false);
    },
    [show],
  );

  async function start() {
    setPhase('loading');
    try {
      cluster.current = await loadCluster();
      begin(cluster.current);
      setPhase('running');
    } catch {
      setPhase('failed');
    }
  }

  // The start button is gone once it has done its job, so hand its focus on.
  useEffect(() => {
    if (phase === 'running') firstControl.current?.focus({ preventScroll: true });
  }, [phase]);

  // Don't spend anyone's battery on a cluster they've scrolled past.
  useEffect(() => {
    if (!root.current) return;
    const observer = new IntersectionObserver(([entry]) => setOnScreen(entry.isIntersecting));
    observer.observe(root.current);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const call = cluster.current;
    if (phase !== 'running' || paused || !onScreen || !call) return;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let frame = 0;
    let last = performance.now();
    let due = 0;
    const step = (now: number) => {
      // After a pause such as a hidden tab, pick up where it left off.
      due += Math.min(now - last, 200);
      last = now;
      while (due >= TICK_MS) {
        due -= TICK_MS;
        show(call('tick'));
      }
      if (!still && packets.current && latest.current) drawPackets(packets.current, latest.current, due / TICK_MS);
      frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [phase, paused, onScreen, show]);

  const running = phase === 'running' && view !== null;
  const nodes = view?.nodes ?? resting;
  const leader = running ? leaderOf(nodes) : undefined;
  const isCut = nodes.some((n) => n.cut);
  const down = nodes.filter((n) => !n.up);
  const run = (...args: Parameters<Cluster>) => cluster.current && show(cluster.current(...args));

  function write() {
    run('write', nextValue);
    setNextValue((v) => v + 1);
  }

  return (
    <div ref={root} id="demo" className="grid scroll-mt-20 gap-4 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
      <div className="tile flex flex-col p-4 md:p-6">
        <div className="relative mx-auto w-full max-w-[40rem]" style={{ aspectRatio: `${VIEW.width} / ${VIEW.height}` }}>
          <svg aria-hidden className="absolute inset-0 h-full w-full" viewBox={`0 0 ${VIEW.width} ${VIEW.height}`}>
            {pairs.map(([a, b]) => {
              const apart = nodes[a.id - 1].cut !== nodes[b.id - 1].cut;
              const led = leader && (leader.id === a.id || leader.id === b.id) && !apart;
              return (
                <line
                  key={`${a.id}${b.id}`}
                  x1={a.x}
                  y1={a.y}
                  x2={b.x}
                  y2={b.y}
                  strokeWidth={led ? 2 : 1.5}
                  className={clsx('raft-link', led ? 'stroke-accent/50' : 'stroke-separator', apart && 'opacity-0')}
                />
              );
            })}
            <g ref={packets} />
          </svg>

          {nodes.map((n) => (
            <NodeButton key={n.id} node={n} live={running} onToggle={() => run(n.up ? 'crash' : 'restart', n.id)} />
          ))}

          {running ? null : (
            <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-3 text-center">
              <button type="button" onClick={start} disabled={phase === 'loading'} className="button-filled min-h-12 px-7 text-[1.0625rem] shadow-float">
                {phase === 'loading' ? <span aria-hidden className="spinner" /> : <PlayIcon />}
                {phase === 'loading' ? 'Starting…' : phase === 'failed' ? 'Try again' : 'Start the cluster'}
              </button>
              <p role="status" className="m-0 max-w-[15rem] rounded-card bg-surface px-3 py-1 text-callout text-label-2">
                {phase === 'failed' ? 'It didn’t load. Your browser may be blocking WebAssembly.' : 'It’s a 0.8 MB download.'}
              </p>
            </div>
          )}
        </div>

        {/* On phones the labels under n3 and n4 hang below the drawing. */}
        <ul className="m-0 flex list-none flex-wrap justify-center gap-x-6 gap-y-1.5 p-0 pt-12 text-caption text-label-2 md:pt-4">
          <Key mark={<circle cx="9" cy="9" r="5" className="raft-append" />}>Leader checking in</Key>
          <Key mark={<circle cx="9" cy="9" r="8" className="raft-write" />}>A write</Key>
          <Key mark={<circle cx="9" cy="9" r="5" className="raft-vote" />}>Asking for a vote</Key>
          <Key mark={<circle cx="9" cy="9" r="3.5" className="raft-reply" />}>Reply</Key>
        </ul>
      </div>

      <div className="tile flex flex-col gap-6 p-6 md:p-7">
        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between gap-3">
            <h3 className="m-0 text-headline font-semibold text-label">Controls</h3>
            <div className="-mr-2 flex">
              <IconButton label={paused ? 'Resume' : 'Pause'} disabled={!running} onClick={() => setPaused((p) => !p)}>
                {paused ? <PlayIcon /> : <PauseIcon />}
              </IconButton>
              <IconButton label="Start over" disabled={!running} onClick={() => cluster.current && begin(cluster.current)}>
                <RestartIcon />
              </IconButton>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <button ref={firstControl} type="button" className="button-filled col-span-2 disabled:opacity-40" disabled={!running} onClick={write}>
              Write x = {nextValue}
            </button>
            <button type="button" className="button-tinted whitespace-nowrap px-2 disabled:opacity-40" disabled={!leader} onClick={() => leader && run('crash', leader.id)}>
              Crash the leader
            </button>
            <button
              type="button"
              className="button-tinted whitespace-nowrap px-2 disabled:opacity-40"
              disabled={!running || (!leader && !isCut)}
              onClick={() => run(isCut ? 'heal' : 'isolate')}
            >
              {isCut ? 'Reconnect it' : 'Cut the leader off'}
            </button>
          </div>
          <p className="m-0 text-callout text-label-2">
            {down.length ? (
              <>
                {down.length === 1 ? `n${down[0].id} is down.` : `${down.length} nodes are down.`}{' '}
                <button type="button" className="link" onClick={() => down.forEach((n) => run('restart', n.id))}>
                  Bring {down.length === 1 ? 'it' : 'them'} back
                </button>
              </>
            ) : (
              'You can also click any node to crash it.'
            )}
          </p>
        </div>

        <Feed state={view} />
      </div>

      {running ? <NodeLogs nodes={nodes} /> : null}
    </div>
  );
}

function NodeButton({ node, live, onToggle }: { node: RaftNode; live: boolean; onToggle: () => void }) {
  const { x, y } = spot(node.id);
  const role = roleOf(node);
  const asking = node.up && (node.state === 'candidate' || node.state === 'pre-candidate');
  return (
    <div
      className="absolute z-10 flex w-32 -translate-x-1/2 flex-col items-center"
      style={{ left: `${(x / VIEW.width) * 100}%`, top: `${(y / VIEW.height) * 100}%` }}
    >
      <button
        type="button"
        disabled={!live}
        onClick={onToggle}
        aria-label={`n${node.id}, ${role.toLowerCase()}, x is ${node.value || 'not set'}. ${node.up ? 'Crash it' : 'Restart it'}.`}
        className={clsx(
          'raft-node press -mt-7 flex h-14 w-14 items-center justify-center rounded-full text-headline font-semibold md:-mt-9 md:h-[4.5rem] md:w-[4.5rem]',
          !node.up && 'border-2 border-dashed border-separator bg-surface text-label-2',
          node.up && node.state === 'leader' && 'bg-accent-fill text-white',
          node.up && node.state !== 'leader' && 'bg-elevated text-label shadow-[inset_0_0_0_1.5px_rgb(var(--separator))]',
          asking && 'is-asking',
        )}
      >
        n{node.id}
      </button>
      <span aria-hidden className="mt-1 rounded-full bg-surface px-2 text-caption font-medium text-label">
        {role}
      </span>
      <span aria-hidden className="rounded-full bg-surface px-2 text-caption text-label-2">
        {node.cut ? 'cut off' : node.value ? `x = ${node.value}` : live ? 'x not set' : ' '}
      </span>
    </div>
  );
}

function IconButton({ label, disabled, onClick, children }: { label: string; disabled: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" aria-label={label} title={label} disabled={disabled} onClick={onClick} className="press flex h-11 w-11 items-center justify-center rounded-full text-label disabled:opacity-40">
      {children}
    </button>
  );
}

function Key({ mark, children }: { mark: ReactNode; children: ReactNode }) {
  return (
    <li className="flex items-center gap-2">
      <svg aria-hidden width="18" height="18" viewBox="0 0 18 18">
        {mark}
      </svg>
      {children}
    </li>
  );
}

/** What just happened, newest first. */
function Feed({ state }: { state: RaftState | null }) {
  const events = state ? state.events.slice(-6).reverse() : [];
  return (
    <div className="flex min-h-[17rem] flex-col gap-3 border-t border-separator pt-5">
      <h3 className="m-0 text-callout font-medium text-label-2">What’s happening</h3>
      <div role="log" aria-live="polite" aria-label="What’s happening">
        {events.length ? (
          <ol className="m-0 flex list-none flex-col gap-2.5 p-0">
            <AnimatePresence initial={false} mode="popLayout">
              {events.map((e, i) => (
                <m.li
                  key={e.id}
                  layout="position"
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className={clsx('text-pretty text-callout', i === 0 ? 'text-label' : 'text-label-2')}
                >
                  {describeEvent(e)}
                </m.li>
              ))}
            </AnimatePresence>
          </ol>
        ) : (
          <p className="m-0 text-callout text-label-2">Nothing yet. Start the cluster, and it’ll elect a leader in a few seconds.</p>
        )}
      </div>
    </div>
  );
}

/** Each node's copy of the log, so you can see one fall behind and catch up. */
function NodeLogs({ nodes }: { nodes: RaftNode[] }) {
  return (
    <div className="tile flex flex-col gap-4 p-6 md:p-7 lg:col-span-2">
      <div className="flex flex-col gap-1 md:flex-row md:items-baseline md:justify-between md:gap-6">
        <h3 className="m-0 text-headline font-semibold text-label">What each node has saved</h3>
        <p className="m-0 text-callout text-label-2">A solid box is committed. A dashed one is still waiting for a majority.</p>
      </div>
      <ul className="m-0 flex list-none flex-col gap-2 p-0">
        {nodes.map((n) => (
          <li key={n.id} className="flex min-h-10 items-center gap-3">
            <span className="w-8 shrink-0 text-callout font-semibold text-label">n{n.id}</span>
            {n.log.length ? (
              <ol className="m-0 flex list-none gap-1.5 overflow-hidden p-0">
                {n.log.map((entry) => (
                  <li
                    key={`${entry.index}-${entry.term}`}
                    aria-label={`x = ${entry.value}, ${entry.committed ? 'committed' : 'waiting'}`}
                    className={clsx(
                      'raft-entry flex h-9 min-w-9 items-center justify-center rounded-[0.625rem] px-2 text-callout tabular-nums',
                      // A crashed node keeps its log, but it goes grey until the node is back.
                      !n.up && (entry.committed ? 'bg-fill text-label' : 'border-2 border-dashed border-separator text-label'),
                      n.up && (entry.committed ? 'bg-accent-fill text-white' : 'border-2 border-dashed border-accent text-label'),
                    )}
                  >
                    {entry.value}
                  </li>
                ))}
              </ol>
            ) : (
              <span className="text-callout text-label-2">Empty</span>
            )}
            {n.up ? null : <span className="text-callout text-label-2">Down, but its disk is safe</span>}
          </li>
        ))}
      </ul>
    </div>
  );
}
