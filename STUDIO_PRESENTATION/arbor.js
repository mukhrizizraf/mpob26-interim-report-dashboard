/* ── The estate walk ──
   The opening of Home: a walk into an oil palm estate. Two sides of palm trunks with crowns of fronds that meet
   overhead, fruit bunches under the crowns, ferns on the trunks, undergrowth on the floor, strings of oil drops,
   fireflies and shafts of light. Scrolling walks deeper in (walk 0..1); at the end everything breaks into lights and
   the ink drawing takes over. It grew out of a "hanging canopy" hero brief the PI brought, redrawn for palm oil.
   Every picture is painted here, so nothing is loaded. */
const ARBOR = (() => {
  const T = LIBS;
  const rand = (() => { let s = 23; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
  const between = (a, b) => a + rand() * (b - a);
  const pick = list => list[Math.floor(rand() * list.length)];
  const TAU = Math.PI * 2, DEPTH = 56, WALK = 62, CELL = 256, SLICES = 8;
  const FRUIT = 0, FRUITLET = 1, DROP = 2, FLOWER = 3, FROND = 4, LEAF = 5, SPARK = 6, FAN = 7,
    CROWN = 8, TRUNK = 9, FERN = 10, GRASS = 11, DEAD = 12, RAY = 13, BOKEH = 14, HEAP = 15;
  /* How a picture behaves: leaves only hang there, things glow at night, sparks, shafts and discs are pure light. */
  const LEAFY = 0, THING = 1, FIRE = 2, SHAFT = 3, DISC = 4;

  /* ── The pictures: sixteen cells of 256 px, drawn around the centre of each cell ── */
  function fruitlet(g, x, y, w, h, turn = 0) {
    g.save(); g.translate(x, y); g.rotate(turn);
    const c = g.createLinearGradient(0, -h / 2, 0, h / 2);
    c.addColorStop(0, '#ffc23c'); c.addColorStop(0.34, '#f2761c'); c.addColorStop(0.66, '#c7391c'); c.addColorStop(1, '#4a1122');
    g.fillStyle = c; g.beginPath();
    g.moveTo(0, -h / 2);
    g.bezierCurveTo(w * 0.62, -h * 0.46, w * 0.58, h * 0.3, 0, h / 2);
    g.bezierCurveTo(-w * 0.58, h * 0.3, -w * 0.62, -h * 0.46, 0, -h / 2);
    g.fill();
    g.strokeStyle = 'rgba(70,14,26,.65)'; g.lineWidth = 2.2; g.stroke();
    g.fillStyle = 'rgba(255,240,200,.6)'; g.beginPath(); g.ellipse(-w * 0.17, -h * 0.13, w * 0.09, h * 0.19, 0.35, 0, TAU); g.fill();
    g.restore();
  }
  function leaflet(g, x, y, length, width, turn, from, to) {
    g.save(); g.translate(x, y); g.rotate(turn);
    const c = g.createLinearGradient(0, 0, 0, length);
    c.addColorStop(0, from); c.addColorStop(1, to);
    g.fillStyle = c; g.beginPath();
    g.moveTo(0, 0); g.quadraticCurveTo(width, length * 0.38, 0, length); g.quadraticCurveTo(-width * 0.55, length * 0.4, 0, 0);
    g.fill();
    g.strokeStyle = 'rgba(232,240,170,.45)'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(0, 4); g.quadraticCurveTo(width * 0.2, length * 0.45, 0, length * 0.94); g.stroke();
    g.restore();
  }
  // A leaflet laid along a direction, for fronds that are not hanging straight down.
  const blade = (g, x, y, dir, length, width, from, to) => leaflet(g, x, y, length, width, dir - Math.PI / 2, from, to);
  const GREENS = [['#9dbd45', '#1d5a37'], ['#86a83a', '#1f5f3c'], ['#a9c24e', '#2b6a35'], ['#789a35', '#14472f']];
  const soft = (g, r, stops) => {
    const c = g.createRadialGradient(0, 0, 0, 0, 0, r);
    for (const [at, colour] of stops) c.addColorStop(at, colour);
    g.fillStyle = c; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fill();
  };

  const PAINT = [];
  // A fresh fruit bunch: a tight oval of fruit with spines between, each fruit pointing outwards.
  PAINT[FRUIT] = g => {
    g.strokeStyle = '#6d4a1c'; g.lineWidth = 16; g.lineCap = 'round'; g.beginPath(); g.moveTo(0, -122); g.lineTo(0, -84); g.stroke();
    g.strokeStyle = '#8a5a24'; g.lineWidth = 3.5;
    for (let i = 0; i < 46; i++) {
      const a = i / 46 * TAU, far = between(1.08, 1.22);
      g.beginPath(); g.moveTo(Math.cos(a) * 62, 10 + Math.sin(a) * 82); g.lineTo(Math.cos(a) * 80 * far, 10 + Math.sin(a) * 100 * far); g.stroke();
    }
    g.fillStyle = '#5a1a18'; g.beginPath(); g.ellipse(0, 10, 72, 94, 0, 0, TAU); g.fill();
    // Spread evenly over the oval, painted from the top down so the lower fruit lies over the upper.
    const spots = Array.from({ length: 62 }, (_, i) => { const r = Math.sqrt((i + 0.5) / 62), a = i * 2.39996; return [Math.cos(a) * r * 70 + between(-3, 3), 10 + Math.sin(a) * r * 90 + between(-3, 3)]; }).sort((p, q) => p[1] - q[1]);
    for (const [x, y] of spots) fruitlet(g, x, y, between(23, 28), between(36, 44), Math.atan2(-x, y - 10 + 46) * 0.8);
  };
  PAINT[FRUITLET] = g => { g.strokeStyle = '#6d4a1c'; g.lineWidth = 6; g.beginPath(); g.moveTo(0, -118); g.lineTo(0, -86); g.stroke(); fruitlet(g, 0, 6, 136, 190); };
  // A drop of palm oil.
  PAINT[DROP] = g => {
    const c = g.createRadialGradient(-24, 18, 8, 0, 30, 100);
    c.addColorStop(0, '#fff3b0'); c.addColorStop(0.45, '#ffb31f'); c.addColorStop(1, '#b75b00');
    g.fillStyle = c; g.beginPath();
    g.moveTo(0, -112); g.bezierCurveTo(20, -66, 78, -12, 78, 34); g.bezierCurveTo(78, 82, 44, 112, 0, 112); g.bezierCurveTo(-44, 112, -78, 82, -78, 34); g.bezierCurveTo(-78, -12, -20, -66, 0, -112);
    g.fill();
    g.strokeStyle = 'rgba(120,58,0,.6)'; g.lineWidth = 3; g.stroke();
    g.fillStyle = 'rgba(255,255,255,.75)'; g.beginPath(); g.ellipse(-36, 34, 11, 27, 0.3, 0, TAU); g.fill();
  };
  // A spray of palm flowers.
  PAINT[FLOWER] = g => {
    for (let k = 0; k < 9; k++) {
      const x = (k - 4) * 17, end = 74 + between(-30, 30);
      g.strokeStyle = '#c9a85a'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, -112); g.quadraticCurveTo(x, -70, x * 1.3, end); g.stroke();
      for (let i = 2; i <= 12; i++) {
        const u = i / 12, m = 1 - u, px = 2 * m * u * x + u * u * x * 1.3, py = -m * m * 112 - 2 * m * u * 70 + u * u * end;
        g.fillStyle = i % 3 ? '#fff0bd' : '#ffd45c'; g.beginPath(); g.arc(px + between(-5, 5), py + between(-4, 4), between(4.5, 8), 0, TAU); g.fill();
      }
    }
  };
  // A hanging frond: a curved rib with many leaflets on both sides.
  PAINT[FROND] = g => {
    for (let i = 0; i < 22; i++) {
      const u = i / 22, x = Math.sin(u * 2.4) * 16, y = -116 + u * 208, len = 112 - u * 56;
      for (const side of [-1, 1]) { const [a, b] = pick(GREENS); leaflet(g, x, y, len, 13, side * -(1.05 - u * 0.66), a, b); }
    }
    g.strokeStyle = '#b8b35a'; g.lineWidth = 5; g.lineCap = 'round'; g.beginPath(); g.moveTo(0, -122); g.quadraticCurveTo(24, -20, 3, 108); g.stroke();
  };
  PAINT[LEAF] = g => leaflet(g, 0, -116, 232, 46, 0, '#9abb45', '#1c5a39');
  // A spark of warm light.
  PAINT[SPARK] = g => soft(g, 96, [[0, '#fffbe6'], [0.14, '#ffd66e'], [0.22, 'rgba(255,190,70,.35)'], [1, 'rgba(255,190,70,0)']]);
  // Leaflets hanging from one point.
  PAINT[FAN] = g => {
    for (let i = 0; i < 13; i++) { const [a, b] = pick(GREENS); leaflet(g, 0, -114, 150 + between(0, 80), 19, (i - 6) * 0.17 + between(-0.05, 0.05), a, b); }
  };
  // A crown frond: it starts at the left, arches up and droops to the right, with leaflets on both sides of the rib.
  PAINT[CROWN] = g => {
    const P0 = [-118, 22], P1 = [-30, -112], P2 = [70, -86], P3 = [116, 44];
    const at = u => {
      const m = 1 - u;
      const x = m * m * m * P0[0] + 3 * m * m * u * P1[0] + 3 * m * u * u * P2[0] + u * u * u * P3[0];
      const y = m * m * m * P0[1] + 3 * m * m * u * P1[1] + 3 * m * u * u * P2[1] + u * u * u * P3[1];
      const dx = 3 * m * m * (P1[0] - P0[0]) + 6 * m * u * (P2[0] - P1[0]) + 3 * u * u * (P3[0] - P2[0]);
      const dy = 3 * m * m * (P1[1] - P0[1]) + 6 * m * u * (P2[1] - P1[1]) + 3 * u * u * (P3[1] - P2[1]);
      return [x, y, Math.atan2(dy, dx)];
    };
    for (let i = 2; i < 54; i++) {
      const u = i / 55, [x, y, dir] = at(u), len = (30 + 64 * Math.sin(Math.PI * Math.min(1, u * 0.95))) * between(0.85, 1.1);
      for (const side of [-1, 1]) {
        const [a, b] = pick(GREENS);
        // Leaflets lean forward along the rib and hang down under their own weight.
        const a0 = dir + side * between(0.75, 1.15), sag = side > 0 ? 0.25 : -0.05;
        blade(g, x, y, a0 + sag, side > 0 ? len : len * 0.8, 7.5, a, b);
      }
    }
    g.strokeStyle = '#a9a24e'; g.lineCap = 'round';
    for (let i = 0; i < 30; i++) { const [x0, y0] = at(i / 30), [x1, y1] = at((i + 1) / 30); g.lineWidth = 7 - i * 0.19; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); }
  };
  // A trunk. It is stretched tall, so the old frond bases are painted flat.
  PAINT[TRUNK] = g => {
    const c = g.createLinearGradient(-52, 0, 52, 0);
    c.addColorStop(0, '#1d160f'); c.addColorStop(0.35, '#5d4a31'); c.addColorStop(0.62, '#7a6440'); c.addColorStop(1, '#231a10');
    g.fillStyle = c; g.beginPath();
    g.moveTo(-62, -128); g.lineTo(62, -128); g.bezierCurveTo(60, -40, 62, 50, 86, 128); g.lineTo(-86, 128); g.bezierCurveTo(-62, 50, -60, -40, -62, -128); g.fill();
    // The stubs of old cut fronds stick out, thickest under the crown.
    for (let row = 0; row < 26; row++) for (const side of [-1, 1]) {
      const y = -122 + row * 8 + between(-3, 3), out = between(10, 30) * (1 - row / 40);
      g.fillStyle = pick(['#4a3a24', '#62502f', '#35291a']);
      g.beginPath(); g.moveTo(side * 52, y + 4); g.lineTo(side * (60 + out), y - 5); g.lineTo(side * (58 + out * 0.6), y - 1); g.lineTo(side * 54, y - 3); g.fill();
    }
    for (let row = 0; row < 40; row++) {
      for (let k = -5; k <= 5; k++) {
        const y = -124 + row * 6.4 + (k & 1 ? 3.2 : 0), x = k * 13 + between(-2, 2);
        g.fillStyle = rand() < 0.5 ? 'rgba(20,14,8,.55)' : 'rgba(150,126,82,.5)';
        g.beginPath(); g.moveTo(x - 10, y); g.quadraticCurveTo(x, y - 3.4, x + 10, y); g.quadraticCurveTo(x, y + 2.4, x - 10, y); g.fill();
      }
    }
    // Moss in the cracks.
    for (let i = 0; i < 160; i++) { g.fillStyle = `rgba(${pick(['90,128,48', '122,150,52', '60,96,40'])},${between(0.25, 0.6)})`; g.beginPath(); g.ellipse(between(-44, 44), between(-124, 124), between(2, 7), between(0.8, 2), 0, 0, TAU); g.fill(); }
  };
  // A fern, the kind that grows on old trunks: fronds spread from one point near the bottom.
  PAINT[FERN] = g => {
    for (let k = 0; k < 11; k++) {
      const dir = -Math.PI / 2 + (k - 5) * 0.29 + between(-0.08, 0.08), len = between(120, 190);
      let x = 0, y = 70, d = dir;
      for (let i = 1; i <= 16; i++) {
        d += Math.sign(Math.cos(dir)) * 0.035 + (Math.cos(dir) >= 0 ? 0.01 : -0.01);
        const nx = x + Math.cos(d) * len / 16, ny = y + Math.sin(d) * len / 16;
        g.strokeStyle = '#6f8f34'; g.lineWidth = 2.6 - i * 0.12; g.beginPath(); g.moveTo(x, y); g.lineTo(nx, ny); g.stroke();
        const s = 17 * (1 - i / 18);
        for (const side of [-1, 1]) blade(g, nx, ny, d + side * 1.25, s + 4, 3.6, '#a6c653', '#2f6b34');
        x = nx; y = ny;
      }
    }
  };
  // A tuft of grass and young palm leaves.
  PAINT[GRASS] = g => {
    for (let i = 0; i < 60; i++) {
      const x = between(-46, 46), h = between(70, 215), lean = between(-70, 70) + x * 0.6;
      g.strokeStyle = pick(['#6f9636', '#8fae40', '#4d7a32', '#a3b94c']); g.lineWidth = between(2.5, 6); g.lineCap = 'round';
      g.beginPath(); g.moveTo(x * 0.55, 118); g.quadraticCurveTo(x, 118 - h * 0.7, x + lean * 0.6, 118 - h + Math.abs(lean) * 0.35); g.stroke();
    }
  };
  // The dry fronds that hang under a crown.
  PAINT[DEAD] = g => {
    g.strokeStyle = '#8a6a3a'; g.lineWidth = 5; g.beginPath(); g.moveTo(0, -124); g.quadraticCurveTo(14, -30, -4, 112); g.stroke();
    for (let i = 0; i < 17; i++) {
      const u = i / 17, x = Math.sin(u * 3) * 9, y = -112 + u * 212;
      for (const side of [-1, 1]) if (rand() < 0.86) leaflet(g, x, y, between(34, 96) * (1 - u * 0.45), 8, side * between(0.1, 0.62), '#b58c4a', '#5d4220');
    }
  };
  // A shaft of light.
  PAINT[RAY] = g => {
    const c = g.createLinearGradient(-64, 0, 64, 0);
    c.addColorStop(0, 'rgba(255,236,180,0)'); c.addColorStop(0.5, 'rgba(255,236,180,1)'); c.addColorStop(1, 'rgba(255,236,180,0)');
    g.fillStyle = c; g.beginPath(); g.moveTo(-24, -128); g.lineTo(24, -128); g.lineTo(64, 128); g.lineTo(-64, 128); g.fill();
    const fade = g.createLinearGradient(0, -128, 0, 128);
    fade.addColorStop(0, 'rgba(0,0,0,.15)'); fade.addColorStop(0.3, 'rgba(0,0,0,0)'); fade.addColorStop(1, 'rgba(0,0,0,1)');
    g.globalCompositeOperation = 'destination-out'; g.fillStyle = fade; g.fillRect(-70, -128, 140, 256); g.globalCompositeOperation = 'source-over';
  };
  // An out-of-focus light close to the lens.
  PAINT[BOKEH] = g => soft(g, 112, [[0, 'rgba(255,255,255,.55)'], [0.72, 'rgba(255,255,255,.62)'], [0.86, 'rgba(255,255,255,.9)'], [1, 'rgba(255,255,255,0)']]);
  // A heap of cut fronds between the rows, with loose fruit on it.
  PAINT[HEAP] = g => {
    for (let i = 0; i < 110; i++) {
      const x = between(-86, 86), y = between(46, 108) - (1 - Math.abs(x) / 96) * between(0, 62);
      blade(g, x, y, between(-0.45, 0.45) + (rand() < 0.5 ? 0 : Math.PI), between(40, 78), 7, pick(['#9a7a3c', '#7c8f35', '#b28d48']), pick(['#3d5426', '#5d4220', '#24462c']));
    }
    for (let i = 0; i < 14; i++) fruitlet(g, between(-80, 80), between(86, 112), between(13, 18), between(20, 27), between(-1.4, 1.4));
  };
  function paintAtlas() {
    const c = document.createElement('canvas'); c.width = c.height = CELL * 4;
    const g = c.getContext('2d');
    PAINT.forEach((paint, i) => {
      g.save(); g.beginPath(); g.rect((i % 4) * CELL + 2, Math.floor(i / 4) * CELL + 2, CELL - 4, CELL - 4); g.clip();
      g.translate(128 + (i % 4) * CELL, 128 + Math.floor(i / 4) * CELL); paint(g); g.restore();
    });
    return c;
  }

  /* ── Where everything stands: x across, y up, z along the walk ──
     Each piece: the point it hangs or stands on (at), its picture, its own turn and sway, how wide and tall it is,
     and where on the picture that point is (anchor, -1..1, y up). */
  function plant(rich) {
    const list = [];
    const put = (x, y, z, size, cell, { kind = LEAFY, turn = 0, sway = 0, w = 1, h = 1, ax = 0, ay = 0, row = false } = {}) =>
      list.push([x, y, z, size, cell + 16 * (kind + (row ? 8 : 0)), turn, rand(), sway, w, h, ax, ay]);
    const many = n => Math.round(n * rich);
    const FLOOR = -4.3;

    // The rows of palms: two close to the path, then more behind them, so the estate has no edge.
    for (const [x, gap, offset, fronds] of [[5.6, 8, 0, 13], [12.5, 8, 4, 11], [20, 9.34, 1.5, 8], [29, 9.34, 6, 7], [40, 14, 3, 6]]) {
      for (const side of [-1, 1]) {
        for (let z = offset; z < DEPTH; z += gap) {
          const px = side * (x + between(-0.6, 0.6)), pz = (z + between(-0.7, 0.7) + DEPTH) % DEPTH, top = between(2.7, 4.3), girth = between(0.85, 1.12);
          put(px, FLOOR - 0.2, pz, 1, TRUNK, { w: 1.15 * girth, h: (top - FLOOR) / 2 + 0.3, ay: -1, row: true });
          // The crown: long fronds arching out to both sides, higher ones steeper.
          for (let i = 0; i < fronds; i++) {
            const lift = between(-0.25, 1.15), left = i % 2 === 0, len = between(2.4, 3.9);
            put(px + between(-0.25, 0.25), top + between(-0.35, 0.3), (pz + between(-0.45, 0.45) + DEPTH) % DEPTH, len, CROWN,
              { turn: left ? -lift : lift, sway: 0.035, w: left ? -1 : 1, h: between(0.75, 1), ax: -0.92, ay: -0.17, row: true });
          }
          for (let i = 0, n = Math.floor(between(2, 4.6)); i < n; i++)
            put(px + between(-0.95, 0.95), top + between(-0.5, 0.15), (pz - between(0.05, 0.3) + DEPTH) % DEPTH, between(0.5, 0.82), FRUIT, { kind: THING, ay: 0.9, sway: 0.03, turn: between(-0.25, 0.25), row: true });
          for (let i = 0; i < 3; i++) if (rand() < 0.7) put(px + between(-0.8, 0.8), top + between(-0.3, 0), (pz + between(-0.2, 0.3) + DEPTH) % DEPTH, between(0.9, 1.5), DEAD, { ay: 0.95, turn: between(-0.55, 0.55), sway: 0.04, w: 0.75, row: true });
          if (x < 14) for (let i = 0; i < 3; i++) put(px - side * between(0.1, 0.55) + between(-0.3, 0.3), between(FLOOR + 1, top - 0.8), (pz - 0.12 + DEPTH) % DEPTH, between(0.55, 1.0), FERN, { ay: -0.5, turn: between(-0.7, 0.7), sway: 0.02, row: true });
          put(px + between(-0.6, 0.6), FLOOR - 0.15, (pz - 0.2 + DEPTH) % DEPTH, between(1, 1.7), rand() < 0.5 ? FERN : GRASS, { ay: -0.75, sway: 0.03, turn: between(-0.14, 0.14), row: true });
        }
      }
    }
    // Young growth, cut fronds and grass on the floor. The path in the middle stays low.
    for (let i = 0; i < many(1150); i++) {
      const x = between(-24, 24) * (rand() < 0.5 ? 1 : 0.55), path = Math.abs(x) < 2.6;
      const cell = path ? GRASS : rand() < 0.62 ? GRASS : rand() < 0.6 ? FERN : HEAP;
      put(x, FLOOR + between(-0.25, 0.2), rand() * DEPTH, path ? between(0.18, 0.42) : between(0.45, 1.25), cell, { ay: -0.9, sway: cell === HEAP ? 0 : 0.045, turn: between(-0.14, 0.14), w: rand() < 0.5 ? -1 : 1 });
    }
    for (let i = 0; i < many(260); i++) put(between(-4.5, 4.5), FLOOR + between(-0.1, 0.12), rand() * DEPTH, between(0.09, 0.17), FRUITLET, { kind: THING, turn: between(-2.4, 2.4) });
    // The roof: leaves and fronds overhead, out to the far sides.
    for (let i = 0; i < many(1500); i++) {
      const x = between(-30, 30) * (rand() < 0.45 ? 0.4 : 1), cell = rand() < 0.45 ? LEAF : rand() < 0.55 ? FAN : FROND;
      put(x, between(5, 9.5) + Math.abs(x) * 0.09, rand() * DEPTH, between(0.55, 1.2) * (cell === FROND ? 1.7 : 1.1), cell, { ay: 0.9, turn: between(-1.25, 1.25), sway: 0.07 });
    }
    // Strings of oil drops and flower sprays hang from the roof like lanterns.
    for (let i = 0; i < many(120); i++) {
      const side = rand() < 0.5 ? -1 : 1, x = side * between(3, 11), y = between(3.3, 6.2), z = rand() * DEPTH;
      if (rand() < 0.72) {
        for (let k = 0, n = Math.floor(between(4, 10)); k < n; k++) {
          const s = 0.26 - (k / n) * 0.13;
          put(x, y, z, s, DROP, { kind: THING, ay: 0.9 + (k * 0.44) / s, sway: 0.075 });
        }
      } else put(x, y, z, between(0.6, 0.95), FLOWER, { kind: THING, ay: 0.9, sway: 0.1 });
    }
    // Fireflies (pollen in the sun by day).
    for (let i = 0; i < many(900); i++) put(between(-16, 16) * (rand() < 0.6 ? 0.55 : 1), between(FLOOR + 0.3, 5.5), rand() * DEPTH, between(0.04, 0.14), SPARK, { kind: FIRE });
    // Shafts of light falling through the gaps.
    for (let i = 0; i < many(16); i++) put(between(-11, 11), between(6.5, 8.5), rand() * DEPTH, 1, RAY, { kind: SHAFT, ay: 1, turn: between(0.18, 0.5), w: between(0.55, 1.5), h: between(5.5, 7.5) });
    // Soft discs near the lens.
    for (let i = 0; i < many(70); i++) put((rand() < 0.5 ? -1 : 1) * between(1.5, 9), between(-3, 4.5), rand() * DEPTH, between(0.1, 0.34), BOKEH, { kind: DISC });
    // A mixed order, so that drawing fewer of them thins the whole estate evenly.
    for (let i = list.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [list[i], list[j]] = [list[j], list[i]]; }
    return list;
  }
  // The walk is cut into slices of depth. Drawn near to far, the graphics chip skips what a nearer piece already covers.
  function slices(list) {
    return Array.from({ length: SLICES }, (_, k) => {
      const part = list.filter(p => Math.min(SLICES - 1, Math.floor(p[2] / (DEPTH / SLICES))) === k);
      const data = { at: new Float32Array(part.length * 4), look: new Float32Array(part.length * 4), form: new Float32Array(part.length * 4), n: part.length };
      part.forEach((p, i) => { data.at.set(p.slice(0, 4), i * 4); data.look.set(p.slice(4, 8), i * 4); data.form.set(p.slice(8), i * 4); });
      return data;
    });
  }

  /* ── The shader: it places each picture on the screen itself ── */
  const VERTEX = `
    attribute vec4 at; attribute vec4 look; attribute vec4 form;
    uniform float uTime, uTravel, uAspect, uBurst, uGrow, uPass, uNight; uniform vec2 uMouse;
    varying vec2 vUv; varying vec2 vLocal; varying float vKind, vFog, vLit, vSeed, vBurst, vHigh, vMid;
    float hash(float n) { return fract(sin(n) * 43758.5453); }
    void main() {
      float code = floor(look.x / 16.0 + 0.01), inRow = step(7.5, code), kind = code - 8.0 * inRow;
      float cell = look.x - code * 16.0, seed = look.z;
      float depth = mod(at.z - uTravel, ${DEPTH}.0) + 2.0;
      float focal = 2.05, wide = clamp(uAspect / 1.7, 0.42, 1.15);
      // Which pieces belong to this pass: 0 draws the pictures, 1 the light they give off.
      bool light = kind > 1.5;
      bool use = uPass < 0.5 ? (!light) : (light || kind > 0.5);
      float turn = look.y + sin(uTime * (0.45 + seed * 0.9) + seed * 30.0) * look.w;
      vec2 c = (position.xy * 2.0 - form.zw) * form.xy;
      vec2 r = mat2(cos(turn), sin(turn), -sin(turn), cos(turn)) * c;
      vec2 middle = -form.zw * form.xy;
      middle = mat2(cos(turn), sin(turn), -sin(turn), cos(turn)) * middle;
      float size = min(at.w * focal / depth, 1.05); // a piece passing close stops growing, or it would fill the screen
      vec2 base = vec2(at.x * wide * focal / (uAspect * depth), at.y * focal / depth + 0.04);
      vec2 p = base + middle * size / vec2(uAspect, 1.0);
      if (kind > 1.5 && kind < 2.5) {
        // Fireflies wander.
        base += vec2(sin(uTime * 0.6 + seed * 50.0), cos(uTime * 0.5 + seed * 31.0)) * 0.018 / depth * 6.0;
        p = base;
      }
      // The pointer parts what is near it.
      vec2 away = (p - uMouse) * vec2(uAspect, 1.0);
      float near = exp(-dot(away, away) * 14.0);
      vec2 shove = normalize(away + 1e-4) * near * 0.07 / vec2(uAspect, 1.0) * smoothstep(30.0, 6.0, depth);
      // Close pieces stay clear of the words in the middle; far ones fill it, which gives the walk its depth.
      float open = smoothstep(0.34, 0.8, length(p * vec2(0.95, 1.2)));
      float clearing = mix(1.0, open, 1.0 - smoothstep(9.0, 24.0, depth));
      size *= mix(clearing, 1.0, inRow) * smoothstep(1.3, 3.2, depth) * smoothstep(${DEPTH + 2}.0, ${DEPTH - 14}.0, depth) * uGrow;
      if (kind > 2.5 && kind < 3.5) size *= smoothstep(8.0, 17.0, depth);
      vec2 v = base + shove + r * size / vec2(uAspect, 1.0);
      // Scattered: every piece flies to its own place and becomes a small light.
      float b = uBurst * uBurst * (3.0 - 2.0 * uBurst);
      if (b > 0.0) {
        vec2 far = vec2(hash(seed * 91.7), hash(seed * 47.3)) * 2.1 - 1.05;
        far += 0.025 * vec2(sin(uTime * 0.7 + seed * 40.0), cos(uTime * 0.6 + seed * 23.0));
        vec2 small = (position.xy * 2.0) * (kind < 0.5 ? 0.0 : 0.006 + seed * seed * 0.024) / vec2(uAspect, 1.0);
        v = mix(v, far + small, b);
      }
      if (uPass > 0.5) {
        // The halo round a thing that glows is wider than the thing.
        float halo = kind < 1.5 ? 2.6 : 1.0;
        v = mix(base + shove + r * size * halo / vec2(uAspect, 1.0), v + (position.xy * 2.0) * mix(0.0, 0.035 * seed + 0.012, b) / vec2(uAspect, 1.0), b);
        if (kind < 1.5) v = mix(base + shove + middle * size / vec2(uAspect, 1.0) + (position.xy * 2.0) * size * halo * max(abs(form.x), 0.6) / vec2(uAspect, 1.0), v, b);
      }
      gl_Position = vec4(v, clamp(depth / ${DEPTH + 4}.0, 0.0, 1.0) * 2.0 - 1.0, 1.0);
      // Scattered, only some pieces stay as lights, and no shafts or discs.
      if (!use || (b > 0.3 && (kind > 2.5 || seed > mix(0.55, 0.9, uNight)))) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      vLocal = position.xy * 2.0;
      vUv = (vec2(mod(cell, 4.0), 3.0 - floor(cell / 4.0)) + position.xy + 0.5) / 4.0;
      vKind = kind; vSeed = seed; vBurst = b;
      vFog = smoothstep(7.0, ${DEPTH - 4}.0, depth);
      vLit = near * smoothstep(34.0, 8.0, depth);
      vHigh = clamp(v.y * 0.5 + 0.5, 0.0, 1.0);
      vMid = exp(-dot(v * vec2(uAspect * 0.8, 1.3), v * vec2(uAspect * 0.8, 1.3)) * 2.2);
    }`;
  const FRAGMENT = `
    uniform sampler2D uMap; uniform float uNight, uPass, uFade, uTime; uniform vec3 uFogDay, uFogNight;
    varying vec2 vUv; varying vec2 vLocal; varying float vKind, vFog, vLit, vSeed, vBurst, vHigh, vMid;
    void main() {
      vec3 gold = vec3(1.0, 0.72, 0.26), red = vec3(1.0, 0.42, 0.2), violet = vec3(0.56, 0.62, 1.0), leafGreen = vec3(0.47, 0.66, 0.2);
      if (uPass > 0.5) {
        float r2 = dot(vLocal, vLocal);
        vec3 tint = vSeed < 0.5 ? gold : vSeed < 0.82 ? red : mix(leafGreen, violet, uNight);
        if (vBurst > 0.001) { // drops of light: warm oil colours by day, with violet at night
          float lit = exp(-r2 * 6.0) + 0.35 * smoothstep(0.16, 0.05, r2);
          vec3 glint = uNight > 0.5 ? (vSeed < 0.45 ? gold : vSeed < 0.7 ? red : violet) : (vSeed < 0.3 ? vec3(0.98, 0.68, 0.12) : vSeed < 0.47 ? vec3(0.93, 0.45, 0.07) : vec3(0.45, 0.62, 0.18));
          gl_FragColor = vec4(glint, lit * vBurst * uFade * mix(0.85, 1.0, uNight));
          return;
        }
        if (vKind < 1.5) { // the glow round fruit, drops and flowers, at night and near the pointer
          gl_FragColor = vec4(mix(gold, red, step(0.75, vSeed)), exp(-r2 * 4.6) * (uNight * 0.3 + vLit * 0.45) * (1.0 - vFog * 0.75) * uFade);
          return;
        }
        if (vKind < 2.5) { // fireflies by night, pollen in the sun by day
          float blink = 0.55 + 0.45 * sin(uTime * (1.6 + vSeed * 2.4) + vSeed * 40.0);
          vec4 t = texture2D(uMap, vUv);
          vec3 colour = mix(vec3(0.86, 0.6, 0.12), vSeed < 0.82 ? vec3(1.0, 0.82, 0.42) : vec3(0.62, 1.0, 0.55), uNight);
          gl_FragColor = vec4(colour, t.a * mix(0.55, blink, uNight) * (1.0 - vFog * 0.45) * uFade);
          return;
        }
        if (vKind < 3.5) { // shafts of light
          float a = texture2D(uMap, vUv).a * (0.75 + 0.25 * sin(uTime * (0.35 + vSeed * 0.4) + vSeed * 20.0));
          gl_FragColor = vec4(mix(vec3(1.0, 0.86, 0.52), vec3(0.5, 0.72, 1.0), uNight * step(0.3, vSeed)), a * mix(0.2, 0.11, uNight) * (1.0 - vFog * 0.6) * uFade);
          return;
        }
        float disc = texture2D(uMap, vUv).a;
        gl_FragColor = vec4(mix(gold, tint, uNight), disc * mix(0.1, 0.17, uNight) * (1.0 - vFog) * uFade);
        return;
      }
      vec4 t = texture2D(uMap, vUv);
      if (t.a < mix(0.5, 0.24, vFog) || vBurst > 0.6) discard;
      bool thing = vKind > 0.5;
      // Day: sun from above. Night: deep leaves with a cool moon above and a warm lamp far down the path.
      vec3 day = thing ? t.rgb : t.rgb * mix(vec3(0.7, 0.82, 0.7), vec3(1.16, 1.12, 0.86), vHigh);
      vec3 night = thing ? t.rgb * vec3(1.1, 0.98, 0.88)
        : t.rgb * mix(vec3(0.12, 0.25, 0.24), vec3(0.3, 0.52, 0.64), vHigh * vHigh) + vec3(0.2, 0.11, 0.015) * vMid;
      vec3 colour = mix(day, night, uNight);
      colour += vLit * mix(vec3(0.1, 0.08, 0.0), vec3(0.34, 0.22, 0.04), uNight);
      vec3 fog = mix(uFogDay, uFogNight, uNight) + vMid * mix(vec3(0.02, 0.0, -0.05), vec3(0.2, 0.11, 0.01), uNight);
      colour = mix(colour, fog, vFog * (thing ? 0.62 : 0.9));
      gl_FragColor = vec4(colour, uFade);
    }`;

  /* ── Falling fruit, drops and leaves, in front of everything ── */
  function makeFalling(canvas, atlas) {
    const g = canvas.getContext('2d');
    const kinds = [FRUITLET, DROP, FRUITLET, LEAF, DROP, FLOWER, LEAF], blurs = [0, 1.5, 4, 8];
    const sprites = kinds.map(cell => blurs.map(blur => {
      const c = document.createElement('canvas'); c.width = c.height = 104;
      const p = c.getContext('2d'); p.filter = blur ? `blur(${blur}px)` : 'none';
      p.drawImage(atlas, (cell % 4) * CELL, Math.floor(cell / 4) * CELL, CELL, CELL, 20, 20, 64, 64);
      return c;
    }));
    let W = 1, H = 1, list = [], gust = 0, px = 0.5, py = 0.5;
    const spawn = (p, top) => {
      p.x = Math.random() * W; p.y = top ? -60 - Math.random() * 270 : Math.random() * H;
      p.z = Math.random(); p.kind = Math.floor(Math.random() * kinds.length);
      p.phase = Math.random() * TAU; p.turn = Math.random() * TAU; p.spin = (Math.random() - 0.5) * 1.6; p.flip = 1.2 + Math.random() * 2.2;
      p.fall = 18 + p.z * 46 + Math.random() * 10; p.sway = 14 + Math.random() * 30; p.vx = 0; p.vy = 0;
      return p;
    };
    return {
      resize(w, h, ratio) { W = w; H = h; canvas.width = w * ratio; canvas.height = h * ratio; g.setTransform(ratio, 0, 0, ratio, 0, 0); list = Array.from({ length: Math.min(80, Math.max(24, Math.round(w * h / 18000))) }, () => spawn({}, false)); },
      frame(dt, t, mouse, hovering, alpha, rush) {
        gust += ((hovering ? 1 : 0) - gust) * Math.min(1, dt * 2.5);
        px += (mouse.x - px) * Math.min(1, dt * 3); py += (mouse.y - py) * Math.min(1, dt * 3);
        g.clearRect(0, 0, W, H);
        for (const p of list) {
          if (gust > 0.01) { p.vx += Math.sign(p.x - W / 2) * gust * 260 * (0.3 + p.z) * dt; p.vy += Math.sign(p.y - H / 2) * gust * 160 * (0.3 + p.z) * dt; }
          p.vx *= 1 - Math.min(1, dt * 1.4); p.vy *= 1 - Math.min(1, dt * 1.4);
          // Walking forward, the pieces in the air stream outwards past the walker.
          if (rush) { const k = rush * (0.4 + p.z * 1.6); p.x += (p.x - W / 2) * k; p.y += (p.y - H / 2) * k; }
          p.x += p.vx * dt; p.y += (p.fall * (1 + gust * 0.6) + p.vy) * dt; p.turn += p.spin * dt;
          if (p.y > H + 70 || p.y < -360 || p.x < -90 || p.x > W + 90) spawn(p, true);
          const size = 7 + p.z * p.z * 36, flip = Math.abs(Math.cos(t * p.flip + p.phase));
          const x = p.x + Math.sin(t * 0.9 + p.phase) * p.sway - (px - 0.5) * 60 * (0.2 + p.z);
          const y = p.y - (py - 0.5) * 34 * (0.2 + p.z);
          g.save(); g.translate(x, y); g.rotate(p.turn);
          if (kinds[p.kind] === LEAF) g.scale(0.25 + 0.75 * flip, 1);
          g.globalAlpha = (0.55 + p.z * 0.4) * alpha;
          g.drawImage(sprites[p.kind][p.z > 0.9 ? 3 : p.z > 0.75 ? 2 : p.z < 0.12 ? 1 : 0], -size * 0.81, -size * 0.81, size * 1.62, size * 1.62);
          g.restore();
        }
      },
    };
  }

  /* ── Putting it together ── */
  let renderer, scene, camera, falling, uniforms, lightMaterial, canvas, petals, parts = [];
  let running = false, visible = false, frameId = 0, hideTimer = null, last = 0, time = 0, drift = 0, night = null, grow = 0;
  let walkTo = 0, walkAt = 0, hover = 0, burst = 0;
  let timing = [], slow = false;
  const mouse = { x: 0.5, y: 0.5 }, aim = { x: 2, y: 2 }, smooth = { x: 2, y: 2 };
  const ramp = (a, b, v) => { const k = Math.min(1, Math.max(0, (v - a) / (b - a))); return k * k * (3 - 2 * k); };

  function resize() {
    // One drawn pixel per screen point: at 1.25 the estate alone kept a laptop's graphics chip about 45% busy, at 1 about 32%.
    const W = window.innerWidth, H = window.innerHeight, ratio = Math.min(window.devicePixelRatio || 1, 1);
    renderer.setPixelRatio(ratio); renderer.setSize(W, H, false);
    uniforms.uAspect.value = W / H;
    falling.resize(W, H, Math.min(window.devicePixelRatio || 1, 1.5));
  }
  function mount(after) {
    canvas = document.createElement('canvas'); canvas.id = 'arbor'; canvas.setAttribute('aria-hidden', 'true');
    petals = document.createElement('canvas'); petals.id = 'falling'; petals.setAttribute('aria-hidden', 'true');
    after.after(canvas, petals);
    // No multisampling: the pictures are cut out by their own alpha, which it would not smooth anyway.
    try { renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: false, powerPreference: 'high-performance' }); }
    catch (err) { console.warn(`Canopy is off: ${err.message}`); canvas.remove(); petals.remove(); return false; }
    const atlas = paintAtlas();
    falling = makeFalling(petals, atlas);
    const map = new T.CanvasTexture(atlas); map.anisotropy = 4;
    scene = new T.Scene(); camera = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    uniforms = {
      uMap: { value: map }, uTime: { value: 0 }, uTravel: { value: 0 }, uAspect: { value: 1 }, uBurst: { value: 0 }, uGrow: { value: 0 },
      uNight: { value: 0 }, uFade: { value: 1 }, uMouse: { value: new T.Vector2(2, 2) },
      uFogDay: { value: new T.Vector3(0.93, 0.92, 0.75) }, uFogNight: { value: new T.Vector3(0.016, 0.045, 0.062) },
    };
    const material = (pass, extra) => new T.ShaderMaterial({ uniforms: { ...uniforms, uPass: { value: pass } }, vertexShader: VERTEX, fragmentShader: FRAGMENT, side: T.DoubleSide, ...extra });
    const solidMaterial = material(0, {});
    lightMaterial = material(1, { transparent: true, depthWrite: false, depthTest: true });
    const quad = new T.PlaneGeometry(1, 1);
    parts = slices(plant(window.innerWidth < 760 ? 0.55 : 1)).map((data, k) => {
      const geometry = new T.InstancedBufferGeometry();
      geometry.index = quad.index; geometry.setAttribute('position', quad.getAttribute('position'));
      for (const name of ['at', 'look', 'form']) geometry.setAttribute(name, new T.InstancedBufferAttribute(data[name], 4));
      geometry.instanceCount = data.n;
      const solid = new T.Mesh(geometry, solidMaterial), lit = new T.Mesh(geometry, lightMaterial);
      solid.frustumCulled = lit.frustumCulled = false;
      scene.add(solid, lit);
      return { geometry, solid, lit, mid: (k + 0.5) * DEPTH / SLICES, n: data.n };
    });
    resize();
    window.addEventListener('resize', () => { if (renderer) resize(); });
    window.addEventListener('pointermove', e => {
      mouse.x = e.clientX / window.innerWidth; mouse.y = e.clientY / window.innerHeight;
      aim.x = mouse.x * 2 - 1; aim.y = 1 - mouse.y * 2;
    }, { passive: true });
    window.addEventListener('pointerleave', () => { aim.x = aim.y = 2; });
    return true;
  }

  // A slow graphics chip gets fewer pieces and fewer pixels, decided once from the first seconds of the walk.
  function watch(dt) {
    if (slow || timing === null) return;
    timing.push(dt);
    if (timing.length < 90) return;
    const middle = [...timing].sort((a, b) => a - b)[45];
    timing = null;
    if (middle < 0.026) return;
    slow = true; for (const part of parts) part.geometry.instanceCount = Math.round(part.n * 0.65); resize();
  }

  function frame(now) {
    if (!running) return;
    frameId = requestAnimationFrame(frame);
    const raw = (now - last) / 1000 || 0.016, dt = Math.min(0.05, raw); last = now;
    const moving = WORLD.ambient;
    if (moving) time += dt;
    if (visible && grow > 0.5 && raw < 0.25) watch(raw);
    // The walk follows the scroll, which present.js has already smoothed: a second glide here made it trail the mouse.
    const before = walkAt;
    walkAt = walkTo;
    const target = Math.max(hover, ramp(0.8, 1, walkAt));
    burst += (target - burst) * Math.min(1, dt * (target > burst ? 4 : 3));
    if (moving) drift += dt * 0.55 * (1 - burst);
    const wantNight = document.documentElement.dataset.sky === 'night' ? 1 : 0;
    night = night === null ? wantNight : night + Math.sign(wantNight - night) * Math.min(Math.abs(wantNight - night), dt / 1.8);
    grow = WORLD.still ? 1 : Math.min(1, grow + dt / 0.8);
    smooth.x += (aim.x - smooth.x) * Math.min(1, dt * 7); smooth.y += (aim.y - smooth.y) * Math.min(1, dt * 7);
    uniforms.uTime.value = time; uniforms.uTravel.value = drift + walkAt * WALK; uniforms.uBurst.value = burst; uniforms.uNight.value = night;
    uniforms.uGrow.value = 1 - (1 - grow) ** 3; uniforms.uMouse.value.set(smooth.x, smooth.y);
    for (const part of parts) {
      const depth = ((part.mid - uniforms.uTravel.value) % DEPTH + DEPTH) % DEPTH;
      part.solid.renderOrder = depth; // near first: what is behind is skipped
      part.lit.renderOrder = 100 + DEPTH - depth; // light over everything, far first
    }
    const blending = night > 0.5 ? T.AdditiveBlending : T.NormalBlending;
    if (lightMaterial.blending !== blending) { lightMaterial.blending = blending; lightMaterial.needsUpdate = true; }
    renderer.render(scene, camera);
    falling.frame(moving ? dt : 0, time, mouse, hover > 0 || burst > 0.3, grow, Math.max(-0.05, Math.min(0.05, (walkAt - before) * 2.4)));
  }

  const api = {
    ok: false,
    start(after) { api.ok = mount(after); return api.ok; },
    show(at = 0) {
      if (!api.ok || visible) return;
      visible = true; clearTimeout(hideTimer);
      walkTo = walkAt = at; hover = 0; burst = ramp(0.8, 1, at); grow = at > 0.5 ? 1 : 0.4; // never an empty screen: the leaves are already there and open out
      canvas.classList.add('on'); petals.classList.add('on');
      if (!running) { running = true; last = performance.now(); frameId = requestAnimationFrame(frame); }
    },
    // Fades out, then stops drawing.
    hide() {
      if (!api.ok || !visible) return;
      visible = false;
      canvas.classList.remove('on'); petals.classList.remove('on');
      hideTimer = setTimeout(() => { running = false; cancelAnimationFrame(frameId); }, 900);
    },
    burst(on) { hover = on ? 1 : 0; },
    // How far into the estate the reader has walked, 0 to 1.
    walk(q) { walkTo = Math.min(1, Math.max(0, q)); },
    get visible() { return visible; },
    get slow() { return slow; },
    get count() { return parts.reduce((sum, part) => sum + part.geometry.instanceCount, 0); },
  };
  return api;
})();
