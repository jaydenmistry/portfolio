import ThroughputChart from '@/components/figures/ThroughputChart';
import RaftDemo from '@/components/raft/RaftDemo';
import { External, Section, Table, Wide } from '@/components/work/parts';

export default function KvStore() {
  return (
    <>
      <div className="container-content flex flex-col gap-6">
        <div className="flex max-w-3xl flex-col gap-3">
          <h2 className="m-0 text-title-2 text-label">Break it yourself</h2>
          <p className="m-0 text-pretty text-body text-label-2 md:text-body-lg">
            This is the Raft code from the repo, compiled to WebAssembly and running in your browser. Five nodes elect a
            leader, and the leader copies every write to the others. The network between them is simulated, and it’s
            slowed down so you can watch the messages.
          </p>
        </div>
        <RaftDemo />
      </div>

      <Section title="How it stays correct">
        <p>
          Every write goes to the leader, which copies it to the other nodes. Once a majority of them have it on disk, the
          write is committed, so losing a minority of the nodes never loses data. If the leader crashes, the others notice
          that they’ve stopped hearing from it, and they elect a new one.
        </p>
        <p>
          Reads are checked too. The leader only answers after a majority confirm that it’s still the leader, so a
          client never gets old data, even right after a leader change. You can see why in the demo. If you cut the leader
          off, it keeps accepting writes for a moment, but it can’t commit any of them, and then it steps down.
        </p>
      </Section>

      <Section title="From 1,200 to 29,000 writes per second">
        <p>
          The first version topped out at about 1,200 writes per second, no matter how many clients I gave it. Every entry
          got its own disk write.
        </p>
        <p>
          Group commit fixed that part. Requests that pile up during one disk write all go into the next one together. But
          past about 50 clients it got slower again, so I measured what the leader was sending. With 8 clients, it was
          sending each entry to each follower about 245 times, because it resent everything a follower hadn’t
          acknowledged yet. Now it sends each entry once and only goes back if a follower says something’s missing.
        </p>
        <p>
          The third change came from timing the server loop, which showed that every follower was always one message behind.
          Now they combine the requests that queued up while they were writing. The last one is from the Raft thesis. The
          leader writes its own copy to disk while it sends the entries out, and only counts that copy toward the majority
          once the write is finished.
        </p>
      </Section>
      <Wide>
        <ThroughputChart />
      </Wide>

      <Section title="Benchmarks">
        <Table
          caption="Each client sends one request at a time, back to back. The last column is the slowest 1%."
          head={['Clients', 'Per second', 'Median', 'p99']}
          rows={[
            ['1 writing', '1,319', '0.72 ms', '1.44 ms'],
            ['32 writing', '16,345', '1.76 ms', '5.66 ms'],
            ['128 writing', '29,159', '3.66 ms', '10.26 ms'],
            ['1 reading', '5,560', '0.17 ms', '0.28 ms'],
            ['128 reading', '53,197', '2.15 ms', '6.94 ms'],
          ]}
        />
        <p>
          All three nodes ran on one machine, so they shared a disk and there was no real network delay. Three separate
          servers would give different numbers.
        </p>
      </Section>

      <Section title="Decisions I’d want to talk through">
        <h3>Nothing is acknowledged before it’s on disk</h3>
        <p>
          If a node says it has your write, that write survives a crash. Each append to the log has a checksum, so after a
          crash it’s either all there or not there at all.
        </p>
        <h3>A failed disk sync stops the node</h3>
        <p>
          On Linux, a failed <code>fsync</code> can throw away the data and then report success the next time you try. So the
          node shuts itself down instead of retrying, and it doesn’t restart on its own.
        </p>
        <h3>The core never looks at a clock</h3>
        <p>
          Raft only moves forward when something calls <code>Tick()</code> or hands it a message, and its randomness comes
          from a seed. So a test can run a whole cluster in one thread, and any failure can be replayed exactly. It’s
          also why the same code runs in this page.
        </p>
      </Section>

      <Section title="How it’s tested">
        <p>
          A distributed system that looks right in a demo can still lose data under the wrong timing, so most of the work
          went into testing. Whole clusters run on a simulated network that drops, delays, repeats and reorders messages, and
          the safety rules are checked after every single message. Across 100 of those runs, 26,704 operations were checked to
          make sure every result a client saw was possible in some valid order.
        </p>
        <p>
          Another tool starts real server processes and kills, pauses and disconnects them while clients keep writing. CI
          runs it for 30 seconds on every push, and five more times for 2 minutes each every night. I’ve also run the
          store across LXC containers on a Proxmox cluster I manage, and killed nodes there to check that they recover.
        </p>
      </Section>

      <Section title="How I built it">
        <p>
          I built this with Claude Code. I wrote the rules it had to work within, specifically Raft from scratch, no outside
          packages, and storage and networking behind interfaces so everything could be tested. Then I split the work into
          phases, and reviewed the design, the tests and the open questions at the end of each one before moving on.
        </p>
        <p>
          The agent wrote most of the code and tests, so I didn’t want to trust the code just because it looked right.
          Every safety test has to fail when its bug is put into the code on purpose. That caught real problems, including a
          test that only passed by luck.
        </p>
      </Section>

      <Section title="What it doesn’t do">
        <p>
          The set of nodes is fixed when the cluster starts, and there’s no encryption or login between them. Losing
          power is tested on a simulated disk, not on real hardware. The{' '}
          <External href="https://github.com/jaydenmistry/kvstore#design-decisions">README</External> goes through every
          decision in more detail.
        </p>
      </Section>
    </>
  );
}
