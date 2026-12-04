# Review: ready for mobile testing? (Milestone 1, commit 3a879a7)

Scope: the code that Milestone 1 needs (sign-in, friends, DM, group, leave, encryption, the map not crashing) and the build config (`app.json`, `eas.json`, `firebase.json`, `firestore.rules`).

Checks run:
- `npm ci`: OK. Node 24.15 was used locally, but `engines` asks for 22.x.
- `npm run typecheck`: pass.
- `npm test`: 34/34 pass.

Not run:
- `npm run check:emulators` (rules tests). These need Java 21 and running emulators.
- No APK build (`npm run apk` needs the Expo login) and no device test.
- The encryption has never run on a phone (STATUS says the same).

---

## 1. Anyone can sign up and push group chats to testers

- **Severity:** high (before APK links go out)
- **Where:** `firestore.rules:113-128` (chat create), `firestore.rules:100` (handle get), `src/config/firebase.ts:24` (API key ships in the APK)
- **What goes wrong:** Sign-up is still open (STATUS "Open — needs you" #2). A stranger can take the API key from the APK and create an account through the Auth REST API. They can then read `handles/tester01` to get a uid. The chat create rule accepts any `memberIds`, with no friendship check, so the stranger can create a GROUP with testers in it and send them messages. These messages show up in the testers' chat lists.
- **Suggested fix:** Turn off sign-up in the Firebase console before you send any link. Later, require that every group member is a friend of the creator.

## 2. Group messages can silently skip members whose key is still loading

- **Severity:** medium
- **Where:** `app/chat/[chatId].tsx:336-337`, `src/features/e2ee/trust.ts:58-60`
- **What goes wrong:** `canSend` checks only that `changed` is empty and that there is at least one recipient. Members in `unknown` are not checked. This happens when their `publicKeys` snapshot has not arrived yet, or when the device is offline with no pinned key. Those members are left out of the envelope with no warning, because the UI shows banners only for `changed` and `missing`. Example: open a 3-person group and send right away. One member may see "🔒 Encrypted message" forever.
- **Suggested fix:** Disable send while `chatKeys.unknown.length > 0` in groups, the same way a DM waits for its peer.

## 3. A failed key read replaces the user's secret key (possible)

- **Severity:** medium (possible)
- **Where:** `src/features/e2ee/keystore.ts:38-50`
- **What goes wrong:** Any error from `SecureStore.getItemAsync` is treated as "key lost". The code then makes a new key pair and overwrites the stored secret. If the error is only temporary (a Keystore hiccup, or the device is locked during a cold start), the user still loses access to all old messages and spots for good. Every friend also gets a "security key changed" banner.
- **Suggested fix:** Generate a new key only when the read returns `null`. On a thrown error, retry or show an error, and do not overwrite.

## 4. Google Maps API key is unrestricted and committed

- **Severity:** medium
- **Where:** `app.json:66`
- **What goes wrong:** The Android Maps key is in the repo and inside every APK, with no package or SHA-1 restriction. Anyone who copies it can use the quota and the billing of the Google Cloud project.
- **Suggested fix:** Restrict the key to `com.us.mobile` plus the EAS SHA-1 before you hand out the APK (STATUS #3).

## 5. Database region not decided before testers get data

- **Severity:** medium
- **Where:** `firebase.json:5` (`eur3`) vs the live database (`nam5`, STATUS #1)
- **What goes wrong:** You must delete the database to move it to EU. If testers already have data, the delete wipes their chats, friendships and `publicKeys`, and every tester has to start over. Also, while the config and the live database disagree, a rules-only `firebase deploy` during M1 may fail or ask questions (possible, not tested).
- **Suggested fix:** Do the region move before step 5 (build APK) in PLAN.md, not after.

## 6. One failed key save locks encryption until the app restarts (possible)

- **Severity:** low (possible)
- **Where:** `src/features/e2ee/keystore.ts:78-81`
- **What goes wrong:** `loadIdentity` caches the promise for each uid. If `secrets.set` rejects once, the rejected promise stays cached. After that, every chat shows as locked, `publishPublicKey` fails, and `sendMessage` throws. This lasts until the app process restarts.
- **Suggested fix:** Clear `loading` when the promise rejects, so the next call tries again.

## 7. Map location watcher can leak and throw an unhandled rejection

- **Severity:** low
- **Where:** `app/(tabs)/map.native.tsx:210-234`
- **What goes wrong:** If the screen unmounts before `watchPositionAsync` resolves, the cleanup has already run with `subscription === null`, so GPS keeps running. The async block also has no `catch`. With Android location services turned off, `watchPositionAsync` rejects without a handler.
- **Suggested fix:** Add a `cancelled` flag and a `try/catch`, the same way `useLocationTracking.ts:127-150` does it.

---

## Ready for mobile testing?

- **Own-phone smoke test (PLAN step 6):** yes. Typecheck and tests pass, and no finding blocks a build.
- **Handing the APK to friends (step 7):** not yet. First:
  - close sign-up (#1)
  - restrict the Maps key (#4)
  - choose the region (#5)

Code fixes #2 and #3 should go in before encryption is tested on phones.

**Verdict:** merge after fixes. Fix #1, #4 and #5 before distribution, and #2 and #3 before the encryption test on phones.
