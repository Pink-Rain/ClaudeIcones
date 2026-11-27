// Labo Eraser — humeur, DA « ciel » : 18 émotions × 3 familles (étoile, nuage, planète).
// Règle : exagération maximale des traits. Planètes toutes uniques ; étoiles et nuages varient
// de forme, de couleur et d'accessoire selon l'émotion.
(function (root) {
  'use strict';
  const { TAU, getFields, sample, smooth, clamp01, rng } = root.Relief;
  const { circle, poly, smoothPath } = root.Helpers;
  const Pr = root.Props;
  const { glow, mix, shade } = root.Armory.kit;
  const { sparkle, softStar } = root.Logos.kit;
  const { enamel, gold, goldTube, ramp, ROSE, PEARL, cloudPath } = root.LogosUI.kit;
  const C = 256, CY = 262;
  const INK = '#2e1c44', CREAM = '#f8ece4', BLUSH = '#f07c90', TEAR = '#6a92e0';

  const EMOTIONS = [
    ['colere', 'Colère'], ['degout', 'Dégoût'], ['pleurs', 'Pleurs'], ['peur', 'Peur'], ['soupir', 'Soupir'], ['tristesse', 'Tristesse'],
    ['ennui', 'Ennui'], ['agacement', 'Agacement'], ['gene', 'Gêne'], ['ironie', 'Ironie'], ['gloussement', 'Gloussement'], ['tendresse', 'Tendresse'],
    ['amour', 'Amour'], ['cool', 'Cool'], ['emerveille', 'Émerveillement'], ['joie', 'Joie'], ['fou-rire', 'Fou rire'], ['sourire', 'Sourire'],
  ];

  /* =====================================================================
     Visage exagéré, dans un repère local : unité = visage de 400 px, (0, 0) au centre.
     ===================================================================== */
  function face(L, cx, cy, s, emo, o = {}) {
    const rot = (emo === 'ironie' ? Math.PI : 0) + (emo === 'fou-rire' ? -0.42 : 0) + (o.rot || 0);
    const cs = Math.cos(rot), sn = Math.sin(rot), ink = o.ink || INK;
    const M = (x, y) => [cx + (x * cs - y * sn) * s, cy + (x * sn + y * cs) * s];
    const arcP = (x, y, r, a0, a1, n = 30) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / n; return M(x + Math.cos(a) * r, y + Math.sin(a) * r); });
    const ellP = (x, y, rx, ry, n = 44) => Array.from({ length: n }, (_, i) => { const a = (i / n) * TAU; return M(x + Math.cos(a) * rx, y + Math.sin(a) * ry); });
    const line = (pts, w) => L.engrave(smoothPath(pts.map(([x, y]) => M(x, y)), false), w * s, 0.34, { albedo: ink });
    const arc = (x, y, r, a0, a1, w) => L.engrave(poly(arcP(x, y, r, a0, a1), false), w * s, 0.34, { albedo: ink });
    const fill = (pts, col = '#3a1238') => L.engraveFill(poly(pts), 0.34, { albedo: col });
    const solid = (pts, col, z = 0.6, kind = 'glass') => L.fill(poly(pts), { albedo: col, height: z, kind, rough: 0.2, op: 'source-over' });
    const blush = (y = 34, x = 150, k = 1) => { for (const sx of [-1, 1]) L.fill(poly(ellP(sx * x, y, 62 * k, 36 * k)), { albedo: BLUSH, alpha: 0.62, keepMaterial: true, clip: o.clip }); };
    // Yeux.
    const happy = (y = -46, x = 84, r = 54, w = 34) => { arc(-x, y + 18, r, Math.PI * 1.08, Math.PI * 1.92, w); arc(x, y + 18, r, Math.PI * 1.08, Math.PI * 1.92, w); };
    const closedDown = (y = -40, x = 84, r = 50, w = 30) => { arc(-x, y - 24, r, Math.PI * 0.12, Math.PI * 0.88, w); arc(x, y - 24, r, Math.PI * 0.12, Math.PI * 0.88, w); };
    const squeeze = (y = -40, x = 84) => { line([[-x - 50, y - 44], [-x + 16, y], [-x - 50, y + 44]], 30); line([[x + 50, y - 44], [x - 16, y], [x + 50, y + 44]], 30); };
    const white = (x, y, rx, ry = rx) => { solid(ellP(x, y, rx, ry), '#fbf7f6', 0.58); L.engrave(poly(ellP(x, y, rx, ry).concat([ellP(x, y, rx, ry)[0]]), false), 7 * s, 0.25, { albedo: ink }); };
    const dot = (x, y, rx, ry = rx, col = ink) => L.engraveFill(poly(ellP(x, y, rx, ry)), 0.3, { albedo: col });
    const glint = (x, y, r) => solid(ellP(x, y, r, r), '#ffffff', 0.62);
    // Bouches.
    const grin = (y = 30, r = 150, teeth = true) => { fill(arcP(0, y, r, 0, Math.PI, 40)); if (teeth) solid([M(-r * 0.88, y + 4), M(r * 0.88, y + 4), M(r * 0.8, y + 40), M(-r * 0.8, y + 40)], '#fbf4f2', 0.6); solid(arcP(0, y + r * 1.04, r * 0.58, Math.PI * 1.14, Math.PI * 1.86, 24), '#ec6c8a', 0.59); };
    const wail = (y = 96, rx = 74, ry = 110) => { fill(ellP(0, y, rx, ry)); solid(ellP(0, y + ry * 0.55, rx * 0.66, ry * 0.32), '#ec6c8a', 0.59); };
    const smile = (y = 40, r = 120, w = 30) => arc(0, y - 40, r, Math.PI * 0.16, Math.PI * 0.84, w);
    const frown = (y = 150, r = 90, w = 30) => arc(0, y, r, Math.PI * 1.2, Math.PI * 1.8, w);
    const tears = (len = 230, w = 44) => { for (const sx of [-1, 1]) L.taper([M(sx * 84, -10), M(sx * 104, len * 0.45), M(sx * 126, len)], [w * s * 0.8, w * s * 1.3], { albedo: TEAR, base: 0.6, peak: 0.68, kind: 'glass', rough: 0.15 }); };
    const heart = (x, y, r, col = '#ee6a88', z = 0.6) => { const [hx, hy] = M(x, y); const R = r * s; Pr.pillow(L, (ctx) => { ctx.beginPath(); ctx.moveTo(hx, hy + R * 0.9); ctx.bezierCurveTo(hx - R * 1.45, hy - R * 0.1, hx - R * 0.72, hy - R * 1.25, hx, hy - R * 0.45); ctx.bezierCurveTo(hx + R * 0.72, hy - R * 1.25, hx + R * 1.45, hy - R * 0.1, hx, hy + R * 0.9); ctx.closePath(); }, { base: z, lift: 0.1, radius: R * 0.45, kind: 'glass', rough: 0.18, color: (gx, gy, t) => shade(hexA(col), 0.78 + 0.32 * t) }); };
    const hand = (x, y, a, k = 1) => { const [hx, hy] = M(x, y); gold(L, (ctx) => { ctx.beginPath(); ctx.ellipse(hx, hy, 62 * k * s, 82 * k * s, rot + a, 0, TAU); }, 0.6, 'rose', { radius: 22 * s, lift: 0.12 }); };
    const sweat = (x, y, r = 34) => { const [hx, hy] = M(x, y); const R = r * s; L.fill((ctx) => { ctx.beginPath(); ctx.moveTo(hx, hy - R * 1.6); ctx.quadraticCurveTo(hx + R, hy, hx, hy + R); ctx.quadraticCurveTo(hx - R, hy, hx, hy - R * 1.6); ctx.closePath(); }, { albedo: '#9cc2f4', height: 0.62, kind: 'glass', rough: 0.1, op: 'source-over' }); };

    switch (emo) {
      case 'colere':
        line([[-170, -130], [-40, -66]], 40); line([[170, -130], [40, -66]], 40);
        fill([...arcP(-84, -30, 46, 0.05 * Math.PI, 1.0 * Math.PI, 16), M(-40, -46)], ink); fill([...arcP(84, -30, 46, 0, 0.95 * Math.PI, 16), M(40, -46)], ink);
        solid([M(-130, 64), M(130, 64), M(130, 150), M(-130, 150)], '#fbf4f2', 0.6);
        L.engrave(poly([M(-130, 64), M(130, 64), M(130, 150), M(-130, 150), M(-130, 64)], false), 16 * s, 0.34, { albedo: ink });
        line([[-130, 107], [130, 107]], 10); for (const x of [-65, 0, 65]) line([[x, 64], [x, 150]], 10);
        break;
      case 'degout':
        squeeze(-50); line([[-130, 96], [-80, 66], [-30, 100], [20, 66], [70, 100], [120, 70]], 26);
        L.taper([M(-10, 96), M(-24, 200), M(10, 280)], [60 * s, 46 * s], { albedo: '#9ad27e', base: 0.6, peak: 0.68, kind: 'glass', rough: 0.2 });
        break;
      case 'pleurs': closedDown(-36); wail(110, 86, 120); tears(260, 54); break;
      case 'peur':
        white(-84, -40, 76, 84); white(84, -40, 76, 84); dot(-84, -34, 16); dot(84, -34, 16);
        wail(124, 54, 96); sweat(168, -150, 40);
        line([[-150, -150], [-60, -170]], 22); line([[150, -150], [60, -170]], 22);
        break;
      case 'soupir':
        closedDown(-30, 84, 54, 30); dot(64, 104, 30, 26);
        break;
      case 'tristesse':
        line([[-170, -110], [-50, -150]], 30); line([[170, -110], [50, -150]], 30);
        for (const sx of [-1, 1]) { white(sx * 84, -36, 70, 76); dot(sx * 84, -26, 44, 50); glint(sx * 84 - 18, -48, 16); glint(sx * 84 + 16, -6, 8); }
        frown(170, 70, 28);
        break;
      case 'ennui':
        for (const sx of [-1, 1]) { white(sx * 84, -26, 68, 52); dot(sx * 84, -6, 24); solid(arcP(sx * 84, -26, 70, Math.PI, TAU, 20).concat([M(sx * 84 + 70, -26)]), o.lid || '#d9b8b4', 0.6); line([[sx * 84 - 72, -26], [sx * 84 + 72, -26]], 18); }
        line([[-90, 120], [-40, 104], [10, 124], [60, 102], [100, 118]], 24);
        break;
      case 'agacement':
        for (const sx of [-1, 1]) { white(sx * 84, -34, 74, 78); dot(sx * 84, -86, 30, 22); }
        line([[-80, 132], [90, 112]], 28); sweat(-170, -130, 30);
        break;
      case 'gene':
        dot(-74, -40, 26, 34); dot(74, -40, 26, 34); arc(0, -10, 110, Math.PI * 0.22, Math.PI * 0.78, 26); line([[-60, 112], [-20, 100], [20, 116], [60, 100]], 18);
        blush(36, 150, 1.3); sweat(170, -110, 36);
        break;
      case 'ironie': dot(-80, -40, 30, 40); dot(80, -40, 30, 40); smile(70, 130, 32); break;
      case 'gloussement': happy(); blush(40, 160, 1.4); fill(arcP(30, 70, 64, 0, Math.PI, 24)); solid(arcP(30, 70 + 64 * 1.04, 36, Math.PI * 1.14, Math.PI * 1.86, 16), '#ec6c8a', 0.59); break;
      case 'tendresse': closedDown(-36, 84, 50, 30); blush(40, 160, 1.5); smile(70, 70, 28); break;
      case 'amour': happy(); blush(40, 160, 1.2); smile(56, 104, 30); heart(-200, -190, 54); heart(210, 40, 62); heart(-190, 170, 42); break;
      case 'cool':
        for (const sx of [-1, 1]) { const pts = [M(sx * 20, -90), M(sx * 196, -90), M(sx * 186, -10), M(sx * 140, 20), M(sx * 60, 20), M(sx * 24, -10)]; solid(pts, '#241a44', 0.62); solid([M(sx * 150, -76), M(sx * 176, -76), M(sx * 120, -10), M(sx * 100, -10)], '#6a5aa8', 0.63); }
        L.tube(poly([M(-40, -86), M(40, -86)], false), 18 * s, { albedo: '#241a44', base: 0.6, peak: 0.64, kind: 'glass', rough: 0.1 });
        arc(30, 30, 110, Math.PI * 0.2, Math.PI * 0.7, 28);
        break;
      case 'emerveille': heart(-90, -50, 92, '#ee5a82'); heart(90, -50, 92, '#ee5a82'); grin(54, 140, false); break;
      case 'joie': happy(-50, 88, 58, 36); grin(30, 160); blush(40, 176, 1.2); break;
      case 'fou-rire': squeeze(-46, 90); grin(30, 150); for (const sx of [-1, 1]) L.taper([M(sx * 130, -40), M(sx * 220, -10), M(sx * 280, 60)], [40 * s, 30 * s], { albedo: TEAR, base: 0.6, peak: 0.68, kind: 'glass', rough: 0.15 }); break;
      case 'sourire': dot(-84, -40, 34, 46); dot(84, -40, 34, 46); glint(-94, -58, 10); glint(74, -58, 10); smile(70, 120, 30); blush(46, 160, 1); break;
      default: break;
    }
    if (emo === 'emerveille') blush(46, 160, 1.1);
    return M;
  }
  const rgbS = (c) => `rgb(${c.map(Math.round).join(',')})`;
  const hexA = (h) => { const v = parseInt(h.slice(1), 16); return [(v >> 16) & 255, (v >> 8) & 255, v & 255]; };

  /* =====================================================================
     Étoiles : émail coloré selon l'émotion, liseré d'or rose ; forme qui varie.
     ===================================================================== */
  const STAR = {
    colere: { c: [[240, 104, 92], [186, 50, 66]], n: 7, inner: 0.5, rot: 0.2 },
    degout: { c: [[206, 224, 142], [140, 182, 108]], n: 5, inner: 0.58, rot: 0.15 },
    pleurs: { c: [[176, 196, 244], [116, 140, 212]], n: 5, inner: 0.58, rot: -0.1 },
    peur: { c: [[214, 224, 250], [150, 170, 230]], n: 4, inner: 0.46, rot: 0 },
    soupir: { c: [[238, 214, 196], [210, 172, 156]], n: 5, inner: 0.62, rot: 0.32 },
    tristesse: { c: [[178, 176, 226], [126, 124, 190]], n: 5, inner: 0.6, rot: 0.62 },
    ennui: { c: [[204, 194, 206], [158, 148, 172]], n: 5, inner: 0.64, rot: 0.1 },
    agacement: { c: [[246, 188, 138], [222, 136, 96]], n: 6, inner: 0.56, rot: 0 },
    gene: { c: [[246, 170, 182], [220, 118, 140]], n: 5, inner: 0.6, rot: 0, melt: true },
    ironie: { c: [[220, 196, 240], [170, 140, 214]], n: 5, inner: 0.58, rot: Math.PI / 5 },
    gloussement: { c: [[252, 204, 192], [238, 150, 150]], n: 5, inner: 0.6, rot: -0.16 },
    tendresse: { c: [[252, 212, 200], [238, 170, 168]], n: 5, inner: 0.62, rot: 0 },
    amour: { c: [[250, 170, 192], [226, 104, 148]], n: 5, inner: 0.6, rot: 0 },
    cool: { c: [[160, 140, 226], [96, 78, 180]], n: 5, inner: 0.56, rot: 0.12, ink: CREAM },
    emerveille: { c: [[252, 222, 160], [240, 168, 116]], n: 8, inner: 0.62, rot: 0 },
    joie: { c: [[254, 216, 150], [242, 168, 108]], n: 5, inner: 0.6, rot: 0 },
    'fou-rire': { c: [[254, 204, 140], [238, 150, 98]], n: 5, inner: 0.58, rot: -0.5 },
    sourire: { c: [[246, 204, 172], [228, 160, 140]], n: 5, inner: 0.6, rot: 0 },
  };
  function starEmo(L, emo) {
    const st = STAR[emo]; const path = softStar(C, 276, 236, st.rot, st.inner, st.n);
    enamel(L, path, 0.3, st.c, 40, 500, { radius: 64, lift: 0.2 });
    L.stroke(path, 8, { albedo: '#d49a84', height: 0.5, ...ROSE });
    if (st.melt) drips(L, [[206, 486, 120, 40], [292, 500, 140, 46], [362, 470, 90, 32]], st.c);
    face(L, C, 296, 0.74, emo, { ink: st.ink, lid: rgbS(st.c[0]), clip: path });
    accessory(L, emo, 'star');
  }

  /* =====================================================================
     Nuages : trois silhouettes, teinte et météo selon l'émotion.
     ===================================================================== */
  const CLOUD = {
    colere: { c: [[110, 84, 140], [58, 38, 84]], v: 'storm', ink: CREAM }, degout: { c: [[208, 228, 178], [150, 186, 128]], v: 'a' }, pleurs: { c: [[170, 168, 214], [112, 104, 168]], v: 'a', ink: CREAM },
    peur: { c: [[214, 222, 246], [160, 172, 222]], v: 'tall' }, soupir: { c: [[246, 240, 250], [204, 192, 228]], v: 'flat' }, tristesse: { c: [[188, 184, 222], [136, 130, 184]], v: 'flat' },
    ennui: { c: [[220, 214, 226], [176, 168, 190]], v: 'flat' }, agacement: { c: [[248, 214, 196], [222, 168, 150]], v: 'a' }, gene: { c: [[252, 214, 224], [232, 160, 184]], v: 'a', melt: true },
    ironie: { c: [[232, 222, 248], [190, 176, 226]], v: 'flip' }, gloussement: { c: [[252, 232, 236], [236, 196, 210]], v: 'tall' }, tendresse: { c: [[252, 236, 236], [232, 200, 214]], v: 'a' },
    amour: { c: [[252, 214, 226], [236, 156, 186]], v: 'tall' }, cool: { c: [[200, 190, 236], [140, 126, 200]], v: 'a' }, emerveille: { c: [[252, 240, 222], [236, 200, 196]], v: 'tall' },
    joie: { c: [[252, 244, 236], [226, 204, 226]], v: 'a' }, 'fou-rire': { c: [[252, 240, 228], [230, 200, 214]], v: 'a' }, sourire: { c: [[248, 242, 252], [210, 196, 232]], v: 'a' },
  };
  const cloudShapes = {
    a: (ctx) => cloudPath(0, 20, 1.08)(ctx),
    storm: (ctx) => cloudPath(0, 0, 1.12)(ctx),
    tall: (ctx) => { ctx.beginPath(); for (const [x, y, r] of [[170, 300, 100], [256, 200, 140], [350, 296, 104]]) { ctx.moveTo(x + r, y); ctx.arc(x, y, r, 0, TAU); } ctx.roundRect(80, 300, 352, 110, 55); },
    flat: (ctx) => { ctx.beginPath(); for (const [x, y, r] of [[140, 290, 80], [230, 240, 104], [330, 250, 96], [410, 296, 66]]) { ctx.moveTo(x + r, y); ctx.arc(x, y, r, 0, TAU); } ctx.roundRect(60, 290, 410, 100, 50); },
    flip: (ctx) => { ctx.translate(0, 2 * CY); ctx.scale(1, -1); cloudPath(0, 20, 1.08)(ctx); },
  };
  function cloudEmo(L, emo) {
    const cl = CLOUD[emo];
    if (emo === 'pleurs') for (const x of [150, 230, 310, 380]) L.tube(poly([[x + 16, 410], [x - 10, 480]], false), 20, { albedo: '#9cc0f2', base: 0.3, peak: 0.38, kind: 'glass', rough: 0.15 });
    if (emo === 'colere') gold(L, poly([[300, 330], [236, 440], [282, 440], [250, 508], [340, 404], [294, 404], [330, 330]]), 0.3, 'abricot', { radius: 8, lift: 0.1 });
    enamel(L, cloudShapes[cl.v], 0.34, cl.c, cl.v === 'flip' ? 120 : 90, 420, { radius: 44, lift: 0.18 });
    if (cl.melt) drips(L, [[176, 486, 110, 40], [264, 504, 130, 46], [350, 480, 90, 32]], cl.c);
    const fy = { a: 318, storm: 300, tall: 300, flat: 270, flip: 214 }[cl.v];
    face(L, 264, fy, 0.74, emo, { ink: cl.ink, lid: rgbS(cl.c[0]), clip: cloudShapes[cl.v] });
    accessory(L, emo, 'cloud');
  }

  /* =====================================================================
     Planètes : toutes différentes (surface, anneaux, lunes, matière).
     ===================================================================== */
  function sphere(L, cx, cy, r, surf, o = {}) {
    const f = getFields();
    L.paint(circle(r, cx, cy), (x, y, px) => {
      const u = (x - cx) / r, v = (y - cy) / r, d2 = u * u + v * v, dz = Math.sqrt(Math.max(0, 1 - d2));
      const n = sample(f.mid, x * 0.95 + (o.seed || 0), y * 0.95), lo = sample(f.low, x * 0.9 + 20 + (o.seed || 0), y * 0.9 + 20);
      const res = surf(u, v, dz, n, lo, x, y);
      px.rgb = shade(res.rgb || res, 0.62 + 0.42 * Math.pow(dz, 0.7)); px.h = 0.3 + 0.18 * dz + (res.h || 0); px.hMode = 'set';
      px.kind = res.kind || 'glass'; px.rough = res.rough ?? 0.3; px.metal = res.metal || 0;
      if (res.e) px.e = res.e;
    });
  }
  const ring = (L, cx, cy, rx, ry, rot, w, col, front, mat = ROSE) => L.tube((ctx) => { ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, rot, front ? 0 : Math.PI, front ? Math.PI : TAU); }, w, { albedo: col, base: front ? 0.62 : 0.28, peak: front ? 0.72 : 0.36, ...mat });
  const moon = (L, x, y, r, c1, c2) => { sphere(L, x, y, r, (u, v, dz, n) => mix(c1, c2, n)); };
  const bands = (v, n, k, warp = 2) => 0.5 + 0.5 * Math.sin(v * k + n * warp * 6);
  // Planètes dans l'esprit de la première : émail lisse en dégradé clair, anneau d'or rose, quelques étoiles.
  // Palette commune (réutilisée d'une planète à l'autre), traits à fort contraste.
  const PAL = {
    crep: [[150, 126, 214], [206, 148, 190], [246, 186, 160]],
    rose: [[236, 154, 186], [248, 198, 196]],
    bleu: [[132, 154, 230], [194, 200, 244]],
    abricot: [[244, 166, 112], [252, 214, 160]],
    lavande: [[178, 158, 230], [228, 210, 246]],
    gris: [[172, 166, 204], [218, 212, 234]],
    rouge: [[230, 98, 100], [246, 156, 124]],
    vert: [[150, 198, 122], [210, 232, 164]],
    nuit: [[46, 36, 104], [104, 78, 168]],
  };
  const PL = {
    colere: { pal: 'rouge', d: 'Rouge braise.' },
    degout: { pal: 'vert', d: 'Vert nauséeux.' },
    pleurs: { pal: 'bleu', moon: true, d: 'Bleue, avec sa lune.' },
    peur: { pal: 'lavande', ring: 0.2, d: 'Lavande pâle, anneau.' },
    soupir: { pal: 'crep', ring: -0.2, d: 'Crépuscule, anneau.' },
    tristesse: { pal: 'bleu', moon: true, r: 164, d: 'Petite, bleue, seule avec sa lune.' },
    ennui: { pal: 'gris', d: 'Gris lavande, rien ne bouge.' },
    agacement: { pal: 'abricot', ring: 0.45, d: 'Abricot, anneau de travers.' },
    gene: { pal: 'rose', d: 'Rose, toute rouge.' },
    ironie: { pal: 'lavande', ring: 0.3, d: 'Lavande, la tête en bas.' },
    gloussement: { pal: 'rose', moon: true, d: 'Rose, sa lune.' },
    tendresse: { pal: 'abricot', moons: true, d: 'Abricot, deux lunes blotties.' },
    amour: { pal: 'rose', ring: -0.2, d: 'Rose, anneau.' },
    cool: { pal: 'nuit', ring: -0.12, ink: CREAM, d: 'Nuit, traits crème, anneau.' },
    emerveille: { pal: 'crep', d: 'Crépuscule étincelant.' },
    joie: { pal: 'abricot', ring: -0.2, d: 'Abricot, anneau.' },
    'fou-rire': { pal: 'crep', ring: 0.25, d: 'Crépuscule, anneau.' },
    sourire: { pal: 'crep', ring: -0.22, d: 'La première planète.' },
  };
  function planetBody(L, p, cx, cy, r) {
    const ringPath = (ctx) => { ctx.beginPath(); ctx.ellipse(cx, cy + 18, r + 70, 56, p.ring, 0, TAU); };
    if (p.ring !== undefined) L.tube(ringPath, 18, { albedo: '#d49a84', base: 0.3, peak: 0.4, ...ROSE });
    enamel(L, circle(r, cx, cy), 0.36, PAL[p.pal], cy - r, cy + r, { radius: 70, lift: 0.2 });
    const r0 = rng(cx + cy); for (let k = 0; k < 6; k += 1) { const a = r0() * TAU, d = r * (0.55 + 0.35 * r0()); const x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d * 0.4 - r * 0.55; L.dome(x, y, 3.4, { albedo: '#fff6ee', base: 0.58, peak: 0.6, kind: 'glass', emissive: 'rgba(255,244,232,0.7)' }); }
    return ringPath;
  }
  function planetEmo(L, emo) {
    const p = PL[emo]; const r = p.r ?? 178, cx = p.moon ? 240 : C, cy = p.moon ? 276 : CY;
    const ringPath = planetBody(L, p, cx, cy, r);
    if (p.moon) enamel(L, circle(44, 438, 102), 0.4, [[236, 228, 246], [196, 186, 222]], 58, 146, { radius: 20, lift: 0.14 });
    if (p.moons) for (const x of [86, 426]) enamel(L, circle(50, x, 410), 0.5, [[248, 232, 236], [216, 196, 216]], 360, 460, { radius: 22, lift: 0.14 });
    face(L, cx, cy, r / 222, emo, { ink: p.ink, lid: rgbS(PAL[p.pal][0]), clip: circle(r - 4, cx, cy) });
    // L'anneau repasse devant uniquement sur les côtés, jamais sur le visage.
    if (p.ring !== undefined) L.tube(ringPath, 18, { albedo: '#d49a84', base: 0.64, peak: 0.74, ...ROSE, clip: (ctx) => { ctx.beginPath(); ctx.rect(0, cy + 4, cx - r + 22, 512); ctx.rect(cx + r - 22, cy + 4, 512, 512); } });
    accessory(L, emo, 'planet');
  }
  function heartAt(L, x, y, r, col = '#ee6a88') { Pr.pillow(L, (ctx) => { ctx.beginPath(); ctx.moveTo(x, y + r * 0.9); ctx.bezierCurveTo(x - r * 1.45, y - r * 0.1, x - r * 0.72, y - r * 1.25, x, y - r * 0.45); ctx.bezierCurveTo(x + r * 0.72, y - r * 1.25, x + r * 1.45, y - r * 0.1, x, y + r * 0.9); ctx.closePath(); }, { base: 0.66, lift: 0.1, radius: r * 0.45, kind: 'glass', rough: 0.18, color: (gx, gy, t) => shade(hexA(col), 0.78 + 0.32 * t) }); }

  /* ---------- détails communs ---------- */
  function drips(L, list, stops) { for (const [x, y, len, w] of list) enamel(L, (ctx) => { ctx.beginPath(); ctx.roundRect(x - w / 2, y - len, w, len, w / 2); ctx.moveTo(x + w * 0.8, y); ctx.arc(x, y, w * 0.8, 0, TAU); }, 0.3, stops, y - len, y + w, { radius: 12, lift: 0.1 }); }
  function accessory(L, emo, fam) {
    if (emo === 'soupir') enamel(L, cloudPath(146, 162, 0.46), 0.66, PEARL, 370, 490, { radius: 20, lift: 0.12 });
    if (emo === 'emerveille') for (const [x, y, r] of [[70, 90, 30], [446, 110, 24], [450, 420, 18]]) sparkle(L, x, y, r, 0.66, '#fff2e8', 'rgba(255,226,210,0.95)');
    if (emo === 'joie') for (const [x, y, r] of [[60, 120, 22], [456, 90, 26]]) sparkle(L, x, y, r, 0.66, '#fff2e8', 'rgba(255,226,210,0.95)');
    if (emo === 'colere' && fam !== 'cloud') for (const [x, y] of [[430, 90], [470, 140]]) L.tube((ctx) => { ctx.beginPath(); ctx.arc(x, y, 24, Math.PI * 0.9, Math.PI * 2.1); }, 12, { albedo: '#f2a8a0', base: 0.66, peak: 0.7, kind: 'glass' });
  }

  const FAMILIES = { etoile: ['Étoiles', starEmo], nuage: ['Nuages', cloudEmo], planete: ['Planètes', planetEmo] };
  const ITEMS = [];
  for (const [fam, [, fn]] of Object.entries(FAMILIES)) for (const [emo, name] of EMOTIONS) ITEMS.push({ id: `${fam}-${emo}`, fam, emo, name, note: fam === 'planete' ? PL[emo].d : '', draw: (L) => fn(L, emo) });
  root.LogosHumeur = { ITEMS, EMOTIONS, FAMILIES, render: (id) => root.LogosUI.render(ITEMS.find((i) => i.id === id)) };
}(window));
