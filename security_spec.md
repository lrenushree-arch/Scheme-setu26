# Security Specification — SchemeSetu Firestore Rules

## 1. Data Invariants
1. **Default Deny**: No read or write is permitted unless explicitly allowed.
2. **PII Isolation**: `/users/{userId}` and `/feedback/{feedbackId}` contain emails and names. Only the owning user (for their own profile) or verified admins can read `/users/{userId}`; only verified admins can read/list/update/delete `/feedback/{feedbackId}`.
3. **No Self-Assigned Admin**: Users cannot create or edit `/admins/{uid}` or inject a `role` field into `/users/{userId}`.
4. **Bootstrapped Admins**: Only verified email identities matching `renuziva7@gmail.com` or `lrenushree@gmail.com` (`request.auth.token.email_verified == true`) or existing `/admins/{uid}` docs satisfy `isAdmin()`.
5. **Public Feedback Integrity**: Guests and signed-in users may create `/feedback/{feedbackId}` only with `status == 'new'`, `adminNote == ''`, `rating` integer `1..5`, `message` `10..1500` chars, valid optional email format, exact allowlisted keys, and `createdAt == updatedAt == request.time`.
6. **Public Scheme Safety**: `/schemes/{schemeId}` is publicly readable; only admins may create/update/delete, and `link` must start with `http://` or `https://`.
7. **ID & Size Hardening**: Every single-document operation validates `isValidId(id)` (`^[a-zA-Z0-9_\-]+$`, `<= 128` chars), and every string and array has an explicit `.size()` bound.
8. **Immutability & Temporal Integrity**: `createdAt`, `id`, `userId`, and `email` (on user profiles) are immutable on update, and `updatedAt` must equal `request.time`.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Self-Admin Escalation**: Regular user writes `/admins/{uid}` with `{ uid, email, createdAt }` -> DENIED.
2. **Shadow Role Field**: User creates `/users/{uid}` with extra field `role: 'admin'` -> DENIED (`hasOnly`).
3. **Cross-User Profile Read**: User A reads `/users/{userB}` -> DENIED.
4. **Unscoped Users List**: Non-admin calls `list /users` -> DENIED.
5. **Email Spoofing Admin**: Unverified token (`email_verified: false`) with `email: 'renuziva7@gmail.com'` attempts `list /feedback` -> DENIED.
6. **Feedback Status Forgery**: Guest creates feedback with `status: 'resolved'` -> DENIED.
7. **Feedback Admin Note Injection**: Guest creates feedback with `adminNote: 'approved'` -> DENIED.
8. **Feedback Identity Spoofing**: Signed-in User A creates feedback with `userId: 'userB'` -> DENIED.
9. **Oversized Feedback Message**: Guest sends 2,000-character message -> DENIED.
10. **Bad Scheme URL (XSS)**: Admin attempts to create scheme with `link: 'javascript:alert(1)'` -> DENIED.
11. **Value Poisoning on Update**: Admin updates feedback `rating` to `'five'` or `status` to `'unknown'` -> DENIED (`isValidFeedbackUpdate` + `affectedKeys().hasOnly`).
12. **Path ID Poisoning**: User creates document with 500-char or slash-containing ID -> DENIED (`isValidId`).
