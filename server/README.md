# Sync server on the Raspberry Pi (M3s)

Setup guide for the self-hosted sync server of spec D28: PocketBase on a
Raspberry Pi Zero 2 W, reachable only inside your tailnet through
`tailscale serve`. Plan: `docs/plans/2026-12-19-m3s-sync.md`.

Parts 1–5 set up the server and were used for the M3s spike (can the app on
GitHub Pages reach the Pi from each browser? It can: plan §12). Part 6 adds
the sync collection and the app's account, part 7 the off-Pi backups, and
part 8 is the restore drill.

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
(part 9). The download link is the one on pocketbase.io/docs ("Download for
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

After a boot it starts only once the Pi's clock is right. The Pi Zero has no
clock battery: after a power cut its clock is behind until it reaches a time
server, and a record stored in those minutes would never reach the other
devices. If the Internet is down after a power cut, the server waits for it and
the app says *offline*; nothing is lost, the devices sync later.

**If your service file is older than 2026-12-26**, install this one once. On
the Pi:

```bash
cd /tmp
curl -fLO https://raw.githubusercontent.com/Dewar57/Personal-Optimiser-App/main/server/deploy/pocketbase.service
grep time-wait-sync pocketbase.service   # prints three lines; if none, stop: it is the old file
systemctl cat systemd-time-wait-sync.service | head -3   # must not say "No files found"
timedatectl | grep -E 'synchronized|NTP'   # both lines must say: yes / active
sudo cp /etc/systemd/system/pocketbase.service ~/pocketbase.service.old
sudo install -m 644 pocketbase.service /etc/systemd/system/pocketbase.service
sudo systemctl daemon-reload
sudo systemctl restart pocketbase
systemctl is-active systemd-time-wait-sync pocketbase   # active, active
curl -s http://127.0.0.1:8090/api/health
```

If the clock is not synchronized, do not restart: the server would wait until it
is. Send me the output instead. Then check a real start:

```bash
sudo reboot
# about two minutes later, signed in again:
systemctl is-active systemd-time-wait-sync pocketbase
journalctl -b -o short-precise -u systemd-time-wait-sync -u pocketbase --no-pager | head
```

In the log, `Finished systemd-time-wait-sync.service` comes before
`Started pocketbase.service`. To go back to the old file:
`sudo install -m 644 ~/pocketbase.service.old /etc/systemd/system/pocketbase.service`,
then `daemon-reload` and `restart` as above.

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
  `0 3 * * *`), keep 14 (plan §7). Off-Pi copies come in part 7.
- Mail (SMTP) is not needed: there is no sign-up and no password reset by
  email.

**The spike (M3s commit 1, done):** once the app version with the **Sync
server check** (now Settings → Sync → **Connection check**) is live, run the
check on each browser:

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
Settings → Backup → **Download JSON backup**. Then Settings → **Sync**: server address
`https://<pi-name>.<tailnet>.ts.net`, the account's email and password →
**Sign in** → **Sync now**. Then sign in on each other device. The app keeps
only the sign-in token, never the password.

The first sync of a device sends every record once: in batches when the
Batch Web API is on (part 5), else one request per record, which can take a
few minutes on the Pi. If the rate limiter answers "too many requests", the
app waits and goes on by itself.

## 7. Off-Pi backups

PocketBase's nightly backup (part 5) is on the Pi's SD card, so it does not
count until it is somewhere else (plan §7). `server/deploy/backup.sh`
copies it to two places (plan Q3):

- **the desktop**, over Tailscale, every hour while the desktop is awake. If
  it sleeps for days, the next hourly run catches up. The desktop keeps
  every backup; the script never deletes or overwrites one there.
- **a cloud bucket**, every night at about 03:40, encrypted on the Pi by
  restic. The bucket's provider sees only encrypted data. restic keeps 14
  daily, 8 weekly and 12 monthly snapshots and checks part of the data
  every Sunday.

Only finished backups are copied: at least 10 minutes old and readable as a
zip. The settings, the bucket key and the restic password live in
`/etc/poe-backup/` on the Pi, readable by root only, and never in this
repository.

**1. Install the script (on the Pi).** From the repository folder on your
computer:

```bash
scp server/deploy/backup.sh server/deploy/backup.env.example server/deploy/poe-backup@.service server/deploy/poe-backup-*.timer <user>@pi-sync.local:/tmp/
```

On the Pi:

```bash
sudo apt install -y rsync restic
restic version   # 0.14 or newer
sudo install -m 755 /tmp/backup.sh /usr/local/bin/poe-backup
sudo install -d -m 700 /etc/poe-backup
sudo install -m 600 /tmp/backup.env.example /etc/poe-backup/backup.env
sudo install -m 644 /tmp/poe-backup@.service /tmp/poe-backup-desktop.timer /tmp/poe-backup-cloud.timer /etc/systemd/system/
sudo systemctl daemon-reload
sudo ls /opt/pocketbase/pb_data/backups   # PocketBase's backups; empty until the first nightly one
```

If the last command says the folder does not exist, make one backup now
(admin screen → **Settings → Backups → Initialize new backup**) and look
again. If the backups are somewhere else, put that folder in `BACKUP_DIR`
in `/etc/poe-backup/backup.env`.

**2. The desktop (Linux Mint).** It receives the backups over SSH, with a
key that can only write into one folder. On the desktop:

```bash
sudo apt install -y openssh-server rsync
mkdir -p ~/poe-backups && chmod 700 ~/poe-backups
ls /usr/bin/rrsync   # comes with rsync 3.2.4 and newer (Linux Mint 22 has it)
sudo ufw allow in on tailscale0 to any port 22 proto tcp
sudo ufw enable
sudo ufw status
```

The two `ufw` lines let SSH in over Tailscale only. If `ufw` was already on
with rules of your own, `sudo ufw status` lists them all; check nothing
else changed. If `/usr/bin/rrsync` is missing, tell me before going on.

On the Pi, make the backup key and read the desktop's host key:

```bash
sudo ssh-keygen -t ed25519 -N '' -C 'poe-backup@<pi-name>' -f /etc/poe-backup/id_ed25519
sudo cat /etc/poe-backup/id_ed25519.pub
ssh-keyscan -t ed25519 <desktop-name> | sudo tee /etc/poe-backup/known_hosts >/dev/null
ssh-keygen -lf /etc/poe-backup/known_hosts
```

On the desktop, `ssh-keygen -lf /etc/ssh/ssh_host_ed25519_key.pub` must
print the same fingerprint as the last command on the Pi. If it does not,
stop: something else answered for the desktop's name.

On the desktop, add one line to `~/.ssh/authorized_keys` (create the file
with `mkdir -p ~/.ssh && chmod 700 ~/.ssh` first if needed): the Pi's public
key from above, after this prefix, all on one line:

```text
command="/usr/bin/rrsync -wo /home/<desktop-user>/poe-backups",restrict ssh-ed25519 AAAA… poe-backup@<pi-name>
```

`rrsync -wo` lets the key only write into `~/poe-backups`; `restrict`
allows no shell and no forwarding. Then on the Pi, open
`/etc/poe-backup/backup.env` (`sudo nano /etc/poe-backup/backup.env`), remove
the `#` before `DESKTOP_TARGET` and set it to
`<desktop-user>@<desktop-name>:./`, with the desktop's Tailscale name
(`tailscale status` lists it). Leave the cloud lines commented out until
step 3: a line with an unreplaced `<placeholder>` stops every run. Then
try it:

```bash
sudo poe-backup desktop
```

It prints `desktop has all N finished backups` (or `no finished backup yet`
before the first nightly one), and `~/poe-backups` on the desktop lists
them.

**3. The cloud bucket.** At an S3-compatible storage provider of your
choice, create a private bucket and an access key that can reach only this
bucket. Then on the Pi make the restic password, the key to the encrypted
copies:

```bash
sudo sh -c 'umask 077; head -c 32 /dev/urandom | base64 > /etc/poe-backup/restic-password'
sudo cat /etc/poe-backup/restic-password
```

Save four things in your password manager now: the repository address
(`s3:https://<endpoint>/<bucket>/poe`), the access key id, its secret and
the restic password. Without the password nobody can read the cloud
copies, you included; with these four you can restore without the Pi
(part 8). Put the same values in `/etc/poe-backup/backup.env` and remove
the `#` before those four lines, then create
the repository and make the first copy:

```bash
sudo sh -c 'set -a; . /etc/poe-backup/backup.env; restic init'
sudo poe-backup cloud
```

**4. Turn on the timers:**

```bash
sudo systemctl enable --now poe-backup-desktop.timer poe-backup-cloud.timer
systemctl list-timers 'poe-backup*'
sudo poe-backup status
```

`status` shows the newest finished backup and when each copy last
succeeded. Look at it about once a month; a copy that is days old means the
timer's log has the reason: `journalctl -u poe-backup@cloud -n 50` (or
`@desktop`). restic is kept to a small memory budget next to PocketBase and
AdGuard Home; `systemctl status poe-backup@cloud` shows the peak after a
run.

## 8. Restore drill

Do this once now, and again after large changes to the server (plan §7).
It shows that the backups bring the data back on a machine that has
nothing else, using only what is in your password manager. It runs on the
desktop; the Pi and the devices stay as they are.

**1. Get a backup from the cloud**, as if the Pi were gone. On the desktop:

```bash
sudo apt install -y restic
mkdir -p ~/poe-drill && cd ~/poe-drill
read -rp 'Repository (s3:https://…): ' RESTIC_REPOSITORY; export RESTIC_REPOSITORY
read -rp 'Access key id: ' AWS_ACCESS_KEY_ID; export AWS_ACCESS_KEY_ID
read -rsp 'Access key secret: ' AWS_SECRET_ACCESS_KEY; echo; export AWS_SECRET_ACCESS_KEY
read -rsp 'restic password: ' RESTIC_PASSWORD; echo; export RESTIC_PASSWORD
restic snapshots
restic restore latest --target ~/poe-drill/cloud
NEWEST="$(find ~/poe-drill/cloud -name '*.zip' -printf '%T@ %p\n' | sort -n | tail -n 1 | cut -d' ' -f2-)"
echo "$NEWEST"
ls -lt ~/poe-backups | head -3
```

Paste the `read` lines one at a time and answer each before pasting the
next: pasted together, the following lines can be taken as the answers.
`echo "$NEWEST"` is the newest backup in the cloud, by file time (names do
not sort by date: nightly ones start with `@auto_`). The top line of
`ls -lt` is the newest desktop copy; both should be the same backup.

**2. Start a fresh PocketBase from it**, the pinned version for the
desktop (`linux_amd64`), on a port of its own:

```bash
PB_VERSION=0.43.3
cd ~/poe-drill
curl -fLO "https://ganigeorgiev.com/meta/pocketbase/pocketbase/download/v${PB_VERSION}/pocketbase_${PB_VERSION}_linux_amd64.zip"
unzip -o "pocketbase_${PB_VERSION}_linux_amd64.zip" pocketbase
mkdir pb_data && unzip -q "$NEWEST" -d pb_data
ls pb_data   # auxiliary.db  data.db  types.d.ts
./pocketbase serve --http=127.0.0.1:8091 --dir=pb_data --automigrate=false
```

A backup zip holds the contents of `pb_data` (records, accounts,
settings, the applied migrations), unpacked straight into it (checked on a
real backup, 2026-12-20), so nothing else is needed. Leave this
terminal open.

Before any real data is on the server (the first drill), make test data
first: a separate account (users → New record, e.g. `drill@example.com`),
sign in with it from a private window against the live server, log one
unmistakable day and a workout, then Settings → Backups → **Initialize new
backup**, wait 10 minutes and run `sudo poe-backup desktop` and
`sudo poe-backup cloud` on the Pi. Sign in to the drill server below with
that account, and delete its records and the account on the live server
afterwards.

**3. Sign in from a fresh browser profile.** Open a private window (it
starts with no app data and forgets it when closed), go to the app, Settings →
**Sync**: server address `http://localhost:8091`, the app account's email
and password from the password manager → **Sign in**. If the browser asks
to allow access to devices on the local network, allow it for this drill.

**4. Check the data appears:** Settings → Backup shows the number of day logs,
Body shows the weight of the last weeks, Train → History the workouts. Compare a
few with the iPhone: the same days and workouts, up to last night's
backup.

**5. Clean up:** close the private window, stop PocketBase (Ctrl+C), and
`rm -rf ~/poe-drill`. Write the result below.

| Date | Backup used | Found | Notes |
| --- | --- | --- | --- |
| 2026-12-20 | `pb_backup_personal_optimiser_20261220163043.zip`, from B2 (restic snapshot `9f09890a`); the same file was the newest desktop copy | test account's day (99.9 kg) and workout; 0 conflicts | First drill, test data only (no real data on the server yet). Firefox private window on the desktop, PocketBase 0.43.3 on port 8091. Zip contents unpack straight into `pb_data`. |

**For real, after the Pi's card failed:** new card, parts 1–5 with the same
Tailscale machine name (so the address stays the same). Before starting the
service in part 4, put the newest backup in place:
`sudo -u pocketbase unzip -q <backup>.zip -d /opt/pocketbase/pb_data`. Then
copy the migration (part 6, step 1; it is already applied in the backup,
so nothing changes) and set up part 7 again. Finally, on **every** device
that syncs: Settings → Sync → **After restoring the server from a backup → Send
everything again**. The server then holds everything any device has, also
what changed after the backup.

## 9. Upgrading PocketBase

1. Read the changelog for every version between the pinned one and the new
   one (link on pocketbase.io/docs). Look for breaking changes to rules,
   migrations and the API.
2. On the desktop, in the repo: set `PB_VERSION` and the four zip SHA-256
   values in `server/test/pocketbase.ts` to the new version, then run the
   server tests against it (they download it once; see below). Upgrade the
   Pi only when they pass.

```bash
npm run test:server
```

3. In the admin screen, **Settings → Backups → Initialize new backup**.
4. Then on the Pi, with the new version number in the first line:

```bash
PB_VERSION=0.43.4   # example: the version you upgrade to
sudo systemctl stop pocketbase
cd /tmp
curl -fLO "https://ganigeorgiev.com/meta/pocketbase/pocketbase/download/v${PB_VERSION}/pocketbase_${PB_VERSION}_linux_arm64.zip"
sudo unzip -o "pocketbase_${PB_VERSION}_linux_arm64.zip" pocketbase -d /opt/pocketbase
sudo systemctl start pocketbase
curl -s http://127.0.0.1:8090/api/health
```

5. Update the pinned version at the top of part 3 in this file.

The server tests (`server/test/`) start a throwaway PocketBase on
127.0.0.1 with this repo's migrations and check the rules: sign-up off,
each account sees only its own records, older updates refused, batches
all-or-nothing; then two app databases sync through it. `npm run e2e` also
signs in through the real Sync section against it. Both need the pinned
zip's SHA-256 in `server/test/pocketbase.ts`, or `POCKETBASE_BIN` set to a
binary of the pinned version you already checked; without either, the
Playwright sync test is skipped.

## 10. Moving to another machine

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
| After a boot the server does not start | It waits for the right time: `timedatectl` must say `System clock synchronized: yes`; `systemctl list-jobs` shows what waits. Is the Internet up? |
| Service restarts often | `free -h`; out of memory shows in `journalctl -k`; what uses memory: `ps -eo rss,comm --sort=-rss \| head` |
| Pi gone from the tailnet after months | Key expiry was not disabled (part 2, step 2) |
