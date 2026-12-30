# us-mobile

**us** = location-based social app for meeting friends in person. Share location only where
you choose. Map gatherings. DM + group chat. Built with Expo, React Native, Firebase.
Nonprofit.

**Now working on:** Milestone 1 — friends install APK and chat. See **[PLAN.md](PLAN.md)**.
State today: [STATUS.md](STATUS.md).

## Events

Open the Events tab to create an event with a name, start time, and optional details.

- Open events let anyone who can see them join. For private events, the organizer approves each join request.
- Tap an event to open its page. The organizer can edit it until three hours after the start, and add a header photo.
- Visible events appear for anyone signed in. Invisible events appear only for the organizer and the @handles entered at creation.

Events use Firestore access controls. Event details are readable by project administrators. Existing encrypted map gatherings still work as before.

## Commands

All commands from repo root. Windows: open `Dev-Terminal.cmd` first (picks Node 22 + Java 21),
use `npm.cmd` / `npx.cmd` in PowerShell. More on toolchain: [development setup](docs/development-setup.md).

### Setup

| Command | Does |
|---|---|
| `npm ci` | Install exact deps from lockfile. No `--legacy-peer-deps` needed |
| `npx firebase login` | One time. Needed for deploy + prod scripts |
| `npx eas-cli@25.3.0 login` | One time. Expo account for APK builds |

### After a PC reboot

Nothing starts by itself, and emulator data is not saved between runs. Run these in order:

1. Open `Dev-Terminal.cmd` three times (one terminal each for emulators, seed and web).
2. Only after `git pull` or a branch switch: `npm ci`. Stop running emulators first, or Windows blocks the reinstall (`EPERM`).
3. Terminal 1: `npm run emulators`. Wait for "All emulators ready".
4. Terminal 2: `npm run seed`.
5. Terminal 3: `npm run web`, then open http://localhost:8081.

The real backend (`us-v1-ff6b3`) and EAS builds are in the cloud and need no start-up.
If a port is "not open" or "taken", an old emulator is still running: close it, do not change `firebase.json` ports.
"Unable to find expo in this project" means `node_modules` is broken: run `npm ci`.

### Run local (browser, fake backend)

Two terminals.

| Step | Command | Does |
|---|---|---|
| 1 | `npm run emulators` | Firebase emulators (Auth 9099, Firestore 8088, UI http://localhost:4000). Leave open, Ctrl+C stops |
| 2 | `npm run seed` | Fill emulators with 5 test people, encrypted chats, gatherings |
| 3 | `npm run web` | App in browser → http://localhost:8081, auto sign-in as `dev-user` |
| opt | `npm run freshen` | Keep seeded people "fresh" on map (else they go stale after 5 min) |

The map in the browser is `src/dev/fakeMaps.tsx` on real OpenStreetMap streets: drag, zoom, tap to place.
`EXPO_PUBLIC_DEV_MAP_TILES=off` = plain grid (offline). The phone app draws the offline Malmö map instead (see Map below).

### Run on phone (development client)

| Command | Does |
|---|---|
| `npm run android:cloud` | Build dev-client APK in EAS cloud (talks to your emulators) |
| `npm run start:dev` | Metro for the dev client. Phone + PC on same network |
| `npm run android` | Local native build. Needs full Android SDK + NDK |

Old Expo Go can NOT run this app (SDK 58 + MapLibre).

### Check

| Command | Does | Needs emulators? |
|---|---|---|
| `npm run typecheck` | TypeScript. Must pass before commit | no |
| `npm test` | Encryption, map projection, map colours, group pins, Metro proxy, web-map math, invite generator tests | no |
| `npm run check:emulators` | Starts own emulators, seeds, runs everything below, stops | no (stop other emulators first) |
| `npm run verify` | Projection + group pins + rules checks on live data | yes, seeded |
| `npm run verify:sdk` | Real Firebase SDK sign-in + read + listener | yes, seeded |
| `npm run test:rules` | Authorization tests: fake friendship, plain text refused, DM hijack, real accept | yes |
| `npx expo install --check` | Deps match Expo SDK | no |
| `npx --yes expo-doctor@latest` | Expo project health | no |
| `npm audit` | Dep advisories ([known ones](docs/dependency-audit.md)) | no |

### Map

The phone app draws the map from files inside the APK: `assets/maps/` (map file, fonts, icons) and `src/config/mapStyle.json`. Browsing the map sends no requests. Why: [decisions](docs/decisions.md) (2026-12-14).

| Command | Does |
|---|---|
| `npm run map:build` | Rewrite the map style (colours from `tailwind.config.js`); download fonts and icons that are missing |
| `npm run map:build -- --tiles` | Also cut the Malmö map file again. Needs the [`pmtiles`](https://github.com/protomaps/go-pmtiles/releases) tool on PATH and a current world build in `scripts/build-map.cjs` |

Any change here is native: testers need a new APK.

### Real backend

Firebase project = `us-v1-ff6b3` (the only project in the app, and the `.firebaserc` default). Expo account = `fsopelsa`.

| Command | Does |
|---|---|
| `npx firebase deploy --only auth,firestore` | Push sign-in setting, `firestore.rules`, `firestore.indexes.json` |
| `node src/dev/provisionTesters.js --count 20` | Make/check tester accounts → `testers-credentials-us-v1-ff6b3.csv` (gitignored, private). Safe to re-run |
| `node src/dev/provisionTesters.js --emulator --count 3` | Same on emulators → `testers-credentials-emulator.csv` |

### Ship to testers

| Command | Does |
|---|---|
| `npm run apk` | Build tester APK in EAS cloud → install link |
| `node src/dev/testerInvites.js --csv testers-credentials-us-v1-ff6b3.csv --link <link> --handle <you> --skip tester19,tester20` | One-tap SMS / email / WhatsApp invite per tester → `testers-invites.html` (gitignored, holds passwords) |
| `npx expo-updates fingerprint:generate --platform android` | Print the current runtime (`hash`). An OTA update only reaches APKs built with the same runtime |
| `npx eas-cli@25.3.0 update --channel tester --environment preview --message "fix ..."` | Send JS-only fix to installed APKs (no reinstall) |

Native change (new package, app.json plugin, permissions), or a runtime that no longer matches the testers' APK → new `npm run apk`.
Full runbook: [tester distribution](docs/tester-distribution.md). Other channels (Firebase App
Distribution, Play internal testing): [invites and distribution](docs/invites-and-distribution.md).

### Good to know

- Emulators MUST run with `--project demo-us-app` (script does it). Auth lives there, Firestore data under `us-v1-ff6b3`.
- Firebase CLI needs Java 21.
- After editing `firestore.rules`: restart emulators + reseed (hot reload lies).
- Dev build uses emulators. Set `EXPO_PUBLIC_USE_EMULATORS=false` to hit real backend from dev.

## Current limitations

- Tester APK checked on the Android emulator only; not yet on a real phone (Milestone 1 step 6).
- CI workflow (`.github/workflows/checks.yml`) not yet seen green on GitHub.
- Encryption has limits: new phone = old messages unreadable, no forward secrecy, no outside audit. See [encryption](docs/encryption.md).
- Some dep advisories remain: [dependency audit](docs/dependency-audit.md), `npm audit` for live list.
