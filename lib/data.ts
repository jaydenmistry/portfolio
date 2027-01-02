/**
 * The site's short copy lives here: who I am, the project tiles, experience,
 * tools and contact. Each project's full write-up is its own file in
 * components/work/studies. Never add a fact here that isn't true.
 */

export const site = {
  name: 'Jayden Mistry',
  role: 'Software Engineer',
  location: 'Georgia, USA',
  email: 'jayden@jmistry.com',
  github: 'https://github.com/jaydenmistry',
  linkedin: 'https://www.linkedin.com/in/jayden-mistry',
  source: 'https://github.com/jaydenmistry/portfolio',
  resumePath: '/resume.pdf', // drop your resume PDF into /public/resume.pdf
  now: 'Incoming backend intern at IBM',
  education: 'Computer Science at UGA',
  availability: 'Planning on a master’s, so I’m looking for internships after summer 2027. I’m also open to full-time roles',
  headline: 'I build full-stack products, and I run the infrastructure they ship on.',
  subhead:
    'I co-founded Spotr, which 4 dealerships are piloting right now. I also run the servers for Kappa Theta Pi, a tech fraternity at UGA, and lead its 10-person engineering committee.',
} as const;

/** Sections of the home page. The full path keeps them working on every page. */
export const navItems = [
  { label: 'Work', id: 'work', href: '/#work' },
  { label: 'Experience', id: 'experience', href: '/#experience' },
  { label: 'Contact', id: 'contact', href: '/#contact' },
] as const;

export type Project = {
  /** The write-up is at /work/<slug>, and the tile's anchor is #<slug>. */
  slug: string;
  title: string;
  kind: string;
  when: string;
  /** For the tile and link previews. */
  blurb: string;
  /** What the tile's link says. */
  cta: string;
  /** Opens the write-up. */
  summary: string;
  facts: { label: string; value: string }[];
  stack: string[];
  /** A running copy to try. */
  live?: { href: string; label: string };
  repo?: string;
};

/** In the order they appear on the home page. */
export const projects: Project[] = [
  {
    slug: 'spotr',
    title: 'Spotr',
    kind: 'Startup, co-founder',
    when: '2026 to present',
    blurb:
      'Spotr finds used cars for dealerships and scores each one from 0 to 100, so a buyer knows which ones to look at first. 4 dealerships are piloting it.',
    cta: 'Read the case study',
    summary:
      'Spotr finds used cars for dealerships, scores each one against what that dealership wants to buy, and tracks every deal from the first look to the lot.',
    facts: [
      { label: 'Role', value: 'Co-founder, lead software engineer' },
      { label: 'Timeline', value: 'April 2026 to present' },
      { label: 'Status', value: 'Piloting with 4 dealerships' },
    ],
    stack: ['Next.js', 'TypeScript', 'Prisma', 'SQLite', 'NextAuth', 'Playwright', 'Docker'],
    live: { href: 'https://spotrcars.com/demo', label: 'Try the live demo' },
    repo: 'https://github.com/jaydenmistry/spotr',
  },
  {
    slug: 'kv-store',
    title: 'Distributed key-value store',
    kind: 'Distributed systems',
    when: '2026',
    blurb:
      'A database that keeps working when some of its servers crash. You can run it in your browser and try to break it.',
    cta: 'Crash the leader',
    summary:
      'A database that keeps copies of your data on several servers and keeps working when some of them crash. It’s written in Go, with the Raft consensus algorithm implemented from scratch.',
    facts: [
      { label: 'Timeline', value: 'May to December 2026' },
      { label: 'Throughput', value: '29,159 writes per second, with three nodes on one machine' },
      { label: 'Dependencies', value: 'None, only the Go standard library' },
    ],
    stack: ['Go', 'Raft', 'Write-ahead log', 'Fault injection', 'Linux'],
    repo: 'https://github.com/jaydenmistry/kvstore',
  },
  {
    slug: 'chat',
    title: 'Real-time chat platform',
    kind: 'Full stack',
    when: '2026',
    blurb:
      'A chat app in Rust and React that runs on more than one server. Any of them can shut down in the middle of a conversation without losing a message.',
    cta: 'Read the case study',
    summary:
      'A chat app in Rust and React with rooms, direct messages, reactions, read receipts and search. It runs on several servers at once, and any of them can shut down without losing a message.',
    facts: [
      { label: 'Timeline', value: 'August to December 2026' },
      { label: 'Status', value: 'Live, with guest access' },
      { label: 'Tests', value: '167 in Rust, 15 in real browsers' },
    ],
    stack: ['Rust', 'axum', 'React', 'TypeScript', 'PostgreSQL', 'ScyllaDB', 'Redis'],
    live: { href: 'https://chat.jmistry.com/?guest', label: 'Open it as a guest' },
    repo: 'https://github.com/jaydenmistry/chat-app',
  },
  {
    slug: 'homelab-panel',
    title: 'Homelab panel',
    kind: 'Native iOS, monitoring',
    when: '2026',
    blurb:
      'A 2012 iPad mini that shows whether my servers are healthy. It runs a native iOS 8 app that I built on Linux, without a Mac.',
    cta: 'Read the case study',
    summary:
      'I turned a 2012 iPad mini into a display that shows whether all of my servers are healthy. It runs a native iOS 8 app written in Objective-C, and the whole thing is built on Linux without a Mac.',
    facts: [
      { label: 'Timeline', value: 'November to December 2026' },
      { label: 'Runs on', value: 'iOS 8, on a 2012 iPad mini' },
      { label: 'Watches', value: '4 servers in 3 places' },
    ],
    stack: ['Objective-C', 'UIKit', 'Python', 'Prometheus', 'Docker', 'Tailscale'],
    repo: 'https://github.com/jaydenmistry/homelab-panel',
  },
  {
    slug: 'infrastructure',
    title: 'Kappa Theta Pi infrastructure',
    kind: 'Infrastructure',
    when: '2025 to present',
    blurb:
      'I run the servers for a tech fraternity with 168 members. Moving its hosting and email to software we run ourselves cut IT spending by 84%.',
    cta: 'See how it fits together',
    summary:
      'I’m the Director of Infrastructure for Kappa Theta Pi, a tech fraternity at UGA. I run the servers behind its website, documentation, single sign-on and iOS app.',
    facts: [
      { label: 'Role', value: 'Director of Infrastructure, SWE Committee Chair' },
      { label: 'Timeline', value: 'August 2025 to present' },
      { label: 'Members', value: '168' },
    ],
    stack: ['Proxmox', 'LXC', 'Docker', 'Traefik', 'Authentik', 'Linux'],
  },
  {
    slug: 'optimus',
    title: 'Optimus',
    kind: 'Hackathon, 2nd place',
    when: 'February 2026',
    blurb:
      'An inventory dashboard that predicts what each restaurant is about to run out of. My team of 3 took 2nd place in the NCR Voyix track at UGAHacks 11.',
    cta: 'Read the case study',
    summary:
      'An inventory dashboard for restaurant chains. It predicts which ingredients each store is about to run out of, flags stock that went missing, and suggests moving some from a nearby store before anyone orders more.',
    facts: [
      { label: 'Role', value: 'Led a team of 3' },
      { label: 'Timeline', value: 'Built in February 2026, improved since' },
      { label: 'Result', value: '2nd place, NCR Voyix track, UGAHacks 11' },
    ],
    stack: ['Next.js', 'TypeScript', 'FastAPI', 'Python', 'SQLite', 'Arduino'],
    live: { href: 'https://optimus.jmistry.com', label: 'Try the live demo' },
    repo: 'https://github.com/jaydenmistry/optimus',
  },
];

export const findProject = (slug: string) => projects.find((p) => p.slug === slug);

export type ExperienceItem = {
  org: string;
  role: string;
  location: string;
  dates: string;
  /** Left out when there's nothing to say yet. */
  body?: string;
};

export const experience: ExperienceItem[] = [
  {
    org: 'IBM',
    role: 'Incoming Backend Developer Intern, IBM Infrastructure',
    location: 'Austin, TX',
    dates: 'May to August 2027',
  },
  {
    org: 'Spotr',
    role: 'Co-founder, Lead Software Engineer',
    location: 'Alpharetta, GA',
    dates: 'April 2026 to present',
    body: 'I co-founded Spotr and lead the engineering. It’s a Next.js and TypeScript platform that 4 dealerships are piloting to find, score and track used cars.',
  },
  {
    org: 'Kappa Theta Pi',
    role: 'Director of Infrastructure, SWE Committee Chair',
    location: 'Athens, GA',
    dates: 'August 2025 to present',
    body: 'I moved the chapter’s hosting and email to self-hosted, open-source services, which cut IT spending by 84%. I also lead the 10-person committee that builds its website and its iOS app, and 96% of members use the app.',
  },
  {
    org: 'Shattuck Labs',
    role: 'Infrastructure Engineering Intern',
    location: 'Durham, NC',
    dates: 'August 2023 to January 2024',
    body: 'I built a Python service on AWS Lambda and API Gateway that checked each new hire’s role and gave them the right access groups. I also defined least-privilege AWS access as Terraform code, and set up EC2 Auto Scaling so failed instances got replaced automatically.',
  },
  {
    org: 'University of Georgia',
    role: 'B.S. Computer Science, minor in Cognitive Science',
    location: 'Athens, GA',
    dates: 'Current student',
    body: 'I’m also earning certificates in AI, data science and cybersecurity. My coursework includes distributed systems, systems programming and software engineering.',
  },
];

/** Only tools that show up in a project or job on this page. */
export const tools: { label: string; items: string[] }[] = [
  { label: 'Languages', items: ['TypeScript', 'Python', 'Go', 'Rust', 'Java', 'C/C++', 'SQL', 'Bash'] },
  { label: 'Web', items: ['React', 'Next.js', 'Node.js', 'FastAPI', 'Tailwind CSS'] },
  { label: 'Data', items: ['PostgreSQL', 'ScyllaDB', 'Redis', 'SQLite', 'Prisma'] },
  { label: 'Infrastructure', items: ['AWS', 'Terraform', 'Docker', 'Proxmox', 'Traefik', 'Prometheus', 'Linux'] },
  { label: 'Testing', items: ['Playwright', 'Vitest', 'GitHub Actions', 'Fault injection'] },
];

export const contact = {
  headline: 'Get in touch',
  body: 'I’m planning on a master’s after I graduate, so I’m looking for more internships after summer 2027. I’m open to full-time roles too. Email is the fastest way to reach me.',
  /** A 15-minute call on Calendly. It opens there, so nothing from Calendly loads on this site. */
  bookingUrl: 'https://calendly.com/jaydenmistry/chat',
  /**
   * Formspree form ID (the tail of https://formspree.io/f/<id>). Form IDs are
   * public, so the default is baked in; NEXT_PUBLIC_FORMSPREE_ID overrides it
   * at build time. If both are empty the form falls back to composing an
   * email in the visitor's mail client.
   */
  formspreeId: process.env.NEXT_PUBLIC_FORMSPREE_ID ?? 'xwvgkeda',
};
