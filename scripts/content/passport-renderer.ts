import { editorMount, transparentCsp } from './transparent-renderer.ts';
import { comparisonStylesheet } from './guide-styles.ts';

type PassportPageOptions = Readonly<{
  title: string;
  description: string;
  h1: string;
  lead: string;
  lastModified: string;
  editorialDate: string;
  indiaBody: string;
  faqs: readonly (readonly [string, string])[];
  linksHtml: string;
}>;

const site = 'https://clearcutt.in/';
const socialImage = `${site}artwork/clearcut-social-card.png`;
const faviconLinks = '<link rel="icon" type="image/png" sizes="512x512" href="/favicon-512.png"><link rel="icon" href="/favicon.ico" sizes="any"><link rel="icon" href="/favicon.svg" type="image/svg+xml"><link rel="icon" href="/favicon-48.png" type="image/png" sizes="48x48"><link rel="apple-touch-icon" href="/apple-touch-icon.png" sizes="180x180">';
const escape = (value: string): string => value
  .replaceAll('&', '&amp;')
  .replaceAll('<', '&lt;')
  .replaceAll('"', '&quot;');

const faqAnswers = (faqs: PassportPageOptions['faqs']) => faqs.map(([question, answer]) => ({
  '@type': 'Question',
  name: question,
  acceptedAnswer: { '@type': 'Answer', text: answer },
}));

/**
 * A task-first landing page for the passport/exam white-background query.
 * It reuses the shared, on-device editor and keeps compliance guidance directly
 * after the tool. The before/after art is illustrative, not an official photo.
 */
export function renderPassportPage(options: PassportPageOptions): string {
  const {
    title, description, h1, lead, lastModified, editorialDate, indiaBody, faqs, linksHtml,
  } = options;
  const url = `${site}passport-exam-form-white-background/`;
  const pageTitle = `${title} | Clearcutt`;
  const editor = editorMount
    .replace(
      '<img id="original" alt="Original photo for comparison" hidden>',
      '<img id="original" src="/artwork/guides/passport-before.webp" alt="Original photo for comparison" width="480" height="640" loading="lazy" decoding="async" hidden>',
    )
    .replace('id="workspace" data-mode="upload"', 'id="workspace" data-mode="upload" data-default-background="white"')
    .replace('class="swatch checker selected"', 'class="swatch checker"')
    .replace('class="swatch white"', 'class="swatch white selected"')
    .replaceAll('<details class="jpg-size">', '<details class="jpg-size" open>')
    .replace(
      '<div class="file-spec">JPG, PNG or WebP · Up to 20 MB / 25 MP</div>',
      '<div class="file-spec">JPG, PNG or WebP · Up to 20 MB / 25 MP</div><p class="p-mini-warning">White is selected automatically after processing. Only use an edited upload when your official instructions allow it—not for required live camera captures.</p>',
    )
    .replace(
      '<button class="primary" id="download">Download PNG <span>↓</span></button><button class="secondary jpg-download" id="download-jpg">Download JPG <span aria-hidden="true">↓</span></button>',
      '<button class="primary jpg-download" id="download-jpg">Download JPG <span aria-hidden="true">↓</span></button><button class="secondary" id="download">Download PNG <span>↓</span></button>',
    );

  const howTo = {
    '@type': 'HowTo',
    name: 'How to prepare a white-background exam photo when editing is permitted',
    description: 'Use Clearcutt only for a separate uploaded portrait when the current authority instructions permit background editing. Required live captures and unaltered passport photos must follow the official process.',
    step: [
      { '@type': 'HowToStep', position: 1, name: 'Choose an uploaded photo', text: 'Select a clear, front-facing JPG, PNG or WebP photo. Do not use an existing portrait when the portal specifically requires a live camera capture.' },
      { '@type': 'HowToStep', position: 2, name: 'Process the background locally', text: 'Clearcutt runs its AI background-removal model in your browser. Your selected photo and edits stay in browser memory on your device.' },
      { '@type': 'HowToStep', position: 3, name: 'Choose white', text: 'The White background is preselected on this page and fills the background with solid #ffffff. Use it only when the current application instructions allow an edited upload.' },
      { '@type': 'HowToStep', position: 4, name: 'Inspect the portrait framing', text: 'Compare Original and Result, correct the subject edge with Restore or Erase, and leave Trim empty edges unchecked to preserve head and shoulder margin.' },
      { '@type': 'HowToStep', position: 5, name: 'Set JPG dimensions and file size', text: 'Enter both required pixel dimensions and optionally set a maximum KB limit. Download JPG and verify the exported size and framing against the current notice.' },
    ],
  };
  const data = {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    name: pageTitle,
    description,
    url,
    inLanguage: 'en',
    isPartOf: { '@id': `${site}#website` },
    author: { '@type': 'Organization', '@id': `${site}#organization`, name: 'Clearcutt', url: site },
    publisher: { '@id': `${site}#organization` },
    dateModified: lastModified,
    primaryImageOfPage: {
      '@type': 'ImageObject',
      url: `${site}artwork/guides/passport-after.webp`,
      name: 'Illustrative portrait with a white background, not an official ID-photo example',
      width: 480,
      height: 640,
    },
    breadcrumb: {
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Clearcutt', item: site },
        { '@type': 'ListItem', position: 2, name: title, item: url },
      ],
    },
    '@graph': [
      {
        '@type': 'BreadcrumbList',
        '@id': `${url}#breadcrumb`,
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Clearcutt', item: site },
          { '@type': 'ListItem', position: 2, name: title, item: url },
        ],
      },
      {
        '@type': 'WebApplication',
        '@id': `${url}#application`,
        name: 'Clearcutt White Background Maker',
        url,
        applicationCategory: 'MultimediaApplication',
        operatingSystem: 'Browser-based',
        browserRequirements: 'Desktop Chrome or Edge recommended. Supported Android Chrome devices may work; iOS/iPadOS browsers and HEIC images are not supported.',
        description: 'Apply a solid white background to an uploaded portrait locally in the browser when the receiving portal permits editing. Set JPG pixel dimensions and a maximum KB size.',
        offers: { '@type': 'Offer', price: '0', priceCurrency: 'INR' },
      },
      howTo,
      {
        '@type': 'FAQPage',
        '@id': `${url}#faq`,
        mainEntity: faqAnswers(faqs),
      },
    ],
  };

  const faqHtml = `<section class="p-section p-faq" aria-labelledby="faq-heading"><div class="p-section-heading"><span class="p-kicker">QUICK ANSWERS</span><h2 id="faq-heading">Passport & exam photo questions</h2></div>${faqs.map(([question, answer]) => `<details class="p-faq-item"><summary>${escape(question)}</summary><p>${escape(answer)}</p></details>`).join('')}</section>`;
  const pageMeta = `<p class="p-page-meta">Maintained by <a href="/about/#editorial-standards">Clearcutt</a> · Updated <time datetime="${lastModified}">${new Date(`${lastModified}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })}</time></p>`;
  const editorialNote = `<p class="p-editorial-note">Editorially checked on ${editorialDate}. Product behaviour can change; always follow the latest official portal notice.</p>`;

  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escape(pageTitle)}</title><meta name="description" content="${escape(description)}"><meta name="robots" content="index,follow,max-image-preview:large"><meta name="referrer" content="no-referrer"><meta property="og:site_name" content="Clearcutt"><meta property="og:title" content="${escape(pageTitle)}"><meta property="og:description" content="${escape(description)}"><meta property="og:type" content="website"><meta property="og:url" content="${url}"><meta property="og:image" content="${socialImage}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="Clearcutt — private, on-device image background removal"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${escape(pageTitle)}"><meta name="twitter:description" content="${escape(description)}"><meta name="twitter:image" content="${socialImage}"><meta http-equiv="Content-Security-Policy" content="${transparentCsp.replace("default-src 'self'","default-src 'none'")}"><link rel="canonical" href="${url}">${faviconLinks}<link rel="stylesheet" href="${comparisonStylesheet}"><link rel="stylesheet" href="/assets/transparent-editor.css"><link rel="stylesheet" href="/passport-page.css"><script type="application/ld+json">${JSON.stringify(data)}</script></head><body class="passport-page"><a class="p-skip" href="#p-content">Skip to the photo tool</a><header class="p-header"><a class="p-brand" href="/"><span aria-hidden="true">◩</span> clearcutt.</a><nav aria-label="Main navigation"><a href="/#workspace">Remove background</a><a href="/transparent-background/">Transparent PNG</a><a href="/how-to-remove-background/">How to use</a><a class="p-nav-cta" href="#workspace">Open the tool <span aria-hidden="true">↗</span></a></nav></header><main id="p-content" class="p-main"><section class="p-hero" aria-labelledby="p-title"><div class="p-intro"><p class="breadcrumb"><a href="/">Home</a><span aria-hidden="true"> / </span>Passport & Exam Photo</p><p class="p-eyebrow"><span aria-hidden="true">✦</span> WHITE BACKGROUND PHOTO TOOL</p><h1 id="p-title">${escape(h1)}</h1><p class="p-lead">${escape(lead)}</p><div class="p-benefits" aria-label="Tool benefits"><span><b aria-hidden="true">✓</b> Pure white #ffffff</span><span><b aria-hidden="true">✓</b> JPG pixels & KB controls</span><span><b aria-hidden="true">✓</b> Processed on your device</span></div>${pageMeta}${editorialNote}</div><div class="p-hero-body"><section class="p-showcase" aria-label="Illustrative portrait background comparison"><div class="p-showcase-head"><div><span class="p-kicker">SEE THE DIFFERENCE</span><h2>From everyday photo to clean white</h2></div><span class="p-demo-tag">Illustrative demo</span></div><div class="p-showcase-grid"><figure class="p-photo-card"><div class="p-photo-label"><span>01</span> Original</div><img src="/artwork/guides/passport-before.webp" width="480" height="640" alt="AI-generated illustrative portrait against a soft neutral background, before a white-background change" fetchpriority="high" decoding="async"><figcaption>Original portrait background</figcaption></figure><div class="p-between" aria-hidden="true">→</div><figure class="p-photo-card p-photo-card-after"><div class="p-photo-label"><span>02</span> White background</div><img src="/artwork/guides/passport-after.webp" width="480" height="640" alt="The same AI-generated illustrative portrait against a solid white background; not an official passport-photo example" loading="lazy" decoding="async"><figcaption>Solid #ffffff backdrop</figcaption></figure></div><p class="p-art-caption">Illustrative artwork only. It is not a real applicant photo, official size template or acceptance example.</p></section><section class="p-editor-col" aria-labelledby="p-editor-heading"><div class="p-editor-heading"><div><span class="p-kicker">YOUR PHOTO TOOL</span><h2 id="p-editor-heading">Make the background white</h2></div><span class="p-free-pill">FREE · NO WATERMARK</span></div><div class="p-editor-frame">${editor}</div><p class="p-editor-footnote">First use downloads the AI model to your browser. Your selected photo is not sent to Clearcutt.</p></section><section class="p-compliance" id="passport-photo-rules" aria-labelledby="p-compliance-heading"><div class="p-compliance-icon" aria-hidden="true">!</div><div><span class="p-kicker">CHECK THE OFFICIAL RULES FIRST</span><h2 id="p-compliance-heading">Important: some passport and exam photos must not be edited</h2><p>Clearcutt is not certified by Passport Seva, UPSC, SSC, IBPS or NTA and cannot guarantee acceptance. Passport Seva's ICAO upload guidance says passport photos should be unaltered by computer software. Some recruitment workflows require a live photo captured in the application. Use this editor only for a separate uploaded portrait when the current official notice explicitly allows background editing.</p><a href="#mandatory-portal-warning-before-editing">Read the official-rule summary below ↓</a></div></section></div></section><section class="p-trust-strip" aria-label="Clearcutt features"><span>✦ No watermark</span><span>♧ Photo stays on your device</span><span>⇧ JPG dimensions & KB limit</span><span>◉ No sign-up required</span></section>${indiaBody}<section class="p-howto-visual" aria-labelledby="p-howto-heading"><div class="p-section-heading"><span class="p-kicker">A SIMPLE WORKFLOW</span><h2 id="p-howto-heading">Three things to do when an edited upload is allowed</h2><p>Keep the task visual and check the final file against the exact notice.</p></div><div class="p-workflow-grid"><article><span class="p-workflow-number">01</span><div class="p-workflow-icon" aria-hidden="true">⇧</div><h3>Upload your portrait</h3><p>Choose a sharp, front-facing JPG, PNG or WebP photo.</p></article><article><span class="p-workflow-number">02</span><div class="p-workflow-icon p-workflow-icon-white" aria-hidden="true">▢</div><h3>Choose white</h3><p>Clearcutt applies a solid #ffffff background locally in your browser.</p></article><article><span class="p-workflow-number">03</span><div class="p-workflow-icon" aria-hidden="true">↓</div><h3>Set & download</h3><p>Enter the required JPG pixels and maximum KB, then verify the export.</p></article></div></section>${faqHtml}<section class="p-final-cta"><div><span class="p-kicker">READY WHEN THE RULES ALLOW</span><h2>Prepare your white-background JPG</h2><p>Use the editor above only for photo uploads where editing is permitted.</p></div><a class="p-final-button" href="#workspace">Back to the photo tool ↑</a></section><aside class="p-related" aria-label="Related guides"><h2>Explore Clearcutt</h2><ul>${linksHtml}</ul></aside></main><footer class="p-footer"><a class="p-brand" href="/"><span aria-hidden="true">◩</span> clearcutt.</a><p>Clearcutt (clearcutt.in) is an independent browser-based background editor.</p><nav aria-label="Footer"><a href="/about/">About</a><a href="/privacy/">Privacy</a><a href="/contact/">Contact</a><a href="/THIRD_PARTY_NOTICES.md">Open-source notices</a></nav></footer><script type="module" src="/assets/transparent-editor.js"></script></body></html>`;
  return html;
}
