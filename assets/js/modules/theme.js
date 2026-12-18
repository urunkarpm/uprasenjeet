/* ==========================================================================
   BLUEPRINT STUDIO — COMPOSITOR-DRIVEN VERTICAL THEME REVEAL
   ========================================================================== */

let transitionRunning = false;

function applyTheme(theme) {
  const root = document.documentElement;
  root.dataset.theme = theme;

  try {
    localStorage.setItem('theme-pref', theme);
  } catch {
    // The theme still works when storage is unavailable.
  }
}

export async function toggleTheme() {
  if (transitionRunning) return;

  const root = document.documentElement;
  const currentTheme = root.dataset.theme || 'light';
  const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (reduceMotion || typeof document.startViewTransition !== 'function') {
    applyTheme(newTheme);
    return;
  }

  transitionRunning = true;
  root.classList.add('theme-transitioning', `theme-transition-to-${newTheme}`);

  try {
    // Let the browser snapshot the old page, then animate only the new snapshot.
    const transition = document.startViewTransition(() => {
      applyTheme(newTheme);
    });

    await transition.finished;
  } catch {
    // Keep the toggle functional if the browser cancels or rejects a transition.
    applyTheme(newTheme);
  } finally {
    root.classList.remove('theme-transitioning', 'theme-transition-to-dark', 'theme-transition-to-light');
    transitionRunning = false;
  }
}

export function initTheme() {
  let savedTheme = 'light';

  try {
    const stored = localStorage.getItem('theme-pref');
    if (stored === 'dark' || stored === 'light') {
      savedTheme = stored;
    }
  } catch {
    // Default to light when storage is unavailable.
  }

  applyTheme(savedTheme);

  const themeToggle = document.getElementById('theme-toggle');
  if (themeToggle) {
    themeToggle.addEventListener('click', toggleTheme);
  }
}
