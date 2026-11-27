// Labo Eraser — « Crépuscule » (Ciel-monde, série Aube) : ciel et étoiles fixés, on essaie les bordures.
// Toutes les bordures des séries précédentes, plus de nouvelles. Rendu relief du moteur.
(function (root) {
  'use strict';
  const { TAU, sample } = root.Relief;
  const { circle, poly, ringPath } = root.Helpers;
  const Pr = root.Props;
  const { wood, metal, GOLD, BRASS, STEEL, mix, shade } = root.Armory.kit;
  const { crescentPath, sparkle } = root.Logos.kit;
  const { verticalSky, glowStars, torusRing } = root.LogosCiel.kit;
  const CX = 256, CY = 256;

  const SKY = verticalSky({ stops: [[24, 20, 56], [58, 46, 112], [140, 96, 150], [222, 150, 132]], rim: [255, 210, 196], rimAmt: 0.2 });
  const STARS = glowStars({ dot: [255, 250, 240], glow: '255,246,236', line: '#ffd8b4', lineGlow: '255,206,160', big: '#ffffff', dim: [200, 180, 220], haloAmt: 0.7 });
  const ROSE = { kind: 'gold', metal: 0.95, rough: 0.28 };
  const ROSE_COL = '#d49a84';
  const base = { sky: { color: SKY }, stars: STARS, grat: ['#fff0ea', 0.12, '255,240,234'], render: { saturation: 1, wear: 0.05 } };

  const V = [];
  const add = (id, name, note, cfg) => V.push({ id, name, note, ...base, ...cfg, sky: { ...base.sky, ...(cfg.sky || {}) } });

  /* ---------- bordures déjà vues ---------- */
  add('or-rose', 'Or rose · la référence', 'Le cerclage d’Aube : or rose, demi-jonc.', { ring: torusRing(ROSE_COL, ROSE) });
  add('sans-bord', 'Sans bord', 'La sphère seule, bord éclairé.', { r: 230, sky: { color: verticalSky({ stops: [[24, 20, 56], [58, 46, 112], [140, 96, 150], [222, 150, 132]], rim: [236, 180, 196], rimAmt: 0.16 }), lift: 0.2 }, ring: null });
  add('filet-fin', 'Filet fin', 'Un simple fil d’or rose.', { r: 224, ring: torusRing(ROSE_COL, ROSE, 4, 227) });
  add('or', 'Or jaune', 'L’or chaud de la première version.', { ring: torusRing('#c09a48', { ...GOLD, rough: 0.3 }) });
  add('abricot', 'Abricot', 'La couleur des boutons de l’appli.', { ring: torusRing('#d88a48', { kind: 'gold', metal: 0.95, rough: 0.3 }) });
  add('argent', 'Argent', 'Froid et lunaire.', { ring: torusRing('#a8acb4', { ...STEEL, rough: 0.24 }) });
  add('cuivre', 'Cuivre', 'Cuivre rouge, plus large.', { ring: torusRing('#b4683a', { kind: 'bronze', metal: 0.92, rough: 0.38 }, 12), render: { saturation: 1, wear: 1 } });
  add('bronze-antique', 'Bronze antique', 'Bronze usé, épais.', { ring: torusRing('#8a6a3a', { kind: 'bronze', metal: 0.85, rough: 0.5 }, 13), render: { saturation: 1, wear: 1 } });
  add('bois-laiton', 'Bois & laiton', 'Couronne de noyer, filets de laiton.', {
    r: 200, ring: (L) => { wood(L, ringPath(202, 234, CX, CY), 0.36, [96, 56, 30], { radius: 9, lift: 0.12, rule: 'evenodd' }); L.torus(CX, CY, 204, 204, 0, 5 / 204, { albedo: '#c09a48', base: 0.46, peak: 0.56, ...BRASS }); L.torus(CX, CY, 233, 233, 0, 3 / 233, { albedo: '#c09a48', base: 0.44, peak: 0.52, ...BRASS }); },
  });
  add('neon', 'Néon', 'Anneau lumineux cyan et rose.', {
    ring: (L) => { L.stroke(circle(222, CX, CY), 6, { albedo: '#d8f8ff', height: 0.42, kind: 'glass', rough: 0.1, emissive: 'rgba(80,220,255,0.95)', emissiveWidth: 8 }); L.stroke(circle(213, CX, CY), 1.6, { albedo: '#ffb0ec', height: 0.42, kind: 'glass', rough: 0.1, emissive: 'rgba(255,90,210,0.8)' }); },
    render: { saturation: 1, wear: 0, bloom: 1.2 },
  });

  /* ---------- nouvelles bordures ---------- */
  add('croissant', 'Croissant', 'Le cerclage s’épaissit en lune croissante en bas à gauche : un clin d’œil à ton premier logo.', {
    r: 232,
    ring: (L) => {
      const f = root.Relief.getFields();
      Pr.pillow(L, crescentPath(CX, CY, 238, CX + 17, CY - 13, 222), { base: 0.42, lift: 0.16, radius: 12, ...ROSE, color: (x, y, t) => shade(mix([150, 96, 84], [236, 184, 162], t), 0.9 + 0.14 * sample(f.mid, x * 0.95, y * 0.95)) });
      for (const [x, y, r] of [[64, 300, 7], [88, 380, 5], [120, 420, 6], [52, 240, 4]]) L.engrave(circle(r, x, y), 1.4, 0.18);
      L.torus(CX, CY, 238, 238, 0, 3 / 238, { albedo: ROSE_COL, base: 0.44, peak: 0.52, ...ROSE });
    },
  });
  add('double-filet', 'Double filet', 'Deux fils d’or rose, le ciel respire entre les deux.', {
    r: 226, ring: (L) => { L.torus(CX, CY, 236, 236, 0, 4 / 236, { albedo: ROSE_COL, base: 0.42, peak: 0.54, ...ROSE }); L.torus(CX, CY, 220, 220, 0, 3 / 220, { albedo: ROSE_COL, base: 0.42, peak: 0.52, ...ROSE }); },
  });
  add('gradue', 'Anneau gradué', 'Bague plate graduée comme un instrument d’astronome, quatre étoiles aux points cardinaux.', {
    r: 210,
    ring: (L) => {
      metal(L, ringPath(206, 236, CX, CY), 0.38, '#b87862', { ...ROSE, rough: 0.34 }, { radius: 7, lift: 0.1, rule: 'evenodd' });
      for (let k = 0; k < 72; k += 1) { const a = (k / 72) * TAU; const long = k % 6 === 0; L.engrave(poly([[CX + Math.cos(a) * 210, CY + Math.sin(a) * 210], [CX + Math.cos(a) * (long ? 224 : 216), CY + Math.sin(a) * (long ? 224 : 216)]], false), long ? 2.4 : 1.5, 0.5, { albedo: '#5a3428' }); }
      for (let k = 0; k < 4; k += 1) { const a = (k / 4) * TAU - Math.PI / 2; sparkle(L, CX + Math.cos(a) * 229, CY + Math.sin(a) * 229, 7, 0.56, '#fff4ea', 'rgba(255,230,210,0.6)'); }
    },
  });
  add('perles', 'Perles', 'Un rang de perles nacrées sur un filet d’or rose.', {
    r: 216,
    ring: (L) => {
      L.torus(CX, CY, 222, 222, 0, 4 / 222, { albedo: ROSE_COL, base: 0.38, peak: 0.46, ...ROSE });
      for (let k = 0; k < 64; k += 1) { const a = (k / 64) * TAU; L.dome(CX + Math.cos(a) * 229, CY + Math.sin(a) * 229, 9.6, { albedo: k % 2 ? '#f4e6ea' : '#efe0ee', base: 0.4, peak: 0.58, kind: 'glass', rough: 0.14 }); }
    },
  });
  add('inscription', 'Inscription', 'Bague d’émail indigo, « DREAM MAP » en lettres d’or rose, comme un sceau.', {
    r: 200,
    ring: (L) => {
      Pr.pillow(L, ringPath(200, 236, CX, CY), { base: 0.36, lift: 0.08, radius: 8, kind: 'glass', rough: 0.25, rule: 'evenodd', color: (x, y, t) => shade([30, 26, 66], 0.75 + 0.35 * t) });
      L.torus(CX, CY, 237, 237, 0, 4 / 237, { albedo: ROSE_COL, base: 0.44, peak: 0.54, ...ROSE });
      L.torus(CX, CY, 203, 203, 0, 4 / 203, { albedo: ROSE_COL, base: 0.44, peak: 0.54, ...ROSE });
      L.inscribe('DREAM MAP', 219, -Math.PI / 2, { font: '600 22px "FreeSerif", serif', spacing: 7, albedo: '#e8b49c', raise: 0.5, ...ROSE });
      for (const a of [Math.PI / 2, Math.PI / 2 - 0.42, Math.PI / 2 + 0.42, Math.PI * 0.12, Math.PI * 0.88]) sparkle(L, CX + Math.cos(a) * 219, CY + Math.sin(a) * 219, a === Math.PI / 2 ? 9 : 5.5, 0.5, '#fff0e4', 'rgba(255,220,190,0.6)');
    },
  });
  add('torsade', 'Torsade', 'Cordelette d’or rose torsadée.', {
    ring: (L) => {
      L.tube(circle(225, CX, CY), 13, { albedo: ROSE_COL, base: 0.4, peak: 0.56, ...ROSE });
      for (let k = 0; k < 120; k += 1) { const a = (k / 120) * TAU; const p = (r, da) => [CX + Math.cos(a + da) * r, CY + Math.sin(a + da) * r]; L.engrave(poly([p(219.5, -0.012), p(230.5, 0.02)], false), 1.3, 0.3); }
    },
  });
  add('email-indigo', 'Émail indigo', 'Bague d’émail à la couleur de l’appli, sertie d’or rose et de douze clous.', {
    r: 208,
    ring: (L) => {
      Pr.pillow(L, ringPath(206, 234, CX, CY), { base: 0.38, lift: 0.1, radius: 9, kind: 'glass', rough: 0.2, rule: 'evenodd', color: (x, y, t) => shade(mix([20, 18, 46], [44, 38, 92], t), 0.95) });
      L.torus(CX, CY, 236, 236, 0, 3.5 / 236, { albedo: ROSE_COL, base: 0.46, peak: 0.54, ...ROSE });
      L.torus(CX, CY, 208, 208, 0, 3.5 / 208, { albedo: ROSE_COL, base: 0.46, peak: 0.54, ...ROSE });
      for (let k = 0; k < 12; k += 1) { const a = (k / 12) * TAU; L.dome(CX + Math.cos(a) * 221, CY + Math.sin(a) * 221, 4.2, { albedo: ROSE_COL, base: 0.48, peak: 0.58, ...ROSE }); }
    },
  });
  add('halo', 'Halo', 'Pas de métal : un liseré de lumière rosée, comme l’horizon juste avant le jour.', {
    r: 226,
    ring: (L) => { L.stroke(circle(227, CX, CY), 2.6, { albedo: '#f6b8b4', height: 0.42, kind: 'glass', rough: 0.15, emissive: 'rgba(255,170,160,0.7)', emissiveWidth: 6 }); },
    render: { saturation: 1, wear: 0, bloom: 1.2 },
  });

  function renderAll(cb) { const out = {}; for (const v of V) out[v.id] = { png: root.LogosCiel.render(v).toDataURL('image/png'), size: 512 }; cb(out); }
  root.LogosCrepuscule = {
    VARIANTS: V, renderAll,
    TITLE: 'Crépuscule — toutes les bordures, dans Dream Map', SUB: 'Même ciel, mêmes étoiles ; seule la bordure change. Bordures des séries précédentes, puis nouvelles (croissant, double filet, gradué, perles, inscription, torsade, émail, halo).',
    PICK: { splash: ['croissant', 'inscription', 'gradue', 'perles'], home: ['or-rose', 'email-indigo', 'croissant'], tabs: ['or-rose', 'croissant', 'email-indigo'] },
  };
}(window));
