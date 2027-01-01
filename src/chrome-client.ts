import { bootPageArt } from './art/runtime';

function syncThemeButtons() {
  const current = document.documentElement.getAttribute('data-theme') || 'light';
  document.querySelectorAll<HTMLButtonElement>('[data-set-theme]').forEach((btn) => {
    btn.setAttribute('aria-pressed', String(btn.dataset.setTheme === current));
  });
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', current === 'dark' ? '#182334' : '#f9f5eb');
}

function bindThemeControls() {
  syncThemeButtons();
  document.querySelectorAll<HTMLButtonElement>('[data-set-theme]').forEach((btn) => {
    if (btn.dataset.bound === '1') return;
    btn.dataset.bound = '1';
    btn.addEventListener('click', () => {
      const next = btn.dataset.setTheme || 'light';
      localStorage.setItem('theme', next);

      const apply = () => {
        document.documentElement.setAttribute('data-theme', next);
        syncThemeButtons();
      };

      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (document.startViewTransition && !reduced && document.visibilityState === 'visible') {
        const vt = document.startViewTransition(apply);
        vt.ready.catch(() => {});
        vt.finished.catch(() => {});
      } else {
        apply();
      }
    });
  });
}

const TERROIR_CAPTIONS: Record<string, { region: string; coords: string }> = {
  burgundy: { region: 'Côte de Nuits', coords: '47°10′N 4°57′E' },
  piedmont: { region: 'Barolo, Langhe', coords: '44°36′N 7°56′E' },
  champagne: { region: 'Montagne de Reims', coords: '49°15′N 4°02′E' },
  chablis: { region: 'Chablis, Yonne', coords: '47°48′N 3°48′E' },
};

let plateDismissBound = false;

function plateParts() {
  const root = document.querySelector<HTMLElement>('[data-plate-index]');
  const trigger = root?.querySelector<HTMLButtonElement>('[data-plate-trigger]') ?? null;
  const card = root?.querySelector<HTMLElement>('[data-plate-card]') ?? null;
  return { root, trigger, card };
}

function closePlateIndex(restoreFocus = false) {
  const { trigger, card } = plateParts();
  if (!trigger || !card) return;
  const wasOpen = trigger.getAttribute('aria-expanded') === 'true';
  trigger.setAttribute('aria-expanded', 'false');
  card.hidden = true;
  card.classList.remove('is-open');
  if (restoreFocus && wasOpen) trigger.focus();
}

function openPlateIndex() {
  const { trigger, card } = plateParts();
  if (!trigger || !card) return;
  trigger.setAttribute('aria-expanded', 'true');
  card.hidden = false;
  card.classList.add('is-open');
}

const TERROIR_LABELS: Record<string, string> = {
  burgundy: 'Burgundy',
  piedmont: 'Piedmont',
  champagne: 'Champagne',
  chablis: 'Chablis',
};

function syncPlateCaption() {
  const caption = document.querySelector<HTMLElement>('[data-plate-caption]');
  const compact = document.querySelector<HTMLElement>('[data-plate-caption-compact]');
  const override = document.documentElement.dataset.terroir;
  const next = override ? TERROIR_CAPTIONS[override] : undefined;
  const nextLabel = override ? TERROIR_LABELS[override] : undefined;

  if (caption) {
    const fallback = caption.dataset.defaultCaption;
    if (!next || !fallback) {
      if (fallback) caption.textContent = fallback;
    } else {
      const plate = caption.dataset.platePrefix || '';
      caption.textContent = plate ? `${plate} · ${next.region} · ${next.coords}` : fallback;
    }
  }

  if (compact) {
    const fallback = compact.dataset.defaultCaption;
    if (!nextLabel || !fallback) {
      if (fallback) compact.textContent = fallback;
    } else {
      const plate = compact.dataset.platePrefix || '';
      compact.textContent = plate ? `${plate} · ${nextLabel}` : fallback;
    }
  }
}

function bindPlateIndex() {
  const { root, trigger, card } = plateParts();
  if (!root || !trigger || !card || trigger.dataset.bound === '1') return;
  trigger.dataset.bound = '1';

  const caption = root.querySelector<HTMLElement>('[data-plate-caption]');
  const compact = root.querySelector<HTMLElement>('[data-plate-caption-compact]');
  if (caption && !caption.dataset.defaultCaption) {
    caption.dataset.defaultCaption = caption.textContent || '';
    const prefix = caption.dataset.platePrefix || (caption.textContent || '').split(' · ').slice(0, 2).join(' · ');
    caption.dataset.platePrefix = prefix;
  }
  if (compact && !compact.dataset.defaultCaption) {
    compact.dataset.defaultCaption = compact.textContent || '';
    const prefix = compact.dataset.platePrefix || (compact.textContent || '').split(' · ').slice(0, 2).join(' · ');
    compact.dataset.platePrefix = prefix;
  }
  syncPlateCaption();

  trigger.addEventListener('click', (e) => {
    e.stopPropagation();
    const willOpen = trigger.getAttribute('aria-expanded') !== 'true';
    if (willOpen) openPlateIndex();
    else closePlateIndex(true);
  });

  trigger.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    e.preventDefault();
    trigger.click();
  });

  if (!plateDismissBound) {
    plateDismissBound = true;
    document.addEventListener('click', (e) => {
      const target = e.target as Node | null;
      const current = plateParts();
      if (!target || !current.root) return;
      if (!current.root.contains(target)) closePlateIndex(false);
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') closePlateIndex(true);
    });
    const terroirObs = new MutationObserver(syncPlateCaption);
    terroirObs.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-terroir'],
    });
  }
}

function bootChrome() {
  bindThemeControls();
  bindPlateIndex();
  bootPageArt();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootChrome);
} else {
  bootChrome();
}

document.addEventListener('astro:after-swap', syncThemeButtons);
document.addEventListener('astro:page-load', bootChrome);
