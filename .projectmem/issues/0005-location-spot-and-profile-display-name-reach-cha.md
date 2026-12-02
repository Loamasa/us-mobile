# #0005 Location spot and profile display name reach chat rendering without runtime validation

- 2026-11-30T18:56:38Z `issue`: Location spot and profile display name reach chat rendering without runtime validation [src/lib/firestore.ts]
- 2026-11-30T19:03:37Z `fix`: Normalize malformed profile names and discard incomplete spots at the read boundary. Both regressions pass. [src/lib/firestore.ts]
