/** Ustawienia czytelności (rozmiar tekstu, kontrast) i menu mobilne. */
const KEY = 'pzd-a11y';
type TextSize = 'normal' | 'large' | 'xlarge';
interface Prefs {
  text?: TextSize;
  contrast?: 'high' | 'normal';
}

function load(): Prefs {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? '{}') as Prefs;
  } catch {
    return {};
  }
}
function save(p: Prefs) {
  try {
    localStorage.setItem(KEY, JSON.stringify(p));
  } catch {
    /* tryb prywatny: ustawienie obowiązuje do końca wizyty */
  }
}

const root = document.documentElement;
const prefs = load();

function applyText(size: TextSize) {
  if (size === 'normal') delete root.dataset.text;
  else root.dataset.text = size;
  document.querySelectorAll<HTMLButtonElement>('[data-text-size]').forEach((b) => {
    b.setAttribute('aria-pressed', String(b.dataset.textSize === size));
  });
}
function applyContrast(high: boolean) {
  if (high) root.dataset.contrast = 'high';
  else delete root.dataset.contrast;
  document.getElementById('contrast-toggle')?.setAttribute('aria-pressed', String(high));
}

applyText(prefs.text ?? 'normal');
applyContrast(root.dataset.contrast === 'high');

document.querySelectorAll<HTMLButtonElement>('[data-text-size]').forEach((b) => {
  b.addEventListener('click', () => {
    const size = b.dataset.textSize as TextSize;
    applyText(size);
    save({ ...load(), text: size });
  });
});
document.getElementById('contrast-toggle')?.addEventListener('click', () => {
  const high = root.dataset.contrast !== 'high';
  applyContrast(high);
  save({ ...load(), contrast: high ? 'high' : 'normal' });
});

// Menu mobilne
const toggle = document.getElementById('menu-toggle');
const nav = document.getElementById('main-nav');
if (toggle && nav) {
  const mq = window.matchMedia('(max-width: 62em)');
  const set = (open: boolean) => {
    toggle.setAttribute('aria-expanded', String(open));
    nav.dataset.collapsed = String(!open);
  };
  set(false);
  toggle.addEventListener('click', () => set(toggle.getAttribute('aria-expanded') !== 'true'));
  nav.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && mq.matches) {
      set(false);
      toggle.focus();
    }
  });
  mq.addEventListener('change', () => set(false));
}

document.querySelectorAll<HTMLButtonElement>('[data-print]').forEach((b) =>
  b.addEventListener('click', () => window.print()),
);
