// Labo Eraser — logo : la Terre dans un croissant de lune, cinq étoiles d'or suspendues.
// Le globe (continents Natural Earth en projection orthographique) est un émail bombé,
// le croissant une laque indigo cerclée d'or. Les étoiles éclairent le globe.
(function (root) {
  'use strict';
  const { SIZE, TAU, createLayers, render, smooth, clamp01, getFields, sample } = root.Relief;
  const { circle, smoothPath } = root.Helpers;
  const Pr = root.Props;
  const { glow, GOLD, mix, shade } = root.Armory.kit;
  const G = root.LogoGeo;

  // Disque extérieur (la lune entière) et disque du globe, décalé vers la droite.
  const R = G.R, CX = G.cx, CY = G.cy, GX = G.gx, GY = G.gy, GR = G.gr;
  const RIM = 11;                // cerclage d'or extérieur
  const inOuter = (x, y) => Math.hypot(x - CX, y - CY) <= R;
  const inGlobe = (x, y) => Math.hypot(x - GX, y - GY) <= GR;

  // Étoiles : [x, y, rayon, inclinaison]. Les fils partent du bord haut du globe.
  const STARS = [
    [156, 206, 17, -0.18],
    [194, 252, 27, 0.12],
    [214, 150, 18, 0.22],
    [268, 176, 23, -0.1],
    [312, 226, 29, 0.06],
  ];

  function maskOf(draw, blur = 0) {
    const c = document.createElement('canvas'); c.width = c.height = SIZE;
    const ctx = c.getContext('2d');
    if (blur) ctx.filter = `blur(${blur}px)`;
    ctx.fillStyle = '#fff'; draw(ctx);
    const d = ctx.getImageData(0, 0, SIZE, SIZE).data; const out = new Float32Array(SIZE * SIZE);
    for (let i = 0; i < out.length; i += 1) out[i] = d[i * 4 + 3] / 255;
    return out;
  }
  const landPath = new Path2D(G.land);
  const gratPath = new Path2D(G.graticule);

  // Étoile à cinq branches aux pointes arrondies (dessin à la main, un peu dodu).
  function starPts(x, y, r, rot, inner = 0.5) {
    const pts = [];
    for (let k = 0; k < 10; k += 1) {
      const a = -Math.PI / 2 + rot + (k / 10) * TAU;
      const rr = k % 2 ? r * inner : r;
      pts.push([x + Math.cos(a) * rr, y + Math.sin(a) * rr]);
    }
    return pts;
  }
  function softStar(x, y, r, rot) {
    // Pointes : petit arrondi ; creux : courbe douce. On passe par des points intermédiaires.
    const pts = starPts(x, y, r, rot, 0.47); const out = [];
    for (let k = 0; k < 10; k += 1) {
      const p = pts[k], q = pts[(k + 1) % 10];
      out.push(p, [p[0] + (q[0] - p[0]) * 0.16, p[1] + (q[1] - p[1]) * 0.16], [p[0] + (q[0] - p[0]) * 0.84, p[1] + (q[1] - p[1]) * 0.84]);
    }
    return smoothPath(out.filter((_, i) => i % 3 !== 0), true);
  }

  function draw(L) {
    const f = getFields();
    const land = maskOf((ctx) => ctx.fill(landPath));
    const landSoft = maskOf((ctx) => ctx.fill(landPath), 1.6);
    const landWide = maskOf((ctx) => ctx.fill(landPath), 5);
    const grat = maskOf((ctx) => { ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.1; ctx.stroke(gratPath); });

    /* ---------- croissant : laque indigo ---------- */
    const crescent = (ctx) => { ctx.beginPath(); ctx.arc(CX, CY, R, 0, TAU); ctx.clip(); ctx.beginPath(); ctx.arc(CX, CY, R, 0, TAU); ctx.arc(GX, GY, GR, 0, TAU, true); };
    Pr.pillow(L, crescent, {
      base: 0.28, lift: 0.1, radius: 26, kind: 'glass', rough: 0.3, rule: 'evenodd',
      color: (x, y, t) => {
        const d = Math.hypot(x - GX, y - GY) - GR;            // distance au bord du globe
        const k = clamp01(d / 70);
        const n = sample(f.low, x * 1.4, y * 1.4), m = sample(f.mid, x * 1.8, y * 1.8);
        // Bord du globe : lueur prune ; milieu : indigo ; bord extérieur : nuit profonde.
        const rimDist = R - Math.hypot(x - CX, y - CY);
        let c = mix([50, 34, 98], [22, 26, 86], smooth(0, 0.7, k));
        c = mix(c, [10, 12, 42], 1 - smooth(0, 34, rimDist));
        c = mix(c, [64, 60, 136], Math.exp(-(((y - 300) / 120) ** 2)) * smooth(0.15, 0.5, k) * (1 - smooth(10, 40, 40 - rimDist)) * 0.25);
        c = shade(c, (0.8 + 0.26 * t) * (0.92 + 0.16 * n) * (0.95 + 0.08 * m));
        return c;
      },
      extra: (x, y, t, px) => {
        // Cratères à peine marqués, comme une lune vue au crépuscule.
        let crater = 0;
        for (const [cx, cy, cr] of [[66, 280, 15], [92, 196, 10], [80, 360, 9], [118, 410, 12], [60, 232, 6], [104, 330, 6]]) {
          const dd = Math.hypot(x - cx, y - cy) / cr;
          if (dd < 1.25) crater += dd < 1 ? -0.022 * (1 - dd * dd) : 0.012 * (1 - Math.abs(dd - 1.1) / 0.15);
        }
        px.h += crater;
        if (crater < 0) px.rgb = shade(px.rgb, 1 + crater * 6);
      },
    });

    /* ---------- globe : émail bombé, continents en relief ---------- */
    const lights = [];
    L.paint(circle(GR, GX, GY), (x, y, px) => {
      if (!inOuter(x, y)) { px.skip = true; return; }
      const i = y * SIZE + x;
      const dx = (x - GX) / GR, dy = (y - GY) / GR, d2 = dx * dx + dy * dy;
      const dz = Math.sqrt(Math.max(0, 1 - d2));
      // Lumière des étoiles : halo chaud au cœur de l'Atlantique.
      const warm = Math.exp(-(((x - 262) / 150) ** 2 + ((y - 236) / 140) ** 2));
      const n = sample(f.mid, x * 1.6, y * 1.6), lo = sample(f.low, x * 2, y * 2);
      const ml = land[i], ms = landSoft[i], mw = landWide[i];
      // Océan : bleu profond sur les bords, sarcelle puis vieil or au centre ; plus clair près des côtes.
      let sea = mix([16, 40, 78], [34, 84, 104], dz);
      sea = mix(sea, [108, 114, 86], warm * 0.42);
      sea = mix(sea, [70, 120, 128], (1 - ml) * smooth(0.05, 0.6, mw) * 0.3);
      sea = shade(sea, 0.88 + 0.18 * n);
      // Terres : ocre doré au centre, terre cuite puis mauve sur le pourtour.
      let ground = mix([98, 58, 62], [156, 102, 46], Math.min(1, dz * 0.6 + warm * 0.6));
      ground = mix(ground, [184, 134, 58], warm * 0.45);
      ground = shade(ground, (0.84 + 0.22 * n) * (0.9 + 0.16 * lo) * (0.82 + 0.18 * smooth(0.55, 0.95, mw)));
      px.rgb = mix(sea, ground, ml);
      // Atmosphère : léger voile bleuté sur le pourtour du globe.
      px.rgb = mix(px.rgb, [110, 160, 196], smooth(0.82, 1, Math.sqrt(d2)) * 0.3);
      px.h = 0.3 + 0.16 * dz + 0.026 * ms + 0.008 * (n - 0.5) * ms;
      px.hMode = 'set';
      px.kind = ml > 0.5 ? 'paint' : 'glass';
      px.metal = 0;
      px.rough = ml > 0.5 ? 0.62 : 0.22;
      // Méridiens et parallèles gravés, presque invisibles.
      if (grat[i] > 0.05) { px.h -= 0.008 * grat[i]; px.rgb = mix(px.rgb, [214, 190, 130], grat[i] * 0.14 * (1 - ml)); }
      // Le cœur du globe rayonne doucement.
      px.e = [40 * warm, 28 * warm, 12 * warm];
    });

    /* ---------- cerclages d'or ---------- */
    // Arête du terminateur : fine moulure le long du bord gauche du globe.
    L.tube((ctx) => {
      // Arc du cercle du globe contenu dans le disque extérieur.
      const d = Math.hypot(GX - CX, GY - CY);
      const k = Math.max(-1, Math.min(1, (R * R - d * d - GR * GR) / (2 * GR * d)));
      const base = Math.atan2(CY - GY, CX - GX);                // vers le centre de la lune
      const half = Math.PI - Math.acos(k);
      ctx.beginPath(); ctx.arc(GX, GY, GR, base - half, base + half);
    }, 7, { albedo: '#c8a04a', base: 0.44, peak: 0.56, ...GOLD, rough: 0.3 });
    // Cerclage extérieur.
    L.torus(CX, CY, R + 1, R + 1, 0, RIM / R, { albedo: '#c09a48', base: 0.4, peak: 0.6, ...GOLD, rough: 0.3 });

    /* ---------- fils et étoiles ---------- */
    for (const [sx, sy, sr, rot] of STARS) {
      const top = Math.max(GY - Math.sqrt(GR * GR - (sx - GX) ** 2), CY - Math.sqrt(R * R - (sx - CX) ** 2)) + 5;
      const tipY = sy - sr * 0.92;
      const sway = ((sx * 7) % 9) - 4;
      const pts = [[sx + sway * 0.4, top], [sx + sway, (top + tipY) * 0.5], [sx, tipY]];
      L.tube(smoothPath(pts, false), 2.2, { albedo: '#7a5a26', base: 0.5, peak: 0.56, ...GOLD, rough: 0.45 });
      L.torus(sx + sway * 0.4, top + 1, 4, 3, 0, 0.5, { albedo: '#c8a04a', base: 0.54, peak: 0.62, ...GOLD });
    }
    for (const [sx, sy, sr, rot] of STARS) {
      glow(L, sx, sy, sr * 2.6, 'rgba(255,190,80,0.13)');
      Pr.pillow(L, softStar(sx, sy, sr, rot), {
        base: 0.6, lift: 0.14, radius: sr * 0.42, ...GOLD, rough: 0.28,
        color: (x, y, t) => shade(mix([196, 124, 30], [250, 200, 84], t), 0.92 + 0.12 * sample(f.mid, x * 2, y * 2)),
        extra: (x, y, t, px) => { px.e = [26 * (1 - t), 16 * (1 - t), 2 * (1 - t)]; },
      });
      lights.push({ pos: [sx, sy + 10, 60], radius: 70 + sr * 2, color: [0.2, 0.13, 0.05] });
    }
    return { lights };
  }

  function renderLogo(opts = {}) {
    const L = createLayers();
    const spec = draw(L);
    const lights = [
      { dir: [-0.45, -0.62, 0.64], color: [1.45, 1.36, 1.2] },
      { dir: [0.7, 0.45, 0.5], color: [0.18, 0.2, 0.34], shadow: false },
      ...spec.lights,
    ];
    const out = render(L, {
      seed: 7, lights, room: [0.26, 0.24, 0.24], inside: () => false,
      sheen: 0.5, lichen: 0, wear: 0.12, grain: 0.018, saturation: 0.95, tint: [1.0, 0.99, 0.97],
      dropShadow: 0, glint: 0.35, heightScale: 40, ...opts,
    });
    // Détourage net : les halos ne bavent pas sur le fond transparent.
    const ctx = out.getContext('2d'); ctx.save(); ctx.globalCompositeOperation = 'destination-in'; ctx.drawImage(L.A, 0, 0); ctx.restore();
    return out;
  }
  root.Logo = { render: renderLogo, STARS };
}(window));
