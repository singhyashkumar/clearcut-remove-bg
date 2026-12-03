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
