export function initSubpageUi(doc: Document = document): void {
  const play = doc.querySelector<HTMLButtonElement>('[data-cc-play-demo]');
  const demo = doc.querySelector<HTMLImageElement>('[data-cc-hero-demo]');
  if (play && demo) {
    play.addEventListener('click', () => {
      const gif = demo.dataset.gifSrc;
      if (!gif) return;
      demo.src = gif;
      demo.alt = 'Animated Clearcutt background-removal demonstration';
      play.hidden = true;
    }, { once: true });
  }

  const quality = doc.querySelector<HTMLElement>('[data-cc-quality]');
  if (quality) {
    const tabs = [...quality.parentElement!.querySelectorAll<HTMLButtonElement>('[data-cc-category]')];
    const after = quality.querySelector<HTMLImageElement>('[data-cc-quality-after]');
    const before = quality.querySelector<HTMLImageElement>('[data-cc-quality-before] img');
    const slider = quality.querySelector<HTMLInputElement>('[data-cc-quality-slider]');
    const backdrops: Record<string, string> = {
      products: '#dce8d8',
      people: '#e9e2d8',
      animals: '#d8e4db',
      cars: '#dce4ea',
      graphics: '#efe0d9',
    };
    const updateSplit = () => {
      const value = Math.max(0, Math.min(100, Number(slider?.value ?? 50)));
      quality.style.setProperty('--cc-split', value + '%');
      slider?.setAttribute('aria-valuetext', value + '% studio background visible');
    };
    const choose = (button: HTMLButtonElement) => {
      const key = button.dataset.ccCategory;
      if (!key || !Object.hasOwn(backdrops, key) || !after || !before) return;
      const image = '/artwork/gallery/' + key + '.webp';
      quality.dataset.ccCategory = key;
      quality.setAttribute('aria-labelledby', button.id);
      after.src = image;
      before.src = image;
      after.alt = 'Original ' + key + ' Clearcutt illustration on a transparency preview';
      quality.style.setProperty('--cc-backdrop', backdrops[key]);
      for (const tab of tabs) {
        const selected = tab === button;
        tab.setAttribute('aria-selected', String(selected));
        tab.tabIndex = selected ? 0 : -1;
      }
      if (slider) slider.value = '50';
      updateSplit();
    };
    for (const [index, tab] of tabs.entries()) {
      tab.addEventListener('click', () => choose(tab));
      tab.addEventListener('keydown', event => {
        let next: number | null = null;
        if (event.key === 'ArrowRight') next = (index + 1) % tabs.length;
        else if (event.key === 'ArrowLeft') next = (index + tabs.length - 1) % tabs.length;
        else if (event.key === 'Home') next = 0;
        else if (event.key === 'End') next = tabs.length - 1;
        if (next === null) return;
        event.preventDefault();
        choose(tabs[next]);
        tabs[next].focus();
      });
    }
    slider?.addEventListener('input', updateSplit);
    updateSplit();
  }

  const finish = doc.querySelector<HTMLElement>('[data-cc-finish]');
  if (finish) {
    const status = finish.querySelector<HTMLElement>('[data-cc-finish-status]');
    const backgrounds: Record<string, string> = {
      transparent: 'transparent',
      white: '#ffffff',
      sage: '#e4eddf',
      blush: '#f6e4dd',
    };
    const buttons = [...finish.querySelectorAll<HTMLButtonElement>('[data-cc-finish-color]')];
    for (const button of buttons) {
      button.addEventListener('click', () => {
        const key = button.dataset.ccFinishColor;
        if (!key || !Object.hasOwn(backgrounds, key)) return;
        finish.dataset.ccFinish = key;
        const stage = finish.querySelector<HTMLElement>('.cc-finish-stage');
        stage?.style.setProperty('--cc-finish-bg', backgrounds[key]);
        for (const item of buttons) item.setAttribute('aria-pressed', String(item === button));
        if (status) status.textContent = key === 'transparent' ? 'Transparent background' : key[0].toUpperCase() + key.slice(1) + ' background';
      });
    }
  }

  const menu = doc.querySelector<HTMLDetailsElement>('.cc-mobile-menu');
  if (menu) {
    for (const link of menu.querySelectorAll('a')) link.addEventListener('click', () => { menu.open = false; });
    menu.addEventListener('keydown', event => {
      if (event.key !== 'Escape' || !menu.open) return;
      menu.open = false;
      menu.querySelector('summary')?.focus();
    });
  }

  const floating = doc.querySelector<HTMLElement>('[data-cc-floating-cta]');
  const editor = doc.getElementById('workspace');
  const view = doc.defaultView;
  if (floating && editor && view && 'IntersectionObserver' in view) {
    const observer = new view.IntersectionObserver(entries => {
      const visible = entries.some(entry => entry.isIntersecting && entry.intersectionRatio > 0.15);
      floating.classList.toggle('is-hidden', visible);
    }, { threshold: [0, 0.15, 0.5] });
    observer.observe(editor);
  }
}
