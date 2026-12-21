# Security Specification — كلين الدمام والخبر

## 1. Data Invariants
- Only authorized Administrators (`fycshf257@gmail.com` with `email_verified == true`, or users with an existing `/admins/{uid}` document registered via atomic one-time bootstrap or by an existing admin) can create, update, or delete articles, manage `/settings/site`, read draft articles, or manage `/admins`.
- Unauthenticated visitors and non-admin signed-in users can only read `published` articles and `/settings/site`.
- Every document write strictly enforces allowed keys (`hasAll` / `hasOnly`), type safety, string length boundaries, safe URL formats (no `javascript:` or `data:`), and server timestamps (`request.time`).
- `ga4MeasurementId`, `googleAdsId`, `googleAdsConversionLabel`, and `googleSiteVerification` must match strict safe patterns to prevent script/HTML injection.
- `authorId` and `createdAt` on articles are immutable after creation and must match `request.auth.uid` and `request.time` on creation.
- `/bootstrap/owner` stores only `{ claimed: true, createdAt }` (zero PII), can be created exactly once atomically alongside the first `/admins/{uid}` record, and can never be updated, deleted, or listed.

## 2. Adversarial Payloads ("Dirty Dozen")
1. Unauthenticated write to `/articles/test-1` -> DENIED
2. Authenticated non-admin write to `/articles/test-1` -> DENIED
3. Authenticated user with spoofed unverified admin email (`email_verified: false`) writing `/settings/site` -> DENIED
4. Non-admin reading draft article `/articles/draft-1` -> DENIED
5. Non-admin listing `/articles` without `status == 'published'` -> DENIED
6. Admin injecting unknown shadow field (`isSuper: true`) into `/articles/a1` -> DENIED
7. Admin creating article with `authorId != request.auth.uid` -> DENIED
8. Admin updating `createdAt` or `authorId` on existing article -> DENIED
9. Admin writing invalid `ga4MeasurementId: "G-123<script>"` into `/settings/site` -> DENIED
10. Admin writing `coverImage: "javascript:alert(1)"` into `/articles/a1` -> DENIED
11. Admin creating article with oversized ID (> 128 chars or special characters) -> DENIED
12. Non-admin attempting self-promotion by writing `/admins/{ownUid}` without atomic `/bootstrap/owner` -> DENIED
13. Second signup trying to overwrite or recreate `/bootstrap/owner` after it exists -> DENIED
14. User trying to delete or update `/bootstrap/owner` -> DENIED
15. Bootstrap caller attempting to create `/admins/{uid}` with a mismatched email -> DENIED
