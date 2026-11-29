// Labo Eraser — kit d'interface de Dream Map dans la DA du logo retenu (Crépuscule · double filet) :
// or rose en relief, émail crépuscule, double filet comme motif commun. Rendu relief, 512 × 512, détouré.
(function (root) {
  'use strict';
  const { TAU, createLayers, render, clamp01, smooth, sample, getFields } = root.Relief;
  const { circle, poly, smoothPath } = root.Helpers;
  const Pr = root.Props;
  const { metal, glow, mix, shade } = root.Armory.kit;
  const { sparkle, crescentPath, softStar } = root.Logos.kit;
  const C = 256;

  const ROSE = { kind: 'gold', metal: 0.95, rough: 0.28 };
  const CREP = [[24, 20, 56], [58, 46, 112], [140, 96, 150], [222, 150, 132]];
  const NIGHT = [[22, 18, 52], [40, 32, 86], [74, 54, 120]];
  // Deux tons : « rose » (sur fond sombre) et « encre » (sur les boutons abricot).
  const TONE = {
    rose: { col: '#d49a84', mat: ROSE, light: '#ecc0aa', dark: '#9a5e4e' },
    encre: { col: '#2c2250', mat: { kind: 'glass', metal: 0, rough: 0.32 }, light: '#4a3a7e', dark: '#1a1434' },
    abricot: { col: '#e39652', mat: ROSE, light: '#f4c088', dark: '#a8602e' },
    danger: { col: '#e27482', mat: ROSE, light: '#f4a6ae', dark: '#a0404e' },
  };
  const ramp = (stops, t) => { t = clamp01(t); const n = stops.length - 1; const k = Math.min(n - 1, Math.floor(t * n)); return mix(stops[k], stops[k + 1], t * n - k); };

  /* ---------- matières ---------- */
  const gold = (L, path, z, tone = 'rose', o = {}) => metal(L, path, z, o.col || TONE[tone].col, TONE[tone].mat, { radius: o.radius ?? 10, lift: o.lift ?? 0.12, rule: o.rule });
  const goldTube = (L, path, w, z, tone = 'rose') => L.tube(path, w, { albedo: TONE[tone].col, base: z, peak: z + 0.16, ...TONE[tone].mat });
  function enamel(L, path, z, stops, y0, y1, o = {}) {
    const f = getFields();
    Pr.pillow(L, path, { base: z, lift: o.lift ?? 0.06, radius: o.radius ?? 16, kind: 'glass', rough: 0.28, rule: o.rule,
      color: (x, y, t) => shade(ramp(stops, (y - y0) / (y1 - y0)), (0.84 + 0.2 * t) * (0.95 + 0.08 * sample(f.mid, x * 0.95, y * 0.95))) });
  }
  const filet = (L, r, w, z = 0.42, cx = C, cy = C) => L.torus(cx, cy, r, r, 0, w / r, { albedo: '#d49a84', base: z, peak: z + 0.14, ...ROSE });
  const star4 = (x, y, r, inner = 0.3, rot = 0) => { const p = []; for (let k = 0; k < 8; k += 1) { const a = rot + (k / 8) * TAU - Math.PI / 2; const rr = k % 2 ? r * inner : r; p.push([x + Math.cos(a) * rr, y + Math.sin(a) * rr]); } return p; };
  const rr = (x, y, w, h, r) => (ctx) => { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); };

  /* ---------- boutons ronds de la carte : émail de nuit dans un double filet ---------- */
  function mapButton(glyph) {
    return (L) => {
      enamel(L, circle(214), 0.3, NIGHT, 40, 470, { radius: 30, lift: 0.08 });
      filet(L, 214, 12); filet(L, 248, 16);
      glyph(L);
    };
  }
  const plusGlyph = (L, tone = 'rose', s = 1) => { goldTube(L, poly([[C - 92 * s, C], [C + 92 * s, C]], false), 50 * s, 0.46, tone); goldTube(L, poly([[C, C - 92 * s], [C, C + 92 * s]], false), 50 * s, 0.48, tone); };
  const minusGlyph = (L) => goldTube(L, poly([[C - 92, C], [C + 92, C]], false), 50, 0.46);
  const recenterGlyph = (L) => { gold(L, poly(star4(C, C, 124, 0.32)), 0.44, 'rose', { radius: 14, lift: 0.16 }); L.dome(C, C, 22, { albedo: '#fff0e4', base: 0.6, peak: 0.66, kind: 'glass', rough: 0.15, emissive: 'rgba(255,220,200,0.8)' }); };

  /* ---------- boussole ---------- */
  function compass(L, bare = 0) {
    if (!bare) enamel(L, circle(196), 0.3, CREP, 60, 452, { radius: 20 });
    if (!bare) for (let k = 0; k < 72; k += 1) { const a = (k / 72) * TAU; const long = k % 9 === 0; L.engrave(poly([[C + Math.cos(a) * (long ? 168 : 180), C + Math.sin(a) * (long ? 168 : 180)], [C + Math.cos(a) * 192, C + Math.sin(a) * 192]], false), long ? 3 : 1.8, 0.3, { albedo: '#f4d8cc' }); }
    if (bare < 2) { filet(L, 200, 8); filet(L, 232, 10); }
    if (bare === 1) for (let k = 0; k < 36; k += 1) { const a = (k / 36) * TAU; const long = k % 9 === 0; goldTube(L, poly([[C + Math.cos(a) * (long ? 204 : 210), C + Math.sin(a) * (long ? 204 : 210)], [C + Math.cos(a) * 222, C + Math.sin(a) * 222]], false), long ? 8 : 5, 0.4); }
    const branch = (a, len, w, z) => {
      const tip = [C + Math.cos(a) * len, C + Math.sin(a) * len], l = [C + Math.cos(a - Math.PI / 2) * w, C + Math.sin(a - Math.PI / 2) * w], r = [C + Math.cos(a + Math.PI / 2) * w, C + Math.sin(a + Math.PI / 2) * w];
      metal(L, poly([[C, C], l, tip]), z, TONE.rose.light, ROSE, { radius: 4, lift: 0.06 });
      metal(L, poly([[C, C], tip, r]), z, TONE.rose.dark, ROSE, { radius: 4, lift: 0.06 });
    };
    for (let k = 0; k < 4; k += 1) branch((k / 4) * TAU + Math.PI / 4, 128, 24, 0.44);
    for (let k = 0; k < 4; k += 1) branch((k / 4) * TAU - Math.PI / 2, k === 0 ? 214 : 226, 34, 0.5);
    L.dome(C, C, 26, { albedo: '#d49a84', base: 0.62, peak: 0.72, ...ROSE });
    L.dome(C, C, 11, { albedo: '#ffe8dc', base: 0.72, peak: 0.76, kind: 'glass', rough: 0.15, emissive: 'rgba(255,214,196,0.7)' });
    // Étoile polaire au bout du nord.
    glow(L, C, 30, 40, 'rgba(255,220,200,0.4)'); sparkle(L, C, 30, 26, 0.7, '#fff4ec', 'rgba(255,226,210,0.95)');
  }

  /* ---------- lunes ---------- */
  function moonGold(L) {
    const f = getFields();
    Pr.pillow(L, crescentPath(236, 262, 206, 318, 214, 178), { base: 0.36, lift: 0.18, radius: 34, ...ROSE, color: (x, y, t) => shade(mix([150, 96, 84], [238, 188, 166], t), 0.9 + 0.14 * sample(f.mid, x * 0.95, y * 0.95)) });
    for (const [x, y, r] of [[118, 300, 18], [150, 384, 12], [100, 220, 10], [196, 430, 9]]) L.engrave(circle(r, x, y), 3, 0.2);
    glow(L, 366, 150, 70, 'rgba(255,214,196,0.35)'); sparkle(L, 366, 150, 46, 0.5, '#fff2e8', 'rgba(255,224,206,0.95)');
  }
  function moonCrepuscule(L) {
    const path = crescentPath(236, 262, 206, 318, 214, 178);
    enamel(L, path, 0.36, CREP, 60, 470, { radius: 30, lift: 0.14 });
    scatter(L, path, 22, 5);
    // Liseré d'or rose sur tout le contour.
    L.stroke(path, 10, { albedo: '#d49a84', height: 0.52, ...ROSE });
    glow(L, 366, 150, 70, 'rgba(255,214,196,0.35)'); sparkle(L, 366, 150, 46, 0.5, '#fff2e8', 'rgba(255,224,206,0.95)');
  }
  function scatter(L, path, n, seed) {
    const r = root.Relief.rng(seed); const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d'); path(x); let k = 0, t = 0;
    while (k < n && t < 4000) { t += 1; const px = r() * 512, py = r() * 512; if (!x.isPointInPath(px, py)) continue; L.dome(px, py, 2 + r() * 2.5, { albedo: '#fff4ea', base: 0.5, peak: 0.52, kind: 'glass', rough: 0.2, emissive: 'rgba(255,240,226,0.8)' }); k += 1; }
  }

  /* ---------- barre d'outils ---------- */
  function gear(L, tone = 'rose', bare = false) {
    const pts = []; const teeth = 8;
    for (let i = 0; i < 720; i += 1) { const a = (i / 720) * TAU; const u = ((a / TAU) * teeth + 0.25) % 1; const k = smooth(0.06, 0.16, u) * (1 - smooth(0.44, 0.54, u)); const rad = 176 + 54 * k; pts.push([C + Math.cos(a) * rad, C + Math.sin(a) * rad]); }
    gold(L, (ctx) => { poly(pts)(ctx); ctx.moveTo(C + 84, C); ctx.arc(C, C, 84, 0, TAU, true); }, 0.34, tone, { radius: 18, lift: 0.16, rule: 'evenodd' });
    if (tone === 'rose' && !bare) { enamel(L, circle(84), 0.3, CREP, C - 84, C + 84, { radius: 14 }); sparkle(L, C, C, 30, 0.42, '#fff2e8', 'rgba(255,224,206,0.8)'); }
    L.torus(C, C, 140, 140, 0, 6 / 140, { albedo: TONE[tone].dark, base: 0.47, peak: 0.5, ...TONE[tone].mat });
  }
  function micro(L, tone = 'rose', k = 1) {
    const T = (x, y) => [C + (x - C) * k, C + (y - C) * k];
    const body = (ctx) => { const [x, y] = T(C - 74, 46); ctx.beginPath(); ctx.roundRect(x, y, 148 * k, 262 * k, 74 * k); };
    if (tone === 'rose') { enamel(L, body, 0.34, NIGHT, T(0, 46)[1], T(0, 308)[1], { radius: 40 * k, lift: 0.14 }); L.stroke(body, 14 * k, { albedo: TONE.rose.col, height: 0.5, ...ROSE }); for (let y = 120; y <= 250; y += 26) goldTube(L, poly([T(C - 50, y), T(C + 50, y)], false), 9 * k, 0.48); }
    else gold(L, body, 0.34, tone, { radius: 40 * k, lift: 0.16 });
    const [ax, ay] = T(C, 230);
    goldTube(L, (ctx) => { ctx.beginPath(); ctx.arc(ax, ay, 118 * k, 0.08, Math.PI - 0.08); }, 30 * k, 0.4, tone);
    goldTube(L, poly([T(C, 350), T(C, 440)], false), 30 * k, 0.4, tone);
    goldTube(L, poly([T(C - 86, 452), T(C + 86, 452)], false), 32 * k, 0.42, tone);
  }
  function phone(L, tone = 'rose') {
    gold(L, (ctx) => { ctx.beginPath(); ctx.roundRect(C - 124, 34, 248, 444, 46); ctx.roundRect(C - 98, 72, 196, 368, 24); }, 0.36, tone, { radius: 12, lift: 0.14, rule: 'evenodd' });
    if (tone === 'rose') { enamel(L, rr(C - 98, 72, 196, 368, 24), 0.32, CREP, 72, 440, { radius: 10 }); for (const [x, y, s] of [[C - 30, 170, 16], [C + 40, 240, 11], [C - 10, 320, 9]]) sparkle(L, x, y, s, 0.4, '#fff2e8', 'rgba(255,224,206,0.85)'); L.stroke(poly([[C - 30, 170], [C + 40, 240], [C - 10, 320]], false), 2.4, { albedo: '#ffe0cc', height: 0.36, kind: 'glass', emissive: 'rgba(255,214,190,0.5)' }); }
    goldTube(L, poly([[C - 26, 54], [C + 26, 54]], false), 10, 0.5, tone);
  }
  function mapIcon(L, tone = 'rose') {
    const xs = [70, 194, 318, 442], top = [124, 92, 124, 92], bot = [420, 388, 420, 388];
    for (let k = 0; k < 3; k += 1) {
      const path = poly([[xs[k], top[k]], [xs[k + 1], top[k + 1]], [xs[k + 1], bot[k + 1]], [xs[k], bot[k]]]);
      metal(L, path, 0.36, k % 2 ? TONE[tone].dark : TONE[tone].light, TONE[tone].mat, { radius: 8, lift: 0.08 });
    }
    // Itinéraire en pointillés et étoile d'arrivée.
    L.engrave(smoothPath([[110, 360], [170, 300], [240, 320], [300, 230], [380, 200]], false), 8, 0.4, { dash: [14, 14], albedo: tone === 'rose' ? '#6a3a30' : '#100c20' });
    gold(L, poly(star4(388, 192, 44, 0.34)), 0.5, tone, { radius: 6, lift: 0.08, col: tone === 'rose' ? '#f4d0be' : '#4a3a7e' });
  }
  function bookIcon(L, tone = 'rose') {
    const page = (s) => (ctx) => { ctx.beginPath(); ctx.moveTo(C, 140); ctx.quadraticCurveTo(C + s * 90, 96, C + s * 214, 116); ctx.lineTo(C + s * 214, 384); ctx.quadraticCurveTo(C + s * 90, 364, C, 410); ctx.closePath(); };
    const cover = (ctx) => { ctx.beginPath(); ctx.moveTo(C, 162); ctx.quadraticCurveTo(C - 110, 126, C - 236, 144); ctx.lineTo(C - 236, 414); ctx.quadraticCurveTo(C - 110, 396, C, 440); ctx.quadraticCurveTo(C + 110, 396, C + 236, 414); ctx.lineTo(C + 236, 144); ctx.quadraticCurveTo(C + 110, 126, C, 162); ctx.closePath(); };
    gold(L, cover, 0.32, tone, { radius: 10, lift: 0.1 });
    for (const s of [-1, 1]) {
      if (tone === 'rose') enamel(L, page(s), 0.4, [[250, 226, 214], [236, 196, 190]], 100, 410, { radius: 22, lift: 0.08 });
      else gold(L, page(s), 0.4, tone, { col: TONE.encre.light, radius: 18, lift: 0.08 });
      for (let k = 0; k < 4; k += 1) { const y = 180 + k * 46; L.engrave(poly([[C + s * 40, y + 6], [C + s * 176, y - 6]], false), 7, 0.26, { albedo: tone === 'rose' ? '#c08c86' : '#120e24' }); }
    }
    L.engrave(poly([[C, 140], [C, 410]], false), 6, 0.4);
  }
  function plusNew(L, tone = 'rose') {
    plusGlyph(L, tone, 1.5);
    gold(L, poly(star4(420, 96, 64, 0.3)), 0.5, tone, { radius: 6, lift: 0.08, col: tone === 'rose' ? '#f4d0be' : '#4a3a7e' });
  }


  /* ---------- actions ---------- */
  const chevron = (d) => (L) => goldTube(L, poly([[C + 56 * d, 112], [C - 64 * d, C], [C + 56 * d, 400]], false), 66, 0.42);
  const closeX = (L) => { goldTube(L, poly([[140, 140], [372, 372]], false), 62, 0.42); goldTube(L, poly([[372, 140], [140, 372]], false), 62, 0.46); };
  function trash(L, tone = 'danger') {
    gold(L, rr(206, 58, 100, 56, 22), 0.32, tone, { radius: 10 });
    gold(L, rr(104, 104, 304, 50, 20), 0.38, tone, { radius: 12 });
    gold(L, poly([[140, 176], [372, 176], [346, 462], [166, 462]]), 0.36, tone, { radius: 16, lift: 0.14 });
    for (const x of [-56, 0, 56]) L.engrave(poly([[C + x, 220], [C + x * 0.92, 418]], false), 14, 0.4);
  }
  const boltPts = [[300, 34], [136, 290], [246, 290], [206, 478], [384, 206], [272, 206], [334, 34]];
  const bolt = (tone) => (L) => gold(L, poly(boltPts), 0.38, tone, { radius: 14, lift: 0.14 });
  function bigMic(L) {
    const f = getFields();
    Pr.pillow(L, circle(214), { base: 0.3, lift: 0.12, radius: 40, kind: 'glass', rough: 0.3, color: (x, y, t) => shade(ramp([[244, 182, 120], [222, 142, 80], [190, 110, 60]], (y - 40) / 430), (0.86 + 0.18 * t) * (0.96 + 0.06 * sample(f.mid, x * 0.95, y * 0.95))) });
    filet(L, 214, 12); filet(L, 248, 16);
    micro(L, 'encre', 0.62);
  }

  /* ---------- personnes, lieux ---------- */
  function person(L, tone = 'rose') {
    gold(L, circle(84, C, 160), 0.36, tone, { radius: 40, lift: 0.18 });
    gold(L, (ctx) => { ctx.beginPath(); ctx.ellipse(C, 470, 178, 196, 0, Math.PI, TAU); ctx.closePath(); }, 0.34, tone, { radius: 40, lift: 0.16 });
  }
  function imaginary(L, tone = 'rose') {
    for (const [x, y, r] of [[226, 290, 168], [394, 122, 78], [400, 392, 52]]) { glow(L, x, y, r * 0.9, 'rgba(255,214,200,0.25)'); gold(L, poly(star4(x, y, r, 0.3)), 0.38, tone, { radius: Math.max(6, r * 0.12), lift: 0.12 }); }
    L.dome(226, 290, 16, { albedo: '#fff0e6', base: 0.54, peak: 0.58, kind: 'glass', rough: 0.15, emissive: 'rgba(255,226,210,0.8)' });
  }
  function realPlace(L) {
    enamel(L, circle(206), 0.32, CREP, 50, 462, { radius: 30, lift: 0.16 });
    const inside = (ctx) => { ctx.beginPath(); ctx.arc(C, C, 200, 0, TAU); };
    const t = (path) => L.tube(path, 11, { albedo: '#d49a84', base: 0.5, peak: 0.6, ...ROSE, clip: inside });
    t((ctx) => { ctx.beginPath(); ctx.ellipse(C, C, 96, 206, 0, 0, TAU); }); t(poly([[C, 40], [C, 472]], false)); t(poly([[40, C], [472, C]], false));
    for (const y of [140, 372]) t(poly([[40, y], [472, y]], false));
    filet(L, 214, 16);
  }
  function boat(L) {
    goldTube(L, poly([[C, 62], [C, 330]], false), 18, 0.42);
    enamel(L, poly([[274, 76], [274, 306], [430, 306]]), 0.38, [[236, 206, 226], [222, 150, 132]], 76, 306, { radius: 12, lift: 0.08 });
    enamel(L, poly([[238, 112], [238, 306], [104, 306]]), 0.36, [[214, 190, 230], [176, 132, 170]], 112, 306, { radius: 12, lift: 0.08 });
    gold(L, poly([[70, 332], [442, 332], [372, 424], [140, 424]]), 0.4, 'rose', { radius: 18, lift: 0.14 });
    goldTube(L, (ctx) => { ctx.beginPath(); for (let x = 60; x <= 452; x += 4) { const y = 462 + 12 * Math.sin((x - 60) / 32); x === 60 ? ctx.moveTo(x, y) : ctx.lineTo(x, y); } }, 16, 0.34);
  }

  /* ---------- médias ---------- */
  function imageIcon(L) {
    gold(L, (ctx) => { ctx.beginPath(); ctx.roundRect(52, 84, 408, 344, 42); ctx.roundRect(88, 120, 336, 272, 18); }, 0.36, 'rose', { radius: 12, lift: 0.12, rule: 'evenodd' });
    enamel(L, rr(88, 120, 336, 272, 18), 0.3, CREP, 120, 392, { radius: 8 });
    gold(L, poly([[88, 392], [196, 250], [260, 318], [330, 222], [424, 344], [424, 392]]), 0.38, 'rose', { radius: 10, lift: 0.08, col: '#c08672' });
    sparkle(L, 352, 172, 26, 0.42, '#fff2e8', 'rgba(255,224,206,0.85)');
  }
  function musicIcon(L) {
    gold(L, poly([[188, 96], [434, 52], [434, 128], [188, 172]]), 0.4, 'rose', { radius: 10, lift: 0.1 });
    goldTube(L, poly([[204, 120], [204, 380]], false), 32, 0.38); goldTube(L, poly([[418, 80], [418, 340]], false), 32, 0.38);
    for (const [x, y] of [[148, 392], [362, 352]]) gold(L, (ctx) => { ctx.beginPath(); ctx.ellipse(x, y, 74, 54, -0.4, 0, TAU); }, 0.38, 'rose', { radius: 26, lift: 0.16 });
  }
  function filmIcon(L) {
    gold(L, (ctx) => { ctx.beginPath(); ctx.roundRect(70, 50, 372, 412, 36); ctx.roundRect(148, 92, 216, 328, 12); }, 0.36, 'rose', { radius: 12, lift: 0.12, rule: 'evenodd' });
    enamel(L, rr(148, 92, 216, 328, 12), 0.3, CREP, 92, 420, { radius: 8 });
    L.stroke(poly([[148, C], [364, C]], false), 12, { albedo: '#d49a84', height: 0.44, ...ROSE });
    for (let k = 0; k < 5; k += 1) for (const x of [90, 384]) L.engraveFill(rr(x, 84 + k * 72, 38, 40, 8), 0.45, { albedo: '#2a2040' });
  }
  function fileIcon(L) {
    gold(L, poly([[112, 40], [300, 40], [400, 140], [400, 472], [112, 472]]), 0.34, 'rose', { radius: 14, lift: 0.12 });
    gold(L, poly([[300, 40], [300, 140], [400, 140]]), 0.44, 'rose', { radius: 6, lift: 0.06, col: TONE.rose.light });
    for (let k = 0; k < 4; k += 1) L.engrave(poly([[160, 220 + k * 56], [k === 3 ? 280 : 352, 220 + k * 56]], false), 14, 0.36);
  }
  function linkIcon(L) {
    L.torus(196, 316, 136, 76, -Math.PI / 4, 0.42, { albedo: '#d49a84', base: 0.34, peak: 0.5, ...ROSE });
    L.torus(316, 196, 136, 76, -Math.PI / 4, 0.42, { albedo: '#d49a84', base: 0.42, peak: 0.58, ...ROSE });
  }

  /* ---------- lucidité : phases de lune ---------- */
  const phase = (k) => (L) => {
    const p = k / 5, th = Math.PI * p, R = 206;
    L.paint(circle(R), (x, y, px) => {
      const dx = (x - C) / R, dy = (y - C) / R, d2 = dx * dx + dy * dy, dz = Math.sqrt(Math.max(0, 1 - d2));
      const lit = smooth(-0.04, 0.04, dx * Math.sin(th) - dz * Math.cos(th));
      const light = ramp([[188, 160, 204], [204, 146, 140]], (y - 50) / 410), dark = ramp([[38, 30, 82], [56, 42, 102]], (y - 50) / 410);
      px.rgb = mix(dark, light, lit); px.h = 0.3 + 0.16 * dz; px.hMode = 'set'; px.kind = 'glass'; px.rough = 0.3; px.metal = 0;
    });
    for (const [x, y, r] of [[200, 190, 30], [300, 300, 22], [220, 340, 16]]) L.engrave(circle(r, x, y), 3, 0.08);
    filet(L, 216, 14);
  };

  /* ---------- météo du rêve ---------- */
  const cloudPath = (ox = 0, oy = 0, s = 1) => (ctx) => { ctx.beginPath(); for (const [x, y, r] of [[176, 300, 92], [282, 240, 116], [372, 304, 84]]) { ctx.moveTo(C + (x - C) * s + ox + r * s, C + (y - C) * s + oy); ctx.arc(C + (x - C) * s + ox, C + (y - C) * s + oy, r * s, 0, TAU); } ctx.roundRect(C + (96 - C) * s + ox, C + (300 - C) * s + oy, 340 * s, 96 * s, 48 * s); };
  const cloud = (L, stops, ox = 0, oy = 0, s = 1, z = 0.38) => enamel(L, cloudPath(ox, oy, s), z, stops, 130 + oy, 400 + oy, { radius: 40 * s, lift: 0.14 });
  const PEARL = [[214, 202, 236], [160, 140, 204]], STORM = [[134, 118, 176], [72, 58, 118]];
  function sun(L, x, y, r, z) {
    for (let k = 0; k < 8; k += 1) { const a = (k / 8) * TAU; goldTube(L, poly([[x + Math.cos(a) * r * 1.38, y + Math.sin(a) * r * 1.38], [x + Math.cos(a) * r * 1.9, y + Math.sin(a) * r * 1.9]], false), r * 0.3, z - 0.02); }
    glow(L, x, y, r * 1.5, 'rgba(255,170,120,0.1)');
    Pr.pillow(L, circle(r, x, y), { base: z, lift: 0.14, radius: r * 0.5, kind: 'glass', metal: 0, rough: 0.45, color: (gx, gy, t) => shade(mix([190, 104, 60], [228, 146, 92], t), 1) });
  }
  const mood = [
    (L) => { cloud(L, STORM, 0, -40); gold(L, poly(boltPts.map(([x, y]) => [C + (x - C) * 0.5 + 10, 330 + (y - C) * 0.5 + 40])), 0.5, 'abricot', { radius: 8, lift: 0.1 }); },
    (L) => { cloud(L, [[200, 186, 230], [130, 112, 180]], 0, -40); for (const x of [180, 256, 332]) L.tube(poly([[x + 16, 380], [x - 14, 456]], false), 22, { albedo: '#c4ccf4', base: 0.4, peak: 0.5, kind: 'glass', rough: 0.15 }); },
    (L) => cloud(L, PEARL, 0, 10),
    (L) => { sun(L, 340, 168, 78, 0.34); cloud(L, PEARL, -40, 70, 0.86, 0.44); },
    (L) => sun(L, C, C, 108, 0.36),
  ];

  /* ---------- nouvelles propositions ---------- */
  function moonOutline(L) {
    L.tube(crescentPath(236, 262, 206, 318, 214, 178), 22, { albedo: '#d49a84', base: 0.4, peak: 0.56, ...ROSE });
    sparkle(L, 366, 150, 42, 0.5, '#fff2e8', 'rgba(255,224,206,0.9)');
  }
  // Zoom et recentrage : glyphe seul, fin.
  const thinPlus = (L, k = 1, tone = 'rose') => { goldTube(L, poly([[C - 120 * k, C], [C + 120 * k, C]], false), 40 * k, 0.42, tone); goldTube(L, poly([[C, C - 120 * k], [C, C + 120 * k]], false), 40 * k, 0.44, tone); };
  const thinMinus = (L, k = 1) => goldTube(L, poly([[C - 120 * k, C], [C + 120 * k, C]], false), 40 * k, 0.42);
  const thinStar = (L, k = 1) => { gold(L, poly(star4(C, C, 150 * k, 0.26)), 0.42, 'rose', { radius: 10 * k, lift: 0.14 }); L.dome(C, C, 18 * k, { albedo: '#fff0e4', base: 0.56, peak: 0.6, kind: 'glass', rough: 0.15, emissive: 'rgba(255,220,200,0.7)' }); };
  // Petit bouton carré arrondi : émail de nuit, un seul filet.
  const squareBtn = (glyph) => (L) => { enamel(L, rr(96, 96, 320, 320, 76), 0.3, NIGHT, 96, 416, { radius: 22, lift: 0.06 }); L.tube(rr(96, 96, 320, 320, 76), 10, { albedo: '#d49a84', base: 0.38, peak: 0.48, ...ROSE }); glyph(L, 0.62); };
  // Commande groupée + / − : une gélule verticale.
  function zoomGroup(L) {
    const pill = rr(156, 24, 200, 464, 100);
    enamel(L, pill, 0.3, NIGHT, 24, 488, { radius: 24, lift: 0.06 });
    L.tube(pill, 10, { albedo: '#d49a84', base: 0.38, peak: 0.48, ...ROSE });
    L.stroke(poly([[186, C], [326, C]], false), 4, { albedo: '#d49a84', height: 0.36, ...ROSE });
    goldTube(L, poly([[C - 54, 140], [C + 54, 140]], false), 26, 0.42); goldTube(L, poly([[C, 86], [C, 194]], false), 26, 0.44);
    goldTube(L, poly([[C - 54, 372], [C + 54, 372]], false), 26, 0.42);
  }
  // Nouveau rêve : plus fin et petite étoile, ou étoile marquée d'un plus.
  const newDreamB = (tone) => (L) => { thinPlus(L, 0.92, tone); gold(L, poly(star4(392, 120, 50, 0.28)), 0.48, tone, { radius: 5, lift: 0.08, col: tone === 'rose' ? '#f4d0be' : '#4a3a7e' }); };
  const newDreamC = (tone) => (L) => { gold(L, poly(star4(C, C, 236, 0.4)), 0.36, tone, { radius: 24, lift: 0.14 }); for (const [a, b] of [[[C - 52, C], [C + 52, C]], [[C, C - 52], [C, C + 52]]]) L.engrave(poly([a, b], false), 26, 0.45, { albedo: tone === 'rose' ? '#9a5a48' : '#120e24' }); };
  // Lien : deux maillons en gélule, entrelacés.
  function linkB(L) {
    const stad = (cx, cy) => (ctx) => { ctx.save(); ctx.translate(cx, cy); ctx.rotate(-Math.PI / 4); ctx.beginPath(); ctx.roundRect(-152, -62, 304, 124, 62); ctx.restore(); };
    const A = stad(200, 312), B = stad(312, 200);
    L.tube(A, 34, { albedo: '#d49a84', base: 0.34, peak: 0.5, ...ROSE });
    L.tube(B, 34, { albedo: '#d49a84', base: 0.4, peak: 0.56, ...ROSE, op: 'source-over' });
    L.tube(A, 34, { albedo: '#d49a84', base: 0.42, peak: 0.58, ...ROSE, op: 'source-over', clip: circle(40, 216, 216) });
  }
  // Lucidité, deux styles : lune nue pastel, ou partie éclairée en or rose.
  const phaseB = (k, style) => (L) => {
    const p = k / 5, th = Math.PI * p, R = 200, f = getFields();
    L.paint(circle(R), (x, y, px) => {
      const dx = (x - C) / R, dy = (y - C) / R, d2 = dx * dx + dy * dy, dz = Math.sqrt(Math.max(0, 1 - d2));
      const lit = smooth(-0.05, 0.05, dx * Math.sin(th) - dz * Math.cos(th));
      const mare = smooth(0.5, 0.75, sample(f.low, x * 0.9 + 60, y * 0.9 + 30));
      const dark = mix([30, 24, 66], [46, 36, 92], dz);
      if (style === 'or') {
        const g = shade(mix([170, 104, 88], [236, 182, 160], dz), 1 - 0.16 * mare);
        px.rgb = mix(dark, g, lit); px.kind = lit > 0.5 ? 'gold' : 'glass'; px.metal = lit > 0.5 ? 0.95 : 0; px.rough = lit > 0.5 ? 0.3 : 0.32;
      } else {
        const light = shade(ramp([[170, 146, 204], [200, 140, 136]], (y - 56) / 400), 1 - 0.16 * mare);
        px.rgb = mix(dark, light, lit); px.kind = 'glass'; px.metal = 0; px.rough = 0.4;
      }
      px.h = 0.3 + 0.18 * dz + (lit > 0.5 ? -0.01 * mare : 0); px.hMode = 'set';
    });
    L.torus(C, C, 204, 204, 0, 5 / 204, { albedo: '#d49a84', base: 0.42, peak: 0.5, ...ROSE });
  };
  // Vue PC et retour.
  function desktop(L, tone = 'rose') {
    gold(L, (ctx) => { ctx.beginPath(); ctx.roundRect(40, 70, 432, 290, 34); ctx.roundRect(70, 100, 372, 230, 14); }, 0.36, tone, { radius: 12, lift: 0.14, rule: 'evenodd' });
    if (tone === 'rose') { enamel(L, rr(70, 100, 372, 230, 14), 0.32, CREP, 100, 330, { radius: 10 }); for (const [x, y, s] of [[170, 170, 18], [270, 230, 13], [350, 160, 10]]) sparkle(L, x, y, s, 0.4, '#fff2e8', 'rgba(255,224,206,0.85)'); L.stroke(poly([[170, 170], [270, 230], [350, 160]], false), 2.6, { albedo: '#ffe0cc', height: 0.36, kind: 'glass', emissive: 'rgba(255,214,190,0.5)' }); }
    gold(L, poly([[226, 360], [286, 360], [300, 420], [212, 420]]), 0.34, tone, { radius: 8, lift: 0.08 });
    goldTube(L, poly([[146, 436], [366, 436]], false), 32, 0.38, tone);
  }
  const back = (L) => { goldTube(L, poly([[136, C], [404, C]], false), 50, 0.42); goldTube(L, poly([[262, 126], [130, C], [262, 386]], false), 50, 0.44); };
  // Barre (météo du rêve) : réglette orage → soleil, et son curseur.
  function moodTrack(L) {
    const f = getFields(); const track = rr(24, 222, 464, 68, 34);
    Pr.pillow(L, track, { base: 0.3, lift: 0.08, radius: 20, kind: 'glass', rough: 0.3, color: (x, y, t) => shade(ramp([[72, 58, 120], [138, 120, 186], [206, 194, 232], [226, 168, 140], [232, 160, 92]], (x - 24) / 464), (0.82 + 0.22 * t) * (0.96 + 0.06 * sample(f.mid, x * 0.95, y * 0.95))) });
    L.tube(track, 7, { albedo: '#d49a84', base: 0.4, peak: 0.48, ...ROSE });
    for (let k = 0; k < 5; k += 1) L.dome(70 + k * 93, C, 9, { albedo: '#d49a84', base: 0.42, peak: 0.52, ...ROSE });
  }
  function moodThumb(L) {
    Pr.pillow(L, circle(150), { base: 0.34, lift: 0.2, radius: 60, ...ROSE, color: (x, y, t) => shade(mix([160, 100, 86], [240, 190, 170], t), 1) });
    enamel(L, circle(72), 0.5, CREP, C - 72, C + 72, { radius: 16, lift: 0.08 });
    L.torus(C, C, 74, 74, 0, 6 / 74, { albedo: '#d49a84', base: 0.56, peak: 0.62, ...ROSE });
  }

  /* ---------- sommeil ---------- */
  const PEARL_BED = [[238, 228, 244], [196, 178, 222]];
  function bed(L, moon = false, tone = 'rose') {
    const ink = tone === 'encre';
    for (const x of [94, 418]) goldTube(L, poly([[x, 384], [x, 438]], false), 24, 0.34, tone);
    gold(L, rr(56, 168, 56, 226, 22), 0.36, tone, { radius: 12, lift: 0.12 });
    gold(L, rr(404, 254, 48, 140, 18), 0.36, tone, { radius: 10, lift: 0.1 });
    gold(L, rr(70, 334, 380, 56, 18), 0.38, tone, { radius: 12, lift: 0.12 });
    enamel(L, rr(110, 290, 296, 50, 18), 0.4, ink ? [[92, 76, 150], [66, 52, 118]] : PEARL_BED, 290, 340, { radius: 14, lift: 0.08 });
    enamel(L, (ctx) => { ctx.beginPath(); ctx.ellipse(168, 270, 50, 30, -0.08, 0, TAU); }, 0.46, ink ? [[112, 96, 176], [80, 66, 142]] : [[250, 242, 250], [214, 198, 232]], 240, 300, { radius: 16, lift: 0.1 });
    enamel(L, (ctx) => { ctx.beginPath(); ctx.moveTo(212, 336); ctx.lineTo(212, 276); ctx.quadraticCurveTo(300, 232, 410, 262); ctx.lineTo(410, 336); ctx.closePath(); }, 0.48, ink ? [[54, 42, 104], [34, 26, 72]] : CREP, 236, 336, { radius: 16, lift: 0.1 });
    if (moon) {
      Pr.pillow(L, crescentPath(330, 118, 70, 362, 96, 60), { base: 0.4, lift: 0.14, radius: 14, ...ROSE, color: (x, y, t) => shade(mix([160, 100, 86], [238, 188, 166], t), 1) });
      sparkle(L, 424, 78, 22, 0.44, '#fff2e8', 'rgba(255,224,206,0.9)');
    }
  }
  function sleepyMoon(L) {
    const f = getFields();
    Pr.pillow(L, crescentPath(226, 286, 190, 296, 226, 160), { base: 0.36, lift: 0.18, radius: 34, ...ROSE, color: (x, y, t) => shade(mix([150, 96, 84], [238, 188, 166], t), 0.9 + 0.14 * sample(f.mid, x * 0.95, y * 0.95)) });
    // Œil fermé et cils.
    L.engrave((ctx) => { ctx.beginPath(); ctx.arc(128, 300, 34, 0.15 * Math.PI, 0.85 * Math.PI); }, 9, 0.45, { albedo: '#6a3a30' });
    for (const a of [0.3, 0.5, 0.7]) { const t = a * Math.PI; L.engrave(poly([[128 + Math.cos(t) * 36, 300 + Math.sin(t) * 36], [128 + Math.cos(t) * 52, 300 + Math.sin(t) * 52]], false), 6, 0.4, { albedo: '#6a3a30' }); }
    for (const [x, y, sz] of [[322, 214, 84], [394, 136, 62], [446, 76, 44]]) L.text('z', x, y, -0.12, { font: `700 ${sz}px "FreeSerif", serif`, albedo: '#f2d6e6', raise: 0.5, kind: 'glass', rough: 0.2, emissive: 'rgba(255,214,236,0.55)' });
  }
  function alarm(L) {
    for (const x of [150, 362]) Pr.pillow(L, circle(62, x, 128), { base: 0.32, lift: 0.16, radius: 26, ...ROSE, color: (gx, gy, t) => shade(mix([160, 100, 86], [236, 186, 164], t), 1) });
    goldTube(L, poly([[256, 70], [256, 112]], false), 18, 0.36); L.dome(256, 64, 20, { albedo: '#d49a84', base: 0.4, peak: 0.5, ...ROSE });
    for (const [a, b] of [[[170, 400], [124, 462]], [[342, 400], [388, 462]]]) goldTube(L, poly([a, b], false), 28, 0.34);
    enamel(L, circle(164, 256, 280), 0.4, CREP, 116, 444, { radius: 26, lift: 0.1 });
    L.torus(256, 280, 176, 176, 0, 24 / 176, { albedo: '#d49a84', base: 0.46, peak: 0.6, ...ROSE });
    for (let k = 0; k < 12; k += 1) { const a = (k / 12) * TAU; L.dome(256 + Math.cos(a) * 134, 280 + Math.sin(a) * 134, k % 3 ? 6 : 10, { albedo: '#f4d0be', base: 0.5, peak: 0.56, ...ROSE }); }
    goldTube(L, poly([[256, 280], [256, 178]], false), 18, 0.52); goldTube(L, poly([[256, 280], [330, 318]], false), 14, 0.54);
    L.dome(256, 280, 18, { albedo: '#d49a84', base: 0.58, peak: 0.66, ...ROSE });
  }
  function risingSun(L) {
    for (let k = 0; k < 7; k += 1) { const a = Math.PI + ((k + 0.5) / 7) * Math.PI; goldTube(L, poly([[256 + Math.cos(a) * 162, 350 + Math.sin(a) * 162], [256 + Math.cos(a) * 222, 350 + Math.sin(a) * 222]], false), 30, 0.34); }
    Pr.pillow(L, (ctx) => { ctx.beginPath(); ctx.arc(256, 350, 128, Math.PI, TAU); ctx.closePath(); }, { base: 0.36, lift: 0.14, radius: 50, kind: 'glass', metal: 0, rough: 0.45, color: (x, y, t) => shade(mix([190, 104, 60], [228, 146, 92], t), 1) });
    goldTube(L, poly([[36, 362], [476, 362]], false), 28, 0.42);
    goldTube(L, poly([[142, 418], [370, 418]], false), 20, 0.38); goldTube(L, poly([[206, 464], [306, 464]], false), 20, 0.38);
  }

  /* ---------- météo complète ---------- */
  const rain = (L, xs, y0 = 380, y1 = 456) => { for (const x of xs) L.tube(poly([[x + 16, y0], [x - 14, y1]], false), 22, { albedo: '#c4ccf4', base: 0.4, peak: 0.5, kind: 'glass', rough: 0.15 }); };
  const smallBolt = (L, dx = 10, dy = 40) => gold(L, poly(boltPts.map(([x, y]) => [C + (x - C) * 0.5 + dx, 330 + (y - C) * 0.5 + dy])), 0.5, 'abricot', { radius: 8, lift: 0.1 });
  const RAINY = [[200, 186, 230], [130, 112, 180]];
  const weather = {
    soleil: (L) => sun(L, C, C, 108, 0.36),
    'soleil-voile': (L) => { sun(L, 222, 218, 100, 0.34); cloud(L, PEARL, 120, 150, 0.56, 0.46); },
    eclaircie: (L) => { sun(L, 340, 168, 78, 0.34); cloud(L, PEARL, -40, 70, 0.86, 0.44); },
    nuage: (L) => cloud(L, PEARL, 0, 10),
    averse: (L) => { sun(L, 150, 140, 70, 0.34); cloud(L, PEARL, 20, -20, 0.9, 0.44); rain(L, [196, 270, 344], 386, 456); },
    pluie: (L) => { cloud(L, RAINY, 0, -40); rain(L, [180, 256, 332]); },
    neige: (L) => { cloud(L, PEARL, 0, -50); for (const [x, y, r] of [[176, 404, 16], [262, 440, 20], [346, 400, 14], [214, 470, 11], [312, 476, 12]]) { L.dome(x, y, r, { albedo: '#f6f2ff', base: 0.42, peak: 0.52, kind: 'glass', rough: 0.2 }); } },
    orage: (L) => { cloud(L, STORM, 0, -40); smallBolt(L); },
    'orage-pluie': (L) => { cloud(L, STORM, 0, -50); smallBolt(L, 10, 30); rain(L, [150, 360], 372, 446); },
    tornade: (L) => {
      const f = getFields();
      for (let k = 0; k < 7; k += 1) { const y = 80 + k * 56, w = 360 - k * 46, x = C + Math.sin(k * 0.9) * 14 * k; Pr.pillow(L, (ctx) => { ctx.beginPath(); ctx.ellipse(x, y, w / 2, 26, 0, 0, TAU); }, { base: 0.34 + k * 0.02, lift: 0.1, radius: 16, kind: 'glass', rough: 0.3, color: (gx, gy, t) => shade(mix([112, 102, 150], [184, 172, 214], t), 0.95 + 0.08 * sample(f.mid, gx * 0.95, gy * 0.95)) }); }
    },
    'arc-en-ciel': (L) => {
      // Un seul arc d'émail au dégradé crépuscule, bordé de deux filets d'or rose, posé sur deux nuages.
      const cx = C, cy = 384, r0 = 116, r1 = 206;
      Pr.pillow(L, (ctx) => { ctx.beginPath(); ctx.arc(cx, cy, r1, Math.PI, TAU); ctx.arc(cx, cy, r0, TAU, Math.PI, true); ctx.closePath(); }, { base: 0.34, lift: 0.12, radius: 22, kind: 'glass', rough: 0.25,
        color: (x, y, t) => shade(ramp([[118, 94, 186], [184, 114, 168], [226, 144, 118], [232, 186, 112]], (Math.hypot(x - cx, y - cy) - r0) / (r1 - r0)), 0.86 + 0.18 * t) });
      for (const r of [r0, r1]) L.tube((ctx) => { ctx.beginPath(); ctx.arc(cx, cy, r, Math.PI, TAU); }, 9, { albedo: '#d49a84', base: 0.42, peak: 0.52, ...ROSE });
      cloud(L, PEARL, -160, 124, 0.44, 0.5); cloud(L, PEARL, 160, 124, 0.44, 0.5);
      sparkle(L, 256, 140, 20, 0.5, '#fff2e8', 'rgba(255,224,206,0.9)');
    },
  };
  const WEATHER_NAMES = { soleil: 'Soleil', 'soleil-voile': 'Soleil voilé', eclaircie: 'Éclaircie', nuage: 'Nuageux', averse: 'Averse', pluie: 'Pluie', neige: 'Neige', orage: 'Orage', 'orage-pluie': 'Orage et pluie', tornade: 'Tornade', 'arc-en-ciel': 'Arc-en-ciel' };

  /* ---------- humeur : visages ---------- */
  const INK = '#3a2550';
  const FACE = [[236, 184, 150], [214, 136, 124]];
  function faceKit(L, rot = 0) {
    const cx = C, cy = 262, cs = Math.cos(rot), sn = Math.sin(rot);
    const M = ([x, y]) => [cx + x * cs - y * sn, cy + x * sn + y * cs];
    const arcP = (x, y, r, a0, a1, n = 24) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / n; return M([x + Math.cos(a) * r, y + Math.sin(a) * r]); });
    const ellP = (x, y, rx, ry, n = 40) => Array.from({ length: n }, (_, i) => { const a = (i / n) * TAU; return M([x + Math.cos(a) * rx, y + Math.sin(a) * ry]); });
    const K = {
      M,
      disc: (stops = FACE) => { enamel(L, circle(200, cx, cy), 0.3, stops, 62, 462, { radius: 40, lift: 0.16 }); L.torus(cx, cy, 204, 204, 0, 7 / 204, { albedo: '#d49a84', base: 0.4, peak: 0.48, ...ROSE }); },
      line: (pts, w = 14) => L.engrave(smoothPath(pts.map(M), false), w, 0.3, { albedo: INK }),
      arc: (x, y, r, a0, a1, w = 14) => L.engrave(poly(arcP(x, y, r, a0, a1), false), w, 0.3, { albedo: INK }),
      fill: (pts, col = INK) => L.engraveFill(poly(pts), 0.25, { albedo: col }),
      dot: (x, y, rx, ry = rx) => L.engraveFill(poly(ellP(x, y, rx, ry)), 0.25, { albedo: INK }),
      white: (x, y, rx, ry = rx) => L.fill(poly(ellP(x, y, rx, ry)), { albedo: '#fbf6f4', height: 0.47, kind: 'glass', rough: 0.2 }),
      happyEyes: () => { K.arc(-72, -14, 28, Math.PI * 1.1, Math.PI * 1.9); K.arc(72, -14, 28, Math.PI * 1.1, Math.PI * 1.9); },
      sadEyes: () => { K.arc(-72, -40, 28, Math.PI * 0.15, Math.PI * 0.85); K.arc(72, -40, 28, Math.PI * 0.15, Math.PI * 0.85); },
      dotEyes: () => { K.dot(-70, -24, 17, 23); K.dot(70, -24, 17, 23); },
      squeeze: () => { K.line([[-104, -52], [-56, -26], [-104, 0]], 14); K.line([[104, -52], [56, -26], [104, 0]], 14); },
      smile: (r = 72, y = 40) => K.arc(0, y, r, Math.PI * 0.18, Math.PI * 0.82, 15),
      frown: (r = 62, y = 140) => K.arc(0, y, r, Math.PI * 1.22, Math.PI * 1.78, 15),
      blush: () => { for (const s of [-1, 1]) L.fill(poly(ellP(s * 118, 52, 36, 22)), { albedo: '#f2909e', alpha: 0.55, keepMaterial: true }); },
      grin: (teeth = true) => { const pts = arcP(0, 40, 92, 0.05 * Math.PI, 0.95 * Math.PI, 30); K.fill(pts); if (teeth) L.fill(poly([M([-78, 52]), M([78, 52]), M([70, 76]), M([-70, 76])]), { albedo: '#fbf6f4', height: 0.46, kind: 'glass', rough: 0.2 }); L.fill(poly(arcP(0, 118, 40, 1.15 * Math.PI, 1.85 * Math.PI, 16)), { albedo: '#e06a82', height: 0.45, kind: 'glass', rough: 0.3 }); },
      tear: (x, y, len = 150) => L.taper([M([x, y]), M([x + (x > 0 ? 18 : -18), y + len * 0.5]), M([x + (x > 0 ? 30 : -30), y + len])], [18, 26], { albedo: '#5f86d4', base: 0.48, peak: 0.56, kind: 'glass', rough: 0.25 }),
      hand: (x, y, rot2 = 0, s = 1) => { const [hx, hy] = M([x, y]); gold(L, (ctx) => { ctx.beginPath(); ctx.ellipse(hx, hy, 52 * s, 70 * s, rot + rot2, 0, TAU); }, 0.5, 'rose', { radius: 20, lift: 0.14 }); for (let k = -1; k <= 1; k += 1) L.engrave(poly([M([x + k * 18 * s - 4, y - 50 * s]), M([x + k * 18 * s, y - 6 * s])], false), 4, 0.25); },
      heart: (x, y, r, col = '#e8768e') => { const [hx, hy] = M([x, y]); Pr.pillow(L, (ctx) => { ctx.beginPath(); ctx.moveTo(hx, hy + r * 0.9); ctx.bezierCurveTo(hx - r * 1.4, hy - r * 0.1, hx - r * 0.7, hy - r * 1.2, hx, hy - r * 0.45); ctx.bezierCurveTo(hx + r * 0.7, hy - r * 1.2, hx + r * 1.4, hy - r * 0.1, hx, hy + r * 0.9); ctx.closePath(); }, { base: 0.5, lift: 0.12, radius: r * 0.45, ...ROSE, color: (gx, gy, t) => shade(hexArr(col), 0.75 + 0.35 * t) }); },
    };
    return K;
  }
  const hexArr = (h) => { const v = parseInt(h.slice(1), 16); return [(v >> 16) & 255, (v >> 8) & 255, v & 255]; };
  const faces = {
    colere: ['Colère', (L) => { const K = faceKit(L); K.disc([[230, 120, 112], [186, 66, 84]]); K.line([[-118, -84], [-42, -52]], 16); K.line([[118, -84], [42, -52]], 16); K.dot(-66, -18, 16, 20); K.dot(66, -18, 16, 20); K.frown(66, 150); }],
    degout: ['Dégoût', (L) => { const K = faceKit(L); K.disc([[232, 186, 152], [150, 186, 128]]); K.squeeze(); K.line([[-70, 70], [-35, 56], [0, 74], [35, 56], [70, 70]], 14); L.taper([K.M([0, 82]), K.M([-6, 130]), K.M([4, 180])], [34, 24], { albedo: '#9ed08e', base: 0.48, peak: 0.56, kind: 'glass', rough: 0.2 }); }],
    pleurs: ['Pleurs', (L) => { const K = faceKit(L); K.disc(); K.sadEyes(); K.dot(0, 92, 46, 58); K.tear(-84, -20, 170); K.tear(84, -20, 170); }],
    peur: ['Peur', (L) => { const K = faceKit(L); K.disc([[140, 160, 220], [228, 168, 146]]); for (const s of [-1, 1]) { K.white(s * 70, -26, 40, 44); K.dot(s * 70, -26, 10); } K.dot(0, 92, 30, 46); K.hand(-176, 84, 0.3); K.hand(176, 84, -0.3); }],
    soupir: ['Soupir', (L) => { const K = faceKit(L); K.disc(); K.sadEyes(); K.dot(18, 92, 16, 14); cloud(L, PEARL, -150, 210, 0.36, 0.52); cloud(L, PEARL, 150, 214, 0.32, 0.52); }],
    tristesse: ['Tristesse', (L) => { const K = faceKit(L); K.disc([[196, 172, 204], [176, 136, 160]]); K.line([[-112, -66], [-44, -82]], 12); K.line([[112, -66], [44, -82]], 12); K.sadEyes(); K.frown(46, 136); }],
    ennui: ['Ennui', (L) => { const K = faceKit(L); K.disc(); for (const s of [-1, 1]) { K.white(s * 70, -18, 36, 26); K.dot(s * 70, -10, 14, 14); K.line([[s * 70 - 40, -26], [s * 70 + 40, -26]], 12); } K.line([[-46, 92], [-16, 84], [16, 94], [46, 86]], 13); }],
    agacement: ['Agacement', (L) => { const K = faceKit(L); K.disc(); for (const s of [-1, 1]) { K.white(s * 70, -26, 40, 40); K.dot(s * 70, -50, 16, 14); } K.line([[-50, 96], [50, 92]], 14); }],
    gene: ['Gêne', (L) => {
      const f = getFields();
      Pr.pillow(L, (ctx) => { ctx.beginPath(); ctx.arc(C, 250, 190, Math.PI * 0.95, Math.PI * 2.05); ctx.bezierCurveTo(450, 330, 470, 380, 470, 420); ctx.quadraticCurveTo(470, 452, 430, 452); ctx.lineTo(90, 452); ctx.quadraticCurveTo(44, 452, 46, 420); ctx.bezierCurveTo(48, 380, 62, 330, 66, 290); ctx.closePath(); }, { base: 0.3, lift: 0.16, radius: 40, kind: 'glass', rough: 0.28, color: (x, y, t) => shade(ramp(FACE, (y - 60) / 400), (0.84 + 0.2 * t) * (0.95 + 0.08 * sample(f.mid, x * 0.95, y * 0.95))) });
      const K = faceKit(L); K.dot(-64, -40, 16, 20); K.dot(64, -40, 16, 20); K.arc(0, 4, 60, Math.PI * 0.2, Math.PI * 0.8, 14); K.blush();
    }],
    ironie: ['Ironie', (L) => { const K = faceKit(L, Math.PI); K.disc(); K.dotEyes(); K.smile(); }],
    gloussement: ['Gloussement', (L) => { const K = faceKit(L); K.disc(); K.happyEyes(); K.blush(); K.hand(30, 104, 0.9, 1.05); }],
    tendresse: ['Tendresse', (L) => { const K = faceKit(L); K.disc(); K.happyEyes(); K.blush(); K.smile(64, 46); K.hand(-150, 150, -0.5, 0.9); K.hand(150, 150, 0.5, 0.9); }],
    amour: ['Amour', (L) => { const K = faceKit(L); K.disc(); K.happyEyes(); K.blush(); K.smile(64, 46); K.heart(-170, -150, 34); K.heart(176, 60, 38); K.heart(-150, 150, 26); }],
    cool: ['Cool', (L) => { const K = faceKit(L); K.disc(); for (const s of [-1, 1]) { const [x, y] = K.M([s * 74, -28]); L.fill((ctx) => { ctx.beginPath(); ctx.roundRect(x - 62, y - 40, 124, 80, 30); }, { albedo: '#2a2050', height: 0.52, kind: 'glass', rough: 0.08 }); } L.tube(poly([K.M([-14, -36]), K.M([14, -36])], false), 14, { albedo: '#2a2050', base: 0.5, peak: 0.54, kind: 'glass', rough: 0.1 }); K.arc(20, 40, 70, Math.PI * 0.22, Math.PI * 0.75, 15); }],
    emerveille: ['Émerveillement', (L) => { const K = faceKit(L); K.disc(); K.heart(-72, -26, 44); K.heart(72, -26, 44); K.grin(false); }],
    joie: ['Joie', (L) => { const K = faceKit(L); K.disc(); K.happyEyes(); K.grin(true); }],
    'fou-rire': ['Fou rire', (L) => { const K = faceKit(L, -0.5); K.disc(); K.squeeze(); K.grin(true); K.tear(-104, -10, 110); K.tear(104, -10, 110); }],
  };

  /* ---------- clarté du rêve : étoile cachée → étoile éclatante ---------- */
  const DIM = [[196, 186, 222], [150, 134, 196]];
  const clarity = (k) => (L) => {
    if (k === 5) { for (let i = 0; i < 8; i += 1) { const a = (i / 8) * TAU + Math.PI / 8; goldTube(L, poly([[C + Math.cos(a) * 190, 240 + Math.sin(a) * 190], [C + Math.cos(a) * 236, 240 + Math.sin(a) * 236]], false), 12, 0.34); } }
    const star = softStar(C, 240, 172, 0, 0.48);
    Pr.pillow(L, star, { base: 0.36, lift: 0.14, radius: 40, ...ROSE, color: (x, y, t) => shade(mix([170, 106, 90], [244, 196, 170], t), k === 1 ? 0.7 : 1), extra: (x, y, t, px) => { if (k === 5) px.e = [10 * t, 6 * t, 4 * t]; } });
    if (k === 5) glow(L, C, 240, 250, 'rgba(255,190,160,0.16)');
    if (k === 5) for (const [x, y, r] of [[92, 96, 26], [430, 120, 22], [420, 400, 18], [86, 380, 16]]) sparkle(L, x, y, r, 0.5, '#fff2e8', 'rgba(255,226,210,0.95)');
    if (k === 1) cloud(L, DIM, 0, 30, 1.08, 0.5);
    if (k === 2) cloud(L, PEARL, -30, 90, 0.95, 0.5);
    if (k === 3) cloud(L, PEARL, -64, 96, 0.6, 0.5);
  };

  /* ---------- moments de la journée : médaillons de ciel ---------- */
  function moment(L, m) {
    const R = 206, inC = (draw) => (ctx) => { ctx.beginPath(); ctx.arc(C, C, R, 0, TAU); ctx.clip(); ctx.beginPath(); draw(ctx); };
    enamel(L, circle(R), 0.3, m.sky, C - R, C + R, { radius: 18, lift: 0.06 });
    if (m.stars) for (const [x, y, r] of m.stars) sparkle(L, x, y, r, 0.36, '#fff4ea', 'rgba(255,240,226,0.9)');
    if (m.sun) { const [x, y, r, stops] = m.sun; enamel(L, inC((ctx) => ctx.arc(x, y, r, 0, TAU)), 0.36, stops, y - r, y + r, { radius: r * 0.6, lift: 0.12 }); }
    if (m.rays) { const [x, y, r] = m.sun; for (let k = 0; k < 8; k += 1) { const a = (k / 8) * TAU; goldTube(L, poly([[x + Math.cos(a) * r * 1.35, y + Math.sin(a) * r * 1.35], [x + Math.cos(a) * r * 1.8, y + Math.sin(a) * r * 1.8]], false), 14, 0.36); } }
    if (m.moon) { const f = getFields(); Pr.pillow(L, crescentPath(m.moon[0], m.moon[1], m.moon[2], m.moon[0] + m.moon[2] * 0.42, m.moon[1] - m.moon[2] * 0.3, m.moon[2] * 0.86), { base: 0.38, lift: 0.14, radius: 16, ...ROSE, color: (x, y, t) => shade(mix([170, 110, 92], [244, 200, 176], t), 0.92 + 0.12 * sample(f.mid, x * 0.95, y * 0.95)) }); }
    if (m.cloud) enamel(L, cloudPath(m.cloud[0], m.cloud[1], m.cloud[2]), 0.4, PEARL, C + m.cloud[1] - 120 * m.cloud[2], C + m.cloud[1] + 140 * m.cloud[2], { radius: 20, lift: 0.1 });
    enamel(L, inC((ctx) => { ctx.moveTo(30, 360); ctx.quadraticCurveTo(150, 290, 270, 352); ctx.quadraticCurveTo(380, 300, 490, 340); ctx.lineTo(490, 490); ctx.lineTo(30, 490); ctx.closePath(); }), 0.4, m.hill1, 290, 470, { radius: 16, lift: 0.08 });
    enamel(L, inC((ctx) => { ctx.moveTo(30, 410); ctx.quadraticCurveTo(200, 360, 330, 400); ctx.quadraticCurveTo(420, 380, 490, 400); ctx.lineTo(490, 490); ctx.lineTo(30, 490); ctx.closePath(); }), 0.44, m.hill2, 360, 470, { radius: 16, lift: 0.08 });
    filet(L, 212, 12);
  }
  const MOMENTS = {
    aube: { sky: [[108, 98, 186], [214, 150, 188], [252, 198, 168]], sun: [256, 344, 70, [[255, 236, 200], [252, 196, 160]]], stars: [[150, 120, 12], [360, 100, 9]], hill1: [[156, 120, 176], [112, 86, 146]], hill2: [[112, 84, 140], [80, 60, 112]] },
    journee: { sky: [[132, 176, 238], [204, 226, 250]], sun: [330, 164, 58, [[255, 226, 150], [246, 176, 96]]], rays: true, cloud: [-70, -40, 0.5], hill1: [[160, 196, 150], [118, 160, 120]], hill2: [[124, 166, 128], [92, 132, 104]] },
    crepuscule: { sky: [[46, 38, 104], [150, 98, 158], [236, 156, 128]], sun: [210, 352, 64, [[255, 196, 140], [236, 120, 110]]], stars: [[330, 110, 14], [170, 130, 8], [400, 180, 7]], hill1: [[96, 66, 128], [70, 46, 104]], hill2: [[64, 44, 96], [44, 30, 74]] },
    nuit: { sky: [[16, 14, 46], [40, 34, 96]], moon: [316, 168, 66], stars: [[130, 120, 14], [190, 210, 8], [410, 290, 9], [120, 260, 7], [250, 100, 9], [400, 110, 6]], hill1: [[52, 44, 104], [36, 30, 80]], hill2: [[34, 28, 72], [22, 18, 52]] },
  };

  /* ======== Nouvelle série (à valider) ======== */
  const arrowTo = (L, pts, w = 34, head = 78, tone = 'rose', z = 0.46) => {
    goldTube(L, poly(pts, false), w, z, tone);
    const [x1, y1] = pts[pts.length - 1], [x0, y0] = pts[pts.length - 2]; const a = Math.atan2(y1 - y0, x1 - x0);
    goldTube(L, poly([[x1 - Math.cos(a - 0.62) * head, y1 - Math.sin(a - 0.62) * head], [x1, y1], [x1 - Math.cos(a + 0.62) * head, y1 - Math.sin(a + 0.62) * head]], false), w, z + 0.02, tone);
  };
  const arcArrow = (L, cx, cy, r, a0, a1, w = 34, head = 70) => {
    goldTube(L, (ctx) => { ctx.beginPath(); ctx.arc(cx, cy, r, a0, a1, a1 < a0); }, w, 0.44);
    const x = cx + Math.cos(a1) * r, y = cy + Math.sin(a1) * r; const d = a1 + (a1 > a0 ? Math.PI / 2 : -Math.PI / 2);
    goldTube(L, poly([[x - Math.cos(d - 0.62) * head, y - Math.sin(d - 0.62) * head], [x, y], [x - Math.cos(d + 0.62) * head, y - Math.sin(d + 0.62) * head]], false), w, 0.46);
  };
  const outlineR = (L, path, w = 8) => L.stroke(path, w, { albedo: '#d49a84', height: 0.5, ...ROSE });
  function apricotDisc(L) {
    const f = getFields();
    Pr.pillow(L, circle(214), { base: 0.3, lift: 0.12, radius: 40, kind: 'glass', rough: 0.3, color: (x, y, t) => shade(ramp([[244, 182, 120], [222, 142, 80], [190, 110, 60]], (y - 40) / 430), (0.86 + 0.18 * t) * (0.96 + 0.06 * sample(f.mid, x * 0.95, y * 0.95))) });
    filet(L, 214, 12); filet(L, 248, 16);
  }
  const pillowPath = (ctx) => { ctx.beginPath(); ctx.moveTo(60, 200); ctx.quadraticCurveTo(256, 244, 452, 200); ctx.quadraticCurveTo(418, 314, 452, 424); ctx.quadraticCurveTo(256, 382, 60, 424); ctx.quadraticCurveTo(94, 314, 60, 200); ctx.closePath(); };
  const QUAL = [[[132, 126, 176], [96, 90, 140]], [[160, 152, 200], [120, 112, 170]], [[190, 178, 222], [146, 132, 194]], [[218, 182, 218], [176, 136, 194]], [[240, 188, 184], [208, 140, 162]]];
  const quality = (k) => (L) => {
    enamel(L, pillowPath, 0.32, QUAL[k - 1], 200, 424, { radius: 50, lift: k >= 4 ? 0.22 : 0.12 + 0.02 * k });
    if (k <= 2) for (const [a, b] of (k === 1 ? [[[130, 260], [230, 330]], [[300, 250], [380, 350]], [[180, 370], [270, 340]]] : [[[200, 280], [300, 340]]])) L.engrave(poly([a, b], false), 7, 0.2, { albedo: '#6a6098' });
    if (k === 1) goldTube(L, poly([[150, 140], [196, 80], [236, 140], [276, 80], [316, 140], [356, 80]], false), 22, 0.4, 'danger');
    if (k === 2) L.tube(poly([[170, 120], [256, 100], [342, 120]], false), 18, { albedo: '#b0a8d4', base: 0.4, peak: 0.46, kind: 'glass' });
    if (k >= 4) Pr.pillow(L, crescentPath(386, 118, 60, 414, 98, 52), { base: 0.44, lift: 0.14, radius: 14, ...ROSE, color: (x, y, t) => shade(mix([170, 110, 92], [244, 200, 176], t), 1) });
    if (k === 5) { sparkle(L, 120, 110, 30, 0.5, '#fff2e8', 'rgba(255,226,210,0.95)'); sparkle(L, 236, 70, 22, 0.5, '#fff2e8', 'rgba(255,226,210,0.95)'); }
  };
  const ENERGY = [[226, 98, 114], [232, 140, 90], [230, 186, 98], [126, 196, 140], [92, 186, 152]];
  const energy = (k) => (L) => {
    gold(L, (ctx) => { ctx.beginPath(); ctx.roundRect(40, 140, 384, 232, 46); ctx.roundRect(70, 170, 324, 172, 26); }, 0.34, 'rose', { radius: 12, lift: 0.14, rule: 'evenodd' });
    gold(L, rr(424, 208, 50, 96, 18), 0.32, 'rose', { radius: 10 });
    enamel(L, rr(70, 170, 324, 172, 26), 0.3, [[44, 38, 92], [30, 26, 66]], 170, 342, { radius: 10, lift: 0.04 });
    const sw = (324 - 6 * 12) / 5;
    for (let i = 0; i < k; i += 1) { const c = ENERGY[k - 1]; enamel(L, rr(82 + i * (sw + 12), 184, sw, 144, 12), 0.36, [mix(c, [255, 255, 255], 0.12), shade(c, 0.8)], 184, 328, { radius: 12, lift: 0.08 }); }
  };
  function remove(L) {
    enamel(L, circle(196), 0.3, [[200, 184, 236], [150, 132, 204]], 60, 452, { radius: 40, lift: 0.14 });
    for (const [a, b] of [[[176, 176], [336, 336]], [[336, 176], [176, 336]]]) L.tube(poly([a, b], false), 46, { albedo: '#f8eee8', base: 0.5, peak: 0.6, kind: 'glass', rough: 0.2 });
  }
  const check = (L) => goldTube(L, poly([[96, 272], [206, 384], [420, 140]], false), 70, 0.42);
  function complete(L) {
    enamel(L, rr(56, 86, 280, 360, 26), 0.32, [[236, 222, 222], [206, 186, 204]], 86, 446, { radius: 18, lift: 0.08 });
    for (let k = 0; k < 5; k += 1) L.engrave(poly([[96, 160 + k * 52], [k === 4 ? 200 : 296, 160 + k * 52]], false), 10, 0.25, { albedo: '#b8a0b8' });
    const vane = [[452, 40], [400, 120], [340, 210], [286, 300], [244, 380]];
    L.taper(vane, (t) => 12 + 66 * Math.pow(Math.sin(Math.PI * Math.min(1, t * 1.15)), 0.8), { albedo: '#e2d4f4', base: 0.48, peak: 0.6, kind: 'glass', rough: 0.3 });
    goldTube(L, poly([[456, 34], [230, 410]], false), 12, 0.62);
    gold(L, poly([[222, 396], [246, 412], [214, 462]]), 0.6, 'rose', { radius: 4, lift: 0.06 });
    sparkle(L, 176, 446, 26, 0.66, '#fff2e8', 'rgba(255,226,210,0.95)');
  }
  const rot45 = (draw) => (ctx) => { ctx.translate(C, C); ctx.rotate(-Math.PI / 4); ctx.beginPath(); draw(ctx); };
  function pencil(L) {
    enamel(L, rot45((c) => c.roundRect(-110, -46, 232, 92, 10)), 0.34, [[180, 160, 232], [126, 104, 196]], 120, 400, { radius: 18, lift: 0.14 });
    gold(L, rot45((c) => c.rect(118, -48, 38, 96)), 0.4, 'rose', { radius: 8 });
    enamel(L, rot45((c) => c.roundRect(156, -46, 46, 92, [0, 26, 26, 0])), 0.36, [[252, 180, 196], [232, 130, 156]], 40, 200, { radius: 16, lift: 0.12 });
    enamel(L, rot45((c) => { c.moveTo(-110, -46); c.lineTo(-204, 0); c.lineTo(-110, 46); c.closePath(); }), 0.34, [[248, 222, 190], [220, 176, 136]], 300, 470, { radius: 14, lift: 0.1 });
    L.fill(rot45((c) => { c.moveTo(-168, -18); c.lineTo(-206, 0); c.lineTo(-168, 18); c.closePath(); }), { albedo: '#3a2c4e', height: 0.42, kind: 'glass', rough: 0.3, op: 'source-over' });
  }
  const cards = (front) => (L) => {
    const back = rr(66, 66, 250, 250, 44), fr = rr(196, 196, 250, 250, 44);
    if (front) { L.tube(back, 18, { albedo: '#b0a6d8', base: 0.3, peak: 0.38, kind: 'glass', rough: 0.3 }); enamel(L, fr, 0.36, CREP, 196, 446, { radius: 30, lift: 0.14 }); outlineR(L, fr, 10); arrowTo(L, [[110, 460], [110, 360]], 28, 50); }
    else { enamel(L, back, 0.32, CREP, 66, 316, { radius: 30, lift: 0.14 }); outlineR(L, back, 10); L.tube(fr, 18, { albedo: '#b0a6d8', base: 0.4, peak: 0.48, kind: 'glass', rough: 0.3, op: 'source-over' }); arrowTo(L, [[404, 52], [404, 152]], 28, 50); }
  };
  const pinPath = (cx, cy, r, tip) => (ctx) => { const d = tip - cy; const phi = Math.acos(r / d); ctx.beginPath(); ctx.moveTo(cx, tip); ctx.arc(cx, cy, r, Math.PI / 2 + phi, Math.PI / 2 - phi + TAU); ctx.closePath(); };
  function pin(L, cx = C, cy = 200, r = 140, tip = 474) {
    gold(L, pinPath(cx, cy, r, tip), 0.36, 'rose', { radius: 30, lift: 0.18 });
    enamel(L, circle(r * 0.52, cx, cy), 0.48, CREP, cy - r * 0.52, cy + r * 0.52, { radius: 14, lift: 0.08 });
    sparkle(L, cx, cy, r * 0.3, 0.58, '#fff2e8', 'rgba(255,226,210,0.9)');
  }
  function seeOnMap(L) {
    const xs = [60, 190, 322, 452], top = [270, 238, 270, 238], bot = [470, 438, 470, 438];
    for (let k = 0; k < 3; k += 1) metal(L, poly([[xs[k], top[k]], [xs[k + 1], top[k + 1]], [xs[k + 1], bot[k + 1]], [xs[k], bot[k]]]), 0.32, k % 2 ? TONE.rose.dark : TONE.rose.light, ROSE, { radius: 8, lift: 0.08 });
    pin(L, C, 150, 104, 356);
  }
  function dragHand(L) {
    const skin = [[252, 226, 206], [236, 188, 172]];
    const palm = (ctx) => { ctx.beginPath(); ctx.roundRect(170, 262, 210, 200, 80); ctx.moveTo(256 + 34, 300); ctx.roundRect(220, 120, 68, 220, 34); ctx.moveTo(360, 300); ctx.ellipse(130, 352, 40, 72, -0.6, 0, TAU); };
    enamel(L, palm, 0.34, skin, 120, 462, { radius: 30, lift: 0.14 }); outlineR(L, palm, 7);
    for (const x of [306, 344]) L.engrave(poly([[x, 266], [x, 300]], false), 5, 0.2, { albedo: '#c08a78' });
    arrowTo(L, [[196, 92], [86, 92]], 24, 40); arrowTo(L, [[312, 92], [422, 92]], 24, 40);
  }
  const seeMore = (L) => goldTube(L, poly([[200, 116], [330, 256], [200, 396]], false), 40, 0.42);
  const play = (L) => gold(L, (ctx) => { ctx.beginPath(); ctx.moveTo(136, 96); ctx.quadraticCurveTo(130, 76, 152, 86); ctx.lineTo(430, 240); ctx.quadraticCurveTo(452, 256, 430, 272); ctx.lineTo(152, 426); ctx.quadraticCurveTo(130, 436, 136, 416); ctx.closePath(); }, 0.38, 'rose', { radius: 30, lift: 0.16 });
  const pause = (L) => { gold(L, rr(130, 100, 92, 312, 34), 0.38, 'rose', { radius: 26, lift: 0.16 }); gold(L, rr(290, 100, 92, 312, 34), 0.38, 'rose', { radius: 26, lift: 0.16 }); };
  const stop = (L) => gold(L, rr(116, 116, 280, 280, 56), 0.38, 'rose', { radius: 30, lift: 0.16 });
  const openLink = (L) => { goldTube(L, poly([[236, 110], [100, 110], [100, 410], [400, 410], [400, 276]], false), 36, 0.4); arrowTo(L, [[210, 302], [422, 90]], 36, 90); };
  const share = (L) => { goldTube(L, poly([[164, 210], [96, 210], [96, 448], [416, 448], [416, 210], [348, 210]], false), 36, 0.4); arrowTo(L, [[256, 330], [256, 56]], 36, 90); };
  const download = (L) => { goldTube(L, poly([[86, 300], [86, 448], [426, 448], [426, 300]], false), 36, 0.4); arrowTo(L, [[256, 56], [256, 340]], 36, 90); };
  function videoLink(L) {
    enamel(L, rr(40, 116, 432, 280, 92), 0.32, [[246, 150, 158], [214, 96, 116]], 116, 396, { radius: 40, lift: 0.16 });
    const tri = poly([[214, 184], [334, 256], [214, 328]]);
    L.fill(tri, { albedo: '#fff4f0', height: 0.52, kind: 'glass', rough: 0.2, op: 'source-over' });
    L.stroke(tri, 16, { albedo: '#fff4f0', height: 0.52, kind: 'glass', rough: 0.2, op: 'source-over', join: 'round' });
  }
  function emptyImage(L) {
    const fr = rr(60, 96, 392, 320, 42);
    enamel(L, fr, 0.3, [[64, 56, 116], [46, 40, 90]], 96, 416, { radius: 20, lift: 0.06 });
    L.stroke((ctx) => { ctx.beginPath(); ctx.roundRect(74, 110, 364, 292, 32); }, 8, { albedo: '#9a8cd0', height: 0.42, kind: 'glass', dash: [22, 16] });
    L.fill(poly([[100, 380], [200, 260], [262, 320], [330, 236], [414, 380]]), { albedo: '#5e5298', height: 0.36, kind: 'glass', rough: 0.4, op: 'source-over' });
    L.fill(circle(28, 352, 176), { albedo: '#7e70b8', height: 0.36, kind: 'glass', op: 'source-over' });
  }
  function chest(L) {
    enamel(L, rr(70, 250, 340, 200, 26), 0.32, CREP, 250, 450, { radius: 20, lift: 0.12 });
    enamel(L, (ctx) => { ctx.beginPath(); ctx.moveTo(60, 270); ctx.lineTo(60, 230); ctx.quadraticCurveTo(240, 150, 420, 230); ctx.lineTo(420, 270); ctx.closePath(); }, 0.36, [[150, 120, 200], [96, 76, 160]], 180, 270, { radius: 14, lift: 0.1 });
    for (const x of [116, 364]) gold(L, rr(x - 14, 196, 28, 254, 10), 0.42, 'rose', { radius: 6 });
    gold(L, rr(214, 270, 52, 64, 14), 0.46, 'rose', { radius: 8 }); L.engraveFill(circle(9, 240, 296), 0.4);
  }
  const exportI = (L) => { chest(L); arrowTo(L, [[290, 214], [452, 56]], 34, 76); };
  const importI = (L) => { chest(L); arrowTo(L, [[452, 56], [300, 206]], 34, 76); };
  function door(L, x0) {
    const arch = (ctx) => { ctx.beginPath(); ctx.moveTo(x0, 460); ctx.lineTo(x0, 190); ctx.arc(x0 + 110, 190, 110, Math.PI, TAU); ctx.lineTo(x0 + 220, 460); ctx.closePath(); };
    enamel(L, arch, 0.32, CREP, 80, 460, { radius: 20, lift: 0.1 }); outlineR(L, arch, 18);
    L.dome(x0 + 170, 300, 12, { albedo: '#d49a84', base: 0.5, peak: 0.58, ...ROSE });
  }
  const signIn = (L) => { door(L, 250); arrowTo(L, [[40, 300], [276, 300]], 36, 80); };
  const signOut = (L) => { door(L, 42); arrowTo(L, [[230, 300], [470, 300]], 36, 80); };
  const sync = (L) => { cloud(L, PEARL, 0, 26, 0.5, 0.4); arcArrow(L, C, C, 196, Math.PI * 1.12, Math.PI * 1.86); arcArrow(L, C, C, 196, Math.PI * 0.12, Math.PI * 0.86); };
  function lookUpdate(L) {
    enamel(L, circle(112, 214, 214), 0.34, CREP, 102, 326, { radius: 16, lift: 0.08 });
    L.torus(214, 214, 134, 134, 0, 28 / 134, { albedo: '#d49a84', base: 0.42, peak: 0.56, ...ROSE });
    goldTube(L, poly([[318, 318], [440, 440]], false), 56, 0.42);
    sparkle(L, 214, 214, 56, 0.46, '#fff2e8', 'rgba(255,226,210,0.9)');
  }
  const getUpdate = (L) => { cloud(L, PEARL, 0, -40, 1.0, 0.34); arrowTo(L, [[256, 190], [256, 470]], 38, 90, 'rose', 0.56); };
  function restart(L) {
    arcArrow(L, C, C, 186, -Math.PI * 0.3, Math.PI * 1.38, 38, 80);
    Pr.pillow(L, crescentPath(240, 266, 100, 286, 236, 86), { base: 0.4, lift: 0.14, radius: 20, ...ROSE, color: (x, y, t) => shade(mix([170, 110, 92], [244, 200, 176], t), 1) });
  }
  function report(L) {
    enamel(L, rr(80, 50, 300, 400, 26), 0.32, [[236, 222, 222], [206, 186, 204]], 50, 450, { radius: 18, lift: 0.08 });
    for (let k = 0; k < 5; k += 1) L.engrave(poly([[120, 130 + k * 50], [k > 2 ? 250 : 340, 130 + k * 50]], false), 10, 0.25, { albedo: '#b8a0b8' });
    const g = []; for (let i = 0; i < 360; i += 1) { const a = (i / 360) * TAU; const u = ((a / TAU) * 8 + 0.25) % 1; const k = smooth(0.06, 0.16, u) * (1 - smooth(0.44, 0.54, u)); const r = 72 + 24 * k; g.push([380 + Math.cos(a) * r, 380 + Math.sin(a) * r]); }
    gold(L, (ctx) => { poly(g)(ctx); ctx.moveTo(380 + 36, 380); ctx.arc(380, 380, 36, 0, TAU, true); }, 0.5, 'rose', { radius: 12, lift: 0.14, rule: 'evenodd' });
  }
  function shooting(L) {
    for (const [dx, w, a] of [[0, 46, 0.6], [-40, 26, 0.4], [40, 26, 0.4]]) L.taper([[330 + dx * 0.7, 180 + dx * 0.7], [90 + dx, 420 + dx * 0.2]], [w, 2], { albedo: '#f4d6e4', base: 0.34, peak: 0.4, kind: 'glass', rough: 0.2, emissive: (t) => `rgba(255,214,226,${(a * (1 - t)).toFixed(3)})` });
    Pr.pillow(L, softStar(352, 156, 112, 0.2, 0.5), { base: 0.42, lift: 0.16, radius: 30, ...ROSE, color: (x, y, t) => shade(mix([200, 130, 100], [250, 210, 180], t), 1) });
    for (const [x, y, r] of [[120, 120, 30], [200, 60, 18], [460, 330, 22]]) sparkle(L, x, y, r, 0.5, '#fff2e8', 'rgba(255,226,210,0.95)');
  }

  /* ---- qualité du sommeil, piste A : le ciel de la nuit ---- */
  const qualSky = (k) => (L) => {
    const skies = [[[52, 40, 84], [30, 24, 56]], [[48, 42, 96], [30, 26, 66]], [[46, 40, 110], [28, 24, 76]], [[44, 40, 120], [26, 22, 80]], [[60, 50, 140], [34, 28, 92]]];
    enamel(L, circle(206), 0.3, skies[k - 1], 50, 462, { radius: 20, lift: 0.08 });
    const inside = (ctx) => { ctx.beginPath(); ctx.arc(C, C, 200, 0, TAU); };
    const moonAt = (x, y, r) => Pr.pillow(L, crescentPath(x, y, r, x + r * 0.42, y - r * 0.3, r * 0.86), { base: 0.4, lift: 0.14, radius: 16, ...ROSE, color: (gx, gy, t) => shade(mix([170, 110, 92], [244, 200, 176], t), 1) });
    if (k === 1) { cloud(L, STORM, 0, -10, 0.9, 0.4); gold(L, poly(boltPts.map(([x, y]) => [C + (x - C) * 0.44 + 10, 330 + (y - C) * 0.44 + 10])), 0.5, 'abricot', { radius: 8, lift: 0.1 }); }
    if (k === 2) { cloud(L, RAINY, 0, -30, 0.9, 0.4); rain(L, [180, 256, 332], 352, 420); }
    if (k === 3) { moonAt(290, 196, 84); cloud(L, PEARL, -20, 64, 0.6, 0.48); }
    if (k === 4) { moonAt(256, 230, 110); for (const [x, y, r] of [[130, 150, 18], [380, 330, 14], [150, 360, 12]]) sparkle(L, x, y, r, 0.4, '#fff4ea', 'rgba(255,240,226,0.9)'); }
    if (k === 5) { glow(L, 256, 236, 160, 'rgba(255,210,190,0.12)'); moonAt(256, 236, 116); for (const [x, y, r] of [[120, 140, 24], [392, 120, 18], [400, 340, 20], [140, 370, 16], [256, 90, 12], [330, 410, 10], [96, 260, 10]]) sparkle(L, x, y, r, 0.4, '#fff4ea', 'rgba(255,240,226,0.95)'); }
    filet(L, 212, 12);
  };
  /* ---- qualité du sommeil, piste B : la lune endormie ---- */
  const qualMoon = (k) => (L) => {
    const f = getFields();
    if (k === 5) glow(L, 226, 286, 220, 'rgba(255,200,180,0.1)');
    Pr.pillow(L, crescentPath(226, 286, 190, 296, 226, 160), { base: 0.36, lift: 0.18, radius: 34, ...ROSE, color: (x, y, t) => shade(mix(k <= 2 ? [130, 96, 100] : [150, 96, 84], k <= 2 ? [206, 172, 168] : [238, 188, 166], t), 0.9 + 0.14 * sample(f.mid, x * 0.95, y * 0.95)) });
    const ink = '#5a2e2a';
    if (k === 1) { L.fill(circle(30, 128, 290), { albedo: '#fffaf6', height: 0.6, kind: 'glass', op: 'source-over' }); L.engraveFill(circle(12, 132, 292), 0.3, { albedo: '#2a1a30' }); L.engrave((ctx) => { ctx.beginPath(); ctx.arc(128, 300, 40, 0.2 * Math.PI, 0.8 * Math.PI); }, 7, 0.3, { albedo: '#8a5a70' }); L.engrave(poly([[104, 370], [120, 362], [136, 372], [150, 362]], false), 7, 0.35, { albedo: ink }); goldTube(L, poly([[300, 130], [340, 80], [374, 130], [408, 80], [442, 130]], false), 22, 0.4, 'danger'); }
    if (k === 2) { L.engrave(poly([[96, 296], [160, 296]], false), 9, 0.45, { albedo: ink }); L.engrave(poly([[104, 366], [148, 366]], false), 7, 0.35, { albedo: ink }); }
    if (k >= 3) { L.engrave((ctx) => { ctx.beginPath(); ctx.arc(128, 286, 34, 0.15 * Math.PI, 0.85 * Math.PI); }, 9, 0.45, { albedo: ink }); }
    if (k >= 4) L.engrave((ctx) => { ctx.beginPath(); ctx.arc(126, 344, 22, 0.2 * Math.PI, 0.8 * Math.PI); }, 7, 0.35, { albedo: ink });
    if (k === 5) L.fill(circle(20, 164, 338), { albedo: '#ff8fa6', alpha: 0.55, keepMaterial: true });
    const zs = [[], [], [[340, 206, 110]], [[330, 214, 110], [410, 124, 82]], [[330, 214, 112], [410, 124, 84], [462, 56, 60]]][k - 1];
    for (const [x, y, sz] of zs) L.text('z', x, y, -0.12, { font: `700 ${sz}px "FreeSerif", serif`, albedo: '#dcc0f0', raise: 0.5, kind: 'glass', rough: 0.2 });
    if (k === 5) for (const [x, y, r] of [[420, 230, 22], [300, 90, 16]]) sparkle(L, x, y, r, 0.5, '#fff2e8', 'rgba(255,226,210,0.95)');
  };
  /* ---- glisser, piste A : main ouverte d'or rose ; piste B : l'épingle qui se déplace ---- */
  function dragHandB(L) {
    const hand = (ctx) => { ctx.beginPath(); ctx.roundRect(150, 240, 216, 196, 84); for (const [x, top] of [[158, 118], [210, 92], [262, 100], [314, 130]]) { ctx.moveTo(x + 46, top); ctx.roundRect(x, top, 46, 230, 23); } ctx.save(); ctx.translate(150, 340); ctx.rotate(-0.75); ctx.moveTo(26, 0); ctx.roundRect(-26, -120, 52, 150, 26); ctx.restore(); };
    gold(L, hand, 0.36, 'rose', { radius: 20, lift: 0.16 });
    arrowTo(L, [[118, 470], [40, 470]], 22, 36); arrowTo(L, [[394, 470], [472, 470]], 22, 36);
  }
  function dragPin(L) {
    L.stroke((ctx) => { ctx.beginPath(); ctx.moveTo(110, 440); ctx.quadraticCurveTo(170, 330, 300, 420); }, 12, { albedo: '#b0a6d8', height: 0.34, kind: 'glass', dash: [4, 22], cap: 'round' });
    L.tube(pinPath(110, 330, 60, 448), 10, { albedo: '#8c82b8', base: 0.32, peak: 0.38, kind: 'glass', rough: 0.3 });
    pin(L, 320, 190, 112, 420);
  }

  function stats(L, tone = 'rose') {
    const ink = tone === 'encre';
    goldTube(L, poly([[56, 446], [456, 446]], false), 26, 0.4, tone);
    for (const [x, h] of [[86, 150], [206, 270], [326, 200]]) { const p = rr(x, 424 - h, 100, h, 24); enamel(L, p, 0.36, ink ? [[92, 76, 150], [40, 30, 84]] : CREP, 424 - h, 424, { radius: 20, lift: 0.12 }); L.stroke(p, 7, { albedo: TONE[tone].col, height: 0.5, ...TONE[tone].mat }); }
    if (ink) gold(L, poly(star4(256, 110, 40, 0.3)), 0.5, 'encre', { radius: 5, lift: 0.08, col: TONE.encre.light }); else sparkle(L, 256, 110, 40, 0.5, '#fff2e8', 'rgba(255,226,210,0.95)');
  }
  const NEW = [
    ['n-base', 'ajouter', 'Ajouter (gros bouton)', 'Médaillon abricot à double filet, comme la note vocale.', (L) => { apricotDisc(L); thinPlus(L, 0.78, 'encre'); }],
    ['n-base', 'ajouter-petit', 'Ajouter…', 'Pour les boutons « Ajouter » : plus dans un anneau fin.', (L) => { L.torus(C, C, 210, 210, 0, 22 / 210, { albedo: '#d49a84', base: 0.36, peak: 0.48, ...ROSE }); thinPlus(L, 0.72); }],
    ['n-base', 'statistiques', 'Statistiques', 'Trois barres d\u2019émail crépuscule, une étoile sur la plus haute.', (L) => stats(L)],
    ['n-base', 'statistiques-encre', 'Statistiques · encre', 'Pour l\u2019onglet actif (abricot).', (L) => stats(L, 'encre'), true],
    ['n-base', 'sommeil-encre', 'Sommeil · encre', 'Pour l\u2019onglet actif (abricot).', (L) => bed(L, false, 'encre'), true],
    ...[1, 2, 3, 4, 5].map((k) => ['n-qual', `qualite-${k}`, `Qualité ${k}`, ['Orage.', 'Pluie.', 'Lune voilée.', 'Nuit claire.', 'Nuit étoilée.'][k - 1], qualSky(k)]),
    ...[1, 2, 3, 4, 5].map((k) => ['n-qual', `qualite-lune-${k}`, `Qualité (lune) · ${k}`, ['Insomnie, yeux grands ouverts.', 'Somnole à peine.', 'Dort, un z.', 'Dort bien, sourire.', 'Sommeil parfait, étoiles.'][k - 1], qualMoon(k)]),
    ...[1, 2, 3, 4, 5].map((k) => ['n-base', `energie-${k}`, `Énergie ${k}`, `${k}/5 de la pile.`, energy(k)]),
    ['n-base', 'retirer', 'Retirer', 'Pastille lavande : distincte de « Fermer ».', remove],
    ['n-base', 'coche', 'Coché', '', check],
    ['n-base', 'completer', 'Compléter ce rêve', 'Une page et une plume.', complete],
    ['n-base', 'modifier', 'Modifier', 'Crayon.', pencil],
    ['n-carte', 'devant', 'Devant', '', cards(true)],
    ['n-carte', 'derriere', 'Derrière', '', cards(false)],
    ['n-carte', 'voir-sur-carte', 'Voir sur la carte', 'Épingle sur la carte pliée.', seeOnMap],
    ['n-carte', 'epingle', 'Épingle', '', (L) => pin(L)],
    ['n-qual', 'glisser-main', 'Glisser (main)', 'Main ouverte d\u2019or rose, flèches.', dragHandB],
    ['n-qual', 'glisser', 'Glisser', 'L\u2019épingle qui se déplace, trace en pointillés.', dragPin],
    ['n-carte', 'voir-plus', 'Voir plus', 'Chevron fin (plus léger que « jour suivant »).', seeMore],
    ['n-medias', 'lecture', 'Lecture', '', play],
    ['n-medias', 'pause', 'Pause', '', pause],
    ['n-medias', 'stop', 'Stop', '', stop],
    ['n-medias', 'ouvrir-lien', 'Ouvrir le lien', '', openLink],
    ['n-medias', 'partager', 'Partager', 'Téléphone.', share],
    ['n-medias', 'telecharger', 'Télécharger', 'PC.', download],
    ['n-medias', 'video-lien', 'YouTube', 'Tuile vidéo corail (pas le logo officiel).', videoLink],
    ['n-medias', 'image-vide', 'Image vide', 'Cadre en pointillés, avant chargement.', emptyImage],
    ['n-reglages', 'exporter', 'Exporter', 'Le coffret, flèche qui sort.', exportI],
    ['n-reglages', 'importer', 'Importer', 'Le coffret, flèche qui entre.', importI],
    ['n-reglages', 'connexion', 'Se connecter', 'Générique ; pour Google, utiliser le « G » officiel.', signIn],
    ['n-reglages', 'synchroniser', 'Synchroniser', 'Nuage et deux flèches.', sync],
    ['n-reglages', 'deconnexion', 'Se déconnecter', '', signOut],
    ['n-reglages', 'maj-rechercher', 'Rechercher les mises à jour', 'Loupe, étincelle.', lookUpdate],
    ['n-reglages', 'maj-telecharger', 'Télécharger la mise à jour', 'Depuis le nuage.', getUpdate],
    ['n-reglages', 'redemarrer', 'Redémarrer pour installer', 'Flèche circulaire autour de la lune.', restart],
    ['n-reglages', 'rapport', 'Rapport technique', 'Page et engrenage.', report],
    ['n-reglages', 'nouvelle-version', 'Nouvelle version', 'Étoile filante et étincelles.', shooting],
  ];

  /* ======== Série 2 : journal et lecture ======== */
  const INKS = { cover: [[92, 76, 150], [40, 30, 84]], page: [[150, 136, 200], [110, 96, 170]] };
  function saveBook(L, tone = 'rose') {
    const ink = tone === 'encre';
    gold(L, poly([[296, 396], [344, 396], [344, 490], [320, 466], [296, 490]]), 0.34, ink ? 'encre' : 'rose', { radius: 6, lift: 0.08, col: ink ? TONE.encre.light : '#e8a088' });
    enamel(L, rr(350, 86, 44, 340, 10), 0.34, ink ? INKS.page : [[234, 220, 222], [204, 184, 202]], 86, 426, { radius: 10, lift: 0.06 });
    enamel(L, rr(112, 66, 260, 380, 26), 0.38, ink ? INKS.cover : CREP, 66, 446, { radius: 24, lift: 0.14 });
    gold(L, rr(112, 66, 46, 380, 20), 0.42, tone, { radius: 12, lift: 0.1 });
    for (const y of [128, 384]) goldTube(L, poly([[126, y], [146, y]], false), 10, 0.5, tone);
    gold(L, poly(star4(266, 250, 62, 0.32)), 0.46, tone, { radius: 6, lift: 0.08, col: ink ? TONE.encre.light : TONE.rose.light });
  }
  function pageTurn(L, next) {
    const m = (pts) => pts.map(([x, y]) => [next ? x : 512 - x, y]);
    enamel(L, poly(m([[96, 76], [316, 76], [404, 164], [404, 448], [96, 448]])), 0.32, [[234, 220, 222], [204, 184, 202]], 76, 448, { radius: 18, lift: 0.08 });
    enamel(L, poly(m([[316, 76], [316, 164], [404, 164]])), 0.4, [[226, 206, 222], [190, 166, 196]], 76, 164, { radius: 6, lift: 0.06 });
    for (let k = 0; k < 4; k += 1) L.engrave(poly(m([[140, 200 + k * 52], [k === 3 ? 260 : 360, 200 + k * 52]]), false), 9, 0.22, { albedo: '#c0a8c0' });
    arrowTo(L, m([[150, 330], [380, 330]]), 34, 70);
  }
  function searchLoupe(L) {
    enamel(L, circle(118, 208, 208), 0.32, [[240, 236, 252], [196, 188, 228]], 90, 326, { radius: 30, lift: 0.08 });
    L.tube((ctx) => { ctx.beginPath(); ctx.arc(208, 208, 76, Math.PI * 1.1, Math.PI * 1.45); }, 14, { albedo: '#ffffff', base: 0.46, peak: 0.5, kind: 'glass', rough: 0.1 });
    L.torus(208, 208, 140, 140, 0, 26 / 140, { albedo: '#d49a84', base: 0.4, peak: 0.54, ...ROSE });
    goldTube(L, poly([[312, 312], [446, 446]], false), 54, 0.42);
  }
  function today(L) {
    enamel(L, rr(70, 92, 372, 368, 36), 0.3, [[234, 220, 222], [204, 184, 202]], 92, 460, { radius: 22, lift: 0.08 });
    enamel(L, (ctx) => { ctx.beginPath(); ctx.roundRect(70, 92, 372, 96, [36, 36, 0, 0]); }, 0.36, CREP, 92, 188, { radius: 12, lift: 0.06 });
    for (const x of [176, 336]) goldTube(L, poly([[x, 54], [x, 128]], false), 26, 0.44);
    for (let r = 0; r < 3; r += 1) for (let c = 0; c < 5; c += 1) { const x = 118 + c * 69, y = 238 + r * 72; if (r === 1 && c === 2) continue; L.dome(x, y, 11, { albedo: '#b6a6d2', base: 0.36, peak: 0.4, kind: 'glass', rough: 0.3 }); }
    enamel(L, circle(40, 256, 310), 0.42, [[246, 180, 118], [214, 128, 70]], 270, 350, { radius: 16, lift: 0.1 });
    gold(L, poly(star4(256, 310, 24, 0.34)), 0.52, 'encre', { radius: 3, lift: 0.04, col: '#2c2250' });
  }
  function filterAll(L, tone = 'rose') {
    const ink = tone === 'encre';
    const tiles = [[84, 84], [276, 84], [84, 276], [276, 276]];
    tiles.forEach(([x, y], k) => { const p = rr(x, y, 152, 152, 36); if (!k) enamel(L, p, 0.36, ink ? INKS.cover : CREP, y, y + 152, { radius: 20, lift: 0.12 }); L.tube(p, 18, { albedo: TONE[tone].col, base: 0.42, peak: 0.52, ...TONE[tone].mat }); });
  }
  function lucidEye(L, tone = 'rose') {
    const ink = tone === 'encre';
    const eye = (ctx) => { ctx.beginPath(); ctx.moveTo(36, 256); ctx.quadraticCurveTo(256, 60, 476, 256); ctx.quadraticCurveTo(256, 452, 36, 256); ctx.closePath(); };
    enamel(L, eye, 0.3, [[252, 246, 250], [222, 210, 236]], 150, 360, { radius: 30, lift: 0.08 });
    enamel(L, circle(96, 256, 256), 0.38, ink ? INKS.cover : CREP, 160, 352, { radius: 26, lift: 0.12 });
    L.fill(circle(34, 256, 256), { albedo: '#1c1438', height: 0.5, kind: 'glass', rough: 0.2, op: 'source-over' });
    sparkle(L, 226, 222, 26, 0.56, '#fff4ec', 'rgba(255,236,226,0.9)');
    L.tube(eye, 18, { albedo: TONE[tone].col, base: 0.42, peak: 0.52, ...TONE[tone].mat });
  }
  const markDream = (L) => enamel(L, poly(star4(256, 256, 240, 0.4)), 0.34, [[236, 164, 204], [176, 116, 200]], 16, 496, { radius: 40, lift: 0.16 });
  const markSleep = (L) => enamel(L, poly([[84, 76], [428, 76], [428, 172], [228, 340], [428, 340], [428, 436], [84, 436], [84, 340], [284, 172], [84, 172]]), 0.34, [[184, 176, 244], [120, 110, 206]], 76, 436, { radius: 26, lift: 0.14 });
  function weekBand(L, rows, y0) {
    const h = rows === 1 ? 112 : 300;
    enamel(L, rr(56, y0, 400, h, 40), 0.32, CREP, y0, y0 + h, { radius: 20, lift: 0.1 }); L.tube(rr(56, y0, 400, h, 40), 10, { albedo: '#d49a84', base: 0.4, peak: 0.48, ...ROSE });
    for (let r = 0; r < rows; r += 1) for (let c = 0; c < 7; c += 1) L.dome(102 + c * 51.3, y0 + 56 + r * 94, 11, { albedo: '#f4e8ee', base: 0.42, peak: 0.46, kind: 'glass', rough: 0.3 });
  }
  const unfold = (L) => { weekBand(L, 1, 80); goldTube(L, poly([[150, 300], [256, 406], [362, 300]], false), 46, 0.42); };
  const fold = (L) => { weekBand(L, 3, 50); goldTube(L, poly([[150, 470], [256, 380], [362, 470]], false), 46, 0.42); };
  function tag(L) {
    const p = poly([[56, 256], [176, 116], [446, 116], [446, 396], [176, 396]]);
    enamel(L, p, 0.34, CREP, 116, 396, { radius: 26, lift: 0.14 }); L.tube(p, 14, { albedo: '#d49a84', base: 0.44, peak: 0.54, ...ROSE });
    L.engraveFill(circle(26, 168, 256), 0.5, { albedo: '#120c26' });
    gold(L, poly(star4(330, 256, 66, 0.32)), 0.5, 'rose', { radius: 6, lift: 0.08, col: TONE.rose.light });
  }
  const countPlaces = (L) => { goldTube(L, pinPath(256, 196, 126, 470), 40, 0.4); goldTube(L, circle(40, 256, 196), 34, 0.42); };
  const countPeople = (L) => { goldTube(L, circle(76, 256, 160), 40, 0.4); goldTube(L, (ctx) => { ctx.beginPath(); ctx.arc(256, 470, 172, Math.PI * 1.12, Math.PI * 1.88); }, 40, 0.4); };
  const countNotes = (L) => { [110, 230, 330, 220, 130].forEach((h, k) => goldTube(L, poly([[112 + k * 72, 256 - h / 2], [112 + k * 72, 256 + h / 2]], false), 44, 0.4)); };

  function brush(L) {
    // Coup de pinceau (sous l'outil), du crépuscule à l'abricot.
    L.taper([[56, 456], [120, 430], [200, 440], [270, 470]], (t) => 18 + 30 * Math.sin(Math.PI * t), { albedo: (t) => `rgb(${ramp([[96, 74, 168], [200, 120, 160], [236, 150, 100]], t).map(Math.round).join(',')})`, base: 0.3, peak: 0.36, kind: 'glass', rough: 0.3 });
    enamel(L, rot45((c) => { c.moveTo(30, -30); c.lineTo(206, -13); c.quadraticCurveTo(222, 0, 206, 13); c.lineTo(30, 30); c.closePath(); }), 0.36, CREP, 60, 300, { radius: 14, lift: 0.14 });
    gold(L, rot45((c) => c.roundRect(-44, -34, 78, 68, 10)), 0.42, 'rose', { radius: 10, lift: 0.12 });
    for (const u of [-20, 10]) L.engrave(rot45((c) => { c.moveTo(u, -34); c.lineTo(u, 34); }), 4, 0.25);
    enamel(L, rot45((c) => { c.moveTo(-44, -30); c.quadraticCurveTo(-124, -48, -196, 0); c.quadraticCurveTo(-124, 48, -44, 30); c.closePath(); }), 0.4, [[246, 232, 214], [214, 190, 176]], 230, 400, { radius: 16, lift: 0.12 });
    enamel(L, rot45((c) => { c.moveTo(-118, -44); c.quadraticCurveTo(-160, -36, -196, 0); c.quadraticCurveTo(-160, 36, -118, 44); c.quadraticCurveTo(-108, 0, -118, -44); c.closePath(); }), 0.46, [[246, 176, 118], [220, 126, 120]], 300, 420, { radius: 12, lift: 0.08 });
  }
  const NEW2 = [
    ['n2-p1', 'enregistrer', 'Enregistrer', 'Le grimoire refermé, son marque-page.', (L) => saveBook(L)],
    ['n2-p1', 'enregistrer-encre', 'Enregistrer · encre', 'Pour le bouton abricot.', (L) => saveBook(L, 'encre'), true],
    ['n2-p1', 'page-precedente', 'Page précédente', 'Page cornée, flèche.', (L) => pageTurn(L, false)],
    ['n2-p1', 'page-suivante', 'Page suivante', '', (L) => pageTurn(L, true)],
    ['n2-p1', 'rechercher', 'Rechercher', 'Loupe classique, verre clair (≠ mises à jour).', searchLoupe],
    ['n2-p1', 'aujourdhui', 'Aujourd’hui', 'Le jour entouré d’abricot.', today],
    ['n2-p2', 'filtre-tout', 'Filtre « Tout »', '', (L) => filterAll(L)],
    ['n2-p2', 'filtre-tout-encre', 'Filtre « Tout » · encre', 'Filtre actif.', (L) => filterAll(L, 'encre'), true],
    ['n2-p2', 'filtre-lucides', 'Filtre « lucides »', 'Un œil ouvert dans le rêve.', (L) => lucidEye(L)],
    ['n2-p2', 'filtre-lucides-encre', 'Filtre « lucides » · encre', 'Filtre actif.', (L) => lucidEye(L, 'encre'), true],
    ['n2-p2', 'marque-reve', 'Marque rêve', 'Pour 16 px.', markDream],
    ['n2-p2', 'marque-sommeil', 'Marque sommeil', 'Pour 16 px.', markSleep],
    ['n2-p2', 'deplier', 'Déplier', 'Semaine → mois.', unfold],
    ['n2-p2', 'replier', 'Replier', 'Mois → semaine.', fold],
    ['n2-p3', 'voir-carte', 'Voir sur la carte', 'L’épingle sur la carte pliée.', seeOnMap],
    ['n2-p3', 'etiquette', 'Étiquette', 'Mot-clé proposé.', tag],
    ['n2-p3', 'compte-lieux', 'Compte · lieux', 'Trait fin, à côté d’un chiffre.', countPlaces],
    ['n2-p3', 'compte-personnes', 'Compte · personnes', '', countPeople],
    ['n2-p3', 'compte-notes', 'Compte · notes vocales', '', countNotes],
    ['n2-p3', 'pinceau', 'Pinceau', 'Manche crépuscule, virole d\u2019or rose, pointe trempée dans l\u2019abricot.', brush],
  ];

  /* ======== Série 3 : carte (pinceau, trajets, rivières, terrains) ======== */
  const SAND = [[232, 194, 142], [198, 146, 98]], WATER = [[140, 182, 240], [84, 122, 204]], GRASS = [[176, 214, 150], [118, 170, 112]];
  function brushPaint(L, stroke, tip) {
    L.taper([[60, 452], [130, 420], [214, 434], [300, 470]], (t) => 26 + 40 * Math.sin(Math.PI * t), { albedo: (t) => `rgb(${ramp(stroke, t).map(Math.round).join(',')})`, base: 0.3, peak: 0.38, kind: 'glass', rough: 0.3 });
    enamel(L, rot45((c) => { c.moveTo(30, -30); c.lineTo(206, -13); c.quadraticCurveTo(222, 0, 206, 13); c.lineTo(30, 30); c.closePath(); }), 0.36, CREP, 60, 300, { radius: 14, lift: 0.14 });
    gold(L, rot45((c) => c.roundRect(-44, -34, 78, 68, 10)), 0.42, 'rose', { radius: 10, lift: 0.12 });
    enamel(L, rot45((c) => { c.moveTo(-44, -30); c.quadraticCurveTo(-124, -48, -196, 0); c.quadraticCurveTo(-124, 48, -44, 30); c.closePath(); }), 0.4, [[246, 232, 214], [214, 190, 176]], 230, 400, { radius: 16, lift: 0.12 });
    enamel(L, rot45((c) => { c.moveTo(-118, -44); c.quadraticCurveTo(-160, -36, -196, 0); c.quadraticCurveTo(-160, 36, -118, 44); c.quadraticCurveTo(-108, 0, -118, -44); c.closePath(); }), 0.46, tip, 300, 420, { radius: 12, lift: 0.08 });
  }
  function eraser(L) {
    enamel(L, rot45((c) => c.roundRect(-40, -92, 210, 184, 34)), 0.34, [[180, 160, 232], [126, 104, 196]], 60, 330, { radius: 26, lift: 0.14 });
    gold(L, rot45((c) => c.rect(-62, -96, 34, 192)), 0.4, 'rose', { radius: 8, lift: 0.1 });
    enamel(L, rot45((c) => c.roundRect(-190, -92, 136, 184, [34, 0, 0, 34])), 0.36, [[252, 186, 200], [228, 132, 158]], 220, 470, { radius: 26, lift: 0.14 });
    for (const [x, y, r] of [[70, 470, 14], [118, 486, 9], [40, 430, 8]]) L.dome(x, y, r, { albedo: '#f2a6b8', base: 0.32, peak: 0.36, kind: 'glass', rough: 0.4 });
  }
  const brushSize = (L) => { gold(L, circle(54, 128, 300), 0.36, 'rose', { radius: 26, lift: 0.16 }); enamel(L, circle(132, 340, 256), 0.34, CREP, 124, 388, { radius: 50, lift: 0.18 }); L.tube(circle(132, 340, 256), 14, { albedo: '#d49a84', base: 0.46, peak: 0.56, ...ROSE }); };
  const undo = (L) => arcArrow(L, 276, 280, 160, Math.PI * 0.1, -Math.PI * 1.05, 44, 86);
  const node = (L, x, y, r = 30) => { gold(L, circle(r, x, y), 0.44, 'rose', { radius: r * 0.6, lift: 0.14 }); };
  const dashed = (L, path, col = '#b9a8e8', w = 14) => L.stroke(path, w, { albedo: col, height: 0.36, kind: 'glass', rough: 0.3, dash: [20, 22], cap: 'round' });
  function drawRoute(L) {
    dashed(L, (ctx) => { ctx.beginPath(); ctx.moveTo(70, 420); ctx.quadraticCurveTo(140, 250, 250, 330); ctx.quadraticCurveTo(330, 390, 380, 230); });
    for (const [x, y] of [[70, 420], [250, 330]]) node(L, x, y, 28);
    gold(L, rot45((c) => { c.moveTo(-10, -40); c.lineTo(120, -40); c.lineTo(120, 40); c.lineTo(-10, 40); c.closePath(); }), 0.46, 'rose', { radius: 14, lift: 0.12 });
    enamel(L, rot45((c) => { c.moveTo(-10, -40); c.lineTo(-90, 0); c.lineTo(-10, 40); c.closePath(); }), 0.46, [[248, 222, 190], [220, 176, 136]], 160, 300, { radius: 12, lift: 0.1 });
  }
  function removePoint(L) {
    dashed(L, (ctx) => { ctx.beginPath(); ctx.moveTo(70, 400); ctx.quadraticCurveTo(160, 260, 300, 300); });
    node(L, 70, 400, 30); node(L, 200, 300, 30);
    L.tube(circle(70, 360, 220), 14, { albedo: '#b9a8e8', base: 0.38, peak: 0.44, kind: 'glass', rough: 0.3 });
    for (const [a, b] of [[[318, 178], [402, 262]], [[402, 178], [318, 262]]]) goldTube(L, poly([a, b], false), 30, 0.48, 'danger');
  }
  const riverPath = (ctx) => { ctx.beginPath(); ctx.moveTo(70, 440); ctx.bezierCurveTo(200, 430, 120, 300, 240, 270); ctx.bezierCurveTo(360, 240, 300, 120, 440, 80); };
  function drawRiver(L, auto) {
    L.tube(riverPath, 62, { albedo: '#6d98e0', base: 0.32, peak: 0.42, kind: 'glass', rough: 0.2 });
    L.tube(riverPath, 20, { albedo: '#b4d0fa', base: 0.42, peak: 0.46, kind: 'glass', rough: 0.15 });
    if (auto) { sparkle(L, 120, 150, 44, 0.5, '#fff2e8', 'rgba(255,226,210,0.95)'); sparkle(L, 400, 360, 30, 0.5, '#fff2e8', 'rgba(255,226,210,0.95)'); sparkle(L, 210, 90, 22, 0.5, '#fff2e8', 'rgba(255,226,210,0.95)'); }
    else { gold(L, rot45((c) => { c.moveTo(150, -40); c.lineTo(250, -40); c.lineTo(250, 40); c.lineTo(150, 40); c.closePath(); }), 0.5, 'rose', { radius: 14, lift: 0.12 }); enamel(L, rot45((c) => { c.moveTo(150, -40); c.lineTo(80, 0); c.lineTo(150, 40); c.closePath(); }), 0.5, [[248, 222, 190], [220, 176, 136]], 20, 200, { radius: 12, lift: 0.1 }); }
  }
  function centerPin(L) {
    L.torus(C, C, 200, 200, 0, 14 / 200, { albedo: '#d49a84', base: 0.34, peak: 0.42, ...ROSE });
    for (const [a, b] of [[[C, 20], [C, 96]], [[C, 416], [C, 492]], [[20, C], [96, C]], [[416, C], [492, C]]]) goldTube(L, poly([a, b], false), 22, 0.38);
    pin(L, C, 206, 100, 380);
  }
  function suggestion(L) {
    const p = rr(56, 150, 400, 210, 105);
    enamel(L, p, 0.34, CREP, 150, 360, { radius: 30, lift: 0.14 }); L.tube(p, 12, { albedo: '#d49a84', base: 0.44, peak: 0.52, ...ROSE });
    for (let k = 0; k < 3; k += 1) L.engrave(poly([[130 + k * 0, 230 + k * 26], [k === 2 ? 260 : 340, 230 + k * 26]], false), 12, 0.3, { albedo: '#f0dcea' });
    sparkle(L, 420, 130, 46, 0.56, '#fff2e8', 'rgba(255,226,210,0.95)');
  }
  // Médaillons de terrain.
  const inMed = (draw) => (ctx) => { ctx.beginPath(); ctx.arc(C, C, 200, 0, TAU); ctx.clip(); ctx.beginPath(); draw(ctx); };
  function terrain(L, kind) {
    const bg = kind === 'terre' || kind === 'lac' || kind === 'riviere' ? SAND : WATER;
    enamel(L, circle(204), 0.3, bg, 52, 460, { radius: 20, lift: 0.08 });
    const water = (d) => enamel(L, inMed(d), 0.32, WATER, 60, 460, { radius: 16, lift: 0.04 });
    const land = (d) => enamel(L, inMed(d), 0.36, SAND, 60, 460, { radius: 22, lift: 0.12 });
    if (kind === 'terre') { enamel(L, inMed((c) => { c.moveTo(40, 330); c.quadraticCurveTo(160, 230, 280, 320); c.quadraticCurveTo(380, 260, 480, 330); c.lineTo(480, 480); c.lineTo(40, 480); c.closePath(); }), 0.36, GRASS, 260, 470, { radius: 18, lift: 0.1 }); }
    if (kind === 'ile') { land((c) => { c.moveTo(150, 300); c.bezierCurveTo(140, 190, 330, 160, 370, 250); c.bezierCurveTo(400, 330, 300, 360, 230, 350); c.bezierCurveTo(180, 345, 155, 330, 150, 300); }); enamel(L, inMed((c) => { c.ellipse(260, 250, 70, 40, -0.2, 0, TAU); }), 0.4, GRASS, 210, 290, { radius: 14, lift: 0.08 }); }
    if (kind === 'rivage') land((c) => { c.moveTo(40, 40); c.lineTo(330, 40); c.bezierCurveTo(260, 200, 380, 300, 260, 480); c.lineTo(40, 480); c.closePath(); });
    if (kind === 'lac') water((c) => { c.moveTo(130, 250); c.bezierCurveTo(130, 150, 350, 130, 380, 230); c.bezierCurveTo(410, 340, 250, 380, 180, 340); c.bezierCurveTo(140, 320, 130, 290, 130, 250); });
    if (kind === 'riviere') { L.tube(inMed((c) => { c.moveTo(80, 40); c.bezierCurveTo(300, 160, 120, 300, 300, 480); }), 64, { albedo: '#6d98e0', base: 0.34, peak: 0.42, kind: 'glass', rough: 0.2 }); }
    if (kind === 'eau' || kind === 'ile' || kind === 'rivage') for (const [x, y, w] of kind === 'eau' ? [[140, 200, 120], [260, 280, 140], [150, 360, 110]] : kind === 'rivage' ? [[360, 160, 70], [380, 330, 60]] : [[110, 150, 70], [340, 400, 80]]) L.tube((ctx) => { ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + w / 4, y - 18, x + w / 2, y); ctx.quadraticCurveTo(x + w * 3 / 4, y + 18, x + w, y); }, 12, { albedo: '#e2eeff', base: 0.36, peak: 0.4, kind: 'glass', rough: 0.2 });
    filet(L, 212, 12);
  }
  const corners = (L) => { for (const [x, y, sx, sy] of [[40, 40, 1, 1], [472, 40, -1, 1], [40, 472, 1, -1], [472, 472, -1, -1]]) goldTube(L, poly([[x, y + sy * 90], [x, y], [x + sx * 90, y]], false), 22, 0.36); };
  const sizeSmall = (L) => { corners(L); pin(L, C, 266, 38, 340); };
  const sizeBig = (L) => { corners(L); pin(L, C, 196, 128, 452); };
  function zoomHandle(L) {
    Pr.pillow(L, circle(196), { base: 0.34, lift: 0.22, radius: 80, ...ROSE, color: (x, y, t) => shade(mix([160, 100, 86], [240, 190, 170], t), 1) });
    for (const dy of [-60, 0, 60]) L.engrave(poly([[C - 90, C + dy], [C + 90, C + dy]], false), 18, 0.45, { albedo: '#8a5040' });
  }
  function foldedMapLine(L) {
    const xs = [64, 192, 320, 448], top = [128, 84, 128, 84], bot = [428, 384, 428, 384];
    enamel(L, poly([[xs[1], top[1]], [xs[2], top[2]], [xs[2], bot[2]], [xs[1], bot[1]]]), 0.32, CREP, 84, 428, { radius: 12, lift: 0.06 });
    for (const k of [0, 2]) enamel(L, poly([[xs[k], top[k]], [xs[k + 1], top[k + 1]], [xs[k + 1], bot[k + 1]], [xs[k], bot[k]]]), 0.3, [[60, 50, 110], [40, 34, 84]], 84, 428, { radius: 12, lift: 0.04 });
    const outline = (ctx) => { ctx.beginPath(); ctx.moveTo(xs[0], top[0]); for (let k = 1; k < 4; k += 1) ctx.lineTo(xs[k], top[k]); ctx.lineTo(xs[3], bot[3]); for (let k = 2; k >= 0; k -= 1) ctx.lineTo(xs[k], bot[k]); ctx.closePath(); };
    L.stroke(outline, 30, { albedo: '#d49a84', height: 0.46, ...ROSE, join: 'round' });
    for (const k of [1, 2]) goldTube(L, poly([[xs[k], top[k]], [xs[k], bot[k]]], false), 26, 0.46);
  }
  const NEW3 = [
    ['n3-a', 'pinceau-terre', 'Pinceau · terre', 'Le pinceau, coup de peinture couleur terre.', (L) => brushPaint(L, [[214, 176, 120], [176, 196, 120], [150, 186, 110]], [[214, 176, 120], [176, 130, 90]])],
    ['n3-a', 'pinceau-eau', 'Pinceau · eau', 'Coup de peinture couleur eau.', (L) => brushPaint(L, [[110, 150, 226], [150, 190, 244], [100, 140, 220]], [[150, 190, 244], [96, 134, 214]])],
    ['n3-a', 'gomme', 'Gomme', 'Gomme rose et lavande, virole d’or rose.', eraser],
    ['n3-a', 'taille-pinceau', 'Taille du pinceau', 'Petit point, grand point.', brushSize],
    ['n3-a', 'annuler', 'Annuler', 'Flèche qui revient en arrière.', undo],
    ['n3-a', 'dessiner-trajet', 'Dessiner le trajet', 'Points reliés en pointillés, plume.', drawRoute],
    ['n3-a', 'retirer-point', 'Retirer le dernier point', 'Le dernier point cerclé, croix corail.', removePoint],
    ['n3-a', 'dessiner-riviere', 'Dessiner le cours', 'Rivière et plume.', (L) => drawRiver(L, false)],
    ['n3-a', 'cours-auto', 'Cours automatique', 'La rivière qui se trace seule.', (L) => drawRiver(L, true)],
    ['n3-a', 'voir-lieu-carte', 'Voir le lieu sur la carte', 'La carte pliée au trait, comme l\u2019icône d\u2019origine.', foldedMapLine],
    ['n3-a', 'voir-lieu-carte-mire', 'Voir le lieu (mire)', 'Première proposition, écartée.', centerPin],
    ['n3-a', 'proposition', 'Proposition', 'Bulle de mot, petite étincelle.', suggestion],
    ['n3-b', 'terrain-terre', 'Terre', '', (L) => terrain(L, 'terre')],
    ['n3-b', 'terrain-ile', 'Île', '', (L) => terrain(L, 'ile')],
    ['n3-b', 'terrain-rivage', 'Rivage', '', (L) => terrain(L, 'rivage')],
    ['n3-b', 'terrain-eau', 'Eau', '', (L) => terrain(L, 'eau')],
    ['n3-b', 'forme-lac', 'Lac ou mer', '', (L) => terrain(L, 'lac')],
    ['n3-b', 'forme-riviere', 'Rivière', '', (L) => terrain(L, 'riviere')],
    ['n3-b', 'taille-petite', 'Minuscule', '', sizeSmall],
    ['n3-b', 'taille-grande', 'Gigantesque', '', sizeBig],
    ['n3-b', 'zoom-poignee', 'Poignée de zoom', 'Perle d’or rose à rainures (vue à 18 px).', zoomHandle],
  ];

  /* ======== Série 4 : statistiques, lieux, personnes ======== */
  const GOLDC = (x, y, t) => shade(mix([160, 100, 86], [240, 190, 170], t), 1);
  const moonAt = (L, x, y, r, z = 0.4) => Pr.pillow(L, crescentPath(x, y, r, x + r * 0.42, y - r * 0.3, r * 0.86), { base: z, lift: 0.14, radius: Math.max(8, r * 0.2), ...ROSE, color: GOLDC });
  const bust = (L, x, y, s = 1, tone = 'rose', z = 0.4) => { gold(L, circle(44 * s, x, y - 58 * s), z, tone, { radius: 22 * s, lift: 0.16 }); gold(L, (ctx) => { ctx.beginPath(); ctx.ellipse(x, y + 60 * s, 86 * s, 74 * s, 0, Math.PI, TAU); ctx.closePath(); }, z, tone, { radius: 24 * s, lift: 0.14 }); };
  const heart = (L, x, y, r, col = [236, 110, 140], z = 0.42) => Pr.pillow(L, (ctx) => { ctx.beginPath(); ctx.moveTo(x, y + r * 0.9); ctx.bezierCurveTo(x - r * 1.45, y - r * 0.1, x - r * 0.72, y - r * 1.25, x, y - r * 0.45); ctx.bezierCurveTo(x + r * 0.72, y - r * 1.25, x + r * 1.45, y - r * 0.1, x, y + r * 0.9); ctx.closePath(); }, { base: z, lift: 0.12, radius: r * 0.45, kind: 'glass', rough: 0.2, color: (gx, gy, t) => shade(col, 0.8 + 0.3 * t) });
  const clockAt = (L, x, y, r, back) => { enamel(L, circle(r, x, y), 0.36, CREP, y - r, y + r, { radius: r * 0.3, lift: 0.1 }); L.torus(x, y, r + 4, r + 4, 0, Math.min(0.4, 22 / r), { albedo: '#d49a84', base: 0.44, peak: 0.56, ...ROSE }); goldTube(L, poly([[x, y], [x, y - r * 0.6]], false), r * 0.12, 0.5); goldTube(L, poly([[x, y], [x + r * 0.45, y + r * 0.2]], false), r * 0.1, 0.52); if (back) arcArrow(L, x, y, r + 46, -Math.PI * 0.15, -Math.PI * 0.95, 26, 48); };
  const bubble = (L, x, y, s, z = 0.36) => { cloud(L, PEARL, x - C, y - C, s, z); };
  const house = (L, x, y, s, faded = false) => {
    const walls = rr(x - 120 * s, y - 40 * s, 240 * s, 200 * s, 16 * s), roof = poly([[x - 160 * s, y - 30 * s], [x, y - 170 * s], [x + 160 * s, y - 30 * s]]);
    enamel(L, walls, 0.34, faded ? [[176, 166, 204], [140, 130, 176]] : CREP, y - 40 * s, y + 160 * s, { radius: 18 * s, lift: 0.1 });
    if (faded) { L.stroke(roof, 16 * s, { albedo: '#b9a8e8', height: 0.4, kind: 'glass', dash: [22 * s, 18 * s], join: 'round' }); L.stroke(walls, 12 * s, { albedo: '#b9a8e8', height: 0.4, kind: 'glass', dash: [22 * s, 18 * s] }); }
    else gold(L, roof, 0.42, 'rose', { radius: 16 * s, lift: 0.14 });
    enamel(L, rr(x - 36 * s, y + 40 * s, 72 * s, 120 * s, 30 * s), 0.4, faded ? [[150, 140, 180], [120, 110, 160]] : [[250, 210, 150], [232, 160, 100]], y + 40 * s, y + 160 * s, { radius: 12 * s, lift: 0.06 });
  };
  const eye = (L, open, tone = 'rose') => {
    const e = (ctx) => { ctx.beginPath(); ctx.moveTo(36, 256); ctx.quadraticCurveTo(256, 60, 476, 256); ctx.quadraticCurveTo(256, 452, 36, 256); ctx.closePath(); };
    enamel(L, e, 0.3, [[252, 246, 250], [222, 210, 236]], 150, 360, { radius: 30, lift: 0.08 });
    enamel(L, circle(96, 256, 256), 0.38, CREP, 160, 352, { radius: 26, lift: 0.12 });
    L.fill(circle(34, 256, 256), { albedo: '#1c1438', height: 0.5, kind: 'glass', op: 'source-over' });
    if (!open) enamel(L, (ctx) => { ctx.beginPath(); ctx.moveTo(36, 256); ctx.quadraticCurveTo(256, 60, 476, 256); ctx.quadraticCurveTo(256, 270, 36, 256); ctx.closePath(); }, 0.56, [[188, 170, 230], [150, 128, 204]], 150, 262, { radius: 16, lift: 0.06 });
    L.tube(e, 18, { albedo: '#d49a84', base: 0.6, peak: 0.66, ...ROSE });
  };
  const S4 = [
    ['n4-reves', 'stat-reves-notes', 'Rêves notés', 'Une pile de pages de rêve, la lune dessus.', (L) => { for (const [dx, dy, z] of [[40, 50, 0.3], [20, 25, 0.34], [0, 0, 0.38]]) { enamel(L, rr(96 + dx, 70 + dy, 280, 340, 24), z, [[222, 204, 214], [190, 166, 192]], 70 + dy, 410 + dy, { radius: 16, lift: 0.06 }); outlineR(L, rr(96 + dx, 70 + dy, 280, 340, 24), 6); } moonAt(L, 236, 230, 92, 0.46); }],
    ['n4-reves', 'stat-chaine', 'Chaîne de jours', 'Trois maillons d’or rose.', (L) => { for (const [x, z] of [[136, 0.36], [256, 0.42], [376, 0.36]]) L.torus(x, C, 92, 64, 0, 0.34, { albedo: '#d49a84', base: z, peak: z + 0.16, ...ROSE }); }],
    ['n4-types', 'type-cauchemar', 'Cauchemar', 'Nuage d’orage aux yeux qui brillent.', (L) => { cloud(L, STORM, 0, -10, 1.04, 0.36); for (const x of [196, 300]) L.fill(poly([[x - 34, 250], [x + 34, 238], [x + 4, 278]]), { albedo: '#ffc890', height: 0.6, kind: 'glass', emissive: 'rgba(255,190,120,0.9)', op: 'source-over' }); gold(L, poly(boltPts.map(([x, y]) => [C + (x - C) * 0.4 + 10, 370 + (y - C) * 0.4])), 0.5, 'abricot', { radius: 6, lift: 0.08 }); }],
    ['n4-types', 'type-mauvais', 'Mauvais rêve', 'La lune derrière un nuage qui bruine.', (L) => { moonAt(L, 330, 170, 110); cloud(L, RAINY, -30, 20, 0.86, 0.46); rain(L, [180, 250, 320], 380, 450); }],
    ['n4-types', 'type-recurrent', 'Récurrent', 'Une boucle sans fin.', (L) => { L.tube((ctx) => { ctx.beginPath(); for (let i = 0; i <= 200; i += 1) { const t = (i / 200) * TAU; const d = 1 + Math.sin(t) ** 2; const x = C + 200 * Math.cos(t) / d, y = C + 200 * Math.sin(t) * Math.cos(t) / d; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } }, 48, { albedo: '#d49a84', base: 0.38, peak: 0.54, ...ROSE }); sparkle(L, 410, 150, 28, 0.6, '#fff2e8', 'rgba(255,226,210,0.9)'); }],
    ['n4-types', 'type-faux-reveil', 'Faux réveil', 'Le réveil dans une bulle de rêve.', (L) => { bubble(L, C, 270, 1.15, 0.3); for (const [x, y, r] of [[96, 450, 26], [56, 492, 14]]) enamel(L, circle(r, x, y), 0.3, PEARL, y - r, y + r, { radius: r * 0.5, lift: 0.1 }); clockAt(L, 270, 250, 86, false); for (const x of [210, 330]) gold(L, circle(26, x, 160), 0.46, 'rose', { radius: 12, lift: 0.12 }); }],
    ['n4-types', 'type-paralysie', 'Paralysie du sommeil', 'Une petite ombre assise sur la couverture.', (L) => { bed(L); enamel(L, (ctx) => { ctx.beginPath(); ctx.moveTo(250, 270); ctx.quadraticCurveTo(250, 110, 330, 110); ctx.quadraticCurveTo(410, 110, 410, 270); ctx.closePath(); }, 0.56, [[60, 46, 110], [26, 20, 54]], 110, 270, { radius: 26, lift: 0.12 }); for (const x of [306, 356]) L.fill(circle(12, x, 176), { albedo: '#ffd6a8', height: 0.7, kind: 'glass', emissive: 'rgba(255,200,150,0.9)', op: 'source-over' }); }],
    ['n4-types', 'type-premonitoire', 'Prémonitoire', 'Une boule de cristal.', (L) => { gold(L, poly([[150, 470], [362, 470], [320, 390], [192, 390]]), 0.34, 'rose', { radius: 16, lift: 0.12 }); enamel(L, circle(160, C, 236), 0.4, CREP, 76, 396, { radius: 60, lift: 0.2 }); L.tube((ctx) => { ctx.beginPath(); ctx.arc(C, 236, 118, Math.PI * 1.1, Math.PI * 1.4); }, 16, { albedo: '#ffffff', base: 0.58, peak: 0.6, kind: 'glass' }); sparkle(L, 280, 250, 40, 0.62, '#fff2e8', 'rgba(255,226,210,0.95)'); sparkle(L, 210, 300, 18, 0.62, '#fff2e8', 'rgba(255,226,210,0.9)'); }],
    ['n4-types', 'type-reve-dans-reve', 'Rêve dans le rêve', 'Bulles emboîtées, une étoile au cœur.', (L) => { bubble(L, C, 270, 1.15, 0.3); enamel(L, cloudPath(0, 10, 0.62), 0.4, [[214, 196, 240], [170, 148, 214]], 180, 360, { radius: 20, lift: 0.08 }); enamel(L, cloudPath(0, 14, 0.28), 0.5, CREP, 230, 310, { radius: 10, lift: 0.06 }); sparkle(L, C, 276, 18, 0.6, '#fff2e8', 'rgba(255,226,210,0.95)'); }],
    ['n4-types', 'type-demi-sommeil', 'Demi-sommeil', 'L’œil à moitié fermé (jumeau du filtre « lucides »).', (L) => { eye(L, false); L.text('z', 420, 110, -0.12, { font: '700 110px "FreeSerif", serif', albedo: '#dcc0f0', raise: 0.6, kind: 'glass' }); }],
    ['n4-sommeil', 'sieste-a', 'Sieste · A (écartée)', 'Médaillon de jour, soleil et « z » (pendant de « nuit avec un rêve »).', (L) => { enamel(L, circle(206), 0.3, [[122, 160, 228], [226, 172, 160]], 50, 462, { radius: 20, lift: 0.08 }); sun(L, 196, 210, 52, 0.36); for (const [x, y, sz] of [[316, 330, 130], [400, 230, 90]]) L.text('z', x, y, -0.12, { font: `700 ${sz}px "FreeSerif", serif`, albedo: '#f2e8f8', raise: 0.5, kind: 'glass', rough: 0.2 }); filet(L, 212, 12); }],
    ['n4-sommeil', 'sieste', 'Sieste', 'Le soleil en bonnet de nuit.', (L) => { sun(L, 236, 300, 118, 0.34); enamel(L, (ctx) => { ctx.beginPath(); ctx.moveTo(120, 236); ctx.quadraticCurveTo(200, 90, 330, 150); ctx.quadraticCurveTo(420, 190, 450, 300); ctx.quadraticCurveTo(400, 230, 352, 222); ctx.quadraticCurveTo(250, 190, 120, 236); ctx.closePath(); }, 0.5, CREP, 90, 300, { radius: 20, lift: 0.14 }); L.tube((ctx) => { ctx.beginPath(); ctx.moveTo(120, 236); ctx.quadraticCurveTo(250, 190, 352, 222); }, 26, { albedo: '#f4ecf6', base: 0.56, peak: 0.62, kind: 'glass', rough: 0.4 }); enamel(L, circle(34, 452, 310), 0.56, PEARL, 276, 344, { radius: 16, lift: 0.12 }); L.text('z', 420, 110, -0.12, { font: '700 100px "FreeSerif", serif', albedo: '#dcc0f0', raise: 0.6, kind: 'glass' }); }],
    ['n4-sommeil', 'sieste-c', 'Sieste · C (écartée)', 'L\u2019oreiller nacré, un petit soleil posé dessus.', (L) => { enamel(L, (ctx) => { ctx.beginPath(); ctx.moveTo(50, 250); ctx.quadraticCurveTo(256, 290, 462, 250); ctx.quadraticCurveTo(430, 360, 462, 460); ctx.quadraticCurveTo(256, 420, 50, 460); ctx.quadraticCurveTo(82, 360, 50, 250); ctx.closePath(); }, 0.32, [[196, 182, 236], [146, 128, 198]], 250, 460, { radius: 50, lift: 0.2 }); sun(L, 256, 170, 70, 0.5); L.text('z', 430, 110, -0.12, { font: '700 100px "FreeSerif", serif', albedo: '#dcc0f0', raise: 0.7, kind: 'glass' }); }],
    ['n4-croise', 'croise-nuit-reve', 'Nuit avec un rêve', 'Le médaillon de nuit, une bulle de rêve.', (L) => { enamel(L, circle(206), 0.3, [[40, 34, 96], [22, 18, 60]], 50, 462, { radius: 20, lift: 0.08 }); moonAt(L, 170, 190, 80); enamel(L, inMed(cloudPath(64, 74, 0.62)), 0.42, PEARL, 204, 474, { radius: 25, lift: 0.14 }); sparkle(L, 320, 330, 26, 0.56, '#fff2e8', 'rgba(255,226,210,0.95)'); filet(L, 212, 12); }],
    ['n4-croise', 'croise-delai', 'Du réveil à la note', 'Un sablier.', (L) => { for (const y of [60, 452]) gold(L, rr(110, y - 22, 292, 44, 20), 0.42, 'rose', { radius: 12, lift: 0.12 }); enamel(L, (ctx) => { ctx.beginPath(); ctx.moveTo(140, 82); ctx.lineTo(372, 82); ctx.quadraticCurveTo(372, 200, 270, 256); ctx.quadraticCurveTo(372, 312, 372, 430); ctx.lineTo(140, 430); ctx.quadraticCurveTo(140, 312, 242, 256); ctx.quadraticCurveTo(140, 200, 140, 82); ctx.closePath(); }, 0.32, [[214, 206, 238], [176, 164, 214]], 82, 430, { radius: 24, lift: 0.08 }); enamel(L, poly([[190, 150], [322, 150], [256, 236]]), 0.38, CREP, 150, 236, { radius: 10, lift: 0.06 }); enamel(L, poly([[170, 420], [342, 420], [256, 330]]), 0.38, CREP, 330, 420, { radius: 10, lift: 0.06 }); }],
    ['n4-croise', 'croise-lucide-reveil', 'Lucides après un réveil', 'Une lune de lucidité et un petit réveil.', (L) => { enamel(L, circle(150, 210, 220), 0.32, [[30, 24, 66], [46, 36, 92]], 70, 370, { radius: 30, lift: 0.12 }); Pr.pillow(L, (ctx) => { ctx.beginPath(); ctx.arc(210, 220, 150, -Math.PI / 2, Math.PI / 2); ctx.ellipse(210, 220, 60, 150, 0, Math.PI / 2, -Math.PI / 2, true); ctx.closePath(); }, { base: 0.36, lift: 0.14, radius: 30, ...ROSE, color: GOLDC }); clockAt(L, 380, 380, 78, false); for (const x of [330, 430]) gold(L, circle(22, x, 300), 0.5, 'rose', { radius: 10, lift: 0.1 }); }],
    ['n4-croise', 'croise-humeur-gardee', 'Humeur gardée au réveil', 'Un cœur qui passe du nuage du rêve au soleil du matin.', (L) => { bubble(L, 130, 300, 0.5, 0.34); sun(L, 400, 170, 58, 0.34); L.stroke((ctx) => { ctx.beginPath(); ctx.moveTo(150, 240); ctx.quadraticCurveTo(220, 90, 330, 160); }, 12, { albedo: '#b9a8e8', height: 0.4, kind: 'glass', dash: [16, 16] }); heart(L, 240, 150, 46); }],
    ['n4-croise', 'croise-energie', 'Énergie après un beau rêve', 'La pile pleine et une étoile.', (L) => { gold(L, (ctx) => { ctx.beginPath(); ctx.roundRect(40, 200, 340, 200, 40); ctx.roundRect(66, 226, 288, 148, 24); }, 0.34, 'rose', { radius: 12, lift: 0.14, rule: 'evenodd' }); gold(L, rr(380, 262, 40, 76, 14), 0.32, 'rose', { radius: 8 }); enamel(L, rr(66, 226, 288, 148, 24), 0.3, [[44, 38, 92], [30, 26, 66]], 226, 374, { radius: 8, lift: 0.04 }); for (let i = 0; i < 4; i += 1) enamel(L, rr(80 + i * 68, 240, 56, 120, 10), 0.36, [[150, 220, 170], [92, 186, 152]], 240, 360, { radius: 10, lift: 0.08 }); sparkle(L, 420, 120, 60, 0.5, '#fff2e8', 'rgba(255,226,210,0.95)'); }],
    ['n4-lieux', 'nouveau-lieu', 'Nouveau lieu', 'L’épingle et une étincelle.', (L) => { pin(L, 230, 210, 130, 470); sparkle(L, 410, 110, 56, 0.56, '#fff2e8', 'rgba(255,226,210,0.95)'); }],
    ['n4-lieux', 'reve-avec-lieu', 'Rêve avec un lieu', 'La lune des rêves et une épingle.', (L) => { moonAt(L, 200, 250, 170, 0.34); pin(L, 370, 260, 80, 440); }],
    ['n4-lieux', 'le-plus', 'Le plus (visité, présente)', 'Une couronne d’or rose.', (L) => { gold(L, poly([[70, 400], [56, 170], [160, 290], [256, 120], [352, 290], [456, 170], [442, 400]]), 0.36, 'rose', { radius: 22, lift: 0.16 }); gold(L, rr(70, 390, 372, 60, 20), 0.42, 'rose', { radius: 14, lift: 0.12 }); for (const [x, y, r] of [[56, 170, 26], [256, 120, 30], [456, 170, 26]]) enamel(L, circle(r, x, y), 0.5, CREP, y - r, y + r, { radius: 10, lift: 0.08 }); enamel(L, circle(30, 256, 320), 0.48, CREP, 290, 350, { radius: 10, lift: 0.08 }); }],
    ['n4-lieux', 'le-plus-loin', 'Le plus lointain', 'Une longue-vue.', (L) => { for (const [u0, u1, w, z] of [[-200, -60, 70, 0.34], [-60, 70, 90, 0.38], [70, 190, 112, 0.42]]) enamel(L, rot45((c) => c.roundRect(u0, -w / 2, u1 - u0, w, 12)), z, CREP, 60, 460, { radius: 16, lift: 0.12 }); for (const u of [-60, 70, 190]) gold(L, rot45((c) => c.roundRect(u - 12, -64, 24, 128, 8)), 0.46, 'rose', { radius: 6, lift: 0.08 }); sparkle(L, 120, 120, 34, 0.5, '#fff2e8', 'rgba(255,226,210,0.95)'); }],
    ['n4-lieux', 'chez-moi', 'Chez moi', 'Maison, fenêtre allumée.', (L) => house(L, C, 280, 1.3)],
    ['n4-lieux', 'ancien-chez-moi', 'Ancien chez moi', 'La même maison, estompée, au pointillé.', (L) => house(L, C, 280, 1.3, true)],
    ['n4-lieux', 'lieu-regulier', 'Lieu régulier', 'L’épingle entourée d’une flèche.', (L) => { arcArrow(L, C, C, 206, -Math.PI * 0.35, Math.PI * 1.3, 30, 56); pin(L, C, 216, 96, 400); }],
    ['n4-lieux', 'de-passage', 'De passage', 'Un panneau indicateur.', (L) => { goldTube(L, poly([[C, 90], [C, 480]], false), 30, 0.36); enamel(L, poly([[96, 120], [380, 120], [440, 180], [380, 240], [96, 240]]), 0.42, CREP, 120, 240, { radius: 16, lift: 0.12 }); enamel(L, poly([[416, 280], [132, 280], [72, 340], [132, 400], [416, 400]]), 0.42, [[214, 196, 240], [170, 148, 214]], 280, 400, { radius: 16, lift: 0.12 }); }],
    ['n4-fiche', 'stat-reves-avec', 'Rêves ici / ensemble', 'Deux cercles qui se croisent.', (L) => { enamel(L, circle(150, 180, C), 0.32, [[214, 196, 240], [170, 148, 214]], 106, 406, { radius: 30, lift: 0.1 }); enamel(L, circle(150, 332, C), 0.34, [[236, 190, 170], [210, 140, 130]], 106, 406, { radius: 30, lift: 0.1 }); enamel(L, (ctx) => { ctx.beginPath(); ctx.arc(180, C, 150, 0, TAU); ctx.clip(); ctx.beginPath(); ctx.arc(332, C, 150, 0, TAU); }, 0.38, CREP, 130, 382, { radius: 20, lift: 0.1 }); for (const x of [180, 332]) L.tube(circle(150, x, C), 10, { albedo: '#d49a84', base: 0.44, peak: 0.5, ...ROSE }); }],
    ['n4-fiche', 'stat-part', 'Part de tes rêves', 'Un camembert, la part sortie.', (L) => { enamel(L, (ctx) => { ctx.beginPath(); ctx.moveTo(236, 276); ctx.arc(236, 276, 190, -Math.PI * 0.1, Math.PI * 1.55); ctx.closePath(); }, 0.32, [[214, 196, 240], [170, 148, 214]], 86, 466, { radius: 22, lift: 0.1 }); enamel(L, (ctx) => { ctx.beginPath(); ctx.moveTo(276, 236); ctx.arc(276, 236, 190, -Math.PI * 0.45, -Math.PI * 0.1); ctx.closePath(); }, 0.4, CREP, 46, 300, { radius: 22, lift: 0.14 }); outlineR(L, (ctx) => { ctx.beginPath(); ctx.moveTo(276, 236); ctx.arc(276, 236, 190, -Math.PI * 0.45, -Math.PI * 0.1); ctx.closePath(); }, 8); }],
    ['n4-fiche', 'stat-rang', 'Rang', 'Un podium, l’étoile sur la première marche.', (L) => { for (const [x, h, z] of [[60, 140, 0.34], [196, 230, 0.38], [332, 100, 0.34]]) { const p = rr(x, 450 - h, 120, h, 14); enamel(L, p, z, h === 230 ? CREP : [[214, 196, 240], [170, 148, 214]], 450 - h, 450, { radius: 14, lift: 0.1 }); outlineR(L, p, 7); } gold(L, poly(star4(256, 140, 60, 0.32)), 0.46, 'rose', { radius: 6, lift: 0.08, col: TONE.rose.light }); }],
    ['n4-fiche', 'stat-premiere-fois', 'Première fois', 'Un drapeau planté.', (L) => { goldTube(L, poly([[150, 470], [150, 60]], false), 30, 0.38); enamel(L, (ctx) => { ctx.beginPath(); ctx.moveTo(150, 76); ctx.quadraticCurveTo(290, 30, 430, 90); ctx.lineTo(430, 260); ctx.quadraticCurveTo(290, 200, 150, 250); ctx.closePath(); }, 0.4, CREP, 60, 270, { radius: 18, lift: 0.12 }); sparkle(L, 290, 160, 32, 0.56, '#fff2e8', 'rgba(255,226,210,0.95)'); gold(L, circle(22, 150, 56), 0.46, 'rose', { radius: 10 }); }],
    ['n4-fiche', 'stat-derniere-fois', 'Dernière fois', 'Une horloge qui recule.', (L) => clockAt(L, C, 266, 140, true)],
    ['n4-fiche', 'stat-rythme', 'Rythme', 'Deux lunes, l’écart entre elles.', (L) => { moonAt(L, 110, 180, 80); moonAt(L, 400, 180, 80); goldTube(L, poly([[90, 380], [422, 380]], false), 26, 0.4); for (const [x, d] of [[90, 1], [422, -1]]) goldTube(L, poly([[x + d * 60, 330], [x, 380], [x + d * 60, 430]], false), 26, 0.42); }],
    ['n4-pers', 'nouvelle-personne', 'Nouvelle personne', 'Buste et étincelle.', (L) => { bust(L, 230, 280, 1.5); sparkle(L, 420, 110, 56, 0.56, '#fff2e8', 'rgba(255,226,210,0.95)'); }],
    ['n4-pers', 'reve-avec-quelquun', 'Rêve avec quelqu’un', 'La lune des rêves et un buste.', (L) => { moonAt(L, 200, 240, 170, 0.34); bust(L, 370, 340, 0.9, 'rose', 0.46); }],
    ['n4-pers', 'par-reve', 'Par rêve', 'Une bulle de rêve avec trois têtes.', (L) => { bubble(L, C, 270, 1.15, 0.3); for (const [x, s] of [[170, 0.55], [256, 0.7], [342, 0.55]]) bust(L, x, 296, s, 'rose', 0.44); }],
    ['n4-liens', 'lien-famille', 'Famille', 'Trois bustes, un plus petit.', (L) => { bust(L, 130, 300, 1.05); bust(L, 382, 300, 1.05); bust(L, 256, 360, 0.8, 'rose', 0.46); }],
    ['n4-liens', 'lien-ami', 'Ami·e', 'Deux bustes côte à côte.', (L) => { bust(L, 170, 300, 1.25); bust(L, 342, 300, 1.25, 'rose', 0.44); }],
    ['n4-liens', 'lien-amour', 'Amour', 'Un cœur.', (L) => heart(L, C, 270, 200)],
    ['n4-liens', 'lien-travail', 'Travail, école', 'Une mallette.', (L) => { goldTube(L, rr(186, 90, 140, 90, 30), 26, 0.38); enamel(L, rr(56, 150, 400, 290, 40), 0.34, CREP, 150, 440, { radius: 24, lift: 0.14 }); outlineR(L, rr(56, 150, 400, 290, 40), 10); goldTube(L, poly([[56, 270], [456, 270]], false), 18, 0.44); gold(L, rr(226, 246, 60, 52, 12), 0.5, 'rose', { radius: 8 }); }],
    ['n4-liens', 'lien-animal', 'Animal', 'Une empreinte de patte.', (L) => { enamel(L, (ctx) => { ctx.beginPath(); ctx.ellipse(C, 340, 116, 100, 0, 0, TAU); }, 0.36, CREP, 240, 440, { radius: 36, lift: 0.16 }); for (const [x, y, rx, ry, a] of [[110, 200, 44, 56, -0.4], [200, 120, 46, 60, -0.1], [312, 120, 46, 60, 0.1], [402, 200, 44, 56, 0.4]]) enamel(L, (ctx) => { ctx.beginPath(); ctx.ellipse(x, y, rx, ry, a, 0, TAU); }, 0.38, CREP, y - ry, y + ry, { radius: 20, lift: 0.14 }); }],
    ['n4-liens', 'lien-inconnu', 'Inconnu·e', 'Silhouette d’ombre et point d’interrogation.', (L) => { enamel(L, circle(66, 220, 180), 0.34, [[70, 56, 120], [40, 30, 80]], 114, 246, { radius: 30, lift: 0.14 }); enamel(L, (ctx) => { ctx.beginPath(); ctx.ellipse(220, 450, 130, 150, 0, Math.PI, TAU); ctx.closePath(); }, 0.34, [[70, 56, 120], [40, 30, 80]], 300, 450, { radius: 30, lift: 0.14 }); L.text('?', 400, 160, 0.1, { font: '700 200px "FreeSerif", serif', albedo: '#d49a84', raise: 0.6, kind: 'gold', metal: 0.95, rough: 0.28 }); }],
    ['n4-liens', 'lien-personnage', 'Personnage', 'Un masque de théâtre.', (L) => { enamel(L, (ctx) => { ctx.beginPath(); ctx.moveTo(90, 120); ctx.quadraticCurveTo(256, 60, 422, 120); ctx.quadraticCurveTo(440, 340, 256, 460); ctx.quadraticCurveTo(72, 340, 90, 120); ctx.closePath(); }, 0.34, [[214, 186, 222], [168, 136, 196]], 70, 460, { radius: 40, lift: 0.16 }); outlineR(L, (ctx) => { ctx.beginPath(); ctx.moveTo(90, 120); ctx.quadraticCurveTo(256, 60, 422, 120); ctx.quadraticCurveTo(440, 340, 256, 460); ctx.quadraticCurveTo(72, 340, 90, 120); ctx.closePath(); }, 10); for (const x of [176, 336]) L.engraveFill((ctx) => { ctx.beginPath(); ctx.ellipse(x, 220, 50, 28, x < C ? 0.2 : -0.2, 0, TAU); }, 0.5, { albedo: '#2a1e48' }); L.engraveFill((ctx) => { ctx.beginPath(); ctx.arc(C, 310, 80, 0.1 * Math.PI, 0.9 * Math.PI); ctx.closePath(); }, 0.5, { albedo: '#2a1e48' }); }],
    ['n4-divers', 'filtres', 'Filtres', 'Trois curseurs, boutons crépuscule.', (L) => { for (const [y, x] of [[130, 340], [256, 170], [382, 290]]) { goldTube(L, poly([[70, y], [442, y]], false), 22, 0.38); enamel(L, circle(46, x, y), 0.46, CREP, y - 46, y + 46, { radius: 16, lift: 0.14 }); L.tube(circle(46, x, y), 8, { albedo: '#d49a84', base: 0.56, peak: 0.6, ...ROSE }); } }],
    ['n4-divers', 'etiquette-basique', 'Étiquette (basique)', 'L’étiquette toute simple, au trait.', (L) => { const p = poly([[56, 256], [176, 116], [446, 116], [446, 396], [176, 396]]); L.stroke(p, 30, { albedo: '#d49a84', height: 0.44, ...ROSE, join: 'round' }); L.torus(170, 256, 30, 30, 0, 0.4, { albedo: '#d49a84', base: 0.42, peak: 0.52, ...ROSE }); }],
  ];

  const ITEMS = [
    { g: 'carte', id: 'lune-crepuscule', name: 'Lune · crépuscule', note: 'La même, en émail crépuscule étoilé.', draw: moonCrepuscule },
    { g: 'carte', id: 'boussole', name: 'Boussole', note: 'Rose des vents à facettes, cadran crépuscule, étoile polaire.', draw: compass },
    { g: 'carte', id: 'reglages', name: 'Réglages', note: 'Roue dentée, cœur crépuscule.', draw: (L) => gear(L) },
    { g: 'carte', id: 'micro', name: 'Note rapide', note: 'Micro.', draw: (L) => micro(L) },
    { g: 'carte', id: 'telephone', name: 'Vue mobile', note: 'Téléphone, écran crépuscule.', draw: (L) => phone(L) },
    { g: 'carte', id: 'carte', name: 'Carte', note: 'Carte pliée, itinéraire, étoile.', draw: (L) => mapIcon(L) },
    { g: 'carte', id: 'journal', name: 'Journal', note: 'Livre ouvert.', draw: (L) => bookIcon(L) },
    { g: 'carte', id: 'carte-encre', name: 'Carte · encre', note: 'Version sur bouton abricot (onglet actif).', draw: (L) => mapIcon(L, 'encre'), onAccent: true },
    { g: 'carte', id: 'journal-encre', name: 'Journal · encre', note: 'Sur bouton abricot.', draw: (L) => bookIcon(L, 'encre'), onAccent: true },
    { g: 'carte', id: 'micro-encre', name: 'Note rapide · encre', note: 'Sur fond clair ou abricot.', draw: (L) => micro(L, 'encre'), onAccent: true },
    { g: 'reve', id: 'chevron-gauche', name: 'Jour précédent', note: '‹', draw: chevron(1) },
    { g: 'reve', id: 'chevron-droit', name: 'Jour suivant', note: '›', draw: chevron(-1) },
    { g: 'reve', id: 'fermer', name: 'Fermer', note: '×', draw: closeX },
    { g: 'reve', id: 'supprimer', name: 'Supprimer', note: 'Corbeille, or rose corail.', draw: (L) => trash(L) },
    { g: 'reve', id: 'eclair-encre', name: 'Note rapide (badge)', note: 'Éclair, sur la pastille abricot.', draw: bolt('encre'), onAccent: true },
    { g: 'reve', id: 'eclair', name: 'Éclair', note: 'Version or rose.', draw: bolt('rose') },
    { g: 'reve', id: 'micro-bouton', name: 'Note vocale', note: 'Le grand bouton rond : abricot, double filet.', draw: bigMic },
    { g: 'reve', id: 'personne', name: 'Personne réelle', note: 'Buste.', draw: (L) => person(L) },
    { g: 'reve', id: 'imaginaire', name: 'Imaginaire', note: 'Personnage ou lieu imaginaire : trois étoiles.', draw: (L) => imaginary(L) },
    { g: 'reve', id: 'lieu-reel', name: 'Lieu réel', note: 'Globe crépuscule et méridiens.', draw: realPlace },
    { g: 'reve', id: 'vehicule', name: 'Véhicule', note: 'Voilier, voiles pastel.', draw: boat },
    { g: 'medias', id: 'image', name: 'Image', note: 'Cadre, montagnes, étoile.', draw: imageIcon },
    { g: 'medias', id: 'musique', name: 'Musique', note: 'Deux croches.', draw: musicIcon },
    { g: 'medias', id: 'video', name: 'Vidéo', note: 'Pellicule.', draw: filmIcon },
    { g: 'medias', id: 'fichier', name: 'Fichier', note: 'Page cornée.', draw: fileIcon },
    { g: 'neuf', id: 'lune-contour', name: 'Lune · contour', note: 'Version simple : juste le contour, et l\u2019étoile.', draw: moonOutline },
    { g: 'neuf', id: 'boussole-sans-fond', name: 'Boussole sans fond', note: 'Rose et filets, graduations en or, plus de cadran.', draw: (L) => compass(L, 1) },
    { g: 'neuf', id: 'boussole-rose-seule', name: 'Boussole · rose seule', note: 'Seulement la rose des vents.', draw: (L) => compass(L, 2) },
    { g: 'neuf', id: 'reglages-sans-fond', name: 'Réglages sans fond', note: 'La roue seule, cœur évidé.', draw: (L) => gear(L, 'rose', true) },
    { g: 'neuf', id: 'zoom-plus-fin', name: 'Zoom + · fin', note: 'Glyphe seul, sans bouton.', draw: (L) => thinPlus(L) },
    { g: 'neuf', id: 'zoom-moins-fin', name: 'Zoom − · fin', note: 'Glyphe seul.', draw: (L) => thinMinus(L) },
    { g: 'neuf', id: 'recentrer-fin', name: 'Recentrer · fin', note: 'Étoile seule.', draw: (L) => thinStar(L) },
    { g: 'neuf', id: 'zoom-plus-carre', name: 'Zoom + · carré', note: 'Petit bouton carré arrondi, un filet.', draw: squareBtn(thinPlus) },
    { g: 'neuf', id: 'zoom-moins-carre', name: 'Zoom − · carré', note: 'Idem.', draw: squareBtn(thinMinus) },
    { g: 'neuf', id: 'recentrer-carre', name: 'Recentrer · carré', note: 'Idem.', draw: squareBtn(thinStar) },
    { g: 'neuf', id: 'zoom-groupe', name: 'Zoom groupé', note: '+ et − dans une seule gélule.', draw: zoomGroup },
    { g: 'neuf', id: 'nouveau-reve-b', name: 'Nouveau rêve · B', note: 'Plus fin, petite étoile.', draw: newDreamB('rose') },
    { g: 'neuf', id: 'nouveau-reve-b-encre', name: 'Nouveau rêve · B encre', note: 'Pour le bouton abricot.', draw: newDreamB('encre'), onAccent: true },
    { g: 'neuf', id: 'nouveau-reve-c', name: 'Nouveau rêve · C', note: 'Une étoile marquée d\u2019un plus.', draw: newDreamC('rose') },
    { g: 'neuf', id: 'nouveau-reve-c-encre', name: 'Nouveau rêve · C encre', note: 'Pour le bouton abricot.', draw: newDreamC('encre'), onAccent: true },
    { g: 'neuf', id: 'lien-b', name: 'Lien · B', note: 'Deux maillons en gélule, entrelacés.', draw: linkB },
    { g: 'neuf', id: 'vue-pc', name: 'Vue PC', note: 'Écran de bureau, pendant de « Vue mobile ».', draw: (L) => desktop(L) },
    { g: 'neuf', id: 'retour', name: 'Retour', note: 'Flèche de l\u2019en-tête mobile.', draw: back },
    ...[0, 1, 2, 3, 4, 5].map((k) => ({ g: 'lucA', id: `lucidite-a-${k}`, name: `Lucidité A · ${k}`, note: k ? '' : 'Lune nue, pastel.', draw: phaseB(k, 'pastel') })),
    ...[0, 1, 2, 3, 4, 5].map((k) => ({ g: 'lucB', id: `lucidite-b-${k}`, name: `Lucidité B · ${k}`, note: k ? '' : 'Partie éclairée en or rose.', draw: phaseB(k, 'or') })),
    { g: 'barre', id: 'barre-reglette', name: 'Barre', note: 'D\u2019orage à soleil, cinq crans.', draw: moodTrack },
    { g: 'barre', id: 'barre-curseur', name: 'Curseur', note: 'Bouton d\u2019or rose, cœur crépuscule.', draw: moodThumb },
    { g: 'sommeil', id: 'sommeil', name: 'Sommeil', note: 'Le lit : bouton et badge « Sommeil ».', draw: (L) => bed(L) },
    { g: 'sommeil', id: 'coucher', name: 'Coucher', note: 'Le lit, la lune qui se lève.', draw: (L) => bed(L, true) },
    { g: 'sommeil', id: 'endormissement', name: 'Endormissement', note: 'Lune endormie, œil clos, trois « z ».', draw: sleepyMoon },
    { g: 'sommeil', id: 'reveil', name: 'Réveil', note: 'Réveille-matin, cadran crépuscule.', draw: alarm },
    { g: 'sommeil', id: 'lever', name: 'Lever', note: 'Le soleil qui se lève sur l\u2019horizon.', draw: risingSun },
    ...Object.keys(MOMENTS).map((k) => ({ g: 'moments', id: `moment-${k}`, name: { aube: 'Aube', journee: 'Journée', crepuscule: 'Crépuscule', nuit: 'Nuit' }[k], note: '', draw: (L) => moment(L, MOMENTS[k]) })),
    ...NEW.map(([g, id, name, note, draw, onAccent]) => ({ g, id, name, note, draw, onAccent })),
    ...NEW2.map(([g, id, name, note, draw, onAccent]) => ({ g, id, name, note, draw, onAccent })),
    ...NEW3.map(([g, id, name, note, draw, onAccent]) => ({ g, id, name, note, draw, onAccent })),
    ...S4.map(([g, id, name, note, draw, onAccent]) => ({ g, id, name, note, draw, onAccent })),
    ...Object.keys(weather).map((w) => ({ g: 'meteo', id: `meteo-${w}`, name: WEATHER_NAMES[w], note: '', draw: weather[w] })),
    ...Object.entries(faces).map(([id, [n, d]]) => ({ g: 'humeur', id: `humeur-${id}`, name: n, note: '', draw: d })),
    ...[1, 2, 3, 4, 5].map((k) => ({ g: 'clarte', id: `clarte-${k}`, name: `Clarté ${k}`, note: ['Étoile cachée par un nuage.', 'Elle perce.', 'À moitié dégagée.', 'Nette.', 'Étoile éclatante.'][k - 1], draw: clarity(k) })),
  ];

  function renderItem(id) {
    const it = typeof id === 'object' ? id : ITEMS.find((k) => k.id === id); const L = createLayers(); it.draw(L);
    const lights = [{ dir: [-0.45, -0.62, 0.64], color: [1.3, 1.24, 1.12] }, { dir: [0.7, 0.45, 0.5], color: [0.2, 0.22, 0.38], shadow: false }];
    const out = render(L, { seed: 7, lights, room: [0.26, 0.24, 0.28], inside: () => false, sheen: 0.5, lichen: 0, wear: 0.05, grain: 0.01, saturation: 1, dropShadow: 0, glint: 0.25, shadowHeight: 0.3 });
    const ctx = out.getContext('2d'); ctx.save(); ctx.globalCompositeOperation = 'destination-in'; ctx.drawImage(L.A, 0, 0); ctx.restore();
    return out;
  }
  function renderAll(cb, groups) { const out = {}; for (const it of ITEMS) if (!groups || groups.includes(it.g)) out[it.id] = { png: renderItem(it.id).toDataURL('image/png') }; cb(out); }
  const GROUPS = { carte: 'Carte et barre d\u2019outils', reve: 'Fiche du rêve', medias: 'Médias', meteo: 'Météo', humeur: 'Humeur', clarte: 'Clarté du rêve', moments: 'Moments de la journée', 'n4-reves': 'Statistiques · Rêves', 'n4-types': 'Types de rêve', 'n4-sommeil': 'Sommeil', 'n4-croise': 'Croisées', 'n4-lieux': 'Lieux', 'n4-fiche': 'Fiches (lieu, personne)', 'n4-pers': 'Personnes', 'n4-liens': 'Liens (dans ta vie)', 'n4-divers': 'Divers', 'n3-a': 'Commande 3 · priorité (11)', 'n3-b': 'Commande 3 · facultatives (9)', 'n2-p1': 'Priorité 1', 'n2-p2': 'Priorité 2 · journal', 'n2-p3': 'Priorité 3 · lecture', 'n-qual': 'À refaire · qualité du sommeil et glisser', 'n-base': 'Nouvelles · partout', 'n-carte': 'Nouvelles · carte', 'n-medias': 'Nouvelles · médias', 'n-reglages': 'Nouvelles · réglages', sommeil: 'Sommeil', neuf: 'Nouvelles propositions', lucA: 'Lucidité · A', lucB: 'Lucidité · B', barre: 'Barre' };
  // Validées par l'utilisateur : exportées prêtes à l'emploi.
  const READY = ['sommeil', 'coucher', 'endormissement', 'reveil', 'lever', 'lune-crepuscule', 'micro', 'micro-encre', 'telephone', 'carte', 'carte-encre', 'journal', 'journal-encre', 'chevron-gauche', 'chevron-droit', 'fermer', 'supprimer', 'eclair', 'eclair-encre', 'micro-bouton', 'personne', 'imaginaire', 'lieu-reel', 'vehicule', 'image', 'musique', 'video', 'fichier', 'lune-contour', 'boussole-sans-fond', 'reglages-sans-fond', 'zoom-plus-fin', 'zoom-moins-fin', 'recentrer-fin', 'nouveau-reve-b', 'nouveau-reve-b-encre', 'lien-b', 'vue-pc', 'retour', 'lucidite-b-0', 'lucidite-b-1', 'lucidite-b-2', 'lucidite-b-3', 'lucidite-b-4', 'lucidite-b-5', 'meteo-soleil', 'meteo-soleil-voile', 'meteo-eclaircie', 'meteo-nuage', 'meteo-averse', 'meteo-pluie', 'meteo-neige', 'meteo-orage', 'meteo-orage-pluie', 'meteo-tornade', 'meteo-arc-en-ciel', 'humeur-colere', 'humeur-degout', 'humeur-pleurs', 'humeur-peur', 'humeur-soupir', 'humeur-tristesse', 'humeur-ennui', 'humeur-agacement', 'humeur-gene', 'humeur-ironie', 'humeur-gloussement', 'humeur-tendresse', 'humeur-amour', 'humeur-cool', 'humeur-emerveille', 'humeur-joie', 'humeur-fou-rire', 'clarte-1', 'clarte-2', 'clarte-3', 'clarte-4', 'clarte-5', 'moment-aube', 'moment-journee', 'moment-crepuscule', 'moment-nuit', 'ajouter', 'ajouter-petit', 'statistiques', 'retirer', 'coche', 'completer', 'modifier', 'devant', 'derriere', 'epingle', 'voir-plus', 'lecture', 'pause', 'stop', 'ouvrir-lien', 'partager', 'telecharger', 'image-vide', 'exporter', 'importer', 'connexion', 'deconnexion', 'synchroniser', 'maj-rechercher', 'maj-telecharger', 'redemarrer', 'rapport', 'nouvelle-version', 'energie-1', 'energie-2', 'energie-3', 'energie-4', 'energie-5', 'video-lien', 'qualite-1', 'qualite-2', 'qualite-3', 'qualite-4', 'qualite-5', 'glisser', 'statistiques-encre', 'sommeil-encre', 'enregistrer', 'enregistrer-encre', 'page-precedente', 'page-suivante', 'rechercher', 'aujourdhui', 'filtre-tout', 'filtre-tout-encre', 'filtre-lucides', 'filtre-lucides-encre', 'marque-reve', 'marque-sommeil', 'deplier', 'replier', 'voir-carte', 'etiquette', 'compte-lieux', 'compte-personnes', 'compte-notes', 'pinceau', 'zoom-poignee', 'taille-petite', 'taille-grande', 'proposition', 'annuler', 'retirer-point', 'dessiner-trajet', 'dessiner-riviere', 'voir-lieu-carte', 'cours-auto', 'stat-reves-notes', 'stat-chaine', 'type-cauchemar', 'type-mauvais', 'type-recurrent', 'type-faux-reveil', 'type-paralysie', 'type-premonitoire', 'type-reve-dans-reve', 'type-demi-sommeil', 'sieste', 'croise-nuit-reve', 'croise-delai', 'croise-lucide-reveil', 'croise-humeur-gardee', 'croise-energie', 'nouveau-lieu', 'reve-avec-lieu', 'le-plus', 'le-plus-loin', 'chez-moi', 'ancien-chez-moi', 'lieu-regulier', 'de-passage', 'stat-reves-avec', 'stat-part', 'stat-rang', 'stat-premiere-fois', 'stat-derniere-fois', 'stat-rythme', 'nouvelle-personne', 'reve-avec-quelquun', 'par-reve', 'lien-famille', 'lien-ami', 'lien-amour', 'lien-travail', 'lien-animal', 'lien-inconnu', 'lien-personnage', 'filtres', 'etiquette-basique'];
  root.LogosUI = { ITEMS, GROUPS, READY, render: renderItem, renderAll, kit: { enamel, gold, goldTube, filet, cloud, cloudPath, star4, rr, ramp, sun, hexArr, faceKit, ROSE, CREP, NIGHT, PEARL, INK, FACE, TONE } };
}(window));
