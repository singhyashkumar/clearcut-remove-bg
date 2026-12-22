import { getGoogleAuthToken, signInWithGoogle, signOutGoogle, watchGoogleAuth } from './firebase-auth.ts';
import type { GoogleUser } from './firebase-auth.ts';

type AdminSession = {
  uid?: string;
  email?: string | null;
  display_name?: string | null;
  auth_time: number;
  first_seen_at: number;
};
type AdminReport = { sessions?: AdminSession[]; retention_days?: number };

const apiBase = (import.meta.env?.VITE_SECURITY_API_BASE_URL || '').replace(/\/$/, '');
const byId = <T extends HTMLElement>(id: string): T => {
  const element = document.getElementById(id);
  if (!element) throw new Error(`Missing admin panel element: ${id}`);
  return element as T;
};
const identity = byId<HTMLParagraphElement>('admin-identity');
const status = byId<HTMLParagraphElement>('admin-status');
const signInButton = byId<HTMLButtonElement>('admin-signin');
const signOutButton = byId<HTMLButtonElement>('admin-signout');
const refreshButton = byId<HTMLButtonElement>('admin-refresh');
const dashboard = byId<HTMLElement>('admin-dashboard');
const sessionCount = byId<HTMLElement>('session-count');
const accountCount = byId<HTMLElement>('account-count');
const sessionBody = byId<HTMLTableSectionElement>('admin-sessions');
const emptyNote = byId<HTMLElement>('admin-empty');

let currentUser: GoogleUser | null = null;
let revision = 0;
let request: AbortController | null = null;

function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds <= 0) return '—';
  return new Date(seconds * 1000).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
}
function clearDashboard(): void {
  dashboard.hidden = true;
  sessionBody.replaceChildren();
  sessionCount.textContent = '0';
  accountCount.textContent = '0';
  emptyNote.hidden = true;
}
function renderReport(data: AdminReport): void {
  const sessions = Array.isArray(data.sessions)
    ? data.sessions.filter(item => item && Number.isFinite(Number(item.auth_time)) && Number(item.auth_time) > 0
      && Number.isFinite(Number(item.first_seen_at)) && Number(item.first_seen_at) > 0)
    : [];
  sessionBody.replaceChildren();
  const accounts = new Set<string>();
  for (const session of sessions) {
    const row = document.createElement('tr');
    const nameCell = document.createElement('td');
    nameCell.textContent = typeof session.display_name === 'string' && session.display_name.trim() ? session.display_name : 'Name unavailable';
    const emailCell = document.createElement('td');
    emailCell.textContent = typeof session.email === 'string' && session.email ? session.email : 'Not recorded for this session';
    if (typeof session.email === 'string' && session.email) accounts.add(session.email.toLowerCase());
    const authenticatedCell = document.createElement('td');
    authenticatedCell.textContent = formatTime(Number(session.auth_time));
    const firstSeenCell = document.createElement('td');
    firstSeenCell.textContent = formatTime(Number(session.first_seen_at));
    row.append(nameCell, emailCell, authenticatedCell, firstSeenCell);
    sessionBody.append(row);
  }
  sessionCount.textContent = String(sessions.length);
  accountCount.textContent = String(accounts.size);
  emptyNote.hidden = sessions.length > 0;
  dashboard.hidden = false;
  status.textContent = `Showing ${sessions.length} recorded session${sessions.length === 1 ? '' : 's'}.`;
}
async function loadAdminReport(expectedRevision: number): Promise<void> {
  if (!currentUser || !apiBase) return;
  request?.abort();
  const controller = new AbortController();
  request = controller;
  clearDashboard();
  status.textContent = 'Verifying administrator access…';
  refreshButton.disabled = true;
  try {
    const token = await getGoogleAuthToken();
    if (expectedRevision !== revision || controller.signal.aborted) return;
    // Record the administrator's own session as well; the backend ignores
    // client-supplied identity and stores only claims from the verified token.
    await fetch(`${apiBase}/api/session`, {
      method: 'POST',
      headers: { authorization: `Bearer ${token}` },
      cache: 'no-store',
      credentials: 'omit',
      signal: controller.signal
    }).catch(() => null);
    if (expectedRevision !== revision || controller.signal.aborted) return;
    const response = await fetch(`${apiBase}/api/admin/security-report`, {
      method: 'GET',
      headers: { authorization: `Bearer ${token}` },
      cache: 'no-store',
      credentials: 'omit',
      signal: controller.signal
    });
    if (expectedRevision !== revision || controller.signal.aborted) return;
    if (response.status === 401) { status.textContent = 'Your Google sign-in has expired. Sign out and sign in again.'; return; }
    if (response.status === 403) {
      status.textContent = 'This Google account is not allowlisted, or the sign-in is older than 10 minutes. Sign out and sign in again if you are the administrator.';
      return;
    }
    if (response.status === 429) { status.textContent = 'Too many refreshes. Wait a minute before trying again.'; return; }
    if (!response.ok) { status.textContent = 'The secure admin service is temporarily unavailable. Try again later.'; return; }
    const data = await response.json().catch(() => null) as AdminReport | null;
    if (expectedRevision !== revision || controller.signal.aborted) return;
    if (!data || !Array.isArray(data.sessions)) { status.textContent = 'The admin service returned an invalid report. No data was displayed.'; return; }
    renderReport(data);
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') return;
    if (expectedRevision === revision) status.textContent = 'Could not contact the secure admin service. Check the connection and retry.';
  } finally {
    if (request === controller) request = null;
    if (expectedRevision === revision) refreshButton.disabled = false;
  }
}
signInButton.addEventListener('click', async () => {
  signInButton.disabled = true;
  status.textContent = 'Opening Google sign-in…';
  try { await signInWithGoogle(); }
  catch { status.textContent = 'Google sign-in failed or was cancelled. Please try again.'; }
  finally { signInButton.disabled = false; }
});
signOutButton.addEventListener('click', async () => {
  try { await signOutGoogle(); }
  catch { status.textContent = 'Sign-out could not be completed. Please retry.'; }
});
refreshButton.addEventListener('click', () => { void loadAdminReport(revision); });

void watchGoogleAuth(user => {
  revision++;
  request?.abort();
  request = null;
  currentUser = user;
  clearDashboard();
  signInButton.hidden = Boolean(user);
  signOutButton.hidden = !user;
  refreshButton.hidden = !user;
  identity.textContent = user ? `Signed in as ${user.email || 'Google account'}` : 'You are not signed in.';
  if (!user) { status.textContent = 'Sign in with the administrator Google account to continue.'; return; }
  if (!apiBase) {
    status.textContent = 'The secure admin service is not connected yet. No account receives administrator access until the backend allowlist is configured.';
    return;
  }
  void loadAdminReport(revision);
}, () => {
  status.textContent = 'Google sign-in could not initialize. Refresh the page and try again.';
}).then(() => { signInButton.disabled = false; }).catch(() => { signInButton.disabled = false; });
