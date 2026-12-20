# AGENTS.md — night_city (Kasumi · District 09)

## What this is

Kasumi · District 09 is an original, static Blender night-city scene built procedurally with Blender's bundled Python (`src/`) and accompanied by offline HTML viewers (`Gallery.html`, `Tour.html`, `Map.html`) and Cycles renders (`renders/`).

Non-goals: real-time game engine runtime, online backend, or modifying saved Blender user preferences.

<!-- FLEET-CANON:BEGIN sha=bbfd89b7be50 generated from ../fleet/FLEET.md by `npm run sync-canon` — do not edit inside this block; this repo's own rules go in docs/policies/local-rules.md -->
## Fleet constitution

Shared rules for `github/` repos (`../fleet/FLEET.md`); repo rules live in `docs/policies/local-rules.md` and cannot weaken these limits. [R13]

- Work directly on `main` in the primary checkout (no side branches or linked worktrees); check status before editing, commit only your paths, and never revert or overwrite others' work. [R7]
- Commit and push directly to `main` in small coherent units; ask before force-pushing, rewriting history, deploying/publishing, major architecture/dependency/format/security changes, external actions, or editing fleet/local rules (propose in `../fleet/canon-candidates.md`). [R8, R14]
- Pass fast checks on intermediate commits and full gates before pushing; inspect outgoing commits first and follow CI to completion. [R14, R15]
- Batch independent reads. Script mechanical work or use lower effort. Back off after empty polls. Trim stale context at milestones, keeping evidence. [R5, R6]
- For substantial or high-risk changes, use independent review when available. Review the exact revision against the task's criteria; `../fleet/docs/skills/multi-cli-review.md` provides the review mechanics. [R10]
- Desktop-only unless specified; verify visual work headlessly at full resolution; stop after 5 failed attempts at one root cause. [R11, R16]
- Encode invariants and owner defects as tests/lints (record owner defects in `docs/learning/defect-register.md`); keep raw output ignored, no binaries >512 KiB or files >1 MiB, no `docs/devlog/`; keep multi-session plans/reviews in `docs/work/`. [R9, R17, R23, R24]
- Node 24 baseline; plain words, one line per paragraph. Reviewers never hardcode CLI versions or model IDs; use the latest flagship model at highest thinking effort with fallback per `../fleet/docs/skills/multi-cli-review.md`. [R25, R28, R29]
<!-- FLEET-CANON:END -->

## Gates

Run with Blender 5.3.1's bundled Python (`--background --factory-startup --disable-autoexec --python-exit-code 2`) from the repository root:

- Layout & clearance check (read-only): `blender ... -P src/district_plan.py -- --check` — checks building clearances, street network, and both map stages without modifying files.
- Quick proof render into `.cache/`: `blender ... -P src/build.py -- --load Kasumi-Canal.blend --shot <n> --width 1600 --samples 32` — inspect rendered pixels before calling visual work done.
- Full rebuild and render commands live in [README.md](README.md#render-or-rebuild-from-source).

## Invariants & boundaries

- Existing `.blend` projects (`Kasumi.blend`, `Kasumi-8K.blend`, `Kasumi-Canal.blend`) are protected from silent overwrite: rebuild to a fresh filename with `--save <new>.blend` and verify before replacing.
- Keep offline viewers (`Gallery.html`, `Tour.html`, `Map.html`) working directly against `renders/` with no server required.
- Proof renders and temporary outputs go under ignored `.cache/`.
