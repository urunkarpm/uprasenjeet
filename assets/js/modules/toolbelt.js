/* ==========================================================================
   BLUEPRINT STUDIO — INTERACTIVE TOOLBELT MODULE (GPU CSS MARQUEE ENGINE)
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

  const finishDrag = (event) => {
    if (activePointerId === null || (event && event.pointerId !== activePointerId)) return;
    if (banner.hasPointerCapture?.(activePointerId)) {
      banner.releasePointerCapture(activePointerId);
    }
    activePointerId = null;
    banner.classList.remove('active', 'is-paused');
  };

  banner.addEventListener('pointerdown', (event) => {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    activePointerId = event.pointerId;
    startX = event.clientX;
    lastX = startX;
    hasDragged = false;
    banner.classList.add('active', 'is-paused');
    banner.setPointerCapture?.(event.pointerId);
  });

  banner.addEventListener('pointermove', (event) => {
    if (activePointerId !== event.pointerId) return;
    const delta = event.clientX - lastX;
    if (Math.abs(event.clientX - startX) > 4) hasDragged = true;
    if (hasDragged) {
      dragOffset += delta;
      track.style.translate = `${dragOffset}px 0`;
    }
    lastX = event.clientX;
  });

  banner.addEventListener('pointerup', finishDrag);
  banner.addEventListener('pointercancel', finishDrag);
  banner.addEventListener('lostpointercapture', finishDrag);

  // Suppress the click generated at the end of a drag, but preserve normal taps.
  banner.addEventListener('click', (event) => {
    if (!hasDragged) return;
    event.preventDefault();
    event.stopPropagation();
    hasDragged = false;
  }, true);
}
