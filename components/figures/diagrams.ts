/** The service diagrams, one per write-up. Positions are percentages of the drawing. */
export type DiagramNode = {
  id: string;
  label: string;
  /** Short label shown under the name. */
  sub: string;
  description: string;
  /** Center of the node. */
  x: number;
  y: number;
  /** Drawn darker, for what everything else runs on. */
  base?: boolean;
};

/**
 * A line between two nodes. `active` lines carry requests and are drawn in the
 * accent color. `via` is the x of the vertical run for an elbow, so parallel
 * routes don't overlap. `route` replaces the path entirely.
 */
export type DiagramEdge = { from: string; to: string; active?: boolean; via?: number; route?: string };

export type Diagram = {
  nodes: DiagramNode[];
  edges: DiagramEdge[];
  /** Width over height. */
  aspect: number;
  /** A dashed line at this x, with a label on each side. */
  boundary?: { x: number; left: string; right: string };
  /** The same system as stacked layers, for narrow screens. */
  layers: { name: string; ids: string[] }[];
  /** The whole diagram in words, for screen readers. */
  summary: string;
  caption: string;
};

export const kappaThetaPi: Diagram = {
  aspect: 1000 / 420,
  boundary: { x: 16, left: 'Internet', right: 'Private network' },
  nodes: [
    { id: 'users', label: 'Users', sub: 'members, public', description: 'Traffic from members and the public arriving over the internet.', x: 8, y: 50 },
    { id: 'traefik', label: 'Traefik', sub: 'routing, TLS', description: 'Sends each request to the right service, and handles TLS certificates automatically.', x: 25, y: 50 },
    { id: 'auth', label: 'Authentik', sub: 'single sign-on', description: 'One login for every service the chapter runs.', x: 47, y: 15 },
    { id: 'docker', label: 'Docker apps', sub: 'sites, docs, tools', description: 'The website, the documentation and the apps members use.', x: 47, y: 50 },
    { id: 'internal', label: 'Internal tools', sub: 'deploy tooling, docs', description: 'Deployment tooling and utilities the chapter relies on.', x: 25, y: 85 },
    { id: 'monitoring', label: 'Monitoring', sub: 'service health', description: 'Shows which services are healthy and which aren’t.', x: 47, y: 85 },
    { id: 'lxc', label: 'LXC services', sub: 'isolated workloads', description: 'Lightweight containers that keep each service separate from the others.', x: 70, y: 30 },
    { id: 'db', label: 'Databases', sub: 'persistent storage', description: 'Storage for the apps and internal tools.', x: 70, y: 70 },
    { id: 'proxmox', label: 'Proxmox host', sub: 'Atlanta datacenter', description: 'Runs every container and virtual machine, in a datacenter in Atlanta.', x: 90, y: 50, base: true },
  ],
  edges: [
    { from: 'users', to: 'traefik', active: true },
    { from: 'traefik', to: 'auth', active: true, via: 36 },
    { from: 'traefik', to: 'docker', active: true },
    { from: 'traefik', to: 'internal' },
    { from: 'monitoring', to: 'docker' },
    { from: 'monitoring', to: 'internal' },
    { from: 'docker', to: 'lxc', via: 58 },
    { from: 'docker', to: 'db', active: true, via: 58 },
    { from: 'auth', to: 'lxc', via: 63 },
    { from: 'internal', to: 'db', route: 'M25 85 V96 H63 V70 H70' },
    { from: 'lxc', to: 'proxmox', via: 80 },
    { from: 'db', to: 'proxmox', via: 80 },
  ],
  layers: [
    { name: 'Internet', ids: ['users'] },
    { name: 'Edge', ids: ['traefik'] },
    { name: 'Services', ids: ['auth', 'docker', 'internal', 'monitoring'] },
    { name: 'Runtime', ids: ['lxc', 'db'] },
    { name: 'Host', ids: ['proxmox'] },
  ],
  summary:
    'Diagram: users reach Traefik, which routes to Authentik single sign-on, Docker apps and internal tools. Monitoring watches the apps and tools. Apps run in LXC services with databases, all on a Proxmox host in an Atlanta datacenter.',
  caption: 'How the chapter’s services fit together. Purple lines carry requests.',
};

export const chat: Diagram = {
  aspect: 1000 / 400,
  nodes: [
    { id: 'browsers', label: 'Browsers', sub: 'HTTPS, WebSocket', description: 'Each person keeps one WebSocket open for live messages, and uses normal requests for everything else.', x: 9, y: 50 },
    { id: 'traefik', label: 'Traefik', sub: 'takes turns', description: 'Hands each request to the next server. There are no sticky sessions, so one person’s requests can land on both.', x: 30, y: 50 },
    { id: 'a', label: 'Server A', sub: 'Rust, stateless', description: 'Only holds the sockets that are open on it. Nothing is lost if it stops.', x: 53, y: 26 },
    { id: 'b', label: 'Server B', sub: 'Rust, stateless', description: 'The same program as server A. Either one can be shut down at any time.', x: 53, y: 74 },
    { id: 'pg', label: 'PostgreSQL', sub: 'accounts, rooms', description: 'Holds everything with rules attached. For example, a unique index makes sure two people only ever have one DM.', x: 85, y: 14, base: true },
    { id: 'scylla', label: 'ScyllaDB', sub: 'messages', description: 'Built for a long list of messages in time order, which is most of what a chat app stores.', x: 85, y: 50, base: true },
    { id: 'redis', label: 'Redis', sub: 'sessions, live updates', description: 'Passes new messages between the servers, and holds sessions, presence and rate limits.', x: 85, y: 86, base: true },
  ],
  edges: [
    { from: 'browsers', to: 'traefik', active: true },
    { from: 'traefik', to: 'a', active: true, via: 41 },
    { from: 'traefik', to: 'b', active: true, via: 41 },
    { from: 'a', to: 'pg', via: 66 },
    { from: 'a', to: 'scylla', via: 66 },
    { from: 'a', to: 'redis', via: 66 },
    { from: 'b', to: 'pg', via: 70 },
    { from: 'b', to: 'scylla', via: 70 },
    { from: 'b', to: 'redis', via: 70 },
  ],
  layers: [
    { name: 'People', ids: ['browsers'] },
    { name: 'Load balancer', ids: ['traefik'] },
    { name: 'Servers', ids: ['a', 'b'] },
    { name: 'Storage', ids: ['pg', 'scylla', 'redis'] },
  ],
  summary:
    'Diagram: browsers connect to Traefik, which takes turns sending requests to two identical Rust servers. Both servers use the same PostgreSQL, ScyllaDB and Redis.',
  caption: 'Two identical servers share three databases. Purple lines carry requests.',
};

export const panel: Diagram = {
  aspect: 1000 / 380,
  nodes: [
    { id: 'exporters', label: 'Exporters', sub: 'on every server', description: 'Small programs that report CPU, memory, disk health, containers and backups.', x: 10, y: 24 },
    { id: 'prometheus', label: 'Prometheus', sub: 'metrics, alert rules', description: 'Collects the metrics over Tailscale and decides when something is wrong.', x: 36, y: 24 },
    { id: 'api', label: 'Panel API', sub: 'Python, no dependencies', description: 'Turns a few dozen queries into one small document, and tells the iPad when it changes.', x: 62, y: 24 },
    { id: 'ipad', label: 'iPad mini', sub: 'iOS 8 app', description: 'Shows the document, and sounds a chime when something critical breaks.', x: 89, y: 24 },
    { id: 'queue', label: 'Queue', sub: 'requests as files', description: 'All the web-facing container can do is leave a request here.', x: 62, y: 80 },
    { id: 'runner', label: 'Runner', sub: 'fixed list of actions', description: 'Checks each request against a fixed list, runs it, logs it and posts it to Discord.', x: 36, y: 80 },
    { id: 'servers', label: 'Servers', sub: 'one restricted key', description: 'The runner’s SSH key can only run one script on each server. It can’t open a shell.', x: 10, y: 80, base: true },
  ],
  edges: [
    { from: 'exporters', to: 'prometheus', active: true },
    { from: 'prometheus', to: 'api', active: true },
    { from: 'api', to: 'ipad', active: true },
    { from: 'api', to: 'queue' },
    { from: 'queue', to: 'runner' },
    { from: 'runner', to: 'servers' },
  ],
  layers: [
    { name: 'Every server', ids: ['exporters'] },
    { name: 'Monitoring', ids: ['prometheus'] },
    { name: 'Panel', ids: ['api', 'ipad'] },
    { name: 'Actions', ids: ['queue', 'runner', 'servers'] },
  ],
  summary:
    'Diagram: exporters on every server report to Prometheus, the panel API reads from Prometheus, and the iPad reads from the API. Actions go the other way: the API leaves a request in a queue, and a runner checks it against a fixed list before touching a server.',
  caption: 'Metrics flow along the purple line. Buttons take the longer route underneath.',
};
