// Presentation edition: stands in for the studio's home journey, step pictures and flying cards.
// app.js, model.js and motion.js are used unchanged, so every number comes from the same code as the live studio.

// The springs are kept for swiping and layout; asking them to be "reduced" swaps the card flights for a short fade,
// so that the 3D plant behind the page carries the motion.
Object.defineProperty(MOTION, 'reduce', { get: () => true });

const MORPH = { capture: () => [], play() {}, busy: false, stageAfter: 0 };

const PRESENT = (() => {
  const gsap = LIBS.gsap;
  const store = { get: k => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch {} } };

  /* ── The layers behind and above the page ── */
  const canvas = document.createElement('canvas'); canvas.id = 'world'; canvas.setAttribute('aria-hidden', 'true');
  const hud = document.createElement('div'); hud.id = 'hud';
  const tools = document.createElement('div'); tools.id = 'tools';
  document.body.prepend(SKY.el, canvas);
  document.body.append(hud);
  document.querySelector('.topbar-inner').appendChild(tools);

  // The light theme is day and the dark theme is night. It follows the device until the button is pressed.
  const THEME_KEY = 'mpob-present-theme';
  const darkDevice = window.matchMedia('(prefers-color-scheme: dark)');
  const sun = 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M19.1 4.9l-1.8 1.8M6.7 17.3l-1.8 1.8';
  const moon = 'M12 3a9 9 0 1 0 9 9 7 7 0 0 1-9-9z';
  let sky = store.get(THEME_KEY) ?? (darkDevice.matches ? 'night' : 'day');
  let themeButton = null;
  const ok = WORLD.start(canvas);
  document.documentElement.classList.toggle('no3d', !ok);
  if (ok) ARBOR.start(canvas); // the opening canopy, in front of the plant
  const calm = () => document.documentElement.classList.toggle('calm', !WORLD.ambient);
  const setSky = (next, instant) => {
    sky = next; document.documentElement.dataset.sky = next; WORLD.setSky(next, instant);
    if (!themeButton) return;
    const label = next === 'day' ? 'Light theme (day). Switch to dark (night)' : 'Dark theme (night). Switch to light (day)';
    themeButton.innerHTML = ico(next === 'day' ? moon : sun); themeButton.setAttribute('aria-label', label); themeButton.title = label;
  };
  darkDevice.addEventListener('change', e => { if (!store.get(THEME_KEY)) setSky(e.matches ? 'night' : 'day'); });

  const tool = (label, html, on) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'tool'; b.setAttribute('aria-label', label); b.title = label; b.innerHTML = html; b.addEventListener('click', () => on(b)); tools.appendChild(b); return b; };
  const ico = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
  themeButton = tool('Light or dark theme', '', () => { const next = sky === 'day' ? 'night' : 'day'; store.set(THEME_KEY, next); setSky(next); });
  tool('Pause or play the background motion', ico('M9 6v12M15 6v12'), b => { WORLD.setAmbient(!WORLD.ambient); b.innerHTML = ico(WORLD.ambient ? 'M9 6v12M15 6v12' : 'M8 5l11 7-11 7z'); calm(); });
  setSky(sky, true);
  calm();

  /* ── Values handed to the 3D plant: the same ones the panels show ── */
  const shown = (key, c) => { const v = B[key](c); return v && typeof v === 'object' ? v.f(v.n) : String(v); };
  const moneyLit = () => { const t = (S.tab === 'obj2' && TABS.find(x => x.id === 'obj2').steps[S.step.obj2]?.short) || ''; return /BSL/i.test(t) ? ['bsl'] : /production/i.test(t) ? ['prod', 'bsl'] : /saving/i.test(t) ? ['sav'] : /starting/i.test(t) ? ['seed'] : null; };
  const VALUES = {
    obj1: c => ({ mops: S.mops, pme: c.pme, gap: c.p.gap }),
    obj2: c => { const set = sharedControls(), f = funding(set); return { exp: FIXED_EXPORT, prod: fixedNow(set) - FIXED_EXPORT, bsl: f.bslRevenue, sav: f.paidSavings, seed: num(set.governmentSeed), lit: moneyLit() }; },
    obj3: c => ({ tested: Boolean(c.e.row), solvency: num(c.e.solvency), target: num(A.solvencyTarget), name: `${S.scenario}|${S.horizon}` }),
    obj4: c => ({ gapPass: c.p.pricePass, fundPass: c.p.fundSafe, auth: Boolean(S.b30Auth), mandate: Number(c.p.mandate.slice(1)) }),
    decision: c => ({ gapPass: c.dp.pricePass, fundPass: c.dp.fundSafe, auth: Boolean(c.dc.b30Auth), mandate: Number(c.dp.mandate.slice(1)) }),
  };
  const update = (id, c, instant) => WORLD.update(id, VALUES[id](c), instant);
  const updateAll = (instant) => { const c = compute(); for (const id of Object.keys(VALUES)) update(id, c, instant); };

  /* ── Labels pinned to the plant. A value with data-out is the studio's own value, so its origin can be traced. ── */
  const tag = (id, name, out, c, more = {}) => ({ id, name, out, text: more.text ?? shown(out, c), ...more });
  const LABELS = {
    obj1: c => [tag('mops', 'Diesel price (MOPS)', 'mops', c, { kind: 'diesel' }), tag('pme', 'Biodiesel cost (PME)', 'pme', c, { kind: 'oil' }), tag('gap', 'Viability gap', 'gap', c, { state: gapState(c.p.gap), note: shown('gapWord', c) })],
    obj2: c => [tag('exp', 'Export-point levy', 'stackExpT', c, { kind: 'exp' }), tag('prod', 'Production tax', 'stackProdT', c, { kind: 'prod' }), tag('bsl', 'BSL', 'bslRevenue', c, { kind: 'bsl' }),
      tag('sav', 'Savings paid in', 'paidSavings', c, { kind: 'sav' }), tag('seed', 'Starting money', 'stackSeedT', c, { kind: 'seed' }), tag('total', 'One year of money', 'moneyYear', c, { big: true, note: ballNote })],
    obj3: c => [tag('sol', `Lasts the whole ${periodLabel(S.horizon)}`, 'sol', c, { big: true, state: c.e.row ? passState(num(c.e.solvency) >= num(A.solvencyTarget)) : '', note: 'Each drum is 1 future in 100.' }),
      tag('s6', 'Lasts 6 months', 's6', c, { big: true, state: c.e.row ? passState(num(c.e.survival6m) >= 0.9) : '', note: scenarioName(S.scenario) })],
    obj4: c => [tag('gap', 'Viability gap', 'gapShort', c, { state: passState(c.p.pricePass) }), tag('fund', 'Fund balance', 'fundT', c, { state: passState(c.p.fundSafe) }),
      tag('auth', 'B30 approval', 'approvalWord', c, { state: passState(S.b30Auth) }), tag('mandate', 'Blend', 'mandate', c, { huge: true })],
    decision: c => [{ id: 'mandate', name: 'Blend', text: mandateLabel(c.dp.mandate), huge: true },
      { id: 'checks', name: 'Gap, fund, approval', text: `${shown('dGapShort', c)}, ${shown('dFundShort', c)}, ${c.dc.b30Auth ? 'On' : 'Off'}` }],
  };
  let ballNote = '';
  let pinned = [], pinnedFor = null;
  function setLabels(list, station) {
    const key = `${station}:${list.map(l => l.id).join()}`;
    if (key !== pinnedFor) {
      hud.querySelectorAll('.tag3d, .site').forEach(n => n.remove());
      pinned = list.map((l, i) => {
        const el = document.createElement('div'); el.className = 'tag3d'; el.style.setProperty('--i', i);
        el.innerHTML = '<span></span><b></b><small></small>';
        hud.appendChild(el);
        return { el, station, id: l.id };
      });
      pinnedFor = key;
    }
    list.forEach((l, i) => {
      const el = pinned[i].el, [name, value, note] = el.children;
      el.className = `tag3d${l.kind ? ` k-${l.kind}` : ''}${l.big ? ' is-big' : ''}${l.huge ? ' is-huge' : ''}`;
      if (l.state) el.dataset.state = l.state; else delete el.dataset.state;
      name.textContent = l.name;
      if (l.out) value.dataset.out = l.out; else delete value.dataset.out;
      if (value.textContent !== l.text) value.textContent = l.text;
      note.textContent = l.note ?? '';
    });
  }
  function clearLabels() { hud.querySelectorAll('.tag3d, .site').forEach(n => n.remove()); pinned = []; pinnedFor = null; }
  // The five stations of the overview, as buttons.
  function siteButtons() {
    clearLabels();
    pinned = WORLD.overview().map(({ id, at }, i) => {
      const tab = TABS.find(t => t.id === id);
      const el = document.createElement('button'); el.type = 'button'; el.className = `site s-${id}`; el.style.setProperty('--i', i);
      el.innerHTML = `<i>${id === 'decision' ? '✓' : i + 1}</i><b>${tab.sub || tab.label}</b>`;
      el.addEventListener('click', () => goTab(id));
      hud.appendChild(el);
      return { el, at, station: null };
    });
    pinnedFor = 'sites';
  }
  let edge = Infinity; // left side of the panel
  WORLD.onFrame = () => {
    for (const p of pinned) {
      const local = p.at ?? WORLD.anchors(p.station)?.[p.id];
      if (!local) continue;
      const { x, y } = WORLD.project(p.station, local);
      p.el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
      // A label that the panel would cut in half is left out until the camera brings it clear.
      p.el.style.visibility = x + p.el.offsetWidth / 2 > edge ? 'hidden' : '';
    }
  };
  WORLD.onMove(moving => hud.classList.toggle('moving', moving));

  /* ── Where on the screen the plant may stand ── */
  const narrow = () => window.innerWidth <= 980;
  function frameNow(instant) {
    const W = window.innerWidth, H = window.innerHeight;
    const top = document.querySelector('.topbar')?.getBoundingClientRect().bottom ?? 66;
    let region;
    if (S.tab === 'home') {
      region = narrow() ? { x: 0, y: top, w: W, h: H * 0.42 - top }
        : WORLD.homeScene < 4 ? { x: W * 0.42, y: top + 10, w: W * 0.56, h: H - top - 110 }
          : { x: 0, y: H * 0.39, w: W, h: H * 0.5 };
    } else if (narrow()) region = { x: 0, y: top + 40, w: W, h: H * 0.42 - top - 20 };
    else {
      const shell = document.querySelector('#page > .page:not(.is-leaving) .stage-shell');
      const hero = document.querySelector('#page > .page:not(.is-leaving) .hero');
      const left = shell?.getBoundingClientRect().left ?? W * 0.56;
      const heroBottom = (hero?.getBoundingClientRect().bottom ?? top + 120) + window.scrollY;
      const dock = document.querySelector('#page > .page:not(.is-leaving) .flow-wrap')?.offsetHeight ?? 110;
      region = { x: 24, y: heroBottom + 56, w: left - 48, h: Math.max(200, H - heroBottom - 56 - dock - 30) };
    }
    // On an objective page no label may cross the panel.
    const shellLeft = S.tab === 'home' || narrow() ? null : document.querySelector('#page > .page:not(.is-leaving) .stage-shell')?.getBoundingClientRect().left;
    edge = shellLeft ?? Infinity;
    hud.style.clipPath = shellLeft ? `inset(0 ${Math.max(0, W - shellLeft)}px 0 0)` : '';
    // The sun or the moon stands in the open part of the sky.
    if (narrow()) SKY.place(W - 46, top + 46);
    else if (document.body.classList.contains('on-opening')) SKY.place(W * 0.77, H * 0.4);
    else if (S.tab !== 'home') SKY.place((shellLeft ?? W * 0.56) - 80, region.y - 74);
    else if (WORLD.homeScene < 4) SKY.place(W * 0.92, top + 92);
    else SKY.place(W * 0.87, H * 0.26);
    WORLD.setRegion(region, instant);
  }
  window.addEventListener('resize', () => { WORLD.resize(); frameNow(true); });

  /* ── The panel arrives: its parts follow one another in ── */
  function arrive() {
    const stage = document.querySelector('#page .stage:not(.is-leaving)');
    if (!stage || stage.dataset.arrived || WORLD.still) return;
    stage.dataset.arrived = '1';
    gsap.fromTo(stage, { x: 46, opacity: 0 }, { x: 0, opacity: 1, duration: 0.7, ease: 'power3.out', clearProps: 'transform,opacity' });
    gsap.fromTo(stage.querySelectorAll('.stage-head, .stage-body > *, .stage-body > * > *, .stage-foot'), { y: 18, opacity: 0 }, { y: 0, opacity: 1, duration: 0.45, ease: 'power3.out', stagger: { amount: 0.4 }, delay: 0.1, clearProps: 'transform,opacity' });
  }

  /* ── Home ── */
  const SCENES = [
    { key: 'Fruit', h: 'It starts with palm fruit.', p: 'Fresh fruit bunches from the estate.' },
    { key: 'Oil', h: 'Palm oil becomes biodiesel.', p: 'PME is made from crude palm oil and methanol.' },
    { key: 'Pump', h: 'It goes into our diesel.', p: 'B20 means 20% palm biodiesel and 80% diesel.' },
    { key: 'Road', h: 'Then it goes on the road.', p: 'Prices move every month, so the cost of the blend moves too.' },
    { key: 'Decision', h: '', p: 'Four objectives, one decision each month. Choose a station, or play the tour.' },
  ];
  /* One scroll from the estate to the five stations: the page is tall and the stage stays pinned to the screen, like the
     journey on the live studio's Home. The estate is walked freely. From its end on, one scroll, key or dot moves one
     picture, at one calm speed however hard the wheel was spun. Nothing cuts over: the picture follows the page, so the
     estate thins while the ink gathers into the fruit, and each drawing turns into the next. Lengths are in screens of
     scrolling. */
  const WALK = 1.6, SCENE = 0.9, END = WALK + 4.5 * SCENE; // the page ends on the stations' resting place
  const GATE = WALK - 0.35; // where the estate hands over to the ink
  const REST = [0, 1, ...[0, 1, 2, 3].map(n => WALK + (n + 0.5) * SCENE), END]; // the places the page stops at
  let ph = null, tour = null, seen = false, film = false, onStage = null, auto = null, glide = 0, gliding = 0;
  let wheeled = 0, landed = 0; // when the wheel last moved, and when the last slide ended
  history.scrollRestoration = 'manual'; // a reload starts at the beginning of the walk

  const barH = () => document.querySelector('.topbar')?.offsetHeight ?? 66;
  const screenH = () => ph.querySelector('.ph-stage').offsetHeight || 1;
  const screens = () => Math.max(0, barH() - ph.getBoundingClientRect().top) / screenH();
  const scrollToScreens = (at, behavior = 'auto') => window.scrollTo({ top: window.scrollY + ph.getBoundingClientRect().top - barH() + at * screenH(), behavior });
  const ramp = (a, b, v) => { const k = Math.min(1, Math.max(0, (v - a) / (b - a))); return k * k * (3 - 2 * k); };

  // The opening words come towards the walker and fade; a second line passes on the way in.
  function words(q) {
    const open = ph.querySelector('.ph-open'), mid = ph.querySelector('.ph-mid'), gone = ramp(0.1, 0.4, q);
    open.style.opacity = String(1 - gone);
    open.style.scale = String(1 + gone * 0.22);
    open.style.visibility = gone >= 1 ? 'hidden' : '';
    const part = ramp(0.42, 0.55, q) * (1 - ramp(0.72, 0.84, q));
    mid.style.opacity = String(part);
    mid.style.scale = String(0.9 + ramp(0.42, 0.84, q) * 0.2);
  }
  function dots(n, part) {
    ph.querySelectorAll('.ph-dot').forEach(d => {
      const i = Number(d.dataset.scene);
      d.setAttribute('aria-current', String(i === n));
      d.style.setProperty('--p', i < n ? 1 : i === n ? Math.min(1, Math.max(0, part)).toFixed(3) : 0);
    });
  }
  // The estate and the ink cross over: k is how much of the estate is left. At 1, at 0 and for null the style sheet rules.
  function blend(k) {
    const mid = k > 0.001 && k < 0.999;
    for (const [q, v] of [['#arbor, #falling, #sky .dusk', k], ['#world', 1 - k]])
      document.querySelectorAll(q).forEach(el => { el.style.transition = mid ? 'none' : ''; el.style.opacity = mid ? v.toFixed(3) : ''; });
  }
  function openWords() {
    endTour(false); clearLabels(); WORLD.homeAt(0, true);
    ph.classList.remove('is-site'); ph.classList.add('is-opening'); document.body.classList.add('on-opening');
    const copy = ph.querySelector('.ph-copy');
    gsap.killTweensOf(copy); copy.style.opacity = '';
    copy.querySelector('h1').textContent = '';
    frameNow(true);
  }
  function closeCanopy() {
    ph?.classList.remove('is-opening'); document.body.classList.remove('on-opening');
    blend(null);
    ARBOR.hide();
    WORLD.sleep(false);
  }
  function scene(n, { instant = false } = {}) {
    ph.classList.remove('is-opening'); document.body.classList.remove('on-opening');
    onStage = n;
    WORLD.homeAt(n, instant); if (!film) HERO.show(n, { instant });
    const s = SCENES[n], copy = ph.querySelector('.ph-copy'), h = copy.querySelector('h1');
    const moving = !instant && !WORLD.still;
    const write = () => {
      copy.style.opacity = '';
      ph.classList.toggle('is-site', n === 4);
      h.innerHTML = (s.h || TABS[0].title).split(' ').map(w => `<span>${w}</span>`).join(' ');
      copy.querySelector('.ph-lead').textContent = s.p;
      if (moving) {
        gsap.fromTo(h.children, { y: 46, opacity: 0, rotate: 5 }, { y: 0, opacity: 1, rotate: 0, duration: 0.8, ease: 'power4.out', stagger: 0.05 });
        gsap.fromTo(ph.querySelectorAll('.ph-lead, .ph-order, .ph-tour'), { y: 16, opacity: 0 }, { y: 0, opacity: 1, duration: 0.6, delay: 0.35, stagger: 0.08, ease: 'power3.out' });
      }
    };
    gsap.killTweensOf(copy);
    if (moving && h.textContent) gsap.to(copy, { opacity: 0, duration: 0.22, ease: 'power1.in', onComplete: write });
    else write();
    frameNow(instant);
    if (n === 4) siteButtons(); else clearLabels();
  }
  // Everything on the stage is read off one number: how far down the scroll stands, in screens.
  function paint(at, instant) {
    const left = 1 - ramp(WALK - 0.3, WALK + 0.25, at), t = (at - WALK) / SCENE;
    const n = at < WALK ? -1 : Math.min(4, Math.floor(t));
    if (n !== onStage) { if (n < 0) openWords(); else scene(n, { instant }); onStage = n; }
    if (left > 0) { const q = Math.min(1, at / WALK); ARBOR.show(q); ARBOR.walk(q); words(q); }
    else ARBOR.hide();
    blend(left);
    // The ink starts to gather before the estate is gone; after that each boundary between two scenes is a flight.
    WORLD.sleep(at < GATE); // the estate covers the plant, so the plant need not be drawn
    if (at < GATE) HERO.hide();
    else HERO.scrub(ramp(GATE, WALK + 0.3, at) - 1 + [1, 2, 3, 4].reduce((sum, b) => sum + ramp(b - 0.45, b + 0.45, t), 0));
    ph.querySelector('.ph-copy').style.translate = n >= 0 && n < 4 ? `0 ${((0.5 - (t - n)) * 36).toFixed(1)}px` : '';
    dots(n, n < 0 ? at / WALK : (t - n) * 2); // full at the resting place, half-way along its stretch
  }
  function apply({ snap = false, instant = false } = {}) {
    if (!ph?.isConnected || S.tab !== 'home' || !film) return;
    if (snap) { glide = screens(); return paint(glide, instant); }
    if (gliding) return;
    let last = performance.now();
    const step = now => {
      gliding = 0;
      if (!ph?.isConnected || S.tab !== 'home' || !film) return;
      const dt = Math.min(0.1, Math.max(0, (now - last) / 1000)); last = now;
      const to = screens();
      glide += (to - glide) * (1 - Math.exp(-dt * (Math.max(to, glide) < GATE ? 16 : 7))); // in the estate, stay close to the mouse
      if (Math.abs(to - glide) < 0.003) glide = to;
      paint(glide, false);
      if (glide !== to) gliding = requestAnimationFrame(step);
    };
    gliding = requestAnimationFrame(step);
  }
  const onScroll = () => {
    if (tour && ph && screens() < END - 0.3) endTour();
    apply();
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', () => { if (ph?.isConnected) { ph.style.setProperty('--bar-h', `${barH()}px`); onScroll(); } });

  /* One scroll, one picture: the page slides to the next resting place, easing out and in. */
  function slide(to, seconds = 1.8) {
    stopAuto();
    const from = screens(), start = performance.now();
    const step = now => {
      if (!ph?.isConnected || S.tab !== 'home') return stopAuto();
      const k = Math.min(1, Math.max(0, now - start) / (seconds * 1000));
      scrollToScreens(from + (to - from) * (0.5 - Math.cos(Math.PI * k) / 2));
      if (k < 1) { auto = requestAnimationFrame(step); return; }
      landed = now; stopAuto();
    };
    for (const t of ['pointerdown', 'touchstart']) window.addEventListener(t, interrupt, { passive: true, capture: true });
    auto = requestAnimationFrame(step);
  }
  const next = (at, dir) => (dir > 0 ? REST.find(r => r > at + 0.05) : REST.findLast(r => r < at - 0.05));
  function onWheel(e) {
    if (!ph?.isConnected || S.tab !== 'home' || !film || e.ctrlKey || !e.deltaY || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
    const at = screens(), px = e.deltaY * (e.deltaMode ? 40 : 1);
    if (at < GATE && at + px / screenH() <= GATE) return; // still in the estate: the wheel walks
    e.preventDefault();
    const now = performance.now(), gap = now - wheeled; wheeled = now;
    // Notches during a slide, or the tail of a touchpad flick just after it, belong to the same scroll.
    if (auto !== null || (gap < 160 && now - landed < 700)) return;
    const to = next(at, Math.sign(px));
    if (to !== undefined) slide(to);
  }
  window.addEventListener('wheel', onWheel, { passive: false });

  /* Play, and the arrow: the page scrolls by itself until any wheel, finger, click or key takes over. */
  const INTERRUPT = ['wheel', 'touchstart', 'pointerdown', 'keydown'];
  const interrupt = e => { if (!e.target?.closest?.('.ph-play, .ph-go, .ph-cue')) stopAuto(); };
  function playButton(on) {
    const b = ph?.querySelector('.ph-play');
    if (b) { b.innerHTML = ico(on ? 'M9 6v12M15 6v12' : 'M8 5l11 7-11 7z'); b.setAttribute('aria-label', on ? 'Pause' : 'Play the story'); }
  }
  function startAuto(to, speed) {
    stopAuto();
    let last = performance.now(), at = screens();
    const step = now => {
      const dt = Math.min(0.1, Math.max(0, (now - last) / 1000)); last = now;
      if (!ph?.isConnected || S.tab !== 'home') return stopAuto();
      at = Math.min(to, at + dt * speed(at));
      scrollToScreens(at);
      if (at >= to) return stopAuto();
      auto = requestAnimationFrame(step);
    };
    INTERRUPT.forEach(t => window.addEventListener(t, interrupt, { passive: true, capture: true }));
    auto = requestAnimationFrame(step);
    playButton(true);
  }
  function stopAuto() {
    if (auto === null) return;
    cancelAnimationFrame(auto); auto = null;
    INTERRUPT.forEach(t => window.removeEventListener(t, interrupt, { capture: true }));
    playButton(false);
  }
  function play() {
    if (WORLD.still) { WORLD.wake(); calm(); film = ARBOR.ok; ph.classList.toggle('is-flat', !film); onStage = null; scrollToScreens(0); }
    if (auto !== null) return stopAuto();
    if (!film) return;
    if (screens() >= END - 0.05) scrollToScreens(0);
    startAuto(END, at => (at < WALK ? 0.32 : 0.22));
  }
  // The arrow walks in at a stroll, faster in the middle, and stops at the fruit.
  function walkIn() {
    if (!film) return scene(0);
    ARBOR.burst(false);
    startAuto(WALK + 0.5 * SCENE, at => 0.3 + 0.8 * Math.sin(Math.PI * Math.min(1, at / WALK)));
  }
  function goScene(n) {
    stopAuto();
    if (film) {
      const to = n < 0 ? 0 : n === 4 ? END : WALK + (n + 0.5) * SCENE;
      return slide(to, Math.min(3.5, 1.8 + 0.45 * Math.max(0, Math.abs(to - screens()) / SCENE - 1))); // further takes longer
    }
    scene(Math.max(0, n)); dots(Math.max(0, n), 1);
  }

  function endTour(back = true) {
    if (!tour) return;
    clearTimeout(tour.timer); tour = null;
    ph?.classList.remove('is-tour');
    if (back && S.tab === 'home') { WORLD.go('home'); frameNow(); siteButtons(); }
  }
  function tourAt(i) {
    const ids = WORLD.overview().map(o => o.id);
    if (i >= ids.length) return endTour();
    const id = ids[i], tab = TABS.find(t => t.id === id);
    ph.classList.add('is-tour');
    ph.querySelector('.ph-cap').innerHTML = `<b>${tab.label}${tab.sub ? ` · ${tab.sub}` : ''}</b><span>${tab.title}</span>`;
    gsap.fromTo(ph.querySelector('.ph-cap'), { y: 24, opacity: 0 }, { y: 0, opacity: 1, duration: 0.6, ease: 'power3.out' });
    const W = window.innerWidth, H = window.innerHeight;
    clearLabels();
    WORLD.go(id, 0); WORLD.setRegion({ x: 0, y: 90, w: W, h: H - 260 });
    setLabels(LABELS[id](compute()), id);
    tour.i = i;
    tour.timer = setTimeout(() => tourAt(i + 1), 5200);
  }
  function homeHtml() {
    const logos = JSON.parse(document.getElementById('brand-logos').textContent);
    return `<section class="ph"><div class="ph-stage">
      <div class="ph-open"><h1>Fuel from the palm.</h1>
        <p>Palm fruit becomes biodiesel.<br>This studio decides how much goes into our diesel.</p>
        <button type="button" class="ph-go" aria-label="Walk into the estate">${ico('M12 4v16M6 14l6 6 6-6')}</button>
        <button type="button" class="ph-cue">Scroll to walk in</button></div>
      <p class="ph-mid">Malaysia has blended palm biodiesel into its diesel since 2011.</p>
      <div class="ph-copy"><h1></h1><p class="ph-lead"></p>
        <p class="ph-order"><b>New order.</b> Money sources (RO3) now comes before the Fund test (RO2). The objectives are the same.</p>
        <button type="button" class="ph-tour">${ico('M8 5l11 7-11 7z')}<span>Play the tour</span></button></div>
      <div class="ph-cap" aria-live="polite"></div>
      <button type="button" class="ph-stop">Stop the tour</button>
      <div class="ph-bar"><button type="button" class="ph-play"></button><button type="button" class="ph-dot" data-scene="-1"><i></i><span>Estate</span></button>
        ${SCENES.map((s, i) => `<button type="button" class="ph-dot" data-scene="${i}"><i></i><span>${s.key}</span></button>`).join('')}</div>
      <div class="ph-marks"><span>Supported by</span>${['mpob', 'ukm'].map(k => logos[k] ? `<img src="${logos[k]}" alt="${k.toUpperCase()}">` : `<b>${k.toUpperCase()}</b>`).join('')}</div></div></section>`;
  }
  function homeStart(el) {
    const root = el.querySelector('.ph');
    document.body.classList.toggle('on-home', Boolean(root));
    stopAuto();
    if (!root) { closeCanopy(); ph = null; onStage = null; endTour(false); HERO.hide(); return; }
    ph = root;
    document.body.dataset.world = 'home';
    film = !WORLD.still && ARBOR.ok;
    ph.classList.toggle('is-flat', !film);
    ph.style.setProperty('--bar-h', `${barH()}px`);
    playButton(false);
    ph.querySelector('.ph-play').addEventListener('click', play);
    ph.querySelectorAll('.ph-dot').forEach(d => d.addEventListener('click', () => goScene(Number(d.dataset.scene))));
    const go = ph.querySelector('.ph-go');
    for (const on of ['pointerenter', 'focus']) go.addEventListener(on, () => { if (auto === null && screens() < 0.15) ARBOR.burst(true); });
    for (const off of ['pointerleave', 'blur']) go.addEventListener(off, () => ARBOR.burst(false));
    go.addEventListener('click', walkIn);
    ph.querySelector('.ph-cue').addEventListener('click', walkIn);
    ph.querySelector('.ph-tour').addEventListener('click', () => { stopAuto(); tour = { i: 0 }; tourAt(0); });
    ph.querySelector('.ph-stop').addEventListener('click', () => endTour());
    updateAll(true);
    WORLD.go('home', 0, { instant: !seen });
    onStage = null;
    // The first visit starts at the beginning of the walk; later visits open on the five stations.
    if (!film) { scene(4, { instant: !seen }); dots(4, 1); }
    else if (!seen) { window.scrollTo(0, 0); apply({ snap: true, instant: true }); }
    else { scrollToScreens(END); apply({ snap: true }); }
    seen = true;
  }
  // A keyboard or a presentation clicker moves one picture too, the estate included.
  window.addEventListener('keydown', e => {
    if (e.key === 'Escape') { endTour(); stopAuto(); return; }
    if (!ph?.isConnected || S.tab !== 'home' || !film || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.target.closest?.('input, textarea, select, [role="tab"], details, dialog') || (e.key === ' ' && e.target.closest?.('button, a'))) return;
    const dir = ['PageDown', 'ArrowDown', 'ArrowRight'].includes(e.key) || (e.key === ' ' && !e.shiftKey) ? 1
      : ['PageUp', 'ArrowUp', 'ArrowLeft', ' '].includes(e.key) ? -1 : 0;
    if (!dir) return;
    e.preventDefault(); e.stopPropagation(); // the studio's own arrow keys turn the steps of an objective, which Home has not
    const to = auto === null ? next(screens(), dir) : undefined;
    if (to !== undefined) slide(to);
  }, true);

  /* ── An objective page ── */
  function page(tabId) {
    document.body.dataset.world = tabId;
    if (tabId === 'home') return;
    stopAuto(); closeCanopy(); endTour(false); HERO.hide(); clearLabels(); onStage = null;
    WORLD.go(tabId, S.step[tabId] ?? 0);
    requestAnimationFrame(() => frameNow());
  }
  function refreshWorld() {
    if (S.tab === 'home' || !VALUES[S.tab] || !document.querySelector('#page .page:not(.is-leaving)')) return;
    const c = compute();
    WORLD.go(S.tab, S.step[S.tab] ?? 0);
    const unit = update(S.tab, c, false);
    if (S.tab === 'obj2') ballNote = `One ball is about RM ${unit ?? 25} mn.`;
    if (ok) setLabels(LABELS[S.tab](c), S.tab);
    requestAnimationFrame(arrive);
  }
  // The brand mark changes shape with the station: a drop, a coin, a drum, a gate, a pump.
  const MARKS = {
    home: 'M12 2C12 2 19 10 19 15A7 7 0 0 1 5 15C5 10 12 2 12 2Z',
    obj1: 'M4 4L13 4L21 12L12 21L4 13Z',
    obj2: 'M12 3C17 3 21 7 21 12C21 17 17 21 12 21C7 21 3 17 3 12C3 7 7 3 12 3Z',
    obj3: 'M12 3L20 6L19 14C18 18 15 20 12 21C9 20 6 18 5 14L4 6Z',
    obj4: 'M3 21L3 3L21 3L21 21L16 21L16 9L8 9L8 21Z',
    decision: 'M3 13L7 9L10 12L18 4L22 8L10 20Z',
  };
  let markNow = 'home';
  function mark(tabId) {
    const host = document.querySelector('.brand-mark');
    if (!host) return;
    let path = host.querySelector('path.morph');
    if (!path) { host.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path class="morph" d="${MARKS.home}"/></svg>`; path = host.querySelector('path'); markNow = 'home'; }
    if (tabId === markNow || !MARKS[tabId]) return;
    const shape = LIBS.interpolate(MARKS[markNow], MARKS[tabId], { maxSegmentLength: 1 }), at = { t: 0 };
    markNow = tabId;
    gsap.to(at, { t: 1, duration: WORLD.still ? 0 : 0.8, ease: 'power3.inOut', onUpdate: () => path.setAttribute('d', shape(at.t)) });
    gsap.fromTo(host, { rotate: -180 }, { rotate: 0, duration: WORLD.still ? 0 : 0.8, ease: 'power3.inOut' });
  }

  return { homeHtml, homeStart, page, refreshWorld, mark, updateAll, frameNow };
})();

const ART = {
  mount(host, tabId) { PRESENT.page(tabId); PRESENT.mark(tabId); },
  update() { PRESENT.refreshWorld(); },
};
const HOME = { html: () => PRESENT.homeHtml(), start: el => PRESENT.homeStart(el), say() {} };

const SOUND = (() => {
  const KEY = 'mpob-present-sound';
  let on = true, ctx = null;
  try { on = localStorage.getItem(KEY) !== 'off'; } catch {}
  const note = (freq, at = 0, length = 0.09, level = 0.045) => {
    if (!on || !ctx) return;
    const t = ctx.currentTime + at, osc = ctx.createOscillator(), gain = ctx.createGain();
    osc.type = 'sine'; osc.frequency.value = freq;
    gain.gain.setValueAtTime(0, t); gain.gain.linearRampToValueAtTime(level, t + 0.008); gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
    osc.connect(gain).connect(ctx.destination); osc.start(t); osc.stop(t + length + 0.02);
  };
  const wake = () => { const AC = window.AudioContext || window.webkitAudioContext; if (!ctx && AC) ctx = new AC(); if (ctx?.state === 'suspended') ctx.resume(); };
  addEventListener('pointerdown', wake, true); addEventListener('keydown', wake, true);

  const icon = () => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="${on ? 'M15.5 9a4.5 4.5 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11' : 'M16 9.5l5 5M21 9.5l-5 5'}"/></svg>`;
  const btn = document.createElement('button');
  btn.type = 'button'; btn.className = 'snd';
  const paint = () => { btn.innerHTML = icon(); btn.setAttribute('aria-pressed', String(on)); btn.setAttribute('aria-label', on ? 'Sound is on' : 'Sound is off'); };
  btn.addEventListener('click', () => { on = !on; try { localStorage.setItem(KEY, on ? 'on' : 'off'); } catch {} paint(); note(660); });
  paint(); (document.getElementById('tools') ?? document.body).appendChild(btn);
  addEventListener('click', e => { if (e.target.closest?.('[data-set], [data-switch], .ph button')) note(587, 0, 0.07); });

  const last = {};
  return {
    tap: kind => note(kind === 'next' ? 698 : kind === 'back' ? 523 : 622, 0, 0.07),
    page(dir, index = 0) { const scale = [392, 440, 494, 587, 659, 784]; note(scale[index % scale.length], 0, 0.22); note(scale[index % scale.length] * 1.5, 0.05, 0.18, 0.02); },
    verdict(tab, mandate) {
      if (last[tab] && last[tab] !== mandate) { const [a, b] = mandate === 'B30' ? [523, 784] : mandate === 'B15' ? [392, 330] : [523, 523]; note(a, 0, 0.18); note(b, 0.13, 0.3); }
      last[tab] = mandate;
    },
    land() {}, start() {}, slide() {}, toggle() {}, get on() { return on; }, get muted() { return !on; },
    enable() { on = true; try { localStorage.setItem(KEY, 'on'); } catch {} paint(); wake(); },
  };
})();
