/* ==========================================================================
   INTERACTIVE TOOLBELT MARQUEE
   ========================================================================== */

export function initToolbelt() {
  const banner = document.querySelector('.tool-belt-banner');
  if (!banner) return;

  const track = banner.querySelector('.tool-belt-track');
  if (!track || track.children.length === 0) return;

  // Duplicate the original items once for the seamless -50% marquee loop.
  if (!track.dataset.duplicated) {
    Array.from(track.children).forEach(chip => track.appendChild(chip.cloneNode(true)));
    track.dataset.duplicated = 'true';
  }

  let activePointerId = null;
  let startX = 0;
  let lastX = 0;
  let dragOffset = 0;
  let hasDragged = false;
  let suppressNextClick = false;

  const wrapOffset = (offset) => {
    const loopWidth = track.scrollWidth / 2;
    if (!loopWidth || !Number.isFinite(loopWidth)) return 0;
    const normalized = ((offset % loopWidth) + loopWidth) % loopWidth;
    return normalized === 0 ? 0 : normalized - loopWidth;
  };

  const finishDrag = (event) => {
    if (activePointerId === null || (event && event.pointerId !== activePointerId)) return;
    if (banner.hasPointerCapture?.(activePointerId)) {
      banner.releasePointerCapture(activePointerId);
    }
    if (hasDragged) {
      suppressNextClick = true;
      window.setTimeout(() => {
        suppressNextClick = false;
      }, 0);
    }
    activePointerId = null;
    hasDragged = false;
    banner.classList.remove('active', 'is-paused');
  };

  banner.addEventListener('pointerdown', (event) => {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    activePointerId = event.pointerId;
    startX = event.clientX;
    lastX = startX;
    hasDragged = false;
    suppressNextClick = false;
    banner.classList.add('is-paused');
  });

  banner.addEventListener('pointermove', (event) => {
    if (activePointerId !== event.pointerId) return;
    const delta = event.clientX - lastX;
    if (!hasDragged && Math.abs(event.clientX - startX) > 4) {
      hasDragged = true;
      banner.classList.add('active');
      banner.setPointerCapture?.(event.pointerId);
    }
    if (hasDragged) {
      dragOffset = wrapOffset(dragOffset + delta);
      track.style.translate = `${dragOffset}px 0`;
    }
    lastX = event.clientX;
  });

  banner.addEventListener('pointerup', finishDrag);
  banner.addEventListener('pointercancel', finishDrag);
  banner.addEventListener('lostpointercapture', finishDrag);

  // Suppress the click generated at the end of a drag, but preserve normal link clicks.
  banner.addEventListener('click', (event) => {
    if (!suppressNextClick) return;
    event.preventDefault();
    event.stopPropagation();
    suppressNextClick = false;
  }, true);
}
