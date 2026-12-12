# Techies Help: techieshelp.com

Free, practical tools and practitioner-written insight for IT engineers and architects, with a back end for sponsorship, ads, analytics and SEO.

**Building a tool?** Read [APP_PRINCIPLES.md](APP_PRINCIPLES.md) first. What to build next is in [ROADMAP.md](ROADMAP.md).

**Licence:** all rights reserved. The source is published for viewing only; see [LICENSE](LICENSE). The exceptions keep their own licences:
- the MCP package in `packages/mcp/` is MIT (its own [LICENSE](packages/mcp/LICENSE));
- the downloadable Word and PowerPoint templates carry the licence shown on each template page (CC BY 4.0; the arc42 architecture document is CC BY-SA 4.0);
- the AWS and Azure icons in `public/icons/` stay under their vendors' terms (see the README in each folder).

**Stack:** Next.js 16 (App Router) · Payload CMS 3 (admin at `/admin`) · PostgreSQL 16 · Docker. It's the same style as SAFC Stats, but in its own containers with its own database.

---

## What's in the admin (`/admin`)

| Group | What it's for |
|---|---|
| **Content → Apps & tools** | One page per tool at `/apps/<slug>`. Status (Live / Beta / Coming soon), type (built-in React component, embedded iframe, or external link), features, how-to steps, guide, FAQs, SEO tab, sponsorship. |
| **Content → Articles** | Rich text with **Code**, **Callout** and **Ad break** blocks; key takeaways (TL;DR); FAQs; related tools; drafts with autosave; SEO tab; sponsored-content disclosure. |
| **Content → Authors / Categories / Media** | Real author with credentials and `sameAs` links (an E-E-A-T signal), topic pages at `/topics/<slug>`, and image uploads with focal point and auto sizes. |
| **Monetisation → Sponsors** | Sponsor records: logo, link, private deal notes, and whether they appear in the homepage "Supported by" strip. |
| **Monetisation → Ad placements** | Schedule **direct sponsor** native cards or banners, **AdSense units**, or **custom ad code** (sandboxed) into any slot. You can rotate by weight, set start and end dates, and target by tool or category. Impressions and clicks are counted automatically. |
| **SEO → Redirects** | Map old URLs to new pages (301/302). |
| **SEO → Legacy URL hits** | Every old URL that is still requested, sorted by hits. This tells you which old links are still sending traffic. |
| **Settings → Site settings** | Name, tagline, homepage hero text, announcement bar, socials, contact email. |
| **Settings → Analytics & Ads** | GA4 ID, optional GTM, AdSense publisher ID, auto ads, `ads.txt` extras, "Advertise here" house ads, consent mode, Search Console and Bing verification, AI-crawler allow/block, `llms.txt` intro. **No code changes needed.** |

### Ad slots

`home-below-hero`, `home-mid`, `listing-inline`, `article-top`, `article-inline` (wherever you drop an *Ad break* block), `article-sidebar` (sticky), `article-end`, `app-top`, `app-sidebar`, `app-below` and `footer-banner`.
When a slot is empty it shows an "Advertise here" card linking to `/advertise`. You can switch that off in settings.
To add a new slot, add it to `src/lib/adSlots.ts`, then put `<AdSlot slot="…" />` in a page.

### Old URLs → authority

Any URL that doesn't exist on the new site goes **in one hop**:
1. To its entry in **SEO → Redirects**, if there is one.
2. Otherwise, with a **301 to the homepage**, and the hit is logged in **SEO → Legacy URL hits**.
3. Bot probes (`wp-login.php`, `.env` and so on) get a 404.

> **Tip:** Google treats mass redirects to a homepage as "soft 404s" and passes little value through them. Every few weeks, look at the top of *Legacy URL hits* and give the old URLs that still get hits a Redirect to the most relevant tool or article. That's where the authority is recovered.

---

## SEO / GEO / AI features (built in)

- Per-page titles, descriptions and canonicals, plus Open Graph and Twitter cards. Social images are **auto-generated** at `/og` if you don't upload one.
- JSON-LD: Organization, WebSite with SearchAction, Person (author), TechArticle, WebApplication, HowTo, FAQPage, BreadcrumbList and ItemList.
- `sitemap.xml`, `robots.txt` (AI crawlers allowed or blocked by a toggle), `llms.txt`, `feed.xml` (RSS) and `ads.txt` (generated from your AdSense ID).
- Content patterns AI answers like to quote: Key takeaways boxes, FAQ sections, visible "Updated" dates, named author with credentials, and a table of contents.
- Fast pages: server-rendered, self-hosted fonts (Geist), no CSS framework, minimal client JS, and animations that respect `prefers-reduced-motion`.
- Sponsored links always use `rel="sponsored"`, and paid content is always labelled.
- **Answer-first pages:** every tool, article and walkthrough opens with an “In short” summary, has stable `#anchors` on headings, steps and FAQs, and a clean Markdown twin at the same URL plus `.md` (noindex, linked with `rel="alternate"`). `llms.txt` links to the twins; `/llms-full.txt` has the full text. Rules: `claude/seo-schema-standard.md` in the Project.
- **“Updated” dates** come from `contentUpdatedAt`, which only moves when the content really changes (`src/lib/contentDate.ts`), so syncs and no-op saves don't make pages look new.
- **SEO guard:** `npx tsx scripts/seo-audit/run.ts [--base URL] [--ci]` crawls the site and writes `reports/seo-audit-<date>.md`. The *SEO guard* workflow runs it on every pull request against a freshly seeded build.
- **Measuring AI referrals (GA4, set up once in GA4 itself):** Admin → Data display → Channel groups → create “AI assistants”, matching source `chatgpt.com`, `chat.openai.com`, `perplexity.ai`, `claude.ai`, `copilot.microsoft.com`, `gemini.google.com` and similar, placed above Referral.

---

## Patch Tuesday (automated)

`/patch-tuesday` is written by a bot, not by hand. `.github/workflows/patch-tuesday.yml` runs `scripts/patch-tuesday/run.ts` in GitHub Actions every Tuesday from 17:00 to 21:00 UTC and every morning at 06:30 UTC. It reads Microsoft's public CVRF API, CISA KEV, the Windows update history and KB pages and Windows release health, builds the month with fixed rules (`src/patch-tuesday/guidance.ts`) and publishes it through the Payload API as the `patch-bot` user (secret `PAYLOAD_PATCH_BOT_KEY`). Problems open a GitHub issue labelled `patch-tuesday`.

- Install steps per product are curated in `playbooks/*.md`; run `npm run playbooks` after editing.
- Product names → families: `src/patch-tuesday/families.ts` (an unknown product raises an issue).
- Rebuild a month or backfill: **Actions → Patch Tuesday → Run workflow** (`month` = `2027-Jan`, or `backfill` = `6`, optional dry run).
- Local preview with fixture data: `npm run seed:patch-fixture`.
- Each month also has `.md`, `.json` and `.csv` versions and its own feed at `/patch-tuesday/feed.xml`.

## MCP package (npm and the MCP Registry)

`packages/mcp` is published to npm as `@techieshelp.com/mcp` and listed in the official MCP Registry as **`com.techieshelp/tools`** (`server.json`, and `mcpName` in its `package.json`). Push the tag `mcp-v<version>` (e.g. `mcp-v0.1.0`) and `.github/workflows/publish-mcp.yml` tests, builds, publishes to npm, then registers the same version. A registry failure is reported as an error but never undoes the npm release; re-run the workflow from the Actions tab (it skips npm if that version is already there).

One-off set-up for npm:

1. On npmjs.com, with two-factor authentication on your account, create the free organisation **`techieshelp.com`** (public packages only; `techieshelp` was taken), which gives the `@techieshelp.com` scope.
2. For the first release only, create a granular access token (Read and write on the `@techieshelp.com` scope, **Bypass 2FA** ticked, short expiry) and add it as the repository secret **`NPM_TOKEN`**. A trusted publisher can only be added to a package that already exists, hence the token.
3. After `0.1.0` is on npm: on the package's Settings page, add a **trusted publisher** (GitHub Actions, `allenwhite78/Techieshelp`, workflow `publish-mcp.yml`), then delete the `NPM_TOKEN` secret and the token. Later releases sign in with OIDC and need no token (npm ends direct publishing with tokens in January 2027).

One-off set-up for the registry, which proves we own techieshelp.com with a DNS record:

1. On your own machine (OpenSSL 3; on macOS use Homebrew's `openssl@3`), make a key pair and print the two values:
   ```bash
   openssl genpkey -algorithm Ed25519 -out mcp-registry-key.pem
   echo "TXT value: v=MCPv1; k=ed25519; p=$(openssl pkey -in mcp-registry-key.pem -pubout -outform DER | tail -c 32 | base64)"
   echo "Secret:    $(openssl pkey -in mcp-registry-key.pem -noout -text | grep -A3 'priv:' | tail -n +2 | tr -d ' :\n')"
   ```
2. At your DNS provider, add a **TXT record on the apex `techieshelp.com`** (host `@`) with the TXT value above. Leave the existing SPF and verification TXT records alone; a domain can have several.
3. In GitHub, add the repository secret **`MCP_REGISTRY_PRIVATE_KEY`** with the secret value above (64 hex characters).
4. Keep `mcp-registry-key.pem` somewhere safe offline, or delete it: the secret is all the workflow needs. To rotate, make a new pair, replace the TXT record (remove the old one) and the secret.

## Deploy on the SAFC Stats droplet

Follow **[DEPLOY.md](DEPLOY.md)**: a step-by-step guide covering the snapshot, DNS, git, `.env`, build, Caddy or Traefik, admin user, analytics and backups. Techies Help runs as its own Compose project on `127.0.0.1:3100` with its own database, so SAFC Stats isn't affected.

### Turning on AdSense

1. Apply in AdSense with the domain. Paste your `ca-pub-…` ID in settings and tick **AdSense enabled**. `ads.txt` updates automatically.
2. **UK/EEA rule:** Google requires a *Google-certified* consent tool to serve ads to UK/EEA visitors. In AdSense, go to **Privacy & messaging** and publish a GDPR message. Then set **Consent mode** to *Google certified CMP*. Until then, the built-in banner covers GA4 and your direct sponsor ads.
3. Create ad units in AdSense and add them under **Ad placements** with source *AdSense*.

### Updating

GitHub Actions builds the image on every push to `main` (`ghcr.io/allenwhite78/techieshelp`). On the server:

```bash
cd /opt/techieshelp && git pull
docker compose pull techieshelp && docker compose up -d   # COMPOSE_FILE in .env picks Caddy/Traefik files
docker image prune -f
```

If you change collections or fields, create a migration first on your dev machine: `npm run payload migrate:create <name>`.

### Monitoring

- **Uptime (in the repo):** `.github/workflows/uptime.yml` checks five page types every hour: home, a tool, a guide, `/studio` and `/diagram-studio`. A failed run makes GitHub email the account that owns the workflow. Check *GitHub → Settings → Notifications → Actions → "Send notifications for failed workflows only"* is ticked. To alert another address, add it as the email on that GitHub account, or use the monitors below. Point it at another host with the repository variable `UPTIME_BASE_URL`.
- **Faster alerts (optional, free):** an [UptimeRobot](https://uptimerobot.com) account with five HTTP(S) monitors on the same URLs, at 5-minute intervals, with your email as the alert contact. To change the address later, use *My Settings → Alert contacts*.
- **Droplet memory (DigitalOcean, free):**
  1. Install the metrics agent once: `curl -sSL https://repos.insights.digitalocean.com/install.sh | sudo bash`.
  2. Under *Monitoring → Create alert policy*, add **Memory utilisation above 90% for 5 minutes** and **CPU above 90% for 10 minutes**, for this droplet, alerting by email.
  3. To change the address, edit the policy's notification recipients.
- **Content-Security-Policy reports:** the CSP is report-only for now (`src/lib/securityHeaders.ts`). Browsers report what it would block to `/csp-report`, which logs one line per report with no IPs: `docker logs techieshelp 2>&1 | grep '\[csp\]'`. When the log stays clean for a couple of weeks, switch the header to enforcing.

### Restoring the database alone

`deploy/backup.sh` writes `backups/db-*.sql.gz` nightly. A bad deploy or a bad edit can be undone from one of these without a droplet snapshot restore, which would roll back SAFC Stats too.

```bash
deploy/restore-db.sh test                                  # newest dump into a throwaway container; changes nothing
deploy/restore-db.sh live backups/db-20261211-0300.sql.gz  # replace the live Techies Help database (asks first)
```

The live restore stops the app, takes a safety dump of the current database, restores, and starts the app again; migrations newer than the dump run on start. Media files aren't touched. **Run the `test` form once** to prove the backups restore.

---

## Local development

```bash
npm install
cp .env.example .env   # point DATABASE_URL at a local Postgres
npm run dev            # http://localhost:3000, admin at /admin
npm run seed           # optional starter content
```

In dev, the schema is pushed automatically. Don't point dev mode at the production database. Production uses migrations.

Browser checks against a running site (both need `npx playwright install chromium` once):
- `node scripts/smoke/run.mjs --base http://localhost:3000`: the PR smoke and accessibility test (runs in CI).
- `node scripts/smoke/studio-e2e.mjs --base=http://localhost:3000 [--shots=/tmp/shots]`: the full Diagram Studio pass. It covers each notation, every export, reopening, tablet and phone, and the saving safeguards (a few minutes; run it before Studio changes ship).

## Adding a new tool

Follow [APP_PRINCIPLES.md](APP_PRINCIPLES.md), including its Definition of Done checklist.

1. Create `src/apps/MyTool.tsx`, a `'use client'` component. Use the shared `.tool`, `.field`, `.seg` and `table.result` styles so it matches the site.
2. Register it in `src/apps/registry.tsx` and add the key to `src/apps/options.ts`.
3. In the admin, create an App with type *Built into this site*, pick the component, and write the summary, features, how-to and FAQs.
4. Call `track('app_use', {...})` from `src/lib/track.ts` for GA4 usage events.

A tool built elsewhere, such as a separate Vite app or one built in Claude, can use type **Embedded** with its URL, or **External link**.

## Project map

```
src/
  app/(frontend)/      pages: home, apps, articles, topics, vision, about, advertise, privacy, search, [...legacy]
  app/(payload)/       Payload admin + REST/GraphQL API
  app/                 robots, sitemap, llms.txt, feed.xml, ads.txt, og image, ad click/view tracking
  apps/                coded tools + registry
  collections/ globals/ blocks/   CMS schema
  components/          header, footer, cards, AdSlot, Analytics (GA4 + consent), RichText, hero canvas
  lib/                 data access, SEO/JSON-LD helpers, ad slots
  seed/                starter content
  migrations/          production DB migrations
deploy/                Caddy snippet, backup script
```
