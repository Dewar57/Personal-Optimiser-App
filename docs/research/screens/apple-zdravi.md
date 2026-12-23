# Apple Zdraví (Health), iPhone app: part S11

6 pictures, IMG_5556–5561, taken 2026-12-22, all read one by one. Czech UI, light theme.
No health values are recorded here. Sleep detail, data export and source settings are not
in these pictures.

What our app has today (repo read 2026-12-23): no Apple Health import. M3h plans one from
the export file, as daily aggregates.

## Screens and flows

Two bottom tabs: Summary and Browse.

**Summary** (5556–5559), from the top:
- Quick log: two buttons the user picks (blood pressure, medications), with "edit".
- Pinned cards the user picks, with "edit". Each card: icon and name in the category colour,
  time or date of the last value, one large value or verdict, and a small picture (seven
  bars, a band with a dot, a ring, a line). Cards seen: surrounding noise and headphone
  volume (7-day exposure, "safe"), walking and running distance, cardio fitness (a category
  word and a band), steps, medications (name and state), hand washing, walking heart
  rate, sleep score (ring in three parts and a word), state of mind (a word and a flower
  shape), heart rate (latest), weight, floors, night vitals (five dots in a band, "normal").
- "Show all health data", "Show all health trends".
- "Highlights": one plain sentence and two bars, this year against last year.

**Browse** (5560–5561): search, then category tiles: mental state, medications, activity,
cycle tracking, hearing, sleep, heart and lungs, symptoms, nutrition, metabolic health,
vital signs, other. Below: all shared data, and medical records.

## Features: adopt, adapt, skip

| Feature | Verdict | Reason |
| --- | --- | --- |
| Time or date of the last value on every card | adopt | Old data is visible as old. One card here was last updated years ago. |
| Stale cards stay pinned | skip | Ours should mark or hide a value that is too old. |
| Quick log buttons the user chooses | adapt | Feeds the M5 quick-actions "+": let the user pick which entries are there. |
| Pinned, reorderable cards | adapt | For the M5 Today view; a small fixed default, then edit. |
| Card anatomy: name, age, one value, small chart | adopt | Compact and readable; fits the Today view. |
| Medication "skipped" as its own state | adapt | M3g supplement log: taken, skipped and not logged are three different things. No efficacy claims (D16). |
| Night vitals in a usual-range band, one word | adopt | Already the model for the 1.1 recovery view; no composite score. |
| Highlight: one sentence and two bars | adapt | Weekly or monthly review; a fact without praise, with the number of days behind it. |
| Sleep score | skip | A composite score (rule 6). |
| Cardio fitness category | skip | A rank against a population; show the estimate and its trend only. |
| State of mind with a shape | adapt | The 1.1 subjective scales next to objective lines; plain scale, no artwork. |
| Blood pressure entry | adapt | Already planned under occasional measurements (D35). |
| Noise, headphones, hand washing, cycle tracking | skip | Outside the app's purpose. |
| Browse grid with search | skip | We have few areas; tabs are enough. |
| Sharing, medical records | skip | No sharing; lab values are typed in (D35). |

## Data fields

Seen as data our import could meet: distance, steps, floors, VO2max, walking and latest
heart rate, weight, sleep score, state of mind, night vitals, medications with a taken or
skipped mark, blood pressure, noise and headphone levels, hand washing.

## Consequences for our plans

1. **Supplement log (M3g):** three states, as above. Medication entries might serve as a
   source of history; whether the export file contains them is not known, check on a real
   export before counting on it.
2. **Distance differs between the two Apple apps** for the same day in these pictures
   (the Health card may show an older sync; the reason is not visible). M3h needs a stated
   rule for which value it takes.
3. **Overlapping sources (M3h):** the export lists samples from the iPhone and the watch
   separately, so adding up steps or distance would count some twice. This comes from
   general knowledge of the format, not from the pictures, and neither the roadmap nor the
   research note mentions it. M3h's plan should pick a merge rule and check it against the
   Health app's daily total.

## Added from the old note (checked against the pictures)

- **Weight is already in Apple Health** (from the old note; card in IMG_5558), so one
  weigh-in may arrive both by import and by hand: keep one reading per time and source.

## UI patterns

Colour and icon per category; card title in that colour and the value in black; grey small
chart with only today's mark coloured; band charts for "usual range"; verdict words next to
a check mark; section headers with an "edit" link.

## Five best screens

- IMG_5556: quick log and pinned cards.
- IMG_5557: card variants, including a medication with its state and a very old card.
- IMG_5558: sleep score, mind state, heart rate and weight cards.
- IMG_5559: night vitals band and the year-on-year highlight.
- IMG_5561: categories, sharing and medical records.

## All pictures

| Picture | What |
| --- | --- |
| IMG_5556 | Summary: quick log, noise, headphones, distance |
| IMG_5557 | Summary: cardio fitness, steps, medications, hand washing, walking heart rate |
| IMG_5558 | Summary: sleep score, state of mind, heart rate, weight, floors |
| IMG_5559 | Summary: night vitals, all data, trends, highlight |
| IMG_5560 | Browse: search and category tiles |
| IMG_5561 | Browse: remaining tiles, sharing, medical records |
