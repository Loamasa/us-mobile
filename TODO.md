# To-do

Shared to-do list, one task per line. Milestone steps live in [PLAN.md](PLAN.md); user actions in [STATUS.md](STATUS.md).

- [x] Remove unused productivity plugin files `TASKS.md` and `dashboard.html`
- [x] `ensureGuestProfile`: retry only on `permission-denied` (taken handle), rethrow other errors (review 2026-12-03)
- [x] `ensureGuestProfile`: time out the batch commit if the network drops mid-setup (review 2026-12-03)
- [x] `app/index.tsx`: ignore a guest-setup result if the signed-in uid changed meanwhile (review 2026-12-03)
- [x] Sign-in screen: say why a guest landed there after setup failed (review 2026-12-03)
- [x] Check the own location dot and the Share-handle button on Android (emulator or phone)
