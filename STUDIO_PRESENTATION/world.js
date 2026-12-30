/* ── The plant ──
   The whole study as one 3D biodiesel plant, drawn in ink. Five stations stand along one pipeline, one for each tab.
   This file only draws. Every value it is given comes from the studio (see present.js). */
const WORLD = (() => {
  const T = LIBS, gsap = LIBS.gsap, Matter = LIBS.Matter;
  let still = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  let ambient = !still;

  const PAL = {
    day: { paper: '#fbf8f0', ink: '#1d2556', faint: '#9298b8', oil: '#f3a21d', diesel: '#4a86c8', good: '#17935f', bad: '#dc4a2c', hold: '#c98a12', leaf: '#dcecd9', slab: '#f1ecdf', tyre: '#1d2556' },
    night: { paper: '#1a2352', ink: '#cdd6ff', faint: '#6571ad', oil: '#ffb93f', diesel: '#62a4ee', good: '#3fd698', bad: '#ff7a5c', hold: '#ffcb5c', leaf: '#1f3d55', slab: '#161e47', tyre: '#080c24' },
  };
  let sky = 'day';

  let renderer, scene, camera, W = 1, H = 1;
  const M = {};          // shared materials by colour name
  const lineMats = [];   // fat-line materials need the screen size
  const view = { x: 0, y: 2, z: 0, az: 0.62, el: 0.56, ppu: 30, cx: 400, cy: 300 };
  const pointer = { x: 0, y: 0, sx: 0, sy: 0 };
  const tickers = [];
  const silhouettes = [];
  const stations = {};
  let active = 'home', flight = null, moved = () => {}, homeScene = 0, site = null;

  const hex = name => PAL[sky][name];
  const V = (x, y, z) => new T.Vector3(x, y, z);

  /* ── Materials ── */
  const solid = (name, extra = {}) => new T.MeshBasicMaterial({ color: hex(name), ...extra });
  function fat(name, width = 1.35, extra = {}) {
    const m = new T.LineMaterial({ color: hex(name), linewidth: width, ...extra });
    m.userData.name = name; lineMats.push(m); return m;
  }
  function makeMaterials() {
    M.paper = solid('paper', { vertexColors: true, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
    M.slab = solid('slab', { vertexColors: true, polygonOffset: true, polygonOffsetFactor: 2, polygonOffsetUnits: 2 });
    M.leaf = solid('leaf', { side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
    for (const n of ['oil', 'diesel', 'good', 'bad', 'hold']) M[n] = solid(n);
    M.oilSoft = solid('oil', { transparent: true, opacity: 0.88 });
    M.dieselSoft = solid('diesel', { transparent: true, opacity: 0.88 });
    M.glass = solid('paper', { transparent: true, opacity: 0.22, depthWrite: false });
    M.ink = fat('ink'); M.faint = fat('faint', 1); M.inkBold = fat('ink', 2.2);
    M.thin = new T.LineBasicMaterial({ color: hex('ink') });
    for (const [key, name] of [['paper', 'paper'], ['slab', 'slab'], ['leaf', 'leaf'], ['oil', 'oil'], ['diesel', 'diesel'], ['good', 'good'], ['bad', 'bad'], ['hold', 'hold'], ['oilSoft', 'oil'], ['dieselSoft', 'diesel'], ['glass', 'paper'], ['thin', 'ink']]) M[key].userData.name = name;
  }
  function repaint(instant) {
    const all = [...Object.values(M), ...lineMats];
    for (const m of new Set(all)) {
      if (!m.userData.name) continue;
      const to = new T.Color(hex(m.userData.name));
      if (instant || still) m.color.copy(to); else gsap.to(m.color, { r: to.r, g: to.g, b: to.b, duration: 0.9, ease: 'power2.inOut' });
    }
  }

  /* ── Night ──
     The light theme is day and the dark theme is night. night.k runs from 0 to 1 and the lights come on one by one. */
  const AMBER = '#ffb54a';
  const night = { k: 0 };
  const lights = [];
  let glowMap = null, lightCount = 0;
  const nextTurn = () => (lightCount++ * 0.137) % 0.65;
  const lit = turn => Math.min(1, Math.max(0, (night.k - turn) / 0.3));
  function glowTexture() {
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const g = c.getContext('2d'), r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.28, 'rgba(255,255,255,.5)'); r.addColorStop(0.62, 'rgba(255,255,255,.13)'); r.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = r; g.fillRect(0, 0, 128, 128);
    return new T.CanvasTexture(c);
  }
  // Shows an object only as far as its light is on; 'flicker' is how much it wavers.
  function onAtNight(object, strength, turn, flicker = 0.04) {
    const seed = lightCount * 1.9;
    lights.push(t => { const k = lit(turn); object.visible = k > 0.001; object.material.opacity = strength * k * (1 + (ambient ? Math.sin(t * 5.3 + seed) * flicker : 0)); });
    return object;
  }
  function halo(parent, x, y, z, size, strength = 0.7, colour = AMBER, turn = nextTurn()) {
    const s = new T.Sprite(new T.SpriteMaterial({ map: glowMap, color: colour, transparent: true, depthWrite: false, opacity: 0 }));
    s.position.set(x, y, z); s.scale.setScalar(size); s.visible = false; s.renderOrder = 3; parent.add(s);
    return onAtNight(s, strength, turn);
  }
  // Light lying on the ground.
  function pool(parent, x, z, r, strength = 0.5, turn = nextTurn()) {
    const g = new T.CircleGeometry(r, 32); g.rotateX(-Math.PI / 2);
    const mesh = new T.Mesh(g, new T.MeshBasicMaterial({ map: glowMap, color: AMBER, transparent: true, depthWrite: false, opacity: 0 }));
    mesh.position.set(x, 0.035, z); mesh.visible = false; parent.add(mesh);
    return onAtNight(mesh, strength, turn);
  }
  // A window: paper by day, warm light by night, ruled in ink.
  function pane(parent, x, y, z, w, h, { bars = true, turn = nextTurn(), glow = 0.34, frame = true } = {}) {
    const material = new T.MeshBasicMaterial({ color: hex('paper') });
    const mesh = new T.Mesh(new T.BoxGeometry(w, h, 0.04), material); mesh.position.set(x, y, z); parent.add(mesh);
    const a = w / 2, b = h / 2, f = z + 0.03, p = [];
    const seg = (x0, y0, x1, y1) => p.push(x + x0, y + y0, f, x + x1, y + y1, f);
    if (frame) { seg(-a, -b, a, -b); seg(a, -b, a, b); seg(a, b, -a, b); seg(-a, b, -a, -b); }
    if (bars) { seg(0, -b, 0, b); seg(-a, 0, a, 0); }
    if (p.length) parent.add(fatLines(p, M.ink));
    const warm = new T.Color(AMBER);
    lights.push(() => material.color.set(hex('paper')).lerp(warm, lit(turn)));
    if (glow) halo(parent, x, y, f + 0.12, Math.max(w, h) * 3.2, glow, AMBER, turn);
    return mesh;
  }
  function lamp(parent, x, z, h = 1.7) {
    const d = drawing(), turn = nextTurn();
    d.cyl(0.05, h, x, 0, z, { sides: 6 }); d.cyl(0.17, 0.07, x, 0, z, { sides: 8 });
    d.add(new T.ConeGeometry(0.3, 0.2, 4), x, h + 0.46, z, { ry: Math.PI / 4 });
    d.bake(parent);
    pane(parent, x, h + 0.19, z, 0.28, 0.34, { bars: false, turn, glow: 0 });
    halo(parent, x, h + 0.19, z + 0.2, 2.4, 0.8, AMBER, turn);
    pool(parent, x, z, 1.5, 0.45, turn);
  }
  // Rings of smoke from a chimney.
  let puffs = 0;
  function smoke(parent, x, y, z, seed = 0) {
    const points = [];
    for (let i = 0; i < 20; i++) { const a = i / 20 * Math.PI * 2, b = (i + 1) / 20 * Math.PI * 2; points.push(Math.cos(a), Math.sin(a), 0, Math.cos(b), Math.sin(b), 0); }
    for (let k = 0; k < 4; k++) {
      const material = new T.LineBasicMaterial({ color: hex('faint'), transparent: true });
      material.userData.name = 'faint'; M[`puff${puffs++}`] = material;
      const geometry = new T.BufferGeometry(); geometry.setAttribute('position', new T.BufferAttribute(new Float32Array(points), 3));
      const ring = new T.LineSegments(geometry, material); parent.add(ring);
      tickers.push(t => {
        const u = (t * 0.16 + k / 4 + seed * 0.13) % 1;
        ring.position.set(x + u * u * 1.1 + Math.sin(u * 7 + seed) * 0.08, y + u * 1.9, z);
        ring.scale.setScalar(0.09 + u * 0.3); material.opacity = (1 - u) * 0.9;
      });
    }
  }
  // A small house: pitched roof, door, two windows and a smoking chimney.
  function house(parent, x, z, { w = 1.7, h = 1.15, depth = 1.2, seed = 0, body = true } = {}) {
    const d = drawing(), roof = new T.ConeGeometry(1, 0.62, 4);
    roof.rotateY(Math.PI / 4); roof.scale((w + 0.3) / 1.414, 1, (depth + 0.3) / 1.414);
    if (body) d.box(w, h, depth, x, 0, z);
    d.add(roof, x, h + 0.31, z);
    d.box(0.2, 0.55, 0.2, x + w * 0.26, h + 0.12, z);
    d.box(w * 0.2, h * 0.58, 0.04, x, 0, z + depth / 2 + 0.01);
    d.bake(parent);
    for (const side of [-1, 1]) pane(parent, x + side * w * 0.31, h * 0.6, z + depth / 2 + 0.03, w * 0.22, h * 0.34);
    pool(parent, x, z + depth / 2 + 0.7, w * 0.8, 0.4);
    smoke(parent, x + w * 0.26, h + 0.75, z, seed);
  }
  // Fireflies under a palm.
  function fireflies(parent, x, z, seed) {
    for (let k = 0; k < 3; k++) {
      const s = halo(parent, x, 1, z, 0.34, 0.95, '#dfff8a', 0.55 + k * 0.1);
      tickers.push(t => s.position.set(x + Math.sin(t * 0.55 + seed + k * 2.1) * 0.9, 0.8 + k * 0.45 + Math.sin(t * 0.9 + k + seed) * 0.35, z + Math.cos(t * 0.43 + seed * 2 + k) * 0.8));
    }
  }

  /* ── Drawing: solids become paper faces with ink edges ── */
  function shade(geometry) {
    const g = geometry.index ? geometry.toNonIndexed() : geometry;
    g.computeVertexNormals();
    const n = g.attributes.normal, c = new Float32Array(n.count * 3);
    for (let i = 0; i < n.count; i++) { const v = n.getY(i) > 0.5 ? 1 : n.getX(i) > 0.35 ? 0.86 : 0.93; c.set([v, v, v], i * 3); }
    g.setAttribute('color', new T.BufferAttribute(c, 3));
    g.deleteAttribute('uv');
    return g;
  }
  function fatLines(points, material) {
    const geometry = new T.LineSegmentsGeometry().setPositions(points);
    const lines = new T.LineSegments2(geometry, material);
    lines.frustumCulled = false;
    return lines;
  }
  function drawing() {
    const faces = [], slabs = [], segs = [];
    const add = (geometry, x = 0, y = 0, z = 0, { edges = true, face = true, slab = false, ry = 0, rz = 0, rx = 0, angle = 18 } = {}) => {
      if (rx) geometry.rotateX(rx);
      if (rz) geometry.rotateZ(rz);
      if (ry) geometry.rotateY(ry);
      geometry.translate(x, y, z);
      if (edges) { const e = new T.EdgesGeometry(geometry, angle); segs.push(...e.attributes.position.array); e.dispose(); }
      if (face) (slab ? slabs : faces).push(shade(geometry)); else geometry.dispose();
    };
    const box = (w, h, d, x, y, z, o) => add(new T.BoxGeometry(w, h, d), x, y + h / 2, z, o);
    const cyl = (r, h, x, y, z, o = {}) => add(new T.CylinderGeometry(o.top ?? r, r, h, o.sides ?? 40), x, y + h / 2, z, o);
    const line = (...pts) => { for (let i = 0; i < pts.length - 1; i++) segs.push(...pts[i], ...pts[i + 1]); };
    const ring = (r, x, y, z, n = 56) => { for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, b = (i + 1) / n * Math.PI * 2; segs.push(x + Math.cos(a) * r, y, z + Math.sin(a) * r, x + Math.cos(b) * r, y, z + Math.sin(b) * r); } };
    function bake(parent, material = M.ink) {
      const group = new T.Group();
      for (const [list, m] of [[faces, M.paper], [slabs, M.slab]]) if (list.length) group.add(new T.Mesh(T.mergeGeometries(list), m));
      // The pen draws from the ground up.
      const order = [];
      for (let i = 0; i < segs.length; i += 6) order.push(i);
      order.sort((a, b) => Math.min(segs[a + 1], segs[a + 4]) - Math.min(segs[b + 1], segs[b + 4]) || segs[a] - segs[b]);
      const sorted = [];
      for (const i of order) for (let k = 0; k < 6; k++) sorted.push(segs[i + k]);
      const lines = fatLines(sorted, material);
      lines.userData.total = order.length;
      group.add(lines); parent.add(group);
      return lines;
    }
    return { add, box, cyl, line, ring, bake };
  }
  // The two upright sides of a round tank. They turn with the camera so the outline is always right.
  function sides(parent, x, z, r, y0, y1, material = M.ink) {
    const g = new T.Group(); g.position.set(x, 0, z);
    g.add(fatLines([r, y0, 0, r, y1, 0, -r, y0, 0, -r, y1, 0], material));
    parent.add(g); silhouettes.push({ g, base: parent });
    return g;
  }
  function liquid(parent, x, z, r, material, sidesCount = 40) {
    const g = new T.CylinderGeometry(r, r, 1, sidesCount); g.translate(0, 0.5, 0);
    const mesh = new T.Mesh(g, material);
    mesh.position.set(x, 0.02, z); mesh.scale.y = 0.001; mesh.renderOrder = -1;
    parent.add(mesh);
    return mesh;
  }
  const rise = (obj, prop, to, instant, more = {}) => {
    if (instant || still) { gsap.killTweensOf(obj, prop); obj[prop] = to; } else gsap.to(obj, { [prop]: to, duration: 0.9, ease: 'power3.out', overwrite: 'auto', ...more });
  };

  /* ── Small things that live on the plant ── */
  let leafGeo = null;
  function palm(parent, x, z, size = 1, seed = 0) {
    const d = drawing();
    const lean = Math.sin(seed * 7.3) * 0.25;
    for (let i = 0; i < 6; i++) d.add(new T.CylinderGeometry((0.13 - i * 0.01) * size, (0.16 - i * 0.01) * size, 0.42 * size, 7), x + lean * (i / 6) ** 2, (0.21 + i * 0.42) * size, z, { angle: 40 });
    d.bake(parent, M.faint);
    const crown = new T.Group(); crown.position.set(x + lean * 0.7, 2.55 * size, z);
    if (!leafGeo) {
      const s = new T.Shape(); s.moveTo(0, 0); s.quadraticCurveTo(0.6, 0.34, 1.6, 0); s.quadraticCurveTo(0.6, -0.34, 0, 0);
      leafGeo = new T.ShapeGeometry(s, 8); leafGeo.rotateX(-Math.PI / 2);
      const p = leafGeo.attributes.position;
      for (let i = 0; i < p.count; i++) p.setY(i, 0.42 * Math.sin(Math.PI * p.getX(i) / 1.9) - 0.16 * p.getX(i) ** 2);
    }
    const edge = new T.EdgesGeometry(leafGeo, 60);
    const pts = [...edge.attributes.position.array, 0, 0, 0, 0.55, 0.28, 0, 0.55, 0.28, 0, 1.1, 0.14, 0, 1.1, 0.14, 0, 1.6, -0.3, 0];
    for (let i = 0; i < 7; i++) {
      const leaf = new T.Group(); leaf.rotation.y = i / 7 * Math.PI * 2 + seed;
      leaf.add(new T.Mesh(leafGeo, M.leaf), fatLines(pts, M.faint));
      crown.add(leaf);
    }
    crown.scale.setScalar(size);
    parent.add(crown);
    fireflies(parent, x, z, seed);
    tickers.push(t => { crown.rotation.z = Math.sin(t * 1.1 + seed) * 0.045; crown.rotation.x = Math.sin(t * 0.8 + seed * 2) * 0.035; });
  }
  // A small worker walking a short path, legs swinging.
  function walker(parent, from, to, speed = 0.5, seed = 0) {
    const geometry = new T.BufferGeometry();
    const pts = new Float32Array(14 * 6);
    geometry.setAttribute('position', new T.BufferAttribute(pts, 3));
    const lines = new T.LineSegments(geometry, M.thin); lines.frustumCulled = false; parent.add(lines);
    const head = new T.Mesh(new T.SphereGeometry(0.11, 10, 8), M.paper.clone()); head.material.vertexColors = false; head.material.color.set(hex('oil'));
    head.material.userData.name = 'oil'; M[`head${seed}`] = head.material; parent.add(head);
    const span = to.clone().sub(from), length = span.length(), dir = span.normalize();
    const lantern = halo(parent, from.x, 0.45, from.z, 1.15, 0.9, AMBER, 0.3);
    tickers.push(t => {
      const lap = ((t * speed + seed * 1.7) % (length * 2) + length * 2) % (length * 2);
      const at = lap < length ? lap : length * 2 - lap;
      const p = from.clone().addScaledVector(dir, at), swing = Math.sin(t * speed * 11 + seed) * 0.17;
      const hip = V(p.x, p.y + 0.36, p.z), neck = V(p.x, p.y + 0.72, p.z);
      const set = [hip, neck,
        hip, V(p.x + dir.x * swing, p.y, p.z + dir.z * swing), hip, V(p.x - dir.x * swing, p.y, p.z - dir.z * swing),
        V(p.x, p.y + 0.62, p.z), V(p.x - dir.x * swing * 0.8, p.y + 0.4, p.z - dir.z * swing * 0.8), V(p.x, p.y + 0.62, p.z), V(p.x + dir.x * swing * 0.8, p.y + 0.4, p.z + dir.z * swing * 0.8)];
      let k = 0;
      for (const v of set) { pts[k++] = v.x; pts[k++] = v.y; pts[k++] = v.z; }
      geometry.setDrawRange(0, set.length); geometry.attributes.position.needsUpdate = true;
      head.position.set(p.x, p.y + 0.86, p.z);
      const ahead = lap < length ? 0.26 : -0.26;
      lantern.position.set(p.x + dir.x * ahead, p.y + 0.42, p.z + dir.z * ahead);
    });
  }
  function plinth(d, w, depth) {
    d.box(w, 0.5, depth, 0, -0.5, 0, { slab: true });
    d.box(w + 0.7, 0.16, depth + 0.7, 0, -0.66, 0, { slab: true });
  }

  /* ── Station 1 · Price: two tanks and the measured gap between them ── */
  function price(root) {
    const d = drawing(), H6 = 6.2, R = 1.35, X = 2.9;
    plinth(d, 11, 7);
    for (const x of [-X, X]) {
      d.cyl(R + 0.22, 0.3, x, 0, 0);
      d.ring(R, x, 0.32, 0); d.ring(R, x, H6 + 0.3, 0); d.ring(R * 0.3, x, H6 + 0.62, 0);
      d.line([x - R, H6 + 0.3, 0], [x - R * 0.3, H6 + 0.62, 0]); d.line([x + R * 0.3, H6 + 0.62, 0], [x + R, H6 + 0.3, 0]);
      for (let k = 1; k <= 5; k++) d.line([x - 0.45, 0.32 + H6 * k / 6, R], [x + (k % 2 ? -0.1 : 0.12), 0.32 + H6 * k / 6, R]);
    }
    d.box(1.3, 1, 1.2, 0, 0, -2.4); d.cyl(0.22, 0.9, 0.3, 1, -2.4);
    d.line([-X, 0.35, -R], [-X, 0.35, -2.4], [-0.65, 0.35, -2.4]); d.line([X, 0.35, -R], [X, 0.35, -2.4], [0.65, 0.35, -2.4]);
    d.bake(root);
    house(root, 0, -2.4, { w: 1.34, h: 1, seed: 1, body: false });
    lamp(root, -4.6, 2.9); lamp(root, 4.6, 2.9);
    for (const x of [-X, X]) { pool(root, x, R + 0.5, 1.6, 0.32); halo(root, x, H6 + 1.0, 0, 0.9, 0.95, '#ff6a50'); }
    sides(root, -X, 0, R, 0.32, H6 + 0.3); sides(root, X, 0, R, 0.32, H6 + 0.3);
    const left = liquid(root, -X, 0, R * 0.96, M.dieselSoft), right = liquid(root, X, 0, R * 0.96, M.oilSoft);
    left.position.y = right.position.y = 0.32;
    const caps = [left, right].map((m, i) => { const cap = new T.Mesh(new T.CircleGeometry(R * 0.96, 40), solid(i ? 'oil' : 'diesel')); cap.material.userData.name = i ? 'oil' : 'diesel'; M[`cap${i}`] = cap.material; cap.rotation.x = -Math.PI / 2; cap.position.x = m.position.x; root.add(cap); return cap; });
    const gapMat = fat('bad', 2.6), dashMat = fat('faint', 1, { dashed: true, dashSize: 0.18, gapSize: 0.14 });
    const gap = fatLines([0, 0, 0, 0, 1, 0], gapMat), guides = fatLines([0, 0, 0, 1, 0, 0], dashMat);
    root.add(gap, guides);
    const level = { d: 0, b: 0 };
    const redraw = () => {
      const yd = 0.32 + H6 * level.d, yb = 0.32 + H6 * level.b, lo = Math.min(yd, yb), hi = Math.max(yd, yb);
      left.scale.y = Math.max(0.001, H6 * level.d); right.scale.y = Math.max(0.001, H6 * level.b);
      caps[0].position.y = yd + 0.01; caps[1].position.y = yb + 0.01;
      const a = 0.22;
      gap.geometry.setPositions([0, lo, R, 0, hi, R, -a, lo + a * 1.3, R, 0, lo, R, 0, lo, R, a, lo + a * 1.3, R, -a, hi - a * 1.3, R, 0, hi, R, 0, hi, R, a, hi - a * 1.3, R]);
      guides.geometry.setPositions([-X, yd, R, 0.3, yd, R, -0.3, yb, R, X, yb, R]); guides.computeLineDistances();
    };
    redraw();
    tickers.push(t => { caps.forEach((c, i) => { c.rotation.y = Math.sin(t * 1.3 + i * 2) * 0.03; c.rotation.x = -Math.PI / 2 + Math.cos(t * 1.1 + i) * 0.025; }); });
    palm(root, -4.7, -2.4, 1.05, 1); palm(root, -5, 0.4, 0.8, 2); palm(root, 4.8, -2.2, 0.95, 3);
    walker(root, V(-1.4, 0, 2.7), V(1.6, 0, 2.7), 0.55, 1);
    return {
      size: { w: 13.5, h: 11.5, y: 2.9 },
      anchors: { mops: V(-X, H6 + 1.1, 0), pme: V(X, H6 + 1.1, 0), gap: () => V(0, (0.32 + H6 * (level.d + level.b) / 2), R) },
      focus: [{ x: -1.6, z: 1.18 }, { x: 1.6, z: 1.18 }, { x: 0, z: 1.12, az: -0.2 }, { x: 0, z: 0.96, az: 0.22 }, { x: 0, z: 1 }],
      update(v, instant) {
        const to = { d: v.mops / 6000, b: v.pme / 6000 };
        gapMat.userData.name = v.gap < 0 ? 'bad' : 'good'; gapMat.color.set(hex(gapMat.userData.name));
        if (instant || still) { gsap.killTweensOf(level); Object.assign(level, to); redraw(); }
        else gsap.to(level, { ...to, duration: 0.9, ease: 'power3.out', overwrite: 'auto', onUpdate: redraw });
      },
    };
  }

  /* ── Station 2 · Money sources: five sources drop money into one jar ── */
  function money(root) {
    const d = drawing();
    const W2 = 3.3, TOP = 5.4, DEPTH = 1.1, SRC = ['exp', 'prod', 'bsl', 'sav', 'seed'], XS = [-4.6, -2.3, 0, 2.3, 4.6];
    const colour = { exp: '#e9743b', prod: '#1fae9b', bsl: '#4a86c8', sav: '#63b33e', seed: '#f3b51d' };
    plinth(d, 12, 8);
    for (const z of [-DEPTH, DEPTH]) d.line([-W2, TOP, z], [-W2, 0.02, z], [W2, 0.02, z], [W2, TOP, z]);
    for (const x of [-W2, W2]) { d.line([x, TOP, -DEPTH], [x, TOP, DEPTH]); d.line([x, 0.02, -DEPTH], [x, 0.02, DEPTH]); }
    for (let k = 1; k < 5; k++) d.line([-W2, k * TOP / 5, DEPTH], [-W2 + (k % 2 ? 0.25 : 0.45), k * TOP / 5, DEPTH]);
    // The five sources, each its own building, on a shelf behind the jar.
    const z = -3, base = 4.3;
    XS.forEach((x, i) => {
      d.cyl(0.14, base, x, 0, z, { sides: 8 });
      d.box(1.6, 0.18, 1.3, x, base, z);
      const y = base + 0.18;
      if (i === 0) { d.box(0.16, 1.4, 0.16, x - 0.45, y, z); d.box(1.3, 0.16, 0.16, x, y + 1.4, z); d.line([x + 0.5, y + 1.4, z], [x + 0.5, y + 0.75, z]); d.box(0.45, 0.35, 0.4, x + 0.5, y + 0.4, z); d.box(0.5, 0.35, 0.6, x - 0.05, y, z); }
      if (i === 1) { d.box(1.1, 0.7, 0.8, x, y, z); d.cyl(0.13, 0.9, x + 0.3, y + 0.7, z, { sides: 12 }); d.cyl(0.13, 0.65, x - 0.1, y + 0.7, z, { sides: 12 }); }
      if (i === 2) { d.box(0.55, 0.9, 0.7, x - 0.3, y, z); d.box(0.75, 0.12, 0.9, x - 0.3, y + 0.9, z); d.box(0.9, 0.09, 0.12, x + 0.2, y + 0.55, z); }
      if (i === 3) { d.cyl(0.55, 0.85, x, y, z, { sides: 20 }); d.cyl(0.62, 0.14, x, y + 0.85, z, { sides: 20 }); d.box(0.45, 0.05, 0.1, x, y + 0.99, z); }
      if (i === 4) { d.box(1.3, 0.14, 0.9, x, y, z); for (let k = -1; k <= 1; k++) d.cyl(0.09, 0.7, x + k * 0.42, y + 0.14, z + 0.3, { sides: 8 }); d.box(1.3, 0.14, 0.9, x, y + 0.84, z); d.add(new T.ConeGeometry(0.92, 0.45, 4), x, y + 1.21, z, { ry: Math.PI / 4 }); }
      const mouth = (x * 0.5);
      d.line([x, base, z + 0.55], [mouth, TOP + 0.55, -0.2]); d.line([x + 0.24, base, z + 0.55], [mouth + 0.24, TOP + 0.55, -0.2]);
    });
    d.bake(root);
    house(root, -4.75, -0.2, { w: 1.5, h: 1.05, seed: 2 });
    lamp(root, -5.2, 3.5); lamp(root, 5.2, 3.5); lamp(root, 4.9, -0.4);
    // A lantern hangs under each source.
    XS.forEach(x => { pane(root, x, base - 0.3, z + 0.55, 0.24, 0.3, { bars: false, glow: 0.55 }); });
    halo(root, 0, TOP * 0.45, -DEPTH - 0.2, 10, 0.28);
    const glass = new T.Mesh(new T.BoxGeometry(W2 * 2, TOP, DEPTH * 2), M.glass); glass.position.y = TOP / 2; glass.renderOrder = 2; root.add(glass);
    const MAX = 260, R = 0.19, K = 100;
    const balls = new T.InstancedMesh(new T.SphereGeometry(R, 14, 10), new T.MeshBasicMaterial({ color: '#ffffff' }), MAX);
    balls.frustumCulled = false; balls.count = 0; root.add(balls);
    const shine = new T.InstancedMesh(new T.SphereGeometry(R * 0.3, 8, 6), new T.MeshBasicMaterial({ color: '#ffffff' }), MAX);
    shine.frustumCulled = false; shine.count = 0; root.add(shine);
    const engine = Matter.Engine.create({ enableSleeping: true });
    engine.gravity.y = 1.1;
    const wall = (x, y, w, h) => Matter.Bodies.rectangle(x * K, y * K, w * K, h * K, { isStatic: true });
    Matter.Composite.add(engine.world, [wall(0, 0.5, W2 * 2 + 2, 1), wall(-W2 - 0.5, -8, 1, 18), wall(W2 + 0.5, -8, 1, 18)]);
    let live = [], queue = [], lit = null;
    const m4 = new T.Matrix4(), tint = new T.Color(), paper = new T.Color();
    const spawn = (key, i, drop) => {
      const x = XS[i] * 0.5 + 0.12 + (Math.random() - 0.5) * 0.3;
      const body = Matter.Bodies.circle(drop ? x * K : (Math.random() - 0.5) * (W2 * 1.8) * K, (drop ? -(TOP + 0.4) : -(0.3 + Math.random() * TOP * 0.8)) * K, R * K * 0.98, { restitution: 0.3, friction: 0.05 });
      Matter.Composite.add(engine.world, body);
      live.push({ key, body, z: (Math.random() - 0.5) * (DEPTH * 2 - R * 2.4), born: drop ? 0 : 1 });
    };
    const paint = () => {
      paper.set(hex('paper'));
      live.forEach((b, i) => {
        const dim = lit && !lit.includes(b.key);
        tint.set(colour[b.key]); if (dim) tint.lerp(paper, 0.72);
        balls.setColorAt(i, tint);
        shine.setColorAt(i, tint.lerp(paper, 0.6));
      });
      if (balls.instanceColor) { balls.instanceColor.needsUpdate = true; shine.instanceColor.needsUpdate = true; }
    };
    const place = () => {
      balls.count = shine.count = live.length;
      live.forEach((b, i) => {
        const x = b.body.position.x / K, y = -b.body.position.y / K;
        m4.makeTranslation(x, y, b.z); balls.setMatrixAt(i, m4);
        m4.makeTranslation(x - R * 0.3, y + R * 0.45, b.z + R * 0.75); shine.setMatrixAt(i, m4);
      });
      balls.instanceMatrix.needsUpdate = true; shine.instanceMatrix.needsUpdate = true;
    };
    let steps = 0;
    tickers.push(() => {
      if (active !== 'obj2' && active !== 'home') return;
      for (let n = 0; n < 2 && queue.length; n++) { const q = queue.shift(); spawn(q.key, q.i, true); }
      Matter.Engine.update(engine, 1000 / 60);
      place(); if (steps++ % 2 === 0 || queue.length) paint();
    });
    palm(root, -5.4, 2.6, 0.75, 4); palm(root, 5.4, 2.4, 0.85, 5);
    walker(root, V(3.9, 0, 3.1), V(-3.9, 0, 3.1), 0.6, 2);
    return {
      size: { w: 14.5, h: 13.5, y: 3.2 },
      anchors: { exp: V(XS[0], 6.4, z), prod: V(XS[1], 8.7, z), bsl: V(XS[2], 6.4, z), sav: V(XS[3], 8.7, z), seed: V(XS[4], 6.4, z), total: V(0, -0.9, DEPTH + 2.6) },
      focus: [{ x: 0, z: 1.05 }, { x: -1.2, z: 1.05 }, { x: 1.2, z: 1.05, az: -0.18 }, { x: 0, z: 0.95 }, { x: 1.6, z: 1.05, az: 0.2 }],
      update(v, instant) {
        const sum = SRC.reduce((a, k) => a + v[k], 0);
        const unit = sum / 25 <= MAX ? 25 : sum / 100 <= MAX ? 100 : 250;
        const want = SRC.map(k => Math.round(v[k] / unit));
        lit = v.lit;
        SRC.forEach((key, i) => {
          let have = live.filter(b => b.key === key).length + queue.filter(q => q.key === key).length;
          while (have > want[i]) {
            const q = queue.findIndex(item => item.key === key);
            if (q >= 0) queue.splice(q, 1);
            else {
              const top = live.filter(b => b.key === key).sort((a, b) => a.body.position.y - b.body.position.y)[0];
              Matter.Composite.remove(engine.world, top.body); live.splice(live.indexOf(top), 1);
              live.forEach(b => Matter.Sleeping.set(b.body, false));
            }
            have--;
          }
          for (; have < want[i]; have++) queue.push({ key, i });
        });
        if (still) { for (const q of queue.splice(0)) spawn(q.key, q.i, false); for (let n = 0; n < 500; n++) Matter.Engine.update(engine, 1000 / 60); }
        place(); paint();
        return unit;
      },
      repaint: paint,
    };
  }

  /* ── Station 3 · Fund test: one hundred drums, one for each future in a hundred ── */
  function test(root) {
    const d = drawing(), GAP = 0.9, R = 0.34, HD = 0.95;
    plinth(d, 11.4, 11);
    const at = i => ({ x: (i % 10 - 4.5) * GAP, z: (Math.floor(i / 10) - 4.5) * GAP });
    for (let i = 0; i < 100; i++) {
      const { x, z } = at(i);
      d.ring(R, x, 0.02, z, 20); d.ring(R, x, HD, z, 20);
    }
    d.box(4, 2.6, 0.3, 0, 0, -6.1);
    d.bake(root, M.faint);
    for (let i = 0; i < 100; i++) { const { x, z } = at(i); sides(root, x, z, R, 0.02, HD, M.faint); }
    for (const x of [-1.35, -0.45, 0.45, 1.35]) pane(root, x, 1.65, -5.92, 0.6, 0.7);
    pool(root, 0, -5.2, 1.8, 0.45);
    lamp(root, -5.3, 4.6); lamp(root, 5.3, 4.6); lamp(root, -5.3, -2.2); lamp(root, 5.3, -2.2);
    const geometry = new T.CylinderGeometry(R * 0.82, R * 0.82, 1, 18); geometry.translate(0, 0.5, 0);
    const fill = new T.InstancedMesh(geometry, new T.MeshBasicMaterial({ color: '#ffffff' }), 100);
    fill.frustumCulled = false; root.add(fill);
    const levels = Array.from({ length: 100 }, () => ({ h: 0.001 }));
    let state = Array(100).fill('na');
    const target = fatLines([0, 0, 0, 1, 0, 0], fat('ink', 2.4, { dashed: true, dashSize: 0.26, gapSize: 0.16 }));
    root.add(target);
    const m4 = new T.Matrix4(), tint = new T.Color(), q = new T.Quaternion(), one = V(1, 1, 1), pos = V(0, 0, 0), size = V(1, 1, 1);
    const paint = () => {
      const t = performance.now() / 1000;
      for (let i = 0; i < 100; i++) {
        const { x, z } = at(i);
        pos.set(x, 0.03, z); size.set(1, levels[i].h + (ambient && state[i] === 'good' ? Math.sin(t * 2 + i * 0.6) * 0.025 : 0), 1);
        fill.setMatrixAt(i, m4.compose(pos, q, size));
        fill.setColorAt(i, tint.set(hex(state[i] === 'good' ? 'good' : state[i] === 'bad' ? 'bad' : 'faint')));
      }
      fill.instanceMatrix.needsUpdate = true; fill.instanceColor.needsUpdate = true;
    };
    paint();
    tickers.push(() => { if (active === 'obj3' || active === 'home') paint(); });
    palm(root, -5, -4.8, 1, 6); palm(root, 5, -4.8, 0.85, 7); palm(root, 5.1, 3.9, 0.7, 8);
    walker(root, V(-5.3, 0, 5), V(4.6, 0, 5), 0.6, 3);
    let lastKey = '';
    return {
      size: { w: 16, h: 11.5, y: 1.3 },
      anchors: { sol: V(-3.2, 4.4, -4.5), s6: V(3.4, 4.4, -4.5) },
      focus: [{ x: 0, z: 1 }, { x: 0, z: 1.04, az: -0.15 }, { x: 0, z: 1.04, az: 0.16 }, { x: 0, z: 1.08 }, { x: 0, z: 1 }, { x: 0, z: 1.02, el: 0.14 }, { x: 0, z: 1 }],
      update(v, instant) {
        const full = v.tested ? Math.floor(v.solvency * 100 + 1e-9) : 0;
        state = Array.from({ length: 100 }, (_, i) => (!v.tested ? 'na' : i < full ? 'good' : 'bad'));
        const key = `${v.tested}|${full}|${v.name}`;
        levels.forEach((l, i) => {
          const h = !v.tested ? 0.001 : i < full ? HD * 0.86 : 0.14;
          if (instant || still) { gsap.killTweensOf(l); l.h = h; }
          else if (key !== lastKey) gsap.fromTo(l, { h: 0.001 }, { h, duration: 0.55, delay: (i % 10 + Math.floor(i / 10)) * 0.04, ease: 'back.out(1.6)', overwrite: true });
          else gsap.to(l, { h, duration: 0.4, overwrite: 'auto' });
        });
        lastKey = key;
        const n = Math.round(v.target * 100), row = Math.floor(n / 10), col = n % 10, y = HD + 0.25;
        const edgeX = c => (c - 5) * GAP, edgeZ = r => (r - 5) * GAP;
        const pts = [edgeX(col), y, edgeZ(row), edgeX(10), y, edgeZ(row)];
        if (col) pts.push(edgeX(col), y, edgeZ(row), edgeX(col), y, edgeZ(row + 1), edgeX(0), y, edgeZ(row + 1), edgeX(col), y, edgeZ(row + 1));
        target.geometry.setPositions(pts); target.computeLineDistances();
        paint();
      },
      repaint: paint,
    };
  }

  /* ── Station 4 · Mandate rule: three gates on the pipe, then the tank ── */
  function rule(root) {
    const d = drawing(), GX = [-4.6, -1.6, 1.4];
    plinth(d, 14, 6.4);
    for (const z of [-0.28, 0.28]) d.line([-6.8, 0.5, z], [3.9, 0.5, z]);
    for (let x = -6.4; x < 3.8; x += 1.5) d.box(0.18, 0.5, 0.9, x, 0, 0);
    for (const x of GX) {
      for (const z of [-1.15, 1.15]) d.box(0.34, 3.2, 0.34, x, 0, z);
      d.box(0.34, 0.34, 2.64, x, 3.2, 0);
    }
    const TX = 5.4, TR = 1.2, TH = 4.6;
    d.cyl(TR + 0.2, 0.3, TX, 0, 0); d.ring(TR, TX, TH + 0.3, 0); d.ring(TR, TX, 0.3 + TH * 0.2, 0); d.ring(TR, TX, 0.3 + TH * 0.3, 0);
    d.bake(root);
    sides(root, TX, 0, TR, 0.3, TH + 0.3);
    const fuel = liquid(root, TX, 0, TR * 0.95, M.oilSoft); fuel.position.y = 0.3;
    const rest = liquid(root, TX, 0, TR * 0.95, M.dieselSoft);
    const gates = GX.map((x, i) => {
      const barrier = new T.Group(); barrier.position.set(x, 0, 0);
      const bd = drawing();
      bd.box(0.14, 1.7, 1.9, 0, 0, 0); for (let k = 1; k < 4; k++) bd.line([0.09, k * 0.42, -0.95], [0.09, k * 0.42, 0.95]);
      bd.bake(barrier);
      const lamp = new T.Mesh(new T.SphereGeometry(0.3, 20, 14), solid('faint')); lamp.material.userData.name = 'faint'; M[`lamp${i}`] = lamp.material;
      lamp.position.set(x, 3.85, 0);
      root.add(barrier, lamp);
      const beam = halo(root, x, 3.85, 0.35, 2.6, 0.8, '#ffffff', 0.1 + i * 0.18);
      lights.push(() => beam.material.color.copy(lamp.material.color));
      return { barrier, lamp };
    });
    house(root, 3.25, -2.2, { w: 1.6, h: 1.05, seed: 3 });
    lamp(root, -6.4, 2.7); lamp(root, -3.1, -2.4); lamp(root, 3.6, 2.7);
    pool(root, TX, TR + 0.6, 1.7, 0.35);
    const drops = new T.InstancedMesh(new T.SphereGeometry(0.19, 12, 8), M.oil, 26); drops.frustumCulled = false; root.add(drops);
    const flow = { end: 3.9 }, m4 = new T.Matrix4();
    tickers.push(t => {
      if (active !== 'obj4' && active !== 'home') return;
      const span = flow.end + 6.8;
      for (let i = 0; i < 26; i++) {
        const u = ((t * 1.7 + i * 0.42) % 10.92);
        const x = -6.8 + u;
        const s = x > flow.end ? 0.001 : 1;
        m4.makeScale(s, s, s).setPosition(Math.min(x, -6.8 + span), 0.5, 0);
        drops.setMatrixAt(i, m4);
      }
      drops.instanceMatrix.needsUpdate = true;
    });
    palm(root, -6.4, -2.4, 0.9, 9); palm(root, 0, -2.5, 0.75, 10); palm(root, 6.4, -2.2, 0.95, 11);
    walker(root, V(-5.6, 0, 2.4), V(3, 0, 2.4), 0.55, 4);
    return {
      size: { w: 16, h: 9.5, y: 2.3 },
      anchors: { gap: V(GX[0], 4.9, 0), fund: V(GX[1], 4.9, 0), auth: V(GX[2], 4.9, 0), mandate: V(TX, TH + 1.4, 0) },
      focus: [{ x: -2.4, z: 1.18, az: -0.14 }, { x: -0.8, z: 1.18 }, { x: 0.8, z: 1.18, az: 0.14 }, { x: 0, z: 1 }, { x: 0, z: 0.98, el: 0.12 }, { x: 1.4, z: 1.06 }],
      update(v, instant) {
        const pass = [v.gapPass, v.fundPass, v.auth];
        pass.forEach((ok, i) => {
          const { barrier, lamp } = gates[i];
          lamp.material.userData.name = ok ? 'good' : 'bad'; lamp.material.color.set(hex(lamp.material.userData.name));
          rise(barrier.position, 'y', ok ? 1.75 : 0, instant, { ease: 'back.out(1.4)', duration: 1.1 });
        });
        const blocked = pass.indexOf(false);
        flow.end = blocked < 0 ? 3.9 : GX[blocked] - 0.2;
        const share = v.mandate / 100;
        rise(fuel.scale, 'y', TH * share, instant);
        rest.position.y = 0.3 + TH * share; rise(rest.scale, 'y', TH * (1 - share), instant);
      },
    };
  }

  /* ── Station 5 · Decision: one litre of fuel, the pump and the tanker ── */
  function decision(root) {
    const d = drawing(), R = 1.6, HL = 6.6;
    plinth(d, 12, 9);
    d.cyl(R + 0.35, 0.4, -0.8, 0, 0); d.cyl(R + 0.18, 0.22, -0.8, HL + 0.4, 0);
    d.ring(R, -0.8, 0.4 + HL * 0.2, 0); d.ring(R, -0.8, 0.4 + HL * 0.3, 0);
    for (let k = 1; k < 10; k++) d.line([-0.8 - 0.35, 0.4 + HL * k / 10, R], [-0.8 + (k === 5 ? 0.35 : 0), 0.4 + HL * k / 10, R]);
    d.box(1.5, 3, 1, 2.9, 0, -0.6); d.box(1.1, 0.7, 0.1, 2.9, 1.9, -0.06); d.box(1.7, 0.2, 1.2, 2.9, 3, -0.6);
    const hose = [[3.65, 2.1, -0.4], [4.2, 1.9, 0], [4.35, 1.1, 0.4], [4, 0.7, 0.8], [3.5, 1, 0.9], [3.4, 1.7, 0.6]];
    d.line(...hose); d.line(...hose.map(p => [p[0] + 0.14, p[1], p[2]]));
    d.box(0.28, 0.5, 0.2, 3.45, 1.7, 0.55);
    const road = (rx, rz) => Array.from({ length: 73 }, (_, i) => { const a = i / 72 * Math.PI * 2; return [Math.cos(a) * rx, 0.02, Math.sin(a) * rz]; });
    d.line(...road(5.3, 3.9)); d.line(...road(4.5, 3.1));
    d.bake(root);
    sides(root, -0.8, 0, R, 0.4, HL + 0.4);
    const fuel = liquid(root, -0.8, 0, R * 0.95, M.oilSoft); fuel.position.y = 0.4;
    const rest = liquid(root, -0.8, 0, R * 0.95, M.dieselSoft);
    const bubbles = new T.InstancedMesh(new T.SphereGeometry(0.07, 8, 6), solid('paper'), 22); bubbles.frustumCulled = false; bubbles.material.userData.name = 'paper'; M.bubble = bubbles.material; root.add(bubbles);
    const share = { v: 0.2 }, m4 = new T.Matrix4();
    const truck = new T.Group(); const td = drawing();
    td.box(0.55, 0.62, 0.7, 0.85, 0.2, 0); td.add(new T.CylinderGeometry(0.36, 0.36, 1.35, 20), -0.15, 0.62, 0, { rz: Math.PI / 2 }); td.box(1.95, 0.14, 0.66, 0.1, 0.18, 0);
    for (const x of [-0.65, -0.15, 0.85]) for (const z of [-0.36, 0.36]) td.add(new T.CylinderGeometry(0.19, 0.19, 0.12, 14), x, 0.19, z, { rx: Math.PI / 2 });
    td.bake(truck); root.add(truck);
    // Headlights, red tail light and the beam on the road.
    for (const z of [-0.24, 0.24]) halo(truck, 1.18, 0.45, z, 0.7, 1, '#ffe9a8', 0.15);
    halo(truck, -1.0, 0.5, 0, 0.55, 0.9, '#ff5a45', 0.15);
    pool(truck, 1.95, 0, 0.95, 0.75, 0.15);
    house(root, -3.25, -1.45, { w: 1.4, h: 1.05, seed: 4 });
    pane(root, 2.9, 2.25, 0.02, 0.9, 0.5, { bars: false, glow: 0.6, turn: 0.2 });
    halo(root, 2.9, 2.9, 0.2, 2.8, 0.6, AMBER, 0.2); pool(root, 2.9, 0.7, 1.5, 0.55, 0.2);
    halo(root, -0.8, 2.4, -R - 0.3, 8.5, 0.32);
    lamp(root, -5.6, 0.4); lamp(root, 5.6, 0.4);
    tickers.push(t => {
      const a = t * 0.36;
      truck.position.set(Math.cos(a) * 4.9, 0.02, Math.sin(a) * 3.5);
      truck.rotation.y = Math.atan2(-Math.cos(a) * 3.5, -Math.sin(a) * 4.9);
      for (let i = 0; i < 22; i++) {
        const u = (t * 0.22 + i / 22) % 1;
        m4.makeTranslation(-0.8 + Math.cos(i * 2.4) * R * 0.6, 0.45 + u * HL * share.v, Math.sin(i * 2.4) * R * 0.6);
        bubbles.setMatrixAt(i, m4);
      }
      bubbles.instanceMatrix.needsUpdate = true;
    });
    const lamps = [0, 1, 2].map(i => {
      const lamp = new T.Mesh(new T.SphereGeometry(0.2, 16, 12), solid('faint')); lamp.material.userData.name = 'faint'; M[`decLamp${i}`] = lamp.material;
      lamp.position.set(2.45 + i * 0.45, 3.45, -0.6); root.add(lamp);
      const beam = halo(root, lamp.position.x, 3.45, -0.35, 1.1, 0.8, '#ffffff', 0.25 + i * 0.1);
      lights.push(() => beam.material.color.copy(lamp.material.color));
      return lamp;
    });
    palm(root, -5.4, -3.2, 1.1, 12); palm(root, 5.4, -3.2, 0.9, 13); palm(root, -5.6, 2.6, 0.7, 14);
    walker(root, V(1.2, 0, 1.9), V(3.2, 0, 1.9), 0.4, 5);
    return {
      size: { w: 14, h: 11.8, y: 3 },
      anchors: { mandate: V(-0.8, HL + 1.7, 0), checks: V(3.4, 4.6, -0.6) },
      focus: [{ x: 0, z: 1 }, { x: -1, z: 1.08, az: -0.18 }, { x: 1.2, z: 1.08, az: 0.18 }, { x: -0.4, z: 1.04 }],
      update(v, instant) {
        const s = v.mandate / 100;
        rise(share, 'v', s, instant);
        rise(fuel.scale, 'y', HL * s, instant, { duration: 1.3 });
        rest.position.y = 0.4 + HL * s; rise(rest.scale, 'y', HL * (1 - s), instant, { duration: 1.3 });
        [v.gapPass, v.fundPass, v.auth].forEach((ok, i) => { lamps[i].material.userData.name = ok ? 'good' : 'bad'; lamps[i].material.color.set(hex(lamps[i].material.userData.name)); });
      },
    };
  }

  /* ── The site: five stations along one pipeline ── */
  const ORDER = ['obj1', 'obj2', 'obj3', 'obj4', 'decision'];
  const BUILD = { obj1: price, obj2: money, obj3: test, obj4: rule, decision };
  const HOME_AZ = 0.6, STEP = 16.5;
  function sitePosition(i) {
    const right = V(Math.cos(HOME_AZ), 0, -Math.sin(HOME_AZ)), near = V(Math.sin(HOME_AZ), 0, Math.cos(HOME_AZ));
    return right.multiplyScalar((i - 2) * STEP).addScaledVector(near, i % 2 ? -5 : 5);
  }
  function pipeline() {
    const main = [], flowPts = [];
    for (let i = 0; i < 4; i++) {
      const a = sitePosition(i), b = sitePosition(i + 1), mid = a.clone().add(b).multiplyScalar(0.5);
      const path = [a, V(mid.x, 0, a.z), V(mid.x, 0, b.z), b];
      for (let k = 0; k < 3; k++) {
        const p = path[k], q = path[k + 1];
        flowPts.push(p.x, -0.62, p.z, q.x, -0.62, q.z);
        for (const off of [-0.32, 0.32]) { const n = V(q.z - p.z, 0, p.x - q.x).normalize().multiplyScalar(off); main.push(p.x + n.x, -0.66, p.z + n.z, q.x + n.x, -0.66, q.z + n.z); }
      }
    }
    site = new T.Group(); scene.add(site);
    site.add(fatLines(main, M.faint));
    const flow = fatLines(flowPts, fat('oil', 4, { dashed: true, dashSize: 0.5, gapSize: 1.3 }));
    flow.computeLineDistances(); site.add(flow);
    tickers.push(t => { flow.material.dashOffset = -t * 1.6; });
  }

  /* ── Camera ── */
  let region = { x: 0, y: 0, w: 800, h: 600 };
  const stationStep = {};
  function goal(id, step = 0) {
    if (id === 'home' && homeScene < 4) {
      return { x: 0, y: 4, z: 0, az: HOME_AZ, el: 0.3, cx: region.x + region.w / 2, cy: region.y + region.h / 2, ppu: Math.min(region.w / 11, region.h / 10.5) };
    }
    if (id === 'home') {
      return { x: 0, y: 1.5, z: 0, az: HOME_AZ, el: 0.66, cx: region.x + region.w / 2, cy: region.y + region.h / 2, ppu: Math.min(region.w / 80, region.h / 24) };
    }
    const i = ORDER.indexOf(id), s = stations[id], f = s.focus[Math.min(step, s.focus.length - 1)] ?? {};
    const az = HOME_AZ + (i - 2) * 0.09 + (f.az ?? 0);
    const centre = sitePosition(i).add(V(Math.cos(az) * (f.x ?? 0), 0, -Math.sin(az) * (f.x ?? 0)));
    return { x: centre.x, y: s.size.y, z: centre.z, az, el: 0.56 + (f.el ?? 0), cx: region.x + region.w / 2, cy: region.y + region.h / 2, ppu: Math.min(region.w / s.size.w, region.h / s.size.h) * (f.z ?? 1) };
  }
  function fly(id, step, instant) {
    const to = goal(id, step);
    flight?.kill(); flight = null;
    if (instant || still) { Object.assign(view, to); settle(); moved(false); return; }
    const far = Math.hypot(to.x - view.x, to.z - view.z) > 6;
    const { ppu, az, ...rest } = to;
    if (far) moved(true);
    if (far && active !== 'home') showSite(true);
    flight = gsap.timeline({ onComplete: () => { flight = null; settle(); moved(false); } });
    const duration = id === 'home' ? 1.8 : far ? 1.7 : 0.9; // Home only pulls back and comes in: never in a hurry
    flight.to(view, { ...rest, duration, ease: 'power3.inOut' }, 0);
    // A long trip pulls back, turns, and comes in again.
    if (far) {
      flight.to(view, { ppu: Math.min(view.ppu, ppu) * 0.55, duration: duration * 0.45, ease: 'power2.out' }, 0)
        .to(view, { ppu, duration: duration * 0.55, ease: 'power3.inOut' }, duration * 0.45);
      flight.to(view, { az: az + 0.001, duration, ease: 'power2.inOut' }, 0);
    } else flight.to(view, { ppu, az, duration }, 0);
  }
  function applyCamera() {
    pointer.sx += (pointer.x - pointer.sx) * 0.05; pointer.sy += (pointer.y - pointer.sy) * 0.05;
    const az = view.az + (ambient ? pointer.sx * 0.09 : 0), el = view.el + (ambient ? pointer.sy * 0.05 : 0);
    const dir = V(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el));
    camera.position.set(view.x, view.y, view.z).addScaledVector(dir, 90);
    camera.lookAt(view.x, view.y, view.z);
    camera.left = -view.cx / view.ppu; camera.right = (W - view.cx) / view.ppu;
    camera.top = view.cy / view.ppu; camera.bottom = -(H - view.cy) / view.ppu;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    for (const s of silhouettes) s.g.rotation.y = az - s.base.rotation.y;
  }

  /* On Home the stations rise out of the ground one after another, and sink again on the way back. */
  let rising = null;
  function settleSite() {
    rising?.kill(); rising = null;
    for (const id of ORDER) { const scale = stations[id].root.scale; gsap.killTweensOf(scale); scale.y = 1; }
  }
  function raise() {
    rising = gsap.delayedCall(1, () => { // once the camera is most of the way out
      showSite(true);
      ORDER.forEach((id, i) => {
        gsap.fromTo(stations[id].root.scale, { y: 0.001 }, { y: 1, duration: 0.9, delay: i * 0.14, ease: 'back.out(1.3)' });
        penIn(id, 0, 1.6, i * 0.14);
      });
    });
  }
  function sink() {
    ORDER.forEach(id => gsap.to(stations[id].root.scale, { y: 0.001, duration: 0.3, ease: 'power2.out' })); // gone before the camera closes in
    rising = gsap.delayedCall(0.32, () => { settleSite(); showSite(false); });
  }

  // The Home show hides the plant until its last scene.
  function showSite(on, only) { for (const id of ORDER) stations[id].root.visible = on && (!only || only === id); if (site) site.visible = on && !only; }
  const settle = () => { if (active !== 'home') showSite(true, active); };

  /* ── The pen redraws a station as the camera arrives ── */
  function penIn(id, from = 0, duration = 1.4, delay = 0) {
    const s = stations[id];
    if (!s || still) return;
    s.root.traverse(o => {
      if (!o.userData.total) return;
      const geometry = o.geometry, total = o.userData.total, at = { p: from };
      geometry.instanceCount = Math.floor(total * from);
      gsap.to(at, { p: 1, duration, delay, ease: 'power2.inOut', onUpdate: () => { geometry.instanceCount = Math.floor(total * at.p); } });
    });
  }

  let last = 0, asleep = false;
  function frame(now) {
    if (asleep) return; // something else covers the whole screen
    const t = now / 1000;
    if (ambient) { for (const tick of tickers) tick(t); last = t; } else for (const tick of tickers) tick(last);
    applyCamera();
    for (const light of lights) light(t);
    renderer.render(scene, camera);
    api.onFrame();
  }

  const api = {
    ok: false,
    onFrame() {},
    onMove(fn) { moved = fn; },
    start(canvas) {
      try { renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' }); }
      catch (err) { console.warn(`3D is off: ${err.message}`); return false; }
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.6));
      scene = new T.Scene();
      camera = new T.OrthographicCamera(-1, 1, 1, -1, 1, 300);
      makeMaterials();
      glowMap = glowTexture();
      ORDER.forEach((id, i) => {
        const root = new T.Group();
        root.position.copy(sitePosition(i));
        root.rotation.y = HOME_AZ + (i - 2) * 0.09;
        scene.add(root);
        stations[id] = { root, ...BUILD[id](root) };
      });
      pipeline();
      api.kit = { fat, fatLines, solid, halo, pane, scene, V, hex, M, tick: fn => tickers.push(fn) };
      api.ok = true;
      renderer.compile(scene, camera); // the stations stay hidden until late on Home; compiling now spares a stall then
      showSite(homeScene === 4);
      api.resize();
      window.addEventListener('pointermove', e => { pointer.x = e.clientX / W - 0.5; pointer.y = e.clientY / H - 0.5; }, { passive: true });
      renderer.setAnimationLoop(frame);
      return true;
    },
    resize() {
      if (!api.ok) return;
      W = window.innerWidth; H = window.innerHeight;
      renderer.setSize(W, H, false);
      for (const m of lineMats) m.resolution.set(W, H);
    },
    setRegion(next, instant = false) {
      if (!api.ok) return;
      if (!instant && ['x', 'y', 'w', 'h'].every(k => Math.abs(region[k] - next[k]) < 2)) return;
      region = next;
      fly(active, stationStep[active] ?? 0, instant || still);
    },
    go(id, step = 0, { instant = false, redraw = true } = {}) {
      if (!api.ok) return;
      const changed = id !== active;
      if (!changed && stationStep[id] === step) return;
      if (changed) settleSite(); // a station left half-risen would stay that way on its own page
      active = id; stationStep[id] = step;
      if (changed) showSite(id !== 'home' || homeScene === 4);
      fly(id, step, instant);
      if (changed && redraw && id !== 'home' && !instant) penIn(id, 0.25, 1.3, 0.5);
    },
    homeAt(n, instant = false) {
      const was = homeScene;
      homeScene = n;
      if (!api.ok || active !== 'home') return;
      fly('home', 0, instant);
      const up = site.visible;
      settleSite();
      if (instant || still) showSite(n === 4);
      else if (n === 4) { showSite(false); raise(); }
      else if (was === 4 && up) sink();
      else showSite(false);
    },
    get homeScene() { return homeScene; },
    update(id, values, instant) { return api.ok ? stations[id]?.update(values, instant) : undefined; },
    anchors(id) { return stations[id]?.anchors; },
    overview: () => ORDER.map((id, i) => ({ id, at: sitePosition(i).add(V(0, -1.2, 0)) })),
    project(id, local) {
      const p = typeof local === 'function' ? local() : local;
      const world = id ? stations[id].root.localToWorld(p.clone()) : p.clone();
      world.project(camera);
      return { x: (world.x + 1) / 2 * W, y: (1 - world.y) / 2 * H };
    },
    setSky(next, instant) {
      sky = next;
      if (!api.ok) return;
      repaint(instant); stations.obj2.repaint(); stations.obj3.repaint();
      const k = next === 'night' ? 1 : 0;
      gsap.killTweensOf(night);
      if (instant || still) night.k = k; else gsap.to(night, { k, duration: 2.4, delay: k ? 0.35 : 0, ease: 'none' });
    },
    setAmbient(on) { ambient = on && !still; },
    sleep(on) { asleep = on; },
    get ambient() { return ambient; },
    get still() { return still; },
    wake() { still = false; ambient = true; },
    get flying() { return Boolean(flight); },
  };
  return api;
})();
