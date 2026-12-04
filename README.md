# Techies Help: techieshelp.com

Free, practical tools and practitioner-written insight for IT engineers and architects, with a back end for sponsorship, ads, analytics and SEO.

**Building a tool?** Read [APP_PRINCIPLES.md](APP_PRINCIPLES.md) first. What to build next is in [ROADMAP.md](ROADMAP.md).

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

---

## Deploy on the SAFC Stats droplet

1. **DNS:** point `techieshelp.com` and `www` (A records) at the droplet.
2. **Copy the project** to the server (for example `/opt/techieshelp`) and create `.env`:
   ```bash
   cp .env.example .env
   # set PAYLOAD_SECRET (openssl rand -hex 32) and POSTGRES_PASSWORD
   ```
3. **Start it.** Pick the command that matches what fronts SAFC Stats:
   ```bash
   # Caddy
   docker compose up -d --build
   # then add deploy/Caddyfile.snippet to your Caddyfile and `caddy reload`

   # Traefik (set TRAEFIK_NETWORK / ENTRYPOINT / CERTRESOLVER in .env to match SAFC Stats' labels)
   docker compose -f docker-compose.yml -f docker-compose.traefik.yml up -d --build
   ```
   The database schema is created automatically on first start (migrations in `src/migrations`).
4. **Create your admin user** at `https://techieshelp.com/admin`. The first visit asks you to register one.
5. **Optional starter content** (4 tools, 6 categories, 2 articles, author profile):
   ```bash
   SEED_AUTHOR_NAME="Your Name" docker compose --profile seed run --rm techieshelp-seed
   ```
   Then edit **Authors** with your real name, photo, LinkedIn and bio. Review the two starter articles before keeping them published.
6. **Analytics:** Settings → Analytics & Ads → paste your GA4 Measurement ID (`G-…`).
7. **Search Console:** verify the domain (a DNS TXT record is best) and submit `https://techieshelp.com/sitemap.xml`.
8. **Backups:** `deploy/backup.sh` (database + uploads, keeps 14 days). Add it to cron.

### Turning on AdSense

1. Apply in AdSense with the domain. Paste your `ca-pub-…` ID in settings and tick **AdSense enabled**. `ads.txt` updates automatically.
2. **UK/EEA rule:** Google requires a *Google-certified* consent tool to serve ads to UK/EEA visitors. In AdSense, go to **Privacy & messaging** and publish a GDPR message. Then set **Consent mode** to *Google certified CMP*. Until then, the built-in banner covers GA4 and your direct sponsor ads.
3. Create ad units in AdSense and add them under **Ad placements** with source *AdSense*.

### Updating

```bash
git pull   # or copy the new files
docker compose up -d --build   # (add the Traefik -f flags if you use them)
```

If you change collections or fields, create a migration first on your dev machine: `npm run payload migrate:create <name>`.

---

## Local development

```bash
npm install
cp .env.example .env   # point DATABASE_URL at a local Postgres
npm run dev            # http://localhost:3000, admin at /admin
npm run seed           # optional starter content
```

In dev, the schema is pushed automatically. Don't point dev mode at the production database. Production uses migrations.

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
