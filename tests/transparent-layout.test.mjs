import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { renderTransparentPage } from '../scripts/content/transparent-renderer.ts';
import { sampleArtwork } from '../shared/sample-artwork.ts';

const css = readFileSync(new URL('../src/transparent.css', import.meta.url), 'utf8');
const editorCore = readFileSync(new URL('../src/editor-core.ts', import.meta.url), 'utf8');
const editorEntry = readFileSync(new URL('../src/transparent-editor.ts', import.meta.url), 'utf8');

test('transparent page metadata stays in normal flow beneath hero copy', () => {
  assert.match(css, /\.t-hero-copy \.page-meta\s*\{[^}]*margin:\s*14px 0 0/s);
  assert.match(css, /\.t-hero-copy \.page-meta\s*\{[^}]*display:\s*block/s);
  assert.match(css, /\.t-hero-copy \.page-meta\s*\{[^}]*border-top:\s*1px solid var\(--line\)/s);
  assert.doesNotMatch(css, /\.t-hero-copy \.page-meta\s*\{[^}]*margin:\s*-\d/s);
});

test('transparent page has a full-width brand header and an intentional main content container', () => {
  assert.match(css, /\.t-header\s*\{[^}]*width:\s*100%[^}]*max-width:\s*none/s);
  assert.match(css, /\.t-main\s*\{[^}]*max-width:\s*1440px[^}]*padding:\s*0 28px 76px/s);
  assert.match(css, /\.t-header \.brand\s*\{[^}]*color:\s*var\(--green\)/s);
});

test('trust strip and editor upload panel have page-specific layout and hierarchy', () => {
  assert.match(css, /\.trust-strip\s*\{[^}]*display:\s*flex[^}]*flex-wrap:\s*wrap[^}]*gap:/s);
  assert.match(css, /\.t-editor-app \.upload-panel \.primary\s*\{[^}]*border-radius:\s*999px/s);
  assert.match(css, /\.t-editor-app \.model-note\s*\{[^}]*font-size:\s*12px!important/s);
});

test('transparent page preserves responsive layouts and reduced-motion support', () => {
  assert.match(css, /@media\s*\(max-width:\s*1023px\)/);
  assert.match(css, /@media\s*\(max-width:\s*767px\)/);
  assert.match(css, /@media\s*\(max-width:\s*380px\)/);
  assert.match(css, /@media\s*\(prefers-reduced-motion:\s*reduce\)/);
  assert.match(css, /\.t-hero:has\(\.t-editor-app\[data-mode='processing'\]\)/);
});

test('transparent route still renders the live editor inside its hero and keeps SEO content', () => {
  const html = renderTransparentPage({
    linksHtml: '<li><a href="/how-to-remove-background/">How to remove a background</a></li>',
    lastModified: '2026-11-29',
  });
  assert.match(html, /<header class="t-header">/);
  assert.match(html, /<main id="content" class="t-main">/);
  assert.match(html, /<section class="t-hero"[^>]*>[\s\S]*?<div class="t-hero-copy">[\s\S]*?<p class="page-meta">[\s\S]*?<div class="t-editor-app" id="workspace"/);
  assert.match(html, /<script type="module" src="\/assets\/transparent-editor\.js"><\/script>/);
  assert.match(html, /"@type":"FAQPage"/);
  assert.match(html, /rel="canonical" href="https:\/\/clearcutt\.in\/transparent-background\//);
});

test('desktop typography and upload controls are deliberately larger without changing mobile overrides', () => {
  assert.match(css, /@media\s*\(min-width:\s*1024px\)/);
  assert.match(css, /\.t-hero-copy h1\s*\{[^}]*font-size:\s*clamp\(54px,4\.05vw,66px\)/s);
  assert.match(css, /\.t-hero-copy \.t-intro\s*\{[^}]*font-size:\s*20px/s);
  assert.match(css, /\.t-benefits\s*\{[^}]*font-size:\s*17px/s);
  assert.match(css, /\.t-section p\s*\{[^}]*font-size:\s*18px/s);
  assert.match(css, /\.t-editor-app \.model-note\s*\{[^}]*font-size:\s*15px!important/s);
  assert.match(css, /\.t-editor-app \.upload-panel \.primary\s*\{[^}]*min-height:\s*62px[^}]*font-size:\s*18px/s);
  assert.match(css, /@media\s*\(max-width:\s*767px\)\s*\{[\s\S]*?\.t-hero-copy h1\s*\{[^}]*font-size:\s*clamp\(34px,8vw,42px\)/);
  assert.match(css, /@media\s*\(max-width:\s*767px\)\s*\{[\s\S]*?\.t-section p\s*\{[^}]*font-size:\s*14px/s);
});

test('sample carousel is in the hero and has selectable subject artwork with slider controls', () => {
  const html = renderTransparentPage({
    linksHtml: '<li><a href="/how-to-remove-background/">How to remove a background</a></li>',
    lastModified: '2026-11-29',
  });
  assert.match(html, /class="t-sample-rail"/);
  assert.match(html, /id="t-sample-track"/);
  for (const { file: subject } of sampleArtwork) {
    assert.ok(html.includes('data-sample-file="' + subject + '"'));
  }
  assert.match(html, /data-sample-prev/);
  assert.match(html, /data-sample-next/);
  assert.ok(editorCore.includes('sampleArtwork.find'));
  assert.match(editorCore, /data-sample-file/);
  assert.match(editorEntry, /sampleTrack\.scrollBy/);
  assert.match(editorEntry, /prefers-reduced-motion/);
});

test('desktop simplifies the lower gallery while mobile keeps the original image examples', () => {
  const html = renderTransparentPage({
    linksHtml: '<li><a href="/how-to-remove-background/">How to remove a background</a></li>',
    lastModified: '2026-11-29',
  });
  assert.match(html, /class="t-section t-section-wide t-example-gallery"/);
  assert.match(html, /class="t-examples"/);
  assert.match(html, /class="t-example-links"/);
  assert.match(css, /\.t-example-gallery \.t-examples\s*\{display:none\}/);
  assert.match(css, /\.t-example-gallery \.t-example-links\s*\{[\s\S]*?display:grid/);
  assert.match(html, /class="t-opaque-example-wrap"/);
  assert.match(css, /\.t-opaque-example-wrap\s*\{display:none\}/);
});
