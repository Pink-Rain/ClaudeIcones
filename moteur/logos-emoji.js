// Labo Eraser — humeur : explorations de personnages pour une émotion (ici la joie), dans la DA du kit.
// Règle : l'exagération fait l'émoji. Yeux, bouche, joues démesurés.
(function (root) {
  'use strict';
  const { TAU, getFields, sample, rng } = root.Relief;
  const { circle, poly, smoothPath } = root.Helpers;
  const Pr = root.Props;
  const { glow, mix, shade } = root.Armory.kit;
  const { sparkle, crescentPath, softStar } = root.Logos.kit;
  const { enamel, gold, goldTube, cloud, ramp, ROSE, CREP, NIGHT, PEARL } = root.LogosUI.kit;
  const C = 256;
  const INK = '#3a2550', CREAM = '#f6e8de', BLUSH = '#f08896';

  /* ---------- la joie, exagérée ---------- */
  // Repère local : (cx, cy) centre du visage, s échelle (1 ≈ visage de 400 px de large).
  function joy(L, cx, cy, s, o = {}) {
    const ink = o.ink || INK;
    const M = (x, y) => [cx + x * s, cy + y * s];
    const arcPts = (x, y, r, a0, a1, n = 28) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / n; return M(x + Math.cos(a) * r, y + Math.sin(a) * r); });
    // Yeux plissés en arches épaisses.
    if (o.eyes !== 'none') for (const sx of [-1, 1]) L.engrave(poly(arcPts(sx * (o.eyeX ?? 78), o.eyeY ?? -40, 44, Math.PI * 1.08, Math.PI * 1.92), false), 26 * s, 0.32, { albedo: ink });
    // Bouche grande ouverte en D, dents et langue.
    if (o.mouth !== 'none') {
      const my = o.mouthY ?? 26, mr = o.mouthR ?? 126;
      const d = arcPts(0, my, mr, 0, Math.PI, 36);
      L.engraveFill(poly(d), 0.32, { albedo: o.mouthCol || '#4a2040' });
      L.fill(poly([M(-mr * 0.86, my + 4), M(mr * 0.86, my + 4), M(mr * 0.8, my + 30), M(-mr * 0.8, my + 30)]), { albedo: '#fbf4f2', height: 0.5, kind: 'glass', rough: 0.2 });
      L.fill(poly(arcPts(0, my + mr * 1.02, mr * 0.56, Math.PI * 1.14, Math.PI * 1.86, 20)), { albedo: '#e8708c', height: 0.49, kind: 'glass', rough: 0.3 });
    }
    // Joues rouges, larges.
    if (o.blush !== false) for (const sx of [-1, 1]) { const [bx, by] = M(sx * (o.blushX ?? 150), o.blushY ?? 20); L.fill((ctx) => { ctx.beginPath(); ctx.ellipse(bx, by, 56 * s, 32 * s, 0, 0, TAU); }, { albedo: BLUSH, alpha: 0.6, keepMaterial: true }); }
  }
  const pill = (L, path, z, stops, y0, y1, o = {}) => enamel(L, path, z, stops, y0, y1, { radius: o.radius ?? 40, lift: o.lift ?? 0.16 });
  const outline = (L, path, w = 8, col = '#d49a84') => L.stroke(path, w, { albedo: col, height: 0.5, ...ROSE });

  /* ---------- les personnages ---------- */
  const P = [];
  const add = (id, name, note, draw) => P.push({ id, name, note, draw });

  add('classique', 'Classique, poussé', 'Le visage rond, mais tout en démesure : arches, bouche, joues.', (L) => {
    pill(L, circle(206, C, 262), 0.3, [[244, 196, 158], [222, 146, 128]], 56, 468);
    L.torus(C, 262, 210, 210, 0, 7 / 210, { albedo: '#d49a84', base: 0.4, peak: 0.48, ...ROSE });
    joy(L, C, 262, 1);
  });
  add('lune', 'Lune', 'Un croissant d’or rose qui rit à gorge déployée.', (L) => {
    const f = getFields();
    Pr.pillow(L, crescentPath(250, 270, 214, 340, 196, 176), { base: 0.34, lift: 0.18, radius: 40, ...ROSE, color: (x, y, t) => shade(mix([160, 100, 86], [240, 192, 168], t), 0.92 + 0.12 * sample(f.mid, x * 0.95, y * 0.95)) });
    joy(L, 150, 300, 0.56, { eyes: 'none', blush: false, mouthY: 40, mouthR: 110 });
    L.engrave((ctx) => { ctx.beginPath(); ctx.arc(150, 226, 34, Math.PI * 1.08, Math.PI * 1.92); }, 20, 0.32, { albedo: INK });
    L.fill((ctx) => { ctx.beginPath(); ctx.ellipse(104, 290, 34, 20, 0, 0, TAU); }, { albedo: BLUSH, alpha: 0.6, keepMaterial: true });
    sparkle(L, 390, 120, 30, 0.5, '#fff2e8', 'rgba(255,224,206,0.9)');
  });
  add('etoile', 'Étoile', 'Une étoile dodue, la bouche plus large que ses branches.', (L) => {
    Pr.pillow(L, softStar(C, 276, 236, 0, 0.56), { base: 0.32, lift: 0.18, radius: 56, ...ROSE, color: (x, y, t) => shade(mix([176, 108, 88], [246, 200, 172], t), 1) });
    joy(L, C, 300, 0.62);
  });
  add('nuage', 'Nuage', 'Le nuage de la météo, devenu personnage.', (L) => {
    cloud(L, [[244, 236, 252], [196, 180, 226]], 0, 20, 1.06, 0.36);
    joy(L, 268, 320, 0.62);
  });
  add('planete', 'Planète', 'Le globe de l’appli, son anneau et un rire immense.', (L) => {
    const ring = (front) => (ctx) => { ctx.beginPath(); ctx.ellipse(C, 268, 244, 64, -0.22, front ? 0 : Math.PI, front ? Math.PI : TAU); };
    L.tube(ring(false), 18, { albedo: '#d49a84', base: 0.3, peak: 0.4, ...ROSE });
    pill(L, circle(172, C, 262), 0.36, CREP, 90, 434);
    for (const [x, y] of [[176, 170], [330, 190], [360, 330], [150, 360], [210, 210]]) L.dome(x, y, 4, { albedo: '#fff4ea', base: 0.54, peak: 0.56, kind: 'glass', emissive: 'rgba(255,240,226,0.8)' });
    joy(L, C, 250, 0.7, { ink: '#2a1a40' });
    L.tube(ring(true), 18, { albedo: '#d49a84', base: 0.6, peak: 0.7, ...ROSE });
  });
  add('mouton', 'Mouton', 'Le mouton qu’on compte pour s’endormir, hilare.', (L) => {
    const f = getFields(); const r = rng(4);
    for (let k = 0; k < 14; k += 1) { const a = (k / 14) * TAU; const x = C + Math.cos(a) * 168, y = 262 + Math.sin(a) * 160; Pr.pillow(L, circle(64 + r() * 14, x, y), { base: 0.3, lift: 0.14, radius: 30, kind: 'glass', rough: 0.6, color: (gx, gy, t) => shade(mix([210, 200, 226], [250, 246, 252], t), 0.95 + 0.08 * sample(f.mid, gx * 0.95, gy * 0.95)) }); }
    for (const sx of [-1, 1]) Pr.pillow(L, (ctx) => { ctx.beginPath(); ctx.ellipse(C + sx * 150, 250, 64, 30, sx * 0.4, 0, TAU); }, { base: 0.38, lift: 0.1, radius: 20, kind: 'glass', rough: 0.4, color: (x, y, t) => shade([92, 80, 128], 0.8 + 0.3 * t) });
    Pr.pillow(L, (ctx) => { ctx.beginPath(); ctx.ellipse(C, 286, 128, 150, 0, 0, TAU); }, { base: 0.42, lift: 0.14, radius: 40, kind: 'glass', rough: 0.35, color: (x, y, t) => shade(mix([70, 58, 104], [124, 110, 160], t), 1) });
    joy(L, C, 300, 0.6, { ink: CREAM, mouthCol: '#24122e', blushX: 140 });
  });
  add('grenouille', 'Grenouille', 'Un bonbon menthe à yeux globuleux : bouche fendue d’une oreille à l’autre.', (L) => {
    const body = (ctx) => { ctx.beginPath(); ctx.ellipse(C, 318, 214, 150, 0, 0, TAU); ctx.moveTo(214, 176); ctx.arc(150, 176, 74, 0, TAU); ctx.moveTo(436, 176); ctx.arc(362, 176, 74, 0, TAU); };
    pill(L, body, 0.32, [[196, 232, 196], [128, 186, 150]], 100, 468);
    for (const x of [150, 362]) { L.engraveFill(circle(36, x, 172), 0.3, { albedo: '#1e1430' }); L.fill(circle(11, x - 12, 160), { albedo: '#ffffff', height: 0.5, kind: 'glass' }); }
    joy(L, C, 290, 0.95, { eyes: 'none', mouthY: 10, mouthR: 150, blushX: 175, blushY: 30 });
  });
  add('chat', 'Chat', 'Tête ronde, oreilles pointues, bouche ω géante.', (L) => {
    const head = (ctx) => { ctx.beginPath(); ctx.ellipse(C, 290, 212, 176, 0, 0, TAU); ctx.moveTo(70, 220); ctx.lineTo(96, 66); ctx.lineTo(210, 136); ctx.closePath(); ctx.moveTo(442, 220); ctx.lineTo(302, 136); ctx.lineTo(416, 66); ctx.closePath(); };
    pill(L, head, 0.32, [[244, 226, 220], [218, 190, 204]], 66, 466);
    L.fill(poly([[106, 108], [118, 176], [166, 148]]), { albedo: '#f2a8b4', keepMaterial: true }); L.fill(poly([[406, 108], [394, 176], [346, 148]]), { albedo: '#f2a8b4', keepMaterial: true });
    L.fill((ctx) => { ctx.beginPath(); ctx.ellipse(150, 200, 70, 50, -0.3, 0, TAU); }, { albedo: '#f2b892', alpha: 0.55, keepMaterial: true, clip: (c) => { c.beginPath(); c.ellipse(C, 290, 206, 170, 0, 0, TAU); } });
    joy(L, C, 280, 0.92, { mouthY: 40, mouthR: 110 });
    for (const sx of [-1, 1]) for (const dy of [-14, 14]) L.engrave(poly([[C + sx * 180, 330 + dy], [C + sx * 250, 324 + dy * 1.8]], false), 4, 0.25, { albedo: INK });
  });
  add('hibou', 'Hibou', 'L’oiseau de nuit, yeux-lunes immenses plissés de rire.', (L) => {
    pill(L, (ctx) => { ctx.beginPath(); ctx.ellipse(C, 290, 196, 200, 0, 0, TAU); ctx.moveTo(80, 160); ctx.lineTo(110, 60); ctx.lineTo(170, 120); ctx.closePath(); ctx.moveTo(432, 160); ctx.lineTo(402, 60); ctx.lineTo(342, 120); ctx.closePath(); }, 0.3, NIGHT, 60, 490);
    pill(L, (ctx) => { ctx.beginPath(); ctx.ellipse(C, 380, 120, 96, 0, 0, TAU); }, 0.38, [[140, 120, 196], [96, 80, 150]], 290, 470, { lift: 0.06 });
    for (const x of [170, 342]) { pill(L, circle(84, x, 226), 0.42, [[250, 238, 232], [226, 206, 214]], 142, 310, { lift: 0.08 }); L.torus(x, 226, 88, 88, 0, 10 / 88, { albedo: '#d49a84', base: 0.5, peak: 0.6, ...ROSE }); L.engrave((ctx) => { ctx.beginPath(); ctx.arc(x, 246, 46, Math.PI * 1.08, Math.PI * 1.92); }, 22, 0.34, { albedo: INK }); }
    gold(L, poly([[C - 34, 300], [C + 34, 300], [C, 372]]), 0.5, 'abricot', { radius: 8, lift: 0.1 });
    for (const sx of [-1, 1]) { const [bx, by] = [C + sx * 150, 330]; L.fill((ctx) => { ctx.beginPath(); ctx.ellipse(bx, by, 40, 24, 0, 0, TAU); }, { albedo: BLUSH, alpha: 0.6, keepMaterial: true }); }
  });
  add('fantome', 'Fantôme', 'Mignon-qui-fait-peur : un drap nacré qui éclate de rire.', (L) => {
    const ghost = (ctx) => { ctx.beginPath(); ctx.arc(C, 236, 186, Math.PI, TAU); ctx.lineTo(442, 430); for (let k = 0; k < 4; k += 1) { const x0 = 442 - k * 96; ctx.quadraticCurveTo(x0 - 24, 380, x0 - 48, 430); ctx.quadraticCurveTo(x0 - 72, 480, x0 - 96, 430); } ctx.closePath(); };
    pill(L, ghost, 0.32, [[250, 246, 255], [204, 192, 232]], 50, 470);
    for (const x of [176, 336]) L.engraveFill(circle(40, x, 210), 0.3, { albedo: '#1e1430' });
    joy(L, C, 290, 0.8, { eyes: 'none', mouthY: 0, mouthR: 120 });
    sparkle(L, 70, 120, 24, 0.5, '#fff2e8', 'rgba(255,224,206,0.9)'); sparkle(L, 450, 90, 18, 0.5, '#fff2e8', 'rgba(255,224,206,0.9)');
  });
  add('monstre', 'Monstre', 'Le versant qui fait peur : la joie d’un petit démon, sourire en dents de scie.', (L) => {
    const pts = []; for (let k = 0; k <= 60; k += 1) { const a = Math.PI + (k / 60) * Math.PI; const spike = k % 10 === 5 ? 1.24 : 1; pts.push([C + Math.cos(a) * 200 * spike, 280 + Math.sin(a) * 190 * spike]); }
    const body = (ctx) => { poly(pts, false)(ctx); ctx.lineTo(456, 440); ctx.quadraticCurveTo(C, 500, 56, 440); ctx.closePath(); };
    pill(L, body, 0.3, [[54, 40, 96], [22, 16, 44]], 70, 490);
    for (const sx of [-1, 1]) { const x = C + sx * 86; L.fill(poly([[x - 56, 230], [x + 56, 214 + sx * 24], [x, 270]]), { albedo: '#ffc88a', height: 0.48, kind: 'glass', emissive: 'rgba(255,190,120,0.9)' }); }
    const mouth = []; for (let k = 0; k <= 30; k += 1) { const a = (k / 30) * Math.PI; mouth.push([C + Math.cos(a) * 160, 300 + Math.sin(a) * 120]); }
    L.engraveFill(poly(mouth), 0.3, { albedo: '#120a1e' });
    const teeth = []; for (let k = 0; k <= 12; k += 1) teeth.push([C - 150 + k * 25, 304 + (k % 2 ? 30 : 0)]);
    L.fill(poly([...teeth, [C + 150, 300], [C - 150, 300]]), { albedo: '#fbf4f2', height: 0.48, kind: 'glass' });
    glow(L, C, 240, 160, 'rgba(255,170,100,0.12)');
  });
  add('kaomoji', 'Trait simple', 'Juste des traits d’or : ^ ‿ ^, sans tête. Le plus sobre.', (L) => {
    for (const sx of [-1, 1]) goldTube(L, poly([[C + sx * 160, 250], [C + sx * 104, 176], [C + sx * 48, 250]], false), 34, 0.4);
    goldTube(L, (ctx) => { ctx.beginPath(); ctx.arc(C, 270, 96, Math.PI * 0.15, Math.PI * 0.85); }, 34, 0.42);
    for (const sx of [-1, 1]) L.fill((ctx) => { ctx.beginPath(); ctx.ellipse(C + sx * 196, 330, 48, 28, 0, 0, TAU); }, { albedo: '#f08896', height: 0.4, kind: 'glass', rough: 0.3 });
    sparkle(L, 430, 120, 26, 0.5, '#fff2e8', 'rgba(255,224,206,0.9)');
  });
  add('bulle', 'Bulle croquis', 'Une bulle de BD dessinée au crayon, joues hachurées.', (L) => {
    const bubble = (ctx) => { ctx.beginPath(); ctx.arc(C, 236, 196, Math.PI * 0.62, Math.PI * 2.5); ctx.lineTo(118, 470); ctx.closePath(); };
    pill(L, bubble, 0.32, [[252, 246, 242], [238, 224, 228]], 40, 470, { lift: 0.06 });
    outline(L, bubble, 9, '#9a5e4e'); L.stroke((ctx) => { ctx.beginPath(); ctx.arc(C + 3, 234, 199, Math.PI * 1.1, Math.PI * 1.6); }, 3, { albedo: '#9a5e4e', height: 0.48, keepMaterial: true });
    joy(L, C, 236, 0.8, { ink: '#7a4438', blush: false });
    for (const sx of [-1, 1]) for (let k = 0; k < 5; k += 1) L.stroke(poly([[C + sx * 128 - 22 + k * 11, 276], [C + sx * 128 - 34 + k * 11, 300]], false), 4, { albedo: '#e8909c', height: 0.4, keepMaterial: true });
  });
  add('oreiller', 'Oreiller', 'L’oreiller de l’appli de sommeil, ravi.', (L) => {
    const pillow = (ctx) => { ctx.beginPath(); ctx.moveTo(60, 120); ctx.quadraticCurveTo(C, 160, 452, 120); ctx.quadraticCurveTo(420, 270, 452, 410); ctx.quadraticCurveTo(C, 370, 60, 410); ctx.quadraticCurveTo(92, 270, 60, 120); ctx.closePath(); };
    pill(L, pillow, 0.3, [[234, 222, 246], [196, 176, 226]], 120, 410, { radius: 56, lift: 0.2 });
    L.engrave((ctx) => { ctx.beginPath(); ctx.moveTo(84, 140); ctx.quadraticCurveTo(C, 178, 428, 140); ctx.quadraticCurveTo(400, 270, 428, 392); ctx.quadraticCurveTo(C, 352, 84, 392); ctx.quadraticCurveTo(112, 270, 84, 140); }, 4, 0.2, { dash: [10, 10] });
    joy(L, C, 260, 0.74);
  });
  add('meduse', 'Méduse', 'Une méduse de rêve qui flotte, dôme pastel et filaments.', (L) => {
    for (let k = 0; k < 5; k += 1) { const x0 = 140 + k * 58; L.tube((ctx) => { ctx.beginPath(); for (let y = 300; y <= 490; y += 6) { const x = x0 + Math.sin((y - 300) / 30 + k) * 14; y === 300 ? ctx.moveTo(x, y) : ctx.lineTo(x, y); } }, 14, { albedo: '#d8b8e8', base: 0.3, peak: 0.38, kind: 'glass', rough: 0.2 }); }
    const dome = (ctx) => { ctx.beginPath(); ctx.arc(C, 300, 200, Math.PI, TAU); for (let k = 0; k < 8; k += 1) { const x = 456 - k * 50; ctx.quadraticCurveTo(x - 25, 340, x - 50, 300); } ctx.closePath(); };
    pill(L, dome, 0.34, [[236, 200, 236], [196, 150, 210]], 100, 340);
    joy(L, C, 220, 0.62);
  });
  add('champignon', 'Champignon', 'Un petit champignon de sous-bois onirique, hilare sous son chapeau.', (L) => {
    pill(L, (ctx) => { ctx.beginPath(); ctx.roundRect(136, 196, 240, 270, 90); }, 0.3, [[252, 240, 228], [232, 210, 200]], 196, 466);
    const cap = (ctx) => { ctx.beginPath(); ctx.moveTo(40, 230); ctx.quadraticCurveTo(50, 40, C, 40); ctx.quadraticCurveTo(462, 40, 472, 230); ctx.quadraticCurveTo(C, 270, 40, 230); ctx.closePath(); };
    pill(L, cap, 0.4, [[236, 140, 150], [200, 96, 120]], 40, 260);
    for (const [x, y, r] of [[150, 120, 26], [256, 86, 20], [360, 130, 30], [210, 180, 16], [420, 200, 14]]) L.dome(x, y, r, { albedo: '#fbf0ea', base: 0.56, peak: 0.6, kind: 'glass', rough: 0.3 });
    joy(L, C, 320, 0.55, { blushX: 160 });
  });

  root.LogosEmoji = { PROPALS: P, render: (id) => root.LogosUI.render(P.find((p) => p.id === id)) };
}(window));
