/* ==========================================================================
   AI WORDMARK ACCENT CYCLING
   ========================================================================== */

export function initAiAnimator() {
  const aiWord = document.getElementById('ai-animated-word');
  if (!aiWord) return;

  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    return;
  }

  // Theme-safe brand accents that keep readable contrast on both light and dark surfaces.
  const palettes = {
    dark: ['#E5A737', '#D97757', '#60A5FA', '#C084FC', '#4ADE80', '#FF7262'],
    light: ['#8F5B0D', '#B8502C', '#1D4ED8', '#7C3AED', '#137738', '#C2410C']
  };

  let colorIndex = 0;
  let timerId = null;
  let isVisible = true;
  let currentDelay = 120;

  aiWord.style.transition = 'color 0.35s ease';

  function getPalette() {
    const theme = document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
    return palettes[theme];
  }

  function step() {
    if (document.hidden || !isVisible) return;
    const activePalette = getPalette();
    aiWord.style.color = activePalette[colorIndex % activePalette.length];
    colorIndex = (colorIndex + 1) % activePalette.length;

    if (currentDelay < 2200) {
      currentDelay = Math.min(Math.round(currentDelay * 1.15), 2200);
    }
    timerId = window.setTimeout(step, currentDelay);
  }

  function start(fast = false) {
    window.clearTimeout(timerId);
    if (fast) currentDelay = 120;
    step();
  }

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      isVisible = entry.isIntersecting;
      if (isVisible) start(false);
      else window.clearTimeout(timerId);
    }, { threshold: 0.1 }).observe(aiWord);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) window.clearTimeout(timerId);
    else if (isVisible) start(false);
  });

  new MutationObserver(() => {
    if (isVisible && !document.hidden) start(false);
  }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

  start(true);
}
