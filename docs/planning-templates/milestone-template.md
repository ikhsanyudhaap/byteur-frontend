# m<N>-<slug>.md

<!--
Fill this in BEFORE starting a round of work (one feature, one round of fixes, one
app/service). Keep it short — this is meant to take 10-15 minutes to write, not
hours. If a section genuinely doesn't apply, write "N/A" rather than deleting it,
so it's clear it was considered and skipped on purpose, not forgotten.

Naming: m0-bootstrap.md, m1-foundation.md, m2-<feature-slug>.md, etc. — numbered
in build order, inside docs/plan/. m0 is almost always project setup/scaffolding.

Once the round is actually built, this file's job isn't done — see "Checklist"
below. It hands off to the quality gate; it doesn't replace it.

If this file ever records something as "blocked, pending X" (a build, a user
go-ahead, an external dependency) and X later actually happens — in the same
session or a later one — come back and update THIS file once it's resolved,
not just assistant/session memory. Confirmed real gap, Amankeun, 2026-12-13:
`m9-pre-release-audit.md` recorded its real-device checks as blocked pending
an EAS build + user go-ahead; the build happened, the go-ahead was given, and
an entire round of real-device fixes landed — but all of it only ever got
written to `project_amankeun_app.md` (assistant memory), never back into the
milestone file itself, which still read "blocked" afterward. A milestone file
nobody re-opens to sync is exactly as unreliable as a never-re-verified
checklist — see `ui-foundation-checklist.md`'s own "don't trust a past 'read
it once'" lesson, same failure mode, different file.
-->

## Goal

One or two sentences: what this round adds, and why now.

## Scope

**In:**
-

**Explicitly NOT in** (prevents scope creep mid-round — if something tempting
comes up while building, it goes in a future milestone, not here):
-

## Flow

The user-facing path, step by step. Include the edge cases, not just the happy
path — empty state, error state, limit-reached state, what happens if the user
backs out halfway through.

1.
2.
3.

## Data / API changes

New endpoints, new fields, new tables/collections/schema changes. What existing
data this reads or depends on. If nothing changes here, write "N/A."

## Security / abuse considerations

Who can call this, and what stops them from abusing it? Specifically think about:
- What happens at the entitlement/paywall boundary, if there is one (can it be
  bypassed by a client-controlled value, a replayed token, a missing check?)
- What's the worst input a malicious or careless user could send, and is it
  actually rejected server-side (not just client-side)?
- Does this touch auth, sessions, or anything that should be invalidated when
  related state changes (e.g. a password change should kill other sessions)?

This section is the one most likely to catch a real bug *before* it's written,
instead of three weeks later in a code review — don't skip it just because
nothing obvious comes to mind; spend a minute actually thinking about abuse.

## Acceptance criteria

Concrete, checkable conditions. "Done" means every one of these is true —
not vibes, actual testable statements.

-
-
-

## Checklist (fill in after building, not before)

Once this milestone is actually built, run it through the standing 8-point
quality gate before calling it done — the same bar CalcEI and CuanDesk are both
held to. The spec above exists to make building correct the first time cheaper;
the checklist is the backstop for whatever it didn't catch. One doesn't replace
the other.

If this round touches any UI, also run `mobile-ui-checklist.md`'s sections
A-C per screen as it's built (visual consistency, interaction completeness,
accessibility) — separate checklist, same as-you-go rhythm.

**If this is `m0`/`m1` (a new app's foundation round) or the pre-release
round (the last one before shipping), also run `mobile-ui-checklist.md`'s
Section D (native platform capabilities — haptics-everywhere, back-button
exit confirmation on the root screen, the splash-screen duration-0 fix,
120Hz + faster-modal-slide plugins, window-background theme sync) and
`ui-foundation-checklist.md`'s own "How to use this for a new project"
list in full, start to finish, not just the sections that happen to be
top of mind.** This line exists because, without it, nobody was ever told
to — Section D's own text says "revisit at a new app," but nothing
pointed back to it from here, and the exact same one-time root-screen
gap (missing hardware-back exit confirmation) was independently missed
on ByteUR, then missed again on Amankeun, each only caught because the
user asked directly rather than either app's own checklist pass catching
it. Treat this bullet as a checkbox, not a suggestion:
- [ ] (m0/m1 or pre-release only) `mobile-ui-checklist.md` Section D run
      in full
- [ ] (m0/m1 or pre-release only) `ui-foundation-checklist.md`'s
      "How to use this for a new project" list run in full

Run as-you-go, per change, throughout the round (don't save these for the end):
- [ ] 2. Security audit
- [ ] 3. Dependency audit (usage, not just vulnerabilities)
- [ ] 5. Crash reporting wired up for anything new
- [ ] 6. Basic automated tests for new logic (if this adds a field to an
      existing shared response shape, also grep for and update any test
      doing exact-equality on that whole structure — see README's gotcha)
- [ ] 7. CI covers the new surface
- [ ] 8. Vulnerability scanning (`npm audit`/`pip-audit` or equivalent)

Run LAST, once the round's final shape is settled (only accurate against the
finished diff, not useful mid-round):
- [ ] 1. Full-diff code review
- [ ] 4. Unused-code/plugin audit (a real sweep — `depcheck`/`flake8 --select=F`
      or equivalent, false positives manually verified, not just incidental
      per-change tidying)

- [ ] All findings fixed, or explicitly accepted as a known trade-off and
      written down here (not silently dropped)
