# #0001 Chat preview decoding treats unverified sender keys as eligible for pinning

- 2026-11-30T18:51:48Z `issue`: Chat preview decoding treats unverified sender keys as eligible for pinning [src/lib/firestore.ts]
- 2026-11-30T19:03:36Z `fix`: Verified previews require directory-pinned keys and omit unverified sender IDs. Preview and legacy pin regressions pass. [src/lib/firestore.ts]
