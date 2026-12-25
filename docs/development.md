# Development and operations

How to run, test, preview and deploy the site. Visual rules are in
[`DESIGN.md`](../DESIGN.md).

## Develop

Use Node.js 22.13 or newer within the Node 22 release line, and pnpm 10.
CI and the Docker image also use Node 22.

```bash
pnpm install
pnpm dev        # http://localhost:3000
pnpm build      # production build
```

Smoke tests (Playwright, Chromium) run against the production build and in CI.
They cover navigation between the home page and every write-up, the mobile menu,
critical links, link previews, the theme control (system default and saved
choices), the screenshot viewer, the Raft demo, inline contact-form validation,
the security headers, and axe accessibility checks on every page in both themes.
Formspree requests are blocked so results never depend on it.

```bash
pnpm exec playwright install chromium   # once
pnpm build && pnpm test:smoke
```

## LAN and Tailscale preview (WSL)

Serve the production build to other computers on the local network. WSL runs
in NAT mode, so Windows has to forward the port. The default setup restricts
access to the local subnet; optional Tailscale access is described below.
No router forwarding or public tunnel is involved.

1. In WSL: `pnpm preview:lan` (add `--build` to rebuild first). It listens on
   `0.0.0.0:3100`; set `PORT` to change it.
2. On Windows, in an **elevated** PowerShell from the repo folder:

   ```powershell
   powershell -ExecutionPolicy Bypass -File scripts\windows-lan-preview.ps1
   ```

   It adds a portproxy from the Windows LAN IP to the current WSL IP and one
   inbound firewall rule scoped to the Private profile, the LAN adapter and
   the local subnet, then prints the URL to open. Run it again after WSL
   restarts, because the WSL IP changes. Undo with `-Remove`.

For access from other devices on your Tailscale network, also run this in
elevated PowerShell:

```powershell
powershell -ExecutionPolicy Bypass -File scripts\windows-lan-preview.ps1 -Tailscale
```

This adds a separate listener on the Windows Tailscale IPv4 address and keeps
LAN access intact. The firewall rule allows TCP on the preview port only through
the Tailscale adapter, from `100.64.0.0/10` (Tailscale's peer IPv4 range).
Your tailnet access policy still applies. Open the printed URL from another
Tailscale-connected device; a host-side check cannot confirm peer access.
Run both setup commands after WSL restarts. Use `-Tailscale -Remove` to remove
only Tailscale access; plain `-Remove` removes only LAN access.

## Docker

The Dockerfile builds a self-contained image (Next.js `output: 'standalone'`,
multi-stage, runs as the non-root `node` user, listens on port 3000):

```bash
docker build -t portfolio .
docker run --rm -p 3000:3000 portfolio
```

The live Compose file is `~/docker/stacks/portfolio/compose.yml` on hp-envy. The
portfolio and Umami service definitions are in
[`deploy/umami/compose.example.yml`](../deploy/umami/compose.example.yml). Merge
those definitions into the existing stack. The full homelab configuration is
kept locally in the ignored `deploy/umami/apps-compose.yml` file.

## Automatic deploys

A systemd timer on hp-envy deploys `main` once CI has passed on the new
commit, and rolls back if the new container isn't healthy. Setup and
operation are in [`deploy/homelab/README.md`](../deploy/homelab/README.md).

## Editing content

Short copy lives in [`lib/data.ts`](../lib/data.ts): site identity and links, the
hero, project tiles and facts, experience, tools and contact. Optional fields
(`live`, `repo`, an experience entry's `body`) are left off the page when unset.

Each project has a full write-up at `/work/<slug>`, in
[`components/work/studies`](../components/work/studies). To add one, add the
project to `projects` in `lib/data.ts`, write its file, list it in `studies/index.ts`
and give its tile a look in `components/Work.tsx`. Its page, link preview and
sitemap entry follow from that. The diagrams are data in
[`components/figures/diagrams.ts`](../components/figures/diagrams.ts).

Screenshots are in `public/work` at two widths each, and described in
[`components/work/shots.ts`](../components/work/shots.ts). They show sample data,
never real customers or listings. The car photos in Spotr's are by HJUdall on
Wikimedia Commons, released as CC0.

The privacy notice is `app/privacy/page.tsx`, with its effective date, contact
and provider links in [`lib/privacy.ts`](../lib/privacy.ts). Update it whenever
the site adds or changes a service that handles visitor data.

The Contact section links to Calendly (`contact.bookingUrl`) instead of embedding
it, because the embed loads Calendly's cookies on this site.

## Raft demo

`/work/kv-store` runs the Raft code from
[kvstore](https://github.com/jaydenmistry/kvstore) in the browser as WebAssembly.
[`demos/raft`](../demos/raft) wraps it with a simulated network, storage that
survives a crash and a client that retries. Rebuild it after changing those files,
or to move to a newer kvstore commit (set in the script):

```bash
scripts/build-raft-demo.sh   # needs git and Go 1.27
```

The script runs the wrapper's Go tests, then writes `public/raft` and
`lib/raft-build.ts`. Commit all of them. The page downloads the module only when a
visitor starts the cluster, and the version in its URL lets browsers cache it.

## Analytics setup

Umami runs in the existing hp-envy apps Compose stack using `apps_net` and
`traefik_net`. Its database uses `apps_net` and stores data in
`${CONFIG_ROOT}/umami/db` through a bind mount. See
[`deploy/umami/README.md`](../deploy/umami/README.md) for environment variables and
activation steps. No separate stack, named volume, or override file is needed.
Analytics remain disabled until the tracker URL and website ID are supplied
at build time. The site serves the tracker itself: `/stats/script.js` and
`/stats/api/send` are proxied to the Umami container (`UMAMI_UPSTREAM` in
[`next.config.ts`](../next.config.ts)), so the dashboard hostname stays private.

Click events (defined in [`lib/analytics.ts`](../lib/analytics.ts)) appear under
Events in Umami:

- `resume-click`, with `location`: `nav`, `mobile-menu`, `hero` or `contact`.
- `project-repo-click`, with `project`: the project id. These appear once a
  project has a `repo` URL.

They count clicks, not who clicked.

## Security headers

[`next.config.ts`](../next.config.ts) sends a Content Security Policy, HSTS,
`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy` and
`Permissions-Policy` on every response. A new third-party script, frame or API
has to be added to the CSP, or the browser blocks it; the smoke tests fail on
any CSP violation, and on any request to another site. `'wasm-unsafe-eval'` is
there for the Raft demo. It allows WebAssembly, not JavaScript's `eval`.

## Tooling compatibility

ESLint remains pinned to 9.39.5 pending compatible React and accessibility
plugins. As of 2026-11-03, the registry releases `eslint-plugin-react@7.37.5`
and `eslint-plugin-jsx-a11y@6.10.2` do not declare ESLint 10 support. ESLint 9
is end-of-life; revisit the migration when the plugin stack supports 10,
rather than overriding its peer requirements or dropping checks.

CI runs `pnpm audit --audit-level=high` before lint and build. The lockfile was
refreshed with Next.js 16.4.3 (2026-10-29); the `yaml@<2.8.3` override keeps Tailwind's
configuration loader on a patched YAML release without changing Tailwind majors.

## Checklist before deploying

- [x] Updated résumé at `public/resume.pdf`; every Résumé link points there.
      Its LaTeX source isn't in this repo.
- [x] Contact form is configured for Formspree (`xwvgkeda`, default in `lib/data.ts`;
      `NEXT_PUBLIC_FORMSPREE_ID` overrides it at build time).
- [ ] Confirm real contact-form delivery; local validation does not send a message.
- [ ] If the site won't live at `https://jmistry.com`, update `metadataBase` and the
      Open Graph URL in `app/layout.tsx`.
