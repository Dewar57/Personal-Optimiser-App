# Working with Claude on this project

For Kuba: how to run sessions, which model and effort to pick, and what to
type. Agents follow `AGENTS.md`; this file covers your side of the work.
Written 2026-12-20 from a review of the repo setup.

## Short version

- **Default: Opus at medium effort.** It fits commits whose scope is set in a plan.
- **One session = one commit** from a plan (or 2–3 very small ones).
  Merge its PR before you start the next session.
- **Raise effort for risky commits**: storage, migrations, sync, conflicts,
  engine maths. Each plan's commit table has an *Effort* column.
- **Planning, building and reviewing happen in separate sessions.**
- **If a session hits autocompact, the commit was too big.** Next time,
  split it in two. Don't rely on the summary.
- **Whatever must survive goes in markdown** (plan, roadmap, spec), never
  only in the chat.

## Which session for what

| Work | Model | Effort | Notes |
| --- | --- | --- | --- |
| Plan a milestone | Opus | high | Back-and-forth until the plan is agreed. No code. |
| Build a commit | Opus | from the plan's *Effort* column (usually medium) | One commit, one PR |
| Docs-only commit (demo note, roadmap tidy-up) | Sonnet | medium | Uses less of the Pro limit |
| Review a PR | Opus | high | Fresh session that did not write the code |
| Fix failing CI | Opus | medium | Same branch as the PR |
| Record device results (spike, demo on the iPhone) | Sonnet | medium | You run it on the device and paste the results |
| Quick question about the code | Sonnet or Opus | low or medium | |

### Why a fresh session per commit

- Each cloud session clones the repo and gets its own branch and PR. A new
  session works like `/clear` in the terminal.
- A small context makes fewer mistakes and uses less of the Pro limit.
- Everything a session needs is already in files: `AGENTS.md` (rules and
  done-check), the plan (scope of the commit), the roadmap (where we are).
- **Merge the previous PR first.** If you can't, name the base branch in
  the prompt (see the templates below), or the new session starts from
  `main` without the previous commit.

## Effort

- **medium**: the default for Opus. Use it for commits with a clear scope.
- **high**: storage, Dexie versions and migrations, sync, conflict
  handling, engine maths, anything with an `algorithmVersion`. Bugs here
  are quiet, and once sync runs they reach every device.
- **xhigh**: only for the hardest single commits, e.g. M3s commit 5
  (hybrid clock and conflicts). It costs noticeably more of the limit.
- **max**: not needed for this project.

How to set it:

- At the start of the session: `/effort high` (or `/effort` with no level
  to get a slider). The level can be saved as the new default, so start
  the next session with `/effort medium` if you don't want that.
- Pick the model when you start the session (model picker, or `/model`).
  To switch from Opus to Sonnet, start a new session. Don't switch mid-task.
- **`ultrathink`**: put the word anywhere in one prompt to get deeper
  reasoning on that turn only. Your effort setting stays the same. Good for
  one hard question in an otherwise routine session.
- Higher effort doesn't only mean longer thinking. Claude also checks more
  edge cases and its own work, and may start subagents, which use your
  limit too. If you don't want subagents, write "don't use subagents" in
  the prompt.

## Prompt templates

**Build a commit**

```text
Build commit 3 of docs/plans/2026-12-19-m3s-sync.md (sync tables, schema v4,
migration test). Follow AGENTS.md. When typecheck, test and lint pass, mark
commit 3 done in §9, commit, push and open a PR.
```

Put the commit's topic in brackets. If the number and the topic don't
match, Claude notices, so you catch a wrong number.

**Build on a branch that isn't merged yet**

```text
Base: branch claude/<name> (PR #12, not merged yet). Build commit 4 of
docs/plans/2026-12-19-m3s-sync.md (change-capture middleware). Follow AGENTS.md.
```

**Plan a milestone** (Opus, high)

```text
Write the plan for M3e in docs/plans/<date>-m3e.md, in the format of
docs/plans/2026-12-19-m3s-sync.md: goal, data model, tests, a commit table
with an effort per commit, risks and open questions for me. Read spec D29
and docs/roadmap/m3e-logger.md, and only the research files they
name. No code. Ask me the open questions before you finish the plan.
```

**Review a PR** (fresh session, Opus, high)

```text
Review PR #12 against docs/spec.md and AGENTS.md. List findings, most serious
first: broken hard rules, wrong maths, missing or weak tests, migration and
data-loss risks. Don't change the code.
```

**Record device results**

```text
Results of the M3s demo on my iPhone: <paste>. Write them into the plan's
results section and update "Where we are" in docs/roadmap.md. No code changes.
```

**Fix CI**

```text
CI failed on PR #12. Find the cause and fix it on the same branch.
Don't skip or disable tests.
```

Tips:

- Name the file and the section. "Look at the research" makes Claude read
  hundreds of KB. `AGENTS.md` now says to read only named research files.
- Write your answers to plan questions into the plan (the *Answers*
  section), so the next session sees them.
- If you notice something unrelated during a session, ask Claude to add it
  to the roadmap's open decisions rather than fix it in the same PR.

## Effort per commit in the current plans

Every plan's commit table has an *Effort* column. The next sessions, with
their effort, are in *Next steps* in `docs/roadmap.md`. New plans get the same
column when they are written.

## Subagents with their own model: not for now

A subagent file in `.claude/agents/` can set its own model and effort.
Three were drafted in the review (`builder-light`: Sonnet, medium;
`builder-standard`: Opus, medium; `builder-critical`: Opus, xhigh). Then
"build commit 4" would hand the commit to the right builder automatically.

They are **not** in the repo, because:

- Compared with Opus at medium for everything, they don't use less of the
  Pro limit. Sonnet saves a little on small commits, and xhigh costs more
  on the big ones.
- You see only the builder's summary, not every step, so it's harder to
  steer mid-task.
- Typing `/effort high` at the start of the few risky sessions takes five
  seconds.

Add them later if you start running several commits in one go without
watching, or if you keep forgetting to raise the effort. To add them: put
the three files in `.claude/agents/`, add a *Builder* column to the plans,
and add one line to `AGENTS.md` saying that a planned commit goes to the
builder named in its row. Then run `/agents` in a new cloud session to
check that they load. A `CLAUDE_CODE_EFFORT_LEVEL` variable in the cloud
environment would override their effort, so don't set one.

## Habits that protect the data

The data is the product, and sync is the riskiest part built so far. A sync
bug can copy a bad edit or a deletion to every device.

1. **Export JSON before every update that changes the schema** (Settings → Backup → *Download JSON
   backup*). The next ones are M3g commits 6 and 9. Keep the file out of the
   repo (D22).
2. **The Pi has its own backups** (nightly, and hourly to the notebook). The
   restore drill passed on 2026-12-20 (`server/README.md` parts 6 to 8).
   Repeat it after a larger change to the server.
3. **CI blocks merges.** Checked 2026-12-26: the ruleset on `main` is active.
   It needs a pull request with `check`, `e2e` and `server` green, and blocks
   force pushes and deletion.
4. **End-to-end tests for flows that can lose data.** Playwright runs in CI and
   covers a workout, food, the scanner, sync between two devices and the JSON
   backup (`e2e/backup.spec.ts`): fill the app, export, restore into an empty
   browser, compare every table. An older version 4 file is restored too. A new
   table makes that test fail until it is in the backup or listed as left out.
5. **Skim diffs in `src/engines/` and `src/storage/` yourself.** Tests show
   that the code does what the tests say, not that the tests check the
   right thing. A wrong formula or a bad migration shows up there.

## Priorities

- **Use the app daily now**, not only at M7. The energy log and workout
  logger are live on Pages. Real use finds the bugs and friction that matter
  most.
- **Answer the open decisions when their milestone comes up**, not all at
  once: `docs/roadmap.md` lists them in that order. Real use will settle
  several of them.
- **Watch the ratio of research to building.** `docs/research/` and
  `docs/evidence/` are about 700 KB. The roadmap was split on 2026-12-26: a
  short page, and one file per milestone in `docs/roadmap/`.

## End of every session

- [ ] typecheck, test and lint pass (CI green on the PR)
- [ ] the commit is marked done in the plan's commit table
- [ ] *Where we are* and *Next steps* in `docs/roadmap.md` updated if a milestone finished
      or the next step changed
- [ ] answers and device results written into the plan
- [ ] PR opened, and merged before the next session starts
