/* Interactive winter layer — single canvas, no dependencies.
 * Kept behind initSnowfall() so the existing main.js integration remains intact.
 */
export function initSnowfall() {
  const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (motionQuery.matches) return;

  const canvas = document.createElement('canvas');
  canvas.id = 'seasonal-snow';
  canvas.setAttribute('aria-hidden', 'true');
  Object.assign(canvas.style, {
    position: 'fixed',
    inset: '0',
    width: '100%',
    height: '100%',
    pointerEvents: 'none',
    zIndex: '9001'
  });
  document.body.appendChild(canvas);

  const ctx = canvas.getContext('2d', { alpha: true });
  if (!ctx) {
    canvas.remove();
    return;
  }

  const toggle = document.createElement('button');
  toggle.type = 'button';
  toggle.textContent = 'Pause snow';
  toggle.setAttribute('aria-pressed', 'false');
  toggle.setAttribute('aria-label', 'Pause snowfall animation');
  Object.assign(toggle.style, {
    position: 'fixed',
    left: '20px',
    bottom: '20px',
    zIndex: '9002',
    padding: '10px 14px',
    minHeight: '44px',
    border: '1px solid var(--border-main, rgba(120,140,160,.4))',
    borderRadius: '999px',
    background: 'var(--bg-card, rgba(20,25,35,.92))',
    color: 'var(--text-primary, #fff)',
    boxShadow: '0 4px 18px rgba(0,0,0,.16)',
    fontFamily: 'inherit',
    fontSize: '13px',
    fontWeight: '600',
    lineHeight: '1.2',
    cursor: 'pointer',
    backdropFilter: 'blur(12px)',
    WebkitBackdropFilter: 'blur(12px)'
  });
  document.body.appendChild(toggle);

  let width = 0;
  let height = 0;
  let dpr = 1;
  let raf = 0;
  let lastTime = 0;
  let elapsed = 0;
  let paused = false;
  let flakes = [];
  let particles = [];
  let snowDepth = new Float32Array(1);
  let theme = document.documentElement.dataset.theme || 'light';
  let dragging = false;
  let activePointerId = null;
  let brushX = -1000;
  let brushY = -1000;
  let brushRadius = 42;

  const random = (min, max) => min + Math.random() * (max - min);
  const maxSnow = () => height * 0.15;
  const binWidth = 12;
  const maxFlakes = () => Math.min(
    window.matchMedia('(pointer: coarse)').matches ? 58 : 105,
    Math.max(30, Math.round(width / 13))
  );

  function resize() {
    const oldDepth = snowDepth;
    const oldWidth = width;
    width = window.innerWidth;
    height = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 1.5);

    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const bins = Math.ceil(width / binWidth) + 1;
    snowDepth = new Float32Array(bins);
    if (oldWidth > 0 && oldDepth.length > 1) {
      for (let i = 0; i < bins; i++) {
        const oldIndex = Math.min(oldDepth.length - 1,
          Math.round((i / Math.max(1, bins - 1)) * (oldDepth.length - 1)));
        snowDepth[i] = Math.min(maxSnow(), oldDepth[oldIndex]);
      }
    }

    const count = maxFlakes();
    flakes = Array.from({ length: count }, () => ({
      x: random(0, width),
      y: random(-height, height),
      radius: random(0.8, 3),
      speed: random(18, 52),
      drift: random(5, 15),
      phase: random(0, Math.PI * 2),
      alpha: random(0.32, 0.82)
    }));
  }

  function depthAt(x) {
    const index = Math.max(0, Math.min(snowDepth.length - 1, x / binWidth));
    const left = Math.floor(index);
    const right = Math.min(snowDepth.length - 1, left + 1);
    const blend = index - left;
    return snowDepth[left] * (1 - blend) + snowDepth[right] * blend;
  }

  function surfaceAt(x) {
    const depth = depthAt(x);
    const naturalContour =
      Math.sin(x * 0.009) * 1.8 +
      Math.sin(x * 0.021 + 1.4) * 1.1;
    return height - depth - naturalContour;
  }

  function addParticles(x, y, amount = 10) {
    for (let i = 0; i < amount; i++) {
      particles.push({
        x,
        y,
        vx: random(-75, 75),
        vy: random(-100, -20),
        radius: random(1, 3.2),
        life: random(0.28, 0.7),
        maxLife: 0.7
      });
    }
    if (particles.length > 180) particles.splice(0, particles.length - 180);
  }

  function removeSnow(x, y) {
    const surface = surfaceAt(x);
    // Never activate removal above or beside the actual snowbank.
    if (y < surface - 2 || x < 0 || x > width) return;

    const first = Math.max(0, Math.floor((x - brushRadius) / binWidth));
    const last = Math.min(snowDepth.length - 1, Math.ceil((x + brushRadius) / binWidth));
    let removed = false;

    for (let i = first; i <= last; i++) {
      const binX = i * binWidth;
      const distance = Math.abs(binX - x);
      if (distance > brushRadius) continue;
      const falloff = 1 - distance / brushRadius;
      const cut = Math.min(snowDepth[i], falloff * 2.8 + 0.35);
      if (cut > 0.01) {
        snowDepth[i] -= cut;
        removed = true;
      }
    }

    if (removed) addParticles(x, Math.max(surface, y), 3);
  }

  function drawSnowbank() {
    const dark = theme === 'dark';
    const top = dark ? '#F7FBFF' : '#E7F0F8';
    const middle = dark ? '#DDEBFA' : '#D4E2EF';
    const edge = dark ? 'rgba(255,255,255,.82)' : 'rgba(130,157,184,.48)';

    ctx.beginPath();
    ctx.moveTo(0, height);
    ctx.lineTo(0, surfaceAt(0));
    for (let x = 0; x <= width; x += 8) {
      ctx.lineTo(x, surfaceAt(x));
    }
    ctx.lineTo(width, height);
    ctx.closePath();

    const gradient = ctx.createLinearGradient(0, height - maxSnow(), 0, height);
    gradient.addColorStop(0, top);
    gradient.addColorStop(0.42, middle);
    gradient.addColorStop(1, dark ? '#AFC6DE' : '#C2D3E2');
    ctx.fillStyle = gradient;
    ctx.shadowColor = dark ? 'rgba(180,210,245,.18)' : 'rgba(70,100,130,.12)';
    ctx.shadowBlur = 16;
    ctx.fill();
    ctx.shadowBlur = 0;

    ctx.beginPath();
    ctx.moveTo(0, surfaceAt(0));
    for (let x = 0; x <= width; x += 8) {
      ctx.lineTo(x, surfaceAt(x));
    }
    ctx.strokeStyle = edge;
    ctx.lineWidth = 1.25;
    ctx.stroke();

    // A faint highlight gives the uneven surface a soft, powdery finish.
    ctx.beginPath();
    for (let x = 0; x <= width; x += 10) {
      const y = surfaceAt(x) + 5;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = dark ? 'rgba(255,255,255,.18)' : 'rgba(255,255,255,.72)';
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  function draw(now) {
    if (paused || document.hidden) {
      raf = 0;
      return;
    }

    const dt = Math.min((now - (lastTime || now)) / 1000, 0.04);
    lastTime = now;
    ctx.clearRect(0, 0, width, height);

    // Slow, steady accumulation; each part of the bank stays below 15% viewport height.
    elapsed += dt;
    const accumulation = Math.min(maxSnow(), height * 0.00034 * elapsed);
    for (let i = 0; i < snowDepth.length; i++) {
      const localTarget = Math.min(maxSnow(),
        accumulation + Math.sin(i * 0.19) * 2.2 + Math.sin(i * 0.047) * 3.2);
      if (snowDepth[i] < localTarget) {
        snowDepth[i] = Math.min(localTarget, snowDepth[i] + 0.34 * dt);
      }
    }

    for (const flake of flakes) {
      flake.phase += dt * 0.8;
      flake.x += (Math.sin(flake.phase) * flake.drift + Math.cos(flake.phase * 0.43) * 2) * dt;
      flake.y += flake.speed * dt;

      if (flake.y >= surfaceAt(flake.x) && flake.y < height + 4) {
        const index = Math.max(0, Math.min(snowDepth.length - 1, Math.floor(flake.x / binWidth)));
        snowDepth[index] = Math.min(maxSnow(), snowDepth[index] + 0.025);
        flake.y = random(-36, -8);
        flake.x = random(0, width);
      }
      if (flake.y > height + 8) {
        flake.y = random(-40, -8);
        flake.x = random(0, width);
      }
      if (flake.x < -8) flake.x = width + 4;
      if (flake.x > width + 8) flake.x = -4;

      ctx.beginPath();
      ctx.arc(flake.x, flake.y, flake.radius, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255,255,255,${flake.alpha})`;
      ctx.shadowColor = 'rgba(220,238,255,.65)';
      ctx.shadowBlur = flake.radius * 2;
      ctx.fill();
      ctx.shadowBlur = 0;
    }

    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 190 * dt;
      if (p.life <= 0) {
        particles.splice(i, 1);
        continue;
      }
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    drawSnowbank();

    if (dragging) removeSnow(brushX, brushY);
    raf = requestAnimationFrame(draw);
  }

  function onPointerDown(event) {
    if (paused || event.target === toggle) return;
    const x = event.clientX;
    const y = event.clientY;
    if (x < 0 || x > width || y < surfaceAt(x)) return;

    dragging = true;
    activePointerId = event.pointerId;
    brushX = x;
    brushY = y;
    brushRadius = event.pointerType === 'touch' ? 54 : 42;
    removeSnow(x, y);
  }

  function onPointerMove(event) {
    if (!dragging || event.pointerId !== activePointerId) return;
    brushX = event.clientX;
    brushY = event.clientY;
    removeSnow(brushX, brushY);
  }

  function stopDragging(event) {
    if (event && activePointerId !== null && event.pointerId !== activePointerId) return;
    dragging = false;
    activePointerId = null;
  }

  function setPaused(value) {
    paused = value;
    toggle.textContent = paused ? 'Resume snow' : 'Pause snow';
    toggle.setAttribute('aria-pressed', String(paused));
    toggle.setAttribute('aria-label', paused ? 'Resume snowfall animation' : 'Pause snowfall animation');
    if (paused) {
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      lastTime = 0;
      stopDragging();
    } else if (!document.hidden && !raf) {
      lastTime = 0;
      raf = requestAnimationFrame(draw);
    }
  }

  function onVisibilityChange() {
    if (document.hidden) {
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      lastTime = 0;
    } else if (!paused && !raf) {
      raf = requestAnimationFrame(draw);
    }
  }

  function onMotionChange(event) {
    if (event.matches) cleanup();
  }

  function onThemeChange() {
    theme = document.documentElement.dataset.theme || 'light';
  }

  const themeObserver = new MutationObserver(onThemeChange);
  themeObserver.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['data-theme']
  });

  function cleanup() {
    if (raf) cancelAnimationFrame(raf);
    window.removeEventListener('resize', resize);
    window.removeEventListener('pointerdown', onPointerDown);
    window.removeEventListener('pointermove', onPointerMove);
    window.removeEventListener('pointerup', stopDragging);
    window.removeEventListener('pointercancel', stopDragging);
    document.removeEventListener('visibilitychange', onVisibilityChange);
    motionQuery.removeEventListener?.('change', onMotionChange);
    themeObserver.disconnect();
    toggle.remove();
    canvas.remove();
  }

  toggle.addEventListener('click', () => setPaused(!paused));
  window.addEventListener('resize', resize, { passive: true });
  window.addEventListener('pointerdown', onPointerDown, { passive: true });
  window.addEventListener('pointermove', onPointerMove, { passive: true });
  window.addEventListener('pointerup', stopDragging, { passive: true });
  window.addEventListener('pointercancel', stopDragging, { passive: true });
  document.addEventListener('visibilitychange', onVisibilityChange);
  motionQuery.addEventListener?.('change', onMotionChange);

  resize();
  raf = requestAnimationFrame(draw);
}
