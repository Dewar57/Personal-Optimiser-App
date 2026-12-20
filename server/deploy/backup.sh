#!/usr/bin/env bash
# Off-Pi copies of PocketBase's nightly backups (spec D28, M3s plan §7).
# Set up and restore: server/README.md, parts 7 and 8.
#
#   poe-backup desktop   copy finished backups the desktop does not have yet,
#                        over SSH (Tailscale). A desktop that is asleep is
#                        skipped; the next hourly run catches up.
#   poe-backup cloud     restic snapshot of the finished backups to the
#                        encrypted cloud repository; keeps 14 daily, 8 weekly,
#                        12 monthly snapshots; checks 5 % of the data on Sundays.
#   poe-backup status    when each copy last succeeded, and the newest backup.
#
# Settings: /etc/poe-backup/backup.env (from backup.env.example), root only.
# A backup counts as finished once it is MIN_AGE_MIN minutes old and unzip
# can read it, so a zip still being written is never copied.
set -euo pipefail

CONFIG="${POE_BACKUP_CONFIG:-/etc/poe-backup/backup.env}"
STATE_DIR="${POE_BACKUP_STATE:-/var/lib/poe-backup}"

log() { echo "poe-backup: $*"; }
die() {
  echo "poe-backup: $*" >&2
  exit 1
}

[ -r "$CONFIG" ] || die "cannot read settings $CONFIG (copy backup.env.example there)"
# shellcheck source=/dev/null
. "$CONFIG"
BACKUP_DIR="${BACKUP_DIR:-/opt/pocketbase/pb_data/backups}"
MIN_AGE_MIN="${MIN_AGE_MIN:-10}"

# Names of finished backups, oldest first, by file time: PocketBase names
# nightly backups @auto_pb_backup_… and manual ones pb_backup_…, so the
# names do not sort by date.
finished_backups() {
  [ -d "$BACKUP_DIR" ] || die "no backup folder $BACKUP_DIR (are PocketBase's nightly backups on?)"
  find "$BACKUP_DIR" -maxdepth 1 -type f -name '*.zip' -mmin +"$MIN_AGE_MIN" -printf '%T@ %f\n' | sort -n | cut -d ' ' -f 2- |
    while IFS= read -r name; do
      if unzip -tqq "$BACKUP_DIR/$name" >/dev/null 2>&1; then
        echo "$name"
      else
        log "skipping $name: unzip cannot read it" >&2
      fi
    done
}

mark_done() {
  mkdir -p "$STATE_DIR"
  date -u +%Y-%m-%dT%H:%M:%SZ >"$STATE_DIR/last-$1"
}

to_desktop() {
  : "${DESKTOP_TARGET:?set DESKTOP_TARGET in $CONFIG}"
  local list
  list="$(mktemp)"
  # shellcheck disable=SC2064 # expand now: the list is local
  trap "rm -f '$list'" RETURN
  finished_backups >"$list"
  if [ ! -s "$list" ]; then
    log "no finished backup in $BACKUP_DIR yet"
    return 0
  fi
  local rsh="${DESKTOP_RSH:-ssh -o BatchMode=yes -o ConnectTimeout=20 -o ServerAliveInterval=15 -o IdentitiesOnly=yes -i /etc/poe-backup/id_ed25519 -o UserKnownHostsFile=/etc/poe-backup/known_hosts -o StrictHostKeyChecking=yes}"
  local status=0
  # --ignore-existing: a backup is copied once and never overwritten or
  # deleted there; the desktop keeps every one (they are small).
  rsync --archive --ignore-existing --chmod=F600 --timeout=120 -e "$rsh" \
    --files-from="$list" "$BACKUP_DIR/" "$DESKTOP_TARGET" || status=$?
  if [ "$status" -eq 255 ]; then
    # ssh could not connect: the desktop is asleep or offline.
    log "desktop not reachable; the next run catches up"
    return 0
  fi
  [ "$status" -eq 0 ] || die "copy to the desktop failed (rsync exit $status)"
  mark_done desktop
  log "desktop has all $(wc -l <"$list" | tr -d ' ') finished backups"
}

to_cloud() {
  : "${RESTIC_REPOSITORY:?set RESTIC_REPOSITORY in $CONFIG}"
  : "${RESTIC_PASSWORD_FILE:?set RESTIC_PASSWORD_FILE in $CONFIG}"
  export RESTIC_REPOSITORY RESTIC_PASSWORD_FILE
  [ -z "${AWS_ACCESS_KEY_ID:-}" ] || export AWS_ACCESS_KEY_ID AWS_SECRET_ACCESS_KEY
  local list
  list="$(mktemp)"
  # shellcheck disable=SC2064 # expand now: the list is local
  trap "rm -f '$list'" RETURN
  finished_backups | sed "s|^|$BACKUP_DIR/|" >"$list"
  if [ ! -s "$list" ]; then
    log "no finished backup in $BACKUP_DIR yet"
    return 0
  fi
  restic cat config >/dev/null || die "cannot open the restic repository (created it with 'restic init'? README part 7)"
  restic backup --quiet --host poe-pi --tag pocketbase --files-from-verbatim "$list"
  # Each snapshot lists that night's files, so group by host and tag, not by paths.
  restic forget --quiet --host poe-pi --tag pocketbase --group-by host,tags \
    --keep-daily 14 --keep-weekly 8 --keep-monthly 12 --prune
  if [ "$(date +%u)" = 7 ]; then
    restic check --read-data-subset=5%
  fi
  mark_done cloud
  log "cloud snapshot done"
}

show_status() {
  local newest
  newest="$(finished_backups | tail -n 1)"
  echo "newest finished backup: ${newest:-none}"
  for target in desktop cloud; do
    if [ -r "$STATE_DIR/last-$target" ]; then
      echo "last copy to $target: $(cat "$STATE_DIR/last-$target")"
    else
      echo "last copy to $target: never"
    fi
  done
}

case "${1:-}" in
  desktop) to_desktop ;;
  cloud) to_cloud ;;
  status) show_status ;;
  *) die "usage: poe-backup desktop|cloud|status" ;;
esac
