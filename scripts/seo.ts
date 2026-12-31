import type { Plugin } from 'vite';
import type { EvidenceImage, EvidenceTable, GuideFaq, GuideSection, LegacyGuideSource } from './content/types.ts';
import { escapeHtml, renderInlineMarkdown, protectEmails } from './content/html-utils.ts';
import { site, socialImage, faviconLinks } from './content/site-metadata.ts';
import { editorMount, transparentCsp } from './content/transparent-renderer.ts';
import { renderSubpageHeader, renderSubpageHero, renderSubpageEditor, renderSubpageHomeSections, renderSubpageFloatingCta, renderSubpageFooter, subpageCategory } from './content/subpage-experience.ts';

type ContextualLink = { href: string; anchorText: string; placement: string };
type IndiaSection = {
 id: string;
 heading: string;
 callout?: { level: string; text: string };
 paragraphs?: string[];
 bullets?: string[];
 sourceIds?: string[];
 contextualLinks?: ContextualLink[];
};
type IndiaSource = {
 slug: string; canonicalUrl: string; title: string; metaTitle?: string; description: string; h1: string; lang: string; lead: string;
 sections: IndiaSection[];
 contextualLinks?: ContextualLink[];
 faqs?: { question: string; answer: string }[];
 verifiedDate?: string;
};
type PageFields = {
 slug: string; title: string; description: string; metaTitle: string; h1: string; lang: string;
 faqs: readonly GuideFaq[]; lastModified: string; explicitLang: boolean; isGuide: boolean;
 article?: boolean; datePublished?: string;
 images?: readonly EvidenceImage[]; tables?: readonly EvidenceTable[];
 primaryImage?: EvidenceImage;
};
type Page = PageFields & (
 { india?: false; sections: readonly GuideSection[] } |
 { india: true; sections: readonly IndiaSection[]; lead: string; indiaBody: string; editorialDate: string; indiaCta: string }
);
type GuideMedia = { name: string; width: number; height: number; alt: string; caption: string; afterFirstSection?: boolean };

import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { carPage } from './content/car-page.ts';
import { transparentPage } from './content/transparent-page.ts';
import { renderTransparentPage } from './content/transparent-renderer.ts';
import { renderPassportPage } from './content/passport-renderer.ts';
import { renderCarGallery } from './content/car-examples.ts';
import { comparisonStylesheet } from './content/guide-styles.ts';
import { hindiDescription, hindiFaqs, hindiSections, hindiSlug, hindiTitle, hinglishSlug } from './content/hindi-page.ts';
const githubProfile = 'https://github.com/singhyashkumar/clearcut-remove-bg';
const instagramProfile = 'https://www.instagram.com/clearcutt.in/';

const adsenseScript = '<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-9080692278127549" crossorigin="anonymous"></script>';

/**
 * Insert the site-wide AdSense loader once in the document head.
 *
 * GitHub Pages serves static HTML and cannot mint a fresh nonce per response.
 * Until the tested Cloudflare nonce Worker is attached to production, remove
 * restrictive static CSP meta policies from AdSense-enabled pages. Other
 * response security headers remain in public/_headers. Re-enable a strict
 * nonce CSP when the production Worker route is ready.
 */
export function withAdSenseCode(html: string): string {
 const withoutStaticCsp = html.replace(/<meta\b(?=[^>]*\bhttp-equiv=["']Content-Security-Policy["'])[^>]*>/gi, '');
 const codePattern = /pagead2\.googlesyndication\.com\/pagead\/js\/adsbygoogle\.js\?client=ca-pub-9080692278127549/g;
 const existing = withoutStaticCsp.match(codePattern) || [];
 if (existing.length > 1) throw new Error('A page contains duplicate AdSense loaders');
 if (existing.length === 1) return withoutStaticCsp;
 if (!/<\/head>/i.test(withoutStaticCsp)) throw new Error('Cannot add AdSense code: document head is missing');
 return withoutStaticCsp.replace(/<\/head>/i, '\n' + adsenseScript + '\n</head>');
}
const adsenseMultiplexUnit = [
 '<section class="cc-adsense-multiplex" aria-label="Advertisement" style="box-sizing:border-box;width:100%;max-width:1120px;margin:clamp(2rem,5vw,4rem) auto;padding:0 1rem;">',
 '<p style="margin:0 0 .75rem;font:500 .75rem/1.4 system-ui,sans-serif;letter-spacing:.08em;text-align:center;color:#707070;text-transform:uppercase">Advertisement</p>',
 '<ins class="adsbygoogle" style="display:block" data-ad-format="autorelaxed" data-ad-client="ca-pub-9080692278127549" data-ad-slot="7696900766"></ins>',
 '<script>(adsbygoogle = window.adsbygoogle || []).push({});</script>',
 '</section>',
].join('\n');

/**
 * Add one responsive Multiplex (autorelaxed) unit near the end of the page's
 * main content. The site-wide loader is already placed once in <head>, so the
 * body unit must not load adsbygoogle.js a second time.
 */
export function withAdSenseMultiplexUnit(html: string): string {
 const matches = html.match(/data-ad-slot="7696900766"/g) || [];
 if (matches.length > 1) throw new Error('A page contains duplicate AdSense Multiplex units');
 if (matches.length === 1) return html;
 if (!/<main\b/i.test(html) || !/<\/main>/i.test(html)) {
  throw new Error('Cannot add AdSense Multiplex unit: page main content is missing');
 }
 return html.replace(/<\/main>/i, adsenseMultiplexUnit + '\n</main>');
}
const releaseDate = '2026-11-14';
// Content-update bookkeeping: dates must reflect when a page's meaningful content
// actually changed, never the build time or the current date.
// - contentUpdate*: the 20 November 2026 accuracy update (squash commit 507a76e,
//   committed 2026-11-20T17:41:15Z): JPG-export documentation, refreshed Amazon/
//   Flipkart/Meesho sourcing, the About contact section and the homepage brand
//   correction.
// - docsUpdate*: this documentation-alignment change set (About export wording).
const contentUpdateDate = '2026-11-20';
const contentUpdateInstant = '2026-11-20T17:41:15Z';
const docsUpdateDate = '2026-11-22';
const docsUpdateInstant = '2026-11-22T08:40:02Z';
// 25 November 2026 JPG-export accuracy correction: the Hindi and Hinglish guides
// only (commit instant pinned in the sitemap below).
const contentCorrectionDate = '2026-11-25';
const contentCorrectionInstant = '2026-11-25T04:22:00Z';
// 27 November 2026 visual update: the car guide gained a gallery of genuine
// owner-supplied car examples and the transparent guide gained the opaque-JPEG
// comparison. The sitemap below keeps each page's latest precise update date.
const visualUpdateDate = '2026-11-27';
// Gallery redesign follow-up (same day): the car guide's gallery became one
// full-width image per row; only the car page changed, so its date-only
// lastModified stays 2026-11-27 while its sitemap instant is pinned below.
const galleryRedesignInstant = '2026-11-27T16:36:00Z';
// 2 December 2026 transparent-page answer and factual-reference update.
// A date-only lastmod is used because the content-change day is known.
const transparentContentUpdateDate = '2026-12-02';
const pageDates: Record<string, string> = {
 'how-to-remove-background': '2026-12-31',
 'remove-background-products': '2026-12-31',
 'remove-background-portraits': '2026-12-31',
 'remove-background-animals': '2026-12-31',
 about: docsUpdateDate,
 privacy: '2026-12-22',
 contact: '2026-11-13',
 'remove-background-cars': visualUpdateDate,
 'transparent-background': '2026-12-31',
};
const policySlugs = new Set(['about', 'privacy', 'contact']);
const legacySources: readonly LegacyGuideSource[] = [
 ['how-to-remove-background','How to Remove a Photo Background Free (Step by Step)','Remove a photo background online with Clearcutt: upload a JPG, PNG or WebP, refine the edges with Erase and Restore, and download a transparent PNG. Free, private and no watermark.',[
 ['The short answer','Clearcutt removes a photo background directly in your browser at no cost. Open the editor in desktop Chrome or Edge, select, drop or paste a JPG, PNG or WebP photo, and the AI model runs on your device. Compare the result with your original, correct the edges with the Erase and Restore brushes, then download a PNG without a watermark. No installation is needed, and background removal works without signing in.'],
 ['Step 1 — Choose your photo','Open the editor and select, drop or paste a JPG, PNG or WebP. The limit is 20 MB and 25 megapixels, and a sharp image with a clearly visible subject is easier to inspect and refine. If you want to try the workflow before using one of your own photos, load the sample photo in the editor first.'],
 ['Step 2 — Run the model on your device','Standard mode downloads about 98 MB on first use; Detailed mode can download up to 473 MB. Browser caching can help later runs, but files can be cleared or evicted. Keep the tab open and allow time for your device to finish. Your photo is processed in the browser.'],
 ['Step 3 — Refine and check the edges','Compare Original and Result to see where the mask went wrong. Use Erase and Restore with the circular brush cursor to correct it: Erase removes leftover background, and Restore brings back missing parts of the subject. A smaller brush gives you more control around hair, product edges and small gaps.'],
 ['Step 4 — Pick a background and download','Keep the checkerboard for transparency, choose a solid color, or add a background photo. Trim empty edges if the cutout leaves unused canvas around the subject, then download the PNG before closing the tab. The export keeps your photo’s dimensions and does not add a watermark. If you need an alpha-transparent file, the [transparent background guide](/transparent-background/) explains how PNG transparency behaves in other apps.'],
 ['What to expect and current limits','The editor handles one photo at a time, and batch processing and a public API are not available. HEIC photos from iPhones are not supported, and desktop Chrome or Edge is recommended. Both AI models compute the mask at 512 pixels internally, so very fine edge detail can still need brush work even though the export keeps the original dimensions. For subject-specific advice, see the [product photo](/remove-background-products/) and [portrait](/remove-background-portraits/) guides.']],
 [['Do I need to install software or create an account?','No. Clearcutt runs in a desktop browser, and background removal works without signing in. A Google account is only used for optional features such as publishing a review or managing a Plus membership.'],
 ['Why is the first background removal slower?','The first run downloads an AI model to your browser: roughly 98 MB in Standard mode and up to roughly 473 MB in Detailed mode. Later runs can reuse the cached model files, although the browser can clear or evict that cache.'],
 ['Which files can I use with Clearcutt?','JPG, PNG and WebP images up to 20 MB and 25 megapixels. HEIC photos from iPhones are not supported in the current release, and iOS browsers are not supported.'],
 ['Are my photos uploaded to a server?','No. The photo, the mask and your edits stay in browser memory on your device and are not uploaded to Clearcutt’s payment backend. Model files are downloaded from Hugging Face and its content delivery network.'],
 ['Can I process several photos at once?','Not currently. The editor works on one photo per run, and batch processing is not available today.']]],
 ['remove-background-products','Free Product Photo Background Remover','Remove product photo backgrounds for free. Create transparent PNG or white-background JPG cutouts, refine edges and export without uploads or watermarks.',[
 ['Cut out a product in your browser','Photograph one product, upload the JPG, PNG or WebP to Clearcutt, and let the model run on your device. Check the cutout with Original and Result, clean the mask with Erase and Restore, then choose white or transparency and download a PNG at full output size without a watermark. Your product photos are never uploaded to a server.'],
 ['Prepare a clear product photo','Photograph one product in even lighting with space around its edges. A plain contrasting backdrop helps you inspect the cutout. Sharp focus matters more than the camera: a crisp outline gives the model cleaner edges to find, and it makes your brush corrections easier to judge.'],
 ['White background or transparent PNG','Choose white for a consistent catalog appearance, or transparency for packaging and design layouts. Check your marketplace’s own listing rules: Clearcutt does not certify compliance. Export PNG to retain transparent areas. The [transparent background guide](/transparent-background/) explains how to verify alpha transparency in the exported file.'],
 ['Inspect the details','Check handles, cables, holes and reflective edges. Use Erase and Restore to clean the mask. Glass and shiny surfaces may retain background colors and need further editing. Zooming into the edges while comparing Original and Result is the fastest way to find leftover fragments or missing parts.'],
 ['Work through a catalog, one photo at a time','The editor handles one photo per run, so refresh the editor between products and download each PNG before starting the next. Batch processing is not available today, and there is no public API or marketplace integration. For the full tool-by-tool workflow, see the [background removal guide](/how-to-remove-background/).'],
 ['What Clearcutt does not do','Clearcutt does not generate realistic shadows or reflections, resize or compress images, or produce synthetic studio lighting. Keep the product’s real condition visible and follow your platform’s image rules. An honest listing photo serves you better than a polished but misleading one.']],
 [['Does Clearcutt make my product photos compliant with marketplace requirements?','No. Clearcutt removes and replaces backgrounds; it does not certify compliance with any marketplace’s listing rules. Always check the current requirements of the platform you sell on before uploading.'],
 ['Can I export a JPG for my product listings?','Yes. Choose Download JPG for an opaque photo or Download PNG to keep transparency. Both export without a watermark and preserve the photo dimensions unless Trim empty edges is enabled.'],
 ['Can I process a whole product catalog at once?','Not currently. The editor works on one photo per run and batch processing is not available today. There is no public API for automation either.'],
 ['Why does my glass or shiny product keep some of the old background?','Transparent and reflective surfaces confuse edge detection because the product literally shows the background. Use the Erase and Restore brushes to correct the mask; heavy reflections may need retouching in another editor.'],
 ['Does Clearcutt add product shadows for marketplace photos?','No. Clearcutt does not generate synthetic shadows or reflections. A neutral white or solid background keeps the listing consistent; anything more needs to be photographed or edited deliberately.']]],
 ['remove-background-portraits','Free Portrait Background Remover','Remove a portrait background online for free. Refine hair, glasses and clothing, choose white or transparent, and download a watermark-free PNG privately.',[
 ['The short answer for portraits','Open the editor in desktop Chrome or Edge, upload a sharp JPG, PNG or WebP portrait, and the model runs on your device. Refine the edge with Erase and Restore, then keep transparency, choose white or a custom color, and download a PNG at full output size without a watermark. Nothing is uploaded, which matters for photos of identifiable people.'],
 ['Start with a well-lit portrait','Choose a sharp photo with the person’s outline visible. Even lighting and a slight contrast between the person and the backdrop give the model cleaner edges to find. Use photos you own or have permission to edit, especially for pictures of other people.'],
 ['Refine hair, glasses and clothing','Hair, veils, glasses and clothing similar to the backdrop can need correction. Use a small Restore brush to recover the subject and Erase to remove remaining fragments. Work at a zoom level where you can see individual strands, and check the result against both light and dark backgrounds before saving.'],
 ['Choose the new background','Keep a transparent PNG for presentations, white for a clean profile look, or a custom color to match a brand. You can also place the cutout over a background photo. Choose PNG to preserve transparency or JPG for a solid background. The [transparent background guide](/transparent-background/) covers alpha checks in other apps.'],
 ['Understand the result','Clearcutt edits a subject mask; it does not retouch skin or reconstruct hair that was never visible in the photo. Both AI models use 512px internally. Full-size export preserves image dimensions but does not add native-resolution segmentation detail.'],
 ['Honest limits for official photos','Passport, visa and exam authorities typically specify exact dimensions, background shade and print requirements, and they generally expect an unedited, properly photographed original. Clearcutt does not resize images or certify any photo as compliant. Check the official requirements of the authority you are applying to before using any edited photo. For the general tool workflow, see the [background removal guide](/how-to-remove-background/).']],
 [['Are my portrait photos uploaded anywhere?','No. The photo, the mask and your edits stay in browser memory on your device. This is especially relevant for portraits of identifiable people: nothing is sent to Clearcutt’s payment backend.'],
 ['Can I use a Clearcutt cutout as a passport or ID photo?','Usually not. Authorities typically require unedited photos meeting exact size, background and print specifications. Clearcutt does not resize images or certify compliance. Follow the official requirements of the authority concerned.'],
 ['How do I fix hair that lost strands or gained background fragments?','Zoom in and use a small Restore brush to bring back missing strands and a small Erase brush to remove leftover background. Check the edge against both light and dark backgrounds, since a mask that looks fine on one can fail on the other.'],
 ['Why does my result look lower detail at the edges?','Both AI models compute the mask at 512 pixels internally. The export keeps your photo’s full dimensions, but it does not add native-resolution segmentation detail, so fine edges can still need brush work.'],
 ['Can I put my portrait on a custom background color or photo?','Yes. Keep the checkerboard for transparency, pick white or a custom color, or add a background photo in the editor. Download PNG to keep transparency or JPG for an opaque image. Both formats export without a watermark.']]],
 ['remove-background-animals','Free Pet Background Remover for Dogs & Cats','Remove pet photo backgrounds for free. Create dog and cat cutouts, refine fur and whiskers, and download transparent PNGs without uploads or watermarks.',[
 ['The short answer for pet photos','Upload a sharp photo of your pet, let the model find the animal on your device, refine fur edges with the brushes, and download a transparent PNG at full output size and without a watermark. Desktop Chrome or Edge is recommended, and your photo stays on your device.'],
 ['Choose a clear animal photo','Start with a sharp photo where ears, paws and tail are visible. Contrast between fur and backdrop makes the edge easier to inspect. A pet that fills the frame with a plain background behind it gives the model the cleanest outline to work with.'],
 ['Standard or Detailed mode','Standard mode uses the original 98 MB model and is enough for most pet photos; Detailed mode can download up to 473 MB and can help with fine fur against a similar-colored backdrop. If your computer has limited memory or a slow connection, try Standard first and only switch to Detailed when the fur edges clearly need it.'],
 ['Refine fur and small gaps','Inspect whiskers, the spaces between legs and the tail. Erase leftover background and Restore missing parts of the animal with small brush strokes. Fine fur on a similar-colored backdrop may need another editor; perfect edge separation is not guaranteed.'],
 ['Export for a creative project','Keep transparency for a collage or invitation, or add a color or background photo. Your selected image stays on your device. The current editor handles one photo at a time. The [background removal guide](/how-to-remove-background/) walks through every tool if you are new to the editor.']],
 [['Is Clearcutt good with fur and whiskers?','Often, but not always. The model handles clear fur edges well, while fine fur against a similar-colored backdrop can need brush work. Whiskers and the gaps between legs are worth checking closely before you download.'],
 ['Which mode should I use for pet photos?','Start with Standard mode, the original 98 MB model, which is enough for most pets. Switch to Detailed mode, up to 473 MB, when fine fur against a similar-colored backdrop clearly needs more accuracy.'],
 ['Does the download have a watermark or reduced size?','No. The PNG downloads at full output size without a watermark. If you need to crop the empty canvas around the pet, use the Trim empty edges option before downloading.'],
 ['Can I make a cutout of my dog or cat for a print or invitation?','Yes. Keep the transparent background and place the PNG into your layout, or choose a solid color in the editor. The [transparent background guide](/transparent-background/) explains how to check the transparency in other apps.'],
 ['Does Clearcutt blur or replace the background behind my pet automatically?','No. Clearcutt removes the background and lets you choose the replacement yourself: transparency, a solid color, or a photo you add. It does not blur backgrounds or generate new ones.']]],
 carPage,
 transparentPage,
 ['about','About Clearcutt Remove BG','Learn what Clearcutt supports, how local image processing works, and what the free editor and Plus membership provide.',[
 ['An independent image editor','Clearcutt removes backgrounds in your browser with an open-source BG0/BiRefNet-based engine. The website is hosted through GitHub Pages and Cloudflare. Clearcutt is independent and is not affiliated with remove.bg or Canva.'],
 ['Where to find Clearcutt',`Browse the [Clearcutt source code on GitHub](${githubProfile}) or follow [@clearcutt.in on Instagram](${instagramProfile}) for tutorials and product updates.`],
 ['What works today','The editor supports JPG, PNG and WebP up to 20 MB and 25 megapixels, original/result comparison, Erase and Restore, background replacement, trimming and PNG or JPG export without a watermark. JPG downloads can target a maximum file size in KB or exact pixel dimensions, and JPG fills transparent areas with white. Desktop Chrome or Edge is recommended. iOS and HEIC are unsupported.'],
 ['Clear pricing and limitations','Processing currently works without sign-in. Plus is a one-time ₹90 payment for 30 days, renewed manually. The backend stores the account badge and expiry. Daily limits are guidance and are not enforced today; Plus does not yet unlock batch processing. Read the current pricing before paying. Demonstration artwork is original AI-generated artwork, not measured model output.'],
 ['Editorial standards','Clearcutt maintains its guides against the current editor and the sources cited on each page. Product claims are updated when behaviour changes, and dated India guidance is reviewed at least every 90 days or sooner when an official source changes. Illustrations and AI-generated artwork are labelled; measured benchmarks must publish their device, browser, model, input and date. Send factual corrections through the Contact page.']]],
 ['privacy','Clearcutt Privacy Policy','How Clearcutt handles local images, Google sign-in, reviews, payment references, model downloads and membership data.',[
 ['Photos and edits','Selected photos, masks and edits remain in browser memory; they are not uploaded to the payment backend. Clearing the editor or closing the tab discards the editing session. Downloads are stored where your browser saves files. Model files may remain in browser cache. Closing a tab is not a guarantee of forensic memory erasure.'],
 ['Accounts and payments','Firebase provides Google sign-in and can remember the login until you sign out or clear browser data. Cloudflare D1 stores the validated account ID, verified Google email, order and payment references, plan, expiry and webhook identifiers. These records restore membership and prevent duplicate payment processing. Razorpay hosts payment entry; Clearcutt does not store card numbers, CVVs, banking passwords or UPI credentials.'],
 ['Login activity and administrator access','When a visitor signs in and the security service is enabled, Clearcutt records the verified Google email, the Google profile name when it is present in the signed Firebase token, the authentication time and when the session was first observed by Clearcutt. Reports include only the latest 30 days and are visible only through a backend-authorized administrator report. Daily cleanup deletes expired records; because it runs once per day, expired rows may remain physically stored for up to about 24 additional hours but are not included in reports. Older session records may not contain an email or profile name. The administrator panel requires a verified allowlisted Google account and a recent sign-in. Clearcutt does not collect IP addresses, device fingerprints or browser details in this login-session ledger, and it never receives selected photos, masks or edits. A session record means a verified session was first observed by the service; it is not a complete device inventory or a guarantee that every Google sign-in was recorded.'],
 ['Third-party connections and performance analytics','GitHub Pages and Cloudflare serve the website, Google/Firebase provide authentication, and Razorpay handles payments. Model requests go to Hugging Face and its CDNs; the runtime downloads from jsDelivr. Those providers receive ordinary network metadata, such as IP addresses and request headers. Cloudflare Web Analytics currently injects a cookie-free performance beacon. It sends the page URL, referrer and browser performance measurements such as loading, paint and layout-shift timings to Cloudflare; it does not receive your selected photo, mask or edits. Cloudflare states that the beacon does not use cookies or browser storage and that source IP addresses received during request handling are discarded at the nearest data centre rather than stored in its core analytics databases or logs.'],
 ['Retention and requests','Account and payment metadata currently remain in the backend; an automatic deletion schedule and self-service deletion are not implemented. Payment records may need retention for support and applicable obligations. See Contact for the current support channel. Never post private account or payment information in a public issue. This policy describes the implementation reviewed on 14 November 2026 and will be updated when practices change.'],
 ['Public reviews','Signed-in users may submit one display name, rating and written review. Reviews are stored with the Firebase account ID and published immediately. Public responses do not expose account IDs or email addresses. Administrators may remove abusive or irrelevant content; deleting a review removes the saved review. Moderation decisions are logged for accountability.'],
 ['Contact for privacy requests','Email yxsingh2@gmail.com to request correction or deletion of your account information. Identify the Google account concerned; Clearcutt may need to verify account ownership. Do not send passwords or payment instrument credentials. Financial records that must be retained may be excluded from deletion.']]],
 ['contact','Contact Clearcutt and Get Help','Troubleshoot the editor, report a technical issue and learn what to do if a payment is charged but membership is not active.',[
 ['Processing help','Use current desktop Chrome or Edge, check your connection for the first model download, and try Standard mode if memory is limited. Save your edits before refreshing. iOS and HEIC are unsupported. See the background removal guide for the complete workflow.'],
 ['Charged but Plus is missing','Do not pay again. Sign into the same Google account used at checkout and return to the site so membership can refresh. Keep the Razorpay payment receipt for private support. A different Google account does not inherit the original account’s membership.'],
 ['Private support and data requests','Email yxsingh2@gmail.com for membership, payment activation, account correction or deletion requests. For a payment problem, include the Google account used at checkout, the payment date and Razorpay reference. Never send card numbers, CVVs, passwords, OTPs or UPI PINs. For technical bugs, describe your browser, operating system, error and steps to reproduce. The GitHub issue tracker is public: keep personal data out of reports.'],
 ['Renewal and paid-launch status','Access lasts 30 days and renewal requires another deliberate payment; there is no automatic subscription charge. Refund terms still need to be finalized before a broader paid launch. Contact support before paying again if a transaction is unclear.']]]
];
const legacyPages = legacySources.map(([slug,title,description,sections,faqs,fields]): Page => {
 const o=typeof fields==='object'&&fields!==null?fields:{};
 return {slug,title,description,sections,faqs:faqs||[],metaTitle:o.metaTitle||title,h1:o.h1||title,lang:o.lang||'en',images:o.images||[],tables:o.tables||[],primaryImage:o.primaryImage,explicitLang:!!o.lang,lastModified:o.lastModified||pageDates[slug]||releaseDate,isGuide:!policySlugs.has(slug)};
});
const links = () => pages.map(p => `<li><a href="${site}${p.slug}/">${escapeHtml(p.title)}</a></li>`).join('');
// Editorial sanitizers: strip internal implementation details (alpha thresholds, forensic RAM erasure)
// from published india-page prose; practical limits (512px masks and model sizes) stay.
const sanitizeProse = (value: string) => value
 .replace(/\s*\(alpha\s*>\s*\d+\)/g,'')
 .replace(/\s*\(halaanki tab band karna forensic RAM erasure ki guarantee nahi hota\)/g,'')
 .replace(/\s*\(closing a tab is not a forensic RAM-erasure guarantee\)/g,'');
const mdProse = (value: string) => {
 const sanitized=sanitizeProse(value);
 if(!sanitized.trim())throw new Error('Prose sanitizer produced empty text');
 return renderInlineMarkdown(sanitized);
};
// India landing pages from docs/seo/india-page-content.json (content verified in PR #13, commit 8954e63).
const indiaDoc: { siteOrigin: string; verifiedDate: string; pages: IndiaSource[] } = JSON.parse(readFileSync(new URL('../docs/seo/india-page-content.json',import.meta.url),'utf8'));
if(indiaDoc.siteOrigin!==site)throw new Error('india-page-content.json siteOrigin must match the site origin');
const indiaReferenceLinks: Record<string, readonly [string, string]> ={'REPO-INPUT-LIMITS':['Clearcutt input requirements','/how-to-remove-background/'],'REPO-MODELS-RUNTIME':['Clearcutt model and runtime notes','/how-to-remove-background/'],'REPO-EDITOR-EXPORT':['Clearcutt editor and export notes','/how-to-remove-background/'],'REPO-PLATFORM-LIMITS':['Clearcutt platform support notes','/about/'],'REPO-PRIVACY-NETWORK':['Clearcutt privacy policy','/privacy/'],'REPO-PLANS-LIMITS':['Clearcutt pricing and plans','/#plans']};
const indiaExternalLinks: Record<string, readonly [string, string]> ={'SRC-SSC-LIVE-CAPTURE-2026':['SSC Stenographer Grade C and D 2026 live-photo instructions','https://ssc.gov.in/api/attachment/uploads/masterData/NoticeBoards/Notice_of_adv_steno_2026.pdf'],'SRC-PASSPORT-ICAO':['Passport Seva ICAO photograph guidelines','https://mportal.passportindia.gov.in/pdf/Guidelines_for_ICAO_Compliant_Photographs_for_Passport_Applications.pdf'],'SRC-PASSPORT-BOOKLET':['Passport Seva application instruction booklet','https://www.passportindia.gov.in/AppOnlineProject/pdf/ApplicationformInstructionBooklet-V3.0.pdf'],'SRC-UPSC-CAF-2026':['UPSC 2026 examination notices','https://www.upsc.gov.in/sites/default/files/ExamNotifi_CAPF_AC_Exam_2026_Eng_20022026.pdf'],'SRC-UPSC-ESE-2026':['UPSC Engineering Services 2026 notice','https://www.upsc.gov.in/sites/default/files/Notif-ESEP-26-Engl.pdf'],'SRC-SSC-CAPF-2026':['SSC SI in Delhi Police and CAPF 2026 notice','https://ssc.gov.in/api/attachment/uploads/masterData/NoticeBoards/Notice_of_adv_capf_2026.pdf'],'SRC-SSC-SCRIBE-OTR':['SSC scribe one-time registration','https://ssc.gov.in/candidate-portal/one-time-registration/scribe-otr-details'],'SRC-IBPS-PO-XVI-2026':['IBPS CRP PO/MT-XVI notification','https://www.ibps.in/wp-content/uploads/Detailed-Notification_CRP-PO-XVI_Final_V1_30.06.2026.pdf'],'SRC-IBPS-REGIONAL-SCAN':['IBPS photograph and signature scanning guidelines','https://ibpsreg.ibps.in/riicosep25/uploads/loadpdf.php?file=k7m5p+fQ15e6w9TW0NzK2pubmdWyp5rXppSo3aRx&t=1LHArOLA2di0yczXwNDa083LmNWypw%3D%3D'],'SRC-NTA-UGCNET-2025':['NTA UGC-NET June 2025 bulletin','https://ugcnet.nta.ac.in/images/information-bulletin-for-ugc-net-june-2025-16042025.pdf'],'SRC-AMAZON-IN-IMAGES':['Amazon India seller guide','https://sell.amazon.in/beginners-guide'],'SRC-FLIPKART-LISTING':['Flipkart Seller Hub listing guide','https://seller.flipkart.com/seller-blog/how-to-list-products-on-flipkart'],'SRC-FLIPKART-FASHION':['Flipkart fashion photography guide','https://seller.flipkart.com/seller-blog/ecommerce-fashion-photography'],'SRC-MEESHO-CATALOG':['Meesho supplier catalog guides','https://supplier.meesho.com/sell-online/accessories'],'SRC-MYNTRA-CATALOG':['Myntra Seller University cataloging guidelines','https://seller-university.myntra.com/listing-and-cataloging/']};
const citationFor=(id: string)=>{
 const internal=indiaReferenceLinks[id];
 if(internal)return `<a class="citation" href="${internal[1]}">${escapeHtml(internal[0])}</a>`;
 const external=indiaExternalLinks[id];
 if(!external)throw new Error(`Unknown source id: ${id}`);
 return `<a class="citation" href="${escapeHtml(external[1])}" rel="noopener nofollow">${escapeHtml(external[0])}</a>`;
};
const renderIndiaSection=(section: IndiaSection)=>{
 const parts=[`<section${section.id?` id="${escapeHtml(section.id)}"`:''}><h2>${escapeHtml(section.heading)}</h2>`];
 if(section.callout)parts.push(`<aside class="callout callout-${escapeHtml(section.callout.level)}" role="note"><p>${mdProse(section.callout.text)}</p></aside>`);
 for(const paragraph of section.paragraphs||[])parts.push(`<p>${mdProse(paragraph)}</p>`);
 if(section.bullets){
  if(section.id==='clearcut-white-background-workflow')parts.push(`<ol class="p-howto-list">${section.bullets.map(bullet=>`<li>${mdProse(bullet.replace(/^[0-9]+[.] /,''))}</li>`).join('')}</ol>`);
  else if(section.id==='portal-rules-vary-by-notification')parts.push(`<ul class="p-portal-grid">${section.bullets.map(bullet=>`<li>${mdProse(bullet)}</li>`).join('')}</ul>`);
  else if(section.id==='live-photo-white-background-fix')parts.push(`<ul class="p-live-tips">${section.bullets.map(bullet=>`<li>${mdProse(bullet)}</li>`).join('')}</ul>`);
  else parts.push(`<ul>${section.bullets.map(bullet=>`<li>${mdProse(bullet)}</li>`).join('')}</ul>`);
 }
 for(const link of section.contextualLinks||[])parts.push(`<p class="contextual"><a href="${escapeHtml(link.href)}">${escapeHtml(link.anchorText)}</a></p>`);
 const ids=section.sourceIds||[];
 if(ids.length)parts.push(`<p class="sources">Sources: ${ids.map(citationFor).join(' · ')}</p>`);
 parts.push('</section>');
 return parts.join('');
};
// India pages whose meaningful content was updated on 20 November 2026 (commit
// 507a76e): JPG export documentation on the passport and signature pages and the
// refreshed Amazon/Flipkart/Meesho sourcing. The Hinglish guide received only the
// brand-spelling sweep then; its genuine content correction is dated separately
// below (25 November JPG-export accuracy fix), as are other page-specific dates.
const indiaContentUpdate = new Set(['passport-exam-form-white-background','amazon-flipkart-meesho-product-white-background','remove-background-from-signature-png']);
const indiaCorrectionDates: Record<string, string> = {'photo-ka-background-kaise-hataye':'2026-12-31','passport-exam-form-white-background':'2026-12-31','amazon-flipkart-meesho-product-white-background':'2026-12-31','remove-background-from-signature-png':'2026-12-31'};
const legacySlugs = new Set(legacyPages.map(({ slug }) => slug));
const generatedSlugs = new Set([
  ...legacySlugs,
  ...indiaDoc.pages.map(({ slug }) => slug),
]);

const indiaPages = indiaDoc.pages.map((page): Page => {
  if (legacySlugs.has(page.slug)) {
    throw new Error(`India page ${page.slug} collides with an existing page`);
  }

  if (new URL(page.canonicalUrl).href !== `${site}${page.slug}/`) {
    throw new Error(`India page ${page.slug} canonicalUrl mismatch`);
  }

  const linksBySection = new Map<string, ContextualLink[]>();

  for (const link of page.contextualLinks || []) {
    if (link.placement === 'primary-cta') continue;

    const target = new URL(link.href, site).pathname.replace(/\/$/, '').slice(1);
    if (target && !generatedSlugs.has(target)) {
      throw new Error(
        `India page ${page.slug} contextual link ${link.href} does not target a generated page`,
      );
    }

    const sectionId = link.placement.startsWith('section:')
      ? link.placement.slice('section:'.length)
      : null;

    if (sectionId) {
      linksBySection.set(sectionId, [...(linksBySection.get(sectionId) || []), link]);
    }
  }

  const renderedSections = page.sections
    .map(section => renderIndiaSection({
      ...section,
      contextualLinks: linksBySection.get(section.id) || [],
    }))
    .join('');

  const faqs = (page.faqs || []).map(
    (faq): GuideFaq => [faq.question, sanitizeProse(faq.answer)],
  );
  const expectedFaqCount = page.slug === 'passport-exam-form-white-background' ? 6 : 5;

  if (faqs.length !== expectedFaqCount) {
    throw new Error(`India page ${page.slug} must expose exactly ${expectedFaqCount} FAQs`);
  }

  const primaryCta = (page.contextualLinks || []).find(
    link => link.placement === 'primary-cta',
  );

  return {
    slug: page.slug,
    title: page.title,
    metaTitle: page.metaTitle ?? page.title,
    description: page.description,
    h1: page.h1,
    lead: mdProse(page.lead),
    lang: page.lang,
    explicitLang: true,
    faqs,
    india: true,
    sections: page.sections,
    indiaBody: renderedSections,
    indiaCta: primaryCta
      ? primaryCta.anchorText
      : 'Open the free background remover',
    editorialDate: page.verifiedDate ?? indiaDoc.verifiedDate,
    lastModified: indiaCorrectionDates[page.slug]
      ?? (indiaContentUpdate.has(page.slug) ? contentUpdateDate : releaseDate),
    isGuide: true,
  };
});
const newsPages: Page[] = [{
 slug:'remove-bg-shutting-down',
 title:'remove.bg Shutdown: December 2026 Update',
 metaTitle:'remove.bg Shutdown: December 2026 Update',
 h1:'Is remove.bg still available? What changed on 1 December 2026',
 description:'The remove.bg website and API stopped on 1 December 2026. See the move to Canva and Leonardo.Ai, subscription and credit changes, and what Clearcutt can do.',
 lang:'en',explicitLang:true,lastModified:'2026-12-31',datePublished:releaseDate,isGuide:true,article:true,
 sections:[
  ['The move has already happened','The migration date has passed. Canva’s Help Center confirms that the standalone remove.bg website is no longer available from 1 December 2026 and that its background-removal functionality moved into Canva. The remove.bg API migration notice directs API users to Leonardo.Ai. Clearcutt is independent and is not affiliated with remove.bg, Canva or Leonardo.Ai.'],
  ['What happened to the remove.bg website','People who used the standalone remove.bg website are directed to Canva’s Background Remover. Canva explains that the feature is available within Canva’s editor; check Canva’s current plan and feature terms before moving a workflow. The old standalone remove.bg experience should not be described as still waiting to move.'],
  ['What happened to remove.bg API access','The self-serve remove.bg API stopped accepting requests on 1 December 2026. The official migration notice says background removal is now available through the Leonardo.Ai API, also part of Canva. Developers should use the provider’s migration instructions to update keys, endpoints and integrations. Clearcutt does not offer a public API, batch processing or automated integrations.'],
  ['Subscriptions, credits and account information','Canva’s migration notice says annual subscriptions continued until 1 December 2026 and unused time was automatically refunded to the original payment method. Monthly subscriptions ended on that date, and unused credits expired. remove.bg account data, credit-usage reports and invoices can no longer be downloaded directly; contact Canva support if you need copies. Images exported before closure can continue to be used under the same terms that applied when they were exported.'],
  ['Where Clearcutt fits—and where it does not','Clearcutt is a free browser-based editor for one photo at a time in current desktop Chrome or Edge. The selected photo, mask and edits stay in browser memory on your device. You can refine edges with Erase and Restore, choose a background, and export a PNG or JPG without a watermark. Clearcutt does not offer a public API, bulk processing or automated integrations and is not a like-for-like replacement for API or mobile workflows; HEIC and iOS are not supported.'],
  ['Official sources and review date','This update was checked on 31 December 2026 against the [Canva Help Center migration notice](https://www.canva.com/help/removebg-migrated-to-canva/), the [remove.bg API migration page](https://migration.remove.bg/api/) and the [Canva Background Remover page](https://www.canva.com/features/background-remover/). Provider policies can change; use the official pages for account-specific decisions.']
 ],
 faqs:[
  ['Has remove.bg shut down?','The standalone remove.bg website is no longer available from 1 December 2026. Canva’s Help Center says the background-removal experience moved into Canva.'],
  ['Where can I remove a background now?','The official destination for website users is Canva’s Background Remover. Review Canva’s current feature and plan terms before moving your workflow.'],
  ['What happened to the remove.bg API?','The remove.bg API notice directs API background-removal users to Leonardo.Ai from 1 December 2026. Clearcutt does not offer a public API and is not an API replacement.'],
  ['What happened to unused remove.bg credits and subscriptions?','Canva says unused credits expired on 1 December 2026. Annual subscriptions continued until that date and unused time was refunded automatically; monthly subscriptions ended then. Contact Canva support if you need copies of account records or invoices.'],
  ['Can Clearcutt replace remove.bg for bulk, API or mobile workflows?','No. Clearcutt currently processes one photo at a time in desktop Chrome or Edge, exports PNG or JPG, and does not support an API, batch processing, HEIC or iOS.']
 ]
}];
const hindiPage: Page = {
 slug: hindiSlug, title: hindiTitle, metaTitle: hindiTitle, h1: hindiTitle, description: hindiDescription,
 lang: 'hi', explicitLang: true, article: true, isGuide: true,
 datePublished: '2026-11-20', lastModified: '2026-12-31',
 sections: hindiSections, faqs: hindiFaqs,
};
export const pages=[...legacyPages,...indiaPages,...newsPages,hindiPage];
const guideMedia: Record<string, GuideMedia> = {
 'how-to-remove-background':{name:'workflow',width:960,height:340,alt:'Illustrated three-step Clearcutt workflow showing upload, edge refinement and PNG download',caption:'Illustrated walkthrough — your own photo and result will be different.'},
 'photo-ka-background-kaise-hataye':{name:'workflow',width:960,height:340,alt:'Clearcutt mein upload, edge refine aur PNG download ka illustrated three-step workflow',caption:'Illustrated walkthrough — aapki photo aur result alag honge.'},
 'remove-background-products':{name:'products',width:960,height:600,alt:'Illustration of a shoe product photo on white with background colour choices',caption:'Illustration: check the current listing rules for the marketplace and product category you use.'},
 'amazon-flipkart-meesho-product-white-background':{name:'products',width:960,height:600,alt:'Illustration of a product photo on a white background with alternative colour choices',caption:'Illustration only — marketplace rules vary by platform and category, so check the current listing requirements.'},
 'remove-background-portraits':{name:'portraits',width:960,height:600,alt:'Illustrated portrait cutout shown on two background colours with hair and glasses highlighted for inspection',caption:'AI-generated illustrative portrait. Inspect hair, glasses and shoulders against more than one background.'},
 'remove-background-animals':{name:'animals',width:960,height:600,alt:'Illustrated animal cutout showing a squirrel on a solid background and a transparency checkerboard',caption:'AI-generated illustration. Fine fur and whiskers are areas to inspect before downloading.'},
 'passport-exam-form-white-background':{name:'passport',width:960,height:600,alt:'Illustrative portrait beside a warning to check current official photo instructions before editing',caption:'Illustrative portrait, not an accepted ID-photo example. Editing may be prohibited and acceptance is never guaranteed.',afterFirstSection:true},
 'remove-background-from-signature-png':{name:'signature',width:960,height:600,alt:'Demonstration sheet marked SAMPLE with a reminder that ink-only transparency is not guaranteed',caption:'Controlled demonstration, not a real signature or model-output claim. Inspect the exported PNG on a dark background.'}
};
const renderGuideVisual=(p: Page)=>{
 if(p.slug==='remove-background-cars')return renderCarGallery();
 const media=guideMedia[p.slug];
 if(!media)return '';
 return `<figure class="guide-visual"><img class="guide-visual-image" src="/artwork/guides/${media.name}-960.webp" srcset="/artwork/guides/${media.name}-480.webp 480w, /artwork/guides/${media.name}-960.webp 960w" sizes="(max-width: 767px) calc(100vw - 48px), 756px" width="${media.width}" height="${media.height}" alt="${escapeHtml(media.alt)}" decoding="async" fetchpriority="high"><figcaption>${escapeHtml(media.caption)}</figcaption></figure>`;
};
const renderWorkflowDemo=(p: Page)=>p.slug==='how-to-remove-background'?`<details class="guide-demo"><summary>Watch the 3-step illustrated walkthrough</summary><figure><picture><source media="(prefers-reduced-motion: reduce)" srcset="/artwork/how-to/download.webp"><img src="/artwork/guides/workflow.gif" width="480" height="360" loading="lazy" decoding="async" alt="Three illustrated Clearcutt steps: upload a photo, refine the cutout, then download a PNG"></picture><figcaption>This short illustration plays once. It is not a recording of model output.</figcaption></figure></details>`:'';
const description = 'Remove image backgrounds for free with Clearcutt. Create transparent PNGs, add white or colored backgrounds, and refine cutouts privately on your device.';
export const schema = {'@context':'https://schema.org','@graph':[
 {'@type':'WebSite','@id':`${site}#website`,name:'Clearcutt',alternateName:['Clearcutt Remove BG','clearcutt.in'],url:site,inLanguage:'en'},
 {'@type':'Organization','@id':`${site}#organization`,name:'Clearcutt',alternateName:'Clearcutt Remove BG',url:site,logo:{'@type':'ImageObject',url:`${site}favicon-512.png`,width:512,height:512},sameAs:[githubProfile,instagramProfile]},
 {'@type':'FAQPage','@id':`${site}#faq`,mainEntity:[
  {'@type':'Question',name:'Is Clearcutt free to use?',acceptedAnswer:{'@type':'Answer',text:'The current Clearcutt background remover is free to use without a watermark or required account. Processing runs on the user’s device.'}},
  {'@type':'Question',name:'Are images uploaded or saved by Clearcutt?',acceptedAnswer:{'@type':'Answer',text:'Selected photos, masks and edits remain in browser memory and are not uploaded to Clearcutt’s payment backend. Model files may be cached by the browser.'}},
  {'@type':'Question',name:'Why does the first background removal take longer?',acceptedAnswer:{'@type':'Answer',text:'The first run downloads an AI model of approximately 98 MB in Standard mode or up to approximately 473 MB in Detailed mode. Browser caching can help later runs.'}},
  {'@type':'Question',name:'Which image formats does Clearcutt support?',acceptedAnswer:{'@type':'Answer',text:'Clearcutt accepts JPG, PNG and WebP images up to 20 MB and 25 megapixels. HEIC and iOS are not supported in the current release.'}}
 ]},
 {'@type':'WebApplication',name:'Clearcutt Remove BG',url:site,applicationCategory:'MultimediaApplication',operatingSystem:'Windows, macOS, Linux',browserRequirements:'Current desktop Chrome or Edge; JavaScript and WebAssembly required',description,offers:{'@type':'Offer',price:'0',priceCurrency:'INR',description:'Free single-image background removal and PNG export'}}
]};
export function enhanceHome(html: string) {
 const guides = `<section class="seo-guides reference-container" aria-labelledby="guides-heading"><h2 id="guides-heading">Background removal guides and help</h2><p>Find practical steps for your photo and learn how Clearcutt handles your images.</p><nav aria-label="Guides"><ul>${links()}</ul></nav><p><a href="https://github.com/singhyashkumar/clearcut-remove-bg/issues">Report a technical issue</a> · Keep private account and payment information out of public reports.</p></section>`;
 const migrationNotice = `<aside class="migration-notice" aria-label="remove.bg service update"><p><strong>remove.bg is moving to Canva on 1 December 2026.</strong> <a href="/remove-bg-shutting-down/">See what is changing and whether Clearcutt fits your workflow →</a></p></aside>`;
 const feedback = `<section class="reviews-section reference-container" id="reviews" aria-labelledby="reviews-heading"><header class="reviews-heading"><div><span class="eyebrow">REAL USER FEEDBACK</span><h2 id="reviews-heading">Clearcutt reviews</h2><p>Reviews come from signed-in users and are published immediately. They are not verified purchases or Google reviews.</p></div><p class="reviews-summary" id="reviews-summary" role="status">Loading published reviews…</p></header><ul class="reviews-list" id="reviews-list" aria-label="Published Clearcutt reviews"></ul><p class="reviews-empty" id="reviews-empty">No published reviews yet.</p><div class="review-compose"><div><h3>Share your experience</h3><p>One review per Google account. Be specific and honest; do not include private information.</p><p><a href="mailto:yxsingh2@gmail.com?subject=Private%20Clearcut%20feedback">Send private feedback instead</a></p></div><form id="review-form"><fieldset class="review-rating"><legend>Your rating</legend>${[1,2,3,4,5].map(value=>`<label><input type="radio" name="rating" value="${value}" required><span aria-hidden="true">★</span><span class="sr-only">${value} star${value===1?'':'s'}</span></label>`).join('')}</fieldset><label for="review-name">Public display name</label><input id="review-name" name="display_name" type="text" minlength="2" maxlength="50" autocomplete="nickname" required><label for="review-body">Your review</label><textarea id="review-body" name="body" minlength="20" maxlength="1000" rows="5" required></textarea><span class="review-count" id="review-count">0 / 1000</span><div class="review-actions"><button class="section-cta" id="review-signin" type="button">Sign in to review</button><button class="section-cta" id="review-submit" type="submit">Submit review</button><button class="review-delete" id="review-delete" type="button" hidden>Delete my review</button></div><p class="review-status" id="review-status" role="status" aria-live="polite">Checking sign-in…</p></form></div><section class="review-admin" id="review-admin" hidden aria-labelledby="review-admin-heading"><div class="review-admin-heading"><h3 id="review-admin-heading">Review moderation</h3><button id="review-admin-refresh" type="button">Refresh queue</button></div><ul id="review-admin-list"></ul><p id="review-admin-status" role="status" aria-live="polite"></p></section></section>`;
 return protectEmails(html.replace(/<title>.*?<\/title>/,'<title>Remove Background from Image for Free | Clearcutt Remove BG</title>')
 .replace('No image upload service, analytics, or image storage is used.','No image upload or image-storage service is used. Cloudflare Web Analytics collects cookie-free page-performance measurements and page URLs, but never receives your selected photo, mask or edits.')
 .replace(/<meta name="description" content="[^"]*">/,`<meta name="description" content="${description}">`)
 .replace('</head>',`<meta name="robots" content="index,follow,max-image-preview:large"><script type="application/ld+json">${JSON.stringify(schema)}</script></head>`)
 .replace('<main>',`<main>${migrationNotice}`)
 .replace('<section class="final-cta">',`${feedback}${guides}<section class="final-cta">`)
 .replace('</footer>','<a href="/about/">About</a><a href="/privacy/">Privacy</a><a href="/contact/">Contact</a><a href="mailto:yxsingh2@gmail.com">Support</a></footer>'));
}
const evidenceImage = (image: EvidenceImage): string => {
  if (!image || typeof image.src !== 'string' || !image.src) {
    throw new Error('Evidence images need a src');
  }
  if (typeof image.alt !== 'string' || !image.alt) {
    throw new Error(`Evidence image ${image.src} needs alt text`);
  }
  if (
    !Number.isInteger(image.width) ||
    image.width <= 0 ||
    !Number.isInteger(image.height) ||
    image.height <= 0
  ) {
    throw new Error(`Evidence image ${image.src} needs positive integer width and height`);
  }

  const srcset = typeof image.srcset === 'string' && image.srcset
    ? ` srcset="${escapeHtml(image.srcset)}"`
    : '';
  const sizes = typeof image.sizes === 'string' && image.sizes
    ? ` sizes="${escapeHtml(image.sizes)}"`
    : '';

  return `<img src="${escapeHtml(image.src)}" alt="${escapeHtml(image.alt)}" loading="lazy" decoding="async" width="${image.width}" height="${image.height}"${srcset}${sizes}>`;
};
function renderLegacyPageBase(p: Page) {
 // The transparent page has its own dedicated renderer; the generic shell must
 // never render it (scripts/seo.ts delegates before reaching this point).
 if(p.slug==='transparent-background')throw new Error('transparent-background must render through renderTransparentPage');
 const url=`${site}${p.slug}/`;
 const pageTitle=p.metaTitle||p.title;
 const data: Record<string, unknown> = {'@context':'https://schema.org','@type':p.article?'Article':'WebPage',name:p.title,description:p.description,url,isPartOf:{'@id':`${site}#website`},breadcrumb:{'@type':'BreadcrumbList',itemListElement:[{'@type':'ListItem',position:1,name:'Clearcutt Remove BG',item:site},{'@type':'ListItem',position:2,name:p.title,item:url}]}};
 data.author={'@type':'Organization','@id':`${site}#organization`,name:'Clearcutt',url:site};
 data.publisher={'@id':`${site}#organization`};
 data.dateModified=p.lastModified;
 if(p.article){data.headline=p.h1||p.title;data.datePublished=p.datePublished;data.mainEntityOfPage=url;}
 if(p.explicitLang)data.inLanguage=p.lang;
 if(p.images&&p.images.length){const first=p.images[0];data.primaryImageOfPage={'@type':'ImageObject',url:new URL(first.src,url).href,name:first.alt,width:first.width,height:first.height};}
 if(p.primaryImage){data.primaryImageOfPage={'@type':'ImageObject',url:new URL(p.primaryImage.src,url).href,name:p.primaryImage.alt,width:p.primaryImage.width,height:p.primaryImage.height};}
 if(p.faqs.length)data['@graph']=[{'@type':'FAQPage','@id':`${url}#faq`,mainEntity:p.faqs.map(([q,a])=>({'@type':'Question',name:q,acceptedAnswer:{'@type':'Answer',text:a}}))}];
 const figures = (p.images || []).map(({ src, alt, caption, ...rest }) =>
  `<figure class="evidence">${evidenceImage({ src, alt, ...rest })}${caption ? `<figcaption>${escapeHtml(caption)}</figcaption>` : ''}</figure>`,
 ).join('');
 const tables=(p.tables||[]).map(({caption,head,rows})=>`<div class="table-wrap"${caption?` role="group" aria-label="${escapeHtml(caption)}"`:''}><table>${caption?`<caption>${escapeHtml(caption)}</caption>`:''}<thead><tr>${head.map(h=>`<th scope="col">${escapeHtml(h)}</th>`).join('')}</tr></thead><tbody>${rows.map(r=>`<tr>${r.map(c=>`<td>${escapeHtml(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`).join('');
 const visual=renderGuideVisual(p);
 // Pages with a dedicated primary image (currently the car guide) reference that
 // image in the social cards; every other page keeps the default social card.
 const pageSocial=p.primaryImage
  ?{image:new URL(p.primaryImage.src,url).href,width:String(p.primaryImage.width),height:String(p.primaryImage.height),alt:p.primaryImage.alt}
  :{image:socialImage,width:'1200',height:'630',alt:'Clearcutt Remove BG — private, on-device image background removal'};
 const visualBeforeSections=guideMedia[p.slug]?.afterFirstSection?'':visual;
 const insertAfterFirstSection=(body: string)=>guideMedia[p.slug]?.afterFirstSection?body.replace('</section>',`</section>${visual}`):body;
 const legacyBody=p.india?'':insertAfterFirstSection(p.sections.map(([h,t])=>`<section${p.slug==='about'&&h==='Editorial standards'?' id="editorial-standards"':''}><h2>${escapeHtml(h)}</h2><p>${renderInlineMarkdown(t)}</p>${figures}${tables}</section>`).join(''));
 const indiaBody=p.india?insertAfterFirstSection(p.indiaBody):'';
 const contentBody=p.india?`${indiaBody}<p class="editorial-note">Editorially checked on ${p.editorialDate}. Product behaviour can change; this guide is reviewed against the current editor and the official sources listed on this page.</p><p><a class="cta" href="/#workspace">${escapeHtml(p.indiaCta)} →</a></p>`:`${legacyBody}${renderWorkflowDemo(p)}`;
 const pageMeta=p.isGuide?`<p class="page-meta">Maintained by <a href="/about/#editorial-standards">Clearcutt</a> · Last updated <time datetime="${p.lastModified}">${new Date(`${p.lastModified}T00:00:00Z`).toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'})}</time></p>`:'';
 const carEditor=p.slug==='remove-background-cars'?`<section class="car-tool" aria-labelledby="car-tool-heading"><div class="car-tool-heading"><span>FREE · NO WATERMARK</span><h2 id="car-tool-heading">Remove a car photo background</h2><p>Upload your vehicle photo. The AI model runs in your browser, and your photo stays on this device.</p></div>${editorMount}</section>`:'';
 return `<!doctype html><html lang="${p.lang||'en'}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escapeHtml(pageTitle)} | Clearcutt</title><meta name="description" content="${escapeHtml(p.description)}"><meta name="robots" content="index,follow,max-image-preview:large"><meta name="referrer" content="no-referrer"><meta property="og:site_name" content="Clearcutt Remove BG"><meta property="og:title" content="${escapeHtml(pageTitle)} | Clearcutt"><meta property="og:description" content="${escapeHtml(p.description)}"><meta property="og:type" content="website"><meta property="og:url" content="${url}"><meta property="og:image" content="${pageSocial.image}"><meta property="og:image:width" content="${pageSocial.width}"><meta property="og:image:height" content="${pageSocial.height}"><meta property="og:image:alt" content="${escapeHtml(pageSocial.alt)}"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${escapeHtml(pageTitle)} | Clearcutt"><meta name="twitter:description" content="${escapeHtml(p.description)}"><meta name="twitter:image" content="${pageSocial.image}"><meta name="twitter:image:alt" content="${escapeHtml(pageSocial.alt)}"><meta http-equiv="Content-Security-Policy" content="${p.slug==='remove-background-cars'?transparentCsp:"default-src \'none\'; style-src \'self\'; font-src \'self\'; img-src \'self\' data:; script-src https://static.cloudflareinsights.com; connect-src \'self\'; base-uri \'none\'; object-src \'none\'; form-action \'none\'"}"><link rel="canonical" href="${url}"><link rel="stylesheet" href="/seo.css">${p.slug==='remove-background-cars'?'<link rel="stylesheet" href="/assets/transparent-editor.css">':''}<script type="application/ld+json">${JSON.stringify(data)}</script></head><body><a class="skip" href="#content">Skip to content</a><header><a class="brand" href="/">◩ clearcutt.</a><nav aria-label="Main"><a href="/#workspace">Remove background</a><a href="/how-to-remove-background/">How to use</a><a href="/#plans">Pricing</a></nav></header><main id="content"><p class="breadcrumb"><a href="/">Home</a><span aria-hidden="true"> / </span>${escapeHtml(p.title)}</p><h1>${escapeHtml(p.h1||p.title)}</h1><p class="lead">${p.india?p.lead:escapeHtml(p.description)}</p>${pageMeta}${carEditor}${visualBeforeSections}${contentBody}${p.faqs.length?`<section class="faq" aria-labelledby="faq-heading"><h2 id="faq-heading">Frequently asked questions</h2>${p.faqs.map(([q,a])=>`<h3>${escapeHtml(q)}</h3><p>${p.india?mdProse(a):renderInlineMarkdown(a)}</p>`).join('')}</section>`:''}<p><a class="cta" href="/#workspace">Open the free background remover →</a></p>${p.slug==='contact'?'<p><a href="mailto:yxsingh2@gmail.com?subject=Clearcutt%20feedback">Send private feedback</a> · <a href="https://github.com/singhyashkumar/clearcut-remove-bg/issues">Open the public issue tracker</a></p>':''}<aside aria-label="Related guides"><h2>Explore Clearcutt</h2><ul>${links()}</ul></aside></main>${p.slug==='remove-background-cars'?'<script type="module" src="/assets/transparent-editor.js"></script>':''}<footer><a href="/about/">About</a><a href="/privacy/">Privacy</a><a href="/contact/">Contact</a><a href="/THIRD_PARTY_NOTICES.md">Open-source notices</a></footer></body></html>`;
}
function renderGuidePageBase(p: Page) {
 const url=`${site}${p.slug}/`;
 const pageTitle=p.metaTitle||p.title;
 const data: Record<string, unknown> = {'@context':'https://schema.org','@type':p.article?'Article':'WebPage',name:p.title,description:p.description,url,isPartOf:{'@id':`${site}#website`},breadcrumb:{'@type':'BreadcrumbList',itemListElement:[{'@type':'ListItem',position:1,name:'Clearcutt Remove BG',item:site},{'@type':'ListItem',position:2,name:p.title,item:url}]}};
 data.author={'@type':'Organization','@id':`${site}#organization`,name:'Clearcutt',url:site};
 data.publisher={'@id':`${site}#organization`};
 data.dateModified=p.lastModified;
 if(p.article){data.headline=p.h1||p.title;data.datePublished=p.datePublished;data.mainEntityOfPage=url;}
 if(p.explicitLang)data.inLanguage=p.lang;
 if(p.images&&p.images.length){const first=p.images[0];data.primaryImageOfPage={'@type':'ImageObject',url:new URL(first.src,url).href,name:first.alt,width:first.width,height:first.height};}
 if(p.primaryImage){data.primaryImageOfPage={'@type':'ImageObject',url:new URL(p.primaryImage.src,url).href,name:p.primaryImage.alt,width:p.primaryImage.width,height:p.primaryImage.height};}
 if(p.faqs.length)data['@graph']=[{'@type':'FAQPage','@id':`${url}#faq`,mainEntity:p.faqs.map(([q,a])=>({'@type':'Question',name:q,acceptedAnswer:{'@type':'Answer',text:a}}))}];
 const figures = (p.images || []).map(({ src, alt, caption, ...rest }) =>
  `<figure class="evidence">${evidenceImage({ src, alt, ...rest })}${caption ? `<figcaption>${escapeHtml(caption)}</figcaption>` : ''}</figure>`,
 ).join('');
 const tables=(p.tables||[]).map(({caption,head,rows})=>`<div class="table-wrap"${caption?` role="group" aria-label="${escapeHtml(caption)}"`:''}><table>${caption?`<caption>${escapeHtml(caption)}</caption>`:''}<thead><tr>${head.map(h=>`<th scope="col">${escapeHtml(h)}</th>`).join('')}</tr></thead><tbody>${rows.map(r=>`<tr>${r.map(c=>`<td>${escapeHtml(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`).join('');
 const visual=renderGuideVisual(p);
 const pageSocial=p.primaryImage
  ?{image:new URL(p.primaryImage.src,url).href,width:String(p.primaryImage.width),height:String(p.primaryImage.height),alt:p.primaryImage.alt}
  :{image:socialImage,width:'1200',height:'630',alt:'Clearcutt Remove BG — private, on-device image background removal'};
 const legacyBody=p.india?'':p.sections.map(([h,t])=>`<section${p.slug==='about'&&h==='Editorial standards'?' id="editorial-standards"':''}><h2>${escapeHtml(h)}</h2><p>${renderInlineMarkdown(t)}</p>${figures}${tables}</section>`).join('');
 const indiaBody=p.india?p.indiaBody:'';
 const contentBody=p.india
  ?`${indiaBody}<p class="editorial-note">Editorially checked on ${p.editorialDate}. Product behaviour can change; this guide is reviewed against the current editor and the official sources listed on this page.</p><p><a class="cta" href="#workspace">${escapeHtml(p.indiaCta)} →</a></p>`
  :`${legacyBody}${renderWorkflowDemo(p)}`;
 const pageMeta=`<p class="page-meta">Maintained by <a href="/about/#editorial-standards">Clearcutt</a> · Last updated <time datetime="${p.lastModified}">${new Date(`${p.lastModified}T00:00:00Z`).toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'})}</time></p>`;
 const leadHtml=p.india?p.lead:escapeHtml(p.description);
 let editor=editorMount;
 if(p.slug==='amazon-flipkart-meesho-product-white-background')
  editor=editor.replace('id="workspace" data-mode="upload"','id="workspace" data-mode="upload" data-default-background="white"');
 const faqHtml=p.faqs.length
  ?`<section class="faq" aria-labelledby="faq-heading"><h2 id="faq-heading">Frequently asked questions</h2>${p.faqs.map(([q,a])=>`<h3>${escapeHtml(q)}</h3><p>${p.india?mdProse(a):renderInlineMarkdown(a)}</p>`).join('')}</section>`
  :'';
 const renderedVisual=visual;
 const related=`<aside class="cc-related-guides" aria-label="Related Clearcutt guides"><h2>Explore Clearcutt</h2><ul>${links()}</ul></aside>`;
 const editorAndVisual=`${renderSubpageEditor(editor)}${renderedVisual}`;
 const homeSections=renderSubpageHomeSections(subpageCategory(p.slug), false);
 return `<!doctype html><html lang="${p.lang||'en'}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escapeHtml(pageTitle)} | Clearcutt</title><meta name="description" content="${escapeHtml(p.description)}"><meta name="robots" content="index,follow,max-image-preview:large"><meta name="referrer" content="no-referrer"><meta property="og:site_name" content="Clearcutt"><meta property="og:title" content="${escapeHtml(pageTitle)} | Clearcutt"><meta property="og:description" content="${escapeHtml(p.description)}"><meta property="og:type" content="${p.article?'article':'website'}"><meta property="og:url" content="${url}"><meta property="og:image" content="${pageSocial.image}"><meta property="og:image:width" content="${pageSocial.width}"><meta property="og:image:height" content="${pageSocial.height}"><meta property="og:image:alt" content="${escapeHtml(pageSocial.alt)}"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${escapeHtml(pageTitle)} | Clearcutt"><meta name="twitter:description" content="${escapeHtml(p.description)}"><meta name="twitter:image" content="${pageSocial.image}"><meta name="twitter:image:alt" content="${escapeHtml(pageSocial.alt)}"><meta http-equiv="Content-Security-Policy" content="${transparentCsp}"><link rel="canonical" href="${url}"><link rel="stylesheet" href="/seo.css"><link rel="stylesheet" href="/subpage-home.css"><link rel="stylesheet" href="/assets/transparent-editor.css"><script type="application/ld+json">${JSON.stringify(data)}</script></head><body class="cc-subpage-page"><a class="skip" href="#content">Skip to content</a>${renderSubpageHeader()}<main id="content" class="cc-subpage-main">${renderSubpageHero({title:p.title,h1:p.h1||p.title,leadHtml,pageMeta})}${editorAndVisual}<div class="cc-article-body">${contentBody}</div>${homeSections}${faqHtml}<p class="cc-article-cta"><a class="cta" href="#workspace">Open the free background remover →</a></p>${related}</main>${renderSubpageFloatingCta()}${renderSubpageFooter()}<script type="module" src="/assets/transparent-editor.js"></script><script type="module" src="/assets/subpage-ui.js"></script></body></html>`;
}

function renderPageBase(p: Page) {
 if(p.isGuide && p.slug!=='remove-background-cars') return renderGuidePageBase(p);
 return renderLegacyPageBase(p);
}

export function renderPage(p: Page) {
 // Consolidated renderer ownership: the transparent landing page is produced
 // exclusively by renderTransparentPage (byte-parity duplication deliberately
 // removed; tests/seo.test.mjs now asserts the page's SEO structure directly).
 if(p.slug==='transparent-background')return renderTransparentPage({linksHtml:links(),lastModified:p.lastModified});
 if(p.slug==='passport-exam-form-white-background'&&p.india)return renderPassportPage({title:p.title,description:p.description,h1:p.h1,lead:p.lead,lastModified:p.lastModified,editorialDate:p.editorialDate,indiaBody:p.indiaBody,faqs:p.faqs,linksHtml:links()});
 const stylesheet = p.slug === 'remove-background-cars' ? comparisonStylesheet : '/seo.css';
 const sharedHtml=protectEmails(renderPageBase(p))
  .replace('property="og:site_name" content="Clearcutt Remove BG"','property="og:site_name" content="Clearcutt"')
  .replace('<link rel="stylesheet" href="/seo.css">',`${faviconLinks}<link rel="stylesheet" href="${stylesheet}">`);
 if(p.slug===hindiSlug||p.slug===hinglishSlug){
  const hindi=p.slug===hindiSlug;
  const alternates=`<link rel="alternate" hreflang="hi" href="${site}${hindiSlug}/"><link rel="alternate" hreflang="hi-Latn" href="${site}${hinglishSlug}/">`;
  const switchLink=hindi
   ? `<p><a href="/${hinglishSlug}/" lang="hi-Latn">Hinglish mein padhein</a></p>`
   : `<p><a href="/${hindiSlug}/" lang="hi">हिंदी (देवनागरी) में पढ़ें</a></p>`;
  let html=sharedHtml.replace('</head>',`${alternates}</head>`).replace('<p class="page-meta">',`${switchLink}<p class="page-meta">`);
  if(hindi)html=html
   .replace('>Skip to content<','>मुख्य सामग्री पर जाएँ<')
   .replace('aria-label="Main"','aria-label="मुख्य नेविगेशन"')
   .replace('>Remove background<','>बैकग्राउंड हटाएँ<')
   .replace('>How to use<','>इस्तेमाल करने का तरीका<')
   .replace('>Pricing<','>कीमत<')
   .replace('>Home<','>होम<')
   .replace('>Maintained by ', '>लेखक ')
   .replace('· Last updated ', '· अपडेट ')
   .replace('>Frequently asked questions<','>अक्सर पूछे जाने वाले सवाल<')
   .replace('>Open the free background remover →<','>मुफ़्त एडिटर खोलें →<')
   .replace('aria-label="Related guides"','aria-label="संबंधित गाइड"')
   .replace('>Explore Clearcutt<','>Clearcutt की अन्य गाइड<')
   .replace('>About<','>परिचय<')
   .replace('>Privacy<','>गोपनीयता<')
   .replace('>Contact<','>संपर्क<')
   .replace('>Open-source notices<','>ओपन सोर्स नोटिस<');
  return html;
 }
 return sharedHtml;
}
// Byte-identical to public/robots.txt. Disallow controls crawling only and does
// not guarantee deindexing; no primary content page or crawler (including
// Bingbot) is blocked.
export const robots=`User-agent: Mediapartners-Google\nAllow: /\nDisallow: /THIRD_PARTY_NOTICES.md\n\nUser-agent: Google-Display-Ads-Bot\nAllow: /\nDisallow: /THIRD_PARTY_NOTICES.md\n\nUser-agent: *\nAllow: /\nDisallow: /THIRD_PARTY_NOTICES.md\n\nSitemap: ${site}sitemap.xml\n`;
// Sitemap lastmod: actual modification instants (ISO 8601 UTC) for URLs whose
// content changed at a known commit time; date-only values are preserved where
// that accurate day is already recorded and no newer change exists. Never set
// these to the build timestamp or the current date.
export const sitemapLastmod: Record<string, string> = {
 'remove-background-products': '2026-12-31',
 'remove-background-portraits': '2026-12-31',
 'remove-background-animals': '2026-12-31',
 'how-to-remove-background': '2026-12-31',
 'about': docsUpdateInstant,
 'privacy': '2026-12-22',
 'passport-exam-form-white-background': '2026-12-31',
 'amazon-flipkart-meesho-product-white-background': '2026-12-31',
 'remove-background-from-signature-png': '2026-12-31',
 'remove-bg-shutting-down': '2026-12-31',
 'photo-ka-background-kaise-hataye': '2026-12-31',
 'photo-background-hindi': '2026-12-31',
 'remove-background-cars': galleryRedesignInstant,
 'transparent-background': '2026-12-31',
};
export const sitemap=`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>${site}</loc><lastmod>${contentUpdateInstant}</lastmod></url>${pages.map(p=>`<url><loc>${site}${p.slug}/</loc><lastmod>${sitemapLastmod[p.slug] ?? p.lastModified}</lastmod></url>`).join('')}</urlset>\n`;
export function seoPlugin(): Plugin {let outDir: string;return {name:'clearcut-seo',configResolved(config){outDir=resolve(config.root,config.build.outDir);},transformIndexHtml:enhanceHome,closeBundle(){for(const p of pages){const directory=resolve(outDir,p.slug);mkdirSync(directory,{recursive:true});writeFileSync(resolve(directory,'index.html'),renderPage(p));}writeFileSync(resolve(outDir,'robots.txt'),robots);writeFileSync(resolve(outDir,'sitemap.xml'),sitemap);
// The transparent page references its editor bundle through stable placeholder
// URLs (so render-time output stays deterministic); pin them to the hashed
// Vite output here. A missing bundle must fail the build, not ship a broken page.
const assets=readdirSync(resolve(outDir,'assets'));
const editorJs=assets.filter(file=>/^transparent-editor-[A-Za-z0-9_-]+\.js$/.test(file));
const editorCss=assets.filter(file=>/^transparent-editor-[A-Za-z0-9_-]+\.css$/.test(file));
if(editorJs.length!==1||editorCss.length!==1)throw new Error(`Expected exactly one transparent-editor JS and CSS bundle, got ${JSON.stringify({editorJs,editorCss})}`);
const interactivePageSlugs=['transparent-background','passport-exam-form-white-background','remove-background-cars',...pages.filter(page=>page.isGuide&&!['transparent-background','passport-exam-form-white-background','remove-background-cars'].includes(page.slug)).map(page=>page.slug)];
for(const slug of interactivePageSlugs){
 const pagePath=resolve(outDir,slug,'index.html');
 let pageHtml=readFileSync(pagePath,'utf8');
 for(const [placeholder,bundle] of [['/assets/transparent-editor.js',editorJs[0]],['/assets/transparent-editor.css',editorCss[0]]] as const){
  if(!pageHtml.includes(placeholder))throw new Error(`Interactive page ${slug} is missing the ${placeholder} placeholder`);
  pageHtml=pageHtml.replace(placeholder,`/assets/${bundle}`);
 }
 writeFileSync(pagePath,pageHtml);
}
// Wire the dedicated homepage-style interactions onto subpages only. The car page
// deliberately keeps its existing editor markup, stylesheet and script unchanged.
const subpageUiJs=assets.filter(file=>/^subpage-ui-[A-Za-z0-9_-]+\.js$/.test(file));
if(subpageUiJs.length!==1)throw new Error(`Expected exactly one subpage-ui JS bundle, got ${JSON.stringify(subpageUiJs)}`);
const subpageUiSlugs=['transparent-background','passport-exam-form-white-background',...pages.filter(page=>page.isGuide&&!['transparent-background','passport-exam-form-white-background','remove-background-cars'].includes(page.slug)).map(page=>page.slug)];
for(const slug of subpageUiSlugs){
 const pagePath=resolve(outDir,slug,'index.html');
 let pageHtml=readFileSync(pagePath,'utf8');
 const placeholder='/assets/subpage-ui.js';
 if(!pageHtml.includes(placeholder))throw new Error(`Subpage ${slug} is missing the ${placeholder} placeholder`);
 pageHtml=pageHtml.replace(placeholder,`/assets/${subpageUiJs[0]}`);
 writeFileSync(pagePath,pageHtml);
}
// Apply the AdSense loader after all custom HTML pages have been generated.
// This covers the homepage, all SEO/guide pages and any additional HTML output.
// The homepage and full editorial/guide pages receive one body ad unit.
// About, Privacy and Contact pages stay ad-free; preserve 404 and Google verification HTML.
const publicPagePaths=[
 {filePath:resolve(outDir,'index.html'),includeAdUnit:true},
 ...pages.map(page=>({filePath:resolve(outDir,page.slug,'index.html'),includeAdUnit:page.isGuide})),
];
for(const {filePath,includeAdUnit} of publicPagePaths){
 const original=readFileSync(filePath,'utf8');
 let updated=withAdSenseCode(original);
 if(includeAdUnit)updated=withAdSenseMultiplexUnit(updated);
 const loaderMatches=updated.match(/pagead2\.googlesyndication\.com\/pagead\/js\/adsbygoogle\.js\?client=ca-pub-9080692278127549/g)||[];
 if(loaderMatches.length!==1)throw new Error('Expected one AdSense loader in ' + filePath + ', found ' + loaderMatches.length);
 const unitMatches=updated.match(/data-ad-slot="7696900766"/g)||[];
 const expectedUnits=includeAdUnit?1:0;
 if(unitMatches.length!==expectedUnits)throw new Error('Expected ' + expectedUnits + ' AdSense Multiplex unit(s) in ' + filePath + ', found ' + unitMatches.length);
 if(includeAdUnit){
  const unitPosition=updated.indexOf('data-ad-slot="7696900766"');
  const bodyStart=updated.indexOf('<body');
  const mainEnd=updated.indexOf('</main>');
  if(bodyStart<0||mainEnd<0||unitPosition<bodyStart||unitPosition>mainEnd)throw new Error('AdSense Multiplex unit must be inside the main body content: ' + filePath);
  if(!updated.includes('(adsbygoogle = window.adsbygoogle || []).push({});'))throw new Error('AdSense Multiplex unit is missing its initialization call: ' + filePath);
 }
 if(updated!==original)writeFileSync(filePath,updated);
}
}};}

