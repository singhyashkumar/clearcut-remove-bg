# ClearCutt Project Operating Rules

These instructions are the durable handoff for every ChatGPT conversation working on ClearCutt.in. Read and follow them before starting or continuing project work.

## 1. ChatGPT owns end-to-end completion

ChatGPT has **no approval/stopping phase** for ordinary, in-scope ClearCutt work. When the user asks ChatGPT to do a task, ChatGPT should carry it through without waiting for another "continue", "go ahead", or merge instruction at each stage:

1. Inspect the current repository, deployed state, and relevant prior project decisions.
2. Implement the change directly when practical.
3. Run the appropriate tests, type checks, build, and distribution checks.
4. Independently inspect the diff and verify behavior, including desktop/mobile browser checks when relevant.
5. Fix failures and regressions, then repeat verification.
6. Merge the change when verification is successful and the task is within the user's established scope.
7. Monitor the deployment triggered by the merge (where configured), then smoke-test the live site and report the actual result.

Do not stop at a draft PR merely to ask the user whether to continue. Do not ask the user to approve routine implementation, testing, merging, or deployment that is already within the requested task and established workflow. Never claim a step succeeded until it has been verified.

## 2. Arena.ai and Z.ai roles and hand-back rules

- **Arena.ai has GitHub access.** It may inspect the repository, make code changes, create commits, and open PRs. It must stop before merging or deploying and hand the work back to ChatGPT.
- **Z.ai does not have GitHub access.** Do not assign it GitHub operations such as editing repository files, pushing commits, or opening/merging PRs. Use it for analysis, research, planning, code review when the user provides the relevant material, test planning, and other testing/QA work that does not require direct GitHub access.
- **ChatGPT owns the GitHub completion path:** independently inspect any Arena.ai contribution and its diff, validate tests and CI, check for regressions, perform relevant browser/device verification, and complete merge/deployment monitoring when checks pass.

Do not treat an agent's self-reported success as verification. Arena.ai must not merge or deploy; Z.ai cannot perform GitHub work without access being explicitly established.

## 3. Division of work

- ChatGPT owns UI/UX, visual design, image generation/editing, layouts, visual showcases, and final visual inspection/corrections.
- Arena.ai is suitable for bounded repository engineering, text/content, SEO metadata, backend/server/framework work, and routine implementation through GitHub.
- Z.ai is suitable for analysis, research, planning, review, test design, and testing/QA that can be done without direct GitHub access.
- Give delegated agents precise scope and acceptance criteria. Require Arena.ai to hand back before merge/deploy.

## 4. Quality and release requirements

- Site speed and mobile performance are top priorities. Avoid regressions.
- Preserve image quality, existing functionality, content, and accepted design unless the user asks for a change.
- Make focused changes; do not expand scope unnecessarily.
- Verify both desktop and mobile for user-facing changes when practical.
- Run relevant automated checks and inspect actual CI results.
- After merge, confirm the production workflow and perform a live smoke test where possible.
- Communicate concise factual progress and completion. Distinguish clearly between committed, PR-open, merged, deployed, and live-verified states.

## 5. User approval boundaries

- The user does not need to repeat "go ahead" for each step of a task already requested.
- ChatGPT should not pause for routine approval between implementation, verification, merge, and deployment.
- Arena.ai must pause before merge/deploy for ChatGPT's independent verification.
- Z.ai is an analysis/planning/testing assistant and is not assigned GitHub operations.
- Ask the user only when a material product decision, ambiguous requirement, significant scope expansion, paid action, or genuinely high-risk/irreversible decision cannot be resolved from existing project context.

## 6. Current task-specific instruction

For the "Animated gallery previews" setting, the user asked for it to default OFF on all devices while retaining the toggle and all gallery content/image quality. The current implementation and updated tests are in PR #38 (branch `fix/gallery-previews-off-default-v2`, head commit `5c620d68c5043e9a8f818a1200e0e6cf9ca5e384`). The expected behavior is OFF for visitors with no saved preference, OFF when explicitly saved OFF, and ON only when explicitly saved ON. Do not report it as deployed until the PR is merged, the production workflow completes, and the live behavior is checked.


## 7. Visual layout rule for desktop and mobile

For visual showcases made from two or more substantial images/panels, the user prefers:
- Desktop: show the examples side by side at a comfortably large size; do not let them become tiny thumbnails across a wide viewport.
- Phone: stack the same examples one below another, each with enough width to inspect; do not merely shrink the desktop side-by-side composition or crop important parts.
- Treat desktop and phone as intentionally different compositions. Use responsive CSS/grid changes and check both layouts.

## 8. SEO and AEO work queue (user-provided GSC snapshot, 4 December 2026)

These metrics, queries and priorities were supplied by the user. Treat them as a dated planning snapshot, not live-verified Search Console data. Recheck GSC before making ranking/performance conclusions. Keep work page-scoped and verify product claims and current official requirements before publishing.

### Current priority
- `/passport-exam-form-white-background/`: redesign as a visual white-background maker page; improve title/snippet and first-screen conversion; place the live editor before a clear compliance warning; add a direct answer for “Live Photo Does Not Have White Background” errors; retain official source citations; do not imply that editing is allowed when an authority requires an unaltered original or live capture. User-supplied query targets: `live photo does not have white background`, `passport photo white background maker`, `exam form photo white background`, `ssc upsc photo kb resizer`.

### Remaining user-supplied backlog — do not apply automatically without a scoped task
- Homepage: meta title/description refresh, H1 wording, upload-first heading hierarchy, organization identity wording, consider Trustpilot only after an authentic brand profile is claimed and verified.
- Transparent background: meta title/description refresh, descriptive alt text for the five subject-gallery images, review WebApplication/HowTo/Breadcrumb structured data alongside existing FAQ data.
- Car background remover: meta title/description and H1 refresh; consider live editor placement, visual vehicle examples, and the suggested dealer/marketplace copy only after validating conversion and keeping car-specific positioning distinct.
- New `/passport-size-photo/` page: not created yet; research global and India-specific dimensions, physical print sheets, official rules and intended search intent before publishing.
- Product white-background pages: refresh marketplace-specific copy; consider live editor and ratio controls only if those controls are actually implemented and tested. New `/white-background/` page remains a proposed route, not created.
- remove.bg migration page: refresh dated title/meta after confirming the migration wording/current state; competitor comparison must be sourced, measurable and fair before publishing.
- Signature, how-to, product, portrait, animal and Hindi pages: review title/meta lengths, visual tool placement, internal links and HowTo/FAQ schema one page at a time. Do not claim structured data guarantees rich results.

The full user-provided GSC snapshot and exact proposed titles/descriptions were supplied in the conversation titled “SEO Findings Summary (2)” on 4 December 2026. Ask the user to reshare the detailed report if exact wording is needed later; this queue preserves the page scope and key priorities.
