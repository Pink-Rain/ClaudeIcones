// Labo Eraser — humeur « kawaii » : les émojis de référence, expression pour expression,
// recolorés en pastels de l'appli et rendus plus mignons (visage dodu, grands yeux brillants,
// joues roses, moufles de la couleur du visage).
(function (root) {
  'use strict';
  const { TAU } = root.Relief;
  const { poly, smoothPath } = root.Helpers;
  const Pr = root.Props;
  const { mix, shade } = root.Armory.kit;
  const { sparkle } = root.Logos.kit;
  const { enamel, cloudPath, PEARL } = root.LogosUI.kit;
  const CX = 256, CY = 270, RX = 212, RY = 198;
  const INK = '#3b2446', MOUTH = '#5a2244', TONGUE = '#f07a96', BLUSH = '#ff8fa6', TEAR = [[176, 214, 255], [110, 160, 236]];
  const SKIN = [[255, 214, 150], [246, 160, 118]];

  function kit(L, rot = 0) {
    const cs = Math.cos(rot), sn = Math.sin(rot);
    const M = (x, y) => [CX + x * cs - y * sn, CY + x * sn + y * cs];
    const ell = (x, y, rx, ry, n = 48) => Array.from({ length: n }, (_, i) => { const a = (i / n) * TAU; return M(x + Math.cos(a) * rx, y + Math.sin(a) * ry); });
    const arcP = (x, y, r, a0, a1, n = 32, ry = r) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / n; return M(x + Math.cos(a) * r, y + Math.sin(a) * ry); });
    const solid = (pts, col, z = 0.6) => L.fill(poly(pts), { albedo: col, height: z, kind: 'glass', rough: 0.18, op: 'source-over' });
    const K = {
      M, ell, arcP, solid,
      face: (stops = SKIN, shape) => enamel(L, shape || ((ctx) => { ctx.beginPath(); ctx.ellipse(CX, CY, RX, RY, rot, 0, TAU); }), 0.34, stops, CY - RY, CY + RY, { radius: 80, lift: 0.22 }),
      // Grand œil brillant (deux reflets).
      eye: (x, y, rx = 34, ry = 44) => { solid(ell(x, y, rx, ry), INK); solid(ell(x - rx * 0.3, y - ry * 0.36, rx * 0.36, rx * 0.36), '#ffffff', 0.62); solid(ell(x + rx * 0.28, y + ry * 0.34, rx * 0.16, rx * 0.16), '#ffffff', 0.62); },
      white: (x, y, rx, ry, px, py, pr) => { solid(ell(x, y, rx, ry), '#fffaf6'); L.engrave(poly(ell(x, y, rx, ry).concat([ell(x, y, rx, ry)[0]]), false), 6, 0.2, { albedo: INK }); solid(ell(px, py, pr, pr), INK, 0.61); solid(ell(px - pr * 0.3, py - pr * 0.35, pr * 0.32, pr * 0.32), '#ffffff', 0.62); },
      line: (pts, w = 16) => L.engrave(smoothPath(pts.map(([x, y]) => M(x, y)), false), w, 0.3, { albedo: INK }),
      arc: (x, y, r, a0, a1, w = 16, ry = r) => L.engrave(poly(arcP(x, y, r, a0, a1, 32, ry), false), w, 0.3, { albedo: INK }),
      happy: (y = 0, x = 82, r = 34) => { K.arc(-x, y + 14, r, Math.PI * 1.1, Math.PI * 1.9, 17); K.arc(x, y + 14, r, Math.PI * 1.1, Math.PI * 1.9, 17); },
      closed: (y = 0, x = 82, r = 32) => { K.arc(-x, y - 12, r, Math.PI * 0.12, Math.PI * 0.88, 16); K.arc(x, y - 12, r, Math.PI * 0.12, Math.PI * 0.88, 16); },
      blush: (y = 48, x = 128, k = 1) => { for (const sx of [-1, 1]) L.fill(poly(ell(sx * x, y, 44 * k, 26 * k)), { albedo: BLUSH, alpha: 0.55, keepMaterial: true }); },
      smile: (y = 50, r = 40, w = 15) => K.arc(0, y - r * 0.6, r, Math.PI * 0.2, Math.PI * 0.8, w),
      frown: (y = 86, r = 30, w = 15) => K.arc(0, y + r * 0.6, r, Math.PI * 1.22, Math.PI * 1.78, w),
      // Bouche ouverte en D (avec langue), ou ovale.
      open: (y = 46, r = 70, teeth = false) => { const pts = arcP(0, y, r, 0, Math.PI, 36); solid(pts, MOUTH, 0.59); if (teeth) solid([M(-r * 0.86, y + 3), M(r * 0.86, y + 3), M(r * 0.78, y + r * 0.26), M(-r * 0.78, y + r * 0.26)], '#fffaf6', 0.6); solid(arcP(0, y + r * 1.02, r * 0.56, Math.PI * 1.15, Math.PI * 1.85, 20), TONGUE, 0.6); },
      oval: (x, y, rx, ry) => { solid(ell(x, y, rx, ry), MOUTH, 0.59); solid(ell(x, y + ry * 0.5, rx * 0.66, ry * 0.36), TONGUE, 0.6); },
      // Moufle de la couleur du visage.
      mitt: (x, y, a = 0, k = 1, stops = SKIN) => { const [hx, hy] = M(x, y); enamel(L, (ctx) => { ctx.beginPath(); ctx.ellipse(hx, hy, 50 * k, 62 * k, rot + a, 0, TAU); }, 0.6, stops, hy - 62 * k, hy + 62 * k, { radius: 26 * k, lift: 0.12 }); L.stroke((ctx) => { ctx.beginPath(); ctx.ellipse(hx, hy, 50 * k, 62 * k, rot + a, 0, TAU); }, 5, { albedo: '#d0886a', height: 0.7, keepMaterial: true }); for (const d of [-14, 6]) L.engrave(poly([M(x + d * k - 4, y - 46 * k), M(x + d * k, y - 18 * k)], false), 5, 0.2, { albedo: '#c07a60' }); },
      heart: (x, y, r, col = [255, 120, 150], z = 0.64) => { const [hx, hy] = M(x, y); Pr.pillow(L, (ctx) => { ctx.beginPath(); ctx.moveTo(hx, hy + r * 0.9); ctx.bezierCurveTo(hx - r * 1.45, hy - r * 0.1, hx - r * 0.72, hy - r * 1.25, hx, hy - r * 0.45); ctx.bezierCurveTo(hx + r * 0.72, hy - r * 1.25, hx + r * 1.45, hy - r * 0.1, hx, hy + r * 0.9); ctx.closePath(); }, { base: z, lift: 0.1, radius: r * 0.5, kind: 'glass', rough: 0.15, color: (gx, gy, t) => shade(col, 0.8 + 0.3 * t) }); },
      tear: (x, y, len, w) => { const pts = [M(x, y), M(x + Math.sign(x) * 10, y + len * 0.5), M(x + Math.sign(x) * 18, y + len)]; L.taper(pts, [w * 0.8, w * 1.2], { albedo: '#9cc8ff', base: 0.62, peak: 0.7, kind: 'glass', rough: 0.12 }); },
      drop: (x, y, r = 22) => { const [hx, hy] = M(x, y); enamel(L, (ctx) => { ctx.beginPath(); ctx.moveTo(hx, hy - r * 1.7); ctx.quadraticCurveTo(hx + r * 1.1, hy, hx, hy + r); ctx.quadraticCurveTo(hx - r * 1.1, hy, hx, hy - r * 1.7); ctx.closePath(); }, 0.62, TEAR, hy - r * 1.7, hy + r, { radius: 10, lift: 0.08 }); },
    };
    return K;
  }

  const E = [];
  const add = (id, name, draw) => E.push({ id: 'kawaii-' + id, name, draw });

  add('colere', 'Colère', (L) => { const K = kit(L); K.face([[255, 170, 150], [238, 100, 112]]);
    K.line([[-128, -54], [-44, -24]], 20); K.line([[128, -54], [44, -24]], 20); K.eye(-80, 10, 30, 36); K.eye(80, 10, 30, 36); K.blush(56, 132); K.frown(84, 34, 16);
    for (const [x, y] of [[398, 104]]) { for (const a of [0, 1, 2, 3]) { const t = a * Math.PI / 2 + Math.PI / 4; L.tube((ctx) => { ctx.beginPath(); ctx.arc(x + Math.cos(t) * 46, y + Math.sin(t) * 46, 30, t + Math.PI * 0.75, t + Math.PI * 1.25); }, 18, { albedo: '#ff6f86', base: 0.6, peak: 0.66, kind: 'glass' }); } } });
  add('degout', 'Dégoût', (L) => { const K = kit(L); K.face([[255, 214, 150], [176, 214, 140]]);
    K.line([[-118, -30], [-62, -4], [-118, 22]], 17); K.line([[118, -30], [62, -4], [118, 22]], 17); K.blush(48, 132, 0.8);
    K.oval(0, 74, 44, 30); enamel(L, (ctx) => { ctx.beginPath(); ctx.moveTo(206, 340); ctx.quadraticCurveTo(200, 420, 150, 470); ctx.lineTo(362, 470); ctx.quadraticCurveTo(312, 420, 306, 340); ctx.closePath(); }, 0.64, [[200, 240, 170], [130, 200, 130]], 340, 470, { radius: 20, lift: 0.08 }); });
  add('pleurs', 'Pleurs', (L) => { const K = kit(L); K.face();
    K.closed(-10, 82, 34); K.blush(30, 140, 0.8); K.oval(0, 88, 56, 62); K.tear(-82, 4, 230, 34); K.tear(82, 4, 230, 34); });
  add('peur', 'Peur', (L) => { const K = kit(L); K.face([[160, 180, 250], [255, 206, 150]]);
    K.white(-80, 0, 46, 54, -80, 4, 14); K.white(80, 0, 46, 54, 80, 4, 14); K.oval(0, 102, 32, 50); K.mitt(-176, 96, 0.35); K.mitt(176, 96, -0.35); });
  add('soupir', 'Soupir', (L) => { const K = kit(L); K.face();
    K.closed(0, 82, 34); K.blush(50, 132); K.oval(56, 84, 16, 14);
    enamel(L, cloudPath(110, 196, 0.48), 0.64, PEARL, 390, 500, { radius: 22, lift: 0.12 }); });
  add('tristesse', 'Tristesse', (L) => { const K = kit(L); K.face([[220, 206, 250], [180, 162, 226]]);
    K.line([[-120, -46], [-50, -60]], 14); K.line([[120, -46], [50, -60]], 14); K.closed(10, 80, 30); K.frown(92, 24, 14); K.blush(56, 132, 0.8); });
  add('ennui', 'Ennui', (L) => { const K = kit(L); K.face();
    for (const sx of [-1, 1]) { K.solid(K.ell(sx * 80, 10, 40, 38), INK); K.solid(K.arcP(sx * 80, 10, 44, Math.PI, TAU, 24).concat([K.M(sx * 80 + 44, 10)]), 'rgb(252,200,146)', 0.62); K.line([[sx * 80 - 46, 10], [sx * 80 + 46, 10]], 12); K.solid(K.ell(sx * 80 - 14, 22, 8, 8), '#ffffff', 0.62); }
    K.line([[-36, 94], [-12, 86], [12, 96], [36, 88]], 13); K.blush(60, 132, 0.8); });
  add('agacement', 'Agacement', (L) => { const K = kit(L); K.face();
    K.white(-80, 4, 44, 50, -80, -28, 18); K.white(80, 4, 44, 50, 80, -28, 18); K.line([[-34, 100], [34, 96]], 14); K.blush(64, 136, 0.8); });
  add('gene', 'Gêne', (L) => { const K = kit(L);
    K.face(SKIN, (ctx) => { ctx.beginPath(); ctx.arc(CX, 250, 196, Math.PI * 0.94, Math.PI * 2.06); ctx.bezierCurveTo(452, 330, 470, 380, 470, 420); ctx.quadraticCurveTo(470, 456, 430, 456); ctx.lineTo(320, 456); ctx.quadraticCurveTo(290, 456, 286, 486); ctx.quadraticCurveTo(272, 506, 256, 486); ctx.quadraticCurveTo(240, 456, 200, 456); ctx.lineTo(84, 456); ctx.quadraticCurveTo(42, 456, 44, 420); ctx.bezierCurveTo(46, 380, 62, 330, 66, 290); ctx.closePath(); });
    K.eye(-74, -24, 28, 34); K.eye(74, -24, 28, 34); K.smile(50, 50, 15); K.blush(30, 138, 1.15); });
  add('ironie', 'Ironie', (L) => { const K = kit(L, Math.PI); K.face(); K.eye(-80, -6, 28, 36); K.eye(80, -6, 28, 36); K.smile(70, 60, 16); K.blush(44, 132, 0.9); });
  add('gloussement', 'Gloussement', (L) => { const K = kit(L); K.face(); K.happy(-6); K.blush(44, 136, 1.1); K.mitt(30, 96, 0.9, 1.1); });
  add('tendresse', 'Tendresse', (L) => { const K = kit(L); K.face(); K.happy(-6); K.blush(44, 136, 1.1); K.smile(70, 46, 15); K.mitt(-150, 156, -0.55, 0.95); K.mitt(150, 156, 0.55, 0.95); });
  add('amour', 'Amour', (L) => { const K = kit(L); K.face(); K.happy(-6); K.blush(44, 136, 1.1); K.smile(70, 46, 15);
    K.heart(-196, -150, 40); K.heart(196, -110, 34); K.heart(-200, 120, 30); K.heart(206, 140, 26); });
  add('cool', 'Cool', (L) => { const K = kit(L); K.face();
    for (const sx of [-1, 1]) { K.solid([K.M(sx * 18, -36), K.M(sx * 172, -36), K.M(sx * 164, 24), K.M(sx * 120, 52), K.M(sx * 56, 52), K.M(sx * 22, 20)], '#3a2c6e', 0.62); K.solid([K.M(sx * 130, -24), K.M(sx * 152, -24), K.M(sx * 104, 30), K.M(sx * 86, 30)], '#8a7ad0', 0.63); }
    L.tube(poly([K.M(-24, -30), K.M(24, -30)], false), 14, { albedo: '#3a2c6e', base: 0.6, peak: 0.64, kind: 'glass', rough: 0.1 }); K.arc(20, 70, 50, Math.PI * 0.2, Math.PI * 0.72, 15); K.blush(80, 140, 0.8); });
  add('emerveille', 'Émerveillement', (L) => { const K = kit(L); K.face(); K.heart(-80, 2, 60); K.heart(80, 2, 60); K.open(64, 56); K.blush(70, 150, 0.9); });
  add('joie', 'Joie', (L) => { const K = kit(L); K.face(); K.happy(-10); K.open(40, 84, true); K.blush(40, 146, 1); });
  add('fou-rire', 'Fou rire', (L) => { const K = kit(L, -0.45); K.face();
    K.line([[-118, -40], [-64, -14], [-118, 12]], 17); K.line([[118, -40], [64, -14], [118, 12]], 17); K.open(36, 80, true);
    for (const sx of [-1, 1]) L.taper([K.M(sx * 120, -4), K.M(sx * 186, -30), K.M(sx * 236, -6)], [26, 20], { albedo: '#9cc8ff', base: 0.62, peak: 0.7, kind: 'glass', rough: 0.12 }); });
  add('sourire', 'Sourire', (L) => { const K = kit(L); K.face(); K.eye(-80, 0, 30, 40); K.eye(80, 0, 30, 40); K.smile(70, 54, 16); K.blush(58, 136); });

  root.LogosKawaii = { ITEMS: E, render: (id) => root.LogosUI.render(E.find((e) => e.id === id)) };
}(window));
