import { editorMount } from './transparent-renderer.ts';
import { carExamples, carExamplesBase } from './car-examples.ts';
import { escapeHtml, renderInlineMarkdown } from './html-utils.ts';
import { site, socialImage, faviconLinks } from './site-metadata.ts';
import type { GuideFaq, GuideSection } from './types.ts';

type CarPageOptions = Readonly<{
  title: string;
  description: string;
  h1: string;
  lastModified: string;
  sections: readonly GuideSection[];
  faqs: readonly GuideFaq[];
  linksHtml: string;
}>;

const faqAnswers = (faqs: readonly GuideFaq[]) => faqs.map(([question, answer]) => ({
  '@type': 'Question',
  name: question,
  acceptedAnswer: { '@type': 'Answer', text: answer },
}));

function renderCarExamples(): string {
  const examples = carExamples.slice(0, 2);
  return `<section class="car-examples" aria-labelledby="car-examples-heading">
    <div class="car-section-heading"><span class="car-kicker">START WITH YOUR OWN PHOTO</span><h2 id="car-examples-heading">Car photo examples</h2><p>These sample vehicle photos show the kinds of shapes and angles you can try. Upload your own image in the editor above to create and inspect its cutout.</p></div>
    <ul class="car-example-grid">${examples.map((example, index) => {
      const base = `${carExamplesBase}/${example.file}`;
      return `<li><figure class="car-example-card"><picture><source type="image/webp" srcset="${base}-480.webp 480w, ${base}-960.webp 960w" sizes="(max-width: 767px) calc(100vw - 48px), (max-width: 1100px) 44vw, 560px"><img src="${base}.jpg" alt="${escapeHtml(example.alt)}" width="${example.width}" height="${example.height}" ${index === 0 ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async"></picture><figcaption><span>0${index + 1} / SAMPLE VEHICLE</span><strong>${escapeHtml(example.caption)}</strong></figcaption></figure></li>`;
    }).join('')}</ul>
    <p class="car-example-note">These are sample source images, not before-and-after results. Your processed result depends on the photo, lighting and vehicle details.</p>
  </section>`;
}

export function renderCarPage(options: CarPageOptions): string {
  const { title, description, h1, lastModified, sections, faqs, linksHtml } = options;
  const url = `${site}remove-background-cars/`;
  const pageTitle = 'Car Background Remover: Free Car Photo Background Removal';
  const dateLabel = new Date(`${lastModified}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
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
      url: `${site}${carExamplesBase.slice(1)}/car-example-01-silver-electric-crossover.jpg`,
      name: carExamples[0].alt,
      width: carExamples[0].width,
      height: carExamples[0].height,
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
        name: 'Clearcutt Car Background Remover',
        url,
        applicationCategory: 'MultimediaApplication',
        operatingSystem: 'Browser-based',
        browserRequirements: 'Desktop Chrome or Edge recommended. JPG, PNG and WebP images are supported; iOS browsers and HEIC are not supported.',
        description: 'Remove a car photo background in the browser, refine the vehicle mask with Erase and Restore, and export a transparent PNG or solid-background JPG. Processing runs on the user’s device.',
        offers: { '@type': 'Offer', price: '0', priceCurrency: 'INR' },
      },
      {
        '@type': 'HowTo',
        name: 'How to remove a car photo background',
        description: 'Use Clearcutt to remove a background from one car photo at a time in your browser.',
        step: [
          { '@type': 'HowToStep', position: 1, name: 'Upload a car photo', text: 'Choose a sharp JPG, PNG or WebP photo with one vehicle fully in frame.' },
          { '@type': 'HowToStep', position: 2, name: 'Run background removal', text: 'Choose Standard or Detailed and let the AI model process the photo on your device.' },
          { '@type': 'HowToStep', position: 3, name: 'Inspect the vehicle edges', text: 'Compare Original and Result. Check glass, mirrors, wheel spokes and gaps under the car, then use Erase or Restore to refine the mask.' },
          { '@type': 'HowToStep', position: 4, name: 'Choose a background and export', text: 'Keep transparency or choose a solid colour, then download a PNG or JPG without a watermark.' },
        ],
      },
      { '@type': 'FAQPage', '@id': `${url}#faq`, mainEntity: faqAnswers(faqs) },
    ],
  };
  const editor = editorMount;
  const sectionHtml = sections.map(([heading, body]) => `<section class="car-content-section"><h2>${escapeHtml(heading)}</h2><p>${renderInlineMarkdown(body)}</p></section>`).join('');
  const faqHtml = `<section class="faq" id="car-faq" aria-labelledby="faq-heading"><span class="car-kicker">QUICK ANSWERS</span><h2 id="faq-heading">Car background remover FAQs</h2>${faqs.map(([question, answer]) => `<details><summary>${escapeHtml(question)}</summary><p>${escapeHtml(answer)}</p></details>`).join('')}</section>`;

  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escapeHtml(pageTitle)} | Clearcutt</title><meta name="description" content="${escapeHtml(description)}"><meta name="robots" content="index,follow,max-image-preview:large"><meta name="referrer" content="no-referrer"><meta property="og:site_name" content="Clearcutt"><meta property="og:title" content="${escapeHtml(pageTitle)} | Clearcutt"><meta property="og:description" content="${escapeHtml(description)}"><meta property="og:type" content="website"><meta property="og:url" content="${url}"><meta property="og:image" content="${site}${carExamplesBase.slice(1)}/car-example-01-silver-electric-crossover.jpg"><meta property="og:image:width" content="${carExamples[0].width}"><meta property="og:image:height" content="${carExamples[0].height}"><meta property="og:image:alt" content="${escapeHtml(carExamples[0].alt)}"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${escapeHtml(pageTitle)} | Clearcutt"><meta name="twitter:description" content="${escapeHtml(description)}"><meta name="twitter:image" content="${site}${carExamplesBase.slice(1)}/car-example-01-silver-electric-crossover.jpg"><link rel="canonical" href="${url}">${faviconLinks}<link rel="stylesheet" href="/assets/transparent-editor.css"><link rel="stylesheet" href="/car-page.css"><script type="application/ld+json">${JSON.stringify(data)}</script></head><body class="car-page"><a class="car-skip" href="#car-content">Skip to the car background remover</a><header class="car-header"><a class="car-brand" href="/"><span aria-hidden="true">◩</span> clearcutt.</a><nav aria-label="Main navigation"><a href="/#workspace">Remove background</a><a href="/transparent-background/">Transparent PNG</a><a href="/how-to-remove-background/">How to use</a><a class="car-nav-cta" href="#workspace">Open the tool ↗</a></nav></header><main id="car-content" class="car-main"><section class="car-hero" aria-labelledby="car-title"><div class="car-intro"><p class="car-breadcrumb"><a href="/">Home</a><span aria-hidden="true"> / </span>Car Background Remover</p><p class="car-eyebrow">✦ FREE CAR PHOTO BACKGROUND TOOL</p><h1 id="car-title">${escapeHtml(h1)}</h1><p class="car-lead">${escapeHtml(description)}</p><div class="car-benefits"><span>✓ Free · no watermark</span><span>✓ Runs on your device</span><span>✓ Transparent PNG or solid background</span></div><p class="car-page-meta">Maintained by <a href="/about/#editorial-standards">Clearcutt</a> · Updated <time datetime="${lastModified}">${dateLabel}</time></p></div><section class="car-editor" aria-labelledby="car-editor-heading"><div class="car-editor-heading"><div><span class="car-kicker">YOUR CAR PHOTO TOOL</span><h2 id="car-editor-heading">Remove a car background</h2></div><span class="car-free-pill">FREE · NO WATERMARK</span></div><div class="car-editor-frame">${editor}</div><p class="car-editor-note">Upload one car photo to start. The first run downloads the AI model to your browser; your selected photo stays on this device.</p></section></section><section class="car-trust-strip" aria-label="Clearcutt features"><span>✦ No watermark</span><span>♧ Photo stays on your device</span><span>⇧ PNG and JPG downloads</span><span>◉ No sign-up required</span></section>${renderCarExamples()}section class="car-content">${sectionHtml}</section>${faqHtml}<section class="car-final-cta"><div><span class="car-kicker">READY TO TRY IT?</span><h2>Remove the background from your car photo</h2><p>Upload a clear vehicle photo and inspect the result before downloading.</p></div><a href="#workspace">Open the car photo tool ↑</a></section><aside class="car-related" aria-label="Related guides"><h2>Explore Clearcutt</h2><ul>${linksHtml}</ul></aside></main><footer class="car-footer"><a class="car-brand" href="/"><span aria-hidden="true">◩</span> clearcutt.</a><p>Clearcutt is an independent browser-based background editor.</p><nav aria-label="Footer"><a href="/about/">About</a><a href="/privacy/">Privacy</a><a href="/contact/">Contact</a><a href="/THIRD_PARTY_NOTICES.md">Open-source notices</a></nav></footer><script type="module" src="/assets/transparent-editor.js"></script></body></html>`;
}
