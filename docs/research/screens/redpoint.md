# Redpoint (part S16)

36 pictures read one by one: 24 taken 2026-12-22 (IMG_5562–5586; there is no 5569
in any screenshot folder) and 12 added 2026-12-23 (IMG_5745–5750 from the app, and six
with long names: four match redpoint-app.com, two are not on its home page). Also read: the text of redpoint-app.com, 2026-12-23;
what comes only from there is marked "website". The app pictures are the free
version with a short test session made for the screenshots. No personal values
recorded, and no place names.

Redpoint is an iPhone and Apple Watch climbing tracker. It records a session,
detects ascents with the barometer, and lets the user add grade and tick type.

## What is still not shown

- A session with several graded climbs in the present version (a587116c shows an
  old one, from 2019), and the Pro analysis and long-term charts.
- The rest of the ascent form below "Change Ascent Altitude" (IMG_5745), and the
  tick types for ropes; the website names some.
- The Nearby tab, "Session detailed technical data", what Share offers, and any
  export of the user's own data.

## Screens and flows

Four tabs, **Logbook, Training, Nearby, Settings**, and a separate round play
button beside them that is on every tab.

- **Record live:** play button → discipline and location (IMG_5565) → a page
  with Warm Up and Be Safe cards (IMG_5566) → live screen (IMG_5570) → Finish →
  session page (IMG_5571, 5572).
- **Live screen:** height climbed, number of ascents, climbing time, last
  ascent. Details are set once the climber is back on the ground and the ascent
  is detected. The watch shows the same four numbers plus heart rate
  (998011d6), and with the Ultra's Action Button the ascent, grade and tick type
  can be logged without touching the screen (website, 190eb0f8).
- **One ascent** (IMG_5745–5749): grade, tick type, photo or video, route QR
  code, time, hide, height. Grade opens a full list, tick type a list with a
  definition under each name.
- **Session page:** seven tiles (total time, ascended distance, ascents, top
  grade, top attempted grade, top flash, calories), then a card with theCrag's
  logo and a place name, photo import, Pro advert, technical data; Share and
  Edit on top.
- **Add afterwards:** "+" in the Logbook offers create by hand, import a `.fit`
  or `.gpx` file, start on the watch, start on the phone (IMG_5585). By hand
  opens one form: discipline, location, name, start and end, comment, ascents
  (IMG_5586). It is prefilled with the hour that has just ended.
- **Logbook:** sessions under month headings with a count (IMG_5584, 5585).
- **Training:** 11 article topics, one open and ten locked (IMG_5573–5575).
- **Settings:** a grade scale and a default height for each discipline; units;
  gym location; tick types; restore from iCloud; Strava and theCrag.

## Observations worth keeping

- **Automatic detection uses the altimeter** (Kuba, 2026-12-23: Apple
  Watch Ultra 2; the website names the barometer in the watch or iPhone). The
  live screen in IMG_5570 was only a demonstration without climbing, so it says
  nothing about how good the detection is.
- **Detection comes with a way to correct it.** The app says itself that weather,
  air conditioning or stairs disturb the altimeter; a false ascent can be hidden
  and a height typed over (IMG_5745, 5749). Good rule for anything we detect or
  import: the user can hide or correct it.
- **Time is the span of the session, not time on the wall.** Total time equals
  end minus start (IMG_5571, 5750), and the live "climbing time" also runs from
  the start. That is the duration our sRPE load needs; label it "session time".
- **The place is a guess.** The test session got a nearby place by itself, and
  its name says via ferrata although the session is bouldering (IMG_5750).
- **Tick types mix three questions:** was it sent, was it the first try, had it
  been done before. A repeat is also a send, and "working" and "failed" are both
  not sent. One list cannot say "repeat, not sent".
- **"Send" is preset** on a new ascent (IMG_5745). A forgotten tap records a
  success.
- **The grade list starts at 2A** and runs to 9A (IMG_5746, 5747), with nothing
  recent on top, so a usual grade takes a scroll each time.
- **No number of tries** in the visible part of the ascent form.
- **Zero and "no data" are mixed.** Before any climb the live screen shows a dash
  for ascents, the summary shows 0; height shows 0 m in both. Ours: a dash for
  not recorded, 0 only for a real zero.
- **No effort rating** in the session form or on the summary as far as they are
  shown (the form continues below the picture). Our session RPE is what makes
  climbing count in training load, so it has to be asked for.
- **Best grade is split in three:** top sent, top attempted, top flash. Three
  plain facts, no formula.
- **Default height per discipline** (4 m boulder, 15 m sport) is offered for
  watches without an altimeter. That is an assumed value that ends up inside a
  total.

## Features: adopt, adapt, skip

| Feature | Verdict | Reason |
| --- | --- | --- |
| Grade scale set per discipline (boulder Font, rope UIAA here) | adopt (M3f item 3) | the right scale is preset and the climb form stays short |
| Same, but per venue | our addition (M3f), needed | Kuba's gyms differ: some use colours, some a grade scale; venue default first, then discipline default |
| Scale list with sample grades under each name | adopt | "6a, 6a+, 6b" explains the scale without help text |
| 16 built-in scales | adapt | start with Font, V, UIAA, French and own scale (M3f list); no Saxon, Kuba does not climb on sandstone; the aid, ice, mixed, via ferrata, alpine, British, Australian and US scales can wait |
| Custom grade scale editor: name, then ordered rows with a label, a colour and a drag handle (cc6e7a50) | adopt (M3f) | exactly what the planned "colour circuit" needs; old climbs must keep their grade when the list changes |
| Ten disciplines | adapt | boulder, lead, top rope (D30); keep the field open for multi-pitch later; no free solo |
| Session header: discipline, place, name, start, end, comment | adopt (M3f item 2) | matches the planned session; add session RPE and shoes |
| Manual session prefilled with the last hour | adapt | good when logging right after climbing; mark the duration as not confirmed until the times are touched, since it drives sRPE load |
| One discipline per session | adapt | the style sits on each climb in our plan, and Kuba sometimes does boulder and top rope in one visit; use the session's discipline only as the default |
| Top grade, top attempted, top flash | adopt (M3f item 4) | facts, with the grade shown in its own scale; "attempted" needs unsent climbs in the logbook |
| Tick types, each with a one-line definition (IMG_5748) | adapt (M3f) | store three facts: sent or not, first try, repeat; show them as flash, send, repeat, not sent. On-sight and red-point for ropes. Skip dab |
| "Working" as a tick type | adapt | a project is a property of the route, not of one try; optional flag |
| Number of tries | our addition (M3f item 3) | planned, and not seen here |
| Preset "Send" | skip | no preset: two buttons, sent and not sent |
| Grade picker as a full list | adapt | open at the last used grade, recent grades first; allow no grade |
| Hide or correct a detected ascent | adopt as a rule | for imported sessions (M3h) and the watch app (M6) |
| Time on each ascent | adopt | set automatically when logged live, optional afterwards |
| QR code of a route | skip | no gym-route sync (D30) |
| Photo or video on a climb | skip | storage and sync cost |
| Action Button on the Ultra: log a climb, grade and tick type (website) | adapt (M6) | Kuba has an Ultra 2; chalky hands are the real problem of logging at the wall |
| Heart-rate and height charts over the session (a587116c, cc6e7a50) | skip for now | need raw samples (D34 keeps daily aggregates) |
| Boulder guide in 3D (93dd153d) | skip | a route guide, not a log; not certain that it is this app |
| Months as headings with a session count | adopt | simple, and gives sessions per month for free |
| Automatic ascent detection with the altimeter | not before M6 | needs a native watch app; Kuba's Ultra 2 has the sensor, so it is a candidate there, with hide and correct |
| Total height climbed | skip for now | needs an altimeter or an assumed height; no engine uses it |
| Calories tile | skip | exercise calories never feed TDEE as `measured` |
| `.fit` / `.gpx` import | skip | the file carries time and position, not grades (general knowledge, not from the pictures); duration comes from Apple Health (M3h) |
| HealthKit sync (free) | use as a source (M3h) | sessions are stored as Health workouts (website), so start and end can reach us through the export; whether ascents come too must be checked in a real file |
| Warm Up and Be Safe page before the start | adapt | see below |
| Training articles | skip | locked, and only teaser lines are visible; no sources shown |
| Photo import into a session | skip | storage and sync cost; no use in an engine |
| Nearest place attached to a session, with a switch | adapt | our venue list with "last used" first does the same without location access |
| Sharing to Strava and theCrag | skip | no accounts or outside services |
| Restore a deleted session | adapt | same need as our backup and undo; no new work for M3f |
| Advert "You are missing out!" above the logbook | skip | pushes the user's own data below the fold |

### Warm-up page

The text gives three steps: raise the pulse, move the joints from fingers to
ankles without trying to gain range, then very easy climbs with rising
difficulty and rests. No source, no sets or times.

- The order (general, joints, easy climbs) could be a short checklist at the
  start of a climbing session. Kuba wants warm-up exercises in the app anyway,
  so it should share that feature and not be a page of its own.
- Its content waits for the M3f literature pass. The Training tab says warming
  up prevents injury and top rope builds endurance for bouldering; these are
  claims to check, not to copy (evidence `low`).
- Put it behind a link. Redpoint shows this page between "start" and the
  recording, which adds a tap to each session.

## Data fields seen

- **Session:** discipline, location, name, start, end, comment, list of ascents,
  photos, total time, ascended distance, calories.
- **Ascent:** grade (may be empty), tick type, time, height, hidden or not, photo
  or video, route from a QR code.
- **Tick types, boulder:** flash, send, dab, repeat, working, failed. The website
  also names lead, on-sight, red-point and pink-point.
- **Custom scale:** name; rows with order, label and colour.
- **Settings:** per discipline: grade scale, default height; units; location
  switch; tick type switch.
- **Scales (16):** UIAA, French, Fontainebleau, Hueco (V), YDS, Simple
  (easy, medium…), Aid, Smith/Fletcher (1–5), Kurt Schall (A–F), French Alpine,
  Saxon, British Trad, British Technical, Ewbanks, WI, M.

### What this means for our storage

- `DayLog.training` holds only sessions with `durationMin`, `rpe` and a `type`
  of strength, cardio, mixed or other (`src/storage/schema/dayLog.ts`). A climbing session needs its own table:
  start, end, venue, default discipline, RPE, note, shoes.
- A climb: session id, time, scale id, grade as text, ordinal index, discipline,
  sent, first try, repeat, tries, optional route name.
- A scale: id, name, ordered grades with an optional colour. Store the grade text on the climb as well,
  so editing a gym's colours does not rewrite history.
- Font and French grades look alike but are different scales. Store the scale with
  every climb; write Font with capitals (6A) and French with small letters (6a).
  Redpoint has 6A in the picker and 6a in settings for the same Font scale.

## UI patterns

- A start button outside the tab bar, reachable from everywhere. Fits our
  "session in progress" need in Train.
- One colour per kind of number (time yellow, height green, ascents orange,
  grade teal), the same live and in the summary.
- Two-column tiles with a big value and a small label. Short to read, but seven
  of them with no data look like a result.
- Explanation in small grey text under the setting it belongs to.
- One form for both new and edited sessions.
- Avoid: a floating bar that covers rows and month headings (IMG_5571, 5584).

## Kuba's answers (2026-12-23)

- Font for boulders and UIAA for ropes are the app's defaults, not Kuba's choice.
- No sandstone climbing, so no Saxon grades.
- Boulder and top rope in one visit: sometimes. So the style sits on each climb.
- Automatic detection works through the Ultra 2 and its altimeter.

- Kuba's gyms differ: some use colours, some use grade scales (roadmap question 4).
  So each venue needs its own default scale, and custom colour scales belong in
  the first version of M3f, not later.

To fill in when M3f is built: which gym uses which scale, and the order of its
colours. Scales at outdoor crags were not named; the roadmap has French or UIAA.

## From the old note

Compared with `screens/climbing-redpoint.md` after this note was finished, and
checked in the pictures.

- **Grade details after the climb, not during it** (IMG_5570): adopt (M3f). On
  our live screen first two big buttons, "sent" and "not sent", then the grade;
  the rest optional. The buttons are the old note's idea, not in Redpoint.
- **Gym colours with an optional Font range each:** adopt (M3f), as a rough guide
  and not a conversion. Also not in the pictures; Redpoint only mentions colour
  schemes (IMG_5579) and gives each row a colour (cc6e7a50); custom scales are
  paid (IMG_5572).
- **Scale can be changed on a single climb:** adopt (M3f); fits "scale stored
  with every climb" above.
- **Match a Health workout to our session by time**, so the watch gives duration
  and heart rate and the climbs come from us: adapt (M3h, then M3f).
- **Height for rope routes** as an optional field, `assumed` when it is a default:
  the old note keeps it for later, which agrees with "skip for now".

Corrected: the old note counts eleven disciplines; there are ten. It also says
empty values are shown as a dash; the pictures show both dashes and zeros.
Nothing else in it is missing here.

## Five best screens

1. IMG_5748 — tick types with a definition each.
2. cc6e7a50 — custom colour scale editor (website).
3. IMG_5745 — the form for one ascent, with hide and correct.
4. IMG_5571 — summary with top grade, top attempted and top flash.
5. IMG_5586 — session form: everything about a session on one page.

## All pictures

- IMG_5562 — Settings, top: Strava, theCrag, grade scale per discipline.
- IMG_5563 — activity type list, top; five of the nine visible need Pro.
- IMG_5564 — the same, scrolled to the tenth, deep-water solo (Pro).
- IMG_5565 — start screen: discipline, location off, Start Recording.
- IMG_5566 — page before the start: Warm Up and Be Safe.
- IMG_5567 — warm-up text: raising the pulse.
- IMG_5568 — warm-up text: joints, then easy climbs.
- IMG_5570 — live recording, "ascent in progress" (demonstration only).
- IMG_5571 — session summary tiles; place card starts below.
- IMG_5572 — session page, lower: photo import, Free and Pro table, technical data.
- IMG_5573 — Training, top: Basics open; Equipment and Warming Up locked.
- IMG_5574 — Training, middle: Balance, Fingers, Technique, Fear, Injuries, Strength.
- IMG_5575 — Training, end: Endurance, Mental Training.
- IMG_5576 — Settings, top; same content as IMG_5562.
- IMG_5577 — Settings: remaining disciplines, units, gym location, tick types.
- IMG_5578 — Settings, end: restore from iCloud, subscription, privacy, support.
- IMG_5579 — Bouldering: default height, custom scale, scale list.
- IMG_5580 — Bouldering: rest of the scale list.
- IMG_5581 — Sport climbing: default height, custom scale, scale list.
- IMG_5582 — Sport climbing: scale list, middle.
- IMG_5583 — Sport climbing: scale list, end.
- IMG_5584 — Logbook with the Pro advert, seen in the app switcher.
- IMG_5585 — dialog: add a session by hand, import, watch, phone.
- IMG_5586 — new session form.

Added 2026-12-23 (second set; a587116c and 93dd153d were not found on the Redpoint home page):

- 998011d6-afdc-42fe-9390-9758229ef0d6.png — watch, live: height, ascents, time, heart rate, last ascent.
- a587116c-48be-44e1-a72a-abe015ba2b4f.png — older iPhone version: session page with heart-rate and height charts; Training unlocked.
- 93dd153d-c452-455a-af56-fc42855cfd40.png — "Font Guide in 3D": boulder model with lines, names and grades; marked "Powered By Red-Point", which may be a different product.
- 190eb0f8-c147-41ca-9179-33a6113f0654.png — website: theCrag link; Action Button logs ascent, difficulty and tick type.
- cc6e7a50-aa94-4105-b733-4102b011f4ff.png — website: watch height chart; custom colour scale editor; scale list.
- 4c057d1e-45fc-4cd9-bfd4-61fa4f35f671.png — website: feature list; barometer in watch or iPhone detects routes; tick types.
- IMG_5745 — ascent form, top: grade, tick type, photo or video, QR code, time, hide, height.
- IMG_5746 — grade picker (Font), start of the list.
- IMG_5747 — grade picker (Font), end of the list.
- IMG_5748 — tick types for a boulder: flash, send, dab, repeat, working, failed.
- IMG_5749 — dialog: correct the height of an ascent.
- IMG_5750 — session form of the recorded test session, place filled in.
