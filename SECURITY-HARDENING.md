# Clearcutt security hardening

This is a separate security workstream. It does not authorize production deployment, D1 migrations, secret rotation, or changes to the public UI. Keep image processing browser-side and preserve existing site performance.

## System boundary

The public application performs image background removal in the visitor's browser. The Worker and D1 database handle Google-authenticated account identity, membership, payment verification, reviews, login-session reporting and administrative review operations. The payment provider handles card details. A future CRM must be treated as a separate sensitive data domain; no CRM data model or CRM API is assumed to exist today.

## Work already present in the repository

- Firebase ID tokens are cryptographically verified (RS256, issuer, audience, expiry and signed claims) before protected API access.
- User-owned records are queried using the UID derived from the verified token, not a request parameter.
- Payment order creation uses a server-side price; payment verification checks provider-side order/payment state and signatures.
- Razorpay webhook requests are checked against the raw request-body HMAC and duplicate event IDs are recorded.
- JSON and webhook request bodies have streaming byte limits.
- Review output omits account identity and public rendering uses text nodes rather than HTML injection.
- Request logs are constrained to a fixed route label, request ID, status and outcome.
- Login-session reporting is limited to verified sessions first observed by Clearcutt and has a 30-day reporting/retention window.
- Pull-request CI performs dependency auditing, type checking, unit tests, build verification and a Worker dry-run. Deployment has a separate least-privileged job.
- Weekly Dependabot checks are configured for npm dependencies and GitHub Actions.
- A weekly CodeQL JavaScript/TypeScript workflow and a weekly full CI verification run are scheduled for Monday at 08:00 India time; both also run on the relevant code changes.

## Verified GitHub repository controls (8 December 2026)

The owner account's repository settings were inspected and the following changes were saved:

- An active ruleset applies only to `refs/heads/main`; there is no bypass actor.
- Direct updates through non-PR commits are blocked by the pull-request requirement; force-pushes and deletion are blocked.
- Required status checks: `verify` and `Analyze JavaScript and TypeScript`.
- Required approving reviews: 0, deliberately, because this repository is currently solo-maintained and the owner cannot approve their own pull request. Conversation resolution is required before merge.
- Private vulnerability reporting is enabled.
- Dependency Graph, Dependabot Alerts, Dependabot Security Updates and Grouped Security Updates are enabled. Automatic dependency submission remains disabled.
- Secret scanning and push protection were already enabled and remain enabled.
- CodeQL code scanning was already configured; the new workflow adds a pinned JavaScript/TypeScript analysis job and schedules it weekly.

These controls were rechecked through the GitHub repository settings UI and the active ruleset was read back through the GitHub API. Branch protection is not a substitute for a security review of each change.

## Changes in this hardening branch

- Review queue access and review moderation now require a configured review-admin UID, a verified email claim, and a sign-in within the last 10 minutes. The account's own review remains accessible to the account owner.
- The same fresh-admin check is shared with the security-report admin route; future-dated authentication timestamps are rejected.
- Worker rate-limit bindings are configured for:
  - API source-IP traffic: 1,200 requests per 60 seconds per known route label (a coarse ceiling that reduces shared-network false positives).
  - Authenticated user traffic: 60 requests per 60 seconds per user and route.
  - Privileged admin traffic: 12 requests per 60 seconds per user and route.
- Automated tests cover IP/user throttling and reject stale or unverified review administrators.

Cloudflare Worker rate-limit counters are approximate and are maintained separately per Cloudflare location; traffic may temporarily exceed the configured threshold. These bindings are an application-level abuse control, not a strict global quota. Keep edge WAF/rate-limiting rules as a separate layer.

## Work still requiring connected infrastructure access

These items are not marked complete until verified against the real account and production/staging environment.

1. **Cloudflare edge and hosting**
   - Confirm the API Worker, zone and routes actually used by the production site.
   - Confirm the selected rate-limit namespace IDs are unused and unique in the Cloudflare account before deployment.
   - Configure and test WAF/rate-limiting rules for API routes, including public reviews and the signed Razorpay webhook.
   - Read actual live response headers. GitHub Pages does not guarantee that the repository's `public/_headers` file is applied.
   - Add/validate HTTP security headers at the serving edge or host: HSTS after confirming all affected hostnames are HTTPS-ready; content-type protection, referrer policy, permissions policy and frame restrictions. Evaluate CSP as an HTTP response header (including `frame-ancestors 'none'`) before enforcing a stricter policy.
   - Inspect Worker variables and secret *names* without exposing secret values. Confirm production and staging secrets are separate.
   - Confirm D1 database IDs, backup/PITR availability, migration state and a successful restore procedure before any production migration.

2. **Firebase / Google identity**
   - Read-only Firebase Console review (8 December 2026): Google sign-in is enabled and `clearcutt.in` is an authorised domain. App Check is not registered or enforced for the web app. The project is on the Spark plan.
   - The browser Firebase API key is client configuration, not a private service-account secret. Its application/API restrictions must be checked and configured in Google Cloud Console (APIs & Services → Credentials), not assumed from Firebase Authentication settings. Allow only Clearcutt production hosts and the exact development hosts still in use, and only APIs the client actually calls.
   - App Check can protect this custom Cloudflare Worker: register an appropriate web attestation provider, send the App Check token in the `X-Firebase-AppCheck` header, and verify its RS256 token server-side. Enforce only after client integration and staging tests. App Check is abuse resistance, not a replacement for user authentication or authorization.
   - The current Worker verifies Firebase ID token signatures and expiry but does not check revocation. Firebase's Identity Toolkit `accounts:lookup` response exposes `validSince`; the Worker can compare that revocation boundary with the signed token's `auth_time`, or use the Firebase Admin SDK's revocation-aware verification. The Firebase Console does not offer a simple toggle for this. The extra lookup adds latency and depends on Firebase Auth availability, so implement with caching, quotas and fail-closed behavior designed and tested before rollout.

3. **Monitoring and recovery**
   - Verify Cloudflare log capture, Worker error alerts, WAF events and D1 health from the dashboard.
   - Define alerts for repeated 401/403/429/5xx responses, unusual order creation, webhook failures, admin actions, and unexpected data exports.
   - Document incident contacts, credential rotation order, access suspension, backup restoration and customer notification steps.
   - Avoid retaining image bytes, tokens, payment secrets, raw request bodies or unnecessary personal data in logs.

4. **Future CRM**
   - Before creating CRM tables or endpoints, define roles and per-operation permissions (read, create, update, delete and export), record ownership, team/tenant isolation, and audit events.
   - Derive tenant and user identity only from the verified session. Never trust client-supplied role, UID, tenant ID or ownership fields.
   - Add cross-user and cross-tenant authorization tests for every route before storing real customer/business data.
   - Keep CRM data in a separately scoped service/schema where practical; do not expose it through existing membership or review APIs.

5. **Independent assessment**
   - Run a scoped penetration test and adversarial input/decoder tests after infrastructure controls are enabled.
   - Fix all critical/high findings, then retest. Passing CI is not equivalent to a penetration test.

## Execution schedule and release gates

| Order | Work | Release gate |
|---|---|---|
| 1 | Repository controls: fresh admin authorization, API rate-limit code, tests, dependency-update schedule | CI green; review the pull request; do not merge on a failing or skipped security test |
| 2 | Cloudflare staging: verify namespace IDs, bind rate limiters, add edge rules, check headers and logs | Staging endpoint returns expected 401/403/429 behavior; no production resources touched |
| 3 | Firebase staging checks: authorised domains, API-key restrictions, App Check feasibility and revocation design | Google sign-in and checkout still work; no lockout of legitimate users |
| 4 | D1 recovery and production configuration review | Backup/restore is verified; exact production Worker and DB are confirmed |
| 5 | Production rollout | Deploy only after staging evidence and an explicit release decision; smoke-test auth, reviews, payments, webhook and account isolation |
| 6 | Monitoring, incident exercise and external security assessment | Critical/high findings resolved and verified |
| 7 | CRM security design | RBAC/ownership/tenant-isolation tests approved before the first customer record is stored |

## Non-negotiable CRM gate

No private CRM record may be returned or changed unless the server verifies the caller, checks the required action permission, and proves record ownership or tenant membership on the server. Listing an endpoint or knowing its URL must never be enough to obtain data.
