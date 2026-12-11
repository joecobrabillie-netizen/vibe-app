# VIBE Firestore Security Specification (Phase 0)

## 1. Data Invariants
1. **Strict PII Isolation (Pillar 6):** Public profiles (`/users/{userId}`) NEVER store `email`, `phoneNumber`, or exact `birthDate`. Those sensitive PII fields live exclusively in `/users/{userId}/private/info`, accessible only by the owner (`request.auth.uid == userId`) or a verified admin.
2. **No Self-Assigned Roles (RBAC Integrity):** Client creation on `/users/{userId}` MUST enforce `role == 'member'` and `isSuspended == false`. Only verified admins can alter `role` or `isSuspended`.
3. **Minor Safety Enforcement (15-17 Shield):** If `age < 18` (`ageGroup == '15-17'`), `dmPolicy` MUST be `'restricted_minor'` on creation and on any profile update.
4. **Verified Auth & Authorship Binding:** Every write operation requires `request.auth != null && request.auth.token.email_verified == true`, and `authorId` / `creatorId` / `reporterId` / `uid` / `userId` MUST equal `request.auth.uid`.
5. **Temporal Integrity & Immutability:** `createdAt == request.time` and `updatedAt == request.time` on `create`; `updatedAt == request.time` and immutable `createdAt` + owner UID on `update`.
6. **Zero Blanket List Reads (Pillar 8):** Every `allow list` rule evaluates `resource.data` (e.g. active status, non-suspended, or `reporterId == request.auth.uid`), never bare `allow list: if isSignedIn();`.
7. **Report Confidentiality:** Safety reports (`/reports/{reportId}`) are readable/listable ONLY by the submitting reporter or an admin, and once resolved (`status != 'pending'`), non-admin updates are denied.
8. **Direct Message Privacy:** Private messages (`/directMessages/{messageId}`) are readable/listable ONLY by participants (`request.auth.uid in existing().participants`) or an admin, require `senderId == request.auth.uid` and `senderId != recipientId` on creation, and restrict updates to recipient read-receipts (`read: true`) or sender soft-delete (`status: 'deleted'`).

## 2. The "Dirty Dozen" Adversarial Payloads (Must All Yield `PERMISSION_DENIED`)
1. **Self-Promotion to Admin:** `CREATE /users/{uid}` with `role: 'admin'` -> DENIED (`data.role == 'member'`).
2. **Shadow Field Injection on Profile:** `CREATE /users/{uid}` adding ghost key `isVerified: true` -> DENIED (`data.keys().hasOnly(...)`).
3. **Cross-User PII Snooping:** `GET /users/{otherUid}/private/info` by non-owner non-admin -> DENIED (`isOwner(userId) || isAdmin()`).
4. **Minor Shield Bypass:** `UPDATE /users/{minorUid}` setting `dmPolicy: 'community_members'` when `age < 18` -> DENIED.
5. **Identity Spoofing on Post:** `CREATE /posts/{postId}` with `authorId: 'other_uid'` -> DENIED (`data.authorId == request.auth.uid`).
6. **Oversized Denial-of-Wallet ID:** `CREATE /posts/{1500_char_id}` -> DENIED (`isValidId(postId)` max 128 chars).
7. **Backdated Timestamp Spoofing:** `CREATE /posts/{postId}` with client `createdAt: Timestamp(2020-01-01)` -> DENIED (`createdAt == request.time`).
8. **Unbounded Array Exhaustion:** `UPDATE /users/{uid}` setting `interests` list size = 25 -> DENIED (`interests.size() <= 10`).
9. **Hidden Report Scraping:** `LIST /reports` as normal user without `where('reporterId', '==', uid)` -> DENIED (`existing().reporterId == request.auth.uid || isAdmin()`).
10. **Non-Admin Moderation Tampering:** `UPDATE /reports/{reportId}` setting `status: 'dismissed'` by regular member -> DENIED (`isAdmin()`).
11. **Terminal Report Re-Opening:** `UPDATE /reports/{reportId}` after status is `'resolved_hidden'` by non-admin -> DENIED (`existing().status == 'pending'`).
12. **Audit Log Erasure / Forgery:** `CREATE` or `DELETE /moderationLogs/{logId}` by non-admin -> DENIED (`isAdmin()` create only; `update, delete: if false`).
13. **Eavesdropping / Spoofing Private Messages:** `GET`/`LIST /directMessages` by non-participant or `CREATE` with `senderId != request.auth.uid` or `senderId == recipientId` -> DENIED.
