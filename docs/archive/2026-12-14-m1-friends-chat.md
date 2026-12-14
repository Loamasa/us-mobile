# Milestone 1 — Friends chat (closed 2026-12-14)

> Not current. The owner closed M1 on 2026-12-14 after testing with friends, before every item below was ticked. See docs/decisions.md.

**Goal:** friends get APK link → install on Android → sign in → chat with each other.

**Done when**
- [ ] APK link open and install on friend phone
- [ ] 3+ friends signed in (tester account or guest)
- [x] Add friend by `@handle` works
- [x] DM + group chat + leave group work on real backend
- [x] Close app, open again → still signed in (signed APK on Android emulator)
- [ ] One week normal use, no crash that stop chat

**Backend:** Firebase `us-v1-ff6b3`, the only project the app knows (back from Felix's test project on 2026-11-09). Expo: `fsopelsa`. Chats and other private data are [end-to-end encrypted](docs/encryption.md).

**Steps**
1. [x] Deploy tested rules to `us-v1-ff6b3` and verify required indexes. Verified 2026-12-04
2. [x] Accounts exist (recreated 2026-11-27, creds in `testers-credentials-us-v1-ff6b3.csv`). Re-check: `node src/dev/provisionTesters.js --count 20`. Keep `tester19` + `tester20` for your own smoke tests
3. [x] **Check database region**: `europe-north2` (Stockholm), checked 2026-11-25
4. [ ] ~~Stop strangers: turn off sign-up~~ Parked 2026-11-27: guests are allowed for now, and closing sign-up would block them too
5. [x] Build APK: `npm run apk` → EAS gives link ([how](docs/tester-distribution.md)). See [STATUS.md](STATUS.md#last-updated) for the latest tester build
6. [ ] Smoke test: own phone + one friend. Sign in, add, DM, group, leave group, remove friend, reopen app
7. [ ] Send each friend (first friend has the APK since 2026-11-28): link + one row from `testers-credentials-us-v1-ff6b3.csv` — `node src/dev/testerInvites.js` ([message to copy](docs/tester-distribution.md#message-for-testers))
8. [ ] Fix only bugs that break chat. JS fix → OTA update. Native change → new APK

**Not in M1** — no work here until M1 done
- Background location · map polish · native marker check (map only must not crash)
- Push notifications · Sentry · iOS · Play Store

**Known risk:** encryption + rules tested in browser and on the real backend, not on a phone yet, and no outside audit. Trusted friends only.
