# AGENTS.md — night_city (Kasumi · District 09)

## What this is

Kasumi · District 09 is an original, static Blender night-city scene built procedurally with Blender's bundled Python (`src/`) and accompanied by offline HTML viewers (`Gallery.html`, `Tour.html`, `Map.html`) and Cycles renders (`renders/`).

Non-goals: real-time game engine runtime, online backend, or modifying saved Blender user preferences.

<!-- FLEET-CANON:BEGIN sha=9aa6cadc4547 From ../fleet/FLEET.md. Do not edit. Local rules in docs/policies/local-rules.md -->
## Fleet constitution

Read `../fleet/docs/work-rules.md` first. Local rules may only tighten these. [R13]

- Main agent owns delivery. Use subagents for independent work to save main-thread tokens or improve speed or quality. Summarize results. Keep small or tightly coupled tasks local. [R2, R3]
- `main` in primary checkout only. No side branches or linked worktrees. Check status first. Commit only your paths. Never revert or overwrite others' work. [R7]
- Ask before force-pushing, history rewrites, deploying/publishing, major product/architecture/dependency changes, persistent format or security changes and external actions. Edit rules, skills, runbooks or memory only on request. [R8]
- Fast checks and small commits at each working step and stop. Pass full gates and inspect outgoing commits before pushing to `main`. Follow code CI. Docs alone need content and docs gates. [R14, R15]
- Batch reads. Script routine work. Back off empty polls. Serialize shared writes and heavy gates. Fix contention. Trim stale context at milestones. [R5, R6, R22]
- For substantial or high-risk changes, use independent review when available. Review the exact revision against the task's criteria; `../fleet/docs/skills/multi-cli-review.md` provides the review mechanics. [R10]
- Desktop by default. Verify headlessly at full resolution via real controls, fixed and random views. Rethink after 2 failures per cause, stop at 5. [R11, R16]
- Test invariants and owner defects. Log defects in `docs/learning/defect-register.md`. Gitignore raw output. No binaries >512 KiB, files >1 MiB or `docs/devlog/`. Plans/reviews in `docs/work/`. [R9, R17, R23, R24]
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
