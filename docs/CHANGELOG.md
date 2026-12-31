# us-mobile — Changelog

> Dated session history, newest first. Moved out of STATUS.md on 2026-06-11 (Phase 3 Step 1
> diet) — STATUS.md now carries only current state. New session entries land HERE; STATUS.md
> gets the updated state. Entries below the move are verbatim from STATUS.md.

## 2026-12-30 — Event page, editing and header photo
- **Event page:** `app/event/[eventId].tsx` opens from the Events tab and the map card ("Open event"). It shows the photo, full details, "Show on map", and join status or host controls. Cancel asks in a dialog.
- **Editing:** the Create event form moved to `src/features/events/EventComposer.tsx` and also edits. An unchanged start time is kept, so a running event can be corrected.
- **Header photo:** picked from the library, stored apart from the event, deleted with it. A photo from an interrupted event picker is dropped instead of becoming the profile photo.
- **Fixed:** picking any photo failed in the browser, profile photos included (`height: null` in the resize).
- **Rules:** host-only event `update` and `photos/header`. Deployed to `us-v1-ff6b3` on 2026-12-31.
- **Checks:** typecheck, unit, screen and rules tests, Android bundle export, and a walkthrough in the browser against the local emulators. Not run: a phone or the Android emulator.

## 2026-12-23 — UI review fixes (usability and accessibility)
- **Review:** every screen checked against the Web Interface Guidelines, mapped to React Native.
- **Back and confirm:** Android Back now closes Add Friend, New Message, the onboarding spot sheet and My Spots (form → list → closed). End broadcast, clearing a signal and ignoring a friend request ask first (`src/lib/confirmDestructive.ts`, moved out of `ChatInfoSheet`). Failed signal clear, broadcast decline and broadcast end now show an alert.
- **Labels:** map buttons, back and close buttons, text inputs, settings rows and switches have screen-reader labels and roles. Small My Spots buttons got a 48 dp touch area.
- **Text:** loading labels use "…", event times drop the seconds, chat times follow the phone's clock style. Text under 11 px raised to 11; hint text at 25–35 % fog raised to 50 % (about 4.9:1).
- **Layout:** headers, the tab bar, map overlays and the chat input use safe-area insets ([decision](decisions.md)).
- **Events:** native date and time pickers on Android; the pin shows the found address instead of coordinates ([decisions](decisions.md)).
- **Checks:** typecheck, 93 unit tests, Android and web bundle exports, `expo-doctor` (same single version-mismatch warning as before). Not run: a device or emulator.

## 2026-12-19 — M2: map colours from the design system
- **Colours:** `scripts/build-map.cjs` builds the map style from the `tailwind.config.js` palette instead of the stock Protomaps dark colours. Only colours changed in `src/config/mapStyle.json`.
- **Contrast:** street labels 2.1:1 → 5.8:1. Blue markers on water 2.4:1 → 3.3:1. `tests/map-style.test.cjs` guards both.
- **Checks:** typecheck, 90 unit tests, unchanged native fingerprint, debug build on a clean emulator against local Firebase emulators. Not run: a real phone, the onboarding, My Spots and event picker maps (they share the same style).

## 2026-12-18 — Tester APK 077f9344
- **Built** `npm run apk` from `d7e3923`. `expo doctor` warned about patch/minor Expo version gaps (`expo-router` stays at 58.0.34 on purpose) and a Gradle advisory that applies only to `buildSrc`/`kotlin-dsl` precompiled scripts, which this repo does not have.
- **Invites** regenerated for `tester01`…`tester18` from the passwords in the older invites file.

## 2026-12-18 — fel/phase1 retired, work on fel/m2-offline-map
- **Checked** every local and remote branch, worktree and stash: no uncommitted or unmerged work outside `fel/m2-offline-map`.
- **Fast-forwarded** `fel/phase1` and `main` to the M2 commit `77e442b` (typecheck and 87 unit tests pass) and pushed both to `origin` and `dev`. `main` is new on `dev`.
- **Cleanup:** pruned the deleted `analyze-the-beta-that-we-are-abo-2dc4c5` worktree and deleted its merged local branch.
- **Docs:** CLAUDE.md, STATUS.md and HANDOFF.md now name `fel/m2-offline-map` as the working branch.

## 2026-12-14 — M2: offline Malmö map
- **Spike:** MapLibre draws `assets/maps/malmo.pmtiles` offline on the emulator. `pmtiles://asset://` fails ("incorrect header check"), so the file ships as a Metro asset that `expo-asset` copies to the cache (`pmtiles://file://`). Fonts and icons load as `asset://` from the APK (`plugins/withMapAssets.js`).
- **Map build:** `npm run map:build` (`scripts/build-map.cjs`, `@protomaps/basemaps` 5.7.2) cuts the file, fetches fonts and icons from a pinned commit, writes `src/config/mapStyle.json`. Only the Latin glyph ranges ship: a scan of every label showed other scripts only at zoom 5 and below.
- **Swap:** main map, onboarding spots, My Spots and the event picker use `AppMap` / `MapMarker` / `MapCircle`. `react-native-maps`, its Metro alias, the Google Maps key and `check:maps-key` removed. My Spots pin no longer drags (tap or search instead). Outside Malmö the credit reads "Offline map covers Malmö only". Camera moves asked before the map draws become its start view.
- **Docs:** decisions, privacy notices (the map sends no requests), README Map commands, Android guide, dev setup, memory, map skill.
- **Checks:** typecheck, 87 unit tests; local release build on the emulator in flight mode after wiping app data: map, credit and tap-to-place work, no MapLibre network attempts. Debug build signed in against local emulators: friend group and gathering markers, marker tap, onboarding spot circle, own dot and the outside-Malmö note work. Not run: event markers, event picker, My Spots.

## 2026-12-14 — Privacy decisions, merge, M2 plan
- **Decisions** (docs/decisions.md): privacy promise modelled on Organic Maps; offline PMTiles map files, Malmö bundled in the APK (measured 9.2 MB), other regions later from the owner's server; push for messages, opt-in and content-free; crash reports off for M1, opt-in later; M1 closed, M2 started.
- **Merge:** local `fel/phase1` was 23 commits behind `origin`. Merged it (`6e66b10`), kept the 2026-12-14 PLAN/STATUS decisions in the two conflicts, and repaired garbled UTF-8 characters in STATUS.md. Pushed to `origin` and `dev`.
- **Dropped Expo Observe:** removed `expo-observe`, its `app.json` plugin and the `markInteractive` calls. Both privacy notices lose the "Performance diagnostics" text; the in-app notice now also says no crash reports are sent.
- **Kept photo recovery:** discarded an uncommitted local change that deleted `pendingAvatar` (the photo saved after Android kills the app during the camera).
- **Cleanup:** deleted the Codex smoke-test folder in `%TEMP%` and pruned its git worktree.
- **M2 plan** in PLAN.md. The M1 plan moved to `docs/archive/2026-12-14-m1-friends-chat.md`.

## 2026-12-03 — Guest sign-in fix + own location dot
- **Guest sign-in:** brought in `efc8dfc` from `omni/audit-repo-794ecd`. `ensureGuestProfile` writes the guest handle and profile in one batch, and the start screen (`app/index.tsx`) finishes a guest setup that was interrupted, or sends the guest back to sign-in. An offline launch (Firestore has no cache yet, error `unavailable`) lets the guest in instead of trapping them on sign-in. Checked against the handle rule from `c599833`: the batch passes it. `npm run check:emulators` covers a taken handle, an interrupted setup and the offline error code.
- **Own location dot:** the OSM shim ignores `showsUserLocation`, so the main map and the onboarding spots map showed no dot on Android. `MySpotsModal`'s dot moved to `src/components/map/MyLocationDot.tsx` and is used on all three maps (not iOS). The main map hides it in ghost mode.
- **Share your handle:** the Add Friend sheet shows your own `@handle` with a Share button (the phone's share sheet, no new dependency, ships by OTA). Before, a guest had to read `@guest_xxxxxx` off Settings and type it to friends. The empty chat list points to it.
- **Accessibility:** the Chats header icons (new message, add friend, settings) and the empty-state button now have screen-reader labels.
- Own location dot is drawn last, above spots and friend markers.
- **Guest button hidden** for the first tester round (`GUEST_SIGN_IN_ENABLED = false` in `src/config/constants.ts`). The code stays; existing guests keep working. Tester invite message no longer mentions guests.
- Typecheck ok, unit tests 65/65, `check:emulators` passes. Not committed, rules not deployed, no OTA yet. The dot is not yet checked on Android (the browser app uses other map screens).

## 2026-12-01 — Review fixes (findings 1–9)
- Rules: a new profile must own the handle it claims; a new chat may only include the creator's friends (up to 10 invitees).
- Encryption: keys pin only from `publicKeys`, never from a chat envelope; the decrypt cache keys on the whole envelope.
- Client: guest sign-out warns that the account is lost; friend spot and display name checked at read time; chat screen keeps profile listeners across messages; the composer always creates a new group.
- Removed `dashboard.html`, `TASKS.md`, `toggleUserSpot` and dead code. Unit tests 65/65, rules tests 28/28. Rules not deployed, no OTA yet.
## 2026-12-02 — All branches merged into fel/phase1
- **Checked** every local and remote branch, worktree and stash against `fel/phase1`. No uncommitted work, no stashes, one worktree. Only `main` held unmerged work: 3 commits (`claude/project-thread-zw3wvs` is already inside it). `cl/dreamy-dirac-ju2j20`, `claude/project-thread-03eqlp`, `feat/group-chat`, `omni/see-if-this-project-is-ready-for-d9e6b4`, `prel/great-faraday-hscinl`, `prel/hopeful-goodall-bbm8io`, `prel/zealous-curie-u46z05` were already in `fel/phase1`.
- **Merged `main`**, keeping `fel/phase1` for everything the MapLibre commit (`e112975`, PR #6) touched (user decision): Android keeps the OSM shim already in APK `c15413c4`, no new APK; Expo owner stays `fsopelsa`. MapLibre is not lost: it stays in git history at `e112975` if wanted later.
- `main`'s first-APK release checklist (`4d8643f`, `3448b3c`) moved to `docs/archive/2026-11-21-release-checklist-first-apk.md` with a not-current note: it was written for a MapLibre build under `lomasas-team`, and the first APK shipped differently on 2026-11-28.

## 2026-11-30 — STATUS open items re-checked
- Done items moved out of "Open — needs you": tester accounts, guest/sign-up decision, old Firebase test projects (no longer in `firebase projects:list`).
- APK `c15413c4` out with one friend since 2026-11-28; own-phone smoke test still open.
- Code items checked against source: all still open. Map item reworded (Android uses the OSM shim, not the native map); inline styles are in 26 files, not only chat; `npm audit` still 17 moderate.

## 2026-11-28 — Tester APK on Expo 58.1
- **Tester APK `c15413c4-…`** from `d7c5f11` (Expo 58.1, guest sign-in, e2ee fixes, runtime `f02a92f8…`). Installed over the old app on the emulator and run from cleared app data: intro slides, guest sign-in on first start, location prompt, My Spots, OSM map of Malmö; no crash. Not yet on a real phone; tester login and chat flows not tested.
- Invites regenerated with the direct `.apk` download link (simpler on a phone than the build page).
- Two test guest accounts now exist on `us-v1-ff6b3` (emulator runs).
- Docs sweep: June-era steps (old passwords file, "close sign-up", Maps billing blockers, old APK ids) removed from the Android guide, tester distribution, invites doc, README and PLAN. Dependency audit re-run (17 moderate, dev/build tools only). Laptop env report (11-07) archived. Privacy notice (doc + in-app) now covers guest accounts. In-app invites added to PLAN as the first step after M1.
- **OTA update** `eebe5495-…` ("privacy notice covers guest accounts", channel `tester`, runtime `f02a92f8…`, from `be8d706`) to APK `c15413c4`.

## 2026-11-27 — Docs tidy
- STATUS "Last Updated" held dated history again; the 11-25 and 11-26 lines moved here (older ones were already here).
- Google Maps billing steps parked: removed from STATUS and README as current tasks (Android uses OpenStreetMap for now, Google Maps not used yet); runbook kept in `docs/maps-key-hardening.md`.
- **Backend `us-v1-ff6b3`**: auth deployed (anonymous + email/password). Sign-up was closed (`ADMIN_ONLY_OPERATION`, also blocks guests) → turned back on; guests allowed for now. The June tester passwords were lost (the available CSV belonged to `us-felix-test-20261030`), so `tester01`…`tester20` (unused since 2026-06-18) and their `users`/`handles`/`publicKeys`/`locations` docs were deleted and recreated with `provisionTesters.js`. Checked: all 20 sign in, a guest sign-in works.
- **OTA update** `75d6b881-…` ("guest sign-in", channel `tester`, runtime `7e4fe518…`, from `cd0c7a3`) brings guest sign-in to APK `47ce2427-…`.
- **New tester APK** `88d6c360-…` (guest sign-in built in, no "open twice" needed); invites regenerated with its link. Guest sign-in + OSM map checked on the emulator with the older APK + OTA; the new APK is not yet installed anywhere. Expo packages then updated to the newest SDK 58 versions (`expo` 58.1.0 + 6 patches, `npx expo install --fix`): `expo doctor` 20/20, tests 56/56, Android bundle builds. New runtime, so APK `a8685a45` is replaced by the next build.
- **Merged `omni/see-if-this-project-is-ready-for-d9e6b4`** (`f7a6a2e`, 11-23): group send waits for members' public keys, a failed SecureStore read no longer overwrites the key pair, failed key loads retry, map location watcher cleanup. Tests 56/56. Not yet tested on a device. `origin/main` (MapLibre switch, 11-21) left unmerged for M2.
- Stale "rules not deployed" note fixed in memory. `TODO.md` added (CLAUDE.md and AGENTS.md pointed to it).

## 2026-11-26 — Android map on OpenStreetMap
- **Android map = OpenStreetMap** (same shim as web, `metro.config.js` → `src/dev/fakeMaps.tsx`), no Google key or billing needed. New tester APK build `47ce2427-…` (runtime `7e4fe518…`). Older EAS builds and the unused OTA update deleted. Firebase test projects `us-felix-test-20261030` + `test-fsop` to be deleted in the console (the CLI can't).

## 2026-11-25 — Expo back to fsopelsa, rules deployed
- **Expo back to `fsopelsa`** (`app.json` owner + project `d74d2bb5-…`; `lomasas-team` not used). **Rules + indexes deployed to `us-v1-ff6b3`** (current encrypted-data rules; one extra index on the server left alone). Database region checked: `europe-north2`. Expo SDK 58 patch bumps, tests 53/53. Tester APK built under `fsopelsa` (build `7809a060-…`, link on expo.dev → us-mobile → Builds), not yet installed on a phone.

## 2026-11-14 — GitHub branch clean-up: Maps key runbook folded into fel/phase1
- **Branches checked** against `main` (no open PRs): `feat/group-chat` (merged as PR #1 in April) and `cl/dreamy-dirac-ju2j20` (same commit as `main`) hold nothing new; `prel/great-faraday-hscinl` is the same commit as `fel/phase1`. All three to be deleted. `prel/hopeful-goodall-bbm8io` held one commit not on this line (entry below) and is folded in here.
- **Fold**: merged `prel/hopeful-goodall-bbm8io` with this line's docs as the base (4 doc conflicts: STATUS, memory, CHANGELOG, development-setup). Brought in `docs/maps-key-hardening.md`, `src/dev/checkMapsKey.js` + `npm run check:maps-key`, and the Phase 3 plan pointer (auto-merged into `docs/archive/plans/`).
- **Adapted the runbook to this line**: build profile `tester` / `npm run apk` instead of `preview` / `android:cloud`; `lomasas-team` keystore; no APK yet → API restriction first, Android-app restriction after the first build; enable Maps SDK for Android if missing; status re-checked today (still BILLING OFF, key `AIzaSyDbe2K0…`).
- STATUS "Open — needs you" 3 now follows the runbook's order (restrict → trim APIs → billing + $5 budget) and uses `npm run check:maps-key` as the check; dropped the stale "uncommitted" note from the 2026-11-09 line.
- **CI on the PRs** (Loamasa/us-mobile#3, #4): red only at `npx expo install --check` and `expo-doctor` because Expo shipped new SDK 58 patches (typecheck, `npm test` 53/53, both exports, `check:emulators` 24/24 all green). Bumped `expo` to ~58.0.25, then `EXPO_OFFLINE=1 npx expo install --fix` aligned the other 12 from its `bundledNativeModules.json` (online `expo install` failed here: api.expo.dev answered "bearer token is invalid"). Dropped the `expo-status-bar` config plugin `expo install` added to `app.json` (native change, not needed for the check). `expo-doctor` 20/20.
- **`check:maps-key` review finding** (Codex, #3): a project with the Geocoding API turned off also answers `REQUEST_DENIED`, which the script reported as RESTRICTED even for an unrestricted key. Now only Google's key messages count as RESTRICTED; other denials are INCONCLUSIVE (exit 2) and the runbook's step 7 shows how to read the key's `apiTargets`. All 11 outcomes exercised with a stubbed `fetch`; real run → BILLING OFF.
- Docs: STATUS (Last Updated, item 3), memory (new Maps gotcha), development-setup pointer, README `check:maps-key` row, this entry.

## 2026-11-09 — Back to the original backend (`us-v1-ff6b3`) and Expo account (`lomasas-team`)
- **Why**: user decision — run Milestone 1 on the original project instead of Felix's test project `us-felix-test-20261030` / Expo `fsopelsa`. Encryption and all M1 code unchanged.
- **Code/config**: `src/config/firebase.ts` (us-v1-ff6b3 client config from its `google-services.json`, Android appId as in June), `.firebaserc`, `EMULATOR_PROJECT_ID`/`FIRESTORE_PROJECT` in `runSeed`, `freshenLocations`, `verify*`, `provisionTesters` (+ its API key), `tests/firebase-sdk.cjs`, `tests/security.rules.test.cjs`, `tests/tester-invites.test.cjs`. `app.json`: owner `lomasas-team`, `extra.eas.projectId` + `updates.url` → `b9ed9b69-…`.
- **Maps key**: `app.json` back to the original Maps key `AIzaSyDbe2K0…`. The key set on 2026-11-09 (`AIzaSyBzq…`, commit `7b7f9a6`) turned out to be `us-felix-test`'s **Firebase web API key**; its "not authorized" answer only meant it is limited to Firebase APIs.
- **Tester CSV**: `provisionTesters.js` now falls back to the June `testers-credentials.csv` when `testers-credentials-us-v1-ff6b3.csv` doesn't exist yet (otherwise all 20 accounts would show "password unknown").
- `firebase.json` unchanged: `firestore.location` is only used when deploy creates a missing database.
- **Not done (needs logins)**: deploy current rules + indexes to `us-v1-ff6b3` (it still runs June's), first EAS build under `lomasas-team` (new keystore → its SHA-1 for the Maps key), Maps billing on the key's project.
- Verified on emulators: typecheck, `npm test` 53/53, `check:emulators` (encrypted seed, verify, verify:sdk, rules 24/24), browser sign-in + map + encrypted gathering + decrypted chats, 0 errors.
- Docs: STATUS, PLAN, README, memory, development-setup, tester-distribution, invites-and-distribution.

## 2026-11-08 — fel/phase1 merged with the overnight main-side work (`prel/great-faraday-hscinl`)
- **Merge**: `fel/phase1` merged into `prel/great-faraday-hscinl`, which held 8 commits made on top of `main` overnight. Felix's side is the base everywhere (docs, deps, config); the overnight additions were re-applied to fit this line (backend `us-felix-test-20261030`, Expo `fsopelsa`, `docs/archive/` layout). Code files merged without conflicts; the conflicts were docs, `package.json`/lockfile, `tsconfig.checks.json`, `.gitignore`.
- **Google Maps diagnosis**: the Android Maps key (`AIzaSyDbe2K0…`, separate from the Firebase key) is valid but Google returns `403 … You must enable Billing on the Google Cloud Project` for every Maps API → a phone build shows a grey grid. Native side verified with `expo prebuild` in a throwaway worktree (key lands in the manifest; dark style valid). Console steps: STATUS "Open — needs you" 3.
- **Metro "expo-router … router-store.js does not exist" warning**: reproduced; it is `@sentry/react-native` 8.28 requiring an expo-router internal that SDK 58 removed (try/catch → harmless). Fixed upstream in Sentry 8.34.
- **CI**: every run since 2026-11-02 failed at `npx expo install --check` because Expo shipped SDK 58 patches, which also skipped the exports and the emulator suite. `npx expo install --fix` (patch versions only) and the two drift checks now run after the functional checks (`!cancelled()`, still failing the job).
- **Web map shim**: `src/dev/fakeMaps.tsx` draws darkened OpenStreetMap tiles under a Web Mercator projection (`src/dev/webMercator.ts`, 11 tests incl. the OSM wiki tile formula). Drag to pan, wheel/± zoom around the cursor, cooperative wheel in scrolling forms, `onRegionChangeComplete`. Map taps now report the tapped coordinate (before: always the map center). `EXPO_PUBLIC_DEV_MAP_TILES=off` restores the grid.
- **Tester invites**: `src/dev/testerInvites.js` (+8 tests) builds one message per tester (install link + own Account ID/password) as a gitignored page with SMS / Email / WhatsApp / Copy buttons; default text follows this line's tester message (change password, encryption note). `docs/invites-and-distribution.md`: current state, EAS link vs Firebase App Distribution vs Play internal testing with step-by-step tries, a sketch of in-app invites, decisions.
- Docs: STATUS (Last Updated, Open items 3–4, key files), memory (Maps billing, SDK drift, Sentry warning, web shim, emulators-down 502, `CI=1` Metro stale code, Playwright host blocking), README commands, development-setup, tester-distribution.

## 2026-11-08 — Google Maps key hardening prepared (user action; Cloud unchanged)
- **Question answered**: the Android map (Maps SDK for Android via `react-native-maps`) has unlimited no-cost map loads; only other Maps Platform APIs are metered (Essentials: 10k free calls/SKU/month, the old $200 credit is gone). Native place search uses the device geocoder (`Location.geocodeAsync`), web uses Nominatim, so the app calls no metered Google API.
- **Decision**: restrict the key rather than hide it (it ships in every APK and has been in git since 2026-04-17). Budget alert $5/month (user's choice), thresholds 50/90/100%.
- **Found**: the Maps key is a separate key from the Firebase `apiKey` (restriction is safe for Firebase). Baseline probe: the key's Cloud project has **no billing linked** → nothing chargeable now, but the Maps SDK for Android needs billing, so the restrict → trim APIs → link billing → budget order matters.
- **Added**: `docs/maps-key-hardening.md` (Console + Cloud Shell gcloud steps: key → project lookup, EAS SHA-1, API + Android-app restriction, disable unused metered Maps APIs, billing link with the Spark→Blaze note, budget, verification, Play/local-build follow-ups); `src/dev/checkMapsKey.js` + `npm run check:maps-key` (one Geocoding probe, key redacted; RESTRICTED 0 / BILLING OFF 2 / UNRESTRICTED or INVALID KEY 1). All eight outcome branches exercised with a stubbed `fetch`; real run → BILLING OFF.
- **Not done (no credentials in the cloud session)**: the actual key restriction, API disabling, billing link and budget — STATUS USER ACTION 5.
- **Environment**: cloud setup script fixed again (`npm.cmd--version` typo + Windows-only `npm.cmd` → `npm`).
- Docs: STATUS (Last Updated, USER ACTION 5, Open Item 2), Phase 3 plan Step 4 line, development-setup pointer, `.context/memory.md` (new gotcha).

## 2026-11-06 — Merged main's rules hardening into fel/phase1 (not deployed)
- `main` had closed three privacy findings in `firestore.rules`; `fel/phase1` had already fixed the same holes inside its E2EE rules. Kept phase1's rules and added what only main had: `acceptsFriendRequests()` (missing profile/setting = allowed), and invitee size checks on gatherings (exactly one invite removed, at most one member added; blocks padding).
- Tests: `tests/security.rules.test.cjs` now holds phase1's encrypted-envelope cases plus main's cases (answered/misattributed/forged/reopened requests, Allow Friend Requests, members adding strangers, invitee edits, accept/decline/link chat), plus a padding case.
- Also from main: productivity `TASKS.md` + `dashboard.html`, CI and expo-devops skill doc tweaks.
- Rules are emulator-tested only. Deploy together with the next app build.

## 2026-10-31 — End-to-end encryption, backend live, audit fixes
- **E2EE** (tweetnacl, keys in SecureStore): messages, previews, group names, locations, spots, signals, gatherings. Pinned keys + key-change warning + safety code. Rules refuse plain text. Design + limits: `docs/encryption.md`.
- **Audit fixes:** DM id hijack blocked in rules; send no longer wipes typed text or locks offline; provisioning saves each password immediately; `.firebaserc` → test project; one hardcoded backend (no OTA wrong-backend risk); users/handles not listable; handles immutable; `allowFriendRequests` enforced in rules; message fields + server time enforced; older messages load on scroll; unread dot; location double-start race; sign-out no longer hangs offline; Sentry upload off for tester builds.
- **Privacy:** no background-location, camera, mic, external storage permissions; Android backup off; expired locations hidden client-side; creators delete expired gatherings.
- **Removed:** phone/OTP/profile screens, `seedDevData.ts`, `testProjection.js`, `featureFlags.ts`, geohash, `preview` EAS profile; expo-camera, expo-image-picker, expo-image, expo-task-manager, react-native-qrcode-svg, geofire-common. Chats tab reuses `useFriendLocations`.
- **Backend:** `us-felix-test-20261030`: Email/Password on, rules + indexes live, 20 accounts. Firestore database landed in `nam5` because `firebase deploy --dry-run` creates it; delete + recreate in EU blocked by permissions, left to Felix.
- **Verified:** tsc; `npm test` 33/33; `check:emulators` green; Android Metro export; browser app on emulators (two accounts: friend, DM both ways, same safety code, server holds no text; seeded map/chats/settings decode, no errors); real-backend script 20/20. **Not verified:** real phone, SecureStore on device, key-change banner UI.

## 2026-10-31 — Docs reset for Milestone 1
- New `PLAN.md`: Milestone 1 = friends install APK from link + chat. Later milestones rough on purpose.
- README now holds every command in one place. New `npm run apk` (`tester` profile).
- Slimmed STATUS, development-setup, tester-distribution, dependency-audit, FEATURES, memory, CLAUDE.md.
- Merged Felix's local work: privacy rules + tests, test project `us-felix-test-20261030`, EAS `tester` profile + project `d74d2bb5`, env-driven Firebase config, random tester passwords. Kept main's Leave Group + added friend delete to the new rules. Dropped `RECORD_AUDIO` permission (no mic use).
- Moved finished plans `docs/plans/*` → `docs/archive/plans/` (index: `docs/archive/README.md`).

## 2026-10-29 — Merged `felix/dev-setup` into main (Felix's side preferred)
- Felix (`FSopelsa`) is now the lead developer; his SDK 58 branch (forked from `7933079`) was merged over 9 unpushed main commits (Waves 1–2, EAS link, maps 1.27.2). Backup of pre-merge main: `backup/main-before-felix-merge`.
- **Felix's side kept**: Expo 58 / RN 0.88 / React 19.3 / TS 6 dependency set + lockfile, Maps 1.29.11 via the SDK matrix (1.27.2 pin + `expo.install.exclude` dropped), `.npmrc` legacy-peer-deps removed, `mapProjection.ts` extraction with verify scripts executing compiled production code, `react-native-maps` config plugin (replaces `android.config.googleMaps`), camera/splash plugins, `cli.appVersionSource: local`, dev-profile emulator env.
- **Main's work ported onto it**: Wave 2 fresh/stale projection moved into `projectMapEntities(friendLocations, now = Date.now())` (Felix's tests unchanged and passing); `presence.ts` switched to relative imports so the checks build can compile it; verify harness timestamps gained `toMillis()` so the stale scenario exercises the real `isLocationFresh`; `extra.eas.projectId`, preview/production profiles + update channels, mic-off flags on expo-camera/expo-image-picker; main-only packages re-added via `expo install` at SDK 58 versions (Sentry 7 → 8, expo-updates, expo-task-manager, expo-application, async-storage); `freshen` script.
- **Regression found in browser test + fixed**: expo-router 58 turns `href: null` into `hidden: true`, making the Settings tab unreachable (gear + `/settings` bounced to Chats). `app/(tabs)/_layout.tsx` now hides it via `tabBarButton: () => null` + `display: 'none'`.
- **Verified after merge** (emulators on Temurin 21.0.12.1): tsc clean; `npm test` 17/17; `npm run verify` green (projection + stale-bob, group pins A1–B5, 21 rules checks); `verify:sdk` PASS; `test:rules` 2 pass + 3 known privacy TODOs; web + Android Metro exports. Live browser as dev-user: map cluster + named-group card, live stale flip (bob dimmed to 0.45, cluster dissolved, fixed group pin appeared, reformed on restore), chats list presence pills, DM send (persisted), Settings + version footer, Privacy Notice, ⚡ signal setter (☕ Fika saved, Keep-current expiry honored). Not covered: native device rendering on SDK 58.

## 2026-10-24 — SDK 58, dependency assessment and development checks

- Upgraded incrementally through SDKs 55–58; final Expo 58.0.19, RN 0.88.0, React
  19.3.0 and Maps 1.29.11. Preserved NativeWind 4/Tailwind 3 and browser emulator proxy/map shim.
- Added development client/system UI/splash support and current Maps/splash plugins. Removed
  retired app-config fields, migrated TextInput refs to instance types, declared CSS imports,
  and let Expo configure Worklets automatically. Removed the upstream-fixed Metro patch and patch-package.
- Fixed a reproduced Metro emulator-proxy shutdown crash (headers written twice after a
  partial response). Added three regression cases for upstream/client disconnects.
- Added an internal Android development APK profile and build/start scripts. EAS login was
  absent; the user chose to defer login/cloud compilation. Native source generation passed;
  no APK or physical-phone Maps/location result is claimed.
- Scoped selector-parser and UUID security updates were checked with byte-identical project
  CSS and a real local gaxios multipart request. Fresh normal npm ci and npm ls passed.
  Audit reduced 19 → 8 affected entries (5 high, 3 moderate); three upstream advisories remain.
  See docs/dependency-audit.md for paths, reachability limits and override rationale.
- Extracted the existing projection unchanged into mapProjection.ts. Added 14 Node tests;
  emulator diagnostics now import production functions instead of copied implementations.
  Added reproducible Firebase SDK and negative authorization checks and a checks-only CI workflow.
- Existing 17 rules checks and map integration checks pass. Two new denial tests pass; three
  new negative tests reproduce the privacy defects as explicit TODO failures. Rules and
  location-sharing behavior remain outside this maintenance scope.
- Verified 20/20 Expo Doctor checks, TypeScript, Android Hermes and web exports,
  Android prebuild, the real Firebase SDK and seeded browser map/chat navigation
  (no captured browser errors or warnings). Hosted Actions/native APK/device checks remain pending.
- Updated development setup and project agent guidance. Codex project membership now points
  at US-socmed/us-mobile after the user moved this chat; the active session still reports
  the old cwd, so commands used the new absolute path explicitly.

## 2026-10-24 — Compatible dependency follow-up

- Kept the existing `felix/dev-setup` branch and the IDE setup changes. Updated
  Firebase 12.9.0 → 12.19.0, NativeWind 4.2.1 → 4.2.7, QR code SVG 6.3.21 →
  6.3.27, Reanimated 4.1.6 → 4.1.7, and React Native Web 0.21.0 → 0.21.4.
- Added a Firestore-scoped gRPC 1.14.6 override and a PostCSS 8.5.31 override.
  Both retain the existing dependency API majors. Firebase's latest major still
  pins the affected gRPC branch and also raises its Node requirement; a Firebase
  major swap would not itself fix this path. Override rationale and advisory
  links are in `docs/development-setup.md`.
- Removed the now-unnecessary `.npmrc` peer dependency bypass. Kept the supported
  Expo TypeScript defaults and project-relative `paths` aliases; removed the
  obsolete `baseUrl` and invalid TypeScript 6 deprecation suppression from the
  TypeScript 5.9 project. Preserved the explicit JSX/module settings added by
  the IDE during this work.
- npm audit now reports 19 affected package entries: 5 high, 14 moderate, 0
  critical (previously 23: 10 high, 13 moderate). Counts include parent packages
  affected by the same underlying advisory. Remaining high paths are Expo's
  node-forge signing dependencies and Metro's image-size parser. Moderate paths
  include Router URL decoding, NativeWind/Tailwind selector parsing, and Firebase
  CLI/tunnel dependencies. The Expo SDK and Maps migration remains the native
  development-build milestone; the audit is not clear.
- Verified a fresh `npm ci` with normal peer validation, a clean `npm ls --all`,
  TypeScript, Expo dependency alignment, all 18 Expo Doctor checks, Android
  Hermes export, and web export. Firebase SDK sign-in, document reads and a
  server-backed live listener passed against the existing emulators with the
  patched gRPC transport. The read-only projection and group-pin checks passed.
- Browser startup rendered the seeded map and chat list with no captured
  errors. Switching tabs emits one upstream React Navigation deprecation:
  `BottomTabBar` calls `CommonActions.navigate(route)` with an object. Kept the
  working framework integration; revisit during the coordinated SDK migration.
  The temporary Metro server used for this smoke test was stopped afterwards.
  Native APK builds, physical-phone rendering and production deployment were
  not verified in this follow-up.

## 2026-10-24 — Windows development setup

- Created `felix/dev-setup`; changes remain uncommitted for review. Replaced the
  direct-to-main automatic-commit guidance with the requested `felix/` workflow.
- Installed side-by-side Node 22.23.4 / npm 10.9.9 and Temurin JDK 21.0.12.1;
  left system defaults unchanged. Added `Dev-Terminal.cmd`, process-local
  toolchain activation, `.nvmrc`, `.java-version`, and `.npmrc`.
- Repaired the mixed framework versions and updated within SDK 54. Installed
  Expo 54.0.38 / Router 6.0.24, retained React Native 0.81.5 / React 19.1,
  Firebase 12.9 / NativeWind 4 / Tailwind 3, and aligned SVG with Expo's version.
  Firebase CLI 15.34.1 is a project dev dependency. Android adb 37.0.1 is
  installed for physical-device debugging; no full Android SDK or AVD was added.
- Applied compatible npm audit fixes: 36 advisories (2 critical) became 23
  (10 high, 13 moderate, 0 critical). Remaining paths include Expo's node-forge
  and PostCSS, Firestore's gRPC, Router's decode-uri-component, Tailwind's
  selector parser, image-size, OpenTelemetry, and uuid. Forced framework major
  swaps/downgrades were not applied. This does not resolve the separate
  application/security-rule defects in the workspace README.
- Fixed NativeWind's browser color-scheme startup error with Tailwind
  `darkMode: 'class'`; a fresh browser startup rendered the seeded map with no
  captured console errors. Updated setup documentation, STATUS, and project gotchas.
- Verified TypeScript, Expo's dependency check, all 18 Expo Doctor checks,
  existing projection/group-pin/rules scripts, browser map rendering with
  seeded fixtures, and Android JavaScript/Hermes export. An isolated Auth +
  Firestore smoke test passed under Node 22 / Java 21 on alternate local ports.
  A clean `npm ci` also passed with the Metro patch applied. Metro was left
  running on port 8081 in watch mode with two workers. Native APK builds,
  physical-phone behavior, and production deployment were
  not verified.
- Exported existing emulator state to
  `.expo/emulator-backups/20261024-151953` before seeding; reseeded after the
  verification suite. Existing main emulator processes were left running.
  Dependency-file snapshots are under
  `%LOCALAPPDATA%\us-mobile-toolchain\backups`.
## 2026-07-04 (Wave 1 — tester-readiness pass: auth persistence, chat info sheet, honesty fixes, Sentry, branding, GDPR)
**Every pre-device-testing blocker from the 2026-07-03 MVP review, implemented, adversarially reviewed (3-lens workflow, all confirmed findings fixed), and browser-verified end-to-end. One new USER ACTION gate: `firebase deploy --only firestore:rules` (leave-group needs the new rule in prod).**
- **Auth persistence (the blocker)**: `src/config/firebase.ts` now uses `initializeAuth` + `getReactNativePersistence(AsyncStorage)` on native — plain `getAuth()` is memory-only on RN and signed testers out on every app kill. Web keeps `getAuth`. Loud `console.warn` on fallback. `@react-native-async-storage/async-storage` installed. Must be device-confirmed on the EAS build.
- **Chat info sheet** (`src/features/chat/ChatInfoSheet.tsx`, wired in `app/chat/[chatId].tsx` via tappable header): GROUP → member list (presence dots, @handles) → tap for member profile (avatar/bio/presence, **Message**, **Remove Friend**) + **Leave Group**; DM → peer profile + Remove Friend. New lib fns `removeFriend` (batch deletes BOTH edges — location visibility auto-revokes) and `leaveGroupChat` (arrayRemove self).
- **firestore.rules — strict self-leave branch**: chat update now also allows a write whose ONLY change is memberIds losing exactly the caller (diff affectedKeys + size-1 + set-difference guards — no rename-on-exit, no kicking, no reorder/duplicate-padding). **4 new verifyRules checks (21 total, all green).** ⚠️ NOT YET DEPLOYED TO PROD.
- **Message timestamps + day separators** in the chat (HH:mm in-bubble; Today/Yesterday/date pills; inverted-list-aware; pending serverTimestamps guarded).
- **Placebo toggles fixed**: `allowFriendRequests` now enforced client-side in the add-friend flow (checked after the pending-request checks so actionable messages win; rules `get()` remains on the pre-public ledger); dead "Show Online Status" row removed from Privacy.
- **Presence honesty (review finding)**: new `isLocationFresh` (5-min cutoff vs the 60s republish tick) filters ALL chat presence surfaces — a frozen doc from a killed app no longer reads as "At Home"/online in rows, headers, or the info sheet. `FriendCard` shows **LIVE NOW / LAST SEEN Xm AGO** from `updatedAt` (plumbed through the projection). Map markers stay stale-blind until wave 2.
- **Settings**: Help group — **Report a Bug** (mailto `SUPPORT_EMAIL` with version+platform prefilled) + **Privacy Notice** (new in-app screen); version footer (expo-application). ⚠️ SUPPORT_EMAIL is set to pal.schakonat@gmail.com — change in `src/config/constants.ts` if wrong.
- **Sentry scaffolding**: `@sentry/react-native` + expo plugin; init gated on `EXPO_PUBLIC_SENTRY_DSN` (enabled only outside `__DEV__`, `sendDefaultPii:false`); root `ErrorBoundary` (dark recoverable crash screen, always console.errors, captures when a client exists). USER ACTIONS: create the Sentry project, set the DSN (+ `SENTRY_ORG/PROJECT/AUTH_TOKEN` for sourcemaps) as EAS env vars.
- **GDPR minimum**: in-app Privacy Notice screen + hostable `docs/privacy-notice.md` (controller, data, location semantics, Firebase+Sentry as processors, rights, IMY) — DRAFT for human review. `updateLocation` now writes `expireAt` (+24h; seeds mirror it). USER ACTION: enable the Firestore TTL policy on `locations.expireAt` before distributing builds.
- **Permissions/branding hygiene**: expo-camera + expo-image-picker + react-native-qrcode-svg REMOVED (no implementing feature; CAMERA permission + iOS camera string dropped from app.json; QR flag flipped false; introspect-verified: FINE/COARSE/BACKGROUND location only). ACCESS_BACKGROUND_LOCATION deliberately kept (Step 5 is the product). **Real app icon/splash/favicon/adaptive-icon** (generated "us." wordmark in brand colors) replace the stock Expo placeholders.
- **New gotchas recorded in `.context/memory.md`**: emulator rules hot-reload silently serves the STALE compile on Windows (restart after editing rules — cost a debugging detour: phantom `evaluation error at L##` with old line numbers); RNW Modal slide-close never completes on web (`animationType` platform-gated); RNW `Alert.alert` is a no-op (destructive confirms need `window.confirm` fallback); firebase v12 RN persistence import quirk.
- **Verified**: tsc clean ×5 checkpoints; `npm run verify` green (21 rules checks); live browser: sheet flows (member list → profile → Message nav; leave group removed the row from the list; remove friend 404'd both edges), request-privacy error, timestamps + YESTERDAY separator (proved across a real midnight), settings/notice screens, version footer, LIVE NOW card, DM-sheet first-paint fix. Auth persistence + Sentry + icons need the device build to fully confirm.

## 2026-07-03 (Spot-aware presence in chat surfaces — prototype parity)
**Chat list rows and chat headers now show WHERE people are ("🛹 At Hangout", "With Bob", "2 together"), with the View-Map pill aiming at the live cluster. Prototype presence-hierarchy parity (cluster > spot), adversarially reviewed and browser-verified.**
- **NEW `src/features/presence/presence.ts`**: `computeClusterPeers` (anchor-based proximity clustering, same 100m threshold + sorted-id anchor order as the map), `largestMemberKnot`, and `deriveGroupPresence` (cluster > same-place spot > visible hierarchy; both group tiers need 2+ members).
- **Chats tab rows** (`app/(tabs)/chats.tsx`): presence pills between badge and preview — DM rows get "With {firstName} (+N)" (cluster tier, signal blue) or "{emoji} At {spot}" (spot tier, neutral); GROUP rows get "{k} together" / "{emoji} {k} at {spot}". `visibleIds` Set state replaced by a full `presenceMap` (same listeners, payload kept); rows re-render only on real presence changes (metadata-tick dedup) and stale ids are pruned on resubscribe.
- **Chat headers** (`app/chat/[chatId].tsx`): DM subtitle hierarchy "With {name}" > "{emoji} At {spot}" > Online/Offline; GROUP subtitle "N members · k together now / k at {spot} / k on the map". DM View-Map pill now aims at the peer's cluster centroid when they're with friends. The member-only location fan-out was REMOVED — the header reuses `useFriendLocations` (one universe for map, list, and header).
- **`ClusterCard`**: implements the stubbed title intent — all members at same-named spots → "🏠 At Home" instead of "2 Friends Nearby".
- **Review findings fixed (3-lens adversarial workflow)**: (1) group header clustered over members-only while list/map clustered over all friends — same group could show "2 together" in one place and "2 on the map" in the other; all surfaces now share the friend-wide universe with sorted anchors (incl. `useMapProjection`). (2) Group spot tier matched by name+emoji alone — two members each at their own "🏠 Home" across town read as together; now also requires overlapping spot zones (centers within the larger radius). (3) Presence pill had no width clamp and could crush the last-message preview (`flexShrink:1`, `maxWidth:'55%'`). Plus: empty-displayName "With " fallback, presence-map hygiene.
- **Verified**: `tsc` clean; `npm run verify` green (projection, group pins, 17 rules checks); live browser pass against the seeded emulator — all pill states, both header tiers, and the VIEW MAP jump confirmed; zero console errors. **No rules or data-model changes** — the denormalized `location.spot` snapshot already carried everything.
- **Privacy note (product decision pending)**: spot names in list rows are far more prominent than the map-tap-only FriendCard pill. If that's too loud, the cheap control is a per-spot "share name" boolean falling back to a generic "At a spot".

## 2026-06-14 (Steps 2 & 3 SHIPPED to production — backend live + 20 testers)
**Production backend is live and 20 tester accounts exist. Steps 2 & 3 complete.**
- **Step 2 done — Firestore deployed to prod**: user ran `firebase login` (as pal.schakonat@gmail.com) + `firebase deploy --only firestore` against `us-v1-ff6b3` — rules compiled + released, indexes deployed. (CLI work was split: user does the interactive `login`; the agent runs/guides the rest. The prod deploy + the provisioning run were each gated by the harness safety classifier and required explicit user authorization.)
- **Step 3 done — Email/Password + 20 testers**: Email/Password provider enabled in the Firebase console (Phone was already on — harmless). `node src/dev/provisionTesters.js --count 20` created `tester01`…`tester20` in prod (profiles + `handles/testerNN`; creds → gitignored `testers-credentials.csv`).
- **Fixed `provisionTesters.js` — prod returns `INVALID_LOGIN_CREDENTIALS`**: the first prod run stranded tester01–03 (`❌ sign-in failed`). Root cause: the script's stale-CSV recreate path only matched the emulator's `USER_NOT_FOUND`/`EMAIL_NOT_FOUND`, but production Firebase returns the generic anti-enumeration error `INVALID_LOGIN_CREDENTIALS` for both missing-account and wrong-password. The recreate branch now matches all three; re-run created tester01–03 fresh and confirmed tester04–20 as existing (idempotent).
- **Tester-namespace debug-isolation audit (user request, 5-agent workflow + adversarial verify)**: confirmed `tester01–03` (and the whole `testerNN` namespace) are **not entangled with any debug/dev setup**. Two disjoint systems — dev personas (`dev-user`/`alice`/`bob`/`charlie`/`dana`/`eve` at `@test.dev`, all `__DEV__`-gated + emulator-only) vs. prod testers (`testerNN` at `@us.test`, sole writer = the manual `provisionTesters.js`, create-on-404). The "Switch Account" tool is a closed hardcoded list (no free-text), the seed writes only fixture personas to the emulator, and auto-sign-in is hardcoded to `dev-user` and early-returns on a restored session — so no debug routine can clobber or sign in as a tester. Invariant recorded in `.context/memory.md`: never add a tester to `fixtures.json`/`DEV_ACCOUNTS`, keep dev tooling `__DEV__`+emulator-gated.
- **Remaining gate**: only the EAS dev build (Step 4, account-gated) is left before on-device validation of the 1.27.2 marker fix.

## 2026-06-14 (Phase 3 Step 4 started — maps upgrade + EAS scaffolding)
**react-native-maps 1.20.1 → 1.27.2 and the EAS pipeline scaffolding landed code-side; tsc clean, expo-doctor green (modulo pre-existing patch drift). Native validation + the build itself are EAS-account-gated (user actions).**
- **Research method**: a background workflow (5 web-sourced agents + an adversarial version-verify pass) chose the version and config against current Expo SDK 54 docs and the react-native-maps changelog/issues, then mapped every rnm call site in the repo.
- **Task A — react-native-maps → 1.27.2 (pinned)**: bumped from 1.20.1 to **exactly 1.27.2** (latest stable, 2026-03-11; Fabric/New-Architecture-FIRST since 1.21.0; peer deps `react >=18.3.1` / `react-native >=0.76.0` satisfied by RN 0.81.5 + React 19.1.0). Added **`expo.install.exclude: ["react-native-maps"]`** to package.json so `expo-doctor` / `expo install --fix` / CI can't silently downgrade it back to the SDK-54-bundled 1.20.1 (verified: doctor no longer flags rnm). **CRITICAL — this is NOT a confirmed fix**: the exact custom-View-marker clipping bug ([#5877](https://github.com/react-native-maps/react-native-maps/issues/5877)) is still OPEN with no merged marker fix; 1.27.2 is the best-supported, most-likely candidate but **must be validated against the real marker screens on the EAS dev build** before trusting it. Fallbacks if it still clips: `tracksViewChanges` true→false-after-delay, pre-rasterized image markers instead of live RN Views, or the `@rootxdwt/react-native-maps-fix` fork. Correction to the Step 0 plan: the feared "regenerate the rnm patch-package patch" does NOT apply — `patches/` holds only the metro-config patch, no rnm patch.
- **Task B — EAS pipeline scaffolding**: NEW `eas.json` (development = dev-client + internal dist + APK; preview = internal dist APK; production = AAB + `autoIncrement`; `cli.appVersionSource: remote`; channels per profile). Installed **expo-dev-client ~6.0.21, expo-updates ~29.0.18, expo-task-manager ~14.0.9** (SDK-54 versions via `expo install`). app.json gained **`runtimeVersion: { policy: "fingerprint" }`** (auto-bumps the OTA runtime on any native change — correct for build #1's native churn) + `updates: { fallbackToCacheTimeout: 0 }` (the `url` is filled by `eas update:configure` after `eas init`). NEW `.npmrc` with `legacy-peer-deps=true` — encodes the long-standing manual install rule so EAS Build + CI install cleanly. expo-task-manager needs no plugin entry; ACCESS_BACKGROUND_LOCATION was already declared (Step 5 will add the actual background task).
- **Verification**: `tsc --noEmit` clean; `react-native-maps@1.27.2` confirmed installed; `patch-package` postinstall still applies (metro-config patch ✔); `expo-doctor` 17/18 — the only failure is **pre-existing** patch/minor drift in packages I never touched (expo 54.0.33, expo-font, expo-router, expo-image-picker, expo-linking, react-native-svg), not caused by this work and deliberately left alone before a release.
- **REMAINING for Step 4 (all require the USER's Expo/EAS account — cannot be scripted)**: `eas login` → `eas init` (creates the project, writes `extra.eas.projectId`) → `eas update:configure` (writes `updates.url`) → `eas build --platform android --profile development` (the dev-client APK that finally lets markers be validated off Expo Go) → device-validate the marker rendering. Build-time prerequisites: `google-services.json` is gitignored, so EAS Build needs it as an EAS file secret; and the Maps API key restriction (Open Item #2) needs the EAS keystore SHA-1, available via `eas credentials` after the first build.

## 2026-06-12 (Phase 3 readiness review + fixes)
**Full code + UX review for external testers — verdict: cleared for trusted testers pending the known console actions; 5 review fixes landed (commit af15645).**
- **Review scope**: security rules, auth/onboarding flow, provisioning, all tester-facing screens, data layer, app config. Verification: `tsc` clean, verify suite green (projection PASS, group pins 8/8, rules 17/17), and the complete tester journey driven live in the browser as a provisioned account (onboarding carousel → sign-in incl. caps/whitespace normalization + wrong-password error → permissions → spots → map → add friend → accept as dev-user → DM both directions → display-name change persisted → ghost mode toggle). Zero console errors.
- **Fixes landed (all browser re-verified)**: (1) permissions screen's false "YOUR DATA STAYS ON YOUR DEVICE" pill → "ONLY YOUR FRIENDS · ONLY AT SPOTS YOU CHOOSE"; (2) returning sign-ins skip the first-run permissions→spots flow via a `limit(1)` spots probe — kills the phantom "0/3 spots" re-onboarding; (3) onboarding spot saves surface failures (Alert with Try Again / Skip anyway) instead of silently continuing, with saved spots dropping out of local state so retries can't duplicate; (4) duplicate friend-request guards (already-friends / outgoing-pending / incoming-pending, first two from existing subscriptions at zero read cost; outgoing check is a rules-compatible sender-filtered query of the recipient's inbox) + Accept/Ignore now alert on failure; (5) onboarding spots map auto-centers on the tester (quiet GPS fix) + find-me button, mirroring the My Spots editor pattern.
- **Deferred by user decision**: onboarding slides 2–3 oversell Cultures/Events vs. the "Coming soon" Communities tab — kept as STATUS open item #9 (mitigate via runbook copy).
- **Known-and-accepted for the cohort** (re-confirmed, already tracked): unrestricted Maps key (Step 4), `allowFriendRequests` client-side only, no location TTL, member-writable broadcast/chat fields, no unfriend UI, Sentry at Step 6. New note: generated tester passwords are ~58k combinations — fine behind Firebase throttling for 20 known testers, regenerate stronger beyond that.

## 2026-06-11 (Phase 3 start — round-5 verdict + Step 1 cleanup)
- **Round 5 device result: markers STILL clipped** after attempt #3 (`collapsable={false}` + fixed size + transparent margin). Screenshot evidence: markers reduced to tiny slivers (worse-looking than round-4's quarter-circles — the now-mostly-transparent roots mean a small bitmap crop shows mostly empty margin) and the FriendMarker invisible entirely; all four entities sat at CORRECT coordinates, so data → projection → marker pipeline is confirmed on device — purely a rendering-layer failure. Map style/HUDs/tab bar all correct on device. Escalation research closed the case: it's a **library-level bug** — react-native-maps 1.20.1 + Android New Architecture breaks custom View markers (rnm [#5877](https://github.com/react-native-maps/react-native-maps/issues/5877), [#5655](https://github.com/react-native-maps/react-native-maps/issues/5655); our exact symptoms, incl. quarter circles). Every workaround in those threads was already tried and disproved in rounds 1–4. No JS-side fix exists. The fix (1.27.x, Fabric-native) **crashes Expo Go** (`RNMapsAirModule` not in the Go binary) and `newArchEnabled:false` is untestable in Expo Go (new-arch-only since SDK 53) — so the **marker fix is the first item of Step 4** (EAS dev build), per user decision. Step 0 verdict otherwise stands: all flows functionally confirmed on device.
- **Step 1 cleanup pass executed**: Antigravity removed (junction unlinked safely, `.antigravity/` + `.agents/` deleted, ready-to-test workflow folded into the expo-devops skill), memory mirror collapsed (`.context/memory.md` = single committed gotchas file; stale browser-testing entry rewritten; marker gotcha added), STATUS.md dieted with history moved here, skill fixes (emulator port 8088 in expo-devops + firebase skills, git-workflow rewritten to the real direct-to-main flow, local skill-creator deleted — plugin supersedes), npm scripts added (`typecheck`/`seed`/`verify`/`emulators`).
- **Step 3 started — RE-SCOPED to fixed tester accounts (user decision: no self-registration)**: 20 pre-provisioned email/password accounts replace the planned registration screens. NEW `src/dev/provisionTesters.js` — REST-only (no admin SDK/service account): public `signUp` creates testerNN auth users, then each account writes ITS OWN `users/{uid}` profile + `handles/testerNN` doc, so a successful run against the ENFORCED emulator rules doubles as proof the production rules permit the flow. Idempotent: `testers-credentials.csv` (gitignored) is output AND state; existing profiles never overwritten. NEW `app/(auth)/signin.tsx` (Account ID + password; bare IDs → `@us.test` via `TESTER_EMAIL_DOMAIN`; first-login routes by location-permission check → permissions → spots → map); onboarding CTA retargeted phone → signin; phone/OTP demoted to a `__DEV__`-only secondary link. **Fixed a real dev bug en route**: `ensureDevUser` checked `auth.currentUser` synchronously at boot, but auth persistence restores ASYNC — every dev reload stomped the persisted tester/persona session back to dev-user; it now waits for the first `onAuthStateChanged` emission. Browser-verified end-to-end: provision 3 → sign in as tester01 → permissions → spots → map → full reload keeps the session ("Tester 01 @tester01" in Settings) → display-name edit persisted to Firestore → reset. Zero console errors; tsc clean. Remaining: prod provisioning (needs the deploy + Email/Password provider enabled) + empty-state audit.
- **My Spots editor: find-yourself + place search (user request)**: the editor camera was a controlled `region` pinned to the pin — every keystroke snapped the map back, and with `showsMyLocationButton={false}` there was no way to find yourself. Now: `initialRegion` (free camera), a **my-location button** (centers on GPS, never moves the pin; native keeps the built-in blue-dot layer — a custom marker would hit the Fabric clipping bug; the web shim draws its own dot), **new-spot pin defaults to your GPS position** (quiet fix, only if permission already granted; a faster map-tap wins the race), and an **address/place search bar** (NEW `src/features/spots/searchPlace.ts` — native: expo-location `geocodeAsync`, web: OSM Nominatim; search moves pin + camera; no-match/failure states). The editor's stale web fallback was deleted — it predated the fakeMaps shim, so the REAL editor now runs in the browser. Verified end-to-end in the browser: searched "Möllevångstorget Malmö" → created the spot → doc landed at 55.5916612,13.0081207 (Nominatim's exact hit, not the Malmö default) → cleaned up. Native geocode + GPS paths ride the next device round.
- **Step 3 empty-state audit (as fresh tester01, zero friends)**: spots empty state good; map renders fine empty (friend-nudge noted as optional polish); **chats friendless state FIXED** — was "Start a conversation with a friend" with no action; now "Add your first friend by their @handle — ask them for it." + an **Add Friend** CTA opening the by-handle modal (verified: modal opens with handle field).
- **Tester distribution runbook written**: `docs/tester-distribution.md` — EAS internal-distribution APK link flow, prerequisites checklist (deploy, Email/Password provider, prod provisioning, Step 4 EAS setup), copy-paste tester instructions, account/password management, known limitations. Also exercised the provisioning script's stale-CSV recovery path (emulator restart wiped auth → script detected USER_NOT_FOUND, recreated accounts, updated CSV).
- **Step 2 backend wiring executed (deploy pending)**: `.firebaserc` → `us-v1-ff6b3`; friendRequests index fixed to `(status ASC, createdAt DESC)`; NEW chats composite `(type ASC, memberIds CONTAINS)` added — `getOrCreateGroupChat` combines `==` + `array-contains`, which needs a composite in production and the emulator never enforces indexes; `EXPO_PUBLIC_USE_EMULATORS=false` override in `src/config/firebase.ts` (verified default-on in browser: emulators connect, map renders all seeded entities, zero errors). Verify suite green: projection PASS, group pins 8/8, rules 17/17. `firebase deploy --only firestore` blocked on a one-time interactive `firebase login` (CLI refuses non-interactive) — the only open Step 2 item. **Billing decided: Spark for Phase 3** (email/password free, deploys free, free Firestore quota covers the cohort; Blaze only for phone-auth SMS at public release).

## 2026-06-11 (Step 0 device pass — round 4, session wrap)
**Broadcast naming + menu-first placement per user spec; marker fix attempt #3 (`collapsable={false}`).**
- **Renames (user spec)**: composer = **"Broadcast a spot"**, toggle = **"Group Spot"**, card badges BROADCAST / GROUP SPOT / INVITE, marker pill BROADCAST, "End Broadcast".
- **Menu-first placement (user spec)**: rose button opens the composer FIRST; its CTA without a location is **"📍 Place on map"** → hands the finished `BroadcastDraft` to the map screen, banner "Tap the map to place your broadcast" (✕ cancels), next map tap CREATES the broadcast there (`handlePlaceDraft`). Long-press remains the location-first shortcut (menu opens with coordinate pre-set; CTA "📡 Broadcast" creates directly). Browser-verified end-to-end: button → menu → Place on map → banner → tap → doc `visibility:FRIENDS` at tapped coord → pin renders, banner clears.
- **Marker visuals, attempt #3**: round 4 showed even content-sized flexbox roots clip (incl. FriendMarker, which had survived rounds 1–3 — so round-3's structural theory was incomplete). New defense on ALL three markers: root child `collapsable={false}` + FIXED size + ~25–30% transparent margin (defeats Fabric view-flattening; margin absorbs edge-clipping). *(Round 5 disproved this too — see top entry.)*
- `tsc` clean; 17/17 rules checks; emulator state canonical (re-seeded; test docs removed). Stale `placingGathering` console errors during the pass were mid-edit HMR artifacts — final bundle renders clean.
- **Step 0 verdict after 4 rounds**: every flow is functionally CONFIRMED on device (map data, chats, composer, friend accept, broadcast create) — the ONLY open device issue is marker bitmap rendering.

## 2026-06-11 (Step 0 device pass — round 3)
**Marker clipping attacked structurally + broadcast redesigned into the place-on-map "Gathering" flow per user spec.**
- **Marker rendering rules — three rounds of device evidence**: round 3 showed quarter-circle clipping PERSISTS with default tracking → remaining theory: fixed-size marker roots + absolutely-positioned children clip in the Fabric marker bitmap. ClusterMarker & BroadcastMarker rebuilt as content-sized flex columns (the FriendMarker structure): cluster = disc with UsersIcon + count inline (halo + corner badge gone); gathering = emoji disc + status pill BELOW ("INVITE" / "N IN" / "GATHERING"). Rule set (never tracksViewChanges / no fixed root / no absolute children / no looping Animated) recorded as NOTE comments in the marker files + memory.
- **Gathering redesign (FEATURES.md #1 v1.2, user spec)**: rose button ARMS tap-to-place mode (rose banner "Tap the map to place a gathering" + ✕ cancel) — the pin goes where you TAP, never implicitly at GPS; long-press still shortcuts. Composer renamed **"Gathering"** with a **"Group Gathering" toggle** (off by default): solo places a `visibility:'FRIENDS'` pin all friends can see, incl. whether you're physically there (replaces the v1.1 currentSignal write); toggled on reveals a **searchable** invite picker (chat-composer pattern) → `visibility:'MEMBERS'` invite-only gathering. Friends' solo pins: per-friend `createdBy+visibility` query fan-out (`onFriendSoloBroadcasts` — query shape must stay narrow or rules deny it). BroadcastCard gained **PEEK mode** (read-only: "Charlie is/isn't here right now" + countdown, no CTAs); MEMBER card hides the chat CTA for solo. Rules: FRIENDS-visibility read clause; **verifyRules now 17 checks, all PASS** (emulators restarted for the rules change). New fixture `gathering_solo_charlie` (🎮, FRIENDS).
- **Known gap (intentional)**: `currentSignal` has no setter UI anymore — marker badges/HUD/seeded signals still display. Fold the status-signal concept into gatherings (or re-add a setter) in a later pass.
- Browser-verified end-to-end: all 5 pin types render; PEEK card on charlie's solo; arm → tap → composer; toggle reveals search ("dan" filters to Dana); group placement → doc `MEMBERS` + dana invited; solo placement → doc `FRIENDS`, no invitees. Zero console errors; `tsc` clean; projection + group pins PASS.

## 2026-06-11 (Step 0 device pass — round 2)
**Markers CONFIRMED rendering on device (round-1 fix worked) but clipped; Broadcast button unified with Group Broadcast.**
- **Marker clipping — the word on `tracksViewChanges`**: round 2 showed markers rendering but clipped to quarter-circles. The round-1 "track ~1.2s then flip off" hook fixed invisibility, but the bitmap capture AT THE FLIP grabs a mis-scaled frame on the new architecture (SDK 54 / Fabric). **Never set `tracksViewChanges` on this stack** — hook deleted, all three markers use Android's default. NOTE comments in all marker files; memory updated.
- **Broadcast button → unified composer (FEATURES.md #1 v1.1)**: rose button now opens `BroadcastComposerModal` (at GPS position, else map-center via `regionRef`/`onRegionChangeComplete`); **SignalModal deleted**. One mental model: **0 invitees → writes `currentSignal`** (personal signal, old behavior exactly); **1+ invitees → pinned group broadcast**. Long-press placement unchanged. Browser-verified: solo broadcast wrote `currentSignal` (REST-confirmed, NO broadcast doc) → ActiveSignalHUD "🍺 Beer · 59m left".
- `tsc` clean; markers + broadcast pins render in the browser shim.

## 2026-06-11 (feature batch after Step 0 round 1)
**All 3 requested features BUILT & browser-verified: View-Map chat pill, onboarding spots = My Spots parity, Group Broadcast v1 (FEATURES.md #1 → SHIPPED).**
- **View Map pill in chat headers** (`app/chat/[chatId].tsx`): GROUP → members' locations fan-out (stable string key) resolves a live proximity cluster (centroid, proximity wins) else a named ALWAYS group's `fixedLocation`; DM → peer's live position (presence dot now derives from the same doc). Tap → map tab `focusLat/focusLng/focusTs` params → `animateToRegion` (retry covers lazy tab mount). Verified: crew chat pill jumps to the alice+bob cluster centroid.
- **Onboarding spots step = My Spots parity**: headline "MY SPOTS.", intro explains visibility + "switch off / schedule / ghost anytime" (user feedback); add-spot modal gained radius + weekly-hours via NEW shared `src/features/spots/{RadiusChips,ScheduleFields}.tsx` (extracted from MySpotsModal; `normalizeTime` moved into `spotSchedule.ts`). Verified end-to-end: scheduled spot created in onboarding persists with `days/start/end`.
- **Group Broadcast v1 SHIPPED** (FEATURES.md #1): top-level `broadcasts/{id}` (creator/emoji/text/GeoPoint/radius/expiresAt/memberIds/invitedIds/chatId). Rules: members+invitees-only read, creator-create, member/invitee update, creator delete — **verifyRules 15 checks, all PASS** after emulator restart (rules don't hot-reload). Map: long-press anywhere → composer (signal presets/TTL, invite picker, solo allowed) → rose pin (solid member / dashed INVITE w/ badge); card shows roster facepile + "here now" (Haversine within radius) + countdown + Join/Decline or Open Group Chat (deterministic `getOrCreateGroupChat`, `chatId` stored on the broadcast) + creator End. New `src/features/broadcasts/{useBroadcasts,BroadcastMarker,BroadcastCard,BroadcastComposerModal}` + fixtures `broadcast_tonight`/`broadcast_invite` in both seeds. `fakeMaps` shim gained `onLongPress`. **Full loop verified live in browser.** Zero console errors; `tsc` clean.

## 2026-06-11 (Step 0 device pass — round 1)
**User ran the Pixel 7 pass: 5 device bugs reported, all root-caused & FIXED (browser-verified); 3 feature requests queued.**
- **Empty map ROOT-CAUSED (and old Bug #3 re-explained)**: both markers shipped `tracksViewChanges={false}` from mount — Android snapshots Marker children to a bitmap, so async-drawn content (SVG icons, custom-font text, avatars) was captured blank → invisible markers. The prop hit ClusterMarker on 2026-04-18 (`05f3640`) — the SAME evening the device showed "only Charlie, no cluster" (Bug #3, then misattributed to stale data) — and FriendMarker on 2026-04-23 (`1b85734`); no device test ever ran after that, and the browser shim renders DOM so June verifications couldn't catch it. Fix: `useMarkerTracksViewChanges` hook (track ~1.2s after mount/content change, then off); ClusterMarker's Animated pulse → static halo. **Lesson: browser-shim verification covers data/logic, NOT react-native-maps rendering behavior.**
- **Snapshot-listener red box (rules L41) FIXED**: every `onSnapshot` in `src/lib/firestore.ts` now has an error callback (`onSnapshotError(label)`). The device error was a teardown race — REST data shows the user's alice→charlie accept SUCCEEDED 0.5s after the red box; only the uncaught-error UX was broken. Without a handler, one transient permission-denied also silently KILLS the listener.
- **Composer rows stacked on device FIXED**: layout props lived in the `Pressable` function-style, which native drops (NativeWind interop) — web rendered fine. Layout moved to an inner `className` View; function style keeps only pressed-opacity.
- **Android keyboard covering chat input FIXED**: `KeyboardAvoidingView` now `behavior="padding"` on Android too — `edgeToEdgeEnabled: true` (SDK 54) means the window no longer resizes for the keyboard.
- **Map roads/shields hidden**: `DARK_MAP_STYLE` turns off `road`, `transit`, `labels.icon` entirely (prototype = void canvas with locality names + water only). Native-only change.
- **"Request Sent" native Alert replaced**: add-friend modal swaps to a styled mint-check success state, auto-dismisses after 1.6s. Both test requests landed in the emulator (docs cleaned up after).
- `tsc` clean; browser pass: chats list, composer flow, map cluster/pin + ClusterCard, zero console errors. `verifyProjection` re-run PASS.
- **Feature requests from the pass**: (1) Group Broadcast (FEATURES.md #1) build; (2) show-group-on-map button in group chats; (3) onboarding spots step = "My Spots" parity.

## 2026-06-11 (meta-review wrap)
**Token scrubbed + settings untracked; Phase 3 plan locked & committed; project permission allowlist added.**
- **Leaked GitHub token — RESOLVED**: token line removed from `.claude/settings.local.json` and the file `git rm --cached` + gitignored — it had been TRACKED in git. Token tested still VALID → user revoked the issuing app ("Git Credential Manager") the same day — **issue fully CLOSED**. (Side effect: next HTTPS `git push` re-prompts a browser sign-in once.)
- **Phase 3 plan committed**: `docs/plans/2026-06-11-phase3-readiness-plan.md`. Decisions locked: interim **email/password** auth, **Android-only**, **EAS internal distribution**, **background location IN scope** (product core; `expo-task-manager` must ship in build #1; needs the dev build → Step 5). **Step 0 (full Expo Go device pass) gates all Phase 3 work.**
- **`.claude/settings.json` committed**: read-only allowlist from transcript scan. `preview_eval` deliberately left out (code execution — user's call).

## 2026-06-11 (pre-Phase-3 review)
**Full code review for two-real-people testing: debug features gated, 2 real bugs + 2 rules defects FIXED & verified. New device-free rules check `src/dev/verifyRules.js`.**
- **Auth gate added (`app/index.tsx`)**: signed in → `/(tabs)/map`, signed out → `/(auth)/onboarding`. Dev behavior unchanged. Sign Out routes back through the gate.
- **Developer route gated**: `app/settings/developer.tsx` returns `<Redirect>` when `!__DEV__` — the route was reachable by deep link in any build.
- **Phone auth explicitly dev-only**: `phone.tsx` short-circuits in production instead of timing out against `127.0.0.1:9099`.
- **FIXED — accepting a friend request was impossible under the old rules**: `acceptFriendRequest` batches a write into BOTH users' friend lists; owner-only write rules denied the batch. Rules now allow `friendId == auth.uid` (you may write only YOUR OWN entry into someone else's list; third-party injection stays blocked, verified).
- **FIXED — live locations were world-readable**: now owner + friends only (`exists(users/{owner}/friends/{reader})`). Handles read tightened to authed-only.
- **FIXED — OTP auto-submit stale closure** (`otp.tsx`): typing the 6th digit called `handleVerify()` from a render where `code` was still 5 digits. Now passes the fresh text.
- **FIXED — stale location doc on cold start** (`useLocationTracking`): `lastPublishedRef` now starts `true` → first out-of-spot fix cleans up a lingering doc.
- **Minor: cluster members now expiry-check signals** (`useMapProjection`).
- **`src/dev/verifyRules.js` (new)**: signs in as real emulator users (NOT `Bearer owner`) and asserts 10 rules guarantees. 10/10 PASS. `verifyProjection` + `verifyGroupPins` re-run PASS. `tsc` clean.
- **`FEATURES.md` created** — post-prototype wishlist (DRAFT → CONFIRMED → SCHEDULED). Entry #1 **Group Broadcast** CONFIRMED by user.
- Flagged-not-fixed items recorded (most now live in the Phase 3 plan's deferred ledger / STATUS open items).

## 2026-06-11 (later) — user-feedback Broadcast fix + both requested product changes
- **Broadcast button un-gated** ("can't press Broadcast"): was disabled until a GPS fix existed — but `signal.location` is consumed NOWHERE (write-only metadata). `UserSignal.location` is now `GeoPoint | null`, the modal broadcasts regardless. Verified live: broadcast on web (no GPS) → 🍺 signal with `location: null` + HUD countdown. **Never gate features on `signal.location`.**
- **Single new-message button (Messenger-style)**: ONE compose icon → "To:" picker with chips, always-multi-select rows, group-name input at 2+ (optional), adaptive CTA. 1 → `getOrCreateDmChat`, 2+ → `getOrCreateGroupChat`. Verified live incl. deterministic dedup to seeded Study Crew.
- **My Spots scheduling (weekday + time windows)**: `SpotSchedule` (`days` ISO 1–7, `start`/`end` "HH:mm", end<start spans midnight) on `UserSpot.schedule?`. Single source of truth `src/features/spots/spotSchedule.ts`. Consumers: `useLocationTracking` (+60s re-check tick), map circles/labels + HUD, `MySpotsModal` form, schedule-aware seeds (+ alice's scheduled "Uni Library" fixture). Verified live both ways (vanish outside window, reappear when window opens). `verifyProjection` + `verifyGroupPins` PASS; `tsc` clean.

## 2026-06-11 — pre-user-testing fix list executed + Phase 2 closed out
- **DM get-or-create race fixed**: deterministic id `dm_${[a,b].sort().join('_')}` + `getDoc` probe + `setDoc(merge)` (helper `dmChatId`). Rules change: `chats` read allows `resource == null` for the probe. Seeded DM renamed `chat_dm_alice` → `dm_alice_dev-user`.
- **Seeded chats now have real messages**: `fixtures.json` chats carry `messages[]`; both seeds write `chats/{id}/messages/seed_NN` docs and derive `lastMessage`/`lastMessageAt` (37 writes, was 29).
- **DM empty-state copy** branches on `chat.type`: DMs say "Say hi to {peer displayName}."
- **Back-from-chat ROOT-CAUSED & FIXED**: root layout rendered `<Slot />`, so pushing `/chat/[chatId]` unmounted the whole `(tabs)` tree; back remounted at the first tab. Now `<Stack screenOptions={{ headerShown: false }} />`. Verified both directions live.
- **Spots step polished + browser-testable**: "ANCHOR." treatment; `app/(auth)/spots.tsx` re-exports the native screen (fakeMaps shim). Verified live end-to-end.
- Browser-verified against fresh emulators + seed; `verifyProjection.js` + `verifyGroupPins.js` PASS; `tsc` clean.
- **Tutorial chain triaged**: deferred to post-user-testing; only 4 of 8 prototype tutorials target MVP features.
- Session gotchas: emulator **rules hot-reload didn't apply** (restart emulators after rules edits); a **zombie emulator suite** can shadow ports (netstat the PIDs); RNW `text-transform: uppercase` means `innerText` differs from `textContent` (match case-insensitively).

## 2026-06-10 (evening) — map fully testable in the browser (web map shim)
New `src/dev/fakeMaps.tsx`: KISS web stand-in for react-native-maps (dark pane, equirectangular lat/lng→pixel projection, Marker/Circle/animateToRegion, zoom ± buttons, "DEV MAP" watermark). `metro.config.js` resolves `react-native-maps` → the shim on web (was: empty module); the **null web stubs `FriendMarker.web.tsx`/`ClusterMarker.web.tsx` were the hidden reason nothing rendered** — they now re-export the native markers. Verified end-to-end in the preview browser against live emulator data: cluster + pin render; cluster card → group chat → message persisted; friend card → DM created; ghost toggle; signal HUD countdown → clear; **resting group pin** branch (moved Bob via REST → crew pin at fixedLocation → restored → proximity-wins); own-spot circle + label. Map-tap closes cards. `tsc` clean. Shim gotchas: RNW `onLayout` never fired (shim measures via `getBoundingClientRect`); RN Modal close animation never completes in the headless preview (DOM lingers; state flips correctly). **Findings for fix list: seeded `lastMessage` had no message docs; DM empty-state copy; back-from-chat landed on Chats tab.**

## 2026-06-10 (later) — browser-based self-testing setup works
Expo web + Firebase emulators + the Claude preview browser run the full app loop (dev auto-sign-in, chats, DM send verified persisted, settings, My Spots editor). Three root causes fixed: (1) **web bundle failed to compile** — expo-router's `require.context` pulls `*.native.tsx` routes into the web bundle → custom Metro resolver; (2) **sandboxed preview browsers only reach the Metro port** — Metro proxy middleware routes emulator traffic same-origin (path-prefix → :9099/:8088), with `getAuthEmulatorUrl()`/`getFirestoreEmulatorUrl()` helpers; (3) **auth users were created in the wrong emulator project** — key-based SDK calls resolve to the emulator's DEFAULT project (`demo-us-app`); admin REST had created users in `us-v1-ff6b3`, so password sign-in could never have worked. Auth users → `demo-us-app`; Firestore data stays in `us-v1-ff6b3`. **Emulators MUST start with `--project demo-us-app`.** `.claude/launch.json` added.

## 2026-06-10 — Phase 2 onboarding & auth polish built
5-slide onboarding carousel `app/(auth)/onboarding.tsx` (anti-ads/culture/events/map/control, per-slide accent + RN Animated orbits/radar/pulses, "Enter the Void" → phone). Shared `src/components/auth/AuthLayout.tsx` (SVG glow blob, logo chip, step dots, accent/white CTA) — phone/otp/profile rebuilt with prototype headlines ("ENTER THE VOID." / "VERIFY." / "IDENTITY." / "SYNCHRONIZE."), SVG icons replacing emoji, dashed avatar border, mint Shield pill. Kept 6-digit OTP (emulator codes). Auth logic untouched. Settings → Developer → Test Onboarding retargeted. `tsc` clean + full Android Metro export succeeds (1509 modules).

## 2026-06-10 — Phase 2 pre-flight review
Full Phase 1 ↔ prototype parity audit. **Verdict: prototype ready.** Prototype sources complete (Onboarding.tsx 5 slides + AuthFlow.tsx 4-step wizard). Phase 1 parity confirmed; intentional divergences on record (friend spot zones reverted 2026-04-23; settings as tab). The Phase 2 gap was smaller than the checklist implied — all four auth screens already worked end-to-end; Phase 2 = polish + the carousel. Adaptation decisions: keep 6-digit OTP; carousel at `app/(auth)/onboarding.tsx`. "Add your starting spots" already existed. Tutorial overlay chain flagged as unscheduled.

## 2026-06-03 — Phase 1 Core MVP map/UI COMPLETE (merged to main + pushed)
Closed the last three Phase 1 items, each verified device-free (`tsc` clean, `verifyProjection.js` + `verifyGroupPins.js` 8/8 PASS, full Android Metro bundle OK). Landed on `feat/phase1-map-ui`, fast-forwarded into `main`.
- **Tab navigation polish**: floating glass tab bar (`position: absolute` + BlurView under `bg-void/80`); active tab scales 1.12 with signal glow; screens pad to clear the bar (chats/settings `pb-24`, map controls `bottom: 96`, my-location button hides while a card is open).
- **Settings redesign**: prototype-style nav list (profile card + `SettingsGroup`/`SettingRow`) + full-screen detail routes `app/settings/{account,privacy,developer}.tsx` (`SettingsDetailLayout`, outside `(tabs)`). My Spots reuses `MySpotsModal`. New SVG icons.
- **Named group pins without proximity**: named GROUP chat (`mapVisibility:'ALWAYS'` + `fixedLocation`) renders a persistent cluster pin when members aren't together; **proximity wins** when they are. New `src/features/map/groupPins.ts` (`buildGroupPins`) + `useGroupMemberProfiles.ts`. New `src/dev/verifyGroupPins.js` (both branches PASS).

## 2026-06-02 — Bug #3 (Alice+Bob not clustering) resolved by device-free verification
Built the Node harness (`runSeed.js` + `verifyProjection.js`) that seeds the emulator and replays the exact app read path → `CLUSTER(alice+bob) + FRIEND(charlie)` against real seeded data (alice↔bob = 12.77m ≪ 100m). All three `locations/*` docs land; commit dedup correct; projection correct. Root cause attribution: stale emulator data from a prior session, or the pre-fix subscription thrash (2026-04-18) / stale auth-keyed listeners (2026-04-17). `[map-diag]` logs stripped. No code/data defect remained.

---

## Session details (April–March 2026)

### Map Bug Cleanup — Friend Popup + Spot-Zone Gut + Cluster Diagnostics (2026-04-23)
- **Bug #2 — friend marker popup fixed**: `FriendOnMap` carries optional `spot: { name, emoji } | null` from `useMapProjection`; new `src/components/map/FriendCard.tsx` (glass card, signal pill, "At 🏠 Home" pill, ONLINE/OFFLINE, Message CTA); `FriendMarker` dropped `<Callout>` for `onPress`; map screen wires Message → `getOrCreateDmChat` → `/chat/[id]`. Friend and cluster selection are mutex.
- **Bug #1 — friend spot zones gutted** (prototype parity: only viewer's own spots render as zones). Friend's containing spot survives only as `FriendOnMap.spot`.
- **Bug #3 diagnostics added** (`[map-diag]` logs) — later resolved 2026-06-02.

### Chats Tab — DMs + Group Chats (2026-04-18)
`ChatSummary.name` now `string | null` (DMs store null; viewer derives title from the peer's profile). `getOrCreateDmChat` added. Chats screen rewritten: chat list primary (`onChats`), DM presence dots, compose modal (then DM/Group segmented; replaced 2026-06-11 by the single Messenger-style composer), friend requests preserved. Chat detail: DM header resolves peer name + presence. Seed: `chat_study_crew` + alice DM. **Self-review fix: subscription thrash** — fan-out `useEffect` deps switched from array identity to joined-string keys (`profileIdKey`/`presenceIdKey`).

### Group Chat Data Model + Chat Detail Screen (2026-04-18)
Types (`ChatType`, `MapVisibility`, `ChatSummary`, `Message`, `MapEntity.groupChat`); chats + messages security rules (member-only, `get()` parent for messages); helpers (`onChats` array-contains + client sort, `onChatSummary`, `onMessages`, `sendMessage`, `getOrCreateGroupChat` deterministic by sorted memberIds); chat detail screen (inverted FlatList, bubbles, KeyboardAvoidingView); map decorates clusters with matching named ALWAYS chats; seeded "Möllevången Crew" with `fixedLocation`.

### Cluster Card UI + Absorbed Friend Markers (2026-04-18)
`ClusterCard.tsx` (glass card, facepile, Open Group Chat CTA); `ClusterMarker` dropped `<Callout>` for `onPress`; clustered friends' spot zones + pins absorbed into the cluster.

### Auth-Reactive Subscriptions (2026-04-17)
`useFriendLocations`, `useLocationTracking`, Chats, Map all re-wire Firestore listeners on `onAuthStateChanged` — switching dev accounts had left stale subscriptions keyed to the old uid.

### Seed Test Data PERMISSION_DENIED Fix (2026-04-17)
Client-SDK batch ran as `dev-user` writing other users' docs → rules denied. `seedDevData.ts` now commits via emulator REST `:commit` with `Authorization: Bearer owner` (+ `toFirestoreValue` converter).

### Friend Spot Zones on Map (2026-04-17)
Containing-spot snapshot embedded in `locations/{uid}` (privacy: leaks only the current spot, only while visible). Friend spot zones rendered as mint circles — **reverted 2026-04-23** (prototype parity); the snapshot survives as the popup's "At {spot}" line.

### Privacy Gating + UX Polish (2026-04-17)
Location doc written ONLY when inside an own active spot (deleted otherwise); `useFriendLocations` relies on doc presence; ghost mode short-circuits tracking. Settings gear → `/(tabs)/settings` (stale inline modal deleted). FriendMarker rose border on signal; ClusterMarker animated ring (later static); chats presence dots.

### My Spots System (2026-03-03)
`MySpotsModal` (LIST/CREATE/EDIT, emoji grid, radius chips, draggable marker); `updateUserSpot`/`deleteUserSpot`/`toggleUserSpot`; `SPOT_ICONS`, `SPOT_RADIUS_RANGE`; "My Places" row in Settings.

### Tab Layout Fixed (2026-03-02)
`friends.tsx` → `chats.tsx`; tab order Chats / Map / Communities (Map center); Settings became a modal (later a tab + detail routes); `communities.tsx` placeholder; `MessageSquareIcon`.

### Auth Bypass & Dev Auto-Sign-In (2026-03-02)
Auth guard removed from `app/_layout.tsx`; `ensureDevUser()` anonymous emulator sign-in + "Dev User" profile; `app/index.tsx` forces start on `(tabs)/map`; "Test Onboarding" button; STATUS Next Steps reorganized into Phases 1–3.

---

## Resolved ledgers & completed checklists (archived 2026-06-11)

### Known Bugs — all resolved
1. **Leaked GitHub token** — CLOSED 2026-06-11 (scrubbed, untracked + gitignored commit `6747567`, issuing app revoked).
2. **DM get-or-create race** — FIXED 2026-06-11 (deterministic `dm_` id + `setDoc(merge)`; rules `resource == null` probe).
3. **Seed fixtures lie about messages** — FIXED 2026-06-11 (`messages[]` seeded as `seed_NN` docs).
4. **DM empty-state copy** — FIXED 2026-06-11 (branches on `chat.type`).
5. **Back-from-chat tab bug** — ROOT-CAUSED & FIXED 2026-06-11 (`<Slot />` → root `<Stack>`).
6. **Seeded pair not clustering (Bug #3)** — RESOLVED 2026-06-02 (verified, not a code/data bug; repro: emulator → `runSeed.js` → `verifyProjection.js`).
7. **Ghost mode toggle unresponsive** — fixed (zIndex above HUD container).
8. **Signal Broadcast failure** — fixed (error alert, GPS warning, dimmed button).
9. **Seeded friends don't appear after account switch** — fixed 2026-04-17 (auth-reactive subscriptions).
10. **Seed Test Data PERMISSION_DENIED** — fixed 2026-04-17 (admin REST `:commit`).

### Tech debt resolved
- **DM get-or-create race** — fixed 2026-06-11 (the deterministic-id pattern remains available for `getOrCreateGroupChat` if the 3+-member race ever shows up).

### Phase 1 — Core MVP (COMPLETE 2026-06-03)
Map screen (visibility fix, clock widget, visibility HUD, ghost toggle, signal button + HUD); My Spots system; Settings nav-list + detail routes + gear routing; Friend clusters (markers, callout card, absorption, Open Group Chat wiring, named group clusters incl. without-proximity + proximity-wins); dev mock friends (5 personas seeded — alice+bob cluster, charlie individual, dana+eve hidden); seeded friends on map/list (clustering 100m Haversine; friend spot zones reverted 2026-04-23); avatar + presence indicators; profile card; Test Onboarding button; SVG tab icons, active indicator, floating glass bar.

### Phase 2 — Onboarding & Auth Polish (COMPLETE 2026-06-11)
5-slide onboarding carousel; shared AuthLayout; phone ("ENTER THE VOID."), OTP (6-digit), profile ("IDENTITY."), permissions ("SYNCHRONIZE.") screens; spots step "ANCHOR." polish + web re-export. Tutorial overlay chain TRIAGED → deferred to post-user-testing backlog (8 prototype definitions, only 4 target MVP features; ~1 session if built; observe first-contact UX without overlays first).

### Requested Product Changes (2026-06-10 → DONE 2026-06-11)
ONE new-message button (Messenger-style composer); My Spots scheduling (weekday + time windows).

### Non-blocking warnings (historical)
`react-native-svg` version mismatch warning; `SafeAreaView` deprecation; stale emulator data between sessions (re-seed).
