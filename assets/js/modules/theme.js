/* ==========================================================================
   BLUEPRINT STUDIO — CINEMATIC SUNRISE / SUNSET THEME SWITCHER
   ========================================================================== */

let transitionRunning = false;

function applyTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  document.documentElement.dataset.theme = theme;
  localStorage.setItem('theme-pref', theme);
}

function ensureTransitionStyles() {
  if (document.getElementById('sun-cycle-styles')) return;

  const style = document.createElement('style');
  style.id = 'sun-cycle-styles';
  style.textContent = `
    .sun-cycle-page-cover {
      position: fixed;
      inset: 0;
      z-index: 10002;
      pointer-events: none;
      transform: scaleY(1);
      transform-origin: top center;
      will-change: transform;
      backface-visibility: hidden;
    }
    .sun-cycle-scene {
      position: fixed;
      inset: 0;
      z-index: 10001;
      overflow: hidden;
      pointer-events: none;
      opacity: 0;
      isolation: isolate;
      background:
        radial-gradient(ellipse 75% 43% at 50% 100%, rgba(255, 183, 105, .48), transparent 72%),
        linear-gradient(180deg, #17243c 0%, #59647a 43%, #d28b70 76%, #f3c28d 100%);
      contain: strict;
    }
    .sun-cycle-scene::before {
      content: '';
      position: absolute;
      inset: 0;
      opacity: .7;
      background: linear-gradient(180deg, rgba(8,14,29,.12), transparent 52%, rgba(255,205,150,.12));
    }
    .sun-cycle-sun {
      position: absolute;
      left: 50%;
      top: 50%;
      width: clamp(76px, 13vw, 150px);
      aspect-ratio: 1;
      border-radius: 50%;
      transform: translate3d(-50%, 42vh, 0);
      background: radial-gradient(circle at 36% 30%, #fff5d9 0%, #ffd58e 34%, #f5a65f 72%, #e58a62 100%);
      box-shadow: 0 0 45px 12px rgba(255,190,119,.34), 0 0 130px 45px rgba(255,165,105,.2);
      will-change: transform, opacity;
    }
    .sun-cycle-horizon {
      position: absolute;
      left: -10%;
      right: -10%;
      bottom: -12vh;
      height: 30vh;
      border-radius: 50% 50% 0 0;
      background: linear-gradient(180deg, rgba(38,43,57,.08), rgba(13,20,34,.82) 60%);
      filter: blur(2px);
      transform: translateZ(0);
    }
    .sun-cycle-stars {
      position: absolute;
      inset: 0;
      opacity: 0;
      background-image:
        radial-gradient(1.5px 1.5px at 12% 22%, #fff 98%, transparent),
        radial-gradient(1px 1px at 28% 14%, #fff 98%, transparent),
        radial-gradient(1.5px 1.5px at 73% 18%, #fff 98%, transparent),
        radial-gradient(1px 1px at 86% 34%, #fff 98%, transparent),
        radial-gradient(1px 1px at 61% 9%, #fff 98%, transparent),
        radial-gradient(1.5px 1.5px at 43% 27%, #fff 98%, transparent);
    }
    @media (max-width: 600px) {
      .sun-cycle-sun { width: 82px; }
      .sun-cycle-horizon { height: 24vh; }
    }
    @media (prefers-reduced-motion: reduce) {
      .sun-cycle-scene { display: none !important; }
    }
  `;
  document.head.appendChild(style);
}

function createSunScene() {
  const cover = document.createElement('div');
  cover.className = 'sun-cycle-page-cover';
  cover.setAttribute('aria-hidden', 'true');

  const scene = document.createElement('div');
  scene.className = 'sun-cycle-scene';
  scene.setAttribute('aria-hidden', 'true');
  scene.innerHTML = '<div class="sun-cycle-stars"></div><div class="sun-cycle-sun"></div><div class="sun-cycle-horizon"></div>';

  document.body.append(cover, scene);
  return { scene, cover };
}

export async function toggleTheme() {
  if (transitionRunning) return;

  const currentTheme = document.documentElement.dataset.theme || document.documentElement.getAttribute('data-theme') || 'light';
  const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (reduceMotion) {
    applyTheme(newTheme);
    return;
  }

  transitionRunning = true;
  ensureTransitionStyles();

  const { scene, cover } = createSunScene();
  const sun = scene.querySelector('.sun-cycle-sun');
  const stars = scene.querySelector('.sun-cycle-stars');
  const rising = newTheme === 'light';
  const oldPageColor = currentTheme === 'dark' ? '#090B10' : '#F5F2EC';
  cover.style.backgroundColor = oldPageColor;
  cover.style.transformOrigin = rising ? 'center bottom' : 'center top';

  try {
    // Let the sky arrive first, then move the sun across the horizon.
    await scene.animate(
      [{ opacity: 0 }, { opacity: 1 }],
      { duration: 220, easing: 'ease-out', fill: 'forwards' }
    ).finished;

    applyTheme(newTheme);

    const pageWipe = cover.animate(
      [{ transform: 'scaleY(1)' }, { transform: 'scaleY(0)' }],
      {
        duration: 1120,
        easing: rising ? 'cubic-bezier(0.22, 0.72, 0.24, 1)' : 'cubic-bezier(0.65, 0, 0.78, 0.28)',
        fill: 'forwards'
      }
    );

    const sunMotion = rising
      ? [{ transform: 'translate3d(-50%, 42vh, 0)' }, { transform: 'translate3d(-50%, -42vh, 0)' }]
      : [{ transform: 'translate3d(-50%, -42vh, 0)' }, { transform: 'translate3d(-50%, 42vh, 0)' }];

    const sunAnimation = sun.animate(sunMotion, {
      duration: 1120,
      easing: rising ? 'cubic-bezier(0.22, 0.72, 0.24, 1)' : 'cubic-bezier(0.65, 0, 0.78, 0.28)',
      fill: 'forwards'
    });

    if (!rising) {
      stars.animate([{ opacity: 0 }, { opacity: .9 }], {
        duration: 850, delay: 260, easing: 'ease-out', fill: 'forwards'
      });
    } else {
      stars.animate([{ opacity: .9 }, { opacity: 0 }], {
        duration: 700, easing: 'ease-in', fill: 'forwards'
      });
    }

    await Promise.all([
      new Promise(resolve => {
        sunAnimation.onfinish = resolve;
        sunAnimation.oncancel = resolve;
      }),
      pageWipe.finished
    ]);

    await scene.animate(
      [{ opacity: 1 }, { opacity: 0 }],
      { duration: 480, easing: 'cubic-bezier(0.4, 0, 1, 1)', fill: 'forwards' }
    ).finished;
  } finally {
    scene.remove();
    cover.remove();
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
