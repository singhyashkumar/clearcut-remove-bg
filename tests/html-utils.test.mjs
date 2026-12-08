import test from 'node:test';
import assert from 'node:assert/strict';
import { escapeHtml, renderInlineMarkdown, protectEmails } from '../scripts/content/html-utils.ts';

test('escapeHtml encodes the HTML characters used by the page renderers', () => {
  assert.equal(escapeHtml('& < "'), '&amp; &lt; &quot;');
});

test('renderInlineMarkdown keeps escaped text and the existing link conversion', () => {
  assert.equal(
    renderInlineMarkdown('See [the guide](/guide/) & keep <this> safe.'),
    'See <a href="/guide/">the guide</a> &amp; keep &lt;this&gt; safe.',
  );
});

test('protectEmails marks email links and the support address for search engines', () => {
  assert.equal(
    protectEmails('<a href="mailto:help@example.com">Email us</a> yxsingh2@gmail.com'),
    '<!--email_off--><a href="mailto:help@example.com">Email us</a><!--/email_off--> <!--email_off-->yxsingh2@gmail.com<!--/email_off-->',
  );
});
