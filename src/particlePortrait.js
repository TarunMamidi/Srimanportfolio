// Canvas particle portrait: image luminance -> ordered points -> spring physics.
export function mountParticlePortrait(canvas, host, src, onReady = () => {}) {
  const ctx = canvas.getContext('2d');
  if (!ctx || !host) return () => {};
  const image = new Image();
  const sample = document.createElement('canvas');
  const sctx = sample.getContext('2d', { willReadFrequently: true });
  if (!sctx) return () => {};
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let w = 0, h = 0, step = 4, frame = 0, points = [], disposed = false, visible = true;
  let pointer = { x: 0, y: 0, active: false, radius: 100 };
  const colors = Array.from({ length: 16 }, (_, i) => `rgba(218,232,244,${0.12 + i * 0.055})`);
  function draw() {
    ctx.clearRect(0, 0, w, h);
    const radius = pointer.radius, r2 = radius * radius;
    let moving = false;
    for (const p of points) {
      let tx = p.ox, ty = p.oy;
      if (pointer.active && !motion.matches) {
        let dx = p.ox - pointer.x, dy = p.oy - pointer.y;
        const d2 = dx * dx + dy * dy;
        if (d2 < r2) {
          const d = Math.sqrt(d2);
          if (d < 0.01) { dx = 1; dy = 0; }
          const force = (1 - d / radius) * radius * 1.1;
          const inv = 1 / Math.max(d, 1);
          tx += dx * inv * force;
          ty += dy * inv * force;
        }
      }
      if (motion.matches) { p.x = p.ox; p.y = p.oy; p.vx = p.vy = 0; }
      else {
        p.vx = (p.vx + (tx - p.x) * 0.11) * 0.76;
        p.vy = (p.vy + (ty - p.y) * 0.11) * 0.76;
        p.x += p.vx; p.y += p.vy;
        if (Math.abs(tx-p.x)+Math.abs(ty-p.y)+Math.abs(p.vx)+Math.abs(p.vy) > 0.14) moving = true;
        else { p.x = tx; p.y = ty; p.vx = p.vy = 0; }
      }
      const size = step * (0.25 + 0.55 * p.tone);
      ctx.fillStyle = colors[p.bin];
      ctx.fillRect(p.x - size / 2, p.y - size / 2, size, size);
    }
    return moving;
  }
  function tick() { frame = 0; if (disposed || !visible || document.hidden) return; if (draw()) wake(); }
  function wake() { if (!frame && visible && !document.hidden && !disposed) frame = requestAnimationFrame(tick); }
  function resize() {
    if (disposed || !image.naturalWidth) return;
    const rect = canvas.getBoundingClientRect();
    w = Math.round(rect.width); h = Math.round(rect.height);
    if (!w || !h) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    step = w < 600 ? 3.5 : 4.1;
    pointer.radius = w < 600 ? 69 : 110;
    // Remove most of the empty space above the head, without modifying the source image.
    const sy = image.naturalHeight * 0.32, sh = image.naturalHeight * 0.68;
    const ratio = image.naturalWidth / sh;
    const ph = Math.min(h * 0.94, w * 0.88 / ratio);
    const pw = ph * ratio;
    const left = (w - pw) / 2, top = h - ph;
    const cols = Math.max(1, Math.floor(pw / step)), rows = Math.max(1, Math.floor(ph / step));
    sample.width = cols; sample.height = rows;
    sctx.drawImage(image, 0, sy, image.naturalWidth, sh, 0, 0, cols, rows);
    const pixels = sctx.getImageData(0, 0, cols, rows).data;
    points = [];
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
      const k = (y * cols + x) * 4;
      const luma = (pixels[k] * .2126 + pixels[k+1] * .7152 + pixels[k+2] * .0722) / 255;
      // Invert the original black-on-white photograph into luminous dots on black.
      const darkness = Math.max(0, (0.86 - luma) / 0.86);
      const edge = Math.min(1, (x+1)/8, (cols-x)/8, (rows-y)/9);
      const tone = Math.min(1, Math.pow(darkness, 1.2) * edge);
      if (tone < 0.065) continue;
      const ox = left + (x + .5) * step, oy = top + (y + .5) * step;
      points.push({ ox, oy, x:ox, y:oy, vx:0, vy:0, tone, bin:Math.min(15, Math.floor(tone * 16)) });
    }
    draw(); onReady(); wake();
  }
  function move(e) {
    if (motion.matches || (e.pointerType === 'touch' && e.type !== 'pointerdown' && !pointer.active)) return;
    const rect = canvas.getBoundingClientRect();
    pointer.x = e.clientX - rect.left; pointer.y = e.clientY - rect.top;
    pointer.active = true; wake();
  }
  function leave() { pointer.active = false; wake(); }
  function up(e) { if (e.pointerType === 'touch') leave(); }
  function visibility() { if (!document.hidden) wake(); else { cancelAnimationFrame(frame); frame = 0; } }
  const ro = new ResizeObserver(resize); ro.observe(canvas);
  const io = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; if (visible) wake(); else { cancelAnimationFrame(frame); frame = 0; pointer.active = false; } });
  io.observe(host);
  host.addEventListener('pointermove', move, { passive: true });
  host.addEventListener('pointerdown', move, { passive: true });
  host.addEventListener('pointerleave', leave);
  host.addEventListener('pointercancel', leave);
  window.addEventListener('pointerup', up);
  document.addEventListener('visibilitychange', visibility);
  motion.addEventListener('change', leave);
  image.onload = resize; image.src = src;
  return () => {
    disposed = true; cancelAnimationFrame(frame); ro.disconnect(); io.disconnect(); image.onload = null;
    host.removeEventListener('pointermove', move); host.removeEventListener('pointerdown', move);
    host.removeEventListener('pointerleave', leave); host.removeEventListener('pointercancel', leave);
    window.removeEventListener('pointerup', up); document.removeEventListener('visibilitychange', visibility);
    motion.removeEventListener('change', leave);
  };
}
