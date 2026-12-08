/*
 * motion.js: reusable, dependency-free motion for static sites.
 * - Ripple background: a canvas dot grid that ripples out from the mouse (or taps) and drifts gently.
 * - Reveal: elements with [data-reveal] fade and rise in when scrolled into view; [data-stagger] staggers children.
 * - Tilt: elements with [data-tilt] lean toward the pointer and carry a glow that follows it (--mx/--my).
 * - Count: elements with [data-count="123"] count up when revealed.
 * Everything turns off under prefers-reduced-motion. Include once: <script src="/motion.js" defer></script>
 * Colors come from CSS custom properties --ripple-a and --ripple-b on :root (fallback teal/indigo).
 */
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(pointer: fine)').matches;
  document.documentElement.classList.add('motion-ready');

  /* ---------- Reveal on scroll ---------- */
  const revealEls = document.querySelectorAll('[data-reveal], [data-stagger] > *');
  document.querySelectorAll('[data-stagger]').forEach((parent) => {
    [...parent.children].forEach((child, i) => child.style.setProperty('--reveal-delay', `${i * 90}ms`));
  });
  if (reduce || !('IntersectionObserver' in window)) {
    revealEls.forEach((el) => el.classList.add('in'));
  } else {
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          e.target.classList.add('in');
          io.unobserve(e.target);
        }
      },
      { rootMargin: '0px 0px -8% 0px', threshold: 0.12 },
    );
    revealEls.forEach((el) => io.observe(el));
  }

  /* ---------- Count up ---------- */
  document.querySelectorAll('[data-count]').forEach((el) => {
    const end = Number(el.dataset.count);
    const run = () => {
      if (reduce) return void (el.textContent = end.toLocaleString());
      const t0 = performance.now();
      const step = (t) => {
        const p = Math.min(1, (t - t0) / 1400);
        el.textContent = Math.round(end * (1 - Math.pow(1 - p, 3))).toLocaleString();
        if (p < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    };
    new IntersectionObserver((es, o) => es.forEach((e) => e.isIntersecting && (run(), o.disconnect()))).observe(el);
  });

  /* ---------- Tilt + pointer glow ---------- */
  if (fine && !reduce) {
    document.querySelectorAll('[data-tilt]').forEach((el) => {
      const max = Number(el.dataset.tilt) || 6;
      el.addEventListener('pointermove', (e) => {
        const r = el.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width;
        const y = (e.clientY - r.top) / r.height;
        el.style.setProperty('--mx', `${x * 100}%`);
        el.style.setProperty('--my', `${y * 100}%`);
        el.style.transform = `perspective(900px) rotateX(${(0.5 - y) * max}deg) rotateY(${(x - 0.5) * max}deg) translateY(-2px)`;
      });
      el.addEventListener('pointerleave', () => (el.style.transform = ''));
    });
  }

  /* ---------- Ripple background ---------- */
  const canvas = document.createElement('canvas');
  canvas.className = 'ripple-bg';
  canvas.setAttribute('aria-hidden', 'true');
  document.body.prepend(canvas);
  const ctx = canvas.getContext('2d');
  const css = getComputedStyle(document.documentElement);
  const hex = (v, d) => {
    const s = (css.getPropertyValue(v) || d).trim().replace('#', '');
    return [0, 2, 4].map((i) => parseInt(s.slice(i, i + 2), 16));
  };
  const A = hex('--ripple-a', '#5eead4');
  const B = hex('--ripple-b', '#818cf8');
  const GAP = 34;
  let w, h, dpr, cols, rows;
  const rings = [];
  let mouse = { x: -1e4, y: -1e4 };
  let last = 0;
  let raf = 0;

  function size() {
    dpr = Math.min(devicePixelRatio || 1, 2);
    w = innerWidth;
    h = innerHeight;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    cols = Math.ceil(w / GAP) + 1;
    rows = Math.ceil(h / GAP) + 1;
    if (reduce) draw(0);
  }

  function addRing(x, y, strength = 1) {
    rings.push({ x, y, t0: performance.now(), s: strength });
    if (rings.length > 14) rings.shift();
    if (!raf && !reduce) raf = requestAnimationFrame(loop);
  }

  function draw(now) {
    ctx.clearRect(0, 0, w, h);
    const t = now / 1000;
    for (let i = 0; i < cols; i++) {
      for (let j = 0; j < rows; j++) {
        const x0 = i * GAP;
        const y0 = j * GAP;
        let lift = 0;
        let dx = 0;
        let dy = 0;
        for (const r of rings) {
          const age = (now - r.t0) / 1000;
          const radius = age * 420;
          const ddx = x0 - r.x;
          const ddy = y0 - r.y;
          const dist = Math.hypot(ddx, ddy) || 1;
          const band = 1 - Math.abs(dist - radius) / 70;
          if (band <= 0) continue;
          const fade = Math.max(0, 1 - age / 1.6) * r.s;
          const k = band * fade;
          lift += k;
          dx += (ddx / dist) * k * 7;
          dy += (ddy / dist) * k * 7;
        }
        const md = Math.hypot(x0 - mouse.x, y0 - mouse.y);
        const near = Math.max(0, 1 - md / 180);
        lift += near * 0.6;
        const drift = reduce ? 0 : Math.sin(t * 0.8 + i * 0.35 + j * 0.25) * 0.5 + 0.5;
        const a = Math.min(1, 0.09 + drift * 0.06 + lift * 0.8);
        const mix = Math.min(1, j / rows + lift * 0.3);
        const c = A.map((v, k) => Math.round(v + (B[k] - v) * mix));
        ctx.fillStyle = `rgba(${c[0]},${c[1]},${c[2]},${a})`;
        const rad = 1 + lift * 1.6;
        ctx.beginPath();
        ctx.arc(x0 + dx, y0 + dy, rad, 0, 6.283);
        ctx.fill();
      }
    }
  }

  function loop(now) {
    while (rings.length && now - rings[0].t0 > 1700) rings.shift();
    draw(now);
    raf = requestAnimationFrame(loop);
  }

  size();
  addEventListener('resize', size);
  if (!reduce) {
    addEventListener('pointermove', (e) => {
      mouse = { x: e.clientX, y: e.clientY };
      const now = performance.now();
      if (now - last > 220) {
        last = now;
        addRing(e.clientX, e.clientY, 0.55);
      }
    }, { passive: true });
    addEventListener('pointerdown', (e) => addRing(e.clientX, e.clientY, 1.2), { passive: true });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) { cancelAnimationFrame(raf); raf = 0; }
      else if (!raf) raf = requestAnimationFrame(loop);
    });
    raf = requestAnimationFrame(loop);
    // One opening ripple from the hero so the page greets the visitor.
    setTimeout(() => addRing(w * 0.7, h * 0.35, 1), 350);
  }
})();
