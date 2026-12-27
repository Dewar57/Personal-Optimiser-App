# Design step 1 demo: the new shell, and the new icon

Design step 1 (spec D37; plan `2026-12-26-design-step-1.md`, 10 commits, PRs #102 to #116). Finished 2026-12-27, P16 included.

## What step 1 brought

- **Four tabs** at the bottom: Today, Food, Train, Body. Sleep joins with the first night. Old addresses lead to the new places.
- **One day** for Today and Food, with a week strip and a small pyramid for each day. A step means "logged" and nothing more.
- **Today** in cards instead of the Log form. Each value of a day is saved by itself.
- **Undo** for 8 seconds after every delete, and no more "Confirm delete".
- **Cards** in three sizes on every screen, long texts behind an `ⓘ`, evidence as a mark of three steps.
- **Appearance:** Automatic, Light, Dark, Red; backgrounds, red hours, colour sets, own colours.
- **Edit cards** on Today and Body: move and hide.
- **Settings** as one list, with the old Data screen in it. The sync state stands under the title of each tab.
- **The pyramid as icon and the name Baseline.** The repo, the address, the database and the backup file keep their names.

No stored record, number, range or confidence changed with it.

## The new icon on each device (P16)

> **Read this first. iOS can delete all data of the app when you remove it from the Home Screen.** So do not remove it before steps 1 to 4 are done.
>
> **With sync on, *Replace all data with this backup* replaces the data on every device,** not only on this one. Use it only if step 7 says so.

Order: iPhone, then iPad, then the notebook. **Start the next device only when the one before is finished** (step 6), so that two devices always have all
your data. Nothing breaks if you wait: the old icon keeps working.

| # | Do | Expect |
| --- | --- | --- |
| 1 | Close the app and open it again, with internet, until *Settings → Version* (last row) shows the new version. Finish or discard a workout in progress on *Train* | A workout in progress is neither in the backup nor synced |
| 2 | Tailscale on. *Settings → Sync → Sync now* | "Synced: …", *Changes waiting to be sent: 0*, *Conflicts to look at: 0*. Then open another device, *Sync now* there, and look on *Body* whether your last weight is there |
| 3 | On the same page, note the server address and the email ("Signed in as … to …"), and have the password ready | You need all three in step 6 |
| 4 | *Settings → Backup*: note the number at *Status* ("… day logs"). Then *Download JSON backup* | The file `backup-2026-12-27.json` (with the date of the day) is in the Files app. Look for it there |
| 5 | Note what you chose in *Settings → Appearance* and in *Edit cards* (last line of *Today* and of *Body*). A screenshot of each is enough | These are in no backup and not synced |
| 6 | Remove the app from the Home Screen. Open <https://dewar57.github.io/Personal-Optimiser-App/> in **Safari** and reload once. Then Share → *Add to Home Screen*. If there is a switch *Open as Web App*, leave it on. Open the app from the **new icon**, then *Settings → Sync*: server address, email, password, *Sign in* | Before you add it, the preview shows the pyramid and the name **Baseline**. If it shows the old icon, stop and reload the page. After signing in: "Synced: …". *Settings → Backup* shows as many day logs as in step 4, and *Body* your last weight |
| 7 | **Only if the data does not come back with sync:** first look at the other device. If the data is there, do not restore; try *Sync now* again and tell Claude what it says. If it is gone there too: *Settings → Backup → Restore*, choose the file of step 4, *Replace all data with this backup* | "Restored … days and … workouts from …". It replaces the data on **every** device |
| 8 | Set *Appearance* and *Edit cards* as noted. Download one new backup, because the app has forgotten the date of the last one | *Settings → Backup* shows it |

- **In Safari itself** the app has its own, separate data. It may look empty there; that is normal. Do not sign in there.
- **Notebook:** if you use the app in a normal browser tab, there is nothing to do; the new icon and name come by themselves. If you installed it as an
  app and the old icon stays, do steps 1 to 5, uninstall it, and install it again from the address. If the browser offers to delete the data too, do not tick that.

Write "ok" or what happened:

| Device | Result |
| --- | --- |
| iPhone | ok, synced (27.12.2026) |
| iPad | ok, synced (27.12.2026) |
| Notebook | ok, synced (27.12.2026) |

## Checked on the devices (P1 to P16)

The full answers are in the plan §9 and §11.

| # | What | Answer |
| --- | --- | --- |
| P1 | No white flash in dark mode | ok, 26.12.2026 |
| P2 | Clock readable in light mode | ok, 26.12.2026 |
| P3 | Settings has all parts of Data | ok, 26.12.2026 |
| P4, P4b | Tab bar above the home line | First too high on short pages; fixed (PR #105), ok 27.12.2026 |
| P5 | A tap on the sync line syncs | ok, 27.12.2026 |
| P6 | Swipe the week strip | It went back a page; arrows instead (PR #108), ok 27.12.2026 |
| P7, P8 | Undo, also with sync on | ok, 27.12.2026 |
| P9, P10 | Weight in the morning, correcting it; an older day | ok, 27.12.2026 |
| P11, P12 | Rest timer below the clock; Save above the keypad | ok, 27.12.2026 |
| P13, P14, P14b | Red theme with the real filter; Automatic and red hours; frosted bar | ok, 27.12.2026 |
| P15 | Drag a card, the page stays | ok, 27.12.2026 |
| P16 | The steps above, on each device | iPhone, iPad and notebook: ok, synced, 27.12.2026 |

## Checked by tests and in the built app (27.12.2026)

- `e2e/install.spec.ts`: name, colours, address, the size of every icon file, and the steps of Android's round icon inside its safe zone.
- The build with the address of GitHub Pages: manifest and icon files are there, and `start_url` and `scope` are the same as before.
- An update from the version before (PR #115): after it, the app starts offline with the new name, and the weight and the look are still there.
- The icon at 60 px and with the simulated red filter: all four steps can be told apart.

Not covered by the tests: an iPhone or iPad, Safari, and the icon on a real Home Screen.
