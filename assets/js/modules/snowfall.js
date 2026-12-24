/* Lightweight, interactive seasonal snow layer. No dependencies. */
export function initSnowfall() {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reducedMotion) return;

  const canvas = document.createElement('canvas');
  canvas.id = 'seasonal-snow';
  canvas.setAttribute('aria-hidden', 'true');
  Object.assign(canvas.style, {
    position: 'fixed', inset: '0', width: '100%', height: '100%',
    pointerEvents: 'none', zIndex: '9001'
  });
  document.body.appendChild(canvas);

  const ctx = canvas.getContext('2d', { alpha: true });
  if (!ctx) { canvas.remove(); return; }

  let width = 0, height = 0, raf = 0, last = 0;
  let flakes = [];
  const pointer = { x: -1000, y: -1000, active: false, gust: 0 };
  const isCoarse = matchMedia('(pointer: coarse)').matches;
  const count = Math.min(isCoarse ? 48 : 90, Math.max(28, Math.round(innerWidth / 14)));
  const random = (min, max) => min + Math.random() * (max - min);

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    width = innerWidth; height = innerHeight;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    flakes = Array.from({ length: count }, () => ({
      x: random(0, width), y: random(-height, height), r: random(1, 3.1),
      vy: random(22, 66), vx: random(-9, 9), drift: random(0.5, 1.8),
      phase: random(0, Math.PI * 2), alpha: random(0.35, 0.85)
    }));
  }

  function onPointerMove(event) {
    pointer.x = event.clientX; pointer.y = event.clientY; pointer.active = true;
  }
  function onPointerLeave() { pointer.active = false; }
  function onPointerDown(event) {
    pointer.x = event.clientX; pointer.y = event.clientY; pointer.active = true;
    pointer.gust = 1;
  }

  function draw(now) {
    if (document.hidden) { raf = 0; return; }
    const dt = Math.min((now - (last || now)) / 1000, 0.032);
    last = now;
    ctx.clearRect(0, 0, width, height);
    pointer.gust = Math.max(0, pointer.gust - dt * 1.8);

    for (const f of flakes) {
      f.phase += dt * f.drift;
      f.x += (f.vx + Math.sin(f.phase) * 8) * dt;
      f.y += f.vy * dt;

      if (pointer.active) {
        const dx = f.x - pointer.x, dy = f.y - pointer.y;
        const distanceSq = dx * dx + dy * dy;
        const radius = pointer.gust > 0 ? 150 : 92;
        if (distanceSq < radius * radius && distanceSq > 1) {
          const distance = Math.sqrt(distanceSq);
          const force = (1 - distance / radius) * (pointer.gust > 0 ? 330 : 150);
          f.x += (dx / distance) * force * dt;
          f.y += (dy / distance) * force * dt;
        }
      }

      if (f.y > height + 8) { f.y = -8; f.x = random(0, width); }
      if (f.x < -12) f.x = width + 8;
      if (f.x > width + 12) f.x = -8;

      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(225, 239, 255, ${f.alpha})`;
      ctx.fill();
    }
    raf = requestAnimationFrame(draw);
  }

  function onVisibility() {
    if (document.hidden) {
      if (raf) cancelAnimationFrame(raf);
      raf = 0; last = 0;
    } else if (!raf) raf = requestAnimationFrame(draw);
  }

  resize();
  window.addEventListener('resize', resize, { passive: true });
  window.addEventListener('pointermove', onPointerMove, { passive: true });
  window.addEventListener('pointerleave', onPointerLeave, { passive: true });
  window.addEventListener('pointerdown', onPointerDown, { passive: true });
  document.addEventListener('visibilitychange', onVisibility);
  raf = requestAnimationFrame(draw);
}
