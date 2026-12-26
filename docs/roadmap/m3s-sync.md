# M3s — Self-hosted sync (D28, done 2026-12-20)

Part of the [roadmap](../roadmap.md). Paths such as `research/…` are relative to `docs/`.

**Still open here:** the follow-ups `y-1` to `y-7`, each with its time.

Kuba's plan (2026-12-19): IndexedDB stays primary on every device; a
PocketBase server on his Raspberry Pi, reachable only over Tailscale,
relays changes and keeps a copy; record-level last-write-wins with a
conflict list; nightly backups off the Pi. Commit 1 is a spike on Kuba's
iPhone and desktop browsers (can the Pages origin call the Tailscale host?),
so it needs Kuba's devices. Takes Dexie schema v4, so M3d becomes v5 and
its tables are synced.

Done on 2026-12-19: the Pi setup guide (`server/README.md`, parts 1–5:
Raspberry Pi OS, Tailscale, PocketBase as a service, `tailscale serve`) and
the probe for the spike (Data → Sync server check). The spike passed on
Kuba's devices the same day (plan §12), so the app stays on GitHub Pages.
All commits merged on 2026-12-20 (PRs #11, #12, #14 and #15); the Pi,
backups and restore drill are set up and sync runs with real data (see
*Where we are*).

Deferred: field-level merge. Record-level last-write-wins was chosen on
purpose (sync plan Q2), and the losing side is kept, not dropped. Revisit if
conflicts show up in daily use (review-fixes plan §7).

**Follow-ups from the sync review (decided by Kuba 2026-12-25, `research/repos/sync.md`).** The
design holds. The gaps were found by testing our own code.

- `y-1` **Small fix, before M3g commit 6.** A form that was open while the same record changed on another device asks at *Save*: save mine (the other version goes to the conflict list) or take the other one. Routines, workouts, exercises, settings, food entries; the new forms of M3g from the start. The workout form is filled when *Edit* is tapped, not when the page opens. Text typed in the Log form survives a sync. Foods and recipes refuse to save today; the same two buttons there are a detail for the plan. Look also at what an open form does when the app updates itself
- `y-2` With `y-1`: while records are skipped, "3 records need a newer app" with *Reload* stays, and the mark never says *synced*. A change that waits for the same reason says so
- `y-3` With `y-1`: the server on the Pi starts only when its clock is right. Kuba installs the changed service file once
- `y-4` After M3g part 1: once a week the app compares ids and time stamps with the server and repairs both sides. Also covers a restored server where "Send everything again" was not pressed
- `y-5` Open conflicts go into the JSON backup, with version 5 (M3g commit 6)
- `y-6` Old food entries for `d-5` and `d-6` are filled after a sync, as recipes are recomputed, not in the storage migration. A fill never counts as an edit and never makes a conflict
- `y-7` First commit of M3e part 1: an old record is brought up to date before it is checked. One chain of steps for the database, a backup and sync; `schemaVersion` goes up when a shape changes; finished steps are never edited. Test: one made-up old database, updated in place, restored and received by sync, gives the same records
