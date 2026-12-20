# Cloud Database & Player Save System (Stage 08)

This document describes the Firestore architecture, security boundaries, migration pipeline, external configuration, and billing considerations for **IVYADVENTURE: Dark Idle Legends**.

## Provisioned Firebase Project
- **Project ID:** `atomic-venture-343819`
- **Firestore Database ID:** `ai-studio-ivyadventuredark-61d1e9c8-0ad6-4f48-ad83-92c0536ab12a`
- **Authentication Providers:** Email/Password (must be enabled manually in Firebase Console → Authentication → Sign-in method)

## Collection Layout (Player Data vs. Static Game Definitions)

| Path | Access (Client) | Purpose |
| --- | --- | --- |
| `/users/{userId}` | Owner `get` only (`list` blocked) | Private profile & PII (email, username, avatar, language, commander level, stage/wave). |
| `/usernames/{usernameLower}` | Public `get` only (`list` blocked) | Atomic uniqueness reservation ensuring unique usernames across accounts. |
| `/players/{userId}/saves/core` | Owner `get`/`create`/`update` (`delete` admin only) | Versioned player save (`schemaVersion: 2`, `revision` optimistic concurrency, `checksum`, `language`, `settings`, `formation`, `activeBiome`, `regionProgress`). |
| `/players/{userId}/idle_clock/state` | Owner `get`/`create`/`update` (`delete` admin only) | Server-timestamp anchor (`request.time` enforced) measuring offline duration and preventing browser clock spoofing or duplicate claims (< 60s cooldown). |
| `/players/{userId}/vault/state` | Owner `get` only (**client writes denied**) | Server-authoritative player state: `commanderLevel`, `currencies`, `heroCollection`, `heroLevels`, `inventory`, `equipment`, `forge`, `quests`, `achievements`, `dungeons`, `pets`, `events`, `guild`, `claimedRewardIds`. |
| `/players/{userId}/reward_claims/{claimId}` | Owner `get`/`list` (**client writes denied**) | Immutable idempotency ledger keyed by deterministic `claimId` preventing duplicate rewards. |
| `/game_definitions/{definitionId}` | Public `get`/`list`, admin write only | Permanent static game definitions strictly separated from player-owned data. |
| `/admins/{adminUid}` | Owner/admin `get`, **no client writes** | Trusted administrator markers managed outside client SDKs. |

## Security Guarantees
- **Never trust client-submitted currency or inventory changes:** `vault/state` and `reward_claims/{claimId}` deny all client writes in `firestore.rules`. Only trusted server code (Firebase Cloud Functions or an Admin SDK backend route) can grant rewards, currencies, equipment, hero levels, quest claims, dungeon clears, or guild memberships.
- **Duplicate reward prevention:** Reward handlers must use a Firestore transaction writing `/players/{uid}/reward_claims/{deterministicClaimId}` with `tx.create(...)` so repeating the same claim request fails atomically.
- **Optimistic concurrency & conflict handling:** Every write to `/players/{uid}/saves/core` runs inside `runTransaction` and requires `incoming().revision == existing().revision + 1` in `firestore.rules`. If two browser sessions edit concurrently, the stale write is rejected and the player chooses **Keep Cloud Save** or **Keep Local & Merge Regions**.
- **No silent overwrites:** `validateCoreSaveData()` rejects empty, missing, malformed, or out-of-range payloads before any cloud write or restore. `regionProgress` merges monotonically so highest stage/wave checkpoints never regress.
- **Confirmed saves only:** The UI displays `Cloud Saved` and updates the timestamp only after Firestore confirms the transaction commit.

## Migrations & Versioning
- Schema version is currently **`v2`** (`src/modules/database/schemaVersion.ts`).
- Ordered migrations live in `src/modules/database/migrations.ts`:
  - `v0 → v1`: Initial settings, heroes, and inventory envelope.
  - `v1 → v2`: Adds `revision`, `activeBiome`, `formation`, `regionProgress`, `currencies`, `heroCollection`, `heroLevels`, `equipment`, `forge`, `quests`, `achievements`, `dungeons`, `pets`, `events`, `guild`, and `claimedRewardIds`.
- Both local guest storage (`localStorage`) and cloud save docs run through `runPendingMigrations()`.

## External Service Setup Required
1. **Enable Email/Password Auth:**
   - Open `https://console.firebase.google.com/project/atomic-venture-343819/authentication/providers`
   - Enable **Email/Password** and click **Save**.
2. **Deploy Composite Indexes (optional CLI step for future leaderboard/ledger queries):**
   - `firebase deploy --only firestore:indexes` using `/firestore.indexes.json`.
3. **Future Server-Authoritative Reward / Economy Backend:**
   - To mutate `/players/{uid}/vault/state` or write `/players/{uid}/reward_claims/{claimId}` (loot drops, forge crafting, quest/achievement claims, dungeon clears, guild operations), deploy either:
     - **Firebase Cloud Functions (2nd gen)** using `firebase-admin`, verifying `context.auth.uid` and `email_verified`, OR
     - **Authenticated Express API routes** using `firebase-admin` verifying Firebase ID tokens from `Authorization: Bearer <token>`.
   - Never ship Firebase Admin service-account credentials or secret keys to client code.

## Billing Requirements (Spark vs. Blaze)
- **Firebase Authentication (Email/Password):** Free tier covers standard email/password auth, verification emails, and password resets for small-to-medium player bases.
- **Cloud Firestore:** Covered under the **Spark (free) plan** up to daily read/write/storage quotas (50K reads / 20K writes / 20K deletes per day, 1 GiB storage). Note that excessive autosaves increase write usage — this app debounces autosaves (1.8s) and skips redundant writes using an FNV-1a checksum.
- **Firebase Cloud Functions (if added for server-validated rewards):** Requires upgrading the Firebase project to the **Blaze (pay-as-you-go)** plan (still includes 2M free invocations/month before billing starts).
- **Recommended Safeguards:** Configure a GCP budget alert and monitor Firestore read/write counts in the Firebase Console before public launch.
