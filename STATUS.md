# us-mobile — Status

> Current state only. Plan: [PLAN.md](PLAN.md). Commands: [README](README.md#commands).
> History: [docs/CHANGELOG.md](docs/CHANGELOG.md). Gotchas: [.context/memory.md](.context/memory.md).

## Last Updated

2026-12-30 — Event page with editing and a header photo on `fel/phase1` ([changelog](docs/CHANGELOG.md)). Tested in the browser against the local emulators, not on Android. Typecheck, 95 unit tests and the full emulator checks (41 rules tests) pass. The new Firestore rules were deployed to `us-v1-ff6b3` on 2026-12-31 and read back (ruleset `52709ace`).

2026-12-23 — UI review fixes on `fel/phase1`: Back closes every sheet, destructive map and friend actions confirm, screen-reader labels, safe-area layout, larger and brighter small text, native event date pickers. Adds `@react-native-community/datetimepicker` (native), so the next tester APK gets a new runtime. Typecheck, 93 unit tests and both bundle exports pass. Not yet seen on a phone or emulator. Details: [changelog](docs/CHANGELOG.md).

2026-12-19 — The offline map uses the design system colours (PLAN step 3). Checked in a debug build on the emulator with a friend group and gathering pins. Typecheck and 90 unit tests pass. Tester APK `077f9344` still has the old colours. The change does not alter the native fingerprint, but this PC computes a different runtime than that APK, so compare runtimes before sending it as an OTA update.

2026-12-18 — [Tester APK `077f9344`](https://expo.dev/accounts/fsopelsa/projects/us-mobile/builds/077f9344-e22d-449f-b403-6397f3a48aac) built from `d7e3923` (M2 offline map, profile photos, new runtime `19f93e37…`). `npm ci`, typecheck and 87 unit tests passed first. Not yet installed on a phone. Invites for `tester01`…`tester18` regenerated with this link; `tester19` and `tester20` have no usable password on this PC (see `.context/memory.md`).

2026-12-18 — Work is on `fel/m2-offline-map` (M2). `fel/phase1` is retired: it and `main` were fast-forwarded to the M2 commit `77e442b` and pushed to `origin` and `dev`. Typecheck and 87 unit tests pass on `77e442b`.

2026-12-14 — M2 offline map built on `fel/m2-offline-map` (uncommitted). All four Android map screens use MapLibre with the Malmö file in the APK; `react-native-maps` and the Google key are gone. A local release build on the emulator, with app data wiped and flight mode on, drew the Malmö map with the OpenStreetMap credit, and a map tap opened "Name this spot". MapLibre logged no network attempts. Typecheck and 87 unit tests pass. A debug build signed in against the local emulators drew the main map with a friend group and a gathering pin, opened the group card on tap, placed a spot with its circle, and showed "Offline map covers Malmö only" when the camera moved to Lund. The emulator GPS stayed in California, so the own dot and the spot circle were checked on a blank map, not on Malmö streets. Not yet tested: a real phone, event markers on the map, the event location picker, My Spots (tap and search to place), map colours (PLAN step 3). APK size: the local universal release APK is 161 MB; the map files add 10.3 MB and MapLibre's native library 7.9–11.2 MB per CPU type. Compare with the next `npm run apk` size.

2026-12-14 — Dropped Expo Observe (package, plugin, calls, privacy notice text). Native change: the next tester APK gets a new runtime. Restored the profile-photo recovery that was removed locally without a recorded reason. Deleted the old Codex smoke-test folder and its worktree.

2026-12-14 — Merged the 2026-12-04..06 remote work into local `fel/phase1` and pushed `6e66b10` to `origin` and `dev`. Typecheck and 81 unit tests pass. M1 closed, M2 (offline Malmö map) planned in PLAN.md. Decisions recorded: privacy promise, offline map files, push for messages, crash reports off.

2026-12-06 — Expo Observe measures startup when onboarding, sign-in, or the signed-in map is usable. Both privacy notices describe Observe and scheduled event data. Debug builds also send diagnostics for testing. A new APK build and Observe dashboard verification are pending.

2026-12-06 — All six production event indexes are ready, and both ordered queries returned HTTP 200. Events move to Past as their three-hour window ends. Ghost Mode changes the profile and clears the location in one write batch. Gathering chat opens only for chat members. Typecheck, 81 unit tests, 39 Firestore rules tests, Expo compatibility, and Android and web bundle exports passed. The browser test verified the Upcoming to Past transition against local emulators.

2026-12-06 — Production Firestore ruleset `d89f140e` matches the tested rules file. It blocks location writes while sharing is off and closes event joining and approvals three hours after the start.

2026-12-06 — Updated `expo-location` to `58.0.24` and `expo-router` to `58.0.34` for Expo SDK compatibility. Expo compatibility check, typecheck, and 72 unit tests pass. The current Android runtime fingerprint is `1daabbab88787d6f15b078f122475c2430933e79`. A fresh APK is required to test this runtime.

2026-12-06 — The event location picker draws a visible marker for a searched location and moves it when the host taps the map. A regression test covers both paths and confirms the selected coordinates.

2026-12-05 — Events can have an optional location. The host searches an address or picks a point on a map in Create event. Located events show as pins on the Map tab from their start until 3 hours later. Typecheck, 71 unit tests and 34 rules tests pass. Not yet run on a device or in the browser. The updated Firestore rules were deployed to `us-v1-ff6b3` on 2026-12-05 (Firebase CLI reported success; ruleset not read back). See [decisions](docs/decisions.md).
2026-12-05 — [Tester APK `4c813c34`](https://expo.dev/accounts/fsopelsa/projects/us-mobile/builds/4c813c34-c391-4d48-93d1-edc87d0af46d) built from `c4079ab` with runtime `6421ce371c20d201dc9e5fd2aa29d0bf72fc256c`. The previous build `23761bc2` has runtime `fe91143e…`. Not yet installed or tested.
2026-12-05 — [Tester APK `23761bc2`](https://expo.dev/accounts/fsopelsa/projects/us-mobile/builds/23761bc2-715c-4c07-aaf3-95c610491cab) built from `9643e4b`. Verified the signature and installed the APK on an Android emulator. `tester19` signed in, opened Events, and stayed signed in after a force-stop. Camera upload, library replacement, and photo removal all reached production. Physical-phone smoke testing, feedback, and invites are pending.

2026-12-04 — Verified the Events and profile-photo merge on `fel/phase1` (`9643e4b`). Typecheck, 70 unit tests and 33 rules tests passed from a clean snapshot. Deployed Firestore rules to `us-v1-ff6b3` and read back ruleset `c3ecc883` to confirm it matches the tested file.
2026-12-04 — Verified the tester APK download and reran typecheck, 65 unit tests and 28 rules tests from the release snapshot. Deployed and read back the tested rules on `us-v1-ff6b3` (ruleset `5145f9a8`). Verified the required indexes and field overrides were already present. The production browser smoke test passed handle-based friend requests, encrypted DMs both ways, encrypted group messages and leave, unfriend and session reload. Removed the disposable test users and records. The signed Android APK signed in to production and restored the same tester account after a force-close on the emulator. Phone testing and the one-week Friends Chat pilot are still open.
2026-12-04 — Finished the four guest recovery review fixes. Verified interrupted setup, offline commit recovery and stale auth results with local tests. Android emulator smoke passed for the own-location dot, Share Handle, chat and session restoration, with a second account in the web app.
2026-12-04 — [Tester APK `2e88bce6`](https://expo.dev/accounts/fsopelsa/projects/us-mobile/builds/2e88bce6-5daa-48d4-ad17-99146f14a226) built from `4cf052b` plus the guest recovery changes. Verified Android runtime `5d897eaba15404d9456472ececa4d6fd4dcb2380` and the same signing certificate as the previous tester APK.
2026-12-03 — Guest recovery, the own-location dot, Share Handle, the hidden guest button, and the fingerprint config are committed through `d4d321e` ([changelog](docs/CHANGELOG.md)).
2026-12-04 — Added a scheduled Events tab with independent visibility and admission settings. The new rules are live. Testing this flow on Android requires a tester APK built from the merged branch.
2026-12-04 — Merged the tester line into "main". Android and web continue to use the OpenStreetMap shim. The MapLibre implementation is available in Git history.
2026-12-03 — Guest sign-in fix (`efc8dfc`), own location dot on the Android map, and a Share-your-handle button in Add Friend added to `fel/phase1`, uncommitted ([changelog](docs/CHANGELOG.md)).
2026-12-02 — `main` merged into `fel/phase1`: every branch's work is now in this line. Kept the OSM map shim and Expo `fsopelsa`; `main`'s MapLibre swap (PR #6) was left out on purpose ([changelog](docs/CHANGELOG.md)).
2026-12-01 — Review findings 1–9 fixed on the branch (rules + client). Not yet deployed.
2026-11-30 — Open items re-checked against the code and backend; done items moved out.

## Now
**Milestone 2 — Offline map on the phone** ([PLAN](PLAN.md)), branch `fel/m2-offline-map`. Next: the phone test and a tester APK (PLAN step 7). M1 is closed. Build a new tester APK from `fel/m2-offline-map` before inviting more friends: it carries profile photos, the offline map and a new runtime.

## Stack
Expo SDK 58 Â· React Native 0.88 Â· React 19.3 Â· TypeScript 6 Â· Maps 1.29.11 Â·
NativeWind 4.2.7 + Tailwind 3 Â· Firebase JS SDK 12. Android only.

## What is done
- Firebase project `us-v1-ff6b3` (since June): Email/Password on, Anonymous (guest) on, `tester01`…`tester20` exist (recreated 2026-11-27, creds in gitignored `testers-credentials-us-v1-ff6b3.csv`). Current rules deployed and indexes verified 2026-12-04. Database region `europe-north2`.
- Chat flow checked two ways: two accounts in the browser app on emulators; friend → DM → group → leave → remove on Felix's old test backend (`us-felix-test-20261030`, no longer used by the app). All encrypted, server holds no text.
- EAS project: owner `fsopelsa` (`d74d2bb5-…`). Profiles: development / tester / production. Its signing keystore already exists on EAS.
- Every flow worked on device in June (Expo Go + emulators). Encryption is newer and not phone-tested.
- Chat: DM, group, info sheet, safety code, leave group, remove friend, unread dot. Signal setter. Stale markers dimmed.
- Guest button hidden since 2026-12-03 (`GUEST_SIGN_IN_ENABLED`); existing guests keep working. Sign-up stays open for them (decision 2026-11-27). Closing sign-up (Firebase console → Authentication → Settings → User actions) would also block guests.
- Tester APK `c15413c4-…` (built 2026-11-28 from `d7c5f11`: Expo 58.1, guest sign-in, e2ee fixes; runtime `f02a92f8…`) checked on the emulator from a clean start: intro, guest sign-in, location prompt, My Spots, OSM map. Older APKs (`47ce2427`, `88d6c360`, `a8685a45`) are on old runtimes and get no new OTA updates.
- Old Firebase test projects `us-felix-test-20261030` + `test-fsop` no longer show in `firebase projects:list` (checked 2026-11-30).

## Open — needs you
1. **Use the [latest tester build](https://expo.dev/accounts/fsopelsa/projects/us-mobile/builds/4c813c34-c391-4d48-93d1-edc87d0af46d) for the phone smoke test.** It includes Events and profile photos. Install over the previous APK to preserve on-device keys.
2. **Testing round** (PLAN M1 steps 6–7). Smoke-test on a phone with `tester19` or `tester20`. Then ask the November 28 recipient for feedback and invite more testers with the EAS internal link. The tester CSV holds app sign-in accounts. Use a separate contact for each recipient. See the [tester invite guide](docs/tester-distribution.md#message-for-testers).
3. Review `docs/privacy-notice.md` + confirm who is named as responsible and `SUPPORT_EMAIL` (now `pal.schakonat@gmail.com` in `src/config/constants.ts`).
4. Later: Paid plan → server-side expiry (TTL) on `locations.expireAt`, `broadcasts.expiresAt`.

## Open — code items (not M1)
1. Android map (MapLibre, offline Malmö file) is checked on the emulator only. Outside Malmö the map is blank ([decision](docs/decisions.md)).
2. Background location not built.
3. Push notifications not built: unread dot only shows with app open.
4. Minor: `provisionTesters.js` writes `avatarUrl: ''` (type `string | null`); dev fixture password `test123456` in the JS bundle (`src/dev/devAccounts.ts`, `app/_layout.tsx`); inline `style={}` in 26 screens and components, not only chat (CLAUDE.md asks for `className`).
5. Onboarding still describes the broader Cultures and Events concept. Scheduled events are available in the Events tab.
6. Tutorial overlays — backlog.
7. Dep advisories: 17 moderate, all dev/CLI/build tools (re-checked 2026-11-30) — [audit](docs/dependency-audit.md).

## Key files
| File | What |
|---|---|
| `app/(tabs)/chats.tsx` | Chat list, composer, friend requests |
| `app/chat/[chatId].tsx` | Chat detail |
| `src/features/chat/ChatInfoSheet.tsx` | Members, leave group, remove friend |
| `app/(auth)/signin.tsx` | Tester sign-in (Account ID + password) |
| `app/(tabs)/map.native.tsx` | Map screen |
| `src/features/map/mapProjection.ts` | Clustering (shared with tests) |
| `src/lib/firestore.ts` | All Firestore helpers, encrypt/decrypt at the boundary |
| `src/features/e2ee/` | Encryption core, key storage, key trust |
| `src/config/firebase.ts` | Firebase config + emulator switch |
| `src/dev/provisionTesters.js` | Make tester accounts |
| `src/dev/testerInvites.js` | Tester CSV + APK link → one-tap SMS / email / WhatsApp invites (gitignored output) |
| `src/dev/fakeMaps.tsx` / `src/dev/webMercator.ts` | Browser map shim on OSM tiles / its tested projection math |
| `firestore.rules` / `firestore.indexes.json` | Rules + indexes |
| `eas.json` / `app.json` | Build profiles / native config |
