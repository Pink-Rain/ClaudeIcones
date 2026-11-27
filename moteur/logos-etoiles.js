// Labo Eraser — logos, série « continents en étoiles » : la carte du monde dessinée uniquement
// par des points lumineux, reliés çà et là en fausses constellations. Compositions centrées.
(function (root) {
  'use strict';
  const { SIZE, TAU, rng, createLayers, render, smooth, clamp01, getFields, sample } = root.Relief;
  const { circle, poly, smoothPath } = root.Helpers;
  const Pr = root.Props;
  const { glow, GOLD, mix, shade } = root.Armory.kit;
  const { World } = root.Logos;
  const { ortho, landMap, sparkle, goldRing, nightLacquer, scatterStars } = root.Logos.kit;
  const D2R = Math.PI / 180;

  /* ---------- le ciel ---------- */
  // Globe de laque nocturne, bombé : plus clair au centre, voile d'atmosphère au bord.
  function skyGlobe(L, cx, cy, r, o = {}) {
    const f = getFields();
    L.paint(circle(r, cx, cy), (x, y, px) => {
      if (o.clip && !o.clip(x, y)) { px.skip = true; return; }
      const dx = (x - cx) / r, dy = (y - cy) / r, d2 = dx * dx + dy * dy, dz = Math.sqrt(Math.max(0, 1 - d2));
      const lit = o.lit ? o.lit(dx, dy, dz) : 1;
      if (o.color) {
        px.rgb = o.color(x, y, { dx, dy, dz, d: Math.sqrt(d2), f, lit });
        px.h = (o.base ?? 0.3) + (o.lift ?? 0.14) * dz + (o.bump ? o.bump(x, y, f) : 0); px.hMode = 'set';
        px.kind = o.kind || 'glass'; px.metal = o.metal || 0; px.rough = o.rough ?? 0.3;
        return;
      }
      let c = mix(o.edge || [9, 10, 38], o.core || [30, 34, 104], Math.pow(dz, 0.8));
      c = mix(c, [70, 46, 116], smooth(0.5, 0.8, sample(f.low, x * 0.9 + 20, y * 0.9 + 20)) * 0.28);
      c = mix(c, o.rim || [78, 104, 186], smooth(0.8, 1, Math.sqrt(d2)) * 0.32);
      c = shade(c, (o.dark ?? 0.55) + (1 - (o.dark ?? 0.55)) * lit);
      px.rgb = shade(c, 0.93 + 0.12 * sample(f.mid, x * 0.95, y * 0.95));
      px.h = (o.base ?? 0.3) + (o.lift ?? 0.14) * dz; px.hMode = 'set';
      px.kind = 'glass'; px.metal = 0; px.rough = 0.3;
    });
  }

  /* ---------- les continents en étoiles ---------- */
  // o : { project(x, y) → { lon, lat, dz } | null, box: [x0, y0, x1, y1], z, seed, step, fill,
  //       bright(x, y, dz) → 0..1, maxEdge, bigEvery, bigMin, scale }
  function starContinents(L, o) {
    const [x0, y0, x1, y1] = o.box;
    const m = landMap(o.project, x0, y0, x1, y1);
    const at = (x, y) => (y | 0) * SIZE + (x | 0);
    const isLand = (x, y) => { if (x < 0 || y < 0 || x >= SIZE || y >= SIZE) return false; const i = at(x, y); return m.geo[i] && m.land[i] > 0.5; };
    const r = rng(o.seed || 21); const step = o.step || 4.6, cs = o.coast || 5, sc = o.scale || 1;
    const stars = [];
    for (let y = y0; y < y1; y += step) for (let x = x0; x < x1; x += step) {
      const jx = x + (r() - 0.5) * step * 0.85, jy = y + (r() - 0.5) * step * 0.85;
      if (!isLand(jx, jy)) continue;
      const coast = !isLand(jx + cs, jy) || !isLand(jx - cs, jy) || !isLand(jx, jy + cs) || !isLand(jx, jy - cs);
      if (coast ? r() > 0.82 : r() > (o.fill ?? 0.26)) continue;
      const g = m.geo[at(jx, jy)];
      stars.push({ x: jx, y: jy, coast, dz: g.dz, b: o.bright ? o.bright(jx, jy, g.dz) : 0.45 + 0.55 * g.dz });
    }
    // Étoiles brillantes, espacées, choisies surtout sur les côtes.
    const big = [];
    for (const s of stars) {
      if (s.b < 0.45 || r() > (o.bigEvery ?? 0.05) * (s.coast ? 1.4 : 0.7)) continue;
      if (big.some((q) => Math.hypot(q.x - s.x, q.y - s.y) < (o.bigMin ?? 30) * sc)) continue;
      s.big = true; big.push(s);
    }
    for (const s of stars) {
      if (s.big) continue;
      const size = (s.coast ? 0.95 : 0.7) + Math.pow(r(), 2.2) * 1.1;
      const a = clamp01(s.b * (s.coast ? 1 : 0.72) * (0.65 + 0.35 * r()));
      if (a < 0.03) continue;
      if (o.dot) { o.dot(L, s, size * sc, a); continue; }
      const al = mix([40, 44, 104], [246, 232, 196], clamp01(s.b * 1.15)).map(Math.round);
      L.dome(s.x, s.y, size * 0.75 * sc, { albedo: `rgb(${al})`, base: o.z, peak: o.z + 0.02, kind: 'glass', rough: 0.2, emissive: `rgba(255,232,182,${a.toFixed(3)})` });
    }
    // Fausses constellations : arbre couvrant minimal des étoiles brillantes, arêtes courtes seulement.
    // Chaînes courtes (degré ≤ 2, pas de cycle), comme les figures du ciel.
    const maxEdge = (o.maxEdge ?? 60) * sc;
    const cand = [];
    for (let i = 0; i < big.length; i += 1) for (let j = i + 1; j < big.length; j += 1) { const d = Math.hypot(big[i].x - big[j].x, big[i].y - big[j].y); if (d <= maxEdge) cand.push([i, j, d]); }
    cand.sort((a, b) => a[2] - b[2]);
    const parent = big.map((_, i) => i), deg = big.map(() => 0), size = big.map(() => 1);
    const find = (i) => (parent[i] === i ? i : (parent[i] = find(parent[i])));
    const edges = [];
    for (const [i, j, d] of cand) {
      const a = find(i), b = find(j); if (a === b || deg[i] >= 2 || deg[j] >= 2 || size[a] + size[b] > (o.maxFigure ?? 6)) continue;
      parent[a] = b; size[b] += size[a]; deg[i] += 1; deg[j] += 1; edges.push([i, j, d]);
    }
    for (const [i, j] of edges) {
      const a = big[i], b = big[j]; const k = Math.min(a.b, b.b);
      if (o.line) { o.line(L, a, b, k); continue; }
      L.stroke(poly([[a.x, a.y], [b.x, b.y]], false), 1.1 * sc, { albedo: '#d8b468', height: o.z + 0.01, kind: 'glass', rough: 0.3, emissive: `rgba(230,192,112,${(0.18 + 0.3 * k).toFixed(3)})` });
    }
    for (const s of big) {
      const sz = (6 + r() * 4.5) * sc * (0.6 + 0.4 * s.b);
      if (o.big) { o.big(L, s, sz); continue; }
      sparkle(L, s.x, s.y, sz, o.z + 0.03, '#fff4d0', `rgba(255,236,186,${(0.35 + 0.6 * s.b).toFixed(3)})`);
      glow(L, s.x, s.y, sz * 2.2, `rgba(255,220,150,${(0.12 + 0.18 * s.b).toFixed(3)})`);
    }
    return { stars, big, edges, map: m };
  }
  const dotted = (L, path, z, a = 0.28, w = 1.1, dash = [1.6, 5.5]) => L.stroke(path, w, { albedo: '#c8a860', height: z, kind: 'glass', rough: 0.3, dash, emissive: `rgba(220,190,120,${a})` });

  /* ======================================================================
     1 · CIEL-MONDE — le globe tout entier est une sphère de ciel nocturne.
     ====================================================================== */
  function skyWorld(L) {
    const cx = 256, cy = 256, R = 222, g = { cx, cy, r: R - 10, lon0: -28, lat0: 22 };
    skyGlobe(L, cx, cy, R - 4);
    dotted(L, circle(g.r - 2, cx, cy), 0.45, 0.22);
    for (const lon of [-90, -60, -30, 0, 30]) dotted(L, meridian(g, lon), 0.45, 0.1, 0.9, [1, 6]);
    for (const lat of [0, 30, 60]) dotted(L, parallel(g, lat), 0.45, 0.1, 0.9, [1, 6]);
    starContinents(L, { project: ortho(g), box: [cx - g.r, cy - g.r, cx + g.r, cy + g.r], z: 0.47, seed: 21 });
    goldRing(L, cx, cy, R, 10);
    return {};
  }
  // Méridien / parallèle d'un globe orthographique, en tracé canevas (parties visibles).
  function sphPts(g, pts) {
    const p0 = g.lat0 * D2R, out = []; let seg = [];
    for (const [lon, lat] of pts) {
      const l = (lon - g.lon0) * D2R, f = lat * D2R;
      const cosc = Math.sin(p0) * Math.sin(f) + Math.cos(p0) * Math.cos(f) * Math.cos(l);
      if (cosc < 0.02) { if (seg.length > 1) out.push(seg); seg = []; continue; }
      seg.push([g.cx + g.r * Math.cos(f) * Math.sin(l), g.cy - g.r * (Math.cos(p0) * Math.sin(f) - Math.sin(p0) * Math.cos(f) * Math.cos(l))]);
    }
    if (seg.length > 1) out.push(seg);
    return (ctx) => { ctx.beginPath(); for (const s of out) s.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); };
  }
  const meridian = (g, lon) => sphPts(g, Array.from({ length: 121 }, (_, k) => [lon, -90 + k * 1.5]));
  const parallel = (g, lat) => sphPts(g, Array.from({ length: 241 }, (_, k) => [-180 + k * 1.5, lat]));

  /* ======================================================================
     2 · PHASE — la Terre en étoiles prend la forme d'une lune croissante :
     seules les étoiles du côté éclairé brillent, l'autre côté reste en lumière cendrée.
     ====================================================================== */
  function phase(L) {
    const cx = 256, cy = 256, R = 222, g = { cx, cy, r: R - 10, lon0: -30, lat0: 20 };
    const sun = [-0.86, -0.2, -0.3]; const n = Math.hypot(...sun); sun.forEach((v, k) => { sun[k] = v / n; });
    const lit = (dx, dy, dz) => smooth(-0.08, 0.22, dx * sun[0] + dy * sun[1] + dz * sun[2]);
    skyGlobe(L, cx, cy, R - 4, { lit, dark: 0.42, core: [40, 46, 124], rim: [96, 120, 200] });
    dotted(L, circle(g.r - 2, cx, cy), 0.45, 0.18);
    starContinents(L, { project: ortho(g), box: [cx - g.r, cy - g.r, cx + g.r, cy + g.r], z: 0.47, seed: 33, bright: (x, y, dz) => 0.1 + 0.9 * lit((x - cx) / g.r, (y - cy) / g.r, dz) * (0.6 + 0.4 * dz) });
    // Liseré du terminateur, très doux.
    L.glow((e) => { e.save(); e.beginPath(); e.arc(cx, cy, R - 6, 0, TAU); e.clip(); const gr = e.createRadialGradient(cx - 120, cy - 30, 40, cx - 120, cy - 30, 260); gr.addColorStop(0, 'rgba(120,140,255,0.05)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); e.fillStyle = gr; e.fillRect(0, 0, SIZE, SIZE); e.restore(); });
    goldRing(L, cx, cy, R, 10);
    return {};
  }

  /* ======================================================================
     3 · PLANISPHÈRE — tuile d'appli : la carte du monde entière (projection de Mollweide)
     en étoiles, dans un cartouche d'or.
     ====================================================================== */
  function planisphere(L) {
    const cx = 256, cy = 256, A = 204, B = 102, R2 = A / (2 * Math.SQRT2);
    const tile = (ctx) => { ctx.beginPath(); ctx.roundRect(30, 30, 452, 452, 104); };
    nightLacquer(L, tile, 0.3, { top: [30, 32, 100], bottom: [10, 10, 40], cy: 256, span: 300, radius: 30, lift: 0.08 });
    L.tube((ctx) => { ctx.beginPath(); ctx.roundRect(36, 36, 440, 440, 98); }, 9, { albedo: '#c09a48', base: 0.4, peak: 0.56, ...GOLD, rough: 0.3 });
    const mollweide = (x, y) => {
      const u = (x - cx) / A, v = -(y - cy) / B; if (u * u + v * v > 1) return null;
      const th = Math.asin(v); const lat = Math.asin((2 * th + Math.sin(2 * th)) / Math.PI) / D2R;
      const lon = -10 + ((Math.PI * (x - cx)) / (2 * Math.SQRT2 * R2 * Math.cos(th))) / D2R;
      return { lon, lat, dz: 1 - 0.35 * (u * u + v * v) };
    };
    // Cadre de la carte : ellipse, méridiens et parallèles pointillés.
    dotted(L, (ctx) => { ctx.beginPath(); ctx.ellipse(cx, cy, A, B, 0, 0, TAU); }, 0.36, 0.3, 1.2);
    for (const k of [-2, -1, 1, 2]) dotted(L, (ctx) => { ctx.beginPath(); ctx.ellipse(cx, cy, A * Math.abs(k) / 3, B, 0, k < 0 ? Math.PI / 2 : -Math.PI / 2, k < 0 ? Math.PI * 1.5 : Math.PI / 2); }, 0.36, 0.12, 0.9, [1, 6]);
    dotted(L, poly([[cx, cy - B], [cx, cy + B]], false), 0.36, 0.12, 0.9, [1, 6]);
    for (const lat of [-30, 0, 30, 60]) { let th = lat * D2R; for (let k = 0; k < 8; k += 1) th -= (2 * th + Math.sin(2 * th) - Math.PI * Math.sin(lat * D2R)) / (2 + 2 * Math.cos(2 * th)); const y = cy - B * Math.sin(th), hw = A * Math.cos(th); dotted(L, poly([[cx - hw, y], [cx + hw, y]], false), 0.36, 0.12, 0.9, [1, 6]); }
    starContinents(L, { project: mollweide, box: [cx - A, cy - B, cx + A, cy + B], z: 0.38, seed: 44, step: 3.6, coast: 3.6, fill: 0.3, scale: 0.78, maxEdge: 66, bigMin: 28, bright: (x, y, dz) => 0.55 + 0.45 * dz });
    scatterStars(L, (x, y) => { const u = (x - cx) / (A + 14), v = (y - cy) / (B + 14); return u * u + v * v > 1 && x > 60 && x < 452 && y > 60 && y < 452; }, 40, 7, 0.36, 1.2);
    sparkle(L, cx, 108, 12, 0.4); sparkle(L, cx, 404, 9, 0.4);
    return {};
  }

  /* ======================================================================
     4 · ORBITE — le globe d'étoiles, ceint d'une orbite d'or où passe une comète :
     le voyage d'une nuit à l'autre.
     ====================================================================== */
  function orbit(L) {
    const cx = 256, cy = 256, R = 176, g = { cx, cy, r: R - 8, lon0: -28, lat0: 22 };
    const rot = -0.32, rx = 246, ry = 66;
    const ring = (front) => (ctx) => { ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, rot, front ? 0 : Math.PI, front ? Math.PI : TAU); };
    L.tube(ring(false), 7, { albedo: '#a8843e', base: 0.3, peak: 0.38, ...GOLD, rough: 0.35 });
    skyGlobe(L, cx, cy, R, { base: 0.36, lift: 0.16 });
    dotted(L, circle(g.r - 2, cx, cy), 0.53, 0.2);
    starContinents(L, { project: ortho(g), box: [cx - g.r, cy - g.r, cx + g.r, cy + g.r], z: 0.54, seed: 55, scale: 0.9, maxEdge: 64 });
    goldRing(L, cx, cy, R, 8, 0.46);
    L.tube(ring(true), 7, { albedo: '#c8a04a', base: 0.62, peak: 0.72, ...GOLD, rough: 0.3 });
    // Comète sur l'orbite, avant-droit, avec sa traîne.
    const ang = 0.55; const p = (t) => { const a = ang - t; const x = rx * Math.cos(a), y = ry * Math.sin(a); return [cx + x * Math.cos(rot) - y * Math.sin(rot), cy + x * Math.sin(rot) + y * Math.cos(rot)]; };
    const trail = Array.from({ length: 16 }, (_, k) => p(k * 0.03));
    L.taper(trail, (t) => 9 * (1 - t) + 1, { albedo: '#ffe6a8', base: 0.74, peak: 0.76, kind: 'glass', rough: 0.2, emissive: (t) => `rgba(255,220,150,${(0.85 * (1 - t)).toFixed(3)})` });
    const [hx, hy] = p(0); glow(L, hx, hy, 40, 'rgba(255,214,140,0.45)'); sparkle(L, hx, hy, 17, 0.78);
    return {};
  }

  /* ======================================================================
     5 · L'ŒIL DES RÊVES — un œil en amande dont l'iris est le globe étoilé :
     le monde vu de l'intérieur du sommeil.
     ====================================================================== */
  function dreamEye(L) {
    const cx = 256, cy = 256, P0 = [36, 256], P1 = [476, 256], up = [256, 34], dn = [256, 478];
    const almond = (ctx) => { ctx.beginPath(); ctx.moveTo(...P0); ctx.quadraticCurveTo(...up, ...P1); ctx.quadraticCurveTo(...dn, ...P0); ctx.closePath(); };
    nightLacquer(L, almond, 0.3, { top: [16, 16, 58], bottom: [24, 22, 74], cy: 256, span: 220, radius: 22, lift: 0.06 });
    const g = { cx, cy, r: 122, lon0: -28, lat0: 22 };
    // Iris : le globe étoilé, coupé par les paupières.
    const lidY = (x, c) => { const t = clamp01((x - P0[0]) / (P1[0] - P0[0])); return (1 - t) * (1 - t) * 256 + 2 * (1 - t) * t * c + t * t * 256; };
    const inEye = (x, y) => y > lidY(x, up[1]) + 3 && y < lidY(x, dn[1]) - 3;
    skyGlobe(L, cx, cy, g.r + 6, { base: 0.36, lift: 0.12, core: [34, 40, 116], clip: inEye });
    const pr = ortho(g);
    starContinents(L, { project: (x, y) => (inEye(x, y) ? pr(x, y) : null), box: [cx - g.r, cy - g.r, cx + g.r, cy + g.r], z: 0.5, seed: 66, scale: 0.74, step: 3.8, coast: 4, maxEdge: 48, bigMin: 24 });
    scatterStars(L, (x, y) => inEye(x, y) && Math.hypot(x - cx, y - cy) > 140 && y > lidY(x, up[1]) + 10 && y < lidY(x, dn[1]) - 10, 14, 12, 0.34, 1.1);
    L.tube(circle(g.r + 7, cx, cy), 6, { albedo: '#c09a48', base: 0.44, peak: 0.56, ...GOLD, rough: 0.3, clip: almond });
    // Paupières d'or.
    L.tube((ctx) => { ctx.beginPath(); ctx.moveTo(...P0); ctx.quadraticCurveTo(...up, ...P1); }, 11, { albedo: '#c8a04a', base: 0.5, peak: 0.64, ...GOLD, rough: 0.3 });
    L.tube((ctx) => { ctx.beginPath(); ctx.moveTo(...P0); ctx.quadraticCurveTo(...dn, ...P1); }, 9, { albedo: '#c8a04a', base: 0.5, peak: 0.62, ...GOLD, rough: 0.3 });
    // Cils-rayons : sept traits courts au-dessus, terminés d'une étincelle.
    for (let k = 0; k < 7; k += 1) {
      const t = 0.2 + k * 0.1; const u = 1 - t;
      const x = u * u * P0[0] + 2 * u * t * up[0] + t * t * P1[0], y = u * u * P0[1] + 2 * u * t * up[1] + t * t * P1[1];
      const tx = 2 * u * (up[0] - P0[0]) + 2 * t * (P1[0] - up[0]), ty = 2 * u * (up[1] - P0[1]) + 2 * t * (P1[1] - up[1]); const l = Math.hypot(tx, ty);
      const nx = ty / l, ny = -tx / l; const len = 22 + 14 * Math.sin(Math.PI * t);
      const e = [x + nx * len, y + ny * len];
      L.taper([[x + nx * 5, y + ny * 5], e], [4, 1.6], { albedo: '#b8923e', base: 0.5, peak: 0.56, ...GOLD });
      sparkle(L, e[0] + nx * 6, e[1] + ny * 6, k === 3 ? 11 : 7, 0.56);
    }
    return {};
  }

  const CONCEPTS = [
    { id: 'ciel-monde', name: '1 · Ciel-monde', draw: skyWorld, note: 'Le globe est une sphère de ciel nocturne ; les continents n’existent qu’en étoiles.' },
    { id: 'phase', name: '2 · Phase', draw: phase, note: 'Seules les étoiles du côté éclairé brillent : la Terre étoilée dessine un croissant de lune, sans lune ajoutée.' },
    { id: 'planisphere', name: '3 · Planisphère', draw: planisphere, note: 'Tuile d’appli : le monde entier à plat (Mollweide), en constellations.' },
    { id: 'orbite', name: '4 · Orbite', draw: orbit, note: 'Le globe étoilé ceint d’une orbite d’or, une comète y passe : d’une nuit à l’autre.' },
    { id: 'oeil-des-reves', name: '5 · L’œil des rêves', draw: dreamEye, note: 'Un œil en amande dont l’iris est le globe étoilé : le monde vu depuis le rêve.' },
  ];

  function renderConcept(id, opts = {}) {
    const c = CONCEPTS.find((k) => k.id === id);
    const L = createLayers(); const spec = c.draw(L) || {};
    const lights = spec.lights || [{ dir: [-0.45, -0.62, 0.64], color: [1.3, 1.24, 1.12] }, { dir: [0.7, 0.45, 0.5], color: [0.2, 0.22, 0.38], shadow: false }];
    const out = render(L, { seed: 7, lights, room: [0.26, 0.24, 0.28], inside: () => false, sheen: 0.5, lichen: 0, wear: 0.08, grain: 0.012, saturation: 0.98, tint: [1, 0.99, 0.98], dropShadow: 0, glint: 0.25, ...opts });
    const ctx = out.getContext('2d'); ctx.save(); ctx.globalCompositeOperation = 'destination-in'; ctx.drawImage(L.A, 0, 0); ctx.restore();
    return out;
  }
  root.LogosEtoiles = { CONCEPTS, render: renderConcept, kit: { skyGlobe, starContinents, dotted, meridian, parallel } };
}(window));
