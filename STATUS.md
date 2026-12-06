# us-mobile â€” Status

> Current state only. Plan: [PLAN.md](PLAN.md). Commands: [README](README.md#commands).
> History: [docs/CHANGELOG.md](docs/CHANGELOG.md). Gotchas: [.context/memory.md](.context/memory.md).

## Last Updated

2026-12-06 — Expo Observe added (`expo-observe ~58.1.0`, config plugin, `ObserveRoot.wrap` and `markInteractive` in `app/_layout.tsx`). `Observe.configure({ dispatchInDebug: true })` makes debug builds send metrics too, for testing; remove it once the dashboard is confirmed. Adds a native module, so the runtime fingerprint changes: build a new APK (`npm run apk`) before OTA updates reach testers. Not yet built or seen in the Observe dashboard. Privacy notice does not mention Observe yet.

2026-12-06 — Audit fixes, uncommitted. Rules: friend requests and gatherings accept only the fields the app sends; hosts can cancel an event. Events tab splits Upcoming (starts later or started under 3 h ago) from Past (hidden until asked), 25 per page with Show more. The three friend-location listeners are now shared. Location publishing starts from a fresh fix, not the OS last-known position. Privacy notice names OpenStreetMap and the geocoder. Typecheck, 78 unit tests and the emulator suite (37 rules tests, SDK, verify) pass. **Not deployed:** deploy `firestore:indexes` first and wait until the three new `events` indexes are READY, then rules, then ship the app. Until the indexes exist the Events tab shows "Could not load events". Not run on a device.

2026-12-06 — Updated `expo-location` to `58.0.24` and `expo-router` to `58.0.34` for Expo SDK compatibility. Expo compatibility check, typecheck, and 72 unit tests pass. The current Android runtime fingerprint is `1daabbab88787d6f15b078f122475c2430933e79`. A fresh APK is required to test this runtime.

2026-12-06 — The event location picker draws a visible marker for a searched location and moves it when the host taps the map. A regression test covers both paths and confirms the selected coordinates.

2026-12-05 — Events can have an optional location. The host searches an address or picks a point on a map in Create event. Located events show as pins on the Map tab from their start until 3 hours later. Typecheck, 71 unit tests and 34 rules tests pass. Not yet run on a device or in the browser. The updated Firestore rules were deployed to `us-v1-ff6b3` on 2026-12-05 (Firebase CLI reported success; ruleset not read back). See [decisions](docs/decisions.md).
2026-12-05 — [Tester APK `4c813c34`](https://expo.dev/accounts/fsopelsa/projects/us-mobile/builds/4c813c34-c391-4d48-93d1-edc87d0af46d) built from `c4079ab` with runtime `6421ce371c20d201dc9e5fd2aa29d0bf72fc256c`. The previous build `23761bc2` has runtime `fe91143e…`. Not yet installed or tested.
2026-12-05 — [Tester APK `23761bc2`](https://expo.dev/accounts/fsopelsa/projects/us-mobile/builds/23761bc2-715c-4c07-aaf3-95c610491cab) built from `9643e4b`. Verified the signature and installed the APK on an Android emulator. `tester19` signed in, opened Events, and stayed signed in after a force-stop. Camera upload, library replacement, and photo removal all reached production. Physical-phone smoke testing, feedback, and invites are pending.

2026-12-04 — Verified the Events and profile-photo merge on `fel/phase1` (`9643e4b`). Typecheck, 70 unit tests and 33 rules tests passed from a clean snapshot. Deployed Firestore rules to `us-v1-ff6b3` and read back ruleset `c3ecc883` to confirm it matches the tested file.
2026-12-04 â€” Verified the tester APK download and reran typecheck, 65 unit tests and 28 rules tests from the release snapshot. Deployed and read back the tested rules on `us-v1-ff6b3` (ruleset `5145f9a8`). Verified the required indexes and field overrides were already present. The production browser smoke test passed handle-based friend requests, encrypted DMs both ways, encrypted group messages and leave, unfriend and session reload. Removed the disposable test users and records. The signed Android APK signed in to production and restored the same tester account after a force-close on the emulator. Phone testing and the one-week Friends Chat pilot are still open.
2026-12-04 â€” Finished the four guest recovery review fixes. Verified interrupted setup, offline commit recovery and stale auth results with local tests. Android emulator smoke passed for the own-location dot, Share Handle, chat and session restoration, with a second account in the web app.
2026-12-04 â€” [Tester APK `2e88bce6`](https://expo.dev/accounts/fsopelsa/projects/us-mobile/builds/2e88bce6-5daa-48d4-ad17-99146f14a226) built from `4cf052b` plus the guest recovery changes. Verified Android runtime `5d897eaba15404d9456472ececa4d6fd4dcb2380` and the same signing certificate as the previous tester APK.
2026-12-03 â€” Guest recovery, the own-location dot, Share Handle, the hidden guest button, and the fingerprint config are committed through `d4d321e` ([changelog](docs/CHANGELOG.md)).
2026-12-04 — Added a scheduled Events tab with independent visibility and admission settings. The new rules are live. Testing this flow on Android requires a tester APK built from the merged branch.
2026-12-04 â€” Merged the tester line into "main". Android and web continue to use the OpenStreetMap shim. The MapLibre implementation is available in Git history.
2026-12-03 â€” Guest sign-in fix (`efc8dfc`), own location dot on the Android map, and a Share-your-handle button in Add Friend added to `fel/phase1`, uncommitted ([changelog](docs/CHANGELOG.md)).
2026-12-02 â€” `main` merged into `fel/phase1`: every branch's work is now in this line. Kept the OSM map shim and Expo `fsopelsa`; `main`'s MapLibre swap (PR #6) was left out on purpose ([changelog](docs/CHANGELOG.md)).
2026-12-01 â€” Review findings 1â€“9 fixed on the branch (rules + client). Not yet deployed.
2026-11-30 â€” Open items re-checked against the code and backend; done items moved out.

## Now
**Milestone 1 — Friends chat.** One friend has had tester APK `c15413c4` since 2026-11-28. First smoke-test the new APK on a phone, then ask for their feedback and invite more friends.

## Stack
Expo SDK 58 Â· React Native 0.88 Â· React 19.3 Â· TypeScript 6 Â· Maps 1.29.11 Â·
NativeWind 4.2.7 + Tailwind 3 Â· Firebase JS SDK 12. Android only.

## What is done
- Firebase project `us-v1-ff6b3` (since June): Email/Password on, Anonymous (guest) on, `tester01`â€¦`tester20` exist (recreated 2026-11-27, creds in gitignored `testers-credentials-us-v1-ff6b3.csv`). Current rules deployed and indexes verified 2026-12-04. Database region `europe-north2`.
- Chat flow checked two ways: two accounts in the browser app on emulators; friend â†’ DM â†’ group â†’ leave â†’ remove on Felix's old test backend (`us-felix-test-20261030`, no longer used by the app). All encrypted, server holds no text.
- EAS project: owner `fsopelsa` (`d74d2bb5-â€¦`). Profiles: development / tester / production. Its signing keystore already exists on EAS.
- Every flow worked on device in June (Expo Go + emulators). Encryption is newer and not phone-tested.
- Chat: DM, group, info sheet, safety code, leave group, remove friend, unread dot. Signal setter. Stale markers dimmed.
- Guest button hidden since 2026-12-03 (`GUEST_SIGN_IN_ENABLED`); existing guests keep working. Sign-up stays open for them (decision 2026-11-27). Closing sign-up (Firebase console â†’ Authentication â†’ Settings â†’ User actions) would also block guests.
- Tester APK `c15413c4-â€¦` (built 2026-11-28 from `d7c5f11`: Expo 58.1, guest sign-in, e2ee fixes; runtime `f02a92f8â€¦`) checked on the emulator from a clean start: intro, guest sign-in, location prompt, My Spots, OSM map. Older APKs (`47ce2427`, `88d6c360`, `a8685a45`) are on old runtimes and get no new OTA updates.
- Old Firebase test projects `us-felix-test-20261030` + `test-fsop` no longer show in `firebase projects:list` (checked 2026-11-30).

## Open â€” needs you
1. **Use the [latest tester build](https://expo.dev/accounts/fsopelsa/projects/us-mobile/builds/4c813c34-c391-4d48-93d1-edc87d0af46d) for the phone smoke test.** It includes Events and profile photos. Install over the previous APK to preserve on-device keys.
2. **Testing round** (PLAN M1 steps 6–7). Smoke-test on a phone with `tester19` or `tester20`. Then ask the November 28 recipient for feedback and invite more testers with the EAS internal link. The tester CSV holds app sign-in accounts. Use a separate contact for each recipient. See the [tester invite guide](docs/tester-distribution.md#message-for-testers).
3. Review `docs/privacy-notice.md` + confirm who is named as responsible and `SUPPORT_EMAIL` (now `pal.schakonat@gmail.com` in `src/config/constants.ts`).
4. Later: Sentry project â†’ `EXPO_PUBLIC_SENTRY_DSN` as EAS env var (no EAS env vars set yet). Paid plan â†’ server-side expiry (TTL) on `locations.expireAt`, `broadcasts.expiresAt`. Before any switch to Google Maps, follow [docs/maps-key-hardening.md](docs/maps-key-hardening.md).

## Open â€” code items (not M1)
1. Android map is the OpenStreetMap shim (`src/dev/fakeMaps.tsx`, via `metro.config.js`), checked on the emulator only. A native release map is M2. Google Maps is the likely choice.
2. Background location not built.
3. Push notifications not built: unread dot only shows with app open.
4. Minor: `provisionTesters.js` writes `avatarUrl: ''` (type `string | null`); dev fixture password `test123456` in the JS bundle (`src/dev/devAccounts.ts`, `app/_layout.tsx`); inline `style={}` in 26 screens and components, not only chat (CLAUDE.md asks for `className`).
5. Onboarding still describes the broader Cultures and Events concept. Scheduled events are available in the Events tab.
6. Tutorial overlays â€” backlog.
7. Dep advisories: 17 moderate, all dev/CLI/build tools (re-checked 2026-11-30) â€” [audit](docs/dependency-audit.md).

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
| `src/dev/testerInvites.js` | Tester CSV + APK link â†’ one-tap SMS / email / WhatsApp invites (gitignored output) |
| `src/dev/fakeMaps.tsx` / `src/dev/webMercator.ts` | Browser map shim on OSM tiles / its tested projection math |
| `firestore.rules` / `firestore.indexes.json` | Rules + indexes |
| `eas.json` / `app.json` | Build profiles / native config |
