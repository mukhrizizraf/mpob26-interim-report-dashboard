/* ── The Home show ──
   One set of ink strokes. It draws a palm fruit bunch, then an oil drop, a fuel pump and a tanker, and last it breaks
   into the five stations. Gold fills each shape once the strokes arrive. */
const HERO = (() => {
  const T = LIBS, gsap = LIBS.gsap;
  const N = 1800;
  let kit, group, lines, buffer, loose, shapes, fills = [], current = -1, tween = null, spin = 0, drag = null, turn = 0;
  let scrubbed = null, sway = 1, planted = false; // where the scroll stands, how much the drawing may still turn, plant drawn

  const rand = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
  const seeds = Array.from({ length: N }, () => [rand() - 0.5, rand() - 0.5, rand() - 0.5, rand()]);

  /* ── A small pen: collect strokes as pairs of points ── */
  function pen() {
    const s = [];
    const line = (...p) => { for (let i = 0; i < p.length - 1; i++) s.push([...p[i], ...p[i + 1]]); };
    const curve = (fn, n) => { for (let i = 0; i < n; i++) line(fn(i / n), fn((i + 1) / n)); };
    const edges = (geometry, x, y, z, angle = 18, rz = 0, rx = 0) => {
      if (rz) geometry.rotateZ(rz);
      if (rx) geometry.rotateX(rx);
      geometry.translate(x, y, z);
      const e = new T.EdgesGeometry(geometry, angle), p = e.attributes.position.array;
      for (let i = 0; i < p.length; i += 6) s.push(Array.from(p.slice(i, i + 6)));
      e.dispose(); geometry.dispose();
    };
    return { s, line, curve, edges };
  }
  // Cut the strokes into exactly N pieces, longer strokes into more of them, so that any shape can turn into any other.
  function even(strokes) {
    const length = a => Math.hypot(a[3] - a[0], a[4] - a[1], a[5] - a[2]);
    const list = strokes.map(a => ({ a, len: length(a), n: 1 }));
    let spare = N - list.length;
    if (spare < 0) return even(strokes.filter((_, i) => i % 2 === 0));
    const total = list.reduce((x, o) => x + o.len, 0);
    for (const o of list) { const extra = Math.floor(o.len / total * spare); o.n += extra; }
    spare = N - list.reduce((x, o) => x + o.n, 0);
    [...list].sort((p, q) => q.len / q.n - p.len / p.n).slice(0, spare).forEach(o => o.n++);
    const pieces = [];
    for (const { a, n } of list) for (let k = 0; k < n; k++) {
      const u = k / n, v = (k + 1) / n;
      pieces.push([a[0] + (a[3] - a[0]) * u, a[1] + (a[4] - a[1]) * u, a[2] + (a[5] - a[2]) * u, a[0] + (a[3] - a[0]) * v, a[1] + (a[4] - a[1]) * v, a[2] + (a[5] - a[2]) * v]);
    }
    pieces.sort((p, q) => p[1] - q[1] || p[0] - q[0]);
    const out = new Float32Array(N * 6);
    pieces.slice(0, N).forEach((p, i) => out.set(p, i * 6));
    return out;
  }

  /* ── The shapes ── */
  const FRUITS = [];
  function bunch() {
    const p = pen();
    for (let i = 0; i < 74; i++) {
      // Points spread evenly over an egg shape.
      const y = 1 - (i + 0.5) / 74 * 2, r = Math.sqrt(1 - y * y), a = i * 2.39996;
      FRUITS.push({ x: Math.cos(a) * r * 2.55, y: 3.7 + y * 3, z: Math.sin(a) * r * 2.55 });
    }
    // Each outline is turned to the viewer and drawn just in front of its own fruit, so nearer fruit hides it.
    const az = 0.6, el = 0.3, c = Math.cos, s = Math.sin;
    const d = [s(az) * c(el), s(el), c(az) * c(el)], right = [c(az), 0, -s(az)], up = [-s(az) * s(el), c(el), -c(az) * s(el)];
    for (const f of FRUITS) {
      if (f.x * s(az) + f.z * c(az) < -0.9) continue;
      const at = (a, b) => [f.x, f.y, f.z].map((v, i) => v + d[i] * 0.55 + right[i] * a + up[i] * b);
      p.curve(u => at(c(u * 6.283) * 0.47, s(u * 6.283) * 0.61), 16);
      p.line(at(0, 0.61), at(0.08, 0.86));
    }
    for (const s of [-0.28, 0.28]) p.curve(u => [s + u * u * 1.1, 6.6 + u * 1.9, 0], 10);
    p.curve(u => [Math.cos(u * 6.283) * 3.4, 0.2, Math.sin(u * 6.283) * 3.4], 40);
    return even(p.s);
  }
  // A teardrop: u runs from the round bottom (0) to the point (1).
  const dropAt = (u, a, k = 1) => { const t = Math.PI * (1 - u), r = Math.max(0, Math.sin(t)) * Math.sin(t / 2) ** 1.5 * 3.9 * k; return [Math.cos(a) * r, (Math.cos(t) + 1) / 2 * 7.4 + 0.35, Math.sin(a) * r]; };
  function drop() {
    const p = pen();
    for (let k = 0; k < 14; k++) p.curve(u => dropAt(u, k / 14 * 6.283), 34);
    for (const u of [0.08, 0.2, 0.36, 0.54, 0.72, 0.86]) p.curve(a => dropAt(u, a * 6.283), 40);
    p.curve(u => [Math.cos(u * 6.283) * 3.4, 0.2, Math.sin(u * 6.283) * 3.4], 40);
    return even(p.s);
  }
  function pump() {
    const p = pen();
    const box = (w, h, d, x, y, z) => p.edges(new T.BoxGeometry(w, h, d), x, y + h / 2, z);
    box(4.6, 0.45, 3, -0.8, 0, 0); box(3.4, 6, 2, -0.8, 0.45, 0); box(3.8, 0.5, 2.4, -0.8, 6.45, 0); box(3, 1.1, 0.5, -0.8, 7.0, 0);
    for (const y of [4.2, 5.9]) p.line([-2.1, y, 1.02], [0.5, y, 1.02]);
    for (const x of [-2.1, 0.5]) p.line([x, 4.2, 1.02], [x, 5.9, 1.02]);
    for (const x of [-1.9, -1.1, -0.3]) box(0.6, 0.45, 0.1, x + 0.3, 3.1, 1.02);
    for (let k = 1; k < 10; k++) p.line([-2, 0.9 + k * 0.2, 1.02], [k === 5 ? -1.5 : -1.72, 0.9 + k * 0.2, 1.02]);
    for (const x of [-2.05, -1.35]) p.line([x, 0.85, 1.02], [x, 2.95, 1.02]);
    const hose = u => { const m = 1 - u; return [m * m * m * 0.9 + 3 * m * m * u * 4.6 + 3 * m * u * u * 4.4 + u * u * u * 2.2, m * m * m * 4.6 + 3 * m * m * u * 4.9 + 3 * m * u * u * -0.6 + u * u * u * 3.1, 0.3 + Math.sin(u * 3.14) * 0.9]; };
    p.curve(hose, 40); p.curve(u => { const h = hose(u); return [h[0] + 0.22, h[1] + 0.06, h[2]]; }, 40);
    box(0.55, 1.1, 0.4, 2.2, 2.9, 0.3);
    p.line([2.2, 4, 0.3], [2.9, 4.5, 0.3], [3.4, 4.5, 0.3]); p.line([2.45, 3.8, 0.3], [2.95, 4.2, 0.3], [3.4, 4.2, 0.3]);
    p.curve(u => [Math.cos(u * 6.283) * 4.2, 0.02, Math.sin(u * 6.283) * 3], 44);
    return even(p.s);
  }
  function tanker() {
    const p = pen();
    const box = (w, h, d, x, y, z) => p.edges(new T.BoxGeometry(w, h, d), x, y + h / 2, z);
    box(1.7, 2.3, 2.2, 3.2, 1.2, 0); box(0.9, 0.9, 1.9, 4.4, 1.2, 0); box(8.6, 0.35, 1.8, 0.2, 0.9, 0);
    for (const x of [-3.6, -2.4, -1.2, 0, 1.2, 1.9]) p.curve(u => [x, 2.75 + Math.sin(u * 6.283) * 1.4, Math.cos(u * 6.283) * 1.4], 28);
    for (let k = 0; k < 12; k++) { const a = k / 12 * 6.283; p.line([-3.6, 2.75 + Math.sin(a) * 1.4, Math.cos(a) * 1.4], [1.9, 2.75 + Math.sin(a) * 1.4, Math.cos(a) * 1.4]); }
    for (const x of [-3, -1.6, 2.6, 4.2]) for (const z of [-1.15, 1.15]) for (const r of [0.72, 0.3]) p.curve(u => [x + Math.cos(u * 6.283) * r, 0.74 + Math.sin(u * 6.283) * r, z], 22);
    p.line([2.6, 2.6, 1.12], [2.6, 3.3, 1.12], [3.8, 3.3, 1.12], [3.8, 2.6, 1.12], [2.6, 2.6, 1.12]);
    for (const z of [-2, 2]) p.line([-6, 0, z], [6, 0, z]);
    for (let x = -5.6; x < 5.6; x += 1.5) p.line([x, 0, 0], [x + 0.7, 0, 0]);
    return even(p.s);
  }
  function plant() {
    const p = pen();
    for (const { at } of WORLD.overview()) {
      p.edges(new T.BoxGeometry(10.5, 0.7, 7.4), at.x, at.y + 0.8, at.z);
      p.curve(u => [at.x + Math.cos(u * 6.283) * 2.2, at.y + 1.2 + Math.sin(u * 6.283) * 2.2, at.z], 30);
    }
    return even(p.s);
  }

  /* ── Gold inside the shapes ── */
  function makeFills() {
    const red = kit.solid('oil'); red.color.set('#e4611f');
    const fruit = new T.Group();
    const geometry = new T.SphereGeometry(1, 14, 10);
    FRUITS.forEach((f, i) => {
      const m = new T.Mesh(geometry, i % 3 === 0 ? red : kit.M.oil);
      m.position.set(f.x, f.y, f.z); m.scale.set(0.45, 0.59, 0.45);
      fruit.add(m);
    });
    const profile = [];
    for (let i = 0; i <= 40; i++) { const [x, y] = dropAt(i / 40, 0, 0.95); profile.push(new T.Vector2(x, y)); }
    const liquid = new T.Mesh(new T.LatheGeometry(profile, 48), kit.M.oilSoft);
    const pumpFill = new T.Group();
    const level = new T.Mesh(new T.BoxGeometry(0.68, 0.42, 0.06), kit.M.oil); level.position.set(-1.7, 1.08, 1.0);
    const rest = new T.Mesh(new T.BoxGeometry(0.68, 1.68, 0.06), kit.M.dieselSoft); rest.position.set(-1.7, 2.11, 1.0);
    const screen = new T.Mesh(new T.BoxGeometry(2.55, 1.65, 0.05), kit.M.dieselSoft); screen.position.set(-0.8, 5.05, 0.98);
    pumpFill.add(level, rest, screen);
    // Faces just inside the ink hide the lines behind them.
    const solidBox = (into, w, h, d, x, y, z, material) => { const m = new T.Mesh(new T.BoxGeometry(w * 0.985, h * 0.985, d * 0.985), material); m.position.set(x, y + h / 2, z); into.add(m); };
    const paper = kit.solid('paper', { polygonOffset: true, polygonOffsetFactor: 2, polygonOffsetUnits: 2 }), dark = kit.solid('tyre');
    paper.userData.name = 'paper'; dark.userData.name = 'tyre';
    kit.M.heroPaper = paper; kit.M.heroInk = dark; // so that they change with the theme
    solidBox(pumpFill, 4.6, 0.45, 3, -0.8, 0, 0, paper); solidBox(pumpFill, 3.4, 6, 2, -0.8, 0.45, 0, paper);
    solidBox(pumpFill, 3.8, 0.5, 2.4, -0.8, 6.45, 0, kit.M.oil); solidBox(pumpFill, 3, 1.1, 0.5, -0.8, 7.0, 0, kit.M.diesel);
    solidBox(pumpFill, 0.55, 1.1, 0.4, 2.2, 2.9, 0.3, kit.M.diesel);
    const truck = new T.Group();
    const tank = new T.Mesh(new T.CylinderGeometry(1.38, 1.38, 5.45, 40), kit.M.oil); tank.rotation.z = Math.PI / 2; tank.position.set(-0.85, 2.75, 0);
    truck.add(tank);
    solidBox(truck, 1.7, 2.3, 2.2, 3.2, 1.2, 0, paper); solidBox(truck, 0.9, 0.9, 1.9, 4.4, 1.2, 0, paper); solidBox(truck, 8.6, 0.35, 1.8, 0.2, 0.9, 0, paper);
    const tyre = new T.CylinderGeometry(0.7, 0.7, 0.28, 28), hub = new T.CylinderGeometry(0.3, 0.3, 0.32, 20);
    for (const x of [-3, -1.6, 2.6, 4.2]) for (const z of [-1.15, 1.15]) for (const [g, m] of [[tyre, dark], [hub, paper]]) { const w = new T.Mesh(g, m); w.rotation.x = Math.PI / 2; w.position.set(x, 0.74, z); truck.add(w); }
    // At night the drawing is lit: a glow behind the fruit and the drop, the pump screen, the headlights.
    kit.halo(fruit, 0, 3.7, -1.5, 13, 0.34);
    const dropGroup = new T.Group(); dropGroup.add(liquid); kit.halo(dropGroup, 0, 3.4, -1.5, 13, 0.42);
    kit.pane(pumpFill, -0.8, 7.55, 0.3, 2.2, 0.6, { bars: false, glow: 0.7, turn: 0.1 });
    kit.halo(pumpFill, -0.8, 5.05, 1.4, 5, 0.4);
    for (const z of [-0.7, 0.7]) kit.halo(truck, 4.95, 1.6, z, 2, 0.95, '#ffe9a8', 0.15);
    kit.halo(truck, -3.7, 1.4, 0, 1.4, 0.9, '#ff5a45', 0.15);
    const list = [fruit, dropGroup, pumpFill, truck];
    for (const f of list) { f.scale.setScalar(0.001); f.visible = false; group.add(f); }
    return list;
  }

  /* ── Morphing ── */
  const smooth = u => (u < 0.5 ? 4 * u * u * u : 1 - (-2 * u + 2) ** 3 / 2);
  // Puts the strokes at time t (0 to 1.7) of the flight from one drawing to another. Each stroke starts a little later than the last.
  function write(from, to, t) {
    for (let i = 0; i < N; i++) {
      const k = i * 6, seed = seeds[i];
      const p = smooth(Math.max(0, Math.min(1, (t - (i / N) * 0.55 - seed[3] * 0.2) / 0.95)));
      const lift = Math.sin(Math.PI * p);
      const sx = seed[0] * 3.4 * lift, sy = seed[1] * 2.6 * lift, sz = seed[2] * 3.4 * lift;
      for (let j = 0; j < 6; j += 3) {
        buffer[k + j] = from[k + j] + (to[k + j] - from[k + j]) * p + sx;
        buffer[k + j + 1] = from[k + j + 1] + (to[k + j + 1] - from[k + j + 1]) * p + sy;
        buffer[k + j + 2] = from[k + j + 2] + (to[k + j + 2] - from[k + j + 2]) * p + sz;
      }
    }
    lines.geometry.attributes.instanceStart.data.needsUpdate = true;
  }
  function morph(to, instant) {
    const from = Float32Array.from(buffer);
    tween?.kill(); tween = null;
    if (instant || WORLD.still) { buffer.set(to); lines.geometry.attributes.instanceStart.data.needsUpdate = true; return; }
    const at = { t: 0 };
    tween = gsap.to(at, { t: 1.7, duration: 2.1, ease: 'none', onUpdate: () => write(from, to, at.t) });
  }

  // The scroll holds the pen. pos -1 is the loose strokes, 0 to 3 the four drawings, 4 the plant; anything between is
  // half-way through the flight, and it runs backwards just as well.
  function scrub(pos) {
    if (!WORLD.ok) return;
    init();
    group.visible = true; current = Math.round(Math.max(0, pos));
    if (pos === scrubbed) return;
    scrubbed = pos;
    tween?.kill(); tween = null;
    const a = Math.max(-1, Math.min(3, Math.floor(pos)));
    write(a < 0 ? loose : shapes[a], shapes[a + 1], Math.max(0, Math.min(1, pos - a)) * 1.7);
    // The plant stays in ink while the real stations rise on it, then the ink leaves.
    if (!(planted && pos > 3.999)) {
      planted = pos > 3.999;
      gsap.killTweensOf(lines.material); lines.material.opacity = 1;
      if (planted) gsap.to(lines.material, { opacity: 0, duration: 0.8, delay: 0.9 });
    }
    sway = 1 - smooth(Math.max(0, Math.min(1, (pos - 3) / 0.6)));
    fills.forEach((f, i) => {
      const k = smooth(Math.max(0, 1 - Math.abs(pos - i) / 0.4));
      gsap.killTweensOf(f.scale);
      f.visible = k > 0.002; f.scale.setScalar(Math.max(0.001, k));
    });
  }

  function init() {
    if (group || !WORLD.ok) return;
    kit = WORLD.kit;
    group = new T.Group(); kit.scene.add(group);
    shapes = [bunch(), drop(), pump(), tanker()];
    const start = new Float32Array(N * 6);
    for (let i = 0; i < N; i++) { const s = seeds[i]; const x = s[0] * 26, y = 4 + s[1] * 18, z = s[2] * 26; start.set([x, y, z, x + s[1] * 0.5, y + s[2] * 0.5, z + s[0] * 0.5], i * 6); }
    loose = start;
    lines = kit.fatLines(Float32Array.from(start), kit.fat('ink', 1.3, { transparent: true }));
    buffer = lines.geometry.attributes.instanceStart.data.array;
    group.add(lines);
    fills = makeFills();
    shapes.push(plant());
    kit.tick(t => {
      if (!group.visible) return;
      spin = t;
      // The show turns slowly; a drag turns it further.
      group.rotation.y = sway * (turn + (WORLD.ambient ? Math.sin(spin * 0.35) * 0.5 : 0));
      if (WORLD.ambient && current === 0) fills[0].children.forEach((m, i) => m.isMesh && (m.scale.y = 0.56 + Math.sin(t * 2.2 + i) * 0.035));
    });
    window.addEventListener('pointerdown', e => { if (group.visible && current < 4 && !e.target.closest('button, a, input, .ph-copy, .topbar')) drag = { x: e.clientX, turn }; });
    window.addEventListener('pointermove', e => { if (drag) turn = drag.turn + (e.clientX - drag.x) * 0.012; });
    window.addEventListener('pointerup', () => { drag = null; });
  }

  function show(n, { instant = false } = {}) {
    if (!WORLD.ok) return;
    init();
    group.visible = true;
    const changed = n !== current;
    current = n;
    scrubbed = null; planted = false; sway = n === 4 ? 0 : 1;
    // Last scene: the strokes become the plant, then fade away and leave the real stations.
    gsap.killTweensOf(lines.material);
    lines.material.opacity = 1;
    if (changed || instant) morph(shapes[n], instant);
    if (n === 4) gsap.to(lines.material, { opacity: 0, duration: instant ? 0 : 0.8, delay: instant || WORLD.still ? 0 : 1.7 });
    fills.forEach((f, i) => {
      gsap.killTweensOf(f.scale);
      if (i === n) {
        f.visible = true;
        if (instant || WORLD.still) f.scale.setScalar(1);
        else gsap.fromTo(f.scale, { x: 0.001, y: 0.001, z: 0.001 }, { x: 1, y: 1, z: 1, duration: 0.9, delay: 1.5, ease: 'back.out(1.5)' });
      } else if (instant) { f.visible = false; f.scale.setScalar(0.001); }
      else if (f.visible) gsap.to(f.scale, { x: 0.001, y: 0.001, z: 0.001, duration: 0.3, ease: 'power2.in', onComplete: () => { f.visible = false; } });
    });
  }
  const hide = () => { if (group) { group.visible = false; tween?.progress(1); } };

  return { show, scrub, hide, get scene() { return current; } };
})();
