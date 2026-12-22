# Phase 5 Security Specification (`security_spec.md`)

## 1. Data Invariants
1. Every document across `users`, `incomeDetails`, `deductions`, `taxCalculations`, `taxReports`, and `aiConversations` belongs strictly to a single Firebase Authentication UID (`userId` or `uid`).
2. Users must be authenticated and have a verified email (`request.auth.token.email_verified == true`) for all writes and private reads.
3. No unauthenticated or cross-user read, list, create, update, or delete is permitted anywhere in Firestore.
4. `users/{userId}` forbids `list` queries entirely to prevent user enumeration.
5. `taxCalculations` and `taxReports` are immutable after creation (`allow update: if false;`). Users may create, read, list their own, and delete their own records.
6. Ownership (`userId`, `uid`) and creation timestamps (`createdAt`, `calculationDate`) are immutable and verified against `request.time` on creation and `request.time` on `updatedAt`.
7. Document IDs must match `^[a-zA-Z0-9_\-]+$` with maximum length 128 characters.
8. Every string and list has explicit length bounds; `aiConversations.messages` is capped at 80 entries.
9. Unknown/shadow fields are rejected using `keys().hasOnly(...)` on create and `affectedKeys().hasOnly(...)` on update.

## 2. The "Dirty Dozen" Attack Payloads (All Must Fail with `PERMISSION_DENIED`)
1. Unauthenticated read of `/users/userA`.
2. Unauthenticated write to `/incomeDetails/userA_2025-26`.
3. Cross-user `get` by `userB` on `/incomeDetails/userA_2025-26`.
4. Cross-user `list` query on `/taxCalculations` without `where('userId', '==', uid)`.
5. Identity spoofing: `userB` creates `/taxCalculations/calc1` with `userId: "userA"`.
6. Shadow field injection: `userA` creates `/users/userA` with extra field `isAdmin: true`.
7. Unverified email write: user with `email_verified: false` writes to `/deductions/userC_2025-26`.
8. Document ID poisoning: creating `/taxReports/${"a".repeat(200)}`.
9. Value poisoning: updating `/aiConversations/conv1` with `conversationTitle` of length > 100 or non-string.
10. Timestamp forgery: creating `/taxReports/rep1` with a client-fabricated past `createdAt`.
11. Mutating immutable history: updating `/taxCalculations/calc1` even as its owner.
12. Ownership tampering: updating `/aiConversations/conv1` to change `userId` to `userB`.

## 3. Red Team Audit Summary
- **Master Gate / Ownership**: All 6 collections enforce strict owner UID equality on `get`, `list`, `create`, `update`, and `delete`.
- **PII Isolation**: `/users/{userId}` blocks `list` and limits `get` strictly to `isOwner(userId)`.
- **Temporal Integrity**: `createdAt`, `updatedAt`, and `calculationDate` enforce `== request.time` on creation/update.
- **No Shadow Writes**: Every `create` enforces `hasAll` + `hasOnly`; every `update` uses `isValid*` wrapper plus `affectedKeys().hasOnly(...)`.
- **No Unbounded Lists**: `aiConversations.messages` enforces `size() <= 80` and validates element 0 is a map when non-empty.
