# Deploying Techies Help on the SAFC Stats droplet

A step-by-step guide to running techieshelp.com on the same DigitalOcean droplet as safcstats.co.uk, **without touching SAFC Stats**.

**How it stays separate.** Techies Help runs in its own folder (`/opt/techieshelp`), as its own Docker Compose project (`techieshelp`), with its own Postgres container, network and volumes. It listens only on `127.0.0.1:3100`, so no new ports open to the internet. The only shared piece is the web proxy (Caddy or Traefik), and there you just *add* a site. Nothing about SAFC Stats changes.

Allow about an hour. Each step says what you should see before you move on.

---

## Golden rules (read once)

- Run every `docker compose` command **from `/opt/techieshelp`**. Running one from the SAFC Stats folder acts on SAFC Stats.
- Never run `docker system prune -a`, `docker volume prune` or anything with `--volumes` / `-v`. These can delete SAFC Stats data. `docker image prune -f` is safe.
- Before you reload the proxy, always **validate** its config first (step 8). A typo in a shared Caddyfile is the one way this could take SAFC Stats offline.
- Don't change the firewall. Techies Help needs no new open ports.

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

✅ When you're done, `main` contains everything and there are no open PRs.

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

## Step 3: Add swap if memory is tight

Building the site needs up to about 4 GB of memory for a few minutes. If `free -h` shows less than 4 GB in total and the **Swap** line is `0B`, add a 4 GB swap file so the build can't starve SAFC Stats:

```bash
sudo fallocate -l 4G /swapfile
sudo chmod 600 /swapfile
sudo mkswap /swapfile
sudo swapon /swapfile
echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab
free -h   # Swap should now show 4.0Gi
```

Skip this step if you already have swap or 8 GB or more of memory.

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
docker inspect <caddy-container> --format '{{range $k,$v := .NetworkSettings.Networks}}{{$k}} {{end}}'
```

For **C**, copy three values from the SAFC Stats container's Traefik labels into `TRAEFIK_NETWORK`, `TRAEFIK_ENTRYPOINT` and `TRAEFIK_CERTRESOLVER`. Show the labels with:

```bash
docker inspect <safcstats-container> --format '{{json .Config.Labels}}' | tr ',' '\n' | grep traefik
# look for ...entrypoints=XXXX, ...certresolver=XXXX and traefik.docker.network=XXXX
```

To save and exit nano, press Ctrl+O, Enter, then Ctrl+X.

✅ `grep -E '^(PAYLOAD_SECRET|POSTGRES_PASSWORD|COMPOSE_FILE)=' .env` shows long random values for the first two and your choice for `COMPOSE_FILE`.

---

## Step 7: Build and start Techies Help

```bash
cd /opt/techieshelp
nice -n 10 docker compose build      # 5–10 minutes; "nice" keeps SAFC Stats responsive
docker compose up -d
docker compose ps                    # techieshelp and techieshelp-db should be "running"/"healthy"
curl -sI http://127.0.0.1:3100 | head -1
```

✅ The `curl` prints `HTTP/1.1 200 OK`. The first start creates the database tables automatically, so give it about 30 seconds.

If something looks wrong, check the logs: `docker compose logs -f techieshelp` (press Ctrl+C to stop watching).

---

## Step 8: Connect the proxy (the only shared bit)

### A: Caddy on the host

```bash
sudo cp /etc/caddy/Caddyfile /etc/caddy/Caddyfile.bak-$(date +%F)   # backup
cat deploy/Caddyfile.snippet | sudo tee -a /etc/caddy/Caddyfile >/dev/null
sudo caddy validate --config /etc/caddy/Caddyfile                       # must say "Valid configuration"
sudo systemctl reload caddy
```

### B: Caddy in Docker

1. Find the Caddyfile on the host. It's the file mounted to `/etc/caddy/Caddyfile`, which you can see with `docker inspect <caddy-container> --format '{{json .Mounts}}'`.
2. Back it up. Then append the snippet, **changing** `reverse_proxy 127.0.0.1:3100` to `reverse_proxy techieshelp:3000`.
3. Validate and reload:

```bash
docker exec <caddy-container> caddy validate --config /etc/caddy/Caddyfile
docker exec <caddy-container> caddy reload --config /etc/caddy/Caddyfile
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
nice -n 10 docker compose --profile seed run --rm techieshelp-seed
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

When new work is merged to `main`:

```bash
cd /opt/techieshelp
git pull
nice -n 10 docker compose build && docker compose up -d
docker image prune -f        # removes only unused old image layers; safe for SAFC Stats
```

Database changes apply automatically on start.

---

## If something goes wrong

| Symptom | Fix |
|---|---|
| Build stops with `exit code 137` or "Killed" | Out of memory: do step 3 (swap) and build again |
| `502 Bad Gateway` | The app isn't up yet. Run `docker compose ps` and `docker compose logs techieshelp` |
| Browser certificate error | DNS isn't pointing at the droplet yet, or Cloudflare proxying is on. See step 4 |
| `port is already allocated` | Change `127.0.0.1:3100` in `docker-compose.yml` and in the Caddy snippet to another free port, such as 3110 |
| Admin page is blank | Hard refresh. Check `NEXT_PUBLIC_SERVER_URL=https://techieshelp.com` in `.env`, then rebuild |

**To remove Techies Help completely**, take the `techieshelp.com` blocks out of the Caddyfile, validate it and reload. Then run `cd /opt/techieshelp && docker compose down`. Without `-v` this keeps its data; add `-v` only if you really want its database gone. SAFC Stats is unaffected either way.
