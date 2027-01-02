/**
 * Bulletproof main-thread Liquid Glass confetti engine.
 *
 * Replaces `canvas-confetti`'s default Web Worker / OffscreenCanvas path,
 * which stalls on Android WebView and leaves a frozen <canvas> glued on
 * document.body forever.
 *
 * Guarantees:
 * - Zero Web Worker & zero OffscreenCanvas (runs cleanly on main thread).
 * - Wall-clock time-based physics & alpha fade (not frame-count ticks).
 * - Hard setTimeout failsafe ALWAYS clears and removes the <canvas>.
 * - Automatic teardown on visibilitychange (hidden) and pagehide.
 * - Sits above translucent sheets/modals (z-index 100002) with pointer-events: none.
 * - Respects prefers-reduced-motion.
 */

const CANVAS_ATTR = 'data-altum-confetti';
const MAX_DPR = 2;
const HARD_CLEANUP_BUFFER_MS = 180;

const DEFAULT_COLORS = [
  '#38bdf8', // Glacial Cyan
  '#60a5fa', // Sapphire Blue
  '#818cf8', // Liquid Indigo
  '#a78bfa', // Soft Amethyst
  '#34d399', // Jade Emerald
  '#fb7185', // Rose Quartz
  '#fbbf24', // Champagne Gold
  '#ffffff'  // Specular Frost
];

const SHAPES = ['rect', 'ribbon', 'circle', 'diamond'];

let activeCanvas = null;
let activeCtx = null;
let activeParticles = [];
let rafId = null;
let hardTimerId = null;
let lastFrameTs = 0;
let maxEndTs = 0;
let viewportW = 0;
let viewportH = 0;
let resizeHandler = null;
let lifecycleCleanupBound = false;

const prefersReducedMotion = () => {
  try {
    return (
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    );
  } catch {
    return false;
  }
};

const removeStrayCanvases = () => {
  if (typeof document === 'undefined') return;
  try {
    const strays = document.querySelectorAll(`canvas[${CANVAS_ATTR}="true"]`);
    strays.forEach((node) => {
      if (node && node.parentNode) node.parentNode.removeChild(node);
    });
  } catch {
    // ignore DOM cleanup failures
  }
};

const syncCanvasSize = () => {
  if (!activeCanvas || typeof window === 'undefined') return;
  viewportW = Math.max(1, window.innerWidth || document.documentElement?.clientWidth || 360);
  viewportH = Math.max(1, window.innerHeight || document.documentElement?.clientHeight || 640);
  const dpr = Math.min(MAX_DPR, Math.max(1, window.devicePixelRatio || 1));

  activeCanvas.width = Math.round(viewportW * dpr);
  activeCanvas.height = Math.round(viewportH * dpr);

  if (activeCtx && typeof activeCtx.setTransform === 'function') {
    activeCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
};

export const resetConfetti = () => {
  if (rafId !== null && typeof cancelAnimationFrame === 'function') {
    cancelAnimationFrame(rafId);
  }
  rafId = null;

  if (hardTimerId !== null) {
    clearTimeout(hardTimerId);
    hardTimerId = null;
  }

  if (resizeHandler && typeof window !== 'undefined') {
    window.removeEventListener('resize', resizeHandler);
    resizeHandler = null;
  }

  if (activeCtx && activeCanvas) {
    try {
      activeCtx.clearRect(0, 0, viewportW || activeCanvas.width, viewportH || activeCanvas.height);
    } catch {
      // ignore clear errors
    }
  }

  if (activeCanvas && activeCanvas.parentNode) {
    try {
      activeCanvas.parentNode.removeChild(activeCanvas);
    } catch {
      // ignore removal errors
    }
  }

  activeCanvas = null;
  activeCtx = null;
  activeParticles = [];
  lastFrameTs = 0;
  maxEndTs = 0;
  removeStrayCanvases();
};

const bindLifecycleCleanup = () => {
  if (lifecycleCleanupBound || typeof window === 'undefined' || typeof document === 'undefined') {
    return;
  }
  lifecycleCleanupBound = true;

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) resetConfetti();
  });
  window.addEventListener('pagehide', resetConfetti);
};

const ensureCanvas = () => {
  if (activeCanvas && activeCtx && document.body.contains(activeCanvas)) {
    return true;
  }

  resetConfetti();
  if (typeof document === 'undefined' || !document.body) return false;

  const canvas = document.createElement('canvas');
  canvas.setAttribute(CANVAS_ATTR, 'true');
  canvas.setAttribute('aria-hidden', 'true');
  canvas.style.position = 'fixed';
  canvas.style.inset = '0';
  canvas.style.top = '0px';
  canvas.style.left = '0px';
  canvas.style.width = '100%';
  canvas.style.height = '100%';
  canvas.style.pointerEvents = 'none';
  canvas.style.zIndex = '100002';

  document.body.appendChild(canvas);

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    if (canvas.parentNode) canvas.parentNode.removeChild(canvas);
    return false;
  }

  activeCanvas = canvas;
  activeCtx = ctx;
  syncCanvasSize();

  resizeHandler = syncCanvasSize;
  window.addEventListener('resize', resizeHandler, { passive: true });
  return true;
};

const createParticle = (opts, now) => {
  const originX = (opts.origin?.x ?? 0.5) * viewportW;
  const originY = (opts.origin?.y ?? 0.65) * viewportH;
  const baseAngle = ((opts.angle ?? 90) * Math.PI) / 180;
  const spreadRad = ((opts.spread ?? 68) * Math.PI) / 180;
  const theta = baseAngle + (Math.random() - 0.5) * spreadRad;
  const speed = (opts.startVelocity ?? 420) * (0.45 + Math.random() * 0.72);
  const colors = Array.isArray(opts.colors) && opts.colors.length ? opts.colors : DEFAULT_COLORS;
  const life = (opts.duration ?? 1500) * (0.72 + Math.random() * 0.34);

  return {
    x: originX,
    y: originY,
    vx: Math.cos(theta) * speed,
    vy: -Math.sin(theta) * speed,
    gravity: (opts.gravity ?? 760) * (0.85 + Math.random() * 0.3),
    drag: opts.drag ?? 1.85,
    drift: (Math.random() - 0.5) * 34,
    wobblePhase: Math.random() * Math.PI * 2,
    wobbleSpeed: 6 + Math.random() * 6,
    rotation: Math.random() * Math.PI * 2,
    spin: (Math.random() - 0.5) * 11,
    size: (5.5 + Math.random() * 4.5) * (opts.scalar ?? 1),
    color: colors[Math.floor(Math.random() * colors.length)],
    shape: SHAPES[Math.floor(Math.random() * SHAPES.length)],
    bornAt: now,
    life
  };
};

const drawParticle = (ctx, p, alpha) => {
  const flip = Math.cos(p.wobblePhase);
  const w = p.size;
  const h = p.shape === 'ribbon' ? p.size * 0.42 : p.size * 0.68;

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(p.x, p.y);
  ctx.rotate(p.rotation);
  ctx.scale(1, Math.max(0.18, Math.abs(flip)));
  ctx.fillStyle = p.color;

  if (p.shape === 'circle') {
    ctx.beginPath();
    ctx.arc(0, 0, w * 0.45, 0, Math.PI * 2);
    ctx.fill();
  } else if (p.shape === 'diamond') {
    ctx.beginPath();
    ctx.moveTo(0, -w * 0.62);
    ctx.lineTo(w * 0.48, 0);
    ctx.lineTo(0, w * 0.62);
    ctx.lineTo(-w * 0.48, 0);
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.fillRect(-w * 0.5, -h * 0.5, w, h);
  }

  ctx.restore();
};

const scheduleHardCleanup = (remainingMs) => {
  if (hardTimerId !== null) clearTimeout(hardTimerId);
  hardTimerId = setTimeout(resetConfetti, Math.max(120, remainingMs + HARD_CLEANUP_BUFFER_MS));
};

const getNow = () => {
  if (typeof performance !== 'undefined' && typeof performance.now === 'function') {
    return performance.now();
  }
  return Date.now();
};

const tick = () => {
  rafId = null;

  if (!activeCanvas || !activeCtx) {
    resetConfetti();
    return;
  }

  try {
    const now = getNow();
    const dt = lastFrameTs ? Math.min(0.05, Math.max(0.001, (now - lastFrameTs) / 1000)) : 1 / 60;
    lastFrameTs = now;

    activeCtx.clearRect(0, 0, viewportW, viewportH);

    const alive = [];
    const damp = Math.exp(-1.85 * dt);

    for (let i = 0; i < activeParticles.length; i += 1) {
      const p = activeParticles[i];
      const age = now - p.bornAt;
      if (age >= p.life) continue;

      const progress = Math.max(0, age / p.life);
      const localDamp = p.drag === 1.85 ? damp : Math.exp(-p.drag * dt);

      p.vx = p.vx * localDamp + p.drift * dt;
      p.vy = p.vy * localDamp + p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rotation += p.spin * dt;
      p.wobblePhase += p.wobbleSpeed * dt;

      if (p.y > viewportH + 40 || p.x < -60 || p.x > viewportW + 60) continue;

      // Smooth fade over the final 45% of life so particles dissolve instead of vanishing abruptly
      const alpha = progress < 0.55 ? 1 : Math.max(0, 1 - (progress - 0.55) / 0.45);
      if (alpha > 0.01) {
        drawParticle(activeCtx, p, alpha);
      }

      alive.push(p);
    }

    activeParticles = alive;

    if (activeParticles.length > 0 && now < maxEndTs + HARD_CLEANUP_BUFFER_MS) {
      rafId = requestAnimationFrame(tick);
    } else {
      resetConfetti();
    }
  } catch {
    resetConfetti();
  }
};

export const fireConfetti = (options = {}) => {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  if (prefersReducedMotion()) return;

  bindLifecycleCleanup();

  if (!ensureCanvas()) return;

  const now = getNow();
  const count = Math.min(80, Math.max(1, Math.floor(options.particleCount ?? 46)));
  const duration = Math.min(2400, Math.max(600, options.duration ?? 1500));

  for (let i = 0; i < count; i += 1) {
    activeParticles.push(createParticle({ ...options, duration }, now));
  }

  // Cap total concurrent particles for smooth 60fps Android WebView performance
  if (activeParticles.length > 140) {
    activeParticles = activeParticles.slice(activeParticles.length - 140);
  }

  const expectedEnd = now + Math.round(duration * 1.12);
  if (expectedEnd > maxEndTs) {
    maxEndTs = expectedEnd;
  }

  scheduleHardCleanup(maxEndTs - now);

  if (rafId === null) {
    lastFrameTs = now;
    rafId = requestAnimationFrame(tick);
  }
};
