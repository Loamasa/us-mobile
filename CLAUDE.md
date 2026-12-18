# us-mobile

Nonprofit location-based social app. Expo SDK 58 + Firebase + NativeWind v4 + Tailwind v3.

## Session Protocol
Read `PLAN.md` (current milestone — build only what it needs), `STATUS.md` and `.context/memory.md` (project gotchas) at session start. Keep them current:
- Update STATUS.md after milestones, before commits, and on "wrap up". Dated history goes to `docs/CHANGELOG.md`, not STATUS.md.
- Update `.context/memory.md` when discovering gotchas — it is the single committed gotchas file (mirror collapsed 2026-06-11).
- Always tell the user when you update these files.
- Docs: short, plain words. One fact in one place — link, don't copy. Every command lives in README `## Commands`.
- Current branch: `fel/m2-offline-map` (M2). Ask before creating a branch; name it `fel/<topic>`, or `fel/<topic>/<Name>` when one topic has several branches (e.g. `fel/feature/CommunityTab`). Leave changes uncommitted for review unless asked to commit. Never push unless told to.

## Commands
Full list: `README.md` → Commands. Most used:
- `npm ci` — install · `npm run typecheck` — must pass before commit · `npm test` — map regressions
- `npm run emulators` → `npm run seed` → `npm run web` — local app in browser
- `npm run check:emulators` — full emulator checks
- `npm run apk` — tester APK (test project)

## Code Style
- Feature-first folders: `src/features/{name}/`
- NativeWind `className` everywhere, no inline styles
- Firestore reads: always `onSnapshot`, never one-shot `get()`
- Types centralized in `src/types/index.ts`
- One default export per file, named same as file
- Hooks: `use*` prefix. Constants: `UPPER_SNAKE_CASE`

## Design System
- Colors: void=#0F1115, fog=#F2F4F6, signal=#2E5CFF, mint=#00E096, rose=#F472B6
- Dark mode only. Glass morphism (bg-glass + border-glass-border + rounded-2xl)
- Font: Inter

## Architecture
- Locations: top-level `locations/{userId}`, sealed to friends. No spatial queries: clustering is client-side
- Friends: `users/{uid}/friends/{friendId}` subcollection
- Handles: `handles/{handle}` lookup for uniqueness
- Spots: `users/{uid}/spots/{spotId}` subcollection
- Clustering: client-side Haversine, 100m threshold
- Ghost mode: delete location doc + stop watcher + set globalLocationSharing=false
- Signals: `users/{uid}.currentSignal`, sealed to friends, client-side expiry check
- Encryption: user content is end-to-end encrypted at the `src/lib/firestore.ts` boundary, rules refuse plain text. See `docs/encryption.md` before storing anything new

## Workflow

1. **Record every decision.** When you choose between options (design, data model, library, scope), add an entry to `docs/decisions.md`: date, the decision, why, and what was rejected. Never rewrite an old entry: add a new one that replaces it. This keeps later changes cheap.
2. **Hand over clean code, tests and docs.** Before you report work as done: `npm run typecheck` and `npm test` pass, new logic has a test, no dead code or debug output is left, and the docs your change affects (README, STATUS.md, `.context/memory.md`, `docs/`) are up to date.
3. **`.projectmem/` is local tool data, not in git.** If it records something useful (a gotcha or a decision), copy it into `.context/memory.md`.

## Commit trailers

When you commit, end the message with these two trailer lines, together in its last paragraph, so the next agent knows who changed what and why:

    Agent: <your tool, and your role if you have one>
    Why: <the reason for the change, in one line>

## To-do list

This project's shared to-do list is `TODO.md`, one task per line as `- [ ] task`. When you finish a task on it, tick it as `- [x]`. Add work you find but won't do now. Commit the list with the change it belongs to.

## Sending work to the owner's PC

To hand a task to an agent on the owner's PC, push a branch named `omni/orders/<short-id>` to origin. If your git access only lets you push `claude/*` branches, push one of those instead. The branch's newest commit adds `order.md`, saying what to do and how, and ends its message with:

    Omni-To: Claude Code
    Omni-Status: open

Use `Omni-To: Codex` for Codex. To ask a read-only question about another of the owner's projects, also add `Omni-Ask: <that project's folder name>`. Commit any code the order needs on the same branch. The owner approves the order on their PC. The result comes back on the same branch as `report.md`, in a commit with `Omni-Status: done`.
