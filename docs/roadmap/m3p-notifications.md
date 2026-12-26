# M3p — Notifications (D35, decided 2026-12-21)

Part of the [roadmap](../roadmap.md). Paths such as `research/…` are relative to `docs/`.

After M3g part 2 (or after the food steps of row 3a if the spike fails; Kuba, 2026-12-24), with its own plan first (gap-ideas plan §2 and §W.2). Web
Push to the app on the Home Screen (iOS 16.4 or later); notifications also
reach the paired watch. Every use is off by default and switched on one by
one.

1. First: sync and backup failures (failed nightly backup, failed inbox
   import, conflicts waiting) and measurement reminders from M3g's frequency
   notes.
2. Later: the morning summary (M5) and caffeine left at bedtime (M4, with the
   model's range).
3. Retest reminders for the M3f benchmark tests were not named; the plan asks.
4. `b-36` A reminder to take progress photos, with a short how-to (same light, place, angle and time of day).
   The app stores no photo (Kuba, 2026-12-23).
4. Not a rest timer: push delivery has no timing guarantee.

The sender runs on the Pi. It needs payload encryption (RFC 8291) and VAPID
signing, which PocketBase's JavaScript hooks may not provide, so a Go build
or a small separate service is likely; the plan picks one, and a library
needs approval (rule 10).
