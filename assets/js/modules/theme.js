/* ==========================================================================
   BLUEPRINT STUDIO — LOW-JANK VERTICAL PIXEL THEME TRANSITION
   ========================================================================== */

let transitionRunning = false;

function applyTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  document.documentElement.dataset.theme = theme;
  localStorage.setItem('theme-pref', theme);
}

function createPixelTransition(oldTheme) {
  const canvas = document.createElement('canvas');
  canvas.className = 'theme-pixel-transition';
  canvas.setAttribute('aria-hidden', 'true');

  Object.assign(canvas.style, {
    position: 'fixed',
    inset: '0',
    zIndex: '10001',
    width: '100%',
    height: '100%',
    display: 'block',
    pointerEvents: 'none',
    contain: 'strict'
  });

  const width = window.innerWidth;
  const height = window.innerHeight;
  // Cap backing resolution to reduce fill and clear cost on high-DPI phones.
  const scale = Math.min(window.devicePixelRatio || 1, 1.5);
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);

  const context = canvas.getContext('2d', { alpha: true, desynchronized: true });
  if (!context) return null;

  context.setTransform(scale, 0, 0, scale, 0, 0);
  context.fillStyle = oldTheme === 'dark' ? '#090B10' : '#F5F2EC';
  context.fillRect(0, 0, width, height);
  document.body.appendChild(canvas);

  return { canvas, context, width, height };
}

function runVerticalPixelSweep(layer, duration = 720) {
  return new Promise(resolve => {
    const { canvas, context, width, height } = layer;
    const pixelSize = 8;
    const columns = Math.ceil(width / pixelSize);
    const bandHeight = pixelSize;
    let startTime = 0;

    const drawFrame = timestamp => {
      if (!startTime) startTime = timestamp;
      const progress = Math.min(1, (timestamp - startTime) / duration);
      // Ease gently while keeping a steady, uninterrupted downward front.
      const eased = 1 - Math.pow(1 - progress, 1.15);
      const frontY = height * eased;
      const clearTo = Math.max(0, frontY - bandHeight);

      // Clear the already-revealed area in one GPU-friendly canvas operation.
      context.clearRect(0, 0, width, clearTo);

      // A fine 8px pixel edge gives the sweep texture without thousands of DOM nodes.
      const bandTop = Math.floor(clearTo / bandHeight) * bandHeight;
      for (let column = 0; column < columns; column += 1) {
        const x = column * pixelSize;
        const variation = ((column * 37 + 17) % 11) / 11 * bandHeight;
        const cellThreshold = bandTop + variation;
        if (frontY >= cellThreshold) {
          context.clearRect(x, bandTop, pixelSize + 1, bandHeight);
        }
      }

      if (progress < 1) {
        requestAnimationFrame(drawFrame);
      } else {
        context.clearRect(0, 0, width, height);
        resolve();
      }
    };

    requestAnimationFrame(drawFrame);
  });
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
  let layer = null;

  try {
    layer = createPixelTransition(currentTheme);
    if (!layer) {
      applyTheme(newTheme);
      return;
    }

    // Ensure the old-theme canvas is visible before applying the new theme beneath it.
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    applyTheme(newTheme);
    await runVerticalPixelSweep(layer);
  } finally {
    layer?.canvas.remove();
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
