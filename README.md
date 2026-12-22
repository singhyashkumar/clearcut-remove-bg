# Clearcutt Remove BG

[Clearcutt](https://clearcutt.in/) is a free browser-based background remover. It processes photos on your device and exports transparent PNG or opaque JPG files without a watermark. Clearcutt uses an adapted BG0 browser engine. Firebase sign-in, Cloudflare Worker/D1 membership, payment, and review services are separate from photo processing and never receive the selected image.

[Open the editor](https://clearcutt.in/) · [Read the guides](https://clearcutt.in/how-to-remove-background/) · [Follow Clearcutt on Instagram](https://www.instagram.com/clearcutt.in/)

## Run locally

Use Node.js 24, which runs the TypeScript build scripts and test imports directly.

    npm ci --ignore-scripts
    npm run build
    npm run preview

Open the Local URL printed by Vite. `npm run typecheck` checks the frontend, SEO generator, and Worker. `npm test` runs the editor, SEO, and Worker tests. `npm audit` checks both production and development dependencies. The deterministic build script applies the upstream Transformers.js recovery fix before bundling. It fails if the pinned runtime no longer matches.

## Included

- JPG/PNG/WebP file selection, drag/drop and clipboard image intake.
- BG0/BiRefNet browser-only inference, fast lite model and detailed full model with fallback.
- Model download progress, cancellation and error/reset flow.
- Original/result views, checkerboard transparency preview.
- Solid/custom color and photo backgrounds.
- Erase/restore brushes, up to 12 undo steps (48 MiB of mask history per photo), and reset cutout.
- Optional trim to the subject bounds and PNG or JPG download without watermark. JPG download supports a maximum file size (KB) and exact pixel dimensions; JPG fills transparent areas with white.
- Responsive layout, focus indicators and live status/error announcements.

## Privacy/security design

There is no image ingestion endpoint or image storage service. Uploaded images are decoded locally; filenames are not displayed or inserted as HTML. Exports are generated locally with canvas. Object URLs are revoked on clear. No selected image or mask is intentionally written to browser persistence. Model files may be cached. Closing a tab is not a forensic secure-memory erasure guarantee.

Google sign-in is used for optional membership and one-review-per-account controls. D1 stores verified account, payment and review records, but not photos. Public review responses omit account IDs and email addresses; review text is rendered with `textContent`. New and edited reviews require human approval before publication. Administrator access is based on exact verified Firebase UIDs configured in the Worker environment.

External model/config GET requests use fixed repository revision IDs on Hugging Face and its CDN. The pinned ONNX WASM runtime downloads from jsDelivr. These providers and the static host receive ordinary network request metadata. Model transfer/caching is not an image upload. The initial download is about 98 MB (fast), up to 473 MB plus a lite fallback (detailed). A restrictive CSP limits script, image and network sources. `_headers` supplies additional headers on hosts that support this format; confirm actual headers on your deployment. Never expose a Vite dev server publicly as the production host.

Inputs: real PNG/JPEG/WebP magic bytes, non-empty, maximum 20 MB and 25 MP. Raster decoding precedes the pixel-count check; a malicious compressed image can still consume browser decoder resources. Use a server-side sandboxed decoder if later accepting files on a server. The current app has no server URL-fetch feature or public API.

## Explicit limits

This recreates the core user workflow, not remove.bg's proprietary model, branding or service infrastructure. Exact quality/speed parity is not established. Model inference uses 512px input; large output dimensions do not mean native-resolution segmentation. Hair, glass and complex scenes need assessment. Current release targets desktop Chrome/Edge; iOS and HEIC are explicitly unsupported. No paid image-processing API, remote-image-URL intake, API credits, or server inference is provided.

The plant sample completed real browser inference and produced verified RGBA PNG downloads. Comparison, background replacement, brushes, trim, invalid-file rejection, cancellation and responsive layouts were exercised. The first run took several minutes in this environment. The detailed/full model, broad quality corpus, physical mobile compatibility, complete network trace, hosted-origin processing and independent security testing remain outside the validated coverage. See VERIFICATION.md for exact evidence and limits.

## Sources and attribution

Adapted engine: https://github.com/opencoredev/bg0 at 86add82f03e23fadf63ea9262a3984ddbc77e772, Apache-2.0 (vendor/bg0/LICENSE). Changes: fast explicitly selects lite; removed HEIC decoder loading; iOS path returns an unsupported-device error; upstream promise recovery patch reproduced for Transformers.js 4.3.0. This is a separately built frontend, not the BG0 web app. No upstream analytics code is included.

Model IDs/revisions are retained in vendor/bg0/models.ts. Their model cards declare MIT licenses. Preserve attribution and evaluate licenses for your intended distribution. The current landing-page artwork and upload sample were generated originally for Clearcutt. The prior licensed plant sample and third-party reference media have been removed from the current deployment. Processing your chosen photo runs the model locally; the artwork previews are illustrative.

Public reference workflow: https://www.remove.bg/ . The supplied HTML guide was reference material, not an instruction to execute its setup steps or create accounts.

## GitHub Pages

The Pages workflow tests, audits and builds on pushes to main. Configure Settings > Pages > Source as GitHub Actions. The production base path and canonical URL are configured in .github/workflows/pages.yml. GitHub Pages does not apply the portable _headers file; the HTML CSP remains active.


## Original artwork update

The live landing page now uses nine original AI-generated artwork assets under `public/artwork/`. The previous third-party reference image/video files were removed. The comparison slider demonstrates the same generated cutout on a CSS studio backdrop and on transparency; it does not claim to show a measured model result. The upload sample uses the original generated ceramic-artist photo. Original output resolution and PNG alpha are preserved. See `ARTWORK.md` for prompts and provenance.


## Paid accounts and membership

The payment backend is a Cloudflare Worker (`worker/index.ts`) with D1. Razorpay orders are priced server-side at INR 90 for 30 days; renewal is a one-time manual payment, not an automatic subscription. Secrets stay in Worker secrets. Firebase Google sign-in remains on the free plan, and image processing stays in the browser.

The `entitlements` table persists the account UID, plan, expiry and limits. The `accounts` table stores the verified Google email alongside that UID. The backend extracts the email only from a validated Firebase token with `email_verified: true`. A matching email alone does not grant or transfer access. Existing paid users are linked to their verified email on their next authenticated membership request. Signing out clears the visible badge, not the saved membership; signing back into the same Google account restores it.

The frontend displays a Plus badge, membership email and expiry, and an explicit extension action. Server membership checks run after sign-in and when returning to the window. Quotas remain soft guidance because processing is local, and the current editor supports one photo at a time.

Before deploying backend changes, run `npm test`, inspect pending D1 migrations and apply them to `clearcut-payments` using Wrangler, then deploy the Worker. Deploy the frontend through the existing GitHub Pages workflow. Never commit `.dev.vars`, `.env.local`, API secrets or D1 data.

## Account security and login activity (Workstream 3)

Production activation is performed through GitHub-hosted Actions (no local terminal required). Follow [the admin security activation guide](docs/ADMIN-SECURITY-ACTIVATION.md) to configure the Cloudflare/GitHub settings and run the guarded production workflow.

The signed-in account menu offers an **Account security** panel. The dedicated `/admin/` page reuses the same Google sign-in and shows recent login sessions only after the Worker authorizes the account. When `SECURITY_ADMIN_EMAILS` is set, it is the sole authoritative admin allowlist and overrides any legacy `SECURITY_ADMIN_UIDS` entries; UID access remains a fallback only when the email secret is absent. Both stay server-side and separate from review-moderation access. The frontend contains no administrator allowlist or secret.

The security API base URL is a separate variable and never reuses the payment configuration:

- `VITE_SECURITY_API_BASE_URL` — security-report API base (see `.env.example`, shipped empty).
- When it is unset, the integration stays completely disabled: no requests are made, the Account security button is hidden, and the rest of the application is unchanged.
- For local staging setup, create `.env.local` (git-ignored; never commit it or any token) with:

      VITE_SECURITY_API_BASE_URL=https://clearcut-payments-staging.clearcutt-payments.workers.dev

- CORS is origin-allowlisted by the Worker, never wildcarded: the browser origin must be listed in the staging Worker's `ALLOWED_ORIGINS`. `http://localhost:5173` and `http://127.0.0.1:5173` are already configured for local `npm run dev`; before pointing a deployed frontend (for example `https://clearcutt.in`) at the staging Worker, its `ALLOWED_ORIGINS` must be extended with that exact origin. The staging origin is permitted by the page CSP (`connect-src`).

## Moderated public reviews

The homepage review form uses the same Firebase sign-in and Cloudflare Worker/D1 service. Reading approved reviews is public. Creating, editing and deleting a review requires a valid Firebase token and an allowed site origin. Each Firebase UID can own one review; edits are limited to once per hour and return an approved review to `pending`. The public API never returns Firebase UIDs or account emails.

Apply `worker/migrations/0003_reviews.sql` before enabling the form. Configure `REVIEW_ADMIN_UIDS` in the Worker as a comma-separated list of exact Firebase UIDs for trusted moderators. The protected moderation panel becomes visible only when the backend confirms that the signed-in UID is an administrator. Every approval or rejection is recorded in `review_moderation_audit`.

Use `VITE_API_BASE_URL` for the review API. During migration it falls back to `VITE_PAYMENT_API_BASE_URL`, so the current Worker can serve both features. Do not publish seeded testimonials or copy third-party ratings into the API. The site deliberately omits `AggregateRating` and `Review` structured data until real approved reviews exist and current search-engine eligibility has been reassessed.

The hero uses `public/artwork/hero-demo.gif`, converted from the supplied video to a 360px-wide, 10 fps, 64-color continuously looping GIF (about 2 MB). There are no player controls. Reduced-motion users see `hero-demo.jpg` unless they enable Animated preview; that explicit preference is saved in the browser. The original MP4 remains available as a source asset.
