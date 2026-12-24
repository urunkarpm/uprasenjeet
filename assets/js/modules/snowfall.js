/* Premium interactive winter layer.
 * Single canvas, no dependencies. Keeps the existing initSnowfall() integration.
 */
export function initSnowfall() {
  const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (motionQuery.matches) return;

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

  const toggle = document.createElement('button');
  toggle.type = 'button';
  toggle.textContent = 'Pause snow';
  toggle.setAttribute('aria-pressed', 'false');
  toggle.setAttribute('aria-label', 'Pause snowfall animation');
  Object.assign(toggle.style, {
    position: 'fixed', left: '20px', bottom: '20px', zIndex: '9002',
    padding: '10px 14px', minHeight: '44px',
    border: '1px solid var(--border-main, rgba(120,140,160,.4))',
    borderRadius: '999px', background: 'var(--bg-card, rgba(20,25,35,.92))',
    color: 'var(--text-primary, #fff)', boxShadow: '0 4px 18px rgba(0,0,0,.16)',
    fontFamily: 'inherit', fontSize: '13px', fontWeight: '600', lineHeight: '1.2',
    cursor: 'pointer', backdropFilter: 'blur(12px)', WebkitBackdropFilter: 'blur(12px)'
  });
  document.body.appendChild(toggle);

  const random = (min, max) => min + Math.random() * (max - min);
  const coarse = () => window.matchMedia('(pointer: coarse)').matches;
  let width = 0, height = 0, dpr = 1, raf = 0, lastTime = 0;
  let elapsed = 0, paused = false, flakes = [], particles = [];
  let ground = new Float32Array(1);
  let theme = document.documentElement.dataset.theme || 'light';
  let surfaces = [], surfacesDirty = true, surfaceScanAt = 0;
  let dragging = false, activePointerId = null, lastPoint = null;

  const groundBin = 10;
  const maxGround = () => height * 0.12;
  const flakeLimit = () => Math.min(coarse() ? 54 : 96, Math.max(28, Math.round(width / 15)));
  const capTargets = '.project-card, .tool-chip';

  function resize() {
    const previous = ground, previousWidth = width;
    width = window.innerWidth; height = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const bins = Math.ceil(width / groundBin) + 1;
    ground = new Float32Array(bins);
    if (previousWidth && previous.length > 1) {
      for (let i = 0; i < bins; i++) {
        const oldIndex = Math.round(i / Math.max(1, bins - 1) * (previous.length - 1));
        ground[i] = Math.min(maxGround(), previous[oldIndex] || 0);
      }
    }
    flakes = Array.from({ length: flakeLimit() }, () => ({
      x: random(0, width), y: random(-height, height), r: random(.7, 2.6),
      speed: random(20, 58), drift: random(5, 17), phase: random(0, Math.PI * 2),
      alpha: random(.3, .82), rotation: random(0, Math.PI * 2),
      spin: random(-.7, .7), shape: Math.random()
    }));
    surfacesDirty = true;
  }

  function refreshSurfaces(now, force = false) {
    if (!force && !surfacesDirty && now - surfaceScanAt < 650) return;
    surfaceScanAt = now;
    surfacesDirty = false;
    const found = Array.from(document.querySelectorAll(capTargets));
    const next = [];
    for (const el of found) {
      if (!el.isConnected) continue;
      const rect = el.getBoundingClientRect();
      if (rect.width < 34 || rect.height < 16 || rect.bottom < -30 || rect.top > height + 30) continue;
      let state = surfaces.find(item => item.el === el);
      const bins = Math.max(12, Math.min(100, Math.ceil(rect.width / 5)));
      if (!state) {
        state = { el, profile: new Float32Array(bins), width: rect.width, height: rect.height, rect };
      } else if (Math.abs(state.width - rect.width) > 8 || state.profile.length !== bins) {
        const old = state.profile;
        const resized = new Float32Array(bins);
        for (let i = 0; i < bins; i++) resized[i] = old[Math.min(old.length - 1, Math.round(i / Math.max(1, bins - 1) * (old.length - 1)))] || 0;
        state.profile = resized;
      }
      state.width = rect.width;
      state.height = rect.height;
      state.rect = rect;
      next.push(state);
    }
    surfaces = next;
  }

  function profileAt(state, x) {
    const i = Math.max(0, Math.min(state.profile.length - 1, x / state.width * (state.profile.length - 1)));
    const a = Math.floor(i), b = Math.min(state.profile.length - 1, a + 1);
    return state.profile[a] * (1 - (i - a)) + state.profile[b] * (i - a);
  }

  function addSurfaceSnow(state, x, amount) {
    if (x < 0 || x > state.width) return;
    const index = x / state.width * (state.profile.length - 1);
    const center = Math.round(index);
    for (let i = Math.max(0, center - 3); i <= Math.min(state.profile.length - 1, center + 3); i++) {
      const distance = Math.abs(i - index);
      const falloff = Math.max(0, 1 - distance / 4);
      state.profile[i] = Math.min(11, state.profile[i] + amount * falloff);
    }
  }

  function addParticles(x, y, amount = 7, strength = 1) {
    for (let i = 0; i < amount; i++) {
      particles.push({
        x, y, vx: random(-62, 62) * strength, vy: random(-95, -18) * strength,
        r: random(.8, 2.4), life: random(.22, .55), maxLife: .55
      });
    }
    if (particles.length > 160) particles.splice(0, particles.length - 160);
  }

  function groundDepth(x) {
    const i = Math.max(0, Math.min(ground.length - 1, x / groundBin));
    const a = Math.floor(i), b = Math.min(ground.length - 1, a + 1);
    return ground[a] * (1 - (i - a)) + ground[b] * (i - a);
  }

  function groundSurface(x) {
    return height - groundDepth(x) - Math.sin(x * .009) * 1.5 - Math.sin(x * .022 + 1.2);
  }

  function drawGround() {
    const dark = theme === 'dark';
    ctx.beginPath(); ctx.moveTo(0, height); ctx.lineTo(0, groundSurface(0));
    for (let x = 0; x <= width; x += 7) ctx.lineTo(x, groundSurface(x));
    ctx.lineTo(width, height); ctx.closePath();
    const gradient = ctx.createLinearGradient(0, height - maxGround(), 0, height);
    gradient.addColorStop(0, dark ? 'rgba(248,252,255,.96)' : 'rgba(239,246,252,.98)');
    gradient.addColorStop(.42, dark ? '#DCEBFA' : '#D7E5F1');
    gradient.addColorStop(1, dark ? '#AFC6DE' : '#C4D5E4');
    ctx.fillStyle = gradient; ctx.shadowColor = 'rgba(180,210,245,.22)'; ctx.shadowBlur = 17;
    ctx.fill(); ctx.shadowBlur = 0;
    ctx.beginPath(); ctx.moveTo(0, groundSurface(0));
    for (let x = 0; x <= width; x += 7) ctx.lineTo(x, groundSurface(x));
    ctx.strokeStyle = dark ? 'rgba(255,255,255,.9)' : 'rgba(139,164,188,.5)';
    ctx.lineWidth = 1.3; ctx.stroke();
  }

  function drawSurfaceSnow(state) {
    const { rect, profile } = state;
    const dark = theme === 'dark';
    const radius = Math.min(12, rect.width * .04);
    const left = rect.left, right = rect.right, top = rect.top;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(left + radius, top - 1);
    ctx.lineTo(right - radius, top - 1);
    ctx.quadraticCurveTo(right, top - 1, right, top + 2);
    ctx.lineTo(right, top + 2);
    ctx.lineTo(left, top + 2);
    ctx.quadraticCurveTo(left, top - 1, left + radius, top - 1);
    ctx.closePath();
    ctx.clip();

    ctx.beginPath();
    for (let i = 0; i < profile.length; i++) {
      const x = left + i / (profile.length - 1) * rect.width;
      const y = top - profile[i];
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    for (let i = profile.length - 1; i >= 0; i--) {
      const x = left + i / (profile.length - 1) * rect.width;
      ctx.lineTo(x, top + 2);
    }
    ctx.closePath();
    const g = ctx.createLinearGradient(0, top - 12, 0, top + 3);
    g.addColorStop(0, dark ? 'rgba(255,255,255,.98)' : 'rgba(250,253,255,.99)');
    g.addColorStop(.72, dark ? 'rgba(220,236,250,.96)' : 'rgba(224,237,248,.98)');
    g.addColorStop(1, 'rgba(178,203,225,.8)');
    ctx.fillStyle = g; ctx.shadowColor = 'rgba(175,205,235,.55)'; ctx.shadowBlur = 7;
    ctx.fill(); ctx.shadowBlur = 0;
    ctx.beginPath();
    for (let i = 0; i < profile.length; i++) {
      const x = left + i / (profile.length - 1) * rect.width;
      const y = top - profile[i];
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = dark ? 'rgba(255,255,255,.95)' : 'rgba(255,255,255,.98)';
    ctx.lineWidth = 1.25; ctx.stroke();
    ctx.restore();

    // Tiny settled crystals catch light along the lip without obscuring the card.
    if (profile.some(v => v > 3)) {
      ctx.fillStyle = dark ? 'rgba(255,255,255,.72)' : 'rgba(255,255,255,.9)';
      for (let i = 2; i < profile.length - 2; i += 7) {
        if (profile[i] > 3.5 && Math.random() > .42) {
          ctx.beginPath();
          ctx.arc(left + i / (profile.length - 1) * rect.width, top - profile[i] + 1, .65, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  }

  function clearSurfaceAt(state, x, y, radius) {
    const localX = x - state.rect.left;
    if (localX < -radius || localX > state.rect.width + radius) return false;
    const depth = profileAt(state, localX);
    const snowBottom = state.rect.top + 2;
    // Only brush the visible snow lip, not the card body or nearby empty space.
    if (depth < .5 || y < state.rect.top - depth - radius * .35 || y > snowBottom + radius * .25) return false;
    const center = localX / state.width * (state.profile.length - 1);
    const binRadius = Math.max(1, radius / state.width * state.profile.length);
    let removed = 0;
    for (let i = 0; i < state.profile.length; i++) {
      const distance = Math.abs(i - center);
      if (distance > binRadius) continue;
      const falloff = Math.pow(1 - distance / binRadius, 1.7);
      const before = state.profile[i];
      // A single pass removes only a shallow amount; repeated passes follow the real gesture.
      state.profile[i] = Math.max(0, before - (1.25 + falloff * 1.9));
      removed += before - state.profile[i];
    }
    if (removed > .5) addParticles(x, state.rect.top - depth * .55, 2, .45);
    return removed > .5;
  }

  function clearAlongPath(from, to, radius) {
    const distance = Math.hypot(to.x - from.x, to.y - from.y);
    const steps = Math.max(1, Math.ceil(distance / Math.max(4, radius * .28)));
    for (let step = 0; step <= steps; step++) {
      const t = step / steps;
      const x = from.x + (to.x - from.x) * t;
      const y = from.y + (to.y - from.y) * t;
      for (const state of surfaces) clearSurfaceAt(state, x, y, radius);
      const groundY = groundSurface(x);
      if (y >= groundY - radius * .25 && y <= height + 2) {
        const first = Math.max(0, Math.floor((x - radius) / groundBin));
        const last = Math.min(ground.length - 1, Math.ceil((x + radius) / groundBin));
        for (let i = first; i <= last; i++) {
          const d = Math.abs(i * groundBin - x);
          if (d <= radius) ground[i] = Math.max(0, ground[i] - (1.2 + (1 - d / radius) * 1.8));
        }
      }
    }
  }

  function drawFlake(f) {
    ctx.save(); ctx.translate(f.x, f.y); ctx.rotate(f.rotation);
    ctx.globalAlpha = f.alpha;
    ctx.fillStyle = '#FFFFFF'; ctx.shadowColor = 'rgba(220,239,255,.85)'; ctx.shadowBlur = f.r * 2.6;
    if (f.shape < .72) {
      ctx.beginPath(); ctx.arc(0, 0, f.r, 0, Math.PI * 2); ctx.fill();
    } else {
      ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = Math.max(.7, f.r * .55);
      ctx.lineCap = 'round'; ctx.beginPath();
      ctx.moveTo(-f.r * 1.4, 0); ctx.lineTo(f.r * 1.4, 0);
      ctx.moveTo(0, -f.r * 1.4); ctx.lineTo(0, f.r * 1.4); ctx.stroke();
    }
    ctx.restore();
  }

  function draw(now) {
    if (paused || document.hidden) { raf = 0; return; }
    const dt = Math.min((now - (lastTime || now)) / 1000, .04);
    lastTime = now; elapsed += dt;
    ctx.clearRect(0, 0, width, height);
    refreshSurfaces(now);

    const groundTarget = Math.min(maxGround(), height * .00022 * elapsed);
    for (let i = 0; i < ground.length; i++) {
      const uneven = Math.sin(i * .17) * 1.8 + Math.sin(i * .043) * 2.8;
      const target = Math.max(0, Math.min(maxGround(), groundTarget + uneven));
      if (ground[i] < target) ground[i] = Math.min(target, ground[i] + .25 * dt);
    }

    for (const state of surfaces) {
      // A light dusting slowly forms on exposed horizontal top edges.
      const visible = state.rect.top > -14 && state.rect.top < height + 8;
      if (visible) {
        const rate = state.el.classList.contains('project-card') ? .16 : .1;
        for (let i = 0; i < state.profile.length; i++) {
          state.profile[i] = Math.min(8.5, state.profile[i] + rate * dt);
        }
      }
    }

    for (const f of flakes) {
      f.phase += dt * .75; f.rotation += f.spin * dt;
      f.x += (Math.sin(f.phase) * f.drift + Math.cos(f.phase * .47) * 2.2) * dt;
      f.y += f.speed * dt;
      let landed = false;
      for (const state of surfaces) {
        const r = state.rect;
        if (f.x >= r.left && f.x <= r.right && f.y >= r.top - 2 && f.y <= r.top + 3) {
          addSurfaceSnow(state, f.x - r.left, random(.35, .8));
          landed = true; break;
        }
      }
      if (!landed && f.y >= groundSurface(f.x) && f.y < height + 3) {
        const index = Math.max(0, Math.min(ground.length - 1, Math.floor(f.x / groundBin)));
        ground[index] = Math.min(maxGround(), ground[index] + .045);
        landed = true;
      }
      if (landed || f.y > height + 8) { f.y = random(-45, -8); f.x = random(0, width); }
      if (f.x < -8) f.x = width + 4;
      if (f.x > width + 8) f.x = -4;
      if (!landed) drawFlake(f);
    }

    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i]; p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 175 * dt;
      if (p.life <= 0) { particles.splice(i, 1); continue; }
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
    drawGround();
    for (const state of surfaces) drawSurfaceSnow(state);
    raf = requestAnimationFrame(draw);
  }

  function hasSnowAt(x, y) {
    for (const state of surfaces) {
      const localX = x - state.rect.left;
      if (localX < 0 || localX > state.rect.width) continue;
      const depth = profileAt(state, localX);
      if (depth > .8 && y >= state.rect.top - depth - 2 && y <= state.rect.top + 3) return true;
    }
    return y >= groundSurface(x) - 2 && y <= height;
  }

  function onPointerDown(event) {
    if (paused || event.target === toggle) return;
    const point = { x: event.clientX, y: event.clientY };
    if (!hasSnowAt(point.x, point.y)) return;
    dragging = true; activePointerId = event.pointerId; lastPoint = point;
    clearAlongPath(point, point, event.pointerType === 'touch' ? 20 : 15);
  }
  function onPointerMove(event) {
    if (!dragging || event.pointerId !== activePointerId) return;
    const point = { x: event.clientX, y: event.clientY };
    clearAlongPath(lastPoint || point, point, event.pointerType === 'touch' ? 20 : 15);
    lastPoint = point;
  }
  function stopDragging(event) {
    if (event && activePointerId !== null && event.pointerId !== activePointerId) return;
    dragging = false; activePointerId = null; lastPoint = null;
  }
  function setPaused(value) {
    paused = value; toggle.textContent = paused ? 'Resume snow' : 'Pause snow';
    toggle.setAttribute('aria-pressed', String(paused));
    toggle.setAttribute('aria-label', paused ? 'Resume snowfall animation' : 'Pause snowfall animation');
    if (paused) { if (raf) cancelAnimationFrame(raf); raf = 0; lastTime = 0; stopDragging(); }
    else if (!document.hidden && !raf) { lastTime = 0; raf = requestAnimationFrame(draw); }
  }
  function onVisibilityChange() {
    if (document.hidden) { if (raf) cancelAnimationFrame(raf); raf = 0; lastTime = 0; }
    else if (!paused && !raf) { surfacesDirty = true; raf = requestAnimationFrame(draw); }
  }
  function onMotionChange(event) { if (event.matches) cleanup(); }
  function onThemeChange() { theme = document.documentElement.dataset.theme || 'light'; }
  function onScroll() { surfacesDirty = true; }

  const themeObserver = new MutationObserver(onThemeChange);
  themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  function cleanup() {
    if (raf) cancelAnimationFrame(raf);
    window.removeEventListener('resize', resize);
    window.removeEventListener('scroll', onScroll, true);
    window.removeEventListener('pointerdown', onPointerDown);
    window.removeEventListener('pointermove', onPointerMove);
    window.removeEventListener('pointerup', stopDragging);
    window.removeEventListener('pointercancel', stopDragging);
    document.removeEventListener('visibilitychange', onVisibilityChange);
    motionQuery.removeEventListener?.('change', onMotionChange);
    themeObserver.disconnect(); toggle.remove(); canvas.remove();
  }

  toggle.addEventListener('click', () => setPaused(!paused));
  window.addEventListener('resize', resize, { passive: true });
  window.addEventListener('scroll', onScroll, { passive: true, capture: true });
  window.addEventListener('pointerdown', onPointerDown, { passive: true });
  window.addEventListener('pointermove', onPointerMove, { passive: true });
  window.addEventListener('pointerup', stopDragging, { passive: true });
  window.addEventListener('pointercancel', stopDragging, { passive: true });
  document.addEventListener('visibilitychange', onVisibilityChange);
  motionQuery.addEventListener?.('change', onMotionChange);
  resize(); raf = requestAnimationFrame(draw);
}
