/**
 * Dedicated entry for the transparent-background landing page.
 *
 * Mounts the shared editor (src/editor-core.ts) on the static page markup and
 * loads exactly two stylesheets' worth of styling: the shared editor component
 * styles and this page's layout. It intentionally does not import the homepage
 * landing bundle, membership, authentication, payment or account-security
 * modules, and it never downloads an AI model on its own — the model and
 * inference runtime load lazily inside the editor when the visitor starts a
 * first processing run.
 */
import './editor.css';
import './transparent.css';
import {initEditor} from './editor-core.ts';
import {initSubpageUi} from './subpage-ui.ts';

initEditor();
initSubpageUi();

const sampleTrack = document.getElementById('t-sample-track');

if (sampleTrack) {
  const deferredImages = [...sampleTrack.querySelectorAll<HTMLImageElement>('img[data-sample-src]')];
  const loadSampleImage = (image: HTMLImageElement) => {
    const source = image.dataset.sampleSrc;
    if (!source) return;
    image.src = source;
    delete image.dataset.sampleSrc;
  };

  if (deferredImages.length && 'IntersectionObserver' in window) {
    const sampleObserver = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const image = entry.target as HTMLImageElement;
        loadSampleImage(image);
        sampleObserver.unobserve(image);
      }
    }, { root: sampleTrack, rootMargin: '0px 180px', threshold: 0.01 });
    for (const image of deferredImages) sampleObserver.observe(image);
  } else {
    deferredImages.forEach(loadSampleImage);
  }
}

const samplePrevious = document.querySelector<HTMLButtonElement>('[data-sample-prev]');
const sampleNext = document.querySelector<HTMLButtonElement>('[data-sample-next]');

if (sampleTrack && samplePrevious && sampleNext) {
  const updateSampleControls = () => {
    const maxScroll = sampleTrack.scrollWidth - sampleTrack.clientWidth;
    samplePrevious.disabled = sampleTrack.scrollLeft <= 1;
    sampleNext.disabled = maxScroll <= 1 || sampleTrack.scrollLeft >= maxScroll - 1;
  };

  const scrollSamples = (direction: -1 | 1) => {
    const card = sampleTrack.querySelector<HTMLElement>('.t-sample-card');
    const gap = Number.parseFloat(getComputedStyle(sampleTrack).columnGap) || 12;
    const distance = (card?.getBoundingClientRect().width ?? sampleTrack.clientWidth * 0.7) + gap;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    sampleTrack.scrollBy({ left: direction * distance, behavior: reducedMotion ? 'auto' : 'smooth' });
  };

  samplePrevious.addEventListener('click', () => scrollSamples(-1));
  sampleNext.addEventListener('click', () => scrollSamples(1));
  sampleTrack.addEventListener('scroll', updateSampleControls, { passive: true });
  window.addEventListener('resize', updateSampleControls, { passive: true });
  requestAnimationFrame(updateSampleControls);
}
