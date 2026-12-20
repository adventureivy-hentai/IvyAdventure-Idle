# Security Spec — IvyAdventure Accounts & Profiles (Stage 07)

## Data Invariants
1. A `/users/{userId}` document can only be created, read, or updated by `request.auth.uid == userId` (or a verified admin). List queries over `/users` are strictly denied to prevent PII scraping.
2. `uid`, `email`, and `createdAt` on `/users/{userId}` are immutable after creation. Client timestamps are rejected (`== request.time`).
3. Every `/users/{userId}` creation MUST atomically claim its corresponding `/usernames/{usernameLower}` document in the same write batch (`existsAfter` / `getAfter`).
4. `/usernames/{usernameLower}` documents contain zero PII, disallow `list` queries, and can only be created when `uid == request.auth.uid` and deleted by the owning user during a username change.
5. No client may write to `/admins/{adminUid}` or assign privilege fields (`role`, `isAdmin`, `commanderLevel > 1` on create).
6. Progression updates (`stage`, `wave`, `commanderLevel`) require `request.auth.token.email_verified == true`.
7. Admin privileges require `request.auth.token.email_verified == true` AND either membership in `/admins/{uid}` or the bootstrapped verified admin email.

## Dirty Dozen Payloads (Expected: PERMISSION_DENIED)
1. **Unauthenticated read of `/users/u1`** — missing `request.auth`.
2. **Cross-user PII read** — user `u2` calling `get /users/u1`.
3. **User collection scrape** — any user calling `list /users`.
4. **Shadow field injection on create** — `/users/u1` create payload with extra key `isAdmin: true`.
5. **Identity spoofing on create** — user `u2` creating `/users/u1` or setting `uid: "u1"`.
6. **Fake timestamp on create** — `/users/u1` with client-forged `createdAt` instead of `request.time`.
7. **Orphaned profile without username claim** — creating `/users/u1` without atomically writing `/usernames/{usernameLower}`.
8. **Hijacking taken username** — user `u2` creating/updating `/usernames/taken` owned by `u1`.
9. **Username collection dump** — calling `list /usernames`.
10. **Immutable field tampering** — updating `createdAt`, `uid`, or `email` on `/users/u1`.
11. **Value poisoning** — setting `username` to a 500-char string or invalid locale `language: "xx"`.
12. **Unverified admin spoof** — token with admin email string and `email_verified: false`.
