/* ==========================================================================
   BLUEPRINT STUDIO — PINGPIN IN-HOUSE TECH SPOTLIGHT POPUP
   ========================================================================== */

/**
 * Initializes the hover spotlight effect and in-house tech pop-up for the PingPin card.
 * - On desktop: Hovering over anywhere on the PingPin tile (or Holiday2API tile) brings both into spotlight focus.
 * - On mobile: Auto-triggers when PingPin's top reaches top of display, and auto-closes once scrolling
 *   crosses the end of the Holiday2API tile.
 */
export function initPingpinPopup() {
  const pingpinCard = document.getElementById('project-card-pingpin');
  const holidayApiCard = document.getElementById('project-card-holiday-api');
  const pingpinVisual = document.getElementById('pingpin-visual-trigger') || (pingpinCard && pingpinCard.querySelector('.visual-pingpin'));
  const popup = document.getElementById('pingpin-tech-popup');

  if (!pingpinCard || !popup) return;

  let hideTimeout = null;

  const getHeaderHeight = () => {
    const header = document.querySelector('.site-header');
    return header ? header.offsetHeight : 72;
  };

  const updatePopupPosition = () => {
    const targetElement = pingpinVisual || pingpinCard;
    const rect = targetElement.getBoundingClientRect();
    const isMobile = window.innerWidth <= 768;
    const minTop = getHeaderHeight() + 8;

    if (isMobile) {
      // Keep the popup anchored below the header. Never chase the scrolling card:
      // updating a fixed popup from the card's rect on every scroll makes it feel
      // like the page itself is being pulled along.
      popup.style.top = `${minTop + 8}px`;
      popup.style.left = '16px';
      popup.style.right = '16px';
      popup.style.width = 'calc(100vw - 32px)';
      popup.style.maxWidth = '460px';
    } else {
      const topPos = Math.max(minTop, rect.top + 10);
      popup.style.top = `${topPos}px`;
      popup.style.left = `${rect.left + 12}px`;
      popup.style.width = `${rect.width - 24}px`;
      popup.style.maxWidth = '440px';
    }
  };

  const showSpotlight = () => {
    const headerHeight = getHeaderHeight();
    const targetElement = pingpinVisual || pingpinCard;
    const rect = targetElement.getBoundingClientRect();

    if (rect.bottom <= headerHeight) {
      return;
    }

    clearTimeout(hideTimeout);

    updatePopupPosition();
    document.body.classList.add('spotlight-active');
    pingpinCard.classList.add('spotlight-focused');
    if (holidayApiCard) holidayApiCard.classList.add('spotlight-partner');
    popup.setAttribute('aria-hidden', 'false');
    popup.classList.add('visible');
  };

  const hideSpotlight = () => {
    clearTimeout(hideTimeout);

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
    clearTimeout(hideTimeout);
    hideTimeout = window.setTimeout(() => {
      const active = document.activeElement;
      const keyboardFocusInside = pingpinCard.contains(active) || !!holidayApiCard?.contains(active) || popup.contains(active);
      if (keyboardFocusInside) return;
      hideSpotlight();
    }, 140);
  };

  const checkPointerBounds = (e) => {
    if (!document.body.classList.contains('spotlight-active')) return;
    const isMobile = window.innerWidth <= 768 || window.matchMedia('(pointer: coarse)').matches;
    if (isMobile) return;

    const x = e.clientX;
    const y = e.clientY;

    const isOverPingpin = isPointerInside(pingpinCard, x, y);
    const isOverHoliday = holidayApiCard ? isPointerInside(holidayApiCard, x, y) : false;
    const isOverPopup = popup.classList.contains('visible') ? isPointerInside(popup, x, y) : false;

    if (!isOverPingpin && !isOverHoliday && !isOverPopup) {
      scheduleHide();
    } else {
      clearTimeout(hideTimeout);
    }
  };

  // Desktop Hover triggers across whole PingPin tile, Holiday2API tile, and popup
  const setupDesktopHover = () => {
    const isTouchOrMobile = window.innerWidth <= 768 || window.matchMedia('(pointer: coarse)').matches;
    if (isTouchOrMobile) return;

    pingpinCard.addEventListener('mouseenter', showSpotlight);
    pingpinCard.addEventListener('mouseleave', scheduleHide);

    if (holidayApiCard) {
      holidayApiCard.addEventListener('mouseenter', showSpotlight);
      holidayApiCard.addEventListener('mouseleave', scheduleHide);
    }

    popup.addEventListener('mouseenter', showSpotlight);
    popup.addEventListener('mouseleave', scheduleHide);

    document.addEventListener('mousemove', checkPointerBounds, { passive: true });
  };

  setupDesktopHover();

  // Keyboard accessibility
  pingpinCard.addEventListener('focusin', showSpotlight);
  pingpinCard.addEventListener('focusout', (e) => {
    if (!pingpinCard.contains(e.relatedTarget) && (!holidayApiCard || !holidayApiCard.contains(e.relatedTarget)) && !popup.contains(e.relatedTarget)) {
      scheduleHide();
    }
  });

  // Mobile scroll tracking: Auto-trigger at PingPin top and auto-end at Holiday2API bottom
  const handleScroll = () => {
    const isMobile = window.innerWidth <= 768 || window.matchMedia('(pointer: coarse)').matches;

    if (isMobile && pingpinCard && holidayApiCard) {
      const pingpinRect = pingpinCard.getBoundingClientRect();
      const holidayRect = holidayApiCard.getBoundingClientRect();

      // Active zone: from when PingPin reaches top of display (<= 120px)
      // until the end of Holiday2API crosses past the top (>= 60px)
      const isInSpotlightZone = pingpinRect.top <= 120 && holidayRect.bottom >= 60;

      if (isInSpotlightZone) {
        if (!document.body.classList.contains('spotlight-active')) {
          showSpotlight();
        }
        // On mobile the popup stays fixed beneath the header while the user
        // scrolls through the PingPin + Holiday2API tile range.
      } else {
        if (document.body.classList.contains('spotlight-active')) {
          hideSpotlight();
        }
      }
    } else {
      if (popup.classList.contains('visible')) {
        updatePopupPosition();
      }
    }
  };

  let popupScrollTicking = false;
  const onPopupScroll = () => {
    if (!popupScrollTicking) {
      window.requestAnimationFrame(() => {
        handleScroll();
        popupScrollTicking = false;
      });
      popupScrollTicking = true;
    }
  };

  window.addEventListener('scroll', onPopupScroll, { passive: true });
  window.addEventListener('resize', () => {
    handleScroll();
    if (popup.classList.contains('visible')) {
      updatePopupPosition();
    }
  }, { passive: true });

  // Escape key to dismiss
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && popup.classList.contains('visible')) {
      clearTimeout(hideTimeout);
      hideSpotlight();
    }
  });
}
