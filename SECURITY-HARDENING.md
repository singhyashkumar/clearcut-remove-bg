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

## Verified Cloudflare infrastructure review (8 December 2026)

The connected Cloudflare account was inspected read-only. No Worker deployment, DNS change, WAF rule, response-header rule, secret rotation or D1 mutation was performed.

- Account/zone: `clearcutt.in`, Free plan, account ID `09381bf1665f3499a6d51f83ba19aba8`.
- DNS: the four apex A records point to GitHub Pages addresses and are proxied; `www` is a proxied CNAME to `singhyashkumar.github.io`. Google and GitHub Pages verification TXT records are DNS-only.
- SSL/TLS: Full mode; Automatic mode enabled. HSTS has not been enabled through Cloudflare.
- Zone security: Cloudflare default managed protections are active; no custom WAF rules, zone rate-limit rules or Response Header Transform Rules were present at inspection time.
- Production Worker `clearcut-payments`: bound to production D1 `4e0a230f-2698-4f5f-b721-e0473c40021f`. Environment variable names observed: `ALLOWED_ORIGINS`, `FIREBASE_PROJECT_ID`, `PAYMENT_MODE`, `PLAN_AMOUNT_PAISE`, `REVIEW_ADMIN_UIDS`. Secret names observed: `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`. The review-admin UID allowlist appears as a normal Worker variable rather than a Secret; migrate it to a Worker secret without exposing or changing its value.
- Staging Worker `clearcut-payments-staging`: latest observed deployment version `b6e5cdc2`, deployed 23 November 2026. It is bound to staging D1 `160e532c-3c46-4193-a9e3-84f80a5db239`. Environment variable names observed: `ALLOWED_ORIGINS`, `FIREBASE_PROJECT_ID`, `PAYMENT_MODE`, `PLAN_AMOUNT_PAISE`; secret name observed: `SECURITY_ADMIN_UIDS`. No Razorpay test-secret names or `REVIEW_ADMIN_UIDS` were visible in the inspected staging configuration. Workers Logs are enabled; Workers Traces are disabled.
- The production `SECURITY_ADMIN_UIDS` secret was not present in the inspected production secret-name list. The admin login/security-report endpoint therefore appears to fail closed there until that separate allowlist is configured. Staging does have a secret with that name, but its value was not viewed. `SECURITY_ADMIN_UIDS` and `REVIEW_ADMIN_UIDS` serve different admin routes and must not be substituted for each other.
- Staging D1: Asia Pacific region; migrations `0001_payments.sql` through `0004_login_sessions.sql` are all applied, and no pending migration was listed. Time Travel/PITR is active with a 7-day restore window. Production D1 Time Travel/PITR was also active with a 7-day restore window.
- No business/customer rows were queried. Staging D1 inspection was limited to table names and `d1_migrations` metadata.

### Rate Limiting API namespace clarification

Cloudflare Worker Rate Limiting bindings use a developer-defined positive integer `namespace_id` that must be unique within the Cloudflare account. These are not KV namespaces, do not require pre-creation, and are not shown in the Worker dashboard bindings list. The repository uses separate values for production (`60120801`, `60120802`, `60120803`) and staging (`60120811`, `60120812`, `60120813`). The production and staging configurations passed Wrangler dry-run in CI. The dashboard's failure to list these IDs is expected and is not evidence that they are invalid. They remain configured in source but are not yet deployed to either Worker. Rate-limit counters remain approximate and per Cloudflare location, not a strict global quota.

### Remaining Cloudflare actions

1. Deploy the hardening branch to the staging Worker only, using a narrowly scoped Cloudflare API token or approved staging deployment workflow. Do not use the production config or production credentials.
2. Add only Razorpay TEST-mode credentials to staging if checkout/webhook tests are required. Configure a staging review-admin allowlist separately from `SECURITY_ADMIN_UIDS` if moderation tests are required; the two allowlists serve different routes. Never copy production secrets to staging.
3. Verify staging 401/403/429 behavior, public review access, webhook rejection/acceptance with test signatures, session-report isolation and fresh-admin enforcement. Confirm logs do not contain tokens, request bodies, IPs or personal data.
4. Inspect the actual public response headers. The repository's `public/_headers` declares `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy` and `X-Frame-Options`, but GitHub Pages does not guarantee applying that file. Add Cloudflare response-header rules only after confirming the exact live response behavior and rule matching. HSTS should remain off until every affected hostname is verified HTTPS-ready; do not blindly add `includeSubDomains`.
5. Assess zone-level WAF and rate limiting separately from Worker bindings. Zone rules only protect traffic that traverses the proxied zone; verify which API hostname the production build actually uses before designing a rule for payment, review or webhook paths.
6. Keep production Worker/D1 untouched until staging evidence and a separate explicit release decision are recorded.

A guarded deployment workflow has been added at `.github/workflows/deploy-staging.yml`. It is manual-only, runs only from `main`, requires the `confirm_staging_deploy` boolean to be checked, runs typecheck/tests and a staging-config Wrangler dry-run, then deploys only `wrangler.staging.jsonc`. It does not run D1 migrations. Before it can run, add an account-owned Cloudflare API token as the GitHub Actions secret `CLOUDFLARE_API_TOKEN`. The verified non-secret account ID is pinned in the workflow. The token should have Workers Editor access limited to the existing `clearcut-payments-staging` Worker; it does not need DNS, Workers Routes, KV/R2, or D1 write permissions for this deployment. The workflow is not available to dispatch until this PR is merged to `main`, and no deployment is triggered by merging or by ordinary pushes.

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

## No-paid-tool execution path

The remaining rollout does not require TinyFish Agent, TinyBrowser, TinyMonitor or another paid browser-automation service. Use the existing GitHub integration and GitHub Actions for repository work and CI. Public documentation can be checked with ordinary web search/fetch. Authenticated Cloudflare and Google Console settings can be completed manually by the account owner, with no credential values shared in chat.

### Staging deployment credential

1. In Cloudflare, create an account-owned API token for CI/CD. Scope it to the existing `clearcut-payments-staging` Worker only and assign the current `Editor` role at the individual-Worker scope (older UI wording may show Workers Editor). Do not grant product-wide access, DNS, Zone Workers Routes, D1 write, KV, R2, or account-admin access. The existing staging Worker uses `workers_dev` and this workflow does not change routes or custom domains. Cloudflare's current role guidance: https://developers.cloudflare.com/workers/authorization/workers/
2. In GitHub, open Settings → Secrets and variables → Actions → Secrets → New repository secret. Add the token as `CLOUDFLARE_API_TOKEN`. Never put it in a commit, issue, pull-request comment, environment variable file, or chat. GitHub's instructions: https://docs.github.com/en/actions/how-tos/write-workflows/choose-what-workflows-do/use-secrets
3. The guarded workflow `.github/workflows/deploy-staging.yml` is manual-only, requires the `confirm_staging_deploy` input, and deploys only `wrangler.staging.jsonc`. GitHub requires a `workflow_dispatch` workflow to exist on the default branch before it can be dispatched; therefore this workflow becomes available after its PR is merged. The website Pages workflow also runs on a merge to `main`, so merging is a separate release action and must not be done implicitly.
4. After the workflow is available on `main`, dispatch it from Actions → Deploy Clearcutt Worker to staging, select `main`, and explicitly check the staging confirmation. Confirm the deployed Worker version before integration tests.

### Manual-only console settings

- Cloudflare: move production `REVIEW_ADMIN_UIDS` from a plain variable to a Worker secret without displaying or changing the value; configure the production `SECURITY_ADMIN_UIDS` secret only for the intended security-report administrators; create separate staging-only `REVIEW_ADMIN_UIDS` and Razorpay TEST secrets if the relevant flows are to be tested. Do not copy production Razorpay or UID values to staging.
- Firebase / Google Cloud: inspect the browser API key's HTTP-referrer and API restrictions in APIs & Services → Credentials. Do not restrict it until the actual production and local development origins and all Firebase APIs used by the client are confirmed. The key is browser configuration, not a service-account credential, but should still be restricted.
- Firebase App Check: register the web app and choose a supported attestation provider before adding client token forwarding and Worker-side verification. Firebase's current web guidance recommends reCAPTCHA Enterprise for new integrations; it also documents the reCAPTCHA v3 provider. Confirm the provider's quotas/pricing and monitor legitimate traffic before enforcement. Never enable enforcement before the production client sends verified App Check tokens.
- Cloudflare WAF and response headers: inspect the actual API hostname first. A zone-level rule for `clearcutt.in` does not automatically protect a Worker reached directly through a `workers.dev` hostname. Apply only rules that match confirmed proxied traffic, preserve Razorpay webhook handling, and verify live response headers before adding HSTS or a restrictive CSP.
- No production Worker deployment, D1 migration, secret rotation, WAF change or header-rule change is authorized by the staging workflow.

### AdSense loader and nonce-based CSP rollout

The AdSense publisher loader supplied by the site owner is added once to the `<head>` of every built HTML document. The build walks the output tree after Vite and the SEO generator have written the homepage, all 15 generated guide/landing pages and the 404 page. `npm run verify:dist` checks that each sitemap page has exactly one copy in its head. The loader is the public publisher tag; it is not an API secret and must not be moved into application runtime JavaScript.

The existing application CSPs are static `<meta http-equiv="Content-Security-Policy">` policies. They remain in the repository as origin fallback policies, but they do not provide the per-response nonce AdSense requires. The new `worker/ads-security.ts` edge layer replaces those meta policies only on HTML responses that pass through the Worker and adds a fresh cryptographic nonce to every script element. It sets a matching HTTP CSP response header. It does not modify images, model files, JavaScript bundles, CSS, the payment Worker, D1 or Firebase.

- Staging config: `wrangler.ads-staging.jsonc`, Worker `clearcutt-ads-security-staging`, workers.dev only, with `Content-Security-Policy-Report-Only`. It proxies the public site for testing but does not attach a custom-domain route.
- Production config: `wrangler.ads-production.jsonc`, Worker `clearcutt-ads-security`, with HTML-only routes for the apex and www hostnames. It enforces the nonce policy and is intentionally not part of an automatic deploy workflow.
- The Cloudflare Web Analytics beacon must be checked in the staging browser console under report-only mode. Do not enforce the production policy until the staging inspection confirms that the Analytics beacon, Firebase sign-in, Razorpay checkout and both image-processing modes still work. If Cloudflare injects its Analytics script after the Worker rewrite and that script lacks the response nonce, retain report-only mode until Analytics is integrated with the nonce or an approved alternative is chosen.
- HTML responses are marked `private, no-store` because the generated nonce and CSP header must match on each response. Static assets are unaffected and remain cacheable.

Cloudflare Workers Free currently includes 100,000 requests/day. The production routes match HTML navigation paths only; images, AI models, CSS and JavaScript assets do not invoke this Worker. Monitor actual request volume before increasing route coverage. See Cloudflare's [Workers limits](https://developers.cloudflare.com/workers/platform/limits/), [route proxy model](https://developers.cloudflare.com/workers/configuration/routing/routes/) and Google's [AdSense CSP requirements](https://support.google.com/adsense/answer/16283098).

#### Verified crawler WAF exception

A crawler access exception is separate from the AdSense HTML snippet and separate from CSP. The static AdSense loader is served in each page's `<head>`; Google's verified AdSense crawler must also be able to fetch the public HTML without a Cloudflare challenge. Do not create a rule that trusts a raw `User-Agent` string such as `Mediapartners-Google`, because clients can spoof that header.

After reviewing the Cloudflare Security Events page and only when a verified Google crawler is being challenged, add a **zone-level Custom Rule** for `clearcutt.in` before any custom block/challenge rules:

- Name: `Allow verified crawlers to read public pages`
- Expression:

  ```
  (cf.client.bot and http.request.method in {"GET" "HEAD"} and not starts_with(http.request.uri.path, "/api/"))
  ```

- Action: `Skip`
- Select: `All remaining custom rules`, `All managed rules`, and `All rate limiting rules`. If Super Bot Fight Mode is enabled, skip its rules too. Select `Browser Integrity Check` under Skip products only if Security Events show it is the component challenging a verified crawler.
- Place the rule before any challenge/block rules and keep matching-request logging enabled during validation.

Cloudflare documents `cf.client.bot` as the known-good-bot signal available to all plans and recommends it for search-engine crawler exceptions. This rule is scoped to verified-bot GET/HEAD requests and excludes `/api/`; it does not trust an arbitrary user-agent header. Do not add `Bot Fight Mode` to the skip checklist on the Free plan: Cloudflare documents that custom skip rules cannot skip Bot Fight Mode (they can skip Super Bot Fight Mode). It may be necessary to review Bot Fight Mode separately if Security Events show it is challenging a verified bot.

This is not a global firewall disable. It does not bypass DNS, origin errors, Worker routing, nor browser CSP. It only skips the selected Cloudflare zone security phases for requests that Cloudflare itself recognises as known good bots. The external AdSense JavaScript host `pagead2.googlesyndication.com` is not proxied through the Clearcutt zone, so a Clearcutt WAF rule cannot block or unblock that external script request.

The repository's `robots.txt` now gives both `Mediapartners-Google` (the content/ad crawler) and `Google-Display-Ads-Bot` (the site-verification crawler) explicit `Allow: /` groups, while keeping the same public crawl allowance for all other bots. Google documents both crawlers and says they obey `robots.txt`. A WAF skip rule is only needed if Cloudflare actually challenges or blocks the verified crawler; it is not a substitute for the robots rule or the nonce-based CSP.

#### AdSense staging setup (separate from the payment Worker)

1. After the workflow is merged to `main`, open Cloudflare → Workers & Pages and create a blank Worker named exactly `clearcutt-ads-security-staging`. Creating a new Worker requires broader create permission; creating it manually avoids giving GitHub an account-wide Worker-create token. Do not add a route or custom domain.
2. Create a separate account-owned token scoped with the individual-Worker `Editor` role to the existing `clearcutt-ads-security-staging` Worker only. Save it in GitHub Actions secrets as `CLOUDFLARE_ADS_STAGING_API_TOKEN`. Keep the existing `CLOUDFLARE_API_TOKEN` dedicated to `clearcut-payments-staging`. Never share either token in chat.
3. Run Actions → Deploy Clearcutt AdSense security layer to staging, choose `main`, and check `confirm_staging_deploy`. The workflow performs typecheck/tests and a Wrangler dry-run, then updates only the staging Worker.
4. Open the staging Worker's workers.dev URL and check the homepage and representative generated pages. Confirm each response has a changing nonce in its CSP report-only header, each script tag has the matching nonce, the old CSP meta tag has been removed at the edge, and the AdSense tag appears once in the head. Inspect browser console violations and test Analytics, Firebase sign-in, Razorpay sandbox flow, Standard and Detailed model downloads, editing and export.
5. Production Worker creation and route attachment are separate, manual release actions. A production token must be separately scoped to the production Worker and the `Workers Routes Write` permission for the `clearcutt.in` zone. Do not add route permissions to the staging token. Do not deploy `wrangler.ads-production.jsonc` or attach routes until the staging evidence has been reviewed and the owner explicitly authorises production rollout.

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
