const sharp = require(process.env.SHARP); const fs = require('fs');
const [,, src, outDir] = process.argv;
const IDS = ['colere','degout','pleurs','peur','soupir','tristesse','ennui','agacement','gene','ironie','gloussement','tendresse','amour','cool','emerveille','joie','fou-rire','sourire'];
// Joues (fractions de l'image) : [x, y] gauche et droite.
const CHEEK = { default: [[0.27, 0.63], [0.73, 0.63]], ironie: [[0.27, 0.37], [0.73, 0.37]], gene: [[0.26, 0.6], [0.72, 0.6]], 'fou-rire': [[0.22, 0.47], [0.62, 0.86]], cool: [[0.25, 0.66], [0.75, 0.66]], pleurs: [[0.2, 0.62], [0.8, 0.62]] };
const rgb2hsl = (r, g, b) => { r /= 255; g /= 255; b /= 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2; let h = 0, s = 0; if (mx !== mn) { const d = mx - mn; s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn); h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h *= 60; } return [h, s, l]; };
const hsl2rgb = (h, s, l) => { h = ((h % 360) + 360) % 360 / 360; const f = (p, q, t) => { t = (t + 1) % 1; return t < 1 / 6 ? p + (q - p) * 6 * t : t < 1 / 2 ? q : t < 2 / 3 ? p + (q - p) * (2 / 3 - t) * 6 : p; }; if (!s) return [l * 255, l * 255, l * 255]; const q = l < 0.5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q; return [f(p, q, h + 1 / 3) * 255, f(p, q, h) * 255, f(p, q, h - 1 / 3) * 255]; };
const lerpH = (a, b, t) => { let d = ((b - a + 540) % 360) - 180; return a + d * t; };
const WAYS = {
  crepuscule: (y) => [lerpH(20, 262, Math.min(1, Math.max(0, (y - 0.12) / 0.8))), 0.55],
};
(async () => {
  for (const [way, tgt] of Object.entries(WAYS)) {
    fs.mkdirSync(`${outDir}/${way}`, { recursive: true });
    for (const id of IDS) {
      const { data, info } = await sharp(`${src}/${id}.png`).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
      const W = info.width, H = info.height; const cheeks = CHEEK[id] || CHEEK.default;
      // Cœurs : grandes zones rouges connexes, un peu élargies, laissées intactes.
      const keep = new Uint8Array(W * H);
      if (id === 'amour' || id === 'emerveille') {
        const core = new Uint8Array(W * H);
        for (let i = 0; i < W * H; i += 1) { if (data[i * 4 + 3] < 128) continue; const [h, s, l] = rgb2hsl(data[i * 4], data[i * 4 + 1], data[i * 4 + 2]); if ((h >= 330 || h < 14) && s > 0.6 && l > 0.3 && l < 0.62) core[i] = 1; }
        const seen = new Uint8Array(W * H);
        for (let i = 0; i < W * H; i += 1) {
          if (!core[i] || seen[i]) continue; const comp = [i]; seen[i] = 1;
          for (let k = 0; k < comp.length; k += 1) { const j = comp[k], x = j % W, y = (j / W) | 0; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue; const n = ny * W + nx; if (core[n] && !seen[n]) { seen[n] = 1; comp.push(n); } } }
          if (comp.length < 300) continue;
          const R2 = 7; for (const j of comp) { const x = j % W, y = (j / W) | 0; for (let dy = -R2; dy <= R2; dy += 1) for (let dx = -R2; dx <= R2; dx += 1) { const nx = x + dx, ny = y + dy; if (nx >= 0 && ny >= 0 && nx < W && ny < H) keep[ny * W + nx] = 1; } }
        }
      }
      for (let y = 0; y < H; y += 1) for (let x = 0; x < W; x += 1) {
        const q = (y * W + x) * 4; if (!data[q + 3]) continue;
        const [h, s, l] = rgb2hsl(data[q], data[q + 1], data[q + 2]);
        // Les rouges (cœurs, visage de la colère) gardent leur couleur d'origine.
        const red = (h >= 330 || h < 14) && s > 0.4;
        // Seuls les cœurs gardent leur rouge ; les larmes gardent leur bleu.
        if (keep[y * W + x] && (h >= 300 || h < 8 || s < 0.2)) continue;
        if ((id === 'pleurs' || id === 'fou-rire') && h >= 185 && h <= 250) continue;
        const skin = ((h >= 14 && h <= 62 && s > 0.35) || red) && l > 0.25;
        if (!skin) {
          // Le reste passe en pastel ; les traits très sombres restent lisibles.
          if (l > 0.24 && l < 0.92 && s > 0.25) { const [r2, g2, b2] = hsl2rgb(h, s * 0.62, l + (0.84 - l) * 0.38); data[q] = r2; data[q + 1] = g2; data[q + 2] = b2; }
          continue;
        }
        let [th, ts] = tgt(y / H);
        let nl = Math.min(0.94, 0.62 + l * 0.32);
        let [r, g, b] = hsl2rgb(th, ts, nl);
        // Joues bien roses.
        let w = 0; for (const [cx, cy] of cheeks) { const dx = (x / W - cx) / 0.12, dy = (y / H - cy) / 0.075; w = Math.max(w, Math.exp(-(dx * dx + dy * dy))); }
        if (w > 0.01) { const k = w * 0.72; const [br, bg, bb] = hsl2rgb(348, 0.88, Math.min(0.8, nl - 0.1)); r += (br - r) * k; g += (bg - g) * k; b += (bb - b) * k; }
        data[q] = r; data[q + 1] = g; data[q + 2] = b;
      }
      await sharp(data, { raw: { width: W, height: H, channels: 4 } }).png().toFile(`${outDir}/${way}/${id}.png`);
    }
  }
  console.log('ok');
})();
