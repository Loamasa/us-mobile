# Repository review

Reviewed `3842d72` against its merge base with `origin/main` (`1ae3c9e`). The branch adds anonymous guest access, routes Android maps through the OpenStreetMap shim, and updates tester distribution. The merge preview used local `origin/main` at `7a9a57a`.

## 1. Android map changes conflict with the MapLibre migration

- **Severity:** high
- **Where:** [metro.config.js:58](../../metro.config.js#L58), [src/dev/fakeMaps.tsx:301](../../src/dev/fakeMaps.tsx#L301), [app.json:83](../../app.json#L83)
- **What goes wrong:** A three-way merge into `origin/main` produces conflicts in the Metro resolver, map shim, and app config. Main already routes native maps through MapLibre, so keeping the shim changes alone would leave main’s Android screens on MapLibre while the release instructions describe an OpenStreetMap APK.
- **Suggested fix:** Rebase and resolve the map and app config together, then verify the Android build and tester update against the chosen map implementation and EAS project.

## 2. Guests can bypass friend-request approval to contact testers

- **Severity:** medium
- **Where:** [app/(auth)/signin.tsx:56](../../app/(auth)/signin.tsx#L56), [firestore.rules:130](../../firestore.rules#L130), [src/lib/firestore.ts:661](../../src/lib/firestore.ts#L661)
- **What goes wrong:** Guest access gives anyone a signed-in account. The chat creation rule lets a guest put a tester they know by user ID into a new group without consent or friendship, so the chat reaches the tester’s inbox even if they turned off friend requests.
- **Suggested fix:** Enforce consent or an accepted friendship when the server authorizes adding someone to a chat.

## 3. An interrupted guest sign-in leaves an account without a profile

- **Severity:** medium
- **Where:** [app/(auth)/signin.tsx:56](../../app/(auth)/signin.tsx#L56), [app/(auth)/signin.tsx:63](../../app/(auth)/signin.tsx#L63), [app/(auth)/signin.tsx:70](../../app/(auth)/signin.tsx#L70), [app/index.tsx:32](../../app/index.tsx#L32)
- **What goes wrong:** If the app closes after reserving a guest handle and before saving the profile, the next launch restores the signed-in session and sends the guest straight to the map. The handle points to a missing profile, so friends cannot add the guest, and the startup route skips the code that could finish setup.
- **Suggested fix:** Reserve the handle and create the profile in one atomic write, and retry incomplete guest setup before routing a restored session to the map.

## 4. Android loses the current-location dot on the map and during onboarding

- **Severity:** medium
- **Where:** [metro.config.js:60](../../metro.config.js#L60), [src/dev/fakeMaps.tsx:84](../../src/dev/fakeMaps.tsx#L84), [app/(tabs)/map.native.tsx:473](../../app/(tabs)/map.native.tsx#L473), [app/(auth)/spots.native.tsx:243](../../app/(auth)/spots.native.tsx#L243)
- **What goes wrong:** The Android resolver substitutes a shim that ignores `showsUserLocation`. With location permission granted, the main map and the onboarding spot picker can center on the user but show no position dot, making the user’s location unclear once they pan or place a spot.
- **Suggested fix:** Reuse the explicit location marker from `MySpotsModal` on both shim screens, honoring ghost mode on the main map.

## 5. The Android guide can leave the invite command with two credential files

- **Severity:** low
- **Where:** [docs/android-guide.md:11](../../docs/android-guide.md#L11), [STATUS.md:27](../../STATUS.md#L27), [src/dev/testerInvites.js:190](../../src/dev/testerInvites.js#L190)
- **What goes wrong:** The guide tells testers to copy the June CSV into the project, where the current project-specific CSV also lives. Running the release command with both files present fails because the script requires an explicit choice.
- **Suggested fix:** Update the setup steps to use the current project-specific CSV and pass its path with `--csv` in the invite command.

## Verification

`npm test` passed all 53 tests. `npm run typecheck` passed. The Firestore rules suite passed against local Auth and Firestore emulators. The worktree ran Node 24 while the project declares Node 22. Android device behavior, the published APK, and the live backend were not verified.

Verdict: merge after fixes
