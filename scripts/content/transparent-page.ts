import type { LegacyGuideSource } from './types.ts';

/**
 * Search-focused transparent-PNG guide kept in the first HTML response.
 *
 * The prose sections below are placed by the dedicated renderer
 * (scripts/content/transparent-renderer.ts) into the landing-page sequence:
 * hero, benefit strip, transparency demonstration, four steps, subject
 * examples, "Why use Clearcutt", these prose sections, the editing-tools
 * section, use cases, FAQ, related guides and the closing call to action.
 * The FAQ array feeds both the visible section and the FAQPage structured
 * data, so they cannot drift apart.
 */
export const transparentPage = ['transparent-background','Free Transparent Background Maker','Make a transparent PNG free in your browser. Clearcutt removes image backgrounds on your device — no watermark, no sign-up — then download PNG or JPG.',[
 ['How PNG transparency works','PNG stores an opacity value for each pixel, so a pixel can be fully transparent, fully opaque, or partly transparent at the edge of your cutout. The editor’s checkerboard is a visual guide and is not included in the downloaded image. Partly transparent edge pixels can help the cutout blend into a layout.'],
 ['Verify the transparency before you download','Compare Original and Result to check the cutout, and use Erase and Restore to correct the mask where it went wrong. Some image viewers display transparent areas against white or black, which can look like a solid background. Place the exported file over a colored page or background to confirm the transparency is really there.'],
 ['Why PNG and not JPG','PNG is the transparent format Clearcutt downloads: it preserves an alpha channel, so removed areas can stay see-through. JPEG does not support an alpha channel, so the JPG download fills transparent areas with white. WebP can also support transparency in general, but Clearcutt currently exports transparent cutouts as PNG. For a format-level comparison, see the [MDN image file type guide](https://developer.mozilla.org/en-US/docs/Web/Media/Guides/Formats/Image_types).'],
 ['What Trim empty edges does','Trim empty edges crops the unused transparent canvas around the subject, so the download contains just the cutout. Leave it off to keep the photo’s original dimensions when your layout expects them. Trimming changes the canvas size only, not the level of transparency in the pixels themselves. Trimming helps most when the subject fills only part of the frame, such as a vehicle shot with a lot of empty driveway around it; the [car background remover](/remove-background-cars/) covers what to check on a vehicle cutout first.'],
 ['Graphics and logos','You can try graphics with a clear foreground, but fine lettering and internal spaces may need correction with the brushes. The AI identifies subjects rather than selecting every logo color precisely. Clearcutt does not vectorize artwork or export SVG. For cutouts you plan to place on white in a catalog, see the [product photo guide](/remove-background-products/).']],
 [['Is the checkerboard included in my downloaded PNG?','No. The checkerboard is only a visual indicator of transparency in the editor. The downloaded PNG contains alpha transparency wherever the background was removed.'],
 ['Can I save a transparent JPG?','No. The JPEG format cannot store per-pixel transparency, so a transparent cutout has to be exported as a PNG. Clearcutt’s download button exports a PNG at full output size.'],
 ['What does the Trim empty edges option do?','It crops the empty transparent canvas around the subject so the PNG contains just the cutout. Leave it unchecked if you need the original image dimensions, for example for a layout that expects them.'],
 ['My PNG looks like it has a white or black background in another app. Is the transparency gone?','Probably not. Many viewers render transparent pixels against white or black by default. Place the file over a colored background or a web page to confirm the alpha channel is present.'],
 ['Do partly transparent edge pixels survive the export?','Yes. Edge pixels can be partly transparent, which helps the cutout blend into a new background. Over-erasing hardens the edge, so use the Restore brush to bring back soft areas you removed by mistake.'],
 ['How do I make an image background transparent online?','Upload a JPG, PNG or WebP image in the editor above. Clearcutt processes it in your browser; compare Original and Result, refine with Erase or Restore if needed, keep the transparent checkerboard selected, and download PNG.'],
 ['Which image formats can I use with Clearcutt?','Upload a JPG, PNG or WebP image up to 20 MB and 25 megapixels. HEIC files are not supported, and iOS browsers are not supported in the current release. Desktop Chrome or Edge is recommended.'],
 ['Does Clearcutt upload or store my photo?','No. The selected photo, generated mask and edits stay in browser memory on your device and are not uploaded to Clearcutt. Your browser downloads the AI model files and may cache them for later runs.'],
 ['Can I remove backgrounds from several photos at once?','Not currently. Clearcutt processes one photo per run. Batch processing and a public API are not available.']],
 {metaTitle:'Free Transparent Background Maker',h1:'Free Transparent Background Maker'},
] as const satisfies LegacyGuideSource;
