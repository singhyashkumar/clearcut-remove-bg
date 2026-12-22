# Clearcutt admin access and security policy

Status: initial administrator dashboard. The dashboard is served at `/admin/` and is not included in the public sitemap.

## Who can enter

- The production Worker accepts an exact verified-email allowlist in the server-side secret `SECURITY_ADMIN_EMAILS`. Once set, this email allowlist takes precedence and disables any legacy `SECURITY_ADMIN_UIDS` entries; the UID allowlist is used only when the email secret is absent.
- The initial allowlist must contain only the owner-approved Google account. Do not put an email or Firebase UID in source code, HTML, JavaScript, a Vite variable, GitHub Pages artifact, or a public Worker variable.
- Every privileged request must carry a valid Firebase ID token for the `clearcut-remove-bg` project. The Worker verifies the RS256 signature, issuer, audience, expiry, and authentication time itself.
- The token must contain `email_verified: true`; the exact allowlisted email is compared case-insensitively. A substring, display name, client-supplied email, browser flag, or knowledge of `/admin/` never grants access.
- The original Google sign-in must be no more than 10 minutes old. After that, the owner signs out and signs in again. Token refresh alone does not refresh Firebase's `auth_time`.
- The allowlist defaults to deny. A missing secret, unverified email, invalid token, old sign-in, or non-allowlisted account receives no admin data. The privileged Worker route remains rate-limited.

## What the first dashboard records

The existing login-session ledger records one row per Firebase `(uid, auth_time)` pair. The new migration adds the verified email and signed Google profile name when the Firebase ID token supplies them. The backend never trusts a request-body identity for these fields.

- Displayed fields: Google profile name (when provided), verified Google email, authenticated time, and first time the service observed that session.
- Window: reports include the last 30 days and at most the latest 200 session rows. Daily cleanup removes expired rows; because cleanup runs once a day, expired rows may remain physically stored for up to about 24 additional hours but are not returned.
- Older rows created before the identity migration may show “Name unavailable” or “Not recorded for this session”; they are not fabricated or backfilled from browser claims.
- No IP address, browser user-agent, device fingerprint, location, image, mask, token, or request body is stored in the login-session table or included in request logs.
- A row means a verified Firebase session was first observed by Clearcutt. It is not a device inventory and cannot guarantee that every Google authentication event was recorded.

The login history is operational account-security data. The public Privacy Policy describes the added fields and retention period.

## Panel implementation rules

- The `/admin/` HTML route is public static content, marked `noindex,nofollow`; it contains no data or privilege. All data comes from the protected Worker endpoint.
- The browser renders data only after HTTP 200. HTTP 401/403 and service errors never fall back to cached or locally stored administrator data.
- The page uses the site's existing Firebase Google sign-in. It contains no password login, client-side allowlist, API key, admin UID, or secret.
- User data is written with DOM `textContent`, not HTML injection. Fetches use `cache: no-store` and are aborted when the signed-in account changes.
- The initial release is read-only. It does not offer deletion, account-role changes, payments, review moderation, or arbitrary database actions.

## Rollout and owner operations

1. Back up the production D1 database before applying any new migration.
2. Apply only the repository's pending migrations to the production database bound by `wrangler.jsonc`; review the target database name before confirming.
3. Set `SECURITY_ADMIN_EMAILS` as a Cloudflare Worker secret (not a plain variable) and enter the approved email at Wrangler's hidden prompt.
4. Deploy the Worker, then configure the GitHub Actions repository variable `VITE_SECURITY_API_BASE_URL` to the production Worker origin. This is a public URL, not a secret.
5. Deploy the Pages frontend and test with the owner account and a second non-admin Google account. The owner must receive HTTP 200; the second account must receive HTTP 403 and must never see login rows.
6. If the owner account is compromised, remove it from `SECURITY_ADMIN_EMAILS` (or replace the secret with a different allowlist), revoke the account's Firebase sessions through the appropriate Firebase Admin process, and review Cloudflare Worker logs using request IDs. Never copy bearer tokens into a bug report.

## Initial scope and next work

The first panel is deliberately limited to verified login history. Traffic/unique visitors, page analytics, Search Console performance, AdSense earnings, payment reconciliation, and review moderation are separate capabilities with separate permissions and privacy decisions. They should be added only after their source APIs, retention, and access controls are defined.
