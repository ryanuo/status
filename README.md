# Status Project

## Introduction

This project is a status monitoring dashboard for Ryanuo's pages. It provides real-time status updates for various services and displays them in an easy-to-understand format.

## Features

- Real-time status monitoring
- Visual status indicators (success, failure, no data)
- Client-side search and category/status filters
- Auto-refresh every 30 seconds (paused while the tab is hidden)
- Per-monitor description info, matched by domain from the generated JSON
- User agent information display
- Responsive design with animations
- Built with Nuxt.js, Vue.js, and TypeScript
- PWA support for offline access

## Environment Variables

Copy `.env.example` to `.env` and fill in real values:

| Variable               | Purpose                                                                           |
| :--------------------- | :-------------------------------------------------------------------------------- |
| `CLOUDFLARE_API_TOKEN` | Cloudflare API Token (DNS edit permission), used to sync subdomains from DNS      |
| `UR_API_KEY`           | UptimeRobot API Key (read-only), used to list existing monitors                   |
| `UR_WRITE_API_KEY`     | UptimeRobot Main API Key (write), used to auto-create monitors for new subdomains |

## Monitor Sync Script

`scripts/sync-monitors.mjs` runs the monthly pipeline:

1. Fetches Cloudflare DNS records, filters `A`/`AAAA`/`CNAME` subdomains.
2. Takes each record's `comment` (on the Cloudflare side) as the monitor description — descriptions live in the cloud, no local source file.
3. Lists UptimeRobot monitors and computes the diff.
4. Auto-creates monitors for missing subdomains (requires `UR_WRITE_API_KEY`).
5. Regenerates `server/data/monitor-descriptions.json`, which `/api/status` reads to inject descriptions.

Run it manually:

```bash
# Preview only (no monitor creation)
CLOUDFLARE_API_TOKEN=xxx UR_API_KEY=xxx node scripts/sync-monitors.mjs --dry-run

# Full sync (creates missing monitors, regenerates description JSON)
CLOUDFLARE_API_TOKEN=xxx UR_API_KEY=xxx UR_WRITE_API_KEY=xxx node scripts/sync-monitors.mjs
```

## Scheduled Sync

`.github/workflows/sync-monitors.yml` runs the sync **on the 1st of every month at 03:00 UTC**, then commits the regenerated `monitor-descriptions.json` back to the repo. It can also be triggered manually from the Actions tab.

Required GitHub Secrets (Settings → Secrets and variables → Actions):

- `CLOUDFLARE_API_TOKEN`
- `UR_API_KEY`
- `UR_WRITE_API_KEY`

## Monitor Descriptions

- Descriptions are read from the `comment` field of Cloudflare DNS records (A/AAAA/CNAME). Edit them in the Cloudflare dashboard, not in this repo.
- MX/TXT records' comments are for the DNS panel only and are not used for monitor matching.
- Subdomains with no `comment` are still monitored if they have a DNS record, but show an empty description.
- `server/data/monitor-descriptions.json` is auto-generated — do not edit it manually.

## References

- [uptime-status](https://github.com/yb/uptime-status)
- [kener](https://github.com/rajnandan1/kener)
- [knloop-service-status](https://github.com/shadowqcom/knloop-service-status)
