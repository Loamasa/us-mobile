# us-mobile — Status

> Current state only. Plan: [PLAN.md](PLAN.md). Commands: [README](README.md#commands).
> History: [docs/CHANGELOG.md](docs/CHANGELOG.md). Gotchas: [.context/memory.md](.context/memory.md).

## Last Updated
2026-12-04 — Added a scheduled Events tab with independent visibility and admission settings. The existing tester APK needs an app update and the event rules must be deployed before testing this flow against production.
2026-12-04 — Merged the tester line into "main". Android and web continue to use the OpenStreetMap shim. The MapLibre implementation is available in Git history.
2026-12-03 — Guest sign-in fix (`efc8dfc`), own location dot on the Android map, and a Share-your-handle button in Add Friend added to `fel/phase1`, uncommitted ([changelog](docs/CHANGELOG.md)).
2026-12-02 — `main` merged into `fel/phase1`: every branch's work is now in this line. Kept the OSM map shim and Expo `fsopelsa`; `main`'s MapLibre swap (PR #6) was left out on purpose ([changelog](docs/CHANGELOG.md)).
2026-12-01 — Review findings 1–9 fixed on the branch (rules + client). Not yet deployed.
2026-11-30 — Open items re-checked against the code and backend; done items moved out.

## Now
**Milestone 1 — Friends chat.** Tester APK `c15413c4` (guest sign-in, OSM map) is out with one friend since 2026-11-28. Next: collect their feedback, smoke-test on your own phone, then invite more friends.

## Stack
Expo SDK 58 · React Native 0.88 · React 19.3 · TypeScript 6 · Maps 1.29.11 ·
NativeWind 4.2.7 + Tailwind 3 · Firebase JS SDK 12. Android only.

## What is done
- Firebase project `us-v1-ff6b3` (since June): Email/Password on, Anonymous (guest) on, `tester01`…`tester20` exist (recreated 2026-11-27, creds in gitignored `testers-credentials-us-v1-ff6b3.csv`). Current rules + indexes deployed 2026-11-25. Database region `europe-north2`.
- Chat flow checked two ways: two accounts in the browser app on emulators; friend → DM → group → leave → remove on Felix's old test backend (`us-felix-test-20261030`, no longer used by the app). All encrypted, server holds no text.
- EAS project: owner `fsopelsa` (`d74d2bb5-…`). Profiles: development / tester / production. Its signing keystore already exists on EAS.
- Every flow worked on device in June (Expo Go + emulators). Encryption is newer and not phone-tested.
- Chat: DM, group, info sheet, safety code, leave group, remove friend, unread dot. Signal setter. Stale markers dimmed.
- Guest button hidden since 2026-12-03 (`GUEST_SIGN_IN_ENABLED`); existing guests keep working. Sign-up stays open for them (decision 2026-11-27). Closing sign-up (Firebase console → Authentication → Settings → User actions) would also block guests.
- Tester APK `c15413c4-…` (built 2026-11-28 from `d7c5f11`: Expo 58.1, guest sign-in, e2ee fixes; runtime `f02a92f8…`) checked on the emulator from a clean start: intro, guest sign-in, location prompt, My Spots, OSM map. Older APKs (`47ce2427`, `88d6c360`, `a8685a45`) are on old runtimes and get no new OTA updates.
- Old Firebase test projects `us-felix-test-20261030` + `test-fsop` no longer show in `firebase projects:list` (checked 2026-11-30).

## Open — needs you
1. **Ship the review fixes and the 2026-12-03 guest fix before more testers join** (commit first; check the location dot on the emulator): deploy the rules (`npx firebase deploy --only auth,firestore`) and send an OTA update to APK `c15413c4` (README → Commands). The new rules need a profile's handle reserved first and refuse chats with non-friends.
2. **Testing round** (PLAN M1 steps 6–7): one friend has had the APK since 2026-11-28. Ask how it went. Smoke-test on your own phone with `tester19`/`tester20` (so far only emulators). Then invite more: `node src/dev/testerInvites.js --link <direct .apk link> --handle <you> --skip tester19,tester20`. Other ways: [docs/invites-and-distribution.md](docs/invites-and-distribution.md).
3. Review `docs/privacy-notice.md` + confirm who is named as responsible and `SUPPORT_EMAIL` (now `pal.schakonat@gmail.com` in `src/config/constants.ts`).
4. Later: Sentry project → `EXPO_PUBLIC_SENTRY_DSN` as EAS env var (no EAS env vars set yet). Paid plan → server-side expiry (TTL) on `locations.expireAt`, `broadcasts.expiresAt`. Before any switch to Google Maps, follow [docs/maps-key-hardening.md](docs/maps-key-hardening.md).

## Open — code items (not M1)
1. Android map is the OpenStreetMap shim (`src/dev/fakeMaps.tsx`, via `metro.config.js`), checked on the emulator only. A native release map is M2. Google Maps is the likely choice.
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
