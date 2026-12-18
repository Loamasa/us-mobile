# Handoff to Codex — us-mobile (2026-12-04)

Read this first, then `AGENTS.md`, `PLAN.md`, `STATUS.md`, `.context/memory.md` (gotchas), `docs/decisions.md`.
This file is a snapshot. Where it disagrees with the code or git, trust the code and git.

> Since 2026-12-18 work is on `fel/m2-offline-map` (Milestone 2, offline Malmö map). `fel/phase1` is retired. Current state: [STATUS.md](STATUS.md). The rest of this file describes 2026-12-04 (M1 on `fel/phase1`).

## What the project is
- "us": a nonprofit, location-based social app for friends (map of friends, spots, signals, encrypted chat). Owner: Pål (Malmö). Lead dev: Felix (`FSopelsa`).
- Stack: Expo SDK 58, React Native 0.88, React 19.3, TypeScript 6, NativeWind 4.2.7 + Tailwind v3, Firebase JS SDK 12. Android only.
- Backend: Firebase project `us-v1-ff6b3` (Spark/free plan, Firestore region `europe-north2`). Expo/EAS owner `fsopelsa`. Profiles: development / tester / production.
- All user content is end-to-end encrypted at the `src/lib/firestore.ts` boundary. The rules refuse plain text. Read `docs/encryption.md` before you store anything new.
- The Android map is an OpenStreetMap shim (`src/dev/fakeMaps.tsx`, selected in `metro.config.js`). It is not Google Maps or MapLibre.

## Repo state on 2026-12-04
- Branch `fel/phase1`. HEAD `4cf052b` (2026-12-04: workflow rules in CLAUDE.md/AGENTS.md, `docs/decisions.md`, `.projectmem/` untracked). Typecheck passes, `npm test` 65/65 (checked 2026-12-04).
- 7 commits ahead of `origin/fel/phase1`, not pushed. Do not push unless the owner asks.
- Stray `@heroku/http-call` dependency removed (owner's decision 2026-12-04).
- Still uncommitted: `package.json` `allowScripts` block (local npm install-script approvals), `.claude/settings.json`, `.idea/*` (local tool settings), plus the STATUS.md / `.context/memory.md` / `.context/project-map.md` edits from the 2026-12-04 Codex session.

## Recent work (2026-12-01 to 12-03)
1. Review fixes 1–9 (2026-12-01): rules require a new profile to own its handle and a new chat to include only the creator's friends. Keys pin only from `publicKeys`. The decrypt cache keys on the whole envelope. Guest sign-out warns. Read-time checks for friend spot and display name. Chat keeps profile listeners. Composer always creates a new group.
2. All branches merged into `fel/phase1` (2026-12-02). `main`'s MapLibre swap (`e112975`, PR #6) left out on purpose. It is in history for M2.
3. 2026-12-03 commits:
   - `3c49bcc` guest sign-in fix: `ensureGuestProfile` writes handle + profile in one batch. `app/index.tsx` finishes an interrupted guest setup. An offline launch lets the guest in.
   - `e19a07d` own location dot: `src/components/map/MyLocationDot.tsx`, used on the main map, the onboarding spots map and `MySpotsModal`. Hidden in ghost mode and on iOS.
   - `0533eb9` Add Friend sheet shows your own `@handle` with a Share button (native share sheet).
   - `f868957` guest button hidden behind `GUEST_SIGN_IN_ENABLED = false` (`src/config/constants.ts`). Guest code stays, existing guests keep working.
   - `b7797da` docs, `d4d321e` `fingerprint.config.js` skips `.gitignore` and `package.json` scripts from the native fingerprint.
- Important: `d4d321e` changes the runtime version once. Tester APK `c15413c4` can no longer get OTA updates. A new tester APK is needed (STATUS.md item 1 says so since 2026-12-04).
- Nothing from 12-01 to 12-03 is deployed: rules not deployed, no OTA, no new APK.

## Plan — next working sessions
Current goal: Milestone 1 "Friends chat" (PLAN.md): friends install the APK, sign in, add by `@handle`, DM + group + leave work, one week without a chat-breaking crash. Do not build things outside M1.

Order:
1. Decide on the uncommitted changes above (keep the docs/workflow ones; ask about `@heroku/http-call`). Commit with the trailers from AGENTS.md.
2. Close the open review items in `TODO.md`:
   - `ensureGuestProfile`: retry only on `permission-denied` (taken handle), rethrow other errors.
   - `ensureGuestProfile`: time out the batch commit if the network drops mid-setup.
   - `app/index.tsx`: ignore a guest-setup result if the signed-in uid changed meanwhile.
   - Sign-in screen: say why a guest landed there after setup failed.
3. Check the location dot and the Share-handle button on Android (emulator or phone). The browser app does not cover these screens.
4. Release (owner runs these, they need the owner's accounts): deploy the rules (`npx firebase deploy --only auth,firestore`), build a new tester APK (`npm run apk`), and check the fingerprint matches before any later `eas update` (`npx expo-updates fingerprint:generate --platform android`).
5. Testing round: get feedback from the one friend who has the APK. Smoke-test on the owner's phone with `tester19`/`tester20`. Then invite more friends with `node src/dev/testerInvites.js` (see `docs/tester-distribution.md`).
6. Fix only bugs that break chat. JS fix = OTA update. Native change = new APK.

Open, needs the owner: privacy notice review and `SUPPORT_EMAIL` (`docs/privacy-notice.md`, `src/config/constants.ts`). Later: Sentry DSN as an EAS env var.

After M1 (do not start now): in-app invites (share sheet, invite codes, `us://add/<handle>`), then M2 real native map (MapLibre or Google Maps), M3 background location + push, M4 security review + forward secrecy, M5 public path. See PLAN.md "Later".

Known code debt (not M1): inline `style={}` in 26 files (CLAUDE.md wants `className`), dev fixture password in the bundle, `provisionTesters.js` writes `avatarUrl: ''`, onboarding slides pitch features that are "Coming soon", 17 moderate dev-only npm advisories.

## Rules that bite
- Before you commit: `npm run typecheck` and `npm test` pass. Run `npm run check:emulators` for rules or auth changes (needs Java 21, emulators start with `--project demo-us-app`).
- On Windows, `check:emulators` can leave the Firestore emulator on port 8088. Stop that `java` process before the next run.
- Restart the emulators after you edit `firestore.rules`. Hot reload keeps the old rules on Windows.
- Any native change, or an edit to a file in the fingerprint, gives a new runtime. OTA updates then do not reach old APKs.
- New Firestore fields need rule changes too, and stored user text must go through `sealValue`/`openValue`.
- Record each decision in `docs/decisions.md` (append only). Keep STATUS.md (current state), `docs/CHANGELOG.md` (dated history) and `.context/memory.md` (gotchas) up to date. Tick `TODO.md` items.
- Ask before you make a branch (`fel/<topic>`). Leave changes uncommitted for review unless asked. Never push unless told.
- Commit trailers: `Agent: Codex (<role>)` and `Why: <one line>`.
