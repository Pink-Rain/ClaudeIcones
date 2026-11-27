// Labo Eraser — logo retenu « Ciel-monde » décliné en directions artistiques.
// Même globe, mêmes étoiles, mêmes constellations (graine fixe) : seuls changent la matière
// du ciel, la couleur des étoiles, la bordure et l'étalonnage.
(function (root) {
  'use strict';
  const { SIZE, TAU, createLayers, render, smooth, clamp01, sample, hex } = root.Relief;
  const { circle, poly, ringPath } = root.Helpers;
  const Pr = root.Props;
  const { glow, wood, GOLD, BRASS, STEEL, mix, shade } = root.Armory.kit;
  const { ortho, sparkle } = root.Logos.kit;
  const { skyGlobe, starContinents, meridian, parallel } = root.LogosEtoiles.kit;
  const CX = 256, CY = 256;
  const rgb = (c) => `rgb(${c.map(Math.round).join(',')})`;

  /* ---------- ciels ---------- */
  // Ciel nocturne en dégradé radial (cœur → bord), nébuleuse et voile d'atmosphère.
  const radialSky = (o) => (x, y, p) => {
    let c = mix(o.edge, o.core, Math.pow(p.dz, o.pow ?? 0.8));
    if (o.nebula) c = mix(c, o.nebula, smooth(0.5, 0.8, sample(p.f.low, x * 0.9 + 20, y * 0.9 + 20)) * (o.nebAmt ?? 0.28));
    if (o.rim) c = mix(c, o.rim, smooth(0.8, 1, p.d) * (o.rimAmt ?? 0.32));
    return shade(c, 0.93 + (o.noise ?? 0.12) * sample(p.f.mid, x * 0.95, y * 0.95));
  };
  // Papier (parchemin, cyanotype) : fibres, taches, bord bruni.
  const paperSky = (o) => (x, y, p) => {
    const n = sample(p.f.mid, x * 0.95, y * 0.95), lo = sample(p.f.low, x * 0.9 + 20, y * 0.9 + 20), fine = sample(p.f.fine, x, y);
    let c = shade(o.paper, 0.9 + 0.14 * n + 0.05 * (fine - 0.5));
    c = mix(c, o.stain, smooth(0.55, 0.85, lo) * (o.stainAmt ?? 0.35));
    c = mix(c, o.burn, smooth(0.78, 1, p.d) * (o.burnAmt ?? 0.55));
    return c;
  };
  // Dégradé vertical (aube).
  const verticalSky = (o) => (x, y, p) => {
    const t = clamp01((y - 40) / 432);
    let c = o.stops[0];
    for (let k = 1; k < o.stops.length; k += 1) { const a = (k - 1) / (o.stops.length - 1), b = k / (o.stops.length - 1); if (t >= a) c = mix(o.stops[k - 1], o.stops[k], clamp01((t - a) / (b - a))); }
    c = mix(c, o.rim || [255, 255, 255], smooth(0.82, 1, p.d) * (o.rimAmt ?? 0.2));
    return shade(c, (0.86 + 0.14 * Math.pow(p.dz, 0.6)) * (0.96 + 0.06 * sample(p.f.mid, x * 0.95, y * 0.95)));
  };

  /* ---------- étoiles ---------- */
  // Étoiles lumineuses : couleur des points, des liens et des étincelles.
  const glowStars = (o) => ({
    dot: (L, s, size, a) => {
      const al = mix(o.dim || [40, 44, 104], o.dot, clamp01(s.b * 1.15));
      L.dome(s.x, s.y, size * 0.75 * (o.dotScale ?? 1), { albedo: rgb(al), base: 0.47, peak: 0.49, kind: 'glass', rough: 0.2, emissive: `rgba(${o.glow},${(a * (o.glowAmt ?? 1)).toFixed(3)})` });
    },
    line: (L, a, b, k) => L.stroke(poly([[a.x, a.y], [b.x, b.y]], false), o.lineW ?? 1.1, { albedo: o.line, height: 0.48, kind: 'glass', rough: 0.3, emissive: `rgba(${o.lineGlow},${((0.18 + 0.3 * k) * (o.lineAmt ?? 1)).toFixed(3)})` }),
    big: (L, s, sz) => {
      sparkle(L, s.x, s.y, sz, 0.5, o.big || '#fff4d0', `rgba(${o.bigGlow || o.glow},${(0.35 + 0.6 * s.b).toFixed(3)})`);
      if (o.halo !== false) glow(L, s.x, s.y, sz * 2.2, `rgba(${o.bigGlow || o.glow},${((0.12 + 0.18 * s.b) * (o.haloAmt ?? 1)).toFixed(3)})`);
    },
  });
  // Étoiles en métal (or, nacre) : pas de lumière propre, le relief fait l'éclat.
  const metalStars = (o) => ({
    dot: (L, s, size, a) => L.dome(s.x, s.y, size * 0.8 * (o.dotScale ?? 1), { albedo: o.dotCol ? rgb(o.dotCol(s)) : o.dot, base: 0.47, peak: 0.51, ...(o.mat || GOLD), emissive: o.emit ? `rgba(${o.emit},${(a * (o.emitAmt ?? 0.5)).toFixed(3)})` : undefined }),
    line: (L, a, b) => L.stroke(poly([[a.x, a.y], [b.x, b.y]], false), o.lineW ?? 1.2, { albedo: o.line, height: 0.48, ...(o.mat || GOLD), emissive: o.emit ? `rgba(${o.emit},0.25)` : undefined }),
    big: (L, s, sz) => {
      const pts = []; for (let k = 0; k < 8; k += 1) { const a = (k / 8) * TAU - Math.PI / 2; const rr = k % 2 ? sz * 0.26 : sz; pts.push([s.x + Math.cos(a) * rr, s.y + Math.sin(a) * rr]); }
      Pr.pillow(L, poly(pts), { base: 0.48, lift: 0.08, radius: 3, ...(o.mat || GOLD), color: (x, y, t) => shade(o.dotCol ? o.dotCol(s) : hex(o.big || o.dot), 0.7 + 0.4 * t), extra: (x, y, t, px) => { if (o.emit) { const c = o.emit.split(',').map(Number); px.e = c.map((v) => v * 0.45 * t); } } });
    },
  });
  // Étoiles à l'encre (cartes anciennes) : points pleins, étoiles cerclées, liens fins.
  const inkStars = (o) => ({
    dot: (L, s, size, a) => L.fill(circle(Math.max(0.6, size * 0.62), s.x, s.y), { albedo: o.ink, alpha: clamp01(0.5 + a), height: 0.3, keepMaterial: true }),
    line: (L, a, b) => L.stroke(poly([[a.x, a.y], [b.x, b.y]], false), o.lineW ?? 1, { albedo: o.line || o.ink, height: 0.3, keepMaterial: true, alpha: 0.85 }),
    big: (L, s, sz) => {
      L.fill(circle(sz * 0.32, s.x, s.y), { albedo: o.accent || o.ink, height: 0.3, keepMaterial: true });
      L.stroke(circle(sz * 0.62, s.x, s.y), 0.9, { albedo: o.accent || o.ink, height: 0.3, keepMaterial: true });
      for (let k = 0; k < 4; k += 1) { const a = (k / 4) * TAU; L.stroke(poly([[s.x + Math.cos(a) * sz * 0.7, s.y + Math.sin(a) * sz * 0.7], [s.x + Math.cos(a) * sz * 1.15, s.y + Math.sin(a) * sz * 1.15]], false), 0.9, { albedo: o.accent || o.ink, height: 0.3, keepMaterial: true }); }
    },
  });

  /* ---------- bordures ---------- */
  const torusRing = (albedo, mat, w = 10, r = 222, z = 0.4) => (L) => L.torus(CX, CY, r, r, 0, w / r, { albedo, base: z, peak: z + 0.2, ...mat });
  const inkBorder = (ink, r = 220) => (L) => {
    L.stroke(circle(r, CX, CY), 2.6, { albedo: ink, height: 0.3, keepMaterial: true });
    L.stroke(circle(r - 9, CX, CY), 1, { albedo: ink, height: 0.3, keepMaterial: true });
    for (let k = 0; k < 120; k += 1) { const a = (k / 120) * TAU; const long = k % 10 === 0; L.stroke(poly([[CX + Math.cos(a) * (r - 9), CY + Math.sin(a) * (r - 9)], [CX + Math.cos(a) * (long ? r - 1 : r - 5), CY + Math.sin(a) * (long ? r - 1 : r - 5)]], false), long ? 1.2 : 0.8, { albedo: ink, height: 0.3, keepMaterial: true }); }
    L.stroke(circle(r - 16, CX, CY), 0.8, { albedo: ink, height: 0.3, keepMaterial: true, alpha: 0.7 });
  };
  const graticule = (g, col, a, emissive) => (L) => {
    const st = { albedo: col, height: 0.46, kind: 'glass', rough: 0.3, dash: [1, 6], keepMaterial: !emissive, alpha: emissive ? undefined : a * 2.2 };
    if (emissive) st.emissive = `rgba(${emissive},${a})`;
    for (const lon of [-90, -60, -30, 0, 30]) L.stroke(meridian(g, lon), 0.9, st);
    for (const lat of [0, 30, 60]) L.stroke(parallel(g, lat), 0.9, st);
    L.stroke(circle(g.r - 2, CX, CY), 1.1, { ...st, dash: [1.6, 5.5], alpha: emissive ? undefined : a * 3 });
  };

  /* ---------- directions artistiques ---------- */
  const NAVY = { edge: [9, 10, 38], core: [30, 34, 104], rim: [78, 104, 186], nebula: [70, 46, 116] };
  const goldGlow = { dot: [246, 232, 196], glow: '255,232,182', line: '#d8b468', lineGlow: '230,192,112' };
  const V = [];
  const add = (id, name, note, cfg) => V.push({ id, name, note, ...cfg });

  add('or', 'Or · la référence', 'La version retenue : laque de nuit, étoiles chaudes, cerclage d’or.', {
    sky: { color: radialSky(NAVY) }, stars: glowStars(goldGlow), grat: ['#c8a860', 0.1, '220,190,120'], ring: torusRing('#c09a48', { ...GOLD, rough: 0.3 }),
  });
  add('sans-bord', 'Sans bord', 'Aucun cerclage : la sphère seule, bord adouci par l’atmosphère.', {
    r: 230, sky: { color: radialSky({ ...NAVY, rim: [60, 84, 170], rimAmt: 0.22, pow: 0.6 }), lift: 0.2 }, stars: glowStars(goldGlow), grat: ['#c8a860', 0.08, '220,190,120'], ring: null,
  });
  add('cuivre', 'Cuivre patiné', 'Cerclage de cuivre rouge, ciel bleu canard, étoiles rosées.', {
    sky: { color: radialSky({ edge: [6, 22, 30], core: [18, 62, 74], rim: [70, 150, 150], nebula: [30, 80, 70] }) },
    stars: glowStars({ dot: [255, 214, 186], glow: '255,190,150', line: '#c8865a', lineGlow: '230,150,110', big: '#ffe2cc' }),
    grat: ['#c8865a', 0.1, '220,150,110'], ring: torusRing('#b4683a', { kind: 'bronze', metal: 0.92, rough: 0.38 }, 12), render: { wear: 1 },
  });
  add('argent', 'Argent lunaire', 'Argent froid, ciel gris-bleu, étoiles blanches : plus calme, plus nocturne.', {
    sky: { color: radialSky({ edge: [12, 16, 30], core: [44, 56, 86], rim: [130, 150, 190], nebula: [60, 70, 100], nebAmt: 0.2 }) },
    stars: glowStars({ dot: [230, 238, 255], glow: '210,226,255', line: '#b8c4d8', lineGlow: '190,210,240', big: '#f4f8ff', dim: [40, 50, 80] }),
    grat: ['#aeb8cc', 0.1, '200,214,240'], ring: torusRing('#a8acb4', { ...STEEL, rough: 0.24 }, 10), render: { saturation: 0.9 },
  });
  add('bronze-antique', 'Bronze antique', 'Vieilli : bronze usé, ciel sépia, étoiles ambrées, grain de vieille photo.', {
    sky: { color: radialSky({ edge: [16, 14, 18], core: [52, 44, 52], rim: [110, 90, 70], nebula: [70, 50, 40], noise: 0.2 }) },
    stars: glowStars({ dot: [236, 200, 140], glow: '230,180,110', line: '#a88450', lineGlow: '200,150,90', big: '#f0d8a8', dim: [50, 44, 50], glowAmt: 0.75 }),
    grat: ['#a88450', 0.08, '200,150,90'], ring: torusRing('#8a6a3a', { kind: 'bronze', metal: 0.85, rough: 0.5 }, 13),
    render: { wear: 1, saturation: 0.62, tint: [1.08, 0.98, 0.84], grain: 0.05, contrast: 1.12 },
  });
  add('parchemin', 'Parchemin', 'Carte céleste ancienne : encre brune sur parchemin, bord gradué, étoiles cerclées.', {
    r: 226, sky: { color: paperSky({ paper: [226, 206, 162], stain: [176, 136, 84], burn: [120, 80, 44] }), kind: 'paint', rough: 0.85, lift: 0.04, bump: (x, y, f) => 0.006 * sample(f.high, x, y) },
    stars: inkStars({ ink: '#3e2a1a', line: '#7a2a1a', accent: '#5a1e12' }), grat: ['#6a4a2e', 0.12], ring: inkBorder('#3e2a1a', 222),
    render: { bloom: 0, glint: 0, saturation: 0.9, wear: 0.3 },
  });
  add('cyanotype', 'Cyanotype', 'Tirage au bleu de Prusse : traits blancs, comme un plan d’astronome.', {
    r: 226, sky: { color: paperSky({ paper: [22, 58, 112], stain: [14, 40, 84], burn: [10, 26, 60], stainAmt: 0.4 }), kind: 'paint', rough: 0.85, lift: 0.04, bump: (x, y, f) => 0.005 * sample(f.high, x, y) },
    stars: inkStars({ ink: '#e8f0f6', line: '#dce8f2', accent: '#ffffff' }), grat: ['#c8dcec', 0.14], ring: inkBorder('#e8f0f6', 222),
    render: { bloom: 0, glint: 0, saturation: 1, wear: 0.2 },
  });
  add('encre-or', 'Noir & or', 'Minimal : laque noire, étoiles en or massif, filet d’or fin. Luxe discret.', {
    sky: { color: radialSky({ edge: [6, 6, 8], core: [20, 20, 24], rim: [40, 40, 46], rimAmt: 0.2, noise: 0.06 }), rough: 0.18, lift: 0.1 },
    stars: metalStars({ dot: '#f4cc70', line: '#d8b058', big: '#ffd884', dotScale: 1.4, emit: '255,196,100', emitAmt: 0.55 }), grat: null, ring: torusRing('#c8a04a', { ...GOLD, rough: 0.26 }, 5, 224),
    render: { bloom: 0.3 },
  });
  add('aube', 'Aube pastel', 'Ciel d’avant le réveil : lavande, rose, pêche ; or rose. Doux, moderne.', {
    sky: { color: verticalSky({ stops: [[52, 48, 122], [112, 90, 160], [184, 124, 150], [216, 150, 146]], rim: [255, 226, 220], rimAmt: 0.22 }) },
    stars: glowStars({ dot: [255, 250, 240], glow: '255,246,236', line: '#fff2ea', lineGlow: '255,236,226', big: '#ffffff', dim: [200, 180, 220], haloAmt: 0.7 }),
    grat: ['#fff0ea', 0.12, '255,240,234'], ring: torusRing('#d49a84', { kind: 'gold', metal: 0.95, rough: 0.28 }, 10), render: { saturation: 1, wear: 0.05 },
  });
  add('bois-laiton', 'Bois & laiton', 'Planétarium d’horloger : couronne de noyer, filet de laiton, ciel encre.', {
    r: 200, sky: { color: radialSky(NAVY) }, stars: glowStars(goldGlow), grat: ['#c8a860', 0.1, '220,190,120'],
    ring: (L) => { wood(L, ringPath(202, 234, CX, CY), 0.36, [96, 56, 30], { radius: 9, lift: 0.12, rule: 'evenodd' }); L.torus(CX, CY, 204, 204, 0, 5 / 204, { albedo: '#c09a48', base: 0.46, peak: 0.56, ...BRASS }); L.torus(CX, CY, 233, 233, 0, 3 / 233, { albedo: '#c09a48', base: 0.44, peak: 0.52, ...BRASS }); },
  });
  add('obsidienne-nacre', 'Obsidienne & nacre', 'Pierre noire polie, étoiles incrustées de nacre irisée, filet d’argent.', {
    sky: { color: radialSky({ edge: [4, 4, 8], core: [16, 16, 24], rim: [30, 30, 44], noise: 0.05 }), kind: 'obsidian', rough: 0.08, lift: 0.12 },
    stars: metalStars({ mat: { kind: 'glass', metal: 0, rough: 0.12 }, dotCol: (s) => { const h = (s.x * 0.013 + s.y * 0.009) % 1; const c = mix(mix([236, 226, 250], [214, 244, 236], (Math.sin(h * TAU) + 1) / 2), [250, 230, 214], (Math.cos(h * TAU * 1.3) + 1) / 4); return c; }, line: '#d8d4e4', dotScale: 1.4, emit: '226,224,255', emitAmt: 0.45 }),
    grat: null, ring: torusRing('#b8bcc4', { ...STEEL, rough: 0.2 }, 6, 224), render: { bloom: 0.2, sheen: 1 },
  });
  add('neon', 'Néon', 'Version écran : nuit violette, continents cyan, constellations magenta, anneau lumineux.', {
    sky: { color: radialSky({ edge: [4, 2, 14], core: [20, 10, 46], rim: [60, 30, 120], nebula: [50, 10, 70], nebAmt: 0.35 }) },
    stars: glowStars({ dot: [150, 246, 255], glow: '90,230,255', line: '#ff6ad8', lineGlow: '255,80,210', lineAmt: 2, big: '#ffd6f4', bigGlow: '255,110,220', dim: [30, 40, 90], lineW: 1.3 }),
    grat: ['#7a5aff', 0.12, '140,100,255'],
    ring: (L) => { L.stroke(circle(222, CX, CY), 6, { albedo: '#d8f8ff', height: 0.42, kind: 'glass', rough: 0.1, emissive: 'rgba(80,220,255,0.95)', emissiveWidth: 8 }); L.stroke(circle(213, CX, CY), 1.6, { albedo: '#ffb0ec', height: 0.42, kind: 'glass', rough: 0.1, emissive: 'rgba(255,90,210,0.8)' }); },
    render: { saturation: 1.12, bloom: 1.3, wear: 0 },
  });

  function draw(L, v) {
    const r = v.r ?? 218; const g = { cx: CX, cy: CY, r: Math.min(212, r - 6), lon0: -28, lat0: 22 };
    skyGlobe(L, CX, CY, r, { ...(v.sky || {}) });
    if (v.grat) graticule(g, ...v.grat)(L);
    starContinents(L, { project: ortho(g), box: [CX - g.r, CY - g.r, CX + g.r, CY + g.r], z: 0.47, seed: 21, ...v.stars });
    if (v.ring) v.ring(L);
  }
  // id d'une variante, ou directement une configuration { sky, stars, grat, ring, render, r }.
  function renderVariant(id, opts = {}) {
    const v = typeof id === 'object' ? id : V.find((k) => k.id === id);
    const L = createLayers(); draw(L, v);
    const lights = [{ dir: [-0.45, -0.62, 0.64], color: [1.3, 1.24, 1.12] }, { dir: [0.7, 0.45, 0.5], color: [0.2, 0.22, 0.38], shadow: false }];
    const out = render(L, { seed: 7, lights, room: [0.26, 0.24, 0.28], inside: () => false, sheen: 0.5, lichen: 0, wear: 0.08, grain: 0.012, saturation: 0.98, tint: [1, 0.99, 0.98], dropShadow: 0, glint: 0.25, ...(v.render || {}), ...opts });
    const ctx = out.getContext('2d'); ctx.save(); ctx.globalCompositeOperation = 'destination-in'; ctx.drawImage(L.A, 0, 0); ctx.restore();
    return out;
  }
  root.LogosCiel = { CONCEPTS: V, render: renderVariant, kit: { radialSky, paperSky, verticalSky, glowStars, metalStars, inkStars, torusRing, inkBorder } };
}(window));
