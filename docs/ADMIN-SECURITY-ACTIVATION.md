# Activate the Clearcutt admin security service

The `/admin/` page is already part of the production site. This procedure connects it to the production Cloudflare Worker and enables login activity reporting. All commands run on GitHub-hosted Actions; no local PowerShell, terminal, or Wrangler installation is needed.

## One-time account configuration

### 1. Add the Cloudflare deployment credentials to GitHub

In the repository, open **Settings → Secrets and variables → Actions → New repository secret**. Add:

- `CLOUDFLARE_API_TOKEN`: a Cloudflare API token scoped to the Clearcutt account, with **Workers Scripts: Edit** and **D1: Edit** permissions.
- `CLOUDFLARE_ACCOUNT_ID`: the Cloudflare account ID for the account containing the production Worker and D1 database.

Do not put either value in a source file, workflow variable, or commit.

### 2. Add the production administrator email to the Worker

In **Cloudflare Dashboard → Workers & Pages → clearcut-payments → Settings → Variables and Secrets**, add a **Secret** named `SECURITY_ADMIN_EMAILS`.

Set its value to the exact Google account email that should be the administrator. Use the same Google account that will sign in at `https://clearcutt.in/admin/`. Do not add this as a plain-text Worker variable, GitHub variable, or frontend build setting. The value must remain a Cloudflare Worker secret.

### 3. Configure the frontend's production API URL

In GitHub, open **Settings → Secrets and variables → Actions → Variables** and add:

- Name: `VITE_SECURITY_API_BASE_URL`
- Value: the production `clearcut-payments` Worker base URL, without an API path, query string, or trailing route.

For this value, copy the existing `VITE_PAYMENT_API_BASE_URL` repository variable if it points to the production `clearcut-payments` Worker. Do not use the staging Worker URL. This is a public URL, not a secret; Vite embeds it into the admin page's API connection and Content Security Policy.

## Run the activation

1. Open the repository's **Actions** tab.
2. Select **Activate Clearcutt admin security**.
3. Choose **Run workflow** and select the `main` branch.
4. In the production confirmation field, type exactly `clearcut-payments`.
5. Start the workflow and open its run summary.

The workflow checks the repository's production Worker and D1 identifiers against the reviewed production target, confirms the allowlist secret exists, verifies that only `0005_login_identity.sql` (or no migration) is pending, checks the current login table, and captures a D1 Time Travel bookmark before any schema change. It applies only that one migration when needed, verifies the new columns, deploys the production Worker, tests CORS from `https://clearcutt.in`, and dispatches the existing Pages build-and-deploy workflow.

The workflow refuses to apply migrations if a different or additional migration is pending. It also stops if the database is not the expected production D1 backend or if the required account settings are missing.

## Verify the dashboard

After the Pages workflow has completed successfully:

1. Open [https://clearcutt.in/admin/](https://clearcutt.in/admin/).
2. Sign in with the Google account configured in `SECURITY_ADMIN_EMAILS`.
3. Complete a fresh Google sign-in if prompted; administrator authorization requires a sign-in within the last 10 minutes.
4. Confirm the page shows the recent login activity report.

Login activity collection begins after this activation is deployed. Existing historic sign-ins are not reconstructed. The report is limited to the latest 200 sessions observed in the last 30 days.

If the activation workflow reports that it could not dispatch `pages.yml`, run **Build and deploy Clearcutt Remove BG** manually from the Actions tab after the Worker deployment has succeeded.
