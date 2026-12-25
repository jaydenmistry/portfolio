import Topology from '@/components/figures/Topology';
import { chat } from '@/components/figures/diagrams';
import ScreenshotViewer from '@/components/ScreenshotViewer';
import { External, Section, Wide } from '@/components/work/parts';
import { shots } from '@/components/work/shots';

export default function Chat() {
  return (
    <>
      <Wide>
        <ScreenshotViewer shot={shots.chatRoom} priority />
      </Wide>

      <Section title="The problem">
        <p>
          Most chat demos are one program with the messages in memory. That’s fine until you need a second server, or
          until the first one restarts. I wanted to build one the way a real service works, where any server can be shut down
          at any moment and nobody notices.
        </p>
        <p>
          So the servers don’t remember anything important. Each one only holds the connections that are open on it, and
          everything that has to survive lives in one of three databases.
        </p>
      </Section>
      <Wide>
        <Topology diagram={chat} />
      </Wide>

      <Section title="What made it hard">
        <h3>Two servers can’t hand out the same ID</h3>
        <p>
          Every message needs an ID that sorts by time, and both servers create them without asking each other. Each server
          borrows a number from Redis and builds it into its IDs, and it has to keep renewing it. If it can’t renew in
          time, it stops making IDs, so another server can safely take that number later.
        </p>
        <h3>Live updates can get dropped</h3>
        <p>
          New messages travel between the servers over Redis pub/sub, which loses messages if a server disconnects for a
          second. So when you reconnect, the app doesn’t trust the live stream. It asks for everything that changed since
          the last thing it saw, including edits and reactions to older messages.
        </p>
        <h3>Things happen in the wrong order</h3>
        <p>
          An edit can arrive before the message it edits. A send can time out even though it worked, and then get sent again.
          Each case like that is written up in the{' '}
          <External href="https://github.com/jaydenmistry/chat-app/blob/main/docs/design.md#16-the-subtle-cases">
            design document
          </External>
          , and each one has a test.
        </p>
      </Section>

      <Section title="How it’s tested">
        <p>
          There are 167 Rust tests, and 73 of them run against real copies of PostgreSQL, Redis and ScyllaDB instead of fake
          ones. Some of them freeze Redis or shut down a server in the middle of a conversation, and check that every message
          still arrives exactly once. Another 15 tests go through the whole app in Chromium, Firefox and WebKit.
        </p>
        <p>
          The TypeScript types are generated from the Rust ones, and CI fails if they’re out of date, so the two halves
          can’t disagree about what a message looks like.
        </p>
      </Section>

      <Section title="Security">
        <p>
          Only a hash of each session token is stored, so a leaked backup doesn’t let anyone sign in. Passwords use
          Argon2id, and a sign-in with an unknown email takes the same time as one with a wrong password. Every request that
          changes something has to come from the app’s own address. The{' '}
          <External href="https://github.com/jaydenmistry/chat-app/blob/main/docs/audit-server.md">server audit</External> is
          in the repo, with how each finding was fixed.
        </p>
      </Section>

      <Section title="Try it">
        <p>
          <External href="https://chat.jmistry.com/?guest">Open it as a guest</External> and you’ll land in the general
          room without making an account. Guest accounts and their messages are deleted after 24 hours. Open a second window
          next to it to see messages arrive live.
        </p>
      </Section>
    </>
  );
}
