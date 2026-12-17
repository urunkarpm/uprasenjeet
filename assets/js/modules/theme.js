/* ==========================================================================
   BLUEPRINT STUDIO — HORIZONTAL PIXEL-BY-PIXEL THEME TRANSITION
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
      animation: theme-pixel-dissolve 260ms linear forwards;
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

  // Small, near-square cells create a fine pixel texture without excessive DOM.
  const pixelSize = 10;
  const columns = Math.max(1, Math.min(240, Math.ceil(width / pixelSize)));
  const rows = Math.max(1, Math.min(180, Math.ceil(height / pixelSize)));
  const oldColor = oldTheme === 'dark' ? '#090B10' : '#F5F2EC';

  overlay.style.setProperty('--pixel-old-theme', oldColor);
  overlay.style.gridTemplateColumns = `repeat(${columns}, minmax(0, 1fr))`;
  overlay.style.gridTemplateRows = `repeat(${rows}, minmax(0, 1fr))`;

  const fragment = document.createDocumentFragment();

  // Every row shares the same column delay: the dissolve advances as one
  // straight horizontal front instead of scattered diagonal/stepped levels.
  const sweepDuration = 420;

  for (let row = 0; row < rows; row += 1) {
    for (let column = 0; column < columns; column += 1) {
      const pixel = document.createElement('span');
      pixel.className = 'theme-pixel';
      const delay = columns === 1 ? 0 : (column / (columns - 1)) * sweepDuration;
      pixel.style.setProperty('--pixel-delay', `${delay.toFixed(1)}ms`);
      fragment.appendChild(pixel);
    }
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
    // Ensure the old-color pixel grid is painted before changing the page below.
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    applyTheme(newTheme);

    const totalDuration = 420 + 260 + 80;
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
