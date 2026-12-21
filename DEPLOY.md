# Deploying Techies Help on the SAFC Stats droplet

A step-by-step guide to running techieshelp.com on the same DigitalOcean droplet as safcstats.co.uk, **without touching SAFC Stats**.

**How it stays separate.** Techies Help runs in its own folder (`/opt/techieshelp`), as its own Docker Compose project (`techieshelp`), with its own Postgres container, network and volumes. It listens only on `127.0.0.1:3100`, so no new ports open to the internet. The only shared piece is the web proxy (Caddy or Traefik), and there you just *add* a site. Nothing about SAFC Stats changes.

Allow about an hour. Each step says what you should see before you move on.

**Nothing is built on the droplet.** GitHub Actions builds the image every time `main` changes (`.github/workflows/docker-image.yml`), and the server just downloads it. Building needs about 4 GB of memory, and the droplet has 2 GB shared with SAFC Stats. At runtime Techies Help uses about 270 MB, plus about 40 MB for its database. Both are capped (1 GB and 160 MB) so they can never squeeze SAFC Stats.

---

## Golden rules (read once)

- Run every `docker compose` command **from `/opt/techieshelp`**. Running one from the SAFC Stats folder acts on SAFC Stats.
- Never run `docker system prune -a`, `docker volume prune` or anything with `--volumes` / `-v`. These can delete SAFC Stats data. `docker image prune -f` is safe.
- Before you reload the proxy, always **validate** its config first (step 8). A typo in a shared Caddyfile is the one way this could take SAFC Stats offline.
- Don't change the firewall. Techies Help needs no new open ports.
- Don't build images on the droplet. GitHub builds them; the server only pulls.

---

## Step 0: Take a snapshot (2 minutes, and your undo button)

In the DigitalOcean dashboard, go to **Droplets → your droplet → Snapshots**, then click **Take live snapshot**.

You'll also need:
- SSH access to the droplet as a user who can use `sudo` and `docker`
- Access to the DNS for techieshelp.com
- Owner access to the GitHub repo

---

## Step 1: Merge the code on GitHub

The work is in four stacked pull requests. On GitHub, merge them **in order**: #1, then #2, #3 and #4. For each one:

1. Open the PR, click **Merge pull request**, then **Confirm**.
2. Click **Delete branch**. GitHub then points the next PR at `main` automatically.

Merging into `main` starts the **Build image** workflow. Watch it on the repo's **Actions** tab; it takes about 6–8 minutes the first time.

When it's green, make the image downloadable:
1. Go to your GitHub profile → **Packages** → **techieshelp** → **Package settings**.
2. Under **Danger Zone**, click **Change visibility** and choose **Public**.

The image contains only the site's code, no secrets: those live in `.env` on the server. If you'd rather keep it private, see *Private image* in step 7.

✅ `main` has everything, the Actions run is green, and the **techieshelp** package exists.

---

## Step 2: Look at the server (read-only, changes nothing)

SSH in, then run:

```bash
free -h                      # memory and swap
df -h /                      # disk space: you want at least 10 GB free
docker compose version       # needs v2 (e.g. "Docker Compose version v2.x")
sudo ss -ltnp | grep ':3100' # should print NOTHING (port 3100 is free)
docker ps --format 'table {{.Names}}\t{{.Image}}\t{{.Ports}}'
```

Write down the SAFC Stats container names from the last command. Those are the ones we won't touch.

**Find out what proxy serves SAFC Stats.** Run these:

```bash
systemctl is-active caddy                       # "active" = Caddy on the host  → option A
docker ps --format '{{.Names}} {{.Image}}' | grep -Ei 'caddy|traefik|nginx'
```

| What you see | Your setup |
|---|---|
| `systemctl` says `active` | **A: Caddy on the host** (most common) |
| A container whose image is `caddy` | **B: Caddy in Docker** |
| A container whose image is `traefik` | **C: Traefik** |
| `nginx` | Stop and tell me; the guide needs an Nginx variant |

✅ You know your option (A, B or C), port 3100 is free, and there's enough disk space.

---

## Step 3: Swap and memory (already done on your droplet)

Your droplet already has 4 GB of swap. Docker's live-restore and log limits are set up, and SAFC Stats runs with 1 API worker and a capped Next.js heap. Nothing more to do here. If `free -h` shows **available** under about 350 MB before you start, tell me first.

---

## Step 4: Point the domain at the droplet

At your DNS provider, create (or change) these records:

| Type | Name | Value |
|---|---|---|
| A | `@` (techieshelp.com) | your droplet's IP, the same one safcstats.co.uk uses |
| A | `www` | the same IP |

Delete any old A/AAAA/CNAME records for `@` and `www` left over from the old blog. If you use Cloudflare, set both records to **DNS only** (grey cloud) for now, so the proxy can get the HTTPS certificate.

Check it (it can take a few minutes):

```bash
dig +short techieshelp.com
dig +short www.techieshelp.com
```

✅ Both return the droplet's IP.

---

## Step 5: Get the code onto the server

**If the repo is public:**

```bash
sudo mkdir -p /opt/techieshelp && sudo chown $USER: /opt/techieshelp
git clone https://github.com/allenwhite78/Techieshelp.git /opt/techieshelp
```

**If the repo is private**, use a read-only *deploy key*, which only gives access to this one repo:

```bash
ssh-keygen -t ed25519 -f ~/.ssh/techieshelp_deploy -N "" -C "techieshelp droplet"
cat ~/.ssh/techieshelp_deploy.pub
```

1. Copy the line that the `cat` command prints.
2. On GitHub, go to the repo → **Settings → Deploy keys → Add deploy key**. Paste the line and leave **Allow write access** unticked.
3. Then, back on the server:

```bash
cat >> ~/.ssh/config <<'EOF'
Host github-techieshelp
  HostName github.com
  User git
  IdentityFile ~/.ssh/techieshelp_deploy
  IdentitiesOnly yes
EOF
sudo mkdir -p /opt/techieshelp && sudo chown $USER: /opt/techieshelp
git clone git@github-techieshelp:allenwhite78/Techieshelp.git /opt/techieshelp
```

✅ `ls /opt/techieshelp` shows `docker-compose.yml`, `DEPLOY.md` and the `src` folder.

---

## Step 6: Create the settings file (.env)

```bash
cd /opt/techieshelp
cp .env.example .env
sed -i "s|^PAYLOAD_SECRET=.*|PAYLOAD_SECRET=$(openssl rand -hex 32)|" .env
sed -i "s|^POSTGRES_PASSWORD=.*|POSTGRES_PASSWORD=$(openssl rand -hex 24)|" .env
chmod 600 .env
nano .env
```

In `nano`, set `COMPOSE_FILE` to match your option from step 2. Once it's set, every plain `docker compose` command uses the right files automatically.

| Option | `COMPOSE_FILE=` |
|---|---|
| A: Caddy on host | `docker-compose.yml` (already the default) |
| B: Caddy in Docker | `docker-compose.yml:docker-compose.caddy-docker.yml` |
| C: Traefik | `docker-compose.yml:docker-compose.traefik.yml` |

For **B**, also set `CADDY_NETWORK` to Caddy's network. Find it with:

```bash
docker inspect safc-caddy-1 --format '{{range $k,$v := .NetworkSettings.Networks}}{{$k}} {{end}}'   # probably safc_default
```

For **C**, copy three values from the SAFC Stats container's Traefik labels into `TRAEFIK_NETWORK`, `TRAEFIK_ENTRYPOINT` and `TRAEFIK_CERTRESOLVER`. Show the labels with:

```bash
docker inspect <safcstats-container> --format '{{json .Config.Labels}}' | tr ',' '\n' | grep traefik
# look for ...entrypoints=XXXX, ...certresolver=XXXX and traefik.docker.network=XXXX
```

To save and exit nano, press Ctrl+O, Enter, then Ctrl+X.

✅ `grep -E '^(PAYLOAD_SECRET|POSTGRES_PASSWORD|COMPOSE_FILE)=' .env` shows long random values for the first two and your choice for `COMPOSE_FILE`.

---

## Step 7: Download and start Techies Help

```bash
cd /opt/techieshelp
docker compose pull techieshelp techieshelp-db   # downloads the image GitHub built (~200 MB)
docker compose up -d
docker compose ps                    # techieshelp and techieshelp-db should be "running"/"healthy"
curl -sI http://127.0.0.1:3100 | head -1
free -h                              # "available" should still be 100 MB or more
```

✅ The `curl` prints `HTTP/1.1 200 OK`. The first start creates the database tables automatically, so give it about 30 seconds.

If something looks wrong, check the logs: `docker compose logs -f techieshelp` (press Ctrl+C to stop watching).

**Private image?** If you kept the package private, log in once before pulling. Create a GitHub *classic* personal access token with only the `read:packages` scope, then:

```bash
echo <token> | docker login ghcr.io -u allenwhite78 --password-stdin
```

**Never run `docker compose build` on this droplet.** It would use all the memory and slow SAFC Stats for a long time.

---

## Step 8: Connect the proxy (the only shared bit)

### A: Caddy on the host

```bash
sudo cp /etc/caddy/Caddyfile /etc/caddy/Caddyfile.bak-$(date +%F)   # backup
cat deploy/Caddyfile.snippet | sudo tee -a /etc/caddy/Caddyfile >/dev/null
sudo caddy validate --config /etc/caddy/Caddyfile                       # must say "Valid configuration"
sudo systemctl reload caddy
```

### B: Caddy in Docker (your setup: `safc-caddy-1`, part of the SAFC Stats project)

1. Find the Caddyfile on the host. It's the file mounted to `/etc/caddy/Caddyfile`, probably somewhere in `/opt/safc`. Check with `docker inspect safc-caddy-1 --format '{{json .Mounts}}'`.
2. Back it up. Then append the snippet, **changing** `reverse_proxy 127.0.0.1:3100` to `reverse_proxy techieshelp:3000`.
3. **If you edited the Caddyfile with `sed -i` or an editor that saves a new copy, run `docker restart safc-caddy-1` instead of reload.** Caddy mounts the single file, so it keeps seeing the old copy until it restarts (a 2-second blip for the other sites). Check with `docker exec safc-caddy-1 grep -c techieshelp /etc/caddy/Caddyfile`.
4. Validate and reload. Caddy reloads in place, so SAFC Stats keeps running. Don't restart the container, and don't run `docker compose` in `/opt/safc` for this:

```bash
docker exec safc-caddy-1 caddy validate --config /etc/caddy/Caddyfile
docker exec safc-caddy-1 caddy reload --config /etc/caddy/Caddyfile
```

### C: Traefik

There's nothing to edit. Traefik reads the labels from step 6 and picks the site up by itself within a few seconds. Check with `docker logs <traefik-container> --since 2m`.

**If validate fails, don't reload.** Restore the backup (`sudo cp /etc/caddy/Caddyfile.bak-… /etc/caddy/Caddyfile`) and SAFC Stats is untouched.

---

## Step 9: Check both sites

```bash
curl -sI https://techieshelp.com | head -1          # HTTP/2 200
curl -sI https://www.techieshelp.com | grep -i location   # → https://techieshelp.com/
curl -sI https://techieshelp.com/some-old-blog-post | grep -i location   # → https://techieshelp.com/
curl -sI https://safcstats.co.uk | head -1          # still 200 ✔
```

Open https://techieshelp.com in a browser. The first HTTPS certificate can take a minute to issue.

---

## Step 10: Create your admin account and starter content

1. Go to **https://techieshelp.com/admin**. The first visit asks you to create the admin user, so use a strong password.
2. Load the starter content: all the tools, categories, tags and the two articles.

```bash
cd /opt/techieshelp
docker compose --profile seed pull techieshelp-seed   # larger image (~1 GB), only needed once
docker compose --profile seed run --rm techieshelp-seed
docker image rm ghcr.io/allenwhite78/techieshelp:seed   # free the disk space again
```

3. In the admin, edit **Authors** with your real name, photo and LinkedIn. Then review both articles.

---

## Step 11: Analytics and search

1. **Google Analytics:** in the admin, go to **Settings → Analytics & Ads** and paste your GA4 ID (`G-…`).
2. **Search Console:** add `techieshelp.com` as a *Domain* property and verify it with the DNS TXT record. Then submit `https://techieshelp.com/sitemap.xml`.
3. **AdSense** (later): see the README.

---

## Step 12: Nightly backups

```bash
chmod +x /opt/techieshelp/deploy/backup.sh
/opt/techieshelp/deploy/backup.sh && ls -lh /opt/techieshelp/backups   # test it once
( crontab -l 2>/dev/null; echo "15 3 * * * /opt/techieshelp/deploy/backup.sh >> /opt/techieshelp/backups/cron.log 2>&1" ) | crontab -
```

This keeps 14 days of database and upload backups. It runs at 03:15, so it doesn't collide with any SAFC Stats job on the hour. DigitalOcean's weekly droplet backups are worth turning on as well.

---

## Updating the site later

Merge to `main`, wait for the green tick on the **Actions** tab, then on the server:

```bash
cd /opt/techieshelp
git pull                       # picks up compose/config changes
docker compose pull techieshelp && docker compose up -d
docker image prune -f          # removes the previous image; safe for SAFC Stats
```

Database changes apply automatically on start.

**When a release adds or finishes tools**, update the tool pages too. This makes new tools live and fills in their features and FAQs, but never touches text you've edited in the admin:

```bash
docker compose --profile seed pull techieshelp-seed
docker compose --profile seed run --rm techieshelp-seed npm run sync:tools
docker image rm ghcr.io/allenwhite78/techieshelp:seed
```

It ends with `[sync] done ✓ … created, … updated`. To refresh one tool's features, how-to and FAQs from the code after a release that rewrites them (this overwrites admin edits to those three sections and the SEO title and description, for that tool only), add `-e SYNC_FORCE_CONTENT=<tool-slug>` after `run --rm`. To roll back, set `TH_TAG=<previous commit sha>` in `.env` and run `docker compose up -d`. Every build is also tagged with its commit.

**When a release adds articles** (Markdown files in `src/seed/articles/`), import them. New articles are published with their SEO title, meta description, FAQs, topics and tags filled in, and linked to their tool so they show under "Related reading" on that tool's page. Articles that already exist are skipped, so admin edits win:

```bash
docker compose --profile seed pull techieshelp-seed
docker compose --profile seed run --rm techieshelp-seed npm run import:articles
docker image rm ghcr.io/allenwhite78/techieshelp:seed
```

It ends with `[articles] done ✓ … created, … updated, … skipped`. Run `sync:tools` first if the release also adds tools. Add `-e ARTICLES_DRAFT=1` after `run --rm` to create new articles as drafts instead, or `-e ARTICLES_UPDATE=<article-slug>` to overwrite one article from the code.

**When a release adds or finishes walkthroughs** (`src/walkthroughs/`), sync their pages. It creates every walkthrough in the catalogue (planned ones show as "coming soon" and aren't indexed), updates status and category from the code, and fills intro text and related links only where they're empty:

```bash
docker compose --profile seed pull techieshelp-seed
docker compose --profile seed run --rm techieshelp-seed npm run sync:walkthroughs
docker image rm ghcr.io/allenwhite78/techieshelp:seed
```

It ends with `[walkthroughs] done ✓ … created, … updated`. Run it after `sync:tools` and `import:articles`, so related tools and articles can be linked.

**When a release adds or changes templates** (`templates/content/`, `src/templates/`), the Word and PowerPoint files, previews and PDF are already in the new image (GitHub Actions builds them). Sync the pages:

```bash
docker compose --profile seed pull techieshelp-seed
docker compose --profile seed run --rm techieshelp-seed npm run sync:templates
docker image rm ghcr.io/allenwhite78/techieshelp:seed
```

It ends with `[templates] done ✓ … created, … updated`. A template stays "coming soon" (not indexed, no downloads) until you tick **QA checked** on it in the admin (**Content → Templates**). Tick it only after opening the current files from the template's page in real Office: fonts, placeholders and prompts, heading numbering, contents update (Word), layouts (PowerPoint), a re-colour test with Design → Colors, and print preview. Note what you checked in **QA notes**. Never set `CI_MARK_TEMPLATES_QA` on the server: it's only for the SEO check in CI.

**Patch Tuesday bot (one-off set-up).** The monthly Patch Tuesday pages are written by a bot that runs in GitHub Actions, never on the droplet. It signs in to the site's API as its own limited user:

1. In the admin, go to **Users → Create new**. Email `patch-bot@techieshelp.com` (it never receives mail), any long random password, **Role: Patch Tuesday bot (API only)**. Tick **Enable API key**, then save and copy the key it shows.
2. On GitHub: **Settings → Secrets and variables → Actions → New repository secret**, name `PAYLOAD_PATCH_BOT_KEY`, value the key. Never paste it anywhere else.
3. **Actions → Patch Tuesday → Run workflow**, `backfill` = `6`. After about five minutes the last six months appear at `/patch-tuesday`.

From then on it runs by itself: hourly from 17:00 to 21:00 UTC every Tuesday, and every morning at 06:30 UTC. If something needs a look it opens a GitHub issue labelled `patch-tuesday`, and GitHub emails you. The bot user can only read and write Patch Tuesday releases: it can't open the admin or touch anything else. To revoke it, untick **Enable API key** on that user.

---

## Restoring from a backup

Backups are in `/opt/techieshelp/backups` (`db-<date>.sql.gz` and `media-<date>.tgz`). Restoring replaces the Techies Help database only; SAFC Stats has its own and is untouched.

```bash
cd /opt/techieshelp
ls -lt backups | head                                  # pick the file to restore
docker compose stop techieshelp                        # stop the site, keep the database running
docker exec techieshelp-db psql -U techieshelp -d postgres -c "DROP DATABASE techieshelp WITH (FORCE);"
docker exec techieshelp-db psql -U techieshelp -d postgres -c "CREATE DATABASE techieshelp OWNER techieshelp;"
gunzip -c backups/db-YYYYMMDD-HHMM.sql.gz | docker exec -i techieshelp-db psql -U techieshelp -d techieshelp -q
docker compose up -d techieshelp                       # migrations newer than the backup run on start
```

To restore uploads as well:

```bash
docker run --rm -v techieshelp_techieshelp_media:/m -v "$PWD/backups":/b alpine sh -c "rm -rf /m/* && tar xzf /b/media-YYYYMMDD-HHMM.tgz -C /m"
```

Check the site, then `docker compose logs --tail 50 techieshelp` for errors.

---

## If something goes wrong

| Symptom | Fix |
|---|---|
| `docker compose pull` says *denied* or *unauthorized* | The package is private: make it public (step 1) or log in (step 7) |
| `techieshelp` keeps restarting with exit code 137 | It hit its 1 GB cap: tell me, or raise `mem_limit` in `docker-compose.yml` if `free -h` has room |
| `502 Bad Gateway` | The app isn't up yet. Run `docker compose ps` and `docker compose logs techieshelp` |
| Browser certificate error | DNS isn't pointing at the droplet yet, or Cloudflare proxying is on. See step 4 |
| `port is already allocated` | Change `127.0.0.1:3100` in `docker-compose.yml` and in the Caddy snippet to another free port, such as 3110 |
| Admin page is blank | Hard refresh. The site address is baked in at build time (GitHub repo variable `NEXT_PUBLIC_SERVER_URL`, default `https://techieshelp.com`) |

**To remove Techies Help completely**, take the `techieshelp.com` blocks out of the Caddyfile, validate it and reload. Then run `cd /opt/techieshelp && docker compose down`. Without `-v` this keeps its data; add `-v` only if you really want its database gone. SAFC Stats is unaffected either way.

---

## Site stats (our own cookieless counts)

- **What it is:** Engagement → Site stats in the admin. It counts page views, visitors (a daily hash, never an IP address), referrer domains, devices, browsers, 404s and tool events as daily totals. No cookies, nothing stored in visitors' browsers, no consent prompt.
- **Turning it off:** untick **Collect site stats** in the admin. To force it off on the server, add `SITE_STATS: "off"` under `environment:` for `techieshelp` in `docker-compose.yml`, then `docker compose up -d techieshelp`. The environment setting wins.
- **Size:** the admin page shows each stats table's size against a cap (500 MB by default). Over 90%, the nightly job rolls the oldest month up early; at the cap, collection pauses by itself. The site never slows because of it.
- **The nightly job** runs inside the app (the first write after midnight UTC). It needs no secret, cron or workflow. Its runs, exports and clears are listed on the Settings page.
- **Backups:** the stats tables are ordinary tables in the Techies Help database, so the normal database backup includes them.
