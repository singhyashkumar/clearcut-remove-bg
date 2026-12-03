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

## 2. Arena.ai and Z.ai have a mandatory hand-back gate

Arena.ai and Z.ai may research and implement delegated work, create commits, and open draft PRs. They **must stop before merging or deploying** and hand the work back to ChatGPT.

ChatGPT must independently inspect their code and diff, validate tests and CI, check for regressions, and perform the relevant browser/device verification. ChatGPT then completes the work, including merge and deployment monitoring when checks pass. Do not treat an agent's self-reported success as verification.

## 3. Division of work

- ChatGPT owns UI/UX, visual design, image generation/editing, layouts, visual showcases, and final visual inspection/corrections.
- Arena.ai and Z.ai may be used for bounded text/content, SEO metadata, backend/server/framework work, routine engineering, and delegated tests.
- Give delegated agents precise scope and acceptance criteria. Keep them away from merge/deploy permissions and require a hand-back.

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
- Arena.ai and Z.ai must pause before merge/deploy for ChatGPT's independent verification.
- Ask the user only when a material product decision, ambiguous requirement, significant scope expansion, paid action, or genuinely high-risk/irreversible decision cannot be resolved from existing project context.

## 6. Current task-specific instruction

For the "Animated gallery previews" setting, the user asked for it to default OFF on all devices while retaining the toggle and all gallery content/image quality. The code change is in PR #37 (branch `fix/gallery-previews-off-by-default`, commit `ad2f391fff249da9d23e86f9dea73a5c8fb7eff5`). Do not report it as deployed until the PR is merged, the production workflow completes, and the live behavior is checked.
