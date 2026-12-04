import { transparentPage } from './transparent-page.ts';
import { renderGuideComparison } from './guide-comparison.ts';
import { renderOpaqueExampleSection } from './car-examples.ts';
import { comparisonStylesheet } from './guide-styles.ts';
import type { GuidePageFields, LegacyGuideSource } from './types.ts';

type RenderOptions = Readonly<{
  linksHtml: string;
  lastModified: string;
}>;

type StructuredPage = Record<string, unknown>;

const site = 'https://clearcutt.in/';
const socialImage = `${site}artwork/clearcut-social-card.png`;
const faviconLinks = '<link rel="icon" type="image/png" sizes="512x512" href="/favicon-512.png"><link rel="icon" href="/favicon.ico" sizes="any"><link rel="icon" href="/favicon.svg" type="image/svg+xml"><link rel="icon" href="/favicon-48.png" type="image/png" sizes="48x48"><link rel="apple-touch-icon" href="/apple-touch-icon.png" sizes="180x180">';

const escape = (value: string): string => value
  .replaceAll('&', '&amp;')
  .replaceAll('<', '&lt;')
  .replaceAll('"', '&quot;');

const md = (value: string): string => escape(value)
  .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, '<a href="$2">$1</a>');

const protectEmails = (html: string): string => html.replace(
  /<a href="mailto:[^"]+"[^>]*>.*?<\/a>|yxsingh2@gmail\.com/g,
  match => `<!--email_off-->${match}<!--/email_off-->`,
);

/**
 * Content-Security-Policy for the interactive transparent page.
 *
 * The page ships its own module bundle (same origin) and runs the on-device
 * inference engine, so unlike the article-only pages it needs: same-origin
 * scripts, WebAssembly evaluation, blob workers, blob/data images for in-memory
 * previews, model downloads from the pinned Hugging Face hosts and the pinned
 * onnxruntime-web distribution on jsDelivr. Everything else stays closed:
 * no third-party script hosts beyond the pinned runtime and the existing
 * Cloudflare beacon, no frame parents, no form targets, object-src 'none'.
 * No upload endpoint exists: photos never leave the device.
 */
export const transparentCsp = [
  "default-src 'self'",
  "script-src 'self' https://cdn.jsdelivr.net/npm/onnxruntime-web@1.31.0-dev.20260914-8d85527a0/dist/ https://static.cloudflareinsights.com 'wasm-unsafe-eval'",
  "style-src 'self'",
  "font-src 'self'",
  "img-src 'self' blob: data:",
  "connect-src 'self' blob: https://huggingface.co https://*.huggingface.co https://*.hf.co https://cdn.jsdelivr.net",
  "worker-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'none'",
].join('; ');

/**
 * Shared editor markup (same element IDs and structure as the homepage
 * workspace in index.html, so src/editor-core.ts drives both). The upload
 * panel is visible immediately; the processing and editing panels start
 * hidden and are swapped by the editor.
 */
export const editorMount = `<div class="t-editor-app" id="workspace" data-mode="upload"><noscript><p class="t-noscript">This tool processes photos on your device, which needs JavaScript. The guide below still explains everything without it.</p></noscript><div class="upload-panel" id="upload-panel"><span class="upload-free">FREE · NO WATERMARK</span><div class="upload-icon" aria-hidden="true">↥</div><h2 class="sr-only">Upload your image</h2><p class="model-note">AI runs on your device. First use downloads a model (about 98 MB Standard or 473 MB Detailed); your browser may cache it for later runs. Original modes keep your photo’s full resolution. Your photo stays on this device.</p><button class="primary" id="upload">Upload Image <span aria-hidden="true">↑</span></button><p class="drop-hint">or drop a file<br>Paste a photo with <kbd>Ctrl</kbd> + <kbd>V</kbd></p><input id="file" type="file" accept="image/jpeg,image/png,image/webp" hidden><div class="file-spec">JPG, PNG or WebP · Up to 20 MB / 25 MP</div><div class="quality-row"><label for="quality">Processing</label><select id="quality"><option value="fast">Standard · original model (98 MB)</option><option value="quality">Detailed · larger model</option></select></div><button class="sample-link" id="sample">No photo? Try an example →</button><div class="privacy-line"><span>♧</span> Your photos stay on your device.</div></div><div class="processing" id="processing" hidden><div class="spinner"></div><h2>Making space for your subject.</h2><p id="status" role="status" aria-live="polite">Preparing your photo…</p><progress id="progress" max="1" value="0"></progress><p class="processing-note">First use downloads an AI model (about 98–473 MB).<br>Processing speed depends on your device.</p><button id="cancel" class="secondary">Cancel</button></div><div class="editor" id="editor" hidden><div class="editor-top"><div><span class="eyebrow">YOUR FRESH START</span><h2>All subject. All yours.</h2></div><button id="reset" class="secondary">New photo ↗</button></div><div class="editor-grid"><div><div class="canvas-wrap checker" id="canvas-wrap"><canvas id="canvas" aria-label="Background removed image. Use the erase and restore tools with a pointer."></canvas><div id="brush-cursor" aria-hidden="true"></div><img id="original" alt="Original photo for comparison" hidden></div><div class="view-controls"><button class="chip active" id="result-view">Result</button><button class="chip" id="original-view">Original</button><span id="dimensions"></span></div></div><aside><h3>Make it your own</h3><p class="label">BACKGROUND</p><div class="swatches"><button class="swatch checker selected" data-color="transparent" aria-label="Transparent background"></button><button class="swatch white" data-color="#ffffff" aria-label="White background"></button><button class="swatch dark" data-color="#20372f" aria-label="Dark green background"></button><button class="swatch pink" data-color="#f1c6c1" aria-label="Pink background"></button><label class="custom-color" title="Custom background color"><input type="color" id="color" value="#dfe9c3" aria-label="Custom background color">+</label></div><label class="secondary image-bg">Add background photo<input type="file" id="bg-file" accept="image/jpeg,image/png,image/webp" hidden></label><p class="label">REFINE YOUR CUTOUT</p><div class="tools"><button class="chip active" id="move">View</button><button class="chip" id="erase">Erase</button><button class="chip" id="restore">Restore</button></div><label class="brush-label" for="brush">Brush size <output id="brush-value">40</output></label><input type="range" id="brush" min="5" max="150" value="40"><div class="tools"><button class="text-button" id="undo" disabled>↶ Undo</button><button class="text-button" id="reset-mask">Reset cutout</button></div><label class="crop-label"><input type="checkbox" id="crop"> Trim empty edges</label><button class="primary" id="download">Download PNG <span>↓</span></button><button class="secondary jpg-download" id="download-jpg">Download JPG <span aria-hidden="true">↓</span></button><details class="jpg-size"><summary>Limit JPG file size</summary><label for="jpg-max-kb">Maximum size (KB)</label><input id="jpg-max-kb" type="number" inputmode="numeric" min="5" max="20000" step="1" placeholder="50" aria-describedby="jpg-size-help"><p id="jpg-size-help">A limit may reduce dimensions unless you set an exact width and height.</p></details><details class="jpg-size"><summary>Set JPG dimensions</summary><div class="jpg-presets" role="group" aria-label="JPG size presets"><button class="secondary" type="button" data-jpg-width="200" data-jpg-height="230">Portrait · 200 × 230</button><button class="secondary" type="button" data-jpg-width="140" data-jpg-height="60">Signature · 140 × 60</button><button class="secondary" type="button" data-jpg-width="1500" data-jpg-height="1500">Square product · 1500 × 1500</button></div><div class="jpg-dimensions"><label>Width (px)<input id="jpg-width" type="number" inputmode="numeric" min="1" max="8192" step="1" placeholder="200" aria-describedby="jpg-dimensions-help"></label><label>Height (px)<input id="jpg-height" type="number" inputmode="numeric" min="1" max="8192" step="1" placeholder="230" aria-describedby="jpg-dimensions-help"></label></div><p id="jpg-dimensions-help">Enter both dimensions. The image keeps its proportions, with white padding if needed.</p></details><p class="export-note">No watermark<br>JPG fills transparent areas with white.<br>Edits stay in this tab until you clear it.</p><p id="edit-status" role="status"></p></aside></div></div><p class="error" id="error" role="alert" hidden></p></div>`;

const heroSampleArtwork = [
  { file: 'people', title: 'People', detail: 'Hair and portraits', alt: 'Portrait cutout sample' },
  { file: 'animals', title: 'Animals', detail: 'Fur and whiskers', alt: 'Animal cutout sample' },
  { file: 'cars', title: 'Cars', detail: 'Glass and wheel gaps', alt: 'Car cutout sample' },
  { file: 'products', title: 'Products', detail: 'Clean catalog edges', alt: 'Product cutout sample' },
  { file: 'graphics', title: 'Graphics', detail: 'Illustrations and detail', alt: 'Graphic cutout sample' },
] as const;

const sampleRail = '<section class="t-sample-rail" aria-labelledby="t-sample-heading">' +
  '<div class="t-sample-head"><div><p class="t-sample-kicker">NO PHOTO? TRY A SAMPLE</p><h2 id="t-sample-heading">Choose a subject</h2><p class="t-sample-summary">Load an example straight into the editor.</p></div>' +
  '<div class="t-sample-controls"><button class="t-sample-arrow" type="button" data-sample-prev aria-label="Previous sample images" disabled>‹</button><button class="t-sample-arrow" type="button" data-sample-next aria-label="Next sample images">›</button></div></div>' +
  '<div class="t-sample-track" id="t-sample-track" tabindex="0" aria-label="Sample images to try">' +
  heroSampleArtwork.map(sample => '<button class="t-sample-card" type="button" data-sample-file="' + escape(sample.file) + '" aria-label="Load ' + escape(sample.title.toLowerCase()) + ' sample into the editor"><span class="t-sample-thumb"><img src="/artwork/gallery/' + escape(sample.file) + '.webp" alt="" width="960" height="640" loading="lazy" decoding="async"></span><span class="t-sample-name">' + escape(sample.title) + '<span aria-hidden="true">↗</span></span><span class="t-sample-caption">' + escape(sample.detail) + '</span></button>').join('') +
  '</div><p class="t-sample-note">Select a subject to start a background-removal run on your device.</p></section>';
const benefitStrip = `<div class="trust-strip" role="list"><span role="listitem">✧ Free · no watermark</span><span role="listitem">◇ No account required</span><span role="listitem">↙ Transparent PNG downloads</span><span role="listitem">♧ Processed on your device</span></div>`;

const demoSection = `<section class="t-section" aria-labelledby="t-demo-heading"><h2 class="t-heading" id="t-demo-heading">Transparent PNG versus white background</h2><p>A transparent PNG keeps genuinely see-through pixels: place it over any layout and the background shows through. A white-background export fills the same pixels with solid white. The illustration shows the same cutout both ways — the checkerboard represents transparency and is never part of the file.</p><div class="t-demo">${renderGuideComparison('transparency',{lazy:true})}</div></section>`;

const stepsSection = `<section class="t-section t-section-wide" aria-labelledby="t-steps-heading"><h2 class="t-heading" id="t-steps-heading">How to make an image background transparent online</h2><p>To make a photo background transparent, upload a JPG, PNG or WebP image in the editor above, let Clearcutt process it in your browser, check the cutout, then download a PNG. The PNG keeps the removed area transparent. Choose JPG only when you want an opaque image; transparent areas are filled with white.</p><ol class="t-steps"><li><strong>Upload a photo.</strong> Choose a JPG, PNG or WebP up to 20 MB and 25 megapixels with the Upload Image button, drop the file anywhere on this page, or paste it with Ctrl+V.</li><li><strong>Let the model run on your device.</strong> Standard processing downloads its about 98 MB model on first use; switch to Detailed, up to about 473 MB, only when very fine edges need it. A progress bar shows the download and processing stages, and Cancel stops the run.</li><li><strong>Check and refine the cutout.</strong> Toggle Original and Result, remove leftovers with the Erase brush, bring details back with Restore, and tick Trim empty edges if your layout wants a tight canvas.</li><li><strong>Download the transparent PNG.</strong> Keep the checkerboard selected and press Download PNG for a full-size, watermark-free file — or pick a background and use Download JPG for an opaque image.</li></ol></section>`;

const exampleArtwork = [
  { file: 'products', alt: 'Original AI artwork of a green camera cutout shown on transparency', caption: 'Product photos for listings and catalogs.', href: '/remove-background-products/', link: 'Product photo guide' },
  { file: 'people', alt: 'Original AI artwork of a portrait cutout shown on transparency', caption: 'Portraits and profile pictures.', href: '/remove-background-portraits/', link: 'Portrait guide' },
  { file: 'animals', alt: 'Original AI artwork of a squirrel cutout shown on transparency', caption: 'Pets and animal photos.', href: '/remove-background-animals/', link: 'Animal guide' },
  { file: 'graphics', alt: 'Original AI artwork of a graphic illustration cutout shown on transparency', caption: 'Graphics, artwork and lettering.', href: '/#workspace', link: 'Open the editor' },
] as const;

const examplesSection = '<section class="t-section t-section-wide t-example-gallery" aria-labelledby="t-examples-heading"><h2 class="t-heading" id="t-examples-heading">Transparent PNG examples by subject</h2><p>Every subject type has its own inspection points — product edges, hair, fur, whiskers or fine lettering. The subject guides below explain what to check before downloading. All artwork here is original AI-generated illustration, not measured model output.</p>' +
  '<ul class="t-examples">' + exampleArtwork.map(example => '<li><figure><img src="/artwork/gallery/' + example.file + '.webp" alt="' + escape(example.alt) + '" width="1536" height="1024" loading="lazy" decoding="async"><figcaption>' + escape(example.caption) + ' <a href="' + example.href + '">' + escape(example.link) + ' →</a></figcaption></figure></li>').join('') + '</ul>' +
  '<div class="t-example-links">' + exampleArtwork.map(example => '<a class="t-example-link" href="' + example.href + '"><span>' + escape(example.caption) + '</span><strong>' + escape(example.link) + ' →</strong></a>').join('') + '</div></section>';

const whySection = `<section class="t-section" aria-labelledby="t-why-heading"><h2 class="t-heading" id="t-why-heading">Why use Clearcutt to make transparent backgrounds</h2><p>Clearcutt is an independent, browser-based transparent background maker. It runs the workflow in your browser: the photo is processed on your device and never uploaded, the editor is free without an account, and downloads carry no watermark.</p><ul><li>Transparent PNG at your photo’s full output size, or an opaque JPG when you need one.</li><li>JPG exports can target a maximum file size in KB or exact pixel dimensions, with white padding when proportions require it.</li><li>Erase and Restore brushes, undo, reset cutout, background colors and background photos.</li><li>Standard (about 98 MB BiRefNet Lite) and Detailed (up to about 473 MB BiRefNet Detailed) models; Standard is the default.</li></ul><p>Current limits: one photo per run, no batch processing, no public API, no HEIC input and no iOS browsers. Desktop Chrome or Edge is recommended.</p><p><strong>Mask resolution:</strong> Clearcutt’s AI models generate the subject mask at an internal resolution of 512 pixels. The exported PNG can retain your original image dimensions, but very fine details may still need correction with the Erase and Restore brushes.</p></section>`;

const toolsSection = `<section class="t-section" aria-labelledby="t-tools-heading"><h2 class="t-heading" id="t-tools-heading">Editing tools: Erase, Restore, Trim and background replacement</h2><p>The editor opens as soon as processing finishes. The <strong>Erase</strong> brush removes leftover background fragments and the <strong>Restore</strong> brush brings back parts of the subject that were removed by mistake; adjust the brush size slider for fine edges and use Undo or Reset cutout to step back. Backgrounds can be swapped at any time: keep the checkerboard for transparency, pick white or a custom color, or add your own background photo. Trim empty edges crops unused canvas before download, and Original/Result comparison lets you verify every change.</p></section>`;

const useCasesSection = `<section class="t-section" aria-labelledby="t-usecases-heading"><h2 class="t-heading" id="t-usecases-heading">Ways to use a transparent PNG</h2><p>A cutout with real alpha transparency drops into designs without a visible rectangle around it. Common uses include <strong>ecommerce listings</strong> that need a consistent white or custom backdrop, <strong>logos and graphics</strong> placed over new layouts, <strong>presentation slides</strong>, <strong>social media posts</strong> and <strong>product catalogs</strong>. For marketplace-specific image rules, always check the platform’s own requirements — Clearcutt does not certify compliance.</p></section>`;

/**
 * Complete renderer for the transparent-background landing page. This is the
 * single implementation for the route: scripts/seo.ts delegates here directly,
 * so no second shell exists to drift out of sync. The page's informational
 * content is fully present in the initial HTML response; the editor bundle
 * only progressively enhances it.
 */
export function renderTransparentPage({ linksHtml, lastModified }: RenderOptions): string {
  const page: LegacyGuideSource = transparentPage;
  const [slug, title, description, sections, faqs = [], rawFields] = page;
  const fields: GuidePageFields = rawFields ?? {};
  const pageTitle = fields.metaTitle ?? title;
  const h1 = fields.h1 ?? title;
  const url = `${site}${slug}/`;

  const data: StructuredPage = {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    name: title,
    description,
    url,
    isPartOf: { '@id': `${site}#website` },
    breadcrumb: {
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Clearcutt Remove BG', item: site },
        { '@type': 'ListItem', position: 2, name: title, item: url },
      ],
    },
  };
  data.author = { '@type': 'Organization', '@id': `${site}#organization`, name: 'Clearcutt', url: site };
  data.publisher = { '@id': `${site}#organization` };
  data.dateModified = lastModified;
  data['@graph'] = [{
    '@type': 'FAQPage',
    '@id': `${url}#faq`,
    mainEntity: faqs.map(([question, answer]) => ({
      '@type': 'Question',
      name: question,
      acceptedAnswer: { '@type': 'Answer', text: answer },
    })),
  }];

  const faq = `<section class="faq" aria-labelledby="faq-heading"><h2 id="faq-heading">Frequently asked questions</h2>${faqs.map(([question, answer]) => `<h3>${escape(question)}</h3><p>${md(answer)}</p>`).join('')}</section>`;
  const pageMeta = `<p class="page-meta">Maintained by <a href="/about/#editorial-standards">Clearcutt</a> · Last updated <time datetime="${lastModified}">${new Date(`${lastModified}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })}</time></p>`;

  const hero = `<section class="t-hero" aria-labelledby="t-hero-heading"><div class="t-hero-copy"><p class="breadcrumb"><a href="/">Home</a><span aria-hidden="true"> / </span>${escape(title)}</p><h1 id="t-hero-heading">${escape(h1)}</h1><p class="t-intro">${escape(description)} Clearcutt’s editor runs right here: upload a photo, remove the background on your device, refine the cutout and download a transparent PNG at full size.</p><ul class="t-benefits"><li>Free to use — no watermark and no account required</li><li>Processed locally in your browser; your photo never touches a server</li><li>Erase, Restore, undo, trim and background replacement included</li><li>PNG for transparency or JPG for opaque images, without a watermark</li></ul>${sampleRail}<p class="t-specs">Supported input: JPG, PNG or WebP up to 20 MB and 25 megapixels · one photo per run · desktop Chrome or Edge recommended (iOS and HEIC are not supported).</p><p class="t-privacy">First use downloads the selected AI model to your browser — about 98 MB for Standard, up to about 473 MB for Detailed — and your browser may cache it for later runs. Nothing about your photo is sent anywhere.</p>${pageMeta}</div>${editorMount}</section>`;

  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escape(pageTitle)} | Clearcutt</title><meta name="description" content="${escape(description)}"><meta name="robots" content="index,follow,max-image-preview:large"><meta name="referrer" content="no-referrer"><meta property="og:site_name" content="Clearcutt"><meta property="og:title" content="${escape(pageTitle)} | Clearcutt"><meta property="og:description" content="${escape(description)}"><meta property="og:type" content="website"><meta property="og:url" content="${url}"><meta property="og:image" content="${socialImage}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="Clearcutt Remove BG — private, on-device image background removal"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${escape(pageTitle)} | Clearcutt"><meta name="twitter:description" content="${escape(description)}"><meta name="twitter:image" content="${socialImage}"><meta name="twitter:image:alt" content="Clearcutt Remove BG — private, on-device image background removal"><meta http-equiv="Content-Security-Policy" content="${transparentCsp}"><link rel="canonical" href="${url}">${faviconLinks}<link rel="stylesheet" href="${comparisonStylesheet}"><link rel="stylesheet" href="/assets/transparent-editor.css"><script type="application/ld+json">${JSON.stringify(data)}</script></head><body><a class="skip" href="#workspace">Skip to the transparent background maker</a><header class="t-header"><a class="brand" href="/"><span class="brand-icon" aria-hidden="true">◩</span> clearcutt.</a><nav class="t-nav" aria-label="Main"><a href="/#workspace">Background remover</a><a href="/how-to-remove-background/">How to use</a><a href="/#plans">Pricing</a><a href="/contact/">Contact</a><a class="t-nav-cta" href="#workspace">Make a transparent PNG</a></nav></header><main id="content" class="t-main">${hero}${benefitStrip}${demoSection}${stepsSection}${examplesSection}${whySection}${sections.slice(0,2).map(([heading, text]) => `<section class="t-section"><h2 class="t-heading">${escape(heading)}</h2><p>${md(text)}</p></section>`).join('')}${sections[2] ? `<section class="t-section"><h2 class="t-heading">${escape(sections[2][0])}</h2><p>${md(sections[2][1])}</p></section>` : ''}<div class="t-opaque-example-wrap">${renderOpaqueExampleSection()}</div>${toolsSection}${sections[3] ? `<section class="t-section"><h2 class="t-heading">${escape(sections[3][0])}</h2><p>${md(sections[3][1])}</p></section>` : ''}${useCasesSection}${sections[4] ? `<section class="t-section"><h2 class="t-heading">${escape(sections[4][0])}</h2><p>${md(sections[4][1])}</p></section>` : ''}${faq}<p><a class="cta" href="#workspace">Make a transparent PNG now ↑</a></p><aside aria-label="Related guides"><h2>Explore Clearcutt</h2><ul>${linksHtml}</ul></aside><section class="t-cta-final" aria-labelledby="t-final-heading"><h2 id="t-final-heading">Ready for a transparent background?</h2><p>The editor above runs on this page — your photo stays on your device.</p><p><a class="cta" href="#workspace">Upload an image ↑</a></p></section></main><footer class="t-footer"><a class="brand" href="/"><span class="brand-icon" aria-hidden="true">◩</span> clearcutt.</a><a href="/about/">About</a><a href="/privacy/">Privacy</a><a href="/contact/">Contact</a><a href="/THIRD_PARTY_NOTICES.md">Open-source notices</a></footer><script type="module" src="/assets/transparent-editor.js"></script></body></html>`;

  // The empty editorial marker convention is not used on this page; emails are
  // still protected for consistency with the shared renderer pipeline.
  return protectEmails(html);
}
