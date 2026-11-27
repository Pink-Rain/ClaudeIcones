// Labo Eraser — Ciel-monde dans la DA de l'appli « Grimoire · Dream Map ».
// Mêmes étoiles que le logo retenu (graine fixe), mais en aplats vectoriels (SVG) aux couleurs
// de l'interface : nuit indigo, accent abricot, crème. Plus une version relief recolorée.
(function (root) {
  'use strict';
  const { createLayers } = root.Relief;
  const { ortho } = root.Logos.kit;
  const { starContinents } = root.LogosEtoiles.kit;
  const D2R = Math.PI / 180;

  // Palette relevée sur les captures de l'appli.
  const P = { ink: '#0a0917', night: '#110e24', map: '#1b1735', lift: '#2a2456', line: '#39335c', amber: '#dc8d4a', amberSoft: '#e8a76c', amberDeep: '#b9703a', cream: '#f1e4cc', muted: '#988ea8', fog: '#4c5886' };

  /* ---------- données : les étoiles du logo retenu ---------- */
  let DATA = null;
  function starData() {
    if (DATA) return DATA;
    const g = { cx: 256, cy: 256, r: 212, lon0: -28, lat0: 22 };
    const dots = [], lines = [], bigs = [];
    const res = starContinents(createLayers(), {
      project: ortho(g), box: [g.cx - g.r, g.cy - g.r, g.cx + g.r, g.cy + g.r], z: 0.47, seed: 21,
      dot: (L, s, size, a) => dots.push({ x: s.x, y: s.y, r: size * 0.75, a, coast: s.coast }),
      line: (L, a, b, k) => lines.push({ x1: a.x, y1: a.y, x2: b.x, y2: b.y, k }),
      big: (L, s, sz) => bigs.push({ x: s.x, y: s.y, sz, b: s.b }),
    });
    // Trame grossière pour la petite taille : un point tous les 15 px là où il y a de la terre.
    const halftone = []; const m = res.map;
    for (let y = g.cy - g.r + 8; y < g.cy + g.r; y += 15) for (let x = g.cx - g.r + 8 + ((y / 15) % 2) * 7.5; x < g.cx + g.r; x += 15) {
      const i = (y | 0) * 512 + (x | 0); if (m.geo[i] && m.land[i] > 0.45) halftone.push({ x, y, dz: m.geo[i].dz });
    }
    DATA = { g, dots, lines, bigs, halftone };
    return DATA;
  }

  /* ---------- géométrie SVG ---------- */
  const f1 = (v) => Math.round(v * 10) / 10;
  function sphSvg(g, pts) {
    const p0 = g.lat0 * D2R; let d = '', pen = false;
    for (const [lon, lat] of pts) {
      const l = (lon - g.lon0) * D2R, f = lat * D2R;
      const cosc = Math.sin(p0) * Math.sin(f) + Math.cos(p0) * Math.cos(f) * Math.cos(l);
      if (cosc < 0.02) { pen = false; continue; }
      const x = g.cx + g.r * Math.cos(f) * Math.sin(l), y = g.cy - g.r * (Math.cos(p0) * Math.sin(f) - Math.sin(p0) * Math.cos(f) * Math.cos(l));
      d += `${pen ? 'L' : 'M'}${f1(x)} ${f1(y)}`; pen = true;
    }
    return d;
  }
  function graticuleSvg(g) {
    let d = '';
    for (const lon of [-90, -60, -30, 0, 30]) d += sphSvg(g, Array.from({ length: 91 }, (_, k) => [lon, -90 + k * 2]));
    for (const lat of [0, 30, 60]) d += sphSvg(g, Array.from({ length: 181 }, (_, k) => [-180 + k * 2, lat]));
    return d;
  }
  const sparklePath = (x, y, r) => { let d = ''; for (let k = 0; k < 8; k += 1) { const a = (k / 8) * Math.PI * 2 - Math.PI / 2; const rr = k % 2 ? r * 0.24 : r; d += `${k ? 'L' : 'M'}${f1(x + Math.cos(a) * rr)} ${f1(y + Math.sin(a) * rr)}`; } return d + 'Z'; };

  /* ---------- construction ---------- */
  // v : { bg(defs) → svg, dot, dotMin, line, lineW, big, bigScale, glow, grat: [couleur, opacité], ring: [couleur, épaisseur, rayon], small, tile }
  function buildSvg(v) {
    const { g, dots, lines, bigs, halftone } = starData();
    const small = !!v.small; const k = v.scale || 1;
    const tf = k !== 1 ? ` transform="translate(256 256) scale(${k}) translate(-256 -256)"` : '';
    let defs = '', body = '';
    if (v.bg) body += v.bg((s) => { defs += s; });
    body += `<g${tf}>`;
    if (v.disc) body += v.disc((s) => { defs += s; });
    if (v.grat && !small) body += `<path d="${graticuleSvg(g)}" fill="none" stroke="${v.grat[0]}" stroke-opacity="${v.grat[1]}" stroke-width="1.2" stroke-dasharray="1.2 6" stroke-linecap="round"/><circle cx="256" cy="256" r="${g.r - 2}" fill="none" stroke="${v.grat[0]}" stroke-opacity="${v.grat[1] * 1.6}" stroke-width="1.4" stroke-dasharray="1.6 5.5" stroke-linecap="round"/>`;
    // Points : en petite taille, seulement les côtes, grossis (sinon tout devient poussière).
    let dd = '';
    if (small) for (const h of halftone) dd += `<circle cx="${f1(h.x)}" cy="${f1(h.y)}" r="${f1(4.2 + 1.2 * h.dz)}" opacity="${(0.55 + 0.35 * h.dz).toFixed(2)}"/>`;
    else for (const s of dots) {
      const r = Math.max(0.9, s.r * 1.05);
      const o = Math.min(1, (v.dotMin ?? 0.25) + s.a * 0.9);
      dd += `<circle cx="${f1(s.x)}" cy="${f1(s.y)}" r="${f1(r)}"${o < 0.98 ? ` opacity="${o.toFixed(2)}"` : ''}/>`;
    }
    body += `<g fill="${v.dot}">${dd}</g>`;
    let ld = ''; for (const l of lines) ld += `M${f1(l.x1)} ${f1(l.y1)}L${f1(l.x2)} ${f1(l.y2)}`;
    body += `<path d="${ld}" fill="none" stroke="${v.line}" stroke-width="${small ? 8 : v.lineW || 1.4}" stroke-linecap="round" stroke-linejoin="round" stroke-opacity="${v.lineO ?? 0.95}"/>`;
    let bd = ''; for (const b of bigs) bd += sparklePath(b.x, b.y, small ? Math.max(22, b.sz * 3) : b.sz * (v.bigScale || 1.15));
    if (v.glow) { defs += `<filter id="gl" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="${v.glow}"/></filter>`; body += `<path d="${bd}" fill="${v.big}" opacity="0.7" filter="url(#gl)"/>`; }
    body += `<path d="${bd}" fill="${v.big}"/>`;
    if (v.ring) body += `<circle cx="256" cy="256" r="${v.ring[2] ?? 232}" fill="none" stroke="${v.ring[0]}" stroke-width="${small ? Math.max(18, v.ring[1] * 2) : v.ring[1]}"/>`;
    body += '</g>';
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">${defs ? `<defs>${defs}</defs>` : ''}${body}</svg>`;
  }

  // Disque de nuit : dégradé de la carte de l'appli + brume bleue (celle des lieux sur la carte).
  const nightDisc = (r = 234) => (def) => {
    def('<radialGradient id="sky" cx="45%" cy="40%" r="65%"><stop offset="0" stop-color="#2c2659"/><stop offset="0.55" stop-color="#1b1735"/><stop offset="1" stop-color="#0d0b1f"/></radialGradient>');
    def('<radialGradient id="fog" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#4c5886" stop-opacity="0.5"/><stop offset="1" stop-color="#4c5886" stop-opacity="0"/></radialGradient>');
    return `<circle cx="256" cy="256" r="${r}" fill="url(#sky)"/><ellipse cx="190" cy="300" rx="150" ry="120" fill="url(#fog)"/><ellipse cx="360" cy="190" rx="110" ry="90" fill="url(#fog)" opacity="0.6"/>`;
  };
  const amberDisc = (r = 234) => (def) => {
    def('<radialGradient id="amb" cx="42%" cy="38%" r="70%"><stop offset="0" stop-color="#eeb27a"/><stop offset="0.6" stop-color="#dc8d4a"/><stop offset="1" stop-color="#b9703a"/></radialGradient>');
    return `<circle cx="256" cy="256" r="${r}" fill="url(#amb)"/>`;
  };
  const tileBg = (def) => {
    def('<linearGradient id="tile" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#211c44"/><stop offset="1" stop-color="#0a0917"/></linearGradient><pattern id="grid" width="22" height="22" patternUnits="userSpaceOnUse"><circle cx="11" cy="11" r="1.1" fill="#ffffff" fill-opacity="0.06"/></pattern>');
    return '<rect width="512" height="512" rx="114" fill="url(#tile)"/><rect width="512" height="512" rx="114" fill="url(#grid)"/>';
  };

  const VARIANTS = [
    { id: 'glyphe-creme', name: 'Glyphe crème', note: 'Monochrome, fond transparent : même famille que les dessins game-icons de l’appli. Pour l’en-tête.', svg: { dot: P.cream, line: P.cream, big: P.cream, grat: [P.cream, 0.28], ring: [P.cream, 9, 238], dotMin: 0.35 } },
    { id: 'glyphe-ambre', name: 'Glyphe abricot', note: 'Le même, à la couleur d’accent des boutons.', svg: { dot: P.amber, line: P.amber, big: P.amber, grat: [P.amber, 0.3], ring: [P.amber, 9, 238], dotMin: 0.35 } },
    { id: 'pastille-nuit', name: 'Pastille nuit', note: 'Le ciel de la carte, brume bleue, étoiles crème, constellations abricot.', svg: { disc: nightDisc(), dot: P.cream, line: P.amber, lineW: 1.6, big: '#ffe9c8', glow: 5, grat: [P.muted, 0.22], ring: [P.amber, 5, 233] } },
    { id: 'pastille-ambre', name: 'Pastille abricot', note: 'Inversée, comme le bouton actif « Imaginaire » : abricot plein, étoiles indigo.', svg: { disc: amberDisc(), dot: P.map, line: P.map, lineW: 1.8, big: P.map, grat: [P.map, 0.2], dotMin: 0.45 } },
    { id: 'tuile', name: 'Tuile d’appli', note: 'Icône d’écran d’accueil : fond de la carte avec sa trame de points, globe au centre.', svg: { bg: tileBg, disc: nightDisc(), scale: 0.8, dot: P.cream, line: P.amber, lineW: 1.8, big: '#ffe9c8', glow: 5, grat: [P.muted, 0.22], ring: [P.amber, 6, 233] } },
    { id: 'relief-app', name: 'Relief, couleurs de l’appli', note: 'Le rendu du moteur recoloré : laque indigo, étoiles crème, cerclage cuivre abricot.', relief: true },
  ];

  function reliefConfig() {
    const K = root.LogosCiel.kit;
    return {
      sky: { color: K.radialSky({ edge: [14, 12, 32], core: [44, 38, 90], rim: [76, 88, 134], rimAmt: 0.4, nebula: [76, 88, 134], nebAmt: 0.32 }) },
      stars: K.glowStars({ dot: [241, 228, 204], glow: '241,228,204', line: '#dc8d4a', lineGlow: '220,141,74', lineAmt: 1.5, big: '#fff2dc', bigGlow: '236,170,110', dim: [40, 36, 80] }),
      grat: ['#988ea8', 0.08, '152,142,168'],
      ring: K.torusRing('#d0884a', { kind: 'bronze', metal: 0.9, rough: 0.34 }, 9),
      render: { saturation: 1, wear: 0.05 },
    };
  }

  // Rend toutes les variantes : { id: { svg, svgSmall?, png (data URL 1024 ou 512) } } (asynchrone).
  function renderAll(cb) {
    const out = {}; let pending = 0;
    const done = () => { pending -= 1; if (!pending) cb(out); };
    for (const v of VARIANTS) {
      if (v.relief) { out[v.id] = { png: root.LogosCiel.render(reliefConfig()).toDataURL('image/png'), size: 512 }; continue; }
      const svg = buildSvg(v.svg); const item = { svg, size: 1024 };
      if (v.id.startsWith('glyphe') || v.id.startsWith('pastille')) item.svgSmall = buildSvg({ ...v.svg, small: true });
      out[v.id] = item; pending += 1;
      const img = new Image();
      img.onload = () => { const c = document.createElement('canvas'); c.width = c.height = 1024; c.getContext('2d').drawImage(img, 0, 0, 1024, 1024); item.png = c.toDataURL('image/png'); done(); };
      img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    }
    if (!pending) cb(out);
  }
  root.LogosApp = { P, VARIANTS, buildSvg, renderAll, starData };
}(window));
