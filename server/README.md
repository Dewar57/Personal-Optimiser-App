# Sync server on the Raspberry Pi (M3s)

Setup guide for the self-hosted sync server of spec D28: PocketBase on a
Raspberry Pi Zero 2 W, reachable only inside your tailnet through
`tailscale serve`. Plan: `docs/plans/2026-12-19-m3s-sync.md`.

Parts 1–5 set up the server and were used for the M3s spike (can the app on
GitHub Pages reach the Pi from each browser? It can: plan §12). Part 6 adds
the sync collection and the app's account.

Checked on 2026-12-19 against the Tailscale docs (install, Serve, HTTPS
certificates, key expiry) and the PocketBase docs ("Introduction", "Going
to production"). PocketBase's command-line flags used here were checked in
its source code at v0.40.6. Part 4 asks you to confirm them on the Pi.

Placeholders used below:

| Placeholder | Meaning |
| --- | --- |
| `<pi-name>` | The Pi's machine name in Tailscale, e.g. `pi-sync` |
| `<tailnet>` | Your tailnet's DNS name, shown on the DNS page of the Tailscale admin console (e.g. `tail1234`) |
| `<user>` | Your login user on the Pi |

The server URL is `https://<pi-name>.<tailnet>.ts.net`. Do not commit your
real hostname or tailnet name to this repository: the Pages site and the
repository are public (spec §11).

## 0. What you need

- Raspberry Pi Zero 2 W with a good micro-USB power supply (the official one).
- A high-endurance or A2 microSD card, 16–32 GB (plan Q4). Not the card from a
  starter kit.
- A computer with Raspberry Pi Imager and an SSH client (macOS, Windows and
  Linux have `ssh` built in).
- The Tailscale app on the iPhone and on each desktop.

**If your Pi is already running and on Tailscale**, check what it has first:

```bash
uname -m              # aarch64 = 64-bit OS (needed); armv7l = 32-bit
cat /etc/os-release   # Raspberry Pi OS version
tailscale version
tailscale status      # the Pi and your other devices
free -h; df -h /      # memory and free space
```

On `aarch64` with Tailscale working, skip to part 2, step 2. On `armv7l`
(32-bit), do not reflash a Pi that already does other jobs (for example
wake-on-LAN for a desktop): send me the output first, and we pick a
PocketBase build for it instead.

Nothing in this guide changes what else runs on the Pi. PocketBase listens
only on `127.0.0.1:8090`, and `tailscale serve` adds HTTPS on port 443 of
the Pi's tailnet address. Renaming the Pi in Tailscale (part 2, step 2)
changes its MagicDNS name, so anything that reaches the Pi by name (an SSH
shortcut, a wake-on-LAN script on another device) needs the new name.

## 1. Flash Raspberry Pi OS Lite (64-bit)

1. Open Raspberry Pi Imager. Device: **Raspberry Pi Zero 2 W**. OS:
   **Raspberry Pi OS (other) → Raspberry Pi OS Lite (64-bit)**. Storage:
   the microSD card.
2. In the OS customisation settings:
   - **Hostname:** a neutral name such as `pi-sync`. With HTTPS on, the
     machine name is published in public certificate logs (part 2), so it
     must not contain your name or anything personal.
   - **User name and password:** your own (`<user>`).
   - **Wi-Fi:** your network (the Zero 2 W has 2.4 GHz only), country `CZ`.
   - **Time zone:** Europe/Prague.
   - **SSH:** enable, with public-key authentication only, and paste your
     public key (`ssh-keygen -t ed25519` creates one if you have none).
3. Write the card, put it in the Pi, power it on, wait two or three minutes.
4. From the computer: `ssh <user>@pi-sync.local` (or the Pi's IP address from
   your router's list).
5. Update the system, then reboot:

```bash
sudo apt update && sudo apt full-upgrade -y
sudo reboot
```

## 2. Tailscale

**On the Pi:**

1. Install and sign in (the second command prints a link; open it on any
   device and sign in with your Tailscale account):

```bash
curl -fsSL https://tailscale.com/install.sh | sh
sudo tailscale up
```

**In the Tailscale admin console** (login.tailscale.com, on any device):

2. **Machines** page: check the Pi's name (rename it with the **⋯** menu if
   needed, before part 3), then **⋯ → Disable key expiry**. Without this the
   Pi drops out of the tailnet after 180 days until someone signs it in
   again.
3. **DNS** page: enable **MagicDNS** if it is off. Under **HTTPS
   Certificates**, select **Enable HTTPS** and acknowledge the notice: your
   machine names and your tailnet DNS name are published in the public
   Certificate Transparency logs. Access to the machines stays restricted
   to your tailnet. Note the tailnet DNS name shown on this page
   (`<tailnet>.ts.net`).

**On the iPhone and the desktops:**

4. Install the Tailscale app, sign in with the same account and switch the
   VPN on. The app shows the Pi in its device list. Sync works only while
   Tailscale is connected on that device (plan §11).

## 3. PocketBase

Pinned version: **0.43.3** (the newest on pocketbase.io on 2026-12-19).
PocketBase is not yet at 1.0, so read its changelog before every upgrade
(part 7). The download link is the one on pocketbase.io/docs ("Download for
Linux ARM64"). Since v0.40.6 the releases are no longer published on
GitHub.

```bash
PB_VERSION=0.43.3
sudo apt install -y unzip
sudo useradd --system --home-dir /opt/pocketbase --shell /usr/sbin/nologin pocketbase
sudo install -d -o root -g root -m 755 /opt/pocketbase /opt/pocketbase/pb_migrations /opt/pocketbase/pb_hooks
sudo install -d -o pocketbase -g pocketbase -m 700 /opt/pocketbase/pb_data
cd /tmp
curl -fLO "https://ganigeorgiev.com/meta/pocketbase/pocketbase/download/v${PB_VERSION}/pocketbase_${PB_VERSION}_linux_arm64.zip"
sudo unzip -o "pocketbase_${PB_VERSION}_linux_arm64.zip" pocketbase -d /opt/pocketbase
/opt/pocketbase/pocketbase --version
```

If the download page lists a SHA-256 checksum, compare it with
`sha256sum pocketbase_${PB_VERSION}_linux_arm64.zip` before unzipping.

The binary and the migrations folder belong to root, and only the data
folder `pb_data` is writable by the service. So PocketBase cannot replace
its own program or migrations.

**Confirm the flags** this guide uses exist in your version. Each command
should print the flag's line:

```bash
/opt/pocketbase/pocketbase serve --help | grep -E -- '--(origins|http|automigrate)'
/opt/pocketbase/pocketbase superuser --help | grep upsert
```

If one is missing, stop and tell me before going on.

**Create the admin account** (the "superuser"). The password is read without
showing it and is not saved in the shell history:

```bash
read -rp "Admin email: " PB_EMAIL
read -rsp "Admin password: " PB_PASS; echo
sudo -u pocketbase /opt/pocketbase/pocketbase superuser upsert "$PB_EMAIL" "$PB_PASS" --dir=/opt/pocketbase/pb_data
unset PB_PASS
```

Keep this password in your password manager. The app never uses it: the
app signs in with a separate user account (part 6).

## 4. Run it as a service

Copy `server/deploy/pocketbase.service` from this repository to the Pi.
Run this from the repository folder on your computer:

```bash
scp server/deploy/pocketbase.service <user>@pi-sync.local:/tmp/
```

Then on the Pi:

```bash
sudo install -m 644 /tmp/pocketbase.service /etc/systemd/system/pocketbase.service
sudo systemctl daemon-reload
sudo systemctl enable --now pocketbase
systemctl status pocketbase --no-pager
curl -s http://127.0.0.1:8090/api/health
```

The last command should print
`{"message":"API is healthy.","code":200,"data":{...}}`.

What the service does: PocketBase listens on `127.0.0.1:8090`, on this
machine only. It accepts calls from one web page,
`https://dewar57.github.io`, the app on GitHub Pages. Collections change
only through the migrations in this repository. Logs:
`journalctl -u pocketbase -n 50`.

## 5. Publish it to your tailnet

```bash
sudo tailscale serve --bg 8090
tailscale serve status
```

`tailscale serve status` shows
`https://<pi-name>.<tailnet>.ts.net` with `|-- / proxy http://127.0.0.1:8090`.
The `--bg` flag keeps it running after reboots. To stop it:
`sudo tailscale serve reset`.

Serve shares the service with your tailnet only. Funnel is what would make
it public, and this guide never turns it on. To check that nothing is
public, run `tailscale funnel status`.

**Check from the iPhone** (Tailscale connected): open
`https://<pi-name>.<tailnet>.ts.net/api/health` in Safari. You should see the
same "API is healthy" text. The first request can take a few seconds while
the certificate is issued. Switch Tailscale off and reload: the page should
no longer load. That confirms the server is not on the internet.

**Admin screen:** `https://<pi-name>.<tailnet>.ts.net/_/`, sign in with the
superuser account from part 3. Set these now:

- **Settings → Application:** set the application name and set the
  application URL to the server URL. Turn on the rate limiter (PocketBase
  docs: "highly recommended") with its default rules, and the Batch Web API
  (the sync client pushes in batches when it is on, plan §4). Leave
  Superuser IPs and IP proxy headers off: every request reaches PocketBase
  from `127.0.0.1` through `tailscale serve`, so neither would tell devices
  apart.
- **Settings → Backups:** automatic backups nightly (for example cron
  `0 3 * * *`), keep 14 (plan §7). Off-Pi copies come in part 6.
- Mail (SMTP) is not needed: there is no sign-up and no password reset by
  email.

**The spike (M3s commit 1):** once the app version with Data → **Sync
server check** is live, run the check on each browser:

1. the installed app on the iPhone;
2. Safari on the iPhone, without installing the app;
3. each desktop browser you use (Safari on macOS, Chrome, Firefox).

Paste the server URL and press **Check**. Send me a screenshot of each
result: they decide whether the app can stay on GitHub Pages (plan Q1).

## 6. Sync collection and the app's account

The collection the app syncs into, its access rules and the account settings
are one migration in this repository, `server/pb_migrations/`. PocketBase
applies migrations it has not applied yet each time it starts.

What the migration sets up:

- a `records` collection: one row per app record (day log, exercise,
  workout, routine, settings), owned by one account. Each account sees and
  changes only its own rows.
- last-write-wins on the server: an update is accepted only if it is newer
  than the stored version (plan §3). Rows are never deleted through the
  API; a deletion is stored as a marker, so every device learns about it.
- sign-up off: accounts are created only in the admin screen.
- sign-in lasts 30 days (plan Q5). Every sync renews it.
- no "login from a new location" e-mails (there is no mail server).

**1. Copy the migration to the Pi.** From the repository folder on your
computer:

```bash
scp server/pb_migrations/*.js <user>@pi-sync.local:/tmp/
```

On the Pi:

```bash
sudo install -m 644 /tmp/*_m3s_records.js /opt/pocketbase/pb_migrations/
sudo systemctl restart pocketbase
journalctl -u pocketbase -n 20 --no-pager
```

The log should show no error. In the admin screen
(`https://<pi-name>.<tailnet>.ts.net/_/`), **Collections** now lists
`records`, and **users → ⚙ (collection settings)** shows the create rule as
superuser-only.

**2. Create the app's account.** Admin screen → **Collections → users → New
record**:

- **email:** the address you sign in with (it is not sent anywhere; there is
  no mail server);
- **password:** a long random one from your password manager;
- **verified:** on.

This account is separate from the superuser account of part 3. The app
never sees the superuser password.

**3. Sign in from the app**, on the device with the most data first (plan
§4; for you, the iPhone). Before that, take a JSON backup on every device:
Data → **Download backup**. Then Data → **Sync**: server address
`https://<pi-name>.<tailnet>.ts.net`, the account's email and password →
**Sign in** → **Sync now**. Then sign in on each other device. The app keeps
only the sign-in token, never the password.

The first sync of a device sends every record once: in batches when the
Batch Web API is on (part 5), else one request per record, which can take a
few minutes on the Pi. If the rate limiter answers "too many requests", the
app waits and goes on by itself.

**Later in M3s:** off-Pi backups (`server/deploy/backup.sh`, to the desktop
over Tailscale and to an encrypted cloud bucket with restic, plan §7) and a
restore drill, written down here once done.

## 7. Upgrading PocketBase

1. Read the changelog for every version between the pinned one and the new
   one (link on pocketbase.io/docs). Look for breaking changes to rules,
   migrations and the API.
2. In the admin screen, **Settings → Backups → Initialize new backup**.
3. Then on the Pi, with the new version number in the first line:

```bash
PB_VERSION=0.43.4   # example: the version you upgrade to
sudo systemctl stop pocketbase
cd /tmp
curl -fLO "https://ganigeorgiev.com/meta/pocketbase/pocketbase/download/v${PB_VERSION}/pocketbase_${PB_VERSION}_linux_arm64.zip"
sudo unzip -o "pocketbase_${PB_VERSION}_linux_arm64.zip" pocketbase -d /opt/pocketbase
sudo systemctl start pocketbase
curl -s http://127.0.0.1:8090/api/health
```

4. Update the pinned version at the top of part 3 in this file.

## 8. Moving to another machine

Stop the service, copy `/opt/pocketbase/pb_data`, set up parts 2–5 on the
new machine, and give it the old Tailscale machine name. If the name
changes, change the server URL in the app once. The protocol and the data
stay the same (plan §6).

## Troubleshooting

| Symptom | Check |
| --- | --- |
| Health check fails on the Pi | `systemctl status pocketbase`, `journalctl -u pocketbase -n 50` |
| Works on the Pi, not from the phone | Tailscale connected on the phone? `tailscale serve status` on the Pi |
| Browser opens the URL, but the app's check says "blocked" | The page's origin is not allowed. From a tailnet computer: `curl -si -H 'Origin: https://dewar57.github.io' https://<pi-name>.<tailnet>.ts.net/api/health`, then look for `access-control-allow-origin` |
| Chrome asks to allow access to devices on your local network | Allow it; note it in the spike result |
| Service restarts often | `free -h`; out of memory shows in `journalctl -k`; what uses memory: `ps -eo rss,comm --sort=-rss \| head` |
| Pi gone from the tailnet after months | Key expiry was not disabled (part 2, step 2) |
