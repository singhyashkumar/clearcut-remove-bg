import { escapeHtml } from './html-utils.ts';

type HeroOptions = Readonly<{
  title: string;
  h1: string;
  leadHtml: string;
  pageMeta: string;
}>;

const categories = [
  { key: 'products', label: 'Products', detail: 'Catalog photos and clean edges', alt: 'Original Clearcutt product illustration on a transparent background' },
  { key: 'people', label: 'People', detail: 'Portraits, hair and clothing', alt: 'Original Clearcutt portrait illustration on a transparent background' },
  { key: 'animals', label: 'Animals', detail: 'Pets, fur and whiskers', alt: 'Original Clearcutt animal illustration on a transparent background' },
  { key: 'cars', label: 'Cars', detail: 'Vehicle photos and glass edges', alt: 'Original Clearcutt car illustration on a transparent background' },
  { key: 'graphics', label: 'Graphics', detail: 'Artwork and lettering', alt: 'Original Clearcutt graphic illustration on a transparent background' },
] as const;

export function subpageCategory(slug: string): string {
  if (slug.includes('animal') || slug.includes('pet')) return 'animals';
  if (slug.includes('portrait') || slug.includes('passport') || slug.includes('photo-ka-background')) return 'people';
  if (slug.includes('product') || slug.includes('amazon') || slug.includes('flipkart') || slug.includes('meesho')) return 'products';
  if (slug.includes('signature')) return 'graphics';
  return 'products';
}

export function renderSubpageHeader(): string {
  return '<header class="cc-site-header">' +
    '<a class="cc-brand" href="/" aria-label="Clearcutt home"><span aria-hidden="true">◩</span> clearcutt.</a>' +
    '<nav class="cc-desktop-nav" aria-label="Main navigation">' +
      '<a href="/#workspace">Remove background</a><a href="/#how">How it works</a><a href="/#plans">Pricing</a><a href="/contact/">Contact</a>' +
    '</nav>' +
    '<a class="cc-header-cta" href="#workspace">Try it free <span aria-hidden="true">↗</span></a>' +
    '<details class="cc-mobile-menu"><summary>Menu <span aria-hidden="true">+</span></summary><nav aria-label="Mobile navigation">' +
      '<a href="/#workspace">Remove background</a><a href="/#how">How it works</a><a href="/#plans">Pricing</a><a href="/how-to-remove-background/">Guides &amp; help</a><a href="/contact/">Contact support</a>' +
    '</nav></details>' +
  '</header>';
}

export function renderSubpageHero(options: HeroOptions): string {
  return '<section class="cc-page-hero" aria-labelledby="cc-page-title">' +
    '<div class="cc-page-hero-copy">' +
      '<p class="breadcrumb"><a href="/">Home</a><span aria-hidden="true"> / </span>' + escapeHtml(options.title) + '</p>' +
      '<p class="cc-eyebrow"><span aria-hidden="true">✦</span> CLEARCUTT · FREE BACKGROUND REMOVER</p>' +
      '<h1 id="cc-page-title">' + escapeHtml(options.h1) + '</h1>' +
      '<div class="cc-page-lead">' + options.leadHtml + '</div>' +
      '<div class="cc-page-benefits"><span>✓ Free · no watermark</span><span>✓ No account required</span><span>✓ Photo stays on your device</span></div>' +
      options.pageMeta +
      '<a class="cc-primary-link" href="#workspace">Open the free editor <span aria-hidden="true">↑</span></a>' +
    '</div>' +
    '<figure class="cc-page-demo" aria-label="Clearcutt background removal demonstration">' +
      '<div class="cc-page-demo-frame"><img src="/artwork/hero-demo.jpg" data-cc-hero-demo data-gif-src="/artwork/hero-demo.gif" width="360" height="202" alt="Clearcutt background-removal demonstration preview" fetchpriority="high" decoding="async">' +
      '<button type="button" class="cc-demo-play" data-cc-play-demo><span aria-hidden="true">▶</span> Play demo</button></div>' +
      '<figcaption>Illustrative product demo. Your own photo is processed locally in your browser.</figcaption>' +
    '</figure>' +
  '</section>';
}

export function renderSubpageEditor(editorHtml: string): string {
  return '<section class="cc-editor-section" aria-labelledby="cc-editor-heading">' +
    '<div class="cc-section-heading cc-editor-heading"><div><p class="cc-eyebrow">YOUR PHOTO TOOL</p><h2 id="cc-editor-heading">Remove the background in your browser</h2><p>Upload, refine the result and download a PNG or JPG without a watermark.</p></div><span class="cc-free-pill">FREE · NO WATERMARK</span></div>' +
    '<div class="cc-editor-card">' + editorHtml + '</div>' +
    '<p class="cc-editor-note">First use downloads the selected AI model to your browser. Your chosen photo, mask and edits stay on this device.</p>' +
  '</section>';
}

export function renderSubpageTrustStrip(): string {
  return '<div class="cc-trust-strip" role="list">' +
    '<span role="listitem">✧ No watermark</span><span role="listitem">◇ No account required</span><span role="listitem">↙ PNG and JPG downloads</span><span role="listitem">♧ Processed on your device</span>' +
  '</div>';
}

export function renderSubpageVideoSection(): string {
  return '<section class="cc-home-section cc-demo-section" aria-labelledby="cc-demo-heading">' +
    '<div class="cc-demo-section-copy"><p class="cc-eyebrow">SEE THE WORKFLOW</p><h2 id="cc-demo-heading">Picture a new setting</h2><p>Watch how a background-free subject can be used on a fresh canvas. The animation is a product illustration, not a measured result from your own photo.</p><a class="cc-text-link" href="#workspace">Try it with your photo →</a></div>' +
    '<figure class="cc-page-demo"><div class="cc-page-demo-frame"><img src="/artwork/hero-demo.jpg" data-cc-hero-demo data-gif-src="/artwork/hero-demo.gif" width="360" height="202" alt="Animated Clearcutt background-removal product demonstration preview" loading="lazy" decoding="async"><button type="button" class="cc-demo-play" data-cc-play-demo><span aria-hidden="true">▶</span> Play demo</button></div><figcaption>Original Clearcutt demo artwork. It is not a customer photo or a benchmark.</figcaption></figure>' +
  '</section>';
}

export function renderSubpageHomeSections(initialCategory = 'products', includeVideo = true): string {
  const selected = categories.find(item => item.key === initialCategory) || categories[0];
  const tabs = categories.map((item, index) =>
    '<button type="button" id="cc-quality-tab-' + item.key + '" role="tab" data-cc-category="' + item.key + '" aria-controls="cc-quality-frame" aria-selected="' + String(item.key === selected.key) + '" tabindex="' + (item.key === selected.key ? '0' : '-1') + '">' + item.label + '</button>'
  ).join('');
  const gallery = categories.map(item =>
    '<figure class="cc-inspiration-card"><img src="/artwork/gallery/' + item.key + '.webp" width="1536" height="1024" loading="lazy" decoding="async" alt="' + escapeHtml(item.alt) + '"><figcaption><strong>' + item.label + '</strong><span>' + item.detail + '</span></figcaption></figure>'
  ).join('');
  const useCases = [
    { href: '/remove-background-products/', icon: '▧', title: 'Product photos', copy: 'Create clean catalog cutouts and white or transparent backgrounds.' },
    { href: '/remove-background-portraits/', icon: '◎', title: 'Portraits', copy: 'Inspect hair, glasses and clothing before saving a profile image.' },
    { href: '/remove-background-animals/', icon: '♧', title: 'Pets and animals', copy: 'Check fur, whiskers, paws and small gaps around the subject.' },
    { href: '/remove-background-from-signature-png/', icon: '✎', title: 'Signatures and graphics', copy: 'Check thin strokes carefully; transparent ink-only extraction is not guaranteed.' },
  ].map(item =>
    '<a class="cc-use-card" href="' + item.href + '"><span class="cc-use-icon" aria-hidden="true">' + item.icon + '</span><strong>' + item.title + '</strong><span>' + item.copy + '</span><em>Explore guide →</em></a>'
  ).join('');
  return renderSubpageTrustStrip() + (includeVideo ? renderSubpageVideoSection() : '') +
    '<section class="cc-home-section cc-quality-section" id="cc-quality" aria-labelledby="cc-quality-heading">' +
      '<div class="cc-section-heading"><p class="cc-eyebrow">SEE THE POSSIBILITIES</p><h2 id="cc-quality-heading">Stunning quality, across different subjects</h2><p>Switch the example and move the slider to compare the same original artwork on a studio background and a transparency preview.</p></div>' +
      '<div class="cc-quality-tabs" role="tablist" aria-label="Photo categories">' + tabs + '</div>' +
      '<div class="cc-quality-frame checker" id="cc-quality-frame" role="tabpanel" aria-labelledby="cc-quality-tab-' + selected.key + '" data-cc-quality data-cc-category="' + selected.key + '" style="--cc-split:50%;--cc-backdrop:#dce8d8">' +
        '<img class="cc-quality-after" data-cc-quality-after src="/artwork/gallery/' + selected.key + '.webp" width="1536" height="1024" loading="lazy" decoding="async" alt="' + escapeHtml(selected.alt) + '">' +
        '<div class="cc-quality-before" data-cc-quality-before><img src="/artwork/gallery/' + selected.key + '.webp" width="1536" height="1024" loading="lazy" decoding="async" alt="" aria-hidden="true"></div>' +
        '<span class="cc-quality-label cc-quality-label-before">Studio background</span><span class="cc-quality-label cc-quality-label-after">Transparency preview</span>' +
        '<input type="range" min="0" max="100" value="50" data-cc-quality-slider aria-label="Reveal studio background or transparency" aria-valuetext="50% studio background visible">' +
      '</div>' +
      '<p class="cc-disclaimer">Original AI-generated Clearcutt artwork. These examples illustrate background choices; they are not measured model outputs.</p>' +
    '</section>' +
    '<section class="cc-home-section cc-feature-section" aria-labelledby="cc-feature-heading">' +
      '<div class="cc-feature-copy"><p class="cc-eyebrow">ALL-IN-ONE BACKGROUND REMOVER &amp; EDITOR</p><h2 id="cc-feature-heading">All-in-one AI background remover &amp; editor</h2>' +
        '<p>Keep the background transparent, choose pure white, try a custom colour, or add a photo of your own. Refine the cutout with Erase and Restore before you export.</p>' +
        '<p>Use Original and Result to check the edge. PNG keeps transparency; JPG is an opaque image and fills transparent areas with white.</p>' +
        '<a class="cc-text-link" href="#workspace">Try the background remover →</a></div>' +
      '<figure class="cc-finish-preview" data-cc-finish="transparent"><div class="cc-finish-stage"><span>A new backdrop. Your style.</span><img src="/artwork/finish-sneaker.webp" width="1448" height="1086" alt="Original ivory running sneaker illustration with rust-orange and deep-green accents" loading="lazy" decoding="async"></div>' +
        '<fieldset><legend>Choose a background</legend>' +
        '<button type="button" data-cc-finish-color="transparent" aria-pressed="true"><i class="cc-finish-dot cc-transparent-dot"></i>Transparent</button>' +
        '<button type="button" data-cc-finish-color="white" aria-pressed="false"><i class="cc-finish-dot cc-white-dot"></i>White</button>' +
        '<button type="button" data-cc-finish-color="sage" aria-pressed="false"><i class="cc-finish-dot cc-sage-dot"></i>Sage</button>' +
        '<button type="button" data-cc-finish-color="blush" aria-pressed="false"><i class="cc-finish-dot cc-blush-dot"></i>Blush</button></fieldset>' +
        '<p class="cc-finish-status" data-cc-finish-status role="status" aria-live="polite">Transparent background</p>' +
        '<figcaption>Original AI artwork. This is a background preview, not an inference result.</figcaption></figure>' +
    '</section>' +
    '<section class="cc-home-section cc-use-section" aria-labelledby="cc-use-heading"><div class="cc-section-heading"><p class="cc-eyebrow">ONE TOOL, MANY USES</p><h2 id="cc-use-heading">One tool, endless uses</h2><p>Start with a product, portrait, pet or graphic. The same browser editor gives you the controls to refine an edge and select a new background.</p></div><div class="cc-use-grid">' + useCases + '</div></section>' +
    '<section class="cc-home-section cc-how-section" id="cc-how" aria-labelledby="cc-how-heading"><div class="cc-section-heading"><p class="cc-eyebrow">A SIMPLE WORKFLOW</p><h2 id="cc-how-heading">How it works</h2><p>Three steps from an original photo to a background-free download.</p></div>' +
      '<div class="cc-how-grid">' +
        '<article><img src="/artwork/how-to/upload.webp" width="640" height="480" loading="lazy" decoding="async" alt="Illustration of selecting a photo to upload"><span>01</span><h3>Upload your photo</h3><p>Choose a JPG, PNG or WebP. You can also drag a file into the editor or paste an image.</p></article>' +
        '<article><img src="/artwork/how-to/refine.webp" width="640" height="480" loading="lazy" decoding="async" alt="Illustration of refining the background-removal result"><span>02</span><h3>Make it your own</h3><p>Compare Original and Result, refine with Erase or Restore, and choose transparency or a new background.</p></article>' +
        '<article><img src="/artwork/how-to/download.webp" width="640" height="480" loading="lazy" decoding="async" alt="Illustration of exporting a transparent PNG"><span>03</span><h3>Download your PNG</h3><p>Save a full-output-size PNG without a watermark, or choose JPG for an opaque image.</p></article>' +
      '</div>' +
    '</section>' +
    '<section class="cc-home-section cc-inspiration-section" aria-labelledby="cc-inspiration-heading"><div class="cc-section-heading"><p class="cc-eyebrow">EXPLORE THE EXAMPLES</p><h2 id="cc-inspiration-heading">Picture a new setting</h2><p>Preview different subjects and backgrounds before you try the editor with your own photo.</p></div><div class="cc-inspiration-grid">' + gallery + '</div></section>' +
    '<section class="cc-subpage-final-cta"><div><p class="cc-eyebrow">READY TO START?</p><h2>Give your image a fresh start</h2><p>Open the editor above, upload one photo and make the background your own.</p></div><a href="#workspace">Upload your image ↑</a></section>';
}

export function renderSubpageFloatingCta(): string {
  return '<a class="cc-floating-cta" data-cc-floating-cta href="#workspace" aria-label="Open the free Clearcutt background remover"><span>Ready to edit?</span><strong>Open the free editor ↑</strong></a>';
}

export function renderSubpageFooter(): string {
  return '<footer class="cc-subpage-footer"><a class="cc-brand" href="/"><span aria-hidden="true">◩</span> clearcutt.</a><span>Remove the background. Keep the possibilities.</span><nav aria-label="Footer navigation"><a href="/about/">About</a><a href="/privacy/">Privacy</a><a href="/contact/">Contact</a><a href="/THIRD_PARTY_NOTICES.md">Open-source notices</a></nav></footer>';
}
