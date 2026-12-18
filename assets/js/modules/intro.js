/* ==========================================================================
   PORTFOLIO INTRO — CENTERED WORDMARK TO HEADER + RADIAL REVEAL
   ========================================================================== */

const INTRO_HOLD_MS = 450;
const LOGO_TRAVEL_MS = 650;
const MOBILE_LOGO_TRAVEL_MS = 750;
const RIPPLE_REVEAL_MS = 750;
const INTRO_FAILSAFE_MS = 4500;
const INTRO_SOUND_SRC = 'assets/audio/intro-click.mp3';

function createIntroAudio() {
  if (typeof Audio !== 'function') return null;
  const audio = new Audio(INTRO_SOUND_SRC);
  audio.preload = 'auto';
  return audio;
}

const wait = (duration) => new Promise((resolve) => window.setTimeout(resolve, duration));

function cleanupIntroNodes(overlay) {
  document.querySelector('.intro-logo-flight')?.remove();
  document.querySelector('.intro-ripple-ring')?.remove();
  overlay?.remove();
  document.body.classList.remove('intro-pending');
  document.body.style.overflow = '';
}

export async function initIntro() {
  const overlay = document.getElementById('site-intro');
  const headerLogo = document.querySelector('.site-header .brand-logo');

  if (!overlay || !headerLogo) {
    cleanupIntroNodes(overlay);
    return;
  }

  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
      typeof Element.prototype.animate !== 'function') {
    cleanupIntroNodes(overlay);
    return;
  }

  let finished = false;
  const failsafeId = window.setTimeout(() => {
    if (!finished) {
      finished = true;
      cleanupIntroNodes(overlay);
    }
  }, INTRO_FAILSAFE_MS);

  try {
    if (document.fonts?.ready) {
      await Promise.race([document.fonts.ready, wait(250)]);
    }

    const logoImages = Array.from(headerLogo.querySelectorAll('img'));
    if (logoImages.length) {
      await Promise.race([
        Promise.all(logoImages.map((img) => {
          if (img.complete && img.naturalWidth > 0) {
            return img.decode?.().catch(() => {}) ?? Promise.resolve();
          }
          return new Promise((resolve) => {
            img.addEventListener('load', resolve, { once: true });
            img.addEventListener('error', resolve, { once: true });
          });
        })),
        wait(400)
      ]);
    }

    if (finished) return;

    const target = headerLogo.getBoundingClientRect();
    if (!target.width || !target.height) {
      cleanupIntroNodes(overlay);
      return;
    }

    const flight = headerLogo.cloneNode(true);
    flight.removeAttribute('href');
    flight.setAttribute('aria-hidden', 'true');
    flight.setAttribute('tabindex', '-1');
    flight.classList.add('intro-logo-flight');
    flight.style.left = `${target.left}px`;
    flight.style.top = `${target.top}px`;
    flight.style.width = `${target.width}px`;
    flight.style.height = `${target.height}px`;

    const isMobile = window.matchMedia('(max-width: 600px)').matches;
    const mobileSidePadding = 32;
    const mobileAvailableWidth = Math.max(0, window.innerWidth - mobileSidePadding * 2);
    const scale = isMobile
      ? Math.min(2.6, mobileAvailableWidth / target.width)
      : Math.min(3.6, Math.max(3.1, window.innerWidth / 380));
    const travelDuration = isMobile ? MOBILE_LOGO_TRAVEL_MS : LOGO_TRAVEL_MS;
    const travelEasing = isMobile
      ? 'cubic-bezier(0.22, 0.61, 0.36, 1)'
      : 'cubic-bezier(0.22, 1, 0.36, 1)';
    const offsetX = window.innerWidth / 2 - (target.left + target.width / 2);
    const offsetY = window.innerHeight / 2 - (target.top + target.height / 2);
    const centeredTransform = `translate3d(${offsetX}px, ${offsetY}px, 0) scale(${scale})`;

    const isDarkTheme = document.documentElement.dataset.theme === 'dark';
    const flightLightImg = flight.querySelector('.brand-logo-img--on-light');
    const flightDarkImg = flight.querySelector('.brand-logo-img--on-dark');
    const introImg = isDarkTheme ? flightLightImg : flightDarkImg;
    const headerImg = isDarkTheme ? flightDarkImg : flightLightImg;

    if (introImg && headerImg) {
      introImg.style.opacity = '1';
      headerImg.style.opacity = '0';
    }

    const introAudio = createIntroAudio();
    introAudio?.load?.();

    const unlockAudio = () => {
      if (!introAudio) return;
      introAudio.muted = true;
      introAudio.play().then(() => {
        introAudio.pause();
        introAudio.currentTime = 0;
        introAudio.muted = false;
      }).catch(() => {
        introAudio.muted = false;
      });
    };
    window.addEventListener('pointerdown', unlockAudio, { once: true });
    window.addEventListener('keydown', unlockAudio, { once: true });

    flight.style.transform = centeredTransform;
    document.body.appendChild(flight);

    await wait(INTRO_HOLD_MS);
    window.removeEventListener('pointerdown', unlockAudio);
    window.removeEventListener('keydown', unlockAudio);

    if (finished) return;

    // Autoplay policies may block unmuted audio before user interaction; fail silently.
    introAudio?.play().catch(() => {});

    flight.style.transition = 'none';
    const travel = flight.animate(
      [
        { transform: centeredTransform },
        { transform: 'translate3d(0, 0, 0) scale(1)' }
      ],
      {
        duration: travelDuration,
        easing: travelEasing,
        fill: 'forwards'
      }
    );

    const imageAnims = [];
    if (introImg && headerImg) {
      const fadeOptions = {
        duration: travelDuration,
        easing: 'cubic-bezier(0.4, 0, 0.2, 1)',
        fill: 'forwards'
      };
      imageAnims.push(
        introImg.animate([{ opacity: 1 }, { opacity: 0 }], fadeOptions).finished,
        headerImg.animate([{ opacity: 0 }, { opacity: 1 }], fadeOptions).finished
      );
    }

    await Promise.all([travel.finished, ...imageAnims]);
    if (finished) return;

    const originX = target.left + target.width / 2;
    const originY = target.top + target.height / 2;
    overlay.style.setProperty('--intro-origin-x', `${originX}px`);
    overlay.style.setProperty('--intro-origin-y', `${originY}px`);
    overlay.style.setProperty('--intro-reveal-radius', '0px');
    overlay.classList.add('is-rippling');

    const maxRadius = Math.ceil(Math.hypot(
      Math.max(originX, window.innerWidth - originX),
      Math.max(originY, window.innerHeight - originY)
    ) + 24);

    const ripple = document.createElement('div');
    ripple.className = 'intro-ripple-ring';
    ripple.setAttribute('aria-hidden', 'true');
    ripple.style.left = `${originX}px`;
    ripple.style.top = `${originY}px`;
    ripple.style.borderColor = getComputedStyle(overlay).getPropertyValue('--intro-ripple-color').trim();
    document.body.appendChild(ripple);

    const supportsMask = !isMobile && window.CSS?.supports?.(
      'mask-image',
      'radial-gradient(circle at 50% 50%, transparent 0, #000 1px)'
    );

    if (isMobile) {
      const diameter = maxRadius * 2;
      ripple.style.width = `${diameter}px`;
      ripple.style.height = `${diameter}px`;
      ripple.style.transform = 'translate3d(-50%, -50%, 0) scale(0.001)';
      ripple.style.willChange = 'transform, opacity';
    }

    ripple.animate(
      isMobile
        ? [
            { transform: 'translate3d(-50%, -50%, 0) scale(0.001)', opacity: 0.85 },
            { transform: 'translate3d(-50%, -50%, 0) scale(1)', opacity: 0 }
          ]
        : [
            { width: '0px', height: '0px', opacity: 0.9 },
            { width: `${maxRadius * 2}px`, height: `${maxRadius * 2}px`, opacity: 0 }
          ],
      {
        duration: RIPPLE_REVEAL_MS,
        easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
        fill: 'forwards'
      }
    );

    const reveal = overlay.animate(
      supportsMask
        ? [
            { '--intro-reveal-radius': '0px' },
            { '--intro-reveal-radius': `${maxRadius}px` }
          ]
        : [{ opacity: 1 }, { opacity: 0 }],
      {
        duration: RIPPLE_REVEAL_MS,
        easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
        fill: 'forwards'
      }
    );

    await reveal.finished;
  } finally {
    finished = true;
    window.clearTimeout(failsafeId);
    cleanupIntroNodes(overlay);
  }
}
