# Review 6: sandbag, climbing grades

Date: 2026-12-24. Plan: `docs/plans/2026-12-23-repo-search.md`, *Review
sessions*, session 6. Question F1. Research only: no app code, no register
entry, and no grade table copied into our repository.

| Project | Version read | Licence | What we may take |
| --- | --- | --- | --- |
| [sandbag](https://github.com/OpenBeta/sandbag) by OpenBeta | `88b2359`, 2026-10-05, version 0.0.57 | [MIT][lic], code and tables | Allowed with the notice. Not recommended: ideas only |

**How sure this is.**

- **Read in the code:** all of sandbag's source, tables, tests and commit
  messages. It is small.
- **Calculated:** results marked *(calculated)* come from my own short script,
  which applies sandbag's lookup rules to its tables. I did not run its code.
- **Read as published tables:** four other sources, to see if sandbag's
  conversions hold up (listed under *Do the tables agree?*).
- **Our app:** checked in our code on 2026-12-24.
- *Not checked* at the end lists the gaps.

## Summary

1. **Do not use sandbag's conversions.** Common ways to write a grade give
   the easiest grade in the table, without an error. `6A` in Font becomes `VB-`.
2. **It covers the scales Kuba needs** (Font, UIAA, French, also V and YDS). It has
   the Saxon scale, but **not the older Czech sandstone scale** (JPK).
3. **A conversion can be one grade or two, but it never says it is rough.** Two
   grades appear only where the steps of the tables do not line up. That is not
   an uncertainty.
4. **The main tables name no source.** Four published tables disagree with each
   other, often by one step. No table can claim to be exact.
5. **It has nothing for a gym's own colours.** That part we design ourselves.
6. **The logbook and charts need no conversion.** An ordered list of grades per scale is
   enough for them. Kuba wants a rough range as a hint next to a grade (*Decided* below),
   so that is a separate, small part with its own sources.

### The three ideas that would help most

| # | Idea | Why it helps |
| --- | --- | --- |
| 1 | **A scale is an ordered list, and a grade is a place in that list.** Charts compare grades only inside one scale | Works the same for Font, UIAA and gym colours. No chart depends on a conversion |
| 2 | **A gym colour may carry a Font range, only as "the gym says"**, with its source. Ranges may overlap, and "not known" is allowed | Honest and useful at the wall. It never claims that Kuba climbed a certain Font grade |
| 3 | **A grade we cannot read stays "not known"**, and a test checks that every grade in every scale reads back as itself | This is exactly where sandbag fails. Cheap to build, and it follows rule 3 |

### Where our current plan is wrong or too complicated

| Where | Problem | Proposed change |
| --- | --- | --- |
| Roadmap M3f item 4, "conversions … are approximate and shown as such" | Says neither what is shown nor from which source. No view in `f-1` to `f-4` needs it | I proposed to leave it out. **Kuba decided:** a rough range as a hint, with its sources. Never a single value, never in a chart |
| M3f item 3 and D30, "an ordinal index for charts" | Right inside one scale. Wrong if it is read as one number across scales, or across boulder and rope | Say "the place in its own scale". One chart line per scale |
| `screens/redpoint.md`, "a climb stores the ordinal index" | A stored number goes wrong as soon as a colour is added in the middle | Store the scale, the row and the text. Work out the place when needed |
| `apps/bodyweight-and-climbing.md`, IRCRA numbers as the index | A second scale to maintain, and only needed to mix scales | Not needed for M3f |
| M3f item 2 and D30, "**existing** sRPE load" | **It does not exist.** It is in the spec, but no code calculates it, and the form no longer asks for a session RPE | Add a small load function (minutes × RPE, 7 and 28 days) to M3f, or say that M5 (`t-10`) builds it |
| `repo-search.md`, sandbag as a grade table worth copying | The tables have no source and the reading has errors | Corrected in that file |

### Decided by Kuba, 2026-12-24

| Decision | Goes into |
| --- | --- |
| **Conversion: a rough range as a hint** ("about French 6a+ to 6b+"), with its sources. The climb keeps its own scale | M3f item 4, `f-1` |
| **Gym colours:** a Font range as the gym gives it, or "not known". Kuba's own guess is allowed and marked as a guess. Never used in charts | `f-1` |
| **One chart per scale.** Boulder and rope never mix | `f-4` |
| **First scales:** Font, V, UIAA, French and own, as already planned | `f-1` |

**What the hint needs** (proposed rules for the M3f plan):

- Our own small table, with a range per grade that covers all the sources we read, and their names.
  No table is copied, and none of sandbag's numbers are used.
- Only inside a group: Font with V, and UIAA with French. Never boulder to rope.
- A grade without a range shows "no range known". It never falls to the lowest grade.
- It is calculated for display and not stored. Records and charts do not see it.
- Before the table is written, Draper 2015 is read in full (step 7). If it cannot be had,
  the label stays "from published tables that disagree".

## What it does well, and why it works

- **One table per group, one row per step.** Every scale of a group sits in the same
  table, next to a running number ([routes][routes], [boulders][boulder]). Adding a
  scale means adding a column. That is why volunteers could add UIAA, Saxon,
  Norwegian and Brazilian grades later.
- **Groups that must not mix.** Boulder, free climbing, ice and aid are separate, and
  a conversion between groups gives an empty answer ([code][convert]). This is
  the best rule in the project.
- **The list of grades comes from the table itself** ([code][fontlist]), so a
  picker and the table cannot differ. The older lists typed by hand do differ, and are marked
  as outdated ([code][oldlists]).
- **Slash grades and plus or minus are thought of:** `7c+/8a` lies between its two
  neighbours ([code][between]).
- **No dependencies, and very small tables** (17 KB as JSON).

## What it does badly, or against our rules

**A grade it cannot match becomes the easiest grade** (against rule 3). There are two ways
into this *(calculated from [the score lookup][notfound] and [the
conversion][convert])*:

| Input | What happens | Result |
| --- | --- | --- |
| Font `6A`, `7A+` | Accepted as valid, then compared in small letters, not found, score 0 | V scale `VB-` |
| Font `4`, `5`, `5+` | Rejected ([pattern][fontlist]), score −1, then treated as 0 | `VB-` |
| UIAA `7/7+`, `6+/7-` | Accepted, not found, score 0 | French `1a` |
| UIAA `10+/11-`, `11/11+`, `11+/12-` | Its own labels, rejected by its own [pattern][uiaapat] | French `1a` |
| UIAA `VI+` | Roman numbers are not supported, as a comment says | French `1a` |

Capital letters are the usual way to write Font grades ([BMC][bmc]), and `5` and `5+`
are in both tables of Font grades I read on [Mountain Project][mp] and
[Wikipedia][wiki]. So these are normal inputs. The converter writes a warning
to the console only for the rejected ones.

**More problems:**

- **Font and French share one number.** Both columns are the same in all 108
  rows *(calculated)*. The converter refuses to mix them, but the sort score
  ([code][sort], outdated but still exported) says it is for sorting "across different scales". There, a Font 6A
  boulder equals a French 6a route. The table on the UIAA site puts a Font 6a
  near French 7a or 7a+ ([Table 6a][uiaadoc]).
- **The README's way to compare grades is wrong at both ends.** It compares two
  lists with `>` ([example][readme]), which JavaScript compares as text. So 9b is not
  harder than 9a+ *(calculated)*. It is right in the middle of the scale.
- **Four V grades change when read:** `VB-`, `VB+`, `V0-` and `V0+` get other
  numbers than in the table *(calculated, [code][vscore])*.
- **Small table errors:** one row says `5` instead of `5.0` in YDS. The Saxon column
  goes from 10c to 11b, without 11a ([table][routes]).
- **"Beginner" to "expert"** from fixed borders without a source
  ([code][bands]). A boulder at Font 7a is already "expert", on a rope it takes 7c+. This is a
  score with a label (rule 6).
- **Tests that test nothing.** Eleven checks have no expected value, so they always
  pass. One UIAA test skips its last check when the grade was not found, and so hides
  the `7/7+` error ([test][uiaatest]).

## Data model and conversion tables

| Part | Content | File |
| --- | --- | --- |
| Boulder table | 108 rows, numbers 0–107: V (28 grades), Font (54) | [boulder.csv][boulder] |
| Route table | 108 rows: YDS (36 labels), French (54), UIAA (33), Ewbank, Saxon (26), Norwegian, Brazilian | [routes.csv][routes] |
| Ice, aid | Separate small tables | [folder][datadir] |
| Scale | Name, list of grades, group, "is this a grade", grade to number, number to grade, band | [interface][iface] |

**How a conversion works:** the grade is looked up and gives its first and last row, for
example 60–61. The other scale is read at these two rows. The same grade at both gives
one grade; different ones are written together.

**Constants (leads only):**

| What | Value | Source they name | File |
| --- | --- | --- | --- |
| Width of a step | 2 rows for every French and Font grade; 1 to 12 rows in the other scales | None | [tables][routes] |
| Between two grades | From the middle of one to the middle of the next, rounded inwards | None | [code][between] |
| Boulder bands | from 50, 60 and 72 (about Font 5a+, 6a, 7a) | None | [code][bands] |
| Route bands | from 54, 67.5 and 82.5 (about French 5b+, 6c, 7c+) | None | [code][bands] |

The equal width of all French grades is a choice, not a measurement. Its numbers
are only an order. Averages of them ("average of the best ten") would look more
exact than they are.

## F1: grade scales, own colours, conversion, licence

### Which scales, and how exactly

| Scale | In sandbag | Details | For Kuba |
| --- | --- | --- | --- |
| Font | Yes | 1a to 9c+, always with a letter. Rejects 4, 5, 5+. Capitals fail | Needed |
| V | Yes | VB− to V22 | Wanted in the first version |
| French | Yes | 1a to 9c+. Same pattern as Font, so `6a` alone does not tell which it is | Needed |
| UIAA | Yes | 1 to 12, Arabic numbers only. Mixed list: some slash grades are rows, most are not | Needed |
| YDS | Yes | 5.0 to 5.16a, with a–d, + and − | No |
| Saxon | Yes | 1 to 13c, Arabic numbers. A comment promises slash grades, the pattern refuses them | No (his decision) |
| **Czech sandstone (JPK)** | **Not found** | No code, comment or commit mentions it | No |

**Saxon and Czech sandstone are not the same.** An article by L. Vomáčko (Charles
University, 2018) describes it: JPK was agreed in 1972 and ended at VIIc. Czech areas moved to the
open Saxon scale from the early 1990s. The same label means different things: JPK VIIb
is about UIAA VI+, which is Saxon VIIc ([article][vom], Table 3, after Šajnoha
1990). If Kuba ever logs sandstone, these must be two scales. The article also calls
the comparison with UIAA "very misleading", because the protection differs.

### A band or a single value?

Neither on purpose. *(Calculated:)*

- French to UIAA gives **one** grade for all 54 grades. Font to V gives one for 50 of
  54. It looks exact.
- UIAA to French gives two for 9 of 33, V to Font for 14 of 28.
- The answer is plain text, such as `6c+/7a`. The same sign also means "between two
  grades", and it leaves out what lies inside: V3 gives `5c+/6a+`, without 6a.
- Nothing in the code, the README or the comments says that a conversion is rough.

### Do the tables cite a source?

| Column | Source named | Where |
| --- | --- | --- |
| Font, V, YDS, French, UIAA, Saxon, Norwegian | **Not found** | commit messages and files ([first table][c-first], [UIAA][c-uiaa]) |
| Ewbank | Wikipedia | [commit][c-ewb] |
| Brazilian | A Brazilian climbing club's page | [comment][braz] |

### Do the tables agree?

I compared examples with four published tables. "W" is [Wikipedia][wiki], "MP" is
[Mountain Project][mp], "CAI" is a [paper by the Italian Alpine Club][uiaadoc] on the
UIAA site, "Vo" is [Vomáčko][vom]. They may copy from each other, so
agreement is not proof.

| French | sandbag (UIAA) | W | MP | CAI | Vo |
| --- | --- | --- | --- | --- | --- |
| 6a | 6+ | VI+ | VI+ | VI to VI+ | VI to VI+ |
| 6b | 7 | VII | VII− to VII | VI+ to VII | VII− |
| 7a | 8 | VIII | VIII | VIII to VIII+ | VIII− to VIII |
| 8a | 10− | X− | IX+ to X− | IX+ to X | IX+ to X− |
| 8b | **10+** | X | X− to X | X | X |
| 9a | 11 | XI+ | XI | XI | XI+ |

| Font | sandbag (V) | W | MP | CAI |
| --- | --- | --- | --- | --- |
| 6A | V3 | V3 | V3 | V3 to V4 |
| 6C | V5 | V5 | V5 | **V6** |
| 7A | V6 | V6 | V6 | **V7** |
| 7B | V7 to V8 | V8 | V7 to V8 | V8 |
| 7C | V9 | V9 | V9 | V9 |

So an honest conversion is a band about one step wide on each side, with the sources
named. A single value is not supported. Mountain Project says itself that no chart is perfect.

### Gym colours: can they be mapped?

**In sandbag: not found.** It has no own scales and no colours.

- The British climbing federation describes gym circuits as one grade, or a spread of
  two or three grades, and says that grades differ between walls ([BMC][bmc]).
- So a colour can carry a **range**, not a grade. Two gyms can give the same colour a
  different range.

**What our mapping may claim:**

| Allowed | Not allowed |
| --- | --- |
| "Blue at this gym: about 5 to 6A, according to the gym" | "You climbed Font 6A" |
| "Harder than green at this gym", from the order | "Blue here is harder than yellow at the other gym" |
| "Range not known" | An empty range filled in by the app |
| "Your own guess", if Kuba typed it | A best Font grade that comes from a colour |

The range is a label for reading. No chart and no record uses it.

### Could the tables be bundled?

| Question | Answer |
| --- | --- |
| Licence | MIT for the whole repository. The notice must travel with a copy |
| Share-alike | No |
| Size | 17 KB as JSON; the npm package is 434 KB unpacked (version 0.0.55) |
| Origin | Unknown for the main columns, so the licence cannot tell us whose table it was |
| Needed? | **No.** The names of the grades are common knowledge. We write our own four lists |

A package would also be a new dependency (rule 10).

## How it compares with our app today

| | Ours today | sandbag |
| --- | --- | --- |
| Climbing | Nothing. No scale, climb or climbing session in `src/` | Grades only, no logbook |
| Training session | `DayLog.training` allows `strength`, `cardio`, `mixed`, `other` (`src/storage/schema/dayLog.ts`). The Log form no longer writes it (D33) | – |
| Session load (sRPE) | In the spec only. No engine calculates it | – |
| Unknown value | `Reading` with `value: null`, `source: 'missing'` (`src/types/quality.ts`) | Becomes the easiest grade |
| Range | `Estimate` needs a `rangeKind`: `sensitivity`, `target` or `prediction`. None fits "a table says about" | Text with a slash |

A grade is a convention, not physiology. So it should not use `Estimate`. If a range is
shown, it gets its own small type with a source.

### Proposed model for `f-1`

One change to storage in M3f, together with the session and the climb:

| Record | Fields |
| --- | --- |
| Scale | id, name, boulder or rope, built in or own, ordered rows |
| Row | id, label, optional colour, optional Font range (from, to) marked "the gym says" or "my guess", still in use or not |
| Venue | name, default scale for boulder and for rope |
| Climb | scale id, row id or empty, and the label as text |

- **The place in the scale is worked out, never stored.**
- **A used row is hidden, not deleted.**
- **When a gym changes what its colours mean, that is a new scale**, and the venue points to
  it from then on. Old climbs keep the old one.
- **Slash grades:** allow "between this and the next" in the picker. It needs one extra
  yes/no field, and no slash rows in the lists.
- **Writing style:** Font in capitals (6A), French in small letters (6a). UIAA with Roman
  or Arabic numbers is only a display setting.

## Ideas

| # | Idea | Verdict | Reason | Milestone | Study needed | Source |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | Scale as an ordered list; charts inside one scale | Adapt | Enough for all planned views. Our own lists, no shared number | M3f, `f-1` | No, a convention | [table][routes] |
| 2 | Colour scale with an optional range, as "gym says" | Adopt (ours) | sandbag has none. Matches how gyms use colours | M3f, `f-1` | No | [BMC][bmc] |
| 3 | Unreadable grade stays "not known" | Adopt (ours) | Rule 3. The opposite of sandbag | M3f | No | [code][convert] |
| 4 | Test: every grade in every list reads back as itself | Adopt (ours) | Would have found eight broken labels in its tables | M3f | No | [test][uiaatest] |
| 5 | Boulder and rope never share a number or a chart line | Adopt | Font 6A is much harder than French 6a | M3f, `f-4` | No | [code][convert] |
| 6 | Picker list and order from the same data | Adopt | Two lists always drift apart | M3f, `f-3` | No | [code][fontlist] |
| 7 | "Between two grades" | Adapt | Real grades look like this. A choice in the picker, no text to parse | M3f, `f-3` | No | [code][between] |
| 8 | Conversion between scales | Adapt (Kuba) | Only as a range with sources, as a hint. sandbag gives single grades without a warning | M3f, after the logbook | Yes: Draper 2015, full text | [code][convert] |
| 9 | One number for all scales, average of the best ten | Skip | Steps are not equally wide. Count climbs per grade instead | – | Yes | [code][sort] |
| 10 | Beginner to expert | Skip | Rule 6, no source | – | Yes | [code][bands] |
| 11 | sandbag as a package or its tables | Skip | Errors, no source, a new dependency | – | – | [licence][lic] |
| 12 | Saxon and JPK | Skip | Kuba does not climb sandstone. If ever: two scales | – | No | [article][vom] |

**For the evidence run (step 7):** only the hint (idea 8) needs a source. Read Draper et al. 2015 first, the position statement of the climbing research
association (*Sports Technology* 8(3–4):88–94, doi:10.1080/19346182.2015.1107081;
metadata checked on Crossref, text not read). Session load has its own source in the
spec (Foster 2001).

## Not checked

- **The table of the climbing research association (IRCRA).** Its web page is gone (404)
  and I could not read the article.
- **Kuba's gyms:** which scale each one uses, the order of its colours, and whether it
  publishes a range. Only he can say (roadmap question 4).
- **User complaints.** Issues cannot be read from here.
- **sandbag in use.** I did not run it. The results come from my script and from reading.
- **How TopLogger and other apps convert grades.** Not part of this session.
- **The four published tables** were compared at the grades shown, not at all of them. Wikipedia was read on
  2026-12-24, without a fixed version. CAI has a likely misprint near 7a ("VII−/VIII"), which I
  left out.
- **F2** (climb and session model) was not part of this session.

<!-- Links: fixed commits -->

[lic]: https://github.com/OpenBeta/sandbag/blob/88b235957c12c0c4fe95adfc2a24468d09c105ad/LICENSE
[routes]: https://github.com/OpenBeta/sandbag/blob/88b235957c12c0c4fe95adfc2a24468d09c105ad/src/data/routes.csv
[boulder]: https://github.com/OpenBeta/sandbag/blob/88b235957c12c0c4fe95adfc2a24468d09c105ad/src/data/boulder.csv
[datadir]: https://github.com/OpenBeta/sandbag/tree/88b235957c12c0c4fe95adfc2a24468d09c105ad/src/data
[iface]: https://github.com/OpenBeta/sandbag/blob/88b235957c12c0c4fe95adfc2a24468d09c105ad/src/GradeScale.ts#L5
[notfound]: https://github.com/OpenBeta/sandbag/blob/88b235957c12c0c4fe95adfc2a24468d09c105ad/src/GradeScale.ts#L52
[between]: https://github.com/OpenBeta/sandbag/blob/88b235957c12c0c4fe95adfc2a24468d09c105ad/src/GradeScale.ts#L75
[convert]: https://github.com/OpenBeta/sandbag/blob/88b235957c12c0c4fe95adfc2a24468d09c105ad/src/GradeParser.ts#L49
[sort]: https://github.com/OpenBeta/sandbag/blob/88b235957c12c0c4fe95adfc2a24468d09c105ad/src/GradeParser.ts#L37
[bands]: https://github.com/OpenBeta/sandbag/blob/88b235957c12c0c4fe95adfc2a24468d09c105ad/src/GradeBands.ts#L28
[oldlists]: https://github.com/OpenBeta/sandbag/blob/88b235957c12c0c4fe95adfc2a24468d09c105ad/src/index.ts
[fontlist]: https://github.com/OpenBeta/sandbag/blob/88b235957c12c0c4fe95adfc2a24468d09c105ad/src/scales/font.ts#L7
[uiaapat]: https://github.com/OpenBeta/sandbag/blob/88b235957c12c0c4fe95adfc2a24468d09c105ad/src/scales/uiaa.ts#L8
[vscore]: https://github.com/OpenBeta/sandbag/blob/88b235957c12c0c4fe95adfc2a24468d09c105ad/src/scales/v.ts#L77
[braz]: https://github.com/OpenBeta/sandbag/blob/88b235957c12c0c4fe95adfc2a24468d09c105ad/src/scales/brazilian.ts#L66
[uiaatest]: https://github.com/OpenBeta/sandbag/blob/88b235957c12c0c4fe95adfc2a24468d09c105ad/src/__tests__/scales/uiaa.ts#L25
[readme]: https://github.com/OpenBeta/sandbag/blob/88b235957c12c0c4fe95adfc2a24468d09c105ad/README.md
[c-first]: https://github.com/OpenBeta/sandbag/commit/2d4bbdb7f60a543fec3fb5ee1bce9d7ca98ffc42
[c-uiaa]: https://github.com/OpenBeta/sandbag/commit/6fa7408163a1bb3d8320e8be3b8f29e26396bf17
[c-ewb]: https://github.com/OpenBeta/sandbag/commit/322accf
[uiaadoc]: https://www.theuiaa.org/documents/sport/THE-SCALES-OF-DIFFICULTY-IN-CLIMBING_p1b.pdf
[mp]: https://www.mountainproject.com/international-climbing-grades
[wiki]: https://en.wikipedia.org/wiki/Grade_(climbing)#Comparison_tables
[bmc]: https://thebmc.co.uk/en/indoor-climbing-grades-explained
[vom]: https://doi.org/10.5817/StS2018-2-18
