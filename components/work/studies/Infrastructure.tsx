import Topology from '@/components/figures/Topology';
import { kappaThetaPi } from '@/components/figures/diagrams';
import { Section, Wide } from '@/components/work/parts';

export default function Infrastructure() {
  return (
    <>
      <Wide>
        <Topology diagram={kappaThetaPi} />
      </Wide>

      <Section title="Cutting IT spending by 84%">
        <p>
          I moved the chapter’s hosting and email to open-source software that we run ourselves, in a datacenter in
          Atlanta. That cut IT spending by 84%.
        </p>
      </Section>

      <Section title="One login for 168 people">
        <p>
          Each member has one account for all of the chapter’s services. I moved that system from Authelia to Authentik
          for all 168 members, and I also built it into the chapter’s iOS app.
        </p>
      </Section>

      <Section title="Running it">
        <p>
          There are more than 20 LXC containers and 5 virtual machines on Proxmox. Services are kept in separate containers,
          so one of them can break or be rebuilt without touching the rest. Traefik sits in front, sends each request to the
          right place and handles the certificates.
        </p>
        <p>Every machine only accepts SSH keys, so there are no passwords to guess.</p>
      </Section>

      <Section title="The team">
        <p>
          I also chair the software engineering committee. It’s 10 people, and we build, test and maintain the
          chapter’s website and its iOS app. I built the app’s backend services and API integrations, and 96% of
          members use it.
        </p>
      </Section>
    </>
  );
}
