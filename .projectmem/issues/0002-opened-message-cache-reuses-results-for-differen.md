# #0002 Opened message cache reuses results for different envelopes with the same nonce

- 2026-11-30T18:51:48Z `issue`: Opened message cache reuses results for different envelopes with the same nonce [src/lib/firestore.ts]
- 2026-11-30T19:03:36Z `fix`: Cache matches the complete authenticated input and only stores successful opens. Same-nonce regression passes. [src/lib/firestore.ts]
