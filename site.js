// Page behavior for jonathanlumpkin.com. Shared motion (ripple, reveal, tilt, count) lives in motion.js.
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

// Mobile menu
const menu = document.querySelector('.menu');
const closeMenu = () => { document.body.classList.remove('nav-open'); menu?.setAttribute('aria-expanded', 'false'); };
menu?.addEventListener('click', () => {
  const open = document.body.classList.toggle('nav-open');
  menu.setAttribute('aria-expanded', String(open));
});
document.querySelectorAll('.nav a').forEach((a) => a.addEventListener('click', closeMenu));

document.getElementById('year').textContent = new Date().getFullYear();

// Skills marquee: build each track twice so it loops seamlessly.
document.querySelectorAll('[data-skills]').forEach((track) => {
  const items = track.dataset.skills.split(',').map((s) => {
    const [label, icon] = s.split('|');
    const file = (icon || label).toLowerCase().replace(/[^a-z]/g, '');
    return `<span class="skill"><img src="assets/skills/${file}.svg" alt="" width="30" height="30" loading="lazy">${label}</span>`;
  }).join('');
  track.innerHTML = items + items.replace(/<span class="skill">/g, '<span class="skill" aria-hidden="true">');
});

// Name decode: letters scramble, then settle left to right.
if (!reduce) {
  const glyphs = '01<>/{}[]#$%&*+=_ABCDEFGHJKLMNPQRSTUVWXYZ';
  document.querySelectorAll('.scramble').forEach((el, n) => {
    const final = el.textContent;
    el.setAttribute('aria-label', final);
    let frame = 0;
    const start = 10 + n * 10;
    const tick = () => {
      frame++;
      const settled = Math.max(0, Math.floor((frame - start) / 2));
      el.textContent = [...final].map((ch, i) => (i < settled || ch === '.' ? ch : glyphs[(Math.random() * glyphs.length) | 0])).join('');
      if (settled < final.length) requestAnimationFrame(tick);
      else el.textContent = final;
    };
    requestAnimationFrame(tick);
  });
}

// Typed code card in the hero.
const code = document.getElementById('code');
if (code) {
  // Each line is a list of [class, text] tokens.
  const L = (...t) => t;
  const skills = ['React Native', 'React', 'TypeScript', 'Java', 'Spring Boot', 'Python', 'Ruby on Rails', 'MySQL', 'Docker', 'AWS'];
  const lines = [
    L(['k', 'const '], ['', 'coder '], ['k', '= '], ['', '{']),
    L(['', '  name: '], ['s', "'Jonathan Lumpkin'"], ['', ',']),
    L(['', '  company: '], ['s', "'Solus Software'"], ['', ',']),
    L(['', '  skills: [']),
    ...[0, 3, 6, 8].map((i, n, a) => L(['', '    '], ...skills.slice(i, a[n + 1] ?? skills.length).flatMap((s, k, arr) => [['s', `'${s}'`], ['', k < arr.length - 1 || n < a.length - 1 ? ', ' : '']]))),
    L(['', '  ],']),
    L(['', '  hardWorker: '], ['b', 'true'], ['', ',']),
    L(['', '  quickLearner: '], ['b', 'true'], ['', ',']),
    L(['', '  problemSolver: '], ['b', 'true'], ['', ',']),
    L(['f', '  hireable'], ['', ': '], ['b', 'function'], ['', '() {']),
    L(['b', '    return '], ['t', 'this'], ['', '.hardWorker']),
    L(['', '      '], ['k', '&& '], ['t', 'this'], ['', '.problemSolver']),
    L(['', '      '], ['k', '&& '], ['t', 'this'], ['', '.years '], ['k', '>= '], ['b', '5'], ['', ';']),
    L(['', '  },']),
    L(['', '};']),
    L(['c', '// coder.hireable() → true']),
  ];
  const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const html = (line, upto = Infinity) => {
    let left = upto;
    return line.map(([c, t]) => {
      if (left <= 0) return '';
      const part = t.slice(0, left);
      left -= t.length;
      return c ? `<span class="${c}">${esc(part)}</span>` : esc(part);
    }).join('');
  };
  const caret = '<span class="caret"></span>';
  const all = lines.map((l) => html(l)).join('\n');
  if (reduce) code.innerHTML = all + caret;
  else {
    let i = 0, j = 0, started = false;
    const len = (l) => l.reduce((n, [, t]) => n + t.length, 0);
    const tick = () => {
      if (i >= lines.length) { code.innerHTML = all + caret; return; }
      const done = lines.slice(0, i).map((l) => html(l)).join('\n');
      code.innerHTML = done + (i ? '\n' : '') + html(lines[i], j) + caret;
      // Type a few characters per frame; leading spaces jump instantly.
      j += 2;
      if (j >= len(lines[i])) { i++; j = 0; setTimeout(tick, 70); }
      else setTimeout(tick, 16);
    };
    new IntersectionObserver((es, o) => {
      if (es.some((e) => e.isIntersecting) && !started) { started = true; o.disconnect(); setTimeout(tick, 500); }
    }).observe(code);
  }
}

// Scroll progress bar, timeline draw and active nav link.
const bar = document.querySelector('.progress');
const timeline = document.querySelector('.timeline');
const links = [...document.querySelectorAll('.nav a[href^="#"]')];
const sections = links.map((a) => document.querySelector(a.getAttribute('href')));
let ticking = false;
const onScroll = () => {
  ticking = false;
  const max = document.documentElement.scrollHeight - innerHeight;
  bar.style.setProperty('--p', max > 0 ? (scrollY / max).toFixed(4) : 0);
  if (timeline && !reduce) {
    const r = timeline.getBoundingClientRect();
    const p = Math.min(1, Math.max(0, (innerHeight * 0.75 - r.top) / r.height));
    timeline.style.setProperty('--draw', p.toFixed(3));
  }
  let current = -1;
  sections.forEach((s, i) => { if (s && s.getBoundingClientRect().top < innerHeight * 0.4) current = i; });
  links.forEach((a, i) => a.classList.toggle('on', i === current));
};
addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
addEventListener('resize', onScroll);
onScroll();

// Contact form: send through the Solus contact endpoint (Resend); fall back to the visitor's email app.
const form = document.getElementById('contact-form');
if (form) {
  const key = form.dataset.turnstileSitekey;
  if (key) {
    const box = form.querySelector('.turnstile');
    box.className = 'cf-turnstile';
    box.dataset.sitekey = key;
    box.dataset.theme = 'dark';
    const s = document.createElement('script');
    s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js';
    s.async = true;
    document.head.append(s);
  }
  const status = form.querySelector('.form-status');
  const btn = form.querySelector('button[type=submit]');
  const label = btn.innerHTML;
  const say = (msg, kind) => { status.textContent = msg; status.dataset.kind = kind || ''; };
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const d = new FormData(form);
    if (!form.checkValidity()) {
      say('Please add your name, a valid email and a message.', 'error');
      form.reportValidity();
      return;
    }
    const mailto = () => {
      const subject = `Portfolio · ${d.get('name')}`;
      const body = `${d.get('message')}\n\n${d.get('name')}\n${d.get('email')}`;
      location.href = `mailto:${form.dataset.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    };
    if (!form.dataset.endpoint) return mailto();
    btn.disabled = true;
    btn.textContent = 'Sending…';
    say('');
    try {
      const res = await fetch(form.dataset.endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: d.get('name'), email: d.get('email'), topic: 'Portfolio', message: d.get('message'),
          company: d.get('company'), site: 'portfolio', turnstileToken: d.get('cf-turnstile-response') || '',
        }),
      });
      const out = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(out.error || 'Could not send. Please email me instead.');
      form.reset();
      btn.textContent = 'Sent ✓';
      say("Thanks! Your message is on its way. I'll reply soon.", 'ok');
      setTimeout(() => { btn.innerHTML = label; btn.disabled = false; }, 4000);
    } catch (err) {
      btn.innerHTML = label;
      btn.disabled = false;
      window.turnstile?.reset();
      if (err instanceof TypeError) {
        say("Couldn't reach the server, so I opened your email app instead.", 'error');
        mailto();
      } else say(err.message, 'error');
    }
  });
}
