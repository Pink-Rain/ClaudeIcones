// Labo Eraser — kit d'interface de Dream Map dans la DA du logo retenu (Crépuscule · double filet) :
// or rose en relief, émail crépuscule, double filet comme motif commun. Rendu relief, 512 × 512, détouré.
(function (root) {
  'use strict';
  const { TAU, createLayers, render, clamp01, smooth, sample, getFields } = root.Relief;
  const { circle, poly, smoothPath } = root.Helpers;
  const Pr = root.Props;
  const { metal, glow, mix, shade } = root.Armory.kit;
  const { sparkle, crescentPath } = root.Logos.kit;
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
  function bed(L, moon = false) {
    for (const x of [94, 418]) goldTube(L, poly([[x, 384], [x, 438]], false), 24, 0.34);
    gold(L, rr(56, 168, 56, 226, 22), 0.36, 'rose', { radius: 12, lift: 0.12 });
    gold(L, rr(404, 254, 48, 140, 18), 0.36, 'rose', { radius: 10, lift: 0.1 });
    gold(L, rr(70, 334, 380, 56, 18), 0.38, 'rose', { radius: 12, lift: 0.12 });
    enamel(L, rr(110, 290, 296, 50, 18), 0.4, PEARL_BED, 290, 340, { radius: 14, lift: 0.08 });
    enamel(L, (ctx) => { ctx.beginPath(); ctx.ellipse(168, 270, 50, 30, -0.08, 0, TAU); }, 0.46, [[250, 242, 250], [214, 198, 232]], 240, 300, { radius: 16, lift: 0.1 });
    enamel(L, (ctx) => { ctx.beginPath(); ctx.moveTo(212, 336); ctx.lineTo(212, 276); ctx.quadraticCurveTo(300, 232, 410, 262); ctx.lineTo(410, 336); ctx.closePath(); }, 0.48, CREP, 236, 336, { radius: 16, lift: 0.1 });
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
    ...['Orage', 'Pluie', 'Nuageux', 'Éclaircie', 'Soleil'].map((n, k) => ({ g: 'meteo', id: `meteo-${k + 1}`, name: `Météo ${k + 1}`, note: n, draw: mood[k] })),
  ];

  function renderItem(id) {
    const it = ITEMS.find((k) => k.id === id); const L = createLayers(); it.draw(L);
    const lights = [{ dir: [-0.45, -0.62, 0.64], color: [1.3, 1.24, 1.12] }, { dir: [0.7, 0.45, 0.5], color: [0.2, 0.22, 0.38], shadow: false }];
    const out = render(L, { seed: 7, lights, room: [0.26, 0.24, 0.28], inside: () => false, sheen: 0.5, lichen: 0, wear: 0.05, grain: 0.01, saturation: 1, dropShadow: 0, glint: 0.25, shadowHeight: 0.3 });
    const ctx = out.getContext('2d'); ctx.save(); ctx.globalCompositeOperation = 'destination-in'; ctx.drawImage(L.A, 0, 0); ctx.restore();
    return out;
  }
  function renderAll(cb, groups) { const out = {}; for (const it of ITEMS) if (!groups || groups.includes(it.g)) out[it.id] = { png: renderItem(it.id).toDataURL('image/png') }; cb(out); }
  const GROUPS = { carte: 'Carte et barre d\u2019outils', reve: 'Fiche du rêve', medias: 'Médias', meteo: 'Météo', sommeil: 'Sommeil', neuf: 'Nouvelles propositions', lucA: 'Lucidité · A', lucB: 'Lucidité · B', barre: 'Barre' };
  // Validées par l'utilisateur : exportées prêtes à l'emploi.
  const READY = ['sommeil', 'coucher', 'endormissement', 'reveil', 'lever', 'lune-crepuscule', 'micro', 'micro-encre', 'telephone', 'carte', 'carte-encre', 'journal', 'journal-encre', 'chevron-gauche', 'chevron-droit', 'fermer', 'supprimer', 'eclair', 'eclair-encre', 'micro-bouton', 'personne', 'imaginaire', 'lieu-reel', 'vehicule', 'image', 'musique', 'video', 'fichier', 'meteo-1', 'meteo-2', 'meteo-3', 'meteo-4', 'meteo-5', 'lune-contour', 'boussole-sans-fond', 'reglages-sans-fond', 'zoom-plus-fin', 'zoom-moins-fin', 'recentrer-fin', 'nouveau-reve-b', 'nouveau-reve-b-encre', 'lien-b', 'vue-pc', 'retour', 'lucidite-b-0', 'lucidite-b-1', 'lucidite-b-2', 'lucidite-b-3', 'lucidite-b-4', 'lucidite-b-5'];
  root.LogosUI = { ITEMS, GROUPS, READY, render: renderItem, renderAll };
}(window));
