/** Shared HTML helpers for the static page generators. */
export function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('"', '&quot;');
}

/** Escapes plain text before converting the renderers' supported inline links. */
export function renderInlineMarkdown(value: string): string {
  return escapeHtml(value).replace(
    /\[([^\]]+)\]\(([^)\s]+)\)/g,
    '<a href="$2">$1</a>',
  );
}

/** Keep support email addresses out of search-engine snippets. */
export function protectEmails(html: string): string {
  return html.replace(
    /<a href="mailto:[^"]+"[^>]*>.*?<\/a>|yxsingh2@gmail\.com/g,
    match => `<!--email_off-->${match}<!--/email_off-->`,
  );
}
