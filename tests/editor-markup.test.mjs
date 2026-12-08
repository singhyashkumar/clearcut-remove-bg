import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { renderTransparentPage } from '../scripts/content/transparent-renderer.ts';
import { renderPassportPage } from '../scripts/content/passport-renderer.ts';

const read = path => readFileSync(new URL(path, import.meta.url), 'utf8');
const editorCore = read('../src/editor-core.ts');
const homepage = read('../index.html');
const requiredIds = [...new Set([...editorCore.matchAll(/\$\('([^']+)'\)/g)].map(([, id]) => id))];

const transparent = renderTransparentPage({ linksHtml: '', lastModified: '2026-12-02' });
const passport = renderPassportPage({
  title: 'Test passport page',
  description: 'Test description',
  h1: 'Test heading',
  lead: 'Test lead',
  lastModified: '2026-12-02',
  editorialDate: '2026-12-02',
  indiaBody: '<p>Test content</p>',
  faqs: [],
  linksHtml: '',
});

const hasId = (html, id) => html.includes(`id="${id}"`) || html.includes(`id='${id}'`);

test('homepage and static tool pages keep every element required by editor-core', () => {
  assert.ok(requiredIds.length > 0, 'editor-core ID references were discovered');
  for (const id of requiredIds) {
    assert.ok(hasId(homepage, id), `homepage is missing #${id}`);
    assert.ok(hasId(transparent, id), `transparent page is missing #${id}`);
    assert.ok(hasId(passport, id), `passport page is missing #${id}`);
  }
});
