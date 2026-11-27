// Labo Eraser — « Aube pastel » (Ciel-monde), déclinée : palettes d'aube, bordures, étoiles.
// Rendu relief du moteur, mêmes étoiles que le logo retenu (graine fixe).
(function (root) {
  'use strict';
  const { smooth, clamp01, sample } = root.Relief;
  const { mix, shade, STEEL } = root.Armory.kit;
  const K = root.LogosCiel.kit;
  const { verticalSky, glowStars, inkStars, torusRing } = K;

  // Dégradé selon un axe (angle en radians, 0 = de haut en bas), soleil levant sous l'horizon, brume.
  const dawnSky = (o) => (x, y, p) => {
    const ax = Math.sin(o.angle || 0), ay = Math.cos(o.angle || 0);
    const t = clamp01(((x - 256) * ax + (y - 256) * ay) / 432 + 0.5);
    let c = o.stops[0];
    for (let k = 1; k < o.stops.length; k += 1) { const a = (k - 1) / (o.stops.length - 1), b = k / (o.stops.length - 1); if (t >= a) c = mix(o.stops[k - 1], o.stops[k], clamp01((t - a) / (b - a))); }
    if (o.sun) { const [sx, sy, sr, col, amt] = o.sun; c = mix(c, col, Math.exp(-(((x - sx) ** 2 + (y - sy) ** 2) / (sr * sr))) * amt); }
    if (o.fog) { const n = smooth(0.48, 0.78, sample(p.f.low, x * 0.9 + 20, y * 0.9 + 20)); c = mix(c, o.fog, n * (o.fogAmt ?? 0.25)); }
    c = mix(c, o.rim || [255, 236, 230], smooth(0.82, 1, p.d) * (o.rimAmt ?? 0.22));
    return shade(c, (0.86 + 0.14 * Math.pow(p.dz, 0.6)) * (0.96 + 0.06 * sample(p.f.mid, x * 0.95, y * 0.95)));
  };

  const WHITE = { dot: [255, 250, 240], glow: '255,246,236', line: '#fff2ea', lineGlow: '255,236,226', big: '#ffffff', dim: [200, 180, 220], haloAmt: 0.7 };
  const ROSE_GOLD = (w = 10, r = 222) => torusRing('#d49a84', { kind: 'gold', metal: 0.95, rough: 0.28 }, w, r);
  const AUBE = [[52, 48, 122], [112, 90, 160], [184, 124, 150], [216, 150, 146]];
  const base = { grat: ['#fff0ea', 0.12, '255,240,234'], render: { saturation: 1, wear: 0.05 } };

  const V = [];
  const add = (id, name, note, cfg) => V.push({ id, name, note, ...base, ...cfg });

  add('aube', 'Aube · la référence', 'Celle que tu as aimée : lavande, rose, pêche, or rose.', {
    sky: { color: verticalSky({ stops: AUBE, rim: [255, 226, 220], rimAmt: 0.22 }) }, stars: glowStars(WHITE), ring: ROSE_GOLD(),
  });
  add('aube-sans-bord', 'Aube sans bord', 'La sphère seule ; le bord s’éclaire comme une atmosphère.', {
    r: 230, sky: { color: verticalSky({ stops: AUBE, rim: [236, 190, 206], rimAmt: 0.14 }), lift: 0.2 }, stars: glowStars(WHITE), ring: null,
  });
  add('aube-abricot', 'Aube · cerclage abricot', 'Le cerclage prend l’abricot des boutons de l’appli ; constellations dorées.', {
    sky: { color: verticalSky({ stops: AUBE, rim: [255, 222, 200], rimAmt: 0.2 }) },
    stars: glowStars({ ...WHITE, line: '#ffd3a0', lineGlow: '255,196,130', lineAmt: 1.3 }),
    ring: torusRing('#d88a48', { kind: 'gold', metal: 0.95, rough: 0.3 }, 10),
  });
  add('crepuscule', 'Crépuscule', 'Le haut se fond dans l’indigo de l’appli, le bas garde la pêche : le lien entre l’interface et l’aube.', {
    sky: { color: verticalSky({ stops: [[24, 20, 56], [58, 46, 112], [140, 96, 150], [222, 150, 132]], rim: [255, 210, 196], rimAmt: 0.2 }) },
    stars: glowStars({ ...WHITE, line: '#ffd8b4', lineGlow: '255,206,160' }), ring: ROSE_GOLD(),
  });
  add('lever-de-soleil', 'Lever de soleil', 'Dégradé en diagonale et lueur du soleil qui monte sous l’horizon, en bas à droite.', {
    sky: { color: dawnSky({ angle: -0.7, stops: [[40, 36, 110], [96, 76, 152], [200, 120, 140], [250, 170, 120]], sun: [380, 480, 210, [255, 226, 170], 0.9], rimAmt: 0.16 }) },
    stars: glowStars(WHITE), ring: ROSE_GOLD(),
  });
  add('aube-encree', 'Aube encrée', 'Pastel pâle et étoiles à l\u2019encre prune, cerclées comme sur une carte céleste : l\u2019inverse des autres.', {
    sky: { color: verticalSky({ stops: [[132, 118, 196], [176, 144, 204], [214, 160, 186], [232, 184, 172]], rim: [250, 232, 230], rimAmt: 0.16 }), kind: "glass", rough: 0.35 },
    stars: inkStars({ ink: '#4a3874', line: '#7a4a86', accent: '#3a2766' }), grat: ['#6a5a9a', 0.1],
    ring: torusRing('#d49a84', { kind: 'gold', metal: 0.95, rough: 0.28 }, 8), render: { saturation: 1, wear: 0.05, bloom: 0, glint: 0.15 },
  });
  add('aurore', 'Aurore', 'Lavande, menthe, pêche : une lueur d\u2019aurore boréale traverse le globe.', {
    sky: { color: dawnSky({ stops: [[54, 50, 128], [96, 120, 176], [130, 190, 180], [226, 170, 150]], fog: [170, 236, 214], fogAmt: 0.3, rimAmt: 0.2 }) },
    stars: glowStars(WHITE), ring: torusRing('#c8d4cc', { ...STEEL, rough: 0.22 }, 9),
  });
  add('aube-brumeuse', 'Aube brumeuse', 'Des voiles de brume rosée flottent sur le globe, comme les nuages des lieux sur ta carte.', {
    sky: { color: (x, y, p) => { const c = dawnSky({ stops: AUBE, rimAmt: 0.22 })(x, y, p); const n = sample(p.f.low, x * 0.6 + 30, y * 0.9 + 40), band = Math.exp(-(((y - 300 - 40 * Math.sin(x / 70)) / 60) ** 2)); return mix(c, [250, 228, 236], clamp01(smooth(0.42, 0.7, n) * 0.55 + band * 0.35)); } }, stars: glowStars(WHITE), ring: ROSE_GOLD(8),
  });
  add('aube-fine', 'Aube · filet fin', 'Même ciel, cerclage réduit à un filet d’or rose : plus léger, plus moderne.', {
    r: 224, sky: { color: verticalSky({ stops: AUBE, rim: [255, 226, 220], rimAmt: 0.22 }) }, stars: glowStars(WHITE), ring: ROSE_GOLD(4, 227),
  });

  function renderAll(cb) {
    const out = {};
    for (const v of V) out[v.id] = { png: root.LogosCiel.render(v).toDataURL('image/png'), size: 512 };
    cb(out);
  }
  root.LogosAube = { VARIANTS: V, renderAll, PICK: { splash: ['aube', 'crepuscule', 'lever-de-soleil', 'aube-encree'], home: ['aube', 'aube-abricot', 'crepuscule'], tabs: ['aube', 'crepuscule', 'aube-abricot'] } };
}(window));
