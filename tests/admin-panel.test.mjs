import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const html = readFileSync(new URL('../admin/index.html', import.meta.url), 'utf8');
const source = readFileSync(new URL('../src/admin.ts', import.meta.url), 'utf8');
const vite = readFileSync(new URL('../vite.config.ts', import.meta.url), 'utf8');
const workflow = readFileSync(new URL('../.github/workflows/pages.yml', import.meta.url), 'utf8');

test('admin route is deliberately unindexed and uses the dedicated security API module', () => {
  assert.match(html, /name="robots" content="noindex,nofollow"/);
  assert.match(html, /src="\/src\/admin\.ts"/);
  assert.doesNotMatch(html, /adsbygoogle|data-ad-slot/);
  assert.match(vite, /admin: resolve\('admin\/index\.html'\)/);
  assert.match(vite, /<title>Clearcutt Admin/);
  assert.match(vite, /\[securityApiBase\]\.filter\(Boolean\)/);
});
test('admin interface requires the server-authenticated report and never trusts browser identity for authorization', () => {
  assert.match(source, /getGoogleAuthToken/);
  assert.match(source, /\/api\/session/);
  assert.match(source, /\/api\/admin\/security-report/);
  assert.match(source, /response\.status === 403/);
  assert.match(source, /cache: 'no-store'/);
  assert.match(source, /credentials: 'omit'/);
  assert.doesNotMatch(source, /innerHTML|localStorage|sessionStorage|SECURITY_ADMIN_(?:UIDS|EMAILS)/);
});
test('production build receives only the public security API base URL, never the admin allowlist', () => {
  assert.match(workflow, /VITE_SECURITY_API_BASE_URL: \$\{\{ vars\.VITE_SECURITY_API_BASE_URL \}\}/);
  assert.doesNotMatch(workflow, /SECURITY_ADMIN_(?:UIDS|EMAILS)/);
});
