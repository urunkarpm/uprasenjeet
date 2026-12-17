/* ==========================================================================
   BLUEPRINT STUDIO — PIXEL-BY-PIXEL THEME TRANSITION
   ========================================================================== */

let transitionRunning = false;

function applyTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  document.documentElement.dataset.theme = theme;
  localStorage.setItem('theme-pref', theme);
}

function ensureTransitionStyles() {
  if (document.getElementById('theme-pixel-styles')) return;

  const style = document.createElement('style');
  style.id = 'theme-pixel-styles';
  style.textContent = `
    .theme-pixel-transition {
      position: fixed;
      inset: 0;
      z-index: 10001;
      display: grid;
      pointer-events: none;
      overflow: hidden;
      contain: strict;
    }
    .theme-pixel {
      min-width: 0;
      min-height: 0;
      background: var(--pixel-old-theme);
      opacity: 1;
      will-change: opacity;
      animation: theme-pixel-dissolve 360ms ease-out forwards;
      animation-delay: var(--pixel-delay, 0ms);
    }
    @keyframes theme-pixel-dissolve {
      from { opacity: 1; }
      to { opacity: 0; }
    }
    @media (prefers-reduced-motion: reduce) {
      .theme-pixel-transition { display: none !important; }
    }
  `;
  document.head.appendChild(style);
}

function createPixelTransition(oldTheme) {
  const overlay = document.createElement('div');
  overlay.className = 'theme-pixel-transition';
  overlay.setAttribute('aria-hidden', 'true');

  const width = window.innerWidth;
  const height = window.innerHeight;
  // Keep the cells close to square while limiting the total number of nodes.
  const columns = Math.max(16, Math.min(48, Math.round(width / 28)));
  const rows = Math.max(1, Math.ceil(columns * height / width));
  const oldColor = oldTheme === 'dark' ? '#090B10' : '#F5F2EC';

  overlay.style.setProperty('--pixel-old-theme', oldColor);
  overlay.style.gridTemplateColumns = `repeat(${columns}, minmax(0, 1fr))`;
  overlay.style.gridTemplateRows = `repeat(${rows}, minmax(0, 1fr))`;

  const fragment = document.createDocumentFragment();
  const total = columns * rows;

  for (let index = 0; index < total; index += 1) {
    const pixel = document.createElement('span');
    pixel.className = 'theme-pixel';

    // A deterministic pseudo-random sequence gives the reveal an organic,
    // chameleon-like spread without allocating random values on every run.
    const noise = ((index * 9301 + 49297) % 233280) / 233280;
    pixel.style.setProperty('--pixel-delay', `${Math.round(noise * 420)}ms`);
    fragment.appendChild(pixel);
  }

  overlay.appendChild(fragment);
  document.body.appendChild(overlay);
  return overlay;
}

export async function toggleTheme() {
  if (transitionRunning) return;

  const currentTheme = document.documentElement.dataset.theme
    || document.documentElement.getAttribute('data-theme')
    || 'light';
  const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (reduceMotion) {
    applyTheme(newTheme);
    return;
  }

  transitionRunning = true;
  ensureTransitionStyles();

  const pixels = createPixelTransition(currentTheme);

  try {
    // Paint the old-theme pixel layer before switching the page underneath it.
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    applyTheme(newTheme);

    const totalDuration = 780;
    await new Promise(resolve => window.setTimeout(resolve, totalDuration));
  } finally {
    pixels.remove();
    transitionRunning = false;
  }
}

export function initTheme() {
  const savedTheme = localStorage.getItem('theme-pref') || 'light';
  applyTheme(savedTheme);

  const themeToggle = document.getElementById('theme-toggle');
  if (themeToggle) {
    themeToggle.addEventListener('click', toggleTheme);
  }
}
