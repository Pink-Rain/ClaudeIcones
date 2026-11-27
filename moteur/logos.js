// Labo Eraser — logos de l'appli « journal de rêves / suivi du sommeil sur une carte du monde ».
// Cinq pistes, toutes sculptées dans le moteur de relief. La Terre est échantillonnée pixel par
// pixel dans un masque équirectangulaire (world-mask.js) : globe sous n'importe quel angle, carte à plat.
(function (root) {
  'use strict';
  const { SIZE, TAU, rng, createLayers, render, smooth, clamp01, getFields, sample } = root.Relief;
  const { circle, poly, smoothPath } = root.Helpers;
  const Pr = root.Props;
  const { glow, metal, GOLD, BRASS, mix, shade } = root.Armory.kit;
  const N = SIZE * SIZE;
  const D2R = Math.PI / 180;

  /* ---------- la Terre ---------- */
  const World = { mask: null };
  World.ready = (cb) => {
    const img = new Image();
    img.onload = () => {
      const { w, h } = root.WORLD_MASK; const c = document.createElement('canvas'); c.width = w; c.height = h;
      const ctx = c.getContext('2d'); ctx.drawImage(img, 0, 0);
      const d = ctx.getImageData(0, 0, w, h).data; const m = new Float32Array(w * h);
      for (let i = 0; i < m.length; i += 1) m[i] = d[i * 4] / 255;
      World.mask = m; World.w = w; World.h = h; cb();
    };
    img.src = root.WORLD_MASK.src;
  };
  // Terre (0 → 1) à une longitude / latitude, interpolation bilinéaire.
  World.at = (lon, lat) => {
    const { w, h, mask } = World;
    let x = ((lon + 180) / 360) * w - 0.5; const y = Math.min(h - 1.001, Math.max(0, ((90 - lat) / 180) * h - 0.5));
    x = ((x % w) + w) % w;
    const x0 = x | 0, y0 = y | 0, x1 = (x0 + 1) % w, tx = x - x0, ty = y - y0;
    const a = mask[y0 * w + x0], b = mask[y0 * w + x1], c = mask[(y0 + 1) * w + x0], d = mask[(y0 + 1) * w + x1];
    return a + (b - a) * tx + (c - a) * ty + (a - b - c + d) * tx * ty;
  };
  // Projection orthographique inverse : pixel → { lon, lat, dz } ou null hors du globe.
  function ortho(o) {
    const p0 = o.lat0 * D2R, sp = Math.sin(p0), cp = Math.cos(p0), zoom = o.zoom || 1;
    return (x, y) => {
      const u = (x - o.cx) / o.r, v = -(y - o.cy) / o.r;
      const rr = Math.hypot(u, v); if (rr > 1) return null;
      const dz = Math.sqrt(1 - rr * rr);
      const uu = u / zoom, vv = v / zoom, rho = rr / zoom;
      if (rho < 1e-9) return { lon: o.lon0, lat: o.lat0, dz };
      const c = Math.asin(Math.min(1, rho)), sc = Math.sin(c), cc = Math.cos(c);
      const lat = Math.asin(cc * sp + (vv * sc * cp) / rho) / D2R;
      const lon = o.lon0 + Math.atan2(uu * sc, rho * cc * cp - vv * sc * sp) / D2R;
      return { lon, lat, dz };
    };
  }
  function boxBlur(src, r) {
    const tmp = new Float32Array(N), out = new Float32Array(N), k = 1 / (2 * r + 1);
    for (let y = 0; y < SIZE; y += 1) { let acc = 0; const row = y * SIZE; for (let x = -r; x <= r; x += 1) acc += src[row + Math.min(SIZE - 1, Math.max(0, x))]; for (let x = 0; x < SIZE; x += 1) { tmp[row + x] = acc * k; acc += src[row + Math.min(SIZE - 1, x + r + 1)] - src[row + Math.max(0, x - r)]; } }
    for (let x = 0; x < SIZE; x += 1) { let acc = 0; for (let y = -r; y <= r; y += 1) acc += tmp[Math.min(SIZE - 1, Math.max(0, y)) * SIZE + x]; for (let y = 0; y < SIZE; y += 1) { out[y * SIZE + x] = acc * k; acc += tmp[Math.min(SIZE - 1, y + r + 1) * SIZE + x] - tmp[Math.max(0, y - r) * SIZE + x]; } }
    return out;
  }
  // Carte des terres en espace écran pour une projection donnée : { land, soft, wide, geo }.
  function landMap(project, x0 = 0, y0 = 0, x1 = SIZE, y1 = SIZE) {
    const land = new Float32Array(N); const geo = new Array(N);
    for (let y = Math.max(0, y0 | 0); y < Math.min(SIZE, y1); y += 1) for (let x = Math.max(0, x0 | 0); x < Math.min(SIZE, x1); x += 1) {
      const g = project(x + 0.5, y + 0.5); if (!g) continue;
      const i = y * SIZE + x; geo[i] = g; land[i] = World.at(g.lon, g.lat);
    }
    return { land, soft: boxBlur(land, 1), wide: boxBlur(boxBlur(land, 3), 3), geo };
  }

  /* ---------- petites pièces ---------- */
  function softStar(x, y, r, rot = 0, inner = 0.47, n = 5) {
    const pts = [];
    for (let k = 0; k < n * 2; k += 1) { const a = -Math.PI / 2 + rot + (k / (n * 2)) * TAU; const rr = k % 2 ? r * inner : r; pts.push([x + Math.cos(a) * rr, y + Math.sin(a) * rr]); }
    const out = [];
    for (let k = 0; k < pts.length; k += 1) { const p = pts[k], q = pts[(k + 1) % pts.length]; out.push([p[0] + (q[0] - p[0]) * 0.16, p[1] + (q[1] - p[1]) * 0.16], [p[0] + (q[0] - p[0]) * 0.84, p[1] + (q[1] - p[1]) * 0.84]); }
    return smoothPath(out, true);
  }
  function goldStar(L, x, y, r, z, o = {}) {
    const f = getFields();
    Pr.pillow(L, o.path || softStar(x, y, r, o.rot || 0, o.inner ?? 0.47, o.n || 5), {
      base: z, lift: o.lift ?? 0.12, radius: Math.max(3, r * 0.42), ...GOLD, rough: 0.26,
      color: (gx, gy, t) => shade(mix(o.dark || [196, 124, 30], o.light || [252, 204, 88], t), 0.92 + 0.12 * sample(f.mid, gx * 0.95, gy * 0.95)),
      extra: (gx, gy, t, px) => { const e = o.emit ?? 10; px.e = [e * (1 - t), e * 0.62 * (1 - t), e * 0.08 * (1 - t)]; },
    });
  }
  // Étincelle à quatre branches, lumineuse.
  function sparkle(L, x, y, r, z, col = '#fff4d0', e = 'rgba(255,236,180,0.95)') {
    const pts = []; for (let k = 0; k < 8; k += 1) { const a = (k / 8) * TAU - Math.PI / 2; const rr = k % 2 ? r * 0.22 : r; pts.push([x + Math.cos(a) * rr, y + Math.sin(a) * rr]); }
    L.fill(poly(pts), { albedo: col, height: z, kind: 'glass', rough: 0.2, emissive: e, op: 'source-over' });
  }
  function goldRing(L, cx, cy, r, w, z = 0.4) {
    L.torus(cx, cy, r, r, 0, w / r, { albedo: '#c09a48', base: z, peak: z + 0.2, ...GOLD, rough: 0.3 });
  }
  // Croissant : disque (cx, cy, r) privé du disque (ox, oy, or), dans les limites du premier.
  // Tracé exact par les points d'intersection des deux cercles (pas de liseré d'antialiasing).
  const crescentPath = (cx, cy, r, ox, oy, or) => (ctx) => {
    const d = Math.hypot(ox - cx, oy - cy), phi = Math.atan2(oy - cy, ox - cx);
    const a = (r * r - or * or + d * d) / (2 * d), h = Math.sqrt(Math.max(0, r * r - a * a));
    const alpha = Math.acos(Math.max(-1, Math.min(1, a / r))), gamma = Math.atan2(h, a - d);
    ctx.beginPath();
    ctx.arc(cx, cy, r, phi + alpha, phi + TAU - alpha, false);
    ctx.arc(ox, oy, or, phi - gamma, phi + gamma - TAU, true);
    ctx.closePath();
  };
  function goldCrescent(L, cx, cy, r, ox, oy, or, z, o = {}) {
    const f = getFields();
    Pr.pillow(L, crescentPath(cx, cy, r, ox, oy, or), {
      base: z, lift: o.lift ?? 0.14, radius: o.radius ?? r * 0.22, ...GOLD, rough: 0.28,
      color: (x, y, t) => shade(mix([150, 96, 30], [212, 166, 74], t), 0.9 + 0.14 * sample(f.mid, x * 0.95, y * 0.95)),
      extra: (x, y, t, px) => { const e = o.emit ?? 6; px.e = [e * t, e * 0.62 * t, e * 0.1 * t]; },
    });
  }
  // Laque de nuit : dégradé, nuages de nébuleuse discrets.
  function nightLacquer(L, path, z, o = {}) {
    const f = getFields(); const top = o.top || [30, 30, 98], bottom = o.bottom || [12, 12, 46], cy = o.cy ?? 256, span = o.span ?? 240;
    Pr.pillow(L, path, {
      base: z, lift: o.lift ?? 0.06, radius: o.radius ?? 18, kind: 'glass', rough: 0.3, rule: o.rule,
      color: (x, y, t) => {
        let c = mix(top, bottom, clamp01((y - cy) / span * 0.5 + 0.5));
        const neb = smooth(0.5, 0.8, sample(f.low, x * 0.9 + 20, y * 0.9 + 20));
        c = mix(c, o.nebula || [74, 48, 120], neb * 0.35);
        return shade(c, (0.82 + 0.22 * t) * (0.93 + 0.12 * sample(f.mid, x * 0.95, y * 0.95)));
      },
    });
  }
  function scatterStars(L, inside, n, seed, z, rmax = 2.2) {
    const r = rng(seed); let placed = 0, tries = 0;
    while (placed < n && tries < n * 60) {
      tries += 1; const x = r() * SIZE, y = r() * SIZE; if (!inside(x, y)) continue;
      const s = 0.8 + r() * rmax * (r() < 0.15 ? 1.6 : 1);
      if (s > 2.6) sparkle(L, x, y, s * 2.4, z, '#fff4d0', 'rgba(255,236,190,0.8)');
      else L.dome(x, y, s * 0.7, { albedo: '#f4e6c0', base: z, peak: z + 0.02, kind: 'glass', rough: 0.2, emissive: `rgba(255,236,190,${0.5 + r() * 0.4})` });
      placed += 1;
    }
  }

  /* ---------- globe peint ---------- */
  // o : { cx, cy, r, lon0, lat0, zoom, clip(x, y), base, lift, look(p) → { rgb, kind, rough, metal, e } }
  function globe(L, o) {
    const project = ortho(o);
    const m = landMap(project, o.cx - o.r - 2, o.cy - o.r - 2, o.cx + o.r + 2, o.cy + o.r + 2);
    const f = getFields();
    L.paint(circle(o.r, o.cx, o.cy), (x, y, px) => {
      if (o.clip && !o.clip(x, y)) { px.skip = true; return; }
      const i = y * SIZE + x; const g = m.geo[i]; if (!g) { px.skip = true; return; }
      const p = { x, y, dz: g.dz, lon: g.lon, lat: g.lat, land: m.land[i], soft: m.soft[i], wide: m.wide[i], n: sample(f.mid, x * 0.95, y * 0.95), lo: sample(f.low, x * 0.9 + 10, y * 0.9 + 10), dx: (x - o.cx) / o.r, dy: (y - o.cy) / o.r };
      const look = o.look(p);
      px.rgb = look.rgb;
      px.h = (o.base ?? 0.3) + (o.lift ?? 0.16) * g.dz + (o.landLift ?? 0.026) * p.soft + (look.dh || 0);
      px.hMode = 'set'; px.kind = look.kind || (p.land > 0.5 ? 'paint' : 'glass'); px.metal = look.metal || 0; px.rough = look.rough ?? (p.land > 0.5 ? 0.6 : 0.24);
      if (look.e) px.e = look.e;
    });
    return m;
  }
  // Graticule gravé (méridiens / parallèles tous les `step` degrés).
  function graticuleAmount(p, step, degPerPx) {
    const dl = Math.abs(((p.lon % step) + step + step / 2) % step - step / 2) * Math.cos(p.lat * D2R);
    const dp = Math.abs(((p.lat % step) + step + step / 2) % step - step / 2);
    const tol = degPerPx * 0.9 / Math.max(0.3, p.dz);
    return Math.max(1 - smooth(0, tol, dl), 1 - smooth(0, tol, dp));
  }
  // Couleurs « jour » partagées (océan émaillé, terres ocre).
  function dayLook(p, warmC = [262, 236], warmR = 150) {
    const warm = Math.exp(-(((p.x - warmC[0]) / warmR) ** 2 + ((p.y - warmC[1]) / warmR) ** 2));
    let sea = mix([16, 40, 78], [34, 84, 104], p.dz);
    sea = mix(sea, [108, 114, 86], warm * 0.42);
    sea = mix(sea, [70, 120, 128], (1 - p.land) * smooth(0.05, 0.6, p.wide) * 0.3);
    sea = shade(sea, 0.88 + 0.18 * p.n);
    let ground = mix([98, 58, 62], [156, 102, 46], Math.min(1, p.dz * 0.6 + warm * 0.6));
    ground = mix(ground, [184, 134, 58], warm * 0.45);
    ground = shade(ground, (0.84 + 0.22 * p.n) * (0.9 + 0.16 * p.lo) * (0.82 + 0.18 * smooth(0.55, 0.95, p.wide)));
    let rgb = mix(sea, ground, p.land);
    rgb = mix(rgb, [110, 160, 196], smooth(0.82, 1, Math.hypot(p.dx, p.dy)) * 0.3);
    return { rgb, warm };
  }

  /* ======================================================================
     1 · NUIT SUR LE MONDE — la Terre est elle-même la lune : un mince croissant de jour,
     le reste dans la nuit, constellé de lumières de rêves.
     ====================================================================== */
  function nightSide(L) {
    const cx = 256, cy = 256, R = 220;
    const sun = [0.82, -0.26, -0.52]; const sl = Math.hypot(...sun); sun.forEach((v, k) => { sun[k] = v / sl; });
    const term = (p) => p.dx * sun[0] + p.dy * sun[1] + p.dz * sun[2];
    const m = globe(L, { cx, cy, r: R, lon0: -28, lat0: 26, base: 0.3, lift: 0.16, look: (p) => {
      const s = term(p); const day = smooth(-0.02, 0.12, s); const dusk = Math.exp(-(((s - 0.01) / 0.05) ** 2));
      let nightSea = mix([8, 12, 42], [18, 22, 72], p.dz); nightSea = shade(nightSea, 0.9 + 0.2 * p.n);
      let nightLand = mix([36, 34, 86], [52, 46, 106], p.dz * 0.7 + p.lo * 0.3); nightLand = shade(nightLand, (0.88 + 0.2 * p.n) * (0.84 + 0.16 * smooth(0.55, 0.95, p.wide)));
      const night = mix(nightSea, nightLand, p.land);
      let daySea = shade(mix([26, 80, 112], [52, 120, 140], p.dz), 0.9 + 0.16 * p.n);
      const dayLand = shade([176, 120, 62], (0.88 + 0.2 * p.n) * (0.85 + 0.15 * smooth(0.55, 0.95, p.wide)));
      daySea = mix(daySea, [150, 200, 214], smooth(0.85, 1, Math.hypot(p.dx, p.dy)) * 0.4);
      let rgb = mix(night, mix(daySea, dayLand, p.land), day);
      rgb = mix(rgb, [206, 136, 106], dusk * 0.28);
      const grat = graticuleAmount(p, 30, 0.26) * (1 - p.land) * 0.18;
      rgb = mix(rgb, [150, 140, 200], grat);
      return { rgb, e: dusk > 0.1 ? [22 * dusk, 10 * dusk, 8 * dusk] : null };
    } });
    // Lumières de rêves sur les terres de nuit, en grappes.
    const r = rng(11); const f = getFields(); const pts = [];
    for (let k = 0; k < 9000 && pts.length < 120; k += 1) {
      const x = cx + (r() * 2 - 1) * R, y = cy + (r() * 2 - 1) * R; const i = (y | 0) * SIZE + (x | 0); const g = m.geo[i];
      if (!g || m.land[i] < 0.8) continue;
      const p = { dx: (x - cx) / R, dy: (y - cy) / R, dz: g.dz }; if (term(p) > -0.06) continue;
      if (sample(f.mid, x * 0.95, y * 0.95) < 0.5 && r() > 0.12) continue;
      if (pts.some(([qx, qy]) => Math.hypot(qx - x, qy - y) < 6.5)) continue;
      pts.push([x, y]);
    }
    for (const [x, y] of pts) L.dome(x, y, 1.1 + r() * 1.2, { albedo: '#ffd890', base: 0.5, peak: 0.52, kind: 'glass', rough: 0.2, emissive: `rgba(255,196,110,${0.55 + r() * 0.45})` });
    // Trajets de rêve : arcs pointillés entre quelques lumières.
    const hubs = [pts[3], pts[17], pts[40], pts[64], pts[88]].filter(Boolean);
    for (let k = 0; k + 1 < hubs.length; k += 2) {
      const [a, b] = [hubs[k], hubs[k + 1]]; const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2 - Math.hypot(a[0] - b[0], a[1] - b[1]) * 0.35;
      L.stroke(smoothPath([a, [mx, my], b], false), 1.4, { albedo: '#f0c870', height: 0.5, kind: 'glass', rough: 0.3, dash: [3, 4], emissive: 'rgba(255,200,120,0.5)' });
    }
    for (const [x, y] of hubs) { sparkle(L, x, y, 9, 0.56); glow(L, x, y, 22, 'rgba(255,190,100,0.35)'); }
    goldRing(L, cx, cy, R + 5, 9);
    return { lights: [{ dir: [0.78, -0.32, 0.53], color: [1.05, 0.95, 0.82] }, { dir: [-0.6, -0.4, 0.7], color: [0.3, 0.32, 0.58], shadow: false }] };
  }

  /* ======================================================================
     2 · ÉPINGLE DE LUNE — le repère de carte, dont la tête porte la lune.
     ====================================================================== */
  function moonPin(L) {
    const cx = 256, cy = 196, r = 154, tipY = 468;
    const pinPath = (rr, ty) => (ctx) => { const d = ty - cy; const phi = Math.acos(rr / d); ctx.beginPath(); ctx.moveTo(cx, ty); ctx.arc(cx, cy, rr, Math.PI / 2 + phi, Math.PI / 2 - phi + TAU); ctx.closePath(); };
    // Ondes sous la pointe : l'épingle vient d'être plantée.
    for (const [rx, ry, w] of [[70, 15, 0.16], [118, 25, 0.1]]) L.torus(cx, tipY + 6, rx, ry, 0, w, { albedo: '#b8923e', base: 0.24, peak: 0.32, ...GOLD });
    metal(L, pinPath(r, tipY + 16), 0.3, '#c09a48', GOLD, { radius: 12, lift: 0.14 });
    // Intérieur : carte du monde de nuit, ton sur ton.
    const inner = pinPath(r - 15, tipY - 14);
    const proj = (x, y) => ({ lon: -18 + (x - cx) * 0.72, lat: 30 - (y - cy) * 0.72, dz: 1 });
    const mm = landMap(proj, cx - r, cy - r, cx + r, tipY);
    const f = getFields();
    Pr.pillow(L, inner, { base: 0.36, lift: 0.04, radius: 10, kind: 'glass', rough: 0.3,
      color: (x, y, t) => {
        const i = y * SIZE + x; const ld = mm.land[i];
        let c = mix([34, 32, 100], [12, 12, 48], clamp01((y - 60) / 400));
        c = mix(c, [74, 48, 120], smooth(0.5, 0.8, sample(f.low, x * 0.9 + 20, y * 0.9 + 20)) * 0.3);
        const landC = mix([66, 62, 140], [92, 80, 160], smooth(0.5, 0.95, mm.wide[i]));
        c = mix(c, landC, ld * 0.9);
        return shade(c, (0.84 + 0.2 * t) * (0.93 + 0.12 * sample(f.mid, x * 0.95, y * 0.95)));
      },
      extra: (x, y, t, px) => { px.h += 0.014 * mm.soft[y * SIZE + x]; } });
    // Méridiens gravés.
    for (let k = -3; k <= 3; k += 1) L.engrave((ctx) => { ctx.save(); inner(ctx); ctx.clip(); ctx.beginPath(); ctx.moveTo(cx + k * 42, 0); ctx.lineTo(cx + k * 42, SIZE); ctx.restore(); }, 1, 0.08, { albedo: 'rgba(200,170,110,0.35)' });
    for (let k = -3; k <= 4; k += 1) L.engrave((ctx) => { ctx.save(); inner(ctx); ctx.clip(); ctx.beginPath(); ctx.moveTo(0, cy + k * 42); ctx.lineTo(SIZE, cy + k * 42); ctx.restore(); }, 1, 0.08, { albedo: 'rgba(200,170,110,0.35)' });
    // La lune et ses étoiles.
    glow(L, cx - 8, cy, 120, 'rgba(255,200,110,0.12)');
    goldCrescent(L, cx - 10, cy + 4, 92, cx + 30, cy - 24, 80, 0.46, { lift: 0.16 });
    goldStar(L, cx + 52, cy - 6, 24, 0.48, { rot: 0.12 });
    goldStar(L, cx + 20, cy + 54, 12, 0.48, { rot: -0.2 });
    sparkle(L, cx + 88, cy - 58, 10, 0.46);
    sparkle(L, cx - 30, cy + 150, 7, 0.44);
    scatterStars(L, (x, y) => Math.hypot(x - cx, y - cy) < r - 22 && Math.hypot(x - (cx - 10), y - (cy + 4)) > 100, 16, 4, 0.42, 1.3);
    return {};
  }

  /* ======================================================================
     3 · CONSTELLATIONS — les continents dessinés en étoiles sur un ciel de nuit.
     ====================================================================== */
  function constellations(L) {
    const cx = 256, cy = 256, R = 222;
    nightLacquer(L, circle(R, cx, cy), 0.3, { top: [28, 30, 96], bottom: [10, 10, 40], radius: 26 });
    const g = { cx: 246, cy: 270, r: 190, lon0: -32, lat0: 24 };
    const m = landMap(ortho(g), g.cx - g.r, g.cy - g.r, g.cx + g.r, g.cy + g.r);
    // Sphère suggérée : contour pointillé et deux méridiens.
    L.stroke(circle(g.r, g.cx, g.cy), 1.2, { albedo: '#c8a860', height: 0.38, kind: 'glass', rough: 0.3, dash: [2, 5], emissive: 'rgba(220,190,120,0.25)' });
    const r = rng(21); const stars = []; const isLand = (x, y) => { const i = (y | 0) * SIZE + (x | 0); return m.geo[i] && m.land[i] > 0.5; };
    for (let y = g.cy - g.r; y < g.cy + g.r; y += 5) for (let x = g.cx - g.r; x < g.cx + g.r; x += 5) {
      const jx = x + (r() - 0.5) * 4, jy = y + (r() - 0.5) * 4; if (!isLand(jx, jy)) continue;
      const coast = !isLand(jx + 6, jy) || !isLand(jx - 6, jy) || !isLand(jx, jy + 6) || !isLand(jx, jy - 6);
      const dz = m.geo[(jy | 0) * SIZE + (jx | 0)].dz;
      if (!coast && r() > 0.2) continue;
      if (coast && r() > 0.75) continue;
      stars.push([jx, jy, coast, dz]);
    }
    const big = [];
    for (const [x, y, coast, dz] of stars) {
      const s = (coast ? 1.1 : 0.8) + r() * 0.9; const a = (0.45 + 0.5 * dz) * (coast ? 1 : 0.7);
      if (r() < 0.045 && dz > 0.3 && !big.some(([bx, by]) => Math.hypot(bx - x, by - y) < 34)) { big.push([x, y]); continue; }
      L.dome(x, y, s * 0.75, { albedo: '#f6e8c4', base: 0.4, peak: 0.42, kind: 'glass', rough: 0.2, emissive: `rgba(255,232,180,${a})` });
    }
    // Lignes de constellation entre étoiles brillantes voisines.
    const used = new Set();
    for (let k = 0; k < big.length; k += 1) {
      let best = -1, bd = 1e9;
      for (let j = 0; j < big.length; j += 1) { if (j === k) continue; const d = Math.hypot(big[k][0] - big[j][0], big[k][1] - big[j][1]); if (d < bd && !used.has(j + ',' + k)) { bd = d; best = j; } }
      if (best >= 0 && bd < 80) { used.add(k + ',' + best); L.stroke(poly([big[k], big[best]], false), 1.1, { albedo: '#d8b468', height: 0.41, kind: 'glass', rough: 0.3, emissive: 'rgba(230,190,110,0.35)' }); }
    }
    for (const [x, y] of big) { sparkle(L, x, y, 7 + r() * 4, 0.44); glow(L, x, y, 16, 'rgba(255,220,150,0.25)'); }
    // La lune déborde du cadre.
    goldRing(L, cx, cy, R + 4, 9);
    glow(L, 396, 120, 90, 'rgba(255,200,110,0.12)');
    // Lumière cendrée : le reste du disque lunaire, sombre, garde la silhouette pleine.
    nightLacquer(L, circle(57, 396, 120), 0.5, { top: [44, 40, 104], bottom: [20, 18, 62], cy: 120, span: 110, radius: 10, lift: 0.08 });
    L.torus(396, 120, 57, 57, 0, 3 / 57, { albedo: '#8a6a34', base: 0.56, peak: 0.62, ...GOLD });
    goldCrescent(L, 396, 120, 54, 418, 104, 46, 0.62, { lift: 0.16 });
    return {};
  }

  /* ======================================================================
     4 · LA TERRE ENDORMIE — la paupière de nuit se ferme sur le globe ;
     les cils sont des fils d'or au bout desquels pendent des étoiles.
     ====================================================================== */
  function sleepingEarth(L) {
    const cx = 256, cy = 260, R = 214;
    const lidY = 196, lidLow = 286; // bord de la paupière : de (cx ± R', lidY) jusqu'à lidLow au centre
    const half = Math.sqrt(R * R - (lidY - cy) ** 2);
    const A = [cx - half, lidY], B = [cx + half, lidY], Q = [cx, 2 * lidLow - lidY];
    const lidPt = (t) => { const u = 1 - t; return [u * u * A[0] + 2 * u * t * Q[0] + t * t * B[0], u * u * A[1] + 2 * u * t * Q[1] + t * t * B[1]]; };
    const lidNormal = (t) => { const dx = 2 * (1 - t) * (Q[0] - A[0]) + 2 * t * (B[0] - Q[0]), dy = 2 * (1 - t) * (Q[1] - A[1]) + 2 * t * (B[1] - Q[1]); const l = Math.hypot(dx, dy); return [-dy / l, dx / l]; };
    const lidCurveY = (x) => { const t = clamp01((x - A[0]) / (B[0] - A[0])); return lidPt(t)[1]; };
    const belowLid = (x, y) => y > lidCurveY(x);
    globe(L, { cx, cy, r: R, lon0: -22, lat0: 4, base: 0.3, lift: 0.16, clip: (x, y) => y > lidCurveY(x) - 6, look: (p) => {
      const d = dayLook(p, [256, 380], 170);
      const shadowFromLid = smooth(0, 40, p.y - lidCurveY(p.x));
      return { rgb: shade(d.rgb, 0.55 + 0.45 * shadowFromLid), e: [30 * d.warm, 22 * d.warm, 10 * d.warm] };
    } });
    // Paupière : laque indigo étoilée.
    const lid = (ctx) => { ctx.beginPath(); ctx.arc(cx, cy, R, 0, TAU); ctx.clip(); ctx.beginPath(); ctx.moveTo(A[0], A[1]); ctx.quadraticCurveTo(Q[0], Q[1], B[0], B[1]); ctx.lineTo(B[0] + 40, lidY); ctx.lineTo(B[0] + 40, 0); ctx.lineTo(A[0] - 40, 0); ctx.lineTo(A[0] - 40, lidY); ctx.closePath(); };
    nightLacquer(L, lid, 0.4, { top: [16, 16, 60], bottom: [52, 36, 110], cy: 150, span: 260, radius: 30, lift: 0.1 });
    // Pli de la paupière.
    L.engrave((ctx) => { ctx.beginPath(); ctx.moveTo(A[0] + 40, A[1] - 30); ctx.quadraticCurveTo(Q[0], Q[1] - 58, B[0] - 40, B[1] - 30); }, 3, 0.16, { albedo: '#6a58a4' });
    scatterStars(L, (x, y) => Math.hypot(x - cx, y - cy) < R - 18 && y < lidCurveY(x) - 30 && y > 70, 26, 9, 0.52, 1.6);
    sparkle(L, 186, 104, 11, 0.56); sparkle(L, 330, 86, 8, 0.56);
    // Bord de la paupière et cils.
    L.tube((ctx) => { ctx.beginPath(); ctx.moveTo(A[0], A[1]); ctx.quadraticCurveTo(Q[0], Q[1], B[0], B[1]); }, 13, { albedo: '#c8a04a', base: 0.5, peak: 0.66, ...GOLD, rough: 0.3 });
    const lashes = [0.16, 0.27, 0.38, 0.5, 0.62, 0.73, 0.84];
    lashes.forEach((t, k) => {
      const [x, y] = lidPt(t); const [nx, ny] = lidNormal(t); const dir = ny < 0 ? [-nx, -ny] : [nx, ny];
      const len = 52 + 46 * Math.sin(Math.PI * t); const bend = (t - 0.5) * 18;
      const end = [x + dir[0] * len + bend, y + dir[1] * len];
      const mid = [x + dir[0] * len * 0.55 + bend * 0.2, y + dir[1] * len * 0.55];
      L.taper([[x, y], mid, end], [5.2, 2.2], { albedo: '#b8923e', base: 0.5, peak: 0.56, ...GOLD });
      const sr = k === 3 ? 22 : 12 + 7 * Math.sin(Math.PI * t);
      glow(L, end[0], end[1] + sr * 0.8, sr * 2.4, 'rgba(255,196,96,0.2)');
      goldStar(L, end[0], end[1] + sr * 0.85, sr, 0.56, { rot: (t - 0.5) * 0.5 });
    });
    goldRing(L, cx, cy, R + 4, 10);
    return { lights: [{ dir: [-0.45, -0.62, 0.64], color: [1.45, 1.36, 1.2] }, { dir: [0.7, 0.45, 0.5], color: [0.18, 0.2, 0.34], shadow: false }, { pos: [256, 400, 70], radius: 200, color: [0.2, 0.14, 0.06] }] };
  }

  /* ======================================================================
     5 · ASTROLABE DES SONGES — rose des vents d'or, globe au cœur,
     la lune en berceau au sommet : un instrument pour naviguer dans ses nuits.
     ====================================================================== */
  function astrolabe(L) {
    const cx = 256, cy = 274, R = 214, Ri = 184;
    // Lune-berceau au sommet (dessinée d'abord : l'anneau passe devant sa base).
    goldCrescent(L, cx, 44, 44, cx, 18, 40, 0.34, { lift: 0.18, radius: 10 });
    goldStar(L, cx, 30, 17, 0.4, {});
    // Anneau gradué.
    metal(L, (ctx) => { ctx.beginPath(); ctx.arc(cx, cy, R, 0, TAU); ctx.arc(cx, cy, Ri, 0, TAU, true); }, 0.36, '#c09a48', GOLD, { radius: 9, lift: 0.14, rule: 'evenodd' });
    for (let k = 0; k < 72; k += 1) {
      const a = (k / 72) * TAU; const long = k % 6 === 0; const r0 = Ri + 4, r1 = long ? R - 8 : Ri + 13;
      L.engrave(poly([[cx + Math.cos(a) * r0, cy + Math.sin(a) * r0], [cx + Math.cos(a) * r1, cy + Math.sin(a) * r1]], false), long ? 2 : 1.2, 0.22);
    }
    for (let k = 0; k < 4; k += 1) { const a = (k / 4) * TAU + Math.PI / 4; L.dome(cx + Math.cos(a) * (R - 15), cy + Math.sin(a) * (R - 15), 5, { albedo: '#e8d6a8', base: 0.5, peak: 0.6, kind: 'glass', rough: 0.15 }); }
    // Champ de nuit.
    nightLacquer(L, circle(Ri, cx, cy), 0.3, { top: [28, 28, 92], bottom: [12, 12, 44], cy, span: 200, radius: 12, lift: 0.04 });
    scatterStars(L, (x, y) => Math.hypot(x - cx, y - cy) < Ri - 8, 40, 31, 0.34, 1.2);
    L.stroke(circle(150, cx, cy), 1.2, { albedo: '#b8923e', height: 0.36, ...GOLD, dash: [2, 6] });
    // Rose des vents : chaque branche en deux facettes, claire et sombre.
    const branch = (a, len, w, z) => {
      const tip = [cx + Math.cos(a) * len, cy + Math.sin(a) * len];
      const l = [cx + Math.cos(a - Math.PI / 2) * w, cy + Math.sin(a - Math.PI / 2) * w];
      const r = [cx + Math.cos(a + Math.PI / 2) * w, cy + Math.sin(a + Math.PI / 2) * w];
      metal(L, poly([[cx, cy], l, tip]), z, '#f0cc78', GOLD, { radius: 3, lift: 0.06 });
      metal(L, poly([[cx, cy], tip, r]), z, '#8a6226', BRASS, { radius: 3, lift: 0.06 });
    };
    for (let k = 0; k < 4; k += 1) branch((k / 4) * TAU + Math.PI / 4, 128, 20, 0.4);
    for (let k = 0; k < 4; k += 1) branch((k / 4) * TAU - Math.PI / 2, 178, 26, 0.46);
    // Globe au centre.
    globe(L, { cx, cy, r: 82, lon0: -30, lat0: 22, base: 0.54, lift: 0.12, landLift: 0.02, look: (p) => {
      const d = dayLook(p, [cx - 10, cy - 14], 70); const grat = graticuleAmount(p, 30, 0.7) * 0.25;
      return { rgb: mix(d.rgb, [220, 190, 120], grat), e: [26 * d.warm, 18 * d.warm, 8 * d.warm] };
    } });
    goldRing(L, cx, cy, 86, 7, 0.56);
    return {};
  }

  const CONCEPTS = [
    { id: 'nuit-sur-le-monde', name: '1 · Nuit sur le monde', draw: nightSide, note: 'La Terre est la lune : un croissant de jour, la nuit semée de lumières de rêves et de trajets.' },
    { id: 'epingle-de-lune', name: '2 · Épingle de lune', draw: moonPin, note: 'Le repère de carte, tête en croissant d’or ; la carte du monde de nuit, ton sur ton.' },
    { id: 'constellations', name: '3 · Constellations', draw: constellations, note: 'Les continents tracés en étoiles ; la lune déborde du cadre.' },
    { id: 'terre-endormie', name: '4 · La Terre endormie', draw: sleepingEarth, note: 'Une paupière de nuit se ferme sur le globe ; les cils sont tes fils d’étoiles.' },
    { id: 'astrolabe', name: '5 · Astrolabe des songes', draw: astrolabe, note: 'Instrument de navigation nocturne : rose des vents, globe au cœur, lune-berceau.' },
  ];

  function renderConcept(id, opts = {}) {
    const c = CONCEPTS.find((k) => k.id === id);
    const L = createLayers(); const spec = c.draw(L) || {};
    const lights = spec.lights || [{ dir: [-0.45, -0.62, 0.64], color: [1.45, 1.36, 1.2] }, { dir: [0.7, 0.45, 0.5], color: [0.18, 0.2, 0.34], shadow: false }];
    const out = render(L, { seed: 7, lights, room: [0.26, 0.24, 0.26], inside: () => false, sheen: 0.5, lichen: 0, wear: 0.1, grain: 0.015, saturation: 0.96, tint: [1, 0.99, 0.97], dropShadow: 0, glint: 0.3, ...opts });
    // Détourage net : rien hors de la silhouette (les halos ne bavent pas sur le fond transparent).
    const ctx = out.getContext('2d'); ctx.save(); ctx.globalCompositeOperation = 'destination-in'; ctx.drawImage(L.A, 0, 0); ctx.restore();
    return out;
  }
  root.Logos = { World, CONCEPTS, render: renderConcept, kit: { ortho, landMap, boxBlur, softStar, goldStar, sparkle, goldRing, crescentPath, goldCrescent, nightLacquer, scatterStars, globe, graticuleAmount, dayLook } };
}(window));
