/* Richard Huynh · portfolio · v5 effects layer
   Runs after main.js. Adds: logo loop, mobile menu, nav state, cursor labels,
   portrait + case-file depth, decoding labels, signal rail, contact finale. */
(function () {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const G = window.gsap, ST = window.ScrollTrigger;
  const lenis = () => window.__lenis;

  /* ── 1. Logo loop: clone each row once so it can drift forever ── */
  $$('.logo-loop').forEach(loop => {
    const track = $('.logo-loop__track', loop);
    if (reduce || !track) return;
    [...track.children].forEach(li => {
      const c = li.cloneNode(true);
      c.setAttribute('aria-hidden', 'true');
      track.appendChild(c);
    });
    loop.classList.add('is-looping');
  });

  /* ── 2. Mobile menu ── */
  const burger = $('.nav__burger'), menu = $('.menu');
  const setMenu = open => {
    document.body.classList.toggle('menu-open', open);
    burger.setAttribute('aria-expanded', open);
    menu.setAttribute('aria-hidden', !open);
    const l = lenis(); if (l) open ? l.stop() : l.start();
  };
  if (burger && menu) {
    burger.addEventListener('click', () => setMenu(!document.body.classList.contains('menu-open')));
    // capture phase: close (and restart smooth scroll) before main.js scrolls to the section
    menu.addEventListener('click', e => { if (e.target.closest('a')) setMenu(false); }, true);
    addEventListener('keydown', e => { if (e.key === 'Escape' && document.body.classList.contains('menu-open')) setMenu(false); });
  }

  /* ── 3. Giant name: fit it to the page width ── */
  const big = $('.bigname span');
  const fit = () => {
    if (!big) return;
    const box = big.parentElement, cs = getComputedStyle(box);
    const room = box.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    big.style.fontSize = '100px';
    const w = big.getBoundingClientRect().width;
    if (w) big.style.fontSize = Math.min(260, 100 * room / w * 0.99) + 'px';
  };
  fit();
  addEventListener('resize', () => { clearTimeout(fit._t); fit._t = setTimeout(fit, 120); });
  if (document.fonts) document.fonts.ready.then(fit);

  /* ── 3b. Data lab: host-rating chart, preview pan, live embed ── */
  const NS = 'http://www.w3.org/2000/svg';
  const sv = (tag, attrs, parent) => { const n = document.createElementNS(NS, tag); for (const k in attrs) n.setAttribute(k, attrs[k]); parent && parent.appendChild(n); return n; };
  const labSvg = $('.lab__chart svg');
  if (labSvg) {
    const x = v => 24 + (v - 4.3) / 0.4 * 352;           // axis 4.30 → 4.70
    [4.3, 4.4, 4.5, 4.6, 4.7].forEach(v => {
      sv('line', { x1: x(v), y1: 14, x2: x(v), y2: 160, stroke: 'rgba(201,163,90,.12)', 'stroke-dasharray': '2 4' }, labSvg);
      sv('text', { x: x(v), y: 178, 'text-anchor': 'middle', class: 'lc-tick' }, labSvg).textContent = v.toFixed(2);
    });
    [['Single-listing host · 8,252 listings', 4.65, '#ecd29a'],
     ['2–5 listings · 6,598 listings', 4.54, '#c9a35a'],
     ['6+ listings (commercial) · 3,988 listings', 4.42, '#c2412a']].forEach(([label, v, c], i) => {
      const y = 44 + i * 50;
      sv('text', { x: 24, y: y - 13, class: 'lc-lab' }, labSvg).textContent = label;
      sv('line', { x1: x(4.3), y1: y, x2: x(v), y2: y, stroke: c, 'stroke-width': 2.4, 'stroke-linecap': 'round', 'data-bar': '' }, labSvg);
      sv('circle', { cx: x(v), cy: y, r: 7, fill: c, 'data-dot': '' }, labSvg);
      sv('circle', { cx: x(v), cy: y, r: 13, fill: 'none', stroke: c, 'stroke-opacity': .35, 'data-dot': '' }, labSvg);
      sv('text', { x: x(v) + 20, y: y + 7, class: 'lc-val', 'data-val': '' }, labSvg).textContent = v.toFixed(2);
    });
  }
  const screen = $('.lab__screen'), shot = $('.lab__shot');
  if (screen && shot) {
    const pan = () => screen.style.setProperty('--pan', Math.min(0, screen.clientHeight - shot.getBoundingClientRect().height) + 'px');
    shot.complete ? pan() : shot.addEventListener('load', pan);
    addEventListener('resize', pan);
    screen.addEventListener('pointerenter', pan);
  }
  const tryBtn = $('.lab__try');
  if (tryBtn) tryBtn.addEventListener('click', () => {
    const f = document.createElement('iframe');
    f.src = tryBtn.dataset.src;
    f.title = 'Barcelona Airbnb Insights, live dashboard';
    f.loading = 'lazy';
    screen.classList.add('is-live');
    screen.closest('.lab__stage').classList.add('is-live');
    screen.appendChild(f);
    tryBtn.remove(); shot.remove();
    window.ScrollTrigger && ScrollTrigger.refresh();
  });

  /* ── 4. Cursor labels: View / Drag / Open / Read ── */
  $$('[data-full]').forEach(n => n.dataset.cursor = 'View');
  $$('.proof__track').forEach(n => n.dataset.cursor = 'Drag');
  $$('a[target="_blank"]:not(.orb)').forEach(n => n.dataset.cursor = 'Open');
  $$('.built__card').forEach(n => n.dataset.cursor = 'Read');
  if (fine) {
    const cur = $('.cursor'), lab = $('.cursor__label');
    addEventListener('pointerover', e => {
      const t = e.target.closest && e.target.closest('[data-cursor]');
      if (t) { lab.textContent = t.dataset.cursor; cur.classList.add('has-label'); }
      else cur.classList.remove('has-label');
    });
    $('.lightbox') && $('.lightbox').addEventListener('click', () => cur.classList.remove('has-label'));
  }

  if (!G || !ST || reduce) return; // everything below is motion

  /* ── 5. Nav: sliding active pill + reading progress ── */
  const links = $$('.nav__links a:not(.nav__cta)'), ind = $('.nav__ind');
  let active = null;
  const moveInd = a => {
    active = a;
    links.forEach(l => l.classList.toggle('is-active', l === a));
    if (!ind) return;
    if (!a || !a.offsetWidth) { ind.style.opacity = 0; return; }
    ind.style.opacity = 1;
    ind.style.width = a.offsetWidth + 'px';
    ind.style.transform = `translateX(${a.offsetLeft}px)`;
  };
  links.forEach(a => {
    const sec = $(a.getAttribute('href')); if (!sec) return;
    ST.create({ trigger: sec, start: 'top 50%', end: 'bottom 50%', onToggle: s => { if (s.isActive) moveInd(a); else if (active === a) moveInd(null); } });
  });
  addEventListener('resize', () => active && moveInd(active));
  const prog = $('.nav__progress i');
  if (prog) ST.create({ start: 0, end: 'max', onUpdate: s => { prog.style.transform = `scaleX(${s.progress.toFixed(4)})`; } });

  /* ── 6. Decoding labels: mono eyebrows resolve out of noise ── */
  const glyphs = '01·#%+=/<>×◆ABCDEFGHKLMNPRSTVXZ';
  const noise = t => t.replace(/\S/g, () => glyphs[(Math.random() * glyphs.length) | 0]);
  const decode = el => {
    const final = el.dataset.text, total = 16 + Math.min(20, final.length);
    let f = 0;
    const tick = () => {
      f++;
      const p = f / total;
      el.textContent = final.split('').map((ch, i) => (ch === ' ' || i / final.length < p * 1.15 - 0.1) ? ch : glyphs[(Math.random() * glyphs.length) | 0]).join('');
      if (f < total) requestAnimationFrame(tick); else el.textContent = final;
    };
    tick();
  };
  $$('.eyebrow').forEach(e => {
    if (e.children.length || e.closest('.hero, .signal')) return;
    e.dataset.text = e.textContent;
    e.setAttribute('aria-label', e.textContent);
    e.textContent = noise(e.dataset.text);
    ST.create({ trigger: e, start: 'top 92%', once: true, onEnter: () => decode(e) });
  });

  /* ── 7. Signal chapter rail ── */
  const rail = $$('.signal__rail li'), railFill = $('.signal__rail > i');
  if (rail.length) ST.create({
    trigger: '.signal', start: 'top top', end: 'bottom bottom',
    onUpdate: s => {
      const idx = Math.min(rail.length - 1, Math.floor(s.progress * rail.length));
      rail.forEach((l, i) => l.classList.toggle('is-on', i === idx));
      if (railFill) railFill.style.transform = `scaleY(${s.progress.toFixed(4)})`;
    },
    onLeaveBack: () => rail.forEach(l => l.classList.remove('is-on'))
  });

  /* ── 8. Reveals for the new blocks ── */
  G.from('.logo-loop', { opacity: 0, y: 30, duration: 1.4, stagger: 0.12, ease: 'expo.out', scrollTrigger: { trigger: '.logos', start: 'top 85%' } });
  G.from('.built__card', { y: 50, opacity: 0, duration: 1.2, stagger: 0.08, ease: 'expo.out', scrollTrigger: { trigger: '.built', start: 'top 88%' } });
  G.from('.orb', { scale: 0.4, rotate: -90, opacity: 0, duration: 1.4, ease: 'back.out(1.4)', scrollTrigger: { trigger: '.contact', start: 'top 75%' } });
  if ($('.lab')) {
    const lab = $('.lab');
    G.timeline({ scrollTrigger: { trigger: '.lab__grid', start: 'top 78%' } })
      .from('.lab__browser', { clipPath: 'inset(0 100% 0 0 round 10px)', duration: 1.4, ease: 'expo.inOut' })
      .from('.lab__float', { y: 80, opacity: 0, rotate: 8, duration: 1.2, ease: 'expo.out' }, 0.7)
      .from($$('.lab__body > *', lab), { y: 30, opacity: 0, duration: 1, stagger: 0.08, ease: 'expo.out' }, 0.3);
    G.timeline({ scrollTrigger: { trigger: '.lab__chart', start: 'top 85%' } })
      .from($$('[data-bar]', lab), { attr: { x2: 24 }, duration: 1.4, stagger: 0.15, ease: 'expo.out' })
      .from($$('[data-dot]', lab), { attr: { cx: 24 }, opacity: 0, duration: 1.4, stagger: 0.075, ease: 'expo.out' }, 0)
      .from($$('[data-val]', lab), { opacity: 0, x: -10, duration: 0.8, stagger: 0.15, ease: 'power3.out' }, 0.7);
    G.to('.lab__float', { yPercent: -12, ease: 'none', scrollTrigger: { trigger: '.lab__grid', start: 'top bottom', end: 'bottom top', scrub: true } });
    G.from('.lab__lessons li', { y: 50, opacity: 0, duration: 1.1, stagger: 0.1, ease: 'expo.out', scrollTrigger: { trigger: '.lab__lessons', start: 'top 85%' } });
  }
  if (big) G.fromTo(big, { '--reveal': '100%' }, { '--reveal': '0%', ease: 'none', scrollTrigger: { trigger: '.contact', start: 'top 70%', end: 'max', scrub: 0.6 } });

  if (!fine) return; // pointer-driven depth below

  /* ── 9. Hero light + portrait tilt ── */
  const hero = $('.hero');
  if (hero) hero.addEventListener('pointermove', e => {
    const r = hero.getBoundingClientRect();
    hero.style.setProperty('--hx', (e.clientX - r.left) + 'px');
    hero.style.setProperty('--hy', (e.clientY - r.top) + 'px');
  });
  const card = $('.portrait');
  if (card) {
    const glare = document.createElement('span');
    glare.className = 'portrait__glare';
    card.appendChild(glare);
    card.addEventListener('pointermove', e => {
      const r = card.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      card.style.setProperty('--gx', x * 100 + '%'); card.style.setProperty('--gy', y * 100 + '%');
      G.to(card, { rotateY: (x - 0.5) * 12, rotateX: (0.5 - y) * 10, transformPerspective: 900, duration: 0.6, ease: 'power3.out' });
    });
    card.addEventListener('pointerleave', () => G.to(card, { rotateX: 0, rotateY: 0, duration: 1.1, ease: 'expo.out' }));
  }

  /* ── 10. Case files: the two images separate in depth ── */
  $$('.file__media').forEach(m => {
    const main = $('.file__main', m), fl = $('.file__float', m), no = $('.file__no', m);
    m.addEventListener('pointermove', e => {
      const r = m.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
      G.to(main, { x: x * -12, y: y * -8, rotateY: x * 7, rotateX: -y * 6, transformPerspective: 1400, duration: 0.8, ease: 'power3.out' });
      if (fl) G.to(fl, { x: x * 28, y: y * 20, rotate: x * 2, duration: 0.8, ease: 'power3.out' });
      if (no) G.to(no, { x: x * -30, duration: 0.8, ease: 'power3.out' });
    });
    m.addEventListener('pointerleave', () => G.to([main, fl, no].filter(Boolean), { x: 0, y: 0, rotate: 0, rotateX: 0, rotateY: 0, duration: 1.1, ease: 'expo.out' }));
  });

  /* ── 11. Spotlight on the brief cards ── */
  $$('.briefs__row li').forEach(li => li.addEventListener('pointermove', e => {
    const r = li.getBoundingClientRect();
    li.style.setProperty('--mx', (e.clientX - r.left) + 'px');
    li.style.setProperty('--my', (e.clientY - r.top) + 'px');
  }));
})();
