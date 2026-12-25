import Topology from '@/components/figures/Topology';
import { panel } from '@/components/figures/diagrams';
import ScreenshotViewer from '@/components/ScreenshotViewer';
import { Section, Wide } from '@/components/work/parts';
import { shots } from '@/components/work/shots';

const themes = [shots.panelCluster, shots.panelDepartures, shots.panelRack, shots.panelAurora];

export default function HomelabPanel() {
  return (
    <>
      <Wide>
        <ScreenshotViewer shot={shots.panel} priority />
      </Wide>

      <Section title="Why">
        <p>
          My homelab is four machines in three places. I wanted one screen that tells me whether all of it is healthy, so I
          used an old iPad mini.
        </p>
        <p>
          It reads everything from Prometheus, and when something critical breaks it takes over the whole screen and plays a
          soft chime. It also has a few buttons for the things I’d otherwise open a terminal for.
        </p>
      </Section>

      <Section title="Building for iOS 8 without a Mac">
        <p>
          The app is Objective-C, compiled on Linux in a Docker container. The hard part was finding an SDK that still works.
          Today’s linker can’t read the iOS 9.3 one, and the newest ones dropped support for the iPad’s 32-bit
          chip. The one from iOS 12.4 is in between, so I build with that and target iOS 8.
        </p>
        <p>
          A 2012 graphics chip also can’t redraw much. Each theme draws its artwork once, and then the system moves the
          pieces around, so the processor is idle between updates.
        </p>
      </Section>

      <Section title="Eight themes">
        <p>
          There are eight themes, and each one shows the same information in a different way. These are screenshots from the
          real iPad, with sample data.
        </p>
      </Section>
      <Wide>
        <div className="grid gap-x-4 gap-y-8 sm:grid-cols-2">
          {themes.map((shot) => (
            <ScreenshotViewer key={shot.name} shot={shot} sizes="(min-width: 1120px) 512px, (min-width: 640px) 45vw, 92vw" />
          ))}
        </div>
      </Wide>

      <Section title="Buttons that can’t do much damage">
        <p>
          The panel can pause Pi-hole, run a job again, or restart a container, and a container only if Docker says it’s
          unhealthy at that moment. The part that talks to the iPad can’t run anything. It leaves a request in a folder,
          and a separate program checks it against a fixed list before doing it.
        </p>
        <p>
          That program reaches the other servers with a key that can only run one script. So getting into the panel would
          only give someone the same buttons I have.
        </p>
      </Section>
      <Wide>
        <Topology diagram={panel} />
      </Wide>

      <Section title="Alerts I can trust">
        <p>
          Drives keep reporting that they’ve passed their health check while they’re failing, so the alerts look at
          the raw numbers instead. The internet only counts as down if my server can’t get out and a server in the cloud
          can’t get in. And something else watches the panel itself, so I’d find out if it froze on a healthy screen.
        </p>
      </Section>
    </>
  );
}
