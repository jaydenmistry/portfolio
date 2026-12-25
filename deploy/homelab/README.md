# Automatic deploys on hp-envy

Two systemd timers look after the portfolio stack
(`~/docker/stacks/portfolio/compose.yml`). Both post to the Discord webhook in
`TRACKER_DISCORD_WEBHOOK_URL`. Registry images are updated separately with
dockcheck.

| Timer | Script | What it does |
|---|---|---|
| `portfolio-deploy.timer` (every 2 min) | `deploy-portfolio.sh` | When `origin/main` moves and CI passed on the new commit, fast-forwards `~/src/portfolio`, rebuilds `portfolio`, waits for it to be healthy, and rolls back to the previous image and commit if it is not. A commit whose CI failed, or that failed to deploy, is never retried; the next push replaces it. |
| `umami-backup.timer` (nightly, 03:30) | `backup-umami.sh` | Dumps the Umami database with `pg_dump` to `~/docker/backups/umami/umami-<date>.sql.gz` and deletes dumps older than 30 days. A failed dump leaves no file behind and posts to Discord. |

The internship tracker keeps its own `deploy-internship-tracker.sh`.

## Requirements

- `~/src/portfolio` is a clean clone of
  `https://github.com/jaydenmistry/portfolio.git` on `main`.
- The `portfolio` service in compose.yml names its image, so a release can be
  rolled back:

  ```yaml
  portfolio:
    image: portfolio:local
    build:
      ...
  ```

- `git`, `curl`, `flock` and `python3` on the host, and `jay_` in the `docker`
  group.

## Install

```sh
install -m 755 ~/src/portfolio/deploy/homelab/*.sh ~/docker/bin/
sudo cp ~/src/portfolio/deploy/homelab/systemd/* /etc/systemd/system/
sudo systemctl daemon-reload
sudo systemctl enable --now portfolio-deploy.timer umami-backup.timer
```

The timers run the copies in `~/docker/bin`, so run the `install` line again
whenever a script here changes.

## Operate

```sh
systemctl list-timers 'portfolio-deploy*' 'umami-backup*'
journalctl -u portfolio-deploy -f              # follow portfolio deploys
sudo systemctl start umami-backup              # back up Umami now
rm ~/.local/state/portfolio-deploy/failed      # retry a failed commit
```

Manual portfolio rollback: `docker image tag portfolio:previous portfolio:local`,
then `docker compose ... up -d --no-build portfolio`.

Restore an Umami dump into an empty database (stop `umami` first):

```sh
gunzip -c ~/docker/backups/umami/umami-<date>.sql.gz | docker exec -i umami-db psql -U umami -d umami
```

The dumps sit on the same disk as the database. Copy them somewhere else too
(another machine or cloud storage) if losing the disk shouldn't lose the data.

## Traefik access log

Traefik (`~/docker/stacks/traefik/compose.yml`) writes a JSON access log to
its container log. The privacy page says that log has a size limit, so the
Traefik service needs rotation:

```yaml
logging:
  driver: json-file
  options:
    max-size: "10m"
    max-file: "3"
```

Entries hold the time, path, status, size and the visitor's IP address.
Request headers are not logged (Traefik drops them by default). Update the
privacy page if either changes.
