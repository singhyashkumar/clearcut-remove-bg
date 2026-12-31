import assert from 'node:assert/strict';
import { pages } from './seo.ts';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';

const root = resolve('dist');
const html = readFileSync(resolve(root, 'index.html'), 'utf8');
assert.doesNotMatch(html, /http-equiv=[\"']Content-Security-Policy[\"']/i, 'homepage must not retain the static CSP meta policy that blocks AdSense without a response nonce');
const sitemap = readFileSync(resolve(root, 'sitemap.xml'), 'utf8');
const robots = readFileSync(resolve(root, 'robots.txt'), 'utf8');
const llms = readFileSync(resolve(root, 'llms.txt'), 'utf8');
const notFound = readFileSync(resolve(root, '404.html'), 'utf8');
assert.match(notFound, /name="robots" content="noindex,follow"/);
assert.match(notFound, /href="\/#workspace"/);
assert.match(notFound, /href="\/how-to-remove-background\/"/);
assert.doesNotMatch(sitemap, /404\.html/);


assert.match(html, /<link rel="canonical" href="https:\/\/clearcutt\.in\/">/);
assert.doesNotMatch(html, /chatgpt\.site/);
assert.match(html, /<meta property="og:image" content="https:\/\/clearcutt\.in\/artwork\/clearcut-social-card\.png">/);
assert.match(html, /<meta name="twitter:card" content="summary_large_image">/);
assert.match(html, /<meta name="twitter:description" content="[^"]+">/);
assert.match(html, /<meta name="twitter:image" content="https:\/\/clearcutt\.in\/artwork\/clearcut-social-card\.png">/);
assert.match(html, /id="reviews"/);
assert.match(html, /id="review-form"/);
assert.doesNotMatch(html, /AggregateRating|"@type":"Review"/);
assert.match(html, /"@type":"FAQPage"/);
assert.match(robots, /Sitemap: https:\/\/clearcutt\.in\/sitemap\.xml/);
assert.equal(robots, readFileSync(resolve('public', 'robots.txt'), 'utf8'), 'built robots.txt must match public/robots.txt');
assert.match(robots, /Disallow: \/THIRD_PARTY_NOTICES\.md/);
assert.match(llms, /https:\/\/clearcutt\.in\/how-to-remove-background\//);
for (const icon of ['favicon.ico', 'favicon-48.png', 'favicon-512.png', 'favicon.svg', 'apple-touch-icon.png']) {
  assert.ok(existsSync(resolve(root, icon)), `Missing identity asset: ${icon}`);
}

const urls = [...sitemap.matchAll(/<loc>(https:\/\/clearcutt\.in\/[^<]*)<\/loc>/g)].map(match => new URL(match[1]));
assert.equal(urls.length, pages.length + 1, `Sitemap must include the homepage and every generated page (${pages.length + 1} URLs)`);
const lastmods = [...sitemap.matchAll(/<lastmod>([^<]+)<\/lastmod>/g)].map(match => match[1]);
assert.equal(lastmods.length, urls.length, 'every sitemap URL must carry exactly one lastmod');
for (const lastmod of lastmods) assert.match(lastmod, /^(?:\d{4}-\d{2}-\d{2}|\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z)$/, `sitemap lastmod must be a valid ISO 8601 date or UTC date-time: ${lastmod}`);
for (const url of urls) {
  const relative = url.pathname === '/' ? 'index.html' : `${url.pathname.slice(1)}index.html`;
  assert.ok(existsSync(resolve(root, relative)), `Missing generated page: ${relative}`);
  const pageHtml = readFileSync(resolve(root, relative), 'utf8');
  const adsenseMatches = pageHtml.match(/pagead2\.googlesyndication\.com\/pagead\/js\/adsbygoogle\.js\?client=ca-pub-9080692278127549/g) || [];
  assert.equal(adsenseMatches.length, 1, `Every generated page must include exactly one AdSense loader: ${relative}`);
  const adsensePosition = pageHtml.indexOf('pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-9080692278127549');
  assert.ok(adsensePosition > pageHtml.indexOf('<head>') && adsensePosition < pageHtml.indexOf('</head>'), `AdSense loader must be inside the head: ${relative}`);
  const guidePage = pages.find((candidate) => url.pathname === '/' + candidate.slug + '/');
  const shouldHaveAdUnit = url.pathname === '/' || guidePage?.isGuide === true;
  const adUnitMatches = pageHtml.match(/data-ad-slot="7696900766"/g) || [];
  assert.equal(adUnitMatches.length, shouldHaveAdUnit ? 1 : 0, 'Unexpected AdSense Multiplex unit count for ' + relative);
  if (shouldHaveAdUnit) {
    assert.match(pageHtml, /data-ad-format="autorelaxed"/, 'Multiplex format missing for ' + relative);
    assert.match(pageHtml, /data-ad-client="ca-pub-9080692278127549"/, 'AdSense publisher missing for ' + relative);
    const unitPosition = pageHtml.indexOf('data-ad-slot="7696900766"');
    const bodyStart = pageHtml.indexOf('<body');
    const mainEnd = pageHtml.indexOf('</main>');
    assert.ok(bodyStart >= 0 && mainEnd > bodyStart && unitPosition > bodyStart && unitPosition < mainEnd, 'AdSense unit must be inside main body content for ' + relative);
    const pushPosition = pageHtml.indexOf('(adsbygoogle = window.adsbygoogle || []).push({});', unitPosition);
    assert.ok(pushPosition > unitPosition && pushPosition < mainEnd, 'AdSense unit initialization must follow its unit markup for ' + relative);
  }
  if (url.pathname !== '/') {
    assert.match(pageHtml, /<link rel="canonical" href="https:\/\/clearcutt\.in\/[^"]*\/">/, `Missing canonical for ${relative}`);
    assert.doesNotMatch(pageHtml, /http-equiv=[\"']Content-Security-Policy[\"']/i, `Static page must not retain a CSP meta policy that blocks AdSense without a response nonce: ${relative}`);
    const mediaAttrs = [...pageHtml.matchAll(/<(?:img|source)\s([^>]*)>/g)].map(match => match[1]);
    for (const attrs of mediaAttrs) {
      const src = attrs.match(/(?:^|\s)src="([^"]*)"/);
      const srcset = attrs.match(/(?:^|\s)srcset="([^"]*)"/);
      const candidates = [];
      if (src) candidates.push(src[1]);
      if (srcset) for (const descriptor of srcset[1].split(',')) candidates.push(descriptor.trim().split(/\s+/)[0]);
      for (const candidate of candidates) {
        if (/^(https?:|data:|blob:|\/\/)/i.test(candidate)) continue;
        const resolved = new URL(candidate, url).pathname;
        assert.ok(existsSync(resolve(root, resolved.slice(1))), `Missing local image asset for ${relative}: ${candidate} (expected dist${resolved})`);
      }
    }
  }
}

const assetPaths = [...html.matchAll(/<(?:script|link)[^>]+(?:src|href)="(\/assets\/[^"]+)"/g)].map(match => match[1]);
assert.ok(assetPaths.length >= 2, 'Expected built JavaScript and CSS assets');
for (const asset of assetPaths) assert.ok(existsSync(resolve(root, asset.slice(1))), `Missing built asset: ${asset}`);

// The transparent landing page ships the shared editor as hashed assets; its
// placeholders are rewritten at build time and must resolve to real bundles.
const transparentHtml = readFileSync(resolve(root, 'transparent-background/index.html'), 'utf8');
const editorScript = transparentHtml.match(/src="(\/assets\/transparent-editor-[^"]+\.js)"/);
const editorStylesheet = transparentHtml.match(/href="(\/assets\/transparent-editor-[^"]+\.css)"/);
assert.ok(editorScript, 'transparent page must reference the hashed editor bundle');
assert.ok(editorStylesheet, 'transparent page must reference the hashed editor stylesheet');
assert.ok(existsSync(resolve(root, editorScript[1].slice(1))), `Missing editor bundle: ${editorScript[1]}`);
assert.ok(existsSync(resolve(root, editorStylesheet[1].slice(1))), `Missing editor stylesheet: ${editorStylesheet[1]}`);
assert.doesNotMatch(transparentHtml, /http-equiv=[\"']Content-Security-Policy[\"']/i, 'transparent page must not retain a static CSP meta policy that blocks AdSense without a response nonce');
assert.doesNotMatch(transparentHtml, /razorpay|googleapis|firebase/, 'transparent page must not ship payment or authentication code or CSP origins');

const subpageCss = resolve(root, 'subpage-home.css');
assert.ok(existsSync(subpageCss), 'Homepage-inspired subpage CSS must be copied into the deployment root.');
const subpageBundles = readdirSync(resolve(root, 'assets')).filter(file => /^subpage-ui-[A-Za-z0-9_-]+\\.js$/.test(file));
assert.equal(subpageBundles.length, 1, 'Exactly one dedicated subpage interaction bundle must be built.');

for (const page of pages) {
  const pageHtml = readFileSync(resolve(root, page.slug, 'index.html'), 'utf8');
  const usesHomepageSubpageSystem = page.isGuide && page.slug !== 'remove-background-cars';
  if (usesHomepageSubpageSystem) {
    assert.ok(pageHtml.includes('/subpage-home.css'), page.slug + ' must load the scoped homepage-inspired stylesheet');
    assert.ok(pageHtml.includes('/assets/' + subpageBundles[0]), page.slug + ' must load the dedicated subpage interactions bundle');
    assert.ok(pageHtml.includes('data-cc-quality'), page.slug + ' must include the interactive comparison carousel');
    assert.ok(pageHtml.includes('data-cc-floating-cta'), page.slug + ' must include the floating editor CTA');
    assert.ok(pageHtml.includes('/assets/transparent-editor-'), page.slug + ' must load the shared on-page editor bundle');
  } else {
    assert.equal(pageHtml.includes('/subpage-home.css'), false, page.slug + ' must not inherit the new subpage styles');
    assert.equal(pageHtml.includes('subpage-ui-'), false, page.slug + ' must not load the new subpage interactions');
  }
}

const carOnly = readFileSync(resolve(root, 'remove-background-cars/index.html'), 'utf8');
assert.doesNotMatch(carOnly, /cc-subpage-page|cc-home-section|subpage-home\\.css|subpage-ui-/,
  'the existing car page must remain on its original markup, CSS and script path');
const socialCard = readFileSync(resolve(root, 'artwork/clearcut-social-card.png'));
assert.equal(socialCard.subarray(1, 4).toString(), 'PNG', 'Social card must be a PNG');
console.log(`Verified ${urls.length} crawlable pages, ${assetPaths.length} built assets and social metadata.`);


// The private admin shell is a separate non-indexed entry, outside the public
// sitemap and deliberately excluded from AdSense placements.
const adminHtml = readFileSync(resolve(root, 'admin/index.html'), 'utf8');
assert.match(adminHtml, /name="robots" content="noindex,nofollow"/);
assert.doesNotMatch(adminHtml, /pagead\.googlesyndication|data-ad-slot=/i);
const adminScript = adminHtml.match(/src="(\/assets\/[^"]+\.js)"/);
assert.ok(adminScript, 'admin page must reference its built JavaScript bundle');
assert.ok(existsSync(resolve(root, adminScript[1].slice(1))), 'admin JavaScript bundle must exist');
assert.match(adminHtml, /name="referrer" content="no-referrer"/);
