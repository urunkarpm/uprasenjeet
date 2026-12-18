/* ==========================================================================
   PINGPIN & HOLIDAY2API SPOTLIGHT POPUP
   ========================================================================== */

export function initPingpinPopup() {
  const pingpinCard = document.getElementById('project-card-pingpin');
  const holidayApiCard = document.getElementById('project-card-holiday-api');
  const pingpinVisual = document.getElementById('pingpin-visual-trigger') || (pingpinCard && pingpinCard.querySelector('.visual-pingpin'));
  const popup = document.getElementById('pingpin-tech-popup');

  if (!pingpinCard || !popup) return;

  let hideTimeout = null;
  let dismissedInZone = false;

  const isMobileViewport = () =>
    window.innerWidth <= 768 || window.matchMedia('(pointer: coarse)').matches;

  const getHeaderHeight = () => {
    const header = document.querySelector('.site-header');
    return header ? header.offsetHeight : 72;
  };

  const updatePopupPosition = () => {
    const targetElement = pingpinVisual || pingpinCard;
    const rect = targetElement.getBoundingClientRect();
    const minTop = getHeaderHeight() + 8;

    if (window.innerWidth <= 768) {
      popup.style.top = `${minTop + 8}px`;
      popup.style.left = '16px';
      popup.style.right = '16px';
      popup.style.width = 'calc(100vw - 32px)';
      popup.style.maxWidth = '460px';
    } else {
      const topPos = Math.max(minTop, rect.top + 10);
      popup.style.top = `${topPos}px`;
      popup.style.left = `${rect.left + 12}px`;
      popup.style.right = 'auto';
      popup.style.width = `${Math.max(240, rect.width - 24)}px`;
      popup.style.maxWidth = '440px';
    }
  };

  const showSpotlight = () => {
    const headerHeight = getHeaderHeight();
    const targetElement = pingpinVisual || pingpinCard;
    const rect = targetElement.getBoundingClientRect();

    if (rect.bottom <= headerHeight) return;

    window.clearTimeout(hideTimeout);

    updatePopupPosition();
    document.body.classList.add('spotlight-active');
    pingpinCard.classList.add('spotlight-focused');
    if (holidayApiCard) holidayApiCard.classList.add('spotlight-partner');
    popup.setAttribute('aria-hidden', 'false');
    popup.classList.add('visible');
  };

  const hideSpotlight = () => {
    window.clearTimeout(hideTimeout);

    document.body.classList.remove('spotlight-active');
    pingpinCard.classList.remove('spotlight-focused');
    if (holidayApiCard) holidayApiCard.classList.remove('spotlight-partner');
    popup.setAttribute('aria-hidden', 'true');
    popup.classList.remove('visible');
  };

  const isPointerInside = (element, x, y) => {
    if (!element) return false;
    const rect = element.getBoundingClientRect();
    return x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom;
  };

  const scheduleHide = () => {
    window.clearTimeout(hideTimeout);
    hideTimeout = window.setTimeout(() => {
      const active = document.activeElement;
      const keyboardFocusInside =
        pingpinCard.contains(active) ||
        Boolean(holidayApiCard?.contains(active)) ||
        popup.contains(active);
      if (keyboardFocusInside) return;
      hideSpotlight();
    }, 140);
  };

  const onDesktopEnter = () => {
    if (isMobileViewport()) return;
    showSpotlight();
  };

  const onDesktopLeave = () => {
    if (isMobileViewport()) return;
    scheduleHide();
  };

  pingpinCard.addEventListener('mouseenter', onDesktopEnter);
  pingpinCard.addEventListener('mouseleave', onDesktopLeave);

  if (holidayApiCard) {
    holidayApiCard.addEventListener('mouseenter', onDesktopEnter);
    holidayApiCard.addEventListener('mouseleave', onDesktopLeave);
  }

  popup.addEventListener('mouseenter', onDesktopEnter);
  popup.addEventListener('mouseleave', onDesktopLeave);

  document.addEventListener('mousemove', (e) => {
    if (!document.body.classList.contains('spotlight-active') || isMobileViewport()) return;

    const isOverPingpin = isPointerInside(pingpinCard, e.clientX, e.clientY);
    const isOverHoliday = holidayApiCard ? isPointerInside(holidayApiCard, e.clientX, e.clientY) : false;
    const isOverPopup = popup.classList.contains('visible') ? isPointerInside(popup, e.clientX, e.clientY) : false;

    if (!isOverPingpin && !isOverHoliday && !isOverPopup) {
      scheduleHide();
    } else {
      window.clearTimeout(hideTimeout);
    }
  }, { passive: true });

  pingpinCard.addEventListener('focusin', showSpotlight);
  pingpinCard.addEventListener('focusout', (e) => {
    if (!pingpinCard.contains(e.relatedTarget) &&
        (!holidayApiCard || !holidayApiCard.contains(e.relatedTarget)) &&
        !popup.contains(e.relatedTarget)) {
      scheduleHide();
    }
  });

  const handleScroll = () => {
    if (isMobileViewport() && holidayApiCard) {
      const pingpinRect = pingpinCard.getBoundingClientRect();
      const holidayRect = holidayApiCard.getBoundingClientRect();
      const isInSpotlightZone = pingpinRect.top <= 120 && holidayRect.bottom >= 60;

      if (!isInSpotlightZone) {
        dismissedInZone = false;
        if (document.body.classList.contains('spotlight-active')) {
          hideSpotlight();
        }
        return;
      }

      if (!dismissedInZone && !document.body.classList.contains('spotlight-active')) {
        showSpotlight();
      }
    } else if (popup.classList.contains('visible')) {
      updatePopupPosition();
    }
  };

  let popupScrollTicking = false;
  window.addEventListener('scroll', () => {
    if (!popupScrollTicking) {
      window.requestAnimationFrame(() => {
        handleScroll();
        popupScrollTicking = false;
      });
      popupScrollTicking = true;
    }
  }, { passive: true });

  window.addEventListener('resize', () => {
    handleScroll();
    if (popup.classList.contains('visible')) {
      updatePopupPosition();
    }
  }, { passive: true });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && popup.classList.contains('visible')) {
      dismissedInZone = true;
      hideSpotlight();
    }
  });
}
