# US project map

## Start here

- [PLAN.md](../PLAN.md) defines the active milestone. [STATUS.md](../STATUS.md) tracks release state and checks still due. [TODO.md](../TODO.md) tracks code work.
- [Project memory](memory.md) holds durable gotchas. [Decisions](../docs/decisions.md) records why choices were made. [Changelog](../docs/CHANGELOG.md) holds dated history.
- Read [HANDOFF.md](../HANDOFF.md) when present. Treat it as a dated snapshot and check it against the current branch, working tree, and command output.

## App and data flows

| Area | Where to start | How it connects |
| --- | --- | --- |
| Startup and sign-in | `app/_layout.tsx`, `app/index.tsx`, `app/(auth)/` | Root layout wires app-wide services. Index resolves restored Firebase auth and routes new and returning users. `src/features/auth/ensureGuestProfile.ts` repairs interrupted guest setup. |
| Friends and chat | `app/(tabs)/chats.tsx`, `app/chat/[chatId].tsx`, `src/features/chat/` | Handle lookup and friend requests lead to DMs and groups. Detail subscribes to messages and profiles. Read marks are local. Chat info handles membership actions and safety codes. |
| Storage and encryption | `src/lib/firestore.ts`, `src/features/e2ee/`, `src/types/index.ts` | Screens use typed, decoded values. The shared Firestore layer seals private payloads. Encryption keys pin through the public key directory. See [encrypted fields and limits](../docs/encryption.md). |
| Firebase boundary | `src/config/firebase.ts`, `firestore.rules`, `firestore.indexes.json` | Firebase config selects emulator or deployed backend. Rules enforce friendship, membership, and allowed writes. Indexes support queries on the deployed backend. |
| Location and presence | `src/features/location/useLocationTracking.ts`, `src/features/spots/`, `src/features/presence/` | The foreground watcher checks active spots and sharing settings before publishing a sealed location to friends. Ghost mode stops sharing. Chat and map use the same friend population for proximity. |
| Map, gatherings, and signals | `app/(tabs)/map.native.tsx`, `src/features/map/`, `src/features/broadcasts/`, `src/features/signals/` | Friend listeners feed projection and clustering. Named group pins reconcile live clusters and fixed locations. Gatherings and signals have separate lifetimes and storage paths. |
| Platform rendering and settings | `metro.config.js`, `src/dev/fakeMaps.tsx`, `src/components/`, `app/settings/` | Metro uses the OpenStreetMap shim on Android and web. Shared UI includes map markers and the own-location dot. Settings covers profile, privacy, and developer tools. |
| Communities and future UX | `app/(tabs)/communities.tsx`, [prototype map](prototype/prototype-map.md), [feature backlog](../FEATURES.md) | The production Communities tab is a placeholder. The web prototype has mock data and fuller flows for design reference. |

## Development and release

- [README commands](../README.md#commands) and the [development guide](../docs/development-setup.md) cover the pinned Windows toolchain and local startup.
- `src/dev/` holds emulator fixtures, seed and verification scripts, and tester provisioning and invite tooling. Keep emulator fixtures and tester accounts separate.
- `tests/` covers map geometry, encryption, key storage, the Metro proxy, invites, chat/settings regressions, and Firebase rules. The unit runner compiles selected production modules via `tsconfig.checks.json`. The emulator suite adds fixture, SDK, and rules checks.
- `app.json`, `eas.json`, and `fingerprint.config.js` define native config, build profiles, and OTA runtime compatibility. See [tester distribution](../docs/tester-distribution.md) for the release workflow.
- `.github/workflows/checks.yml` runs automated checks and bundle exports. `android/` contains the local generated native project. Use the existing CodeGraph index to trace changes across app code.

## Claude handoffs

Use each handoff to recover decisions, open work, and verification evidence. A date, branch or commit, and what was checked help reconcile the snapshot with the checkout. Record lasting facts in the existing plan, status, decisions, or project memory. Keep credentials and raw session logs out of the repo.
