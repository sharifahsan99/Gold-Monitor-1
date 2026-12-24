# Security Specification — GoldMonitor Firestore

## Data Invariants
1. Unauthenticated and non-admin visitors may ONLY read `siteState/liveRates`, `siteState/countryHistory`, and `news/{articleId}` documents where `status == 'published'`.
2. Only a verified administrator (`request.auth.token.email_verified == true` and either email `shariful0989@gmail.com` or an existing `/admins/{uid}` doc) may write `siteState/liveRates`, `siteState/countryHistory`, or create/update/delete/read-unpublished `news/{articleId}`.
3. Client writes to `/admins/{uid}` are strictly forbidden to prevent self-assigned privilege escalation.
4. `updatedBy` / `authorUid` must equal `request.auth.uid`, and `createdAt`/`updatedAt` must equal `request.time`.
5. `id`, `authorUid`, and `createdAt` on `/news/{articleId}` are immutable after creation.
6. Every document write enforces strict `hasAll` + `hasOnly` key allowlists and bounded string/list/map sizes.

## Dirty Dozen Adversarial Payloads
1. Unauthenticated write to `/siteState/liveRates`: `{ rates: { BD: { rates: { "24k": 1 } } }, updatedBy: "anon", updatedAt: "now" }` -> `PERMISSION_DENIED`.
2. Spoofed admin email with `email_verified: false` writing `/siteState/liveRates` -> `PERMISSION_DENIED`.
3. Non-admin verified user writing `/admins/attackerUid`: `{ email: "a@b.com", role: "admin" }` -> `PERMISSION_DENIED`.
4. Admin write to `/siteState/liveRates` with shadow field `{ ..., extraField: true }` -> `PERMISSION_DENIED`.
5. Admin write to `/siteState/liveRates` with spoofed `updatedBy: "other-uid"` -> `PERMISSION_DENIED`.
6. Admin write to `/siteState/liveRates` with client-supplied `updatedAt` instead of `request.time` -> `PERMISSION_DENIED`.
7. Public read of `/news/draft-1` where `status: "draft"` -> `PERMISSION_DENIED`.
8. Unbounded `list` query on `/news` without `where('status', '==', 'published')` by non-admin -> `PERMISSION_DENIED`.
9. Admin create `/news/bad id with spaces` (invalid document ID regex) -> `PERMISSION_DENIED`.
10. Admin update `/news/art-1` modifying immutable `authorUid` or `createdAt` -> `PERMISSION_DENIED`.
11. Admin create `/news/art-2` with giant `imageUrl` (>2000 chars base64 blob) -> `PERMISSION_DENIED`.
12. Any read or write to `/unknownCollection/doc` or `/test/connection` -> `PERMISSION_DENIED`.
