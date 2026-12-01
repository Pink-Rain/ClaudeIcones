const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const { S, E } = require('./sceaux.cjs');
const OUT = process.argv[2]; fs.rmSync(OUT, { recursive: true, force: true });
const mk = (p) => fs.mkdirSync(path.join(OUT, p), { recursive: true });
const TH = { nuit: E.THEMES.nuit, papier: E.THEMES.papier };
const SD = 11, MOTIF = process.argv[3] || 'sceau';
/* dessin du sceau en SVG : demi-côté de la vue, couleurs, version (grand ou petit) */
/* le motif : le sceau gradué, ou la pile de post-it (plus petite dans un rond ou dans la zone sûre d'Android) */
const dessiner = (pen, petit, cadre) => {
  if (MOTIF === 'pile') {
    if (petit) return pen.at('scale(' + (cadre === 'carre' ? .92 : .8) + ')', () => S.pile_petit(pen, SD));
    const k = cadre === 'carre' ? 1 : .84;
    return pen.at('scale(' + k + ')', () => E.pilePostit(pen, { S: 150, seed: SD }));
  }
  return (petit ? S.r_gradue_petit : S.r_gradue)(pen, SD);
};
const sceau = (demi, th, petit, fond, cadre) => {
  const t = typeof th === 'string' ? TH[th] : th;
  cadre = cadre || (fond && fond.indexOf('<circle') === 0 ? 'rond' : fond ? 'carre' : 'rond');
  let svg = E.svg((pen) => dessiner(pen, petit, cadre), { x: -demi, y: -demi, w: demi * 2, h: demi * 2, theme: t });
  if (fond) svg = svg.replace(/(<svg[^>]*>)/, '$1' + fond);
  return svg;
};
const disque = (c) => `<circle cx="0" cy="0" r="63.5" fill="${c}"/>`;
const carre = (c, demi) => `<rect x="${-demi}" y="${-demi}" width="${demi * 2}" height="${demi * 2}" fill="${c}"/>`;
const arrondi = (c, demi) => `<rect x="${-demi}" y="${-demi}" width="${demi * 2}" height="${demi * 2}" rx="${demi * .44}" fill="${c}"/>`;
(async () => {
  const b = await chromium.launch(), p = await b.newPage();
  const png = async (svg, taille, fichier) => {
    await p.setViewportSize({ width: taille, height: taille });
    await p.setContent(`<html><body style="margin:0;background:transparent">${svg.replace(/width="[^"]*" height="[^"]*"/, `width="${taille}" height="${taille}"`)}</body></html>`);
    const f = path.join(OUT, fichier); fs.mkdirSync(path.dirname(f), { recursive: true });
    await p.screenshot({ path: f, omitBackground: true, clip: { x: 0, y: 0, width: taille, height: taille } });
    return fs.readFileSync(f);
  };
  for (const th of ['nuit', 'papier']) {
    const T = TH[th], dossier = th === 'nuit' ? '' : 'variante-papier/';
    /* — sources SVG — */
    mk(dossier + 'sources');
    fs.writeFileSync(path.join(OUT, dossier + 'sources/sceau-rond.svg'), sceau(64, th, false, disque(T.paper)));
    fs.writeFileSync(path.join(OUT, dossier + 'sources/sceau-rond-petit.svg'), sceau(64, th, true, disque(T.paper)));
    fs.writeFileSync(path.join(OUT, dossier + 'sources/sceau-carre.svg'), sceau(66, th, false, carre(T.paper, 66)));
    fs.writeFileSync(path.join(OUT, dossier + 'sources/sceau-seul-transparent.svg'), sceau(62, th, false));
    /* — PC : rond, .ico multi-tailles + PNG — */
    const tailles = [16, 20, 24, 32, 40, 48, 64, 96, 128, 256], images = [];
    for (const t of tailles) images.push([t, await png(sceau(64, th, t <= (MOTIF === 'pile' ? 48 : 32), disque(T.paper)), t, dossier + `pc/png/icone-${t}.png`)]);
    for (const t of [512, 1024]) await png(sceau(64, th, false, disque(T.paper)), t, dossier + `pc/png/icone-${t}.png`);
    /* l'ICO : des images PNG dans un conteneur ICO */
    const n = images.length, tete = Buffer.alloc(6 + 16 * n); tete.writeUInt16LE(0, 0); tete.writeUInt16LE(1, 2); tete.writeUInt16LE(n, 4);
    let off = 6 + 16 * n;
    images.forEach(([t, buf], i) => { const e = 6 + 16 * i; tete.writeUInt8(t >= 256 ? 0 : t, e); tete.writeUInt8(t >= 256 ? 0 : t, e + 1); tete.writeUInt8(0, e + 2); tete.writeUInt8(0, e + 3); tete.writeUInt16LE(1, e + 4); tete.writeUInt16LE(32, e + 6); tete.writeUInt32LE(buf.length, e + 8); tete.writeUInt32LE(off, e + 12); off += buf.length; });
    fs.writeFileSync(path.join(OUT, dossier + 'pc/icone.ico'), Buffer.concat([tete, ...images.map((x) => x[1])]));
    /* — Android — */
    const dens = { mdpi: 1, hdpi: 1.5, xhdpi: 2, xxhdpi: 3, xxxhdpi: 4 };
    /* adaptative : 108 dp, le dessin tient dans le cercle de sécurité de 66 dp (anneau gradué ≈ 61 → vue de ±100) */
    for (const [d, k] of Object.entries(dens)) {
      await png(sceau(100, th, false), 108 * k, dossier + `android/res/mipmap-${d}/ic_launcher_foreground.png`);
      await png(sceau(100, { ink: '#ffffff', paper: 'rgba(0,0,0,0)' }, false), 108 * k, dossier + `android/res/mipmap-${d}/ic_launcher_monochrome.png`);
      await png(sceau(66, th, 48 * k <= 48, arrondi(T.paper, 66)), 48 * k, dossier + `android/res/mipmap-${d}/ic_launcher.png`);
      await png(sceau(64, th, 48 * k <= 48, disque(T.paper)), 48 * k, dossier + `android/res/mipmap-${d}/ic_launcher_round.png`);
    }
    mk(dossier + 'android/res/mipmap-anydpi-v26'); mk(dossier + 'android/res/values');
    const xml = `<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@color/ic_launcher_background"/>
    <foreground android:drawable="@mipmap/ic_launcher_foreground"/>
    <monochrome android:drawable="@mipmap/ic_launcher_monochrome"/>
</adaptive-icon>
`;
    fs.writeFileSync(path.join(OUT, dossier + 'android/res/mipmap-anydpi-v26/ic_launcher.xml'), xml);
    fs.writeFileSync(path.join(OUT, dossier + 'android/res/mipmap-anydpi-v26/ic_launcher_round.xml'), xml);
    fs.writeFileSync(path.join(OUT, dossier + 'android/res/values/ic_launcher_background.xml'), `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <color name="ic_launcher_background">${T.paper}</color>
</resources>
`);
    /* Play Store : 512, carré plein (Google arrondit lui-même) */
    await png(sceau(72, th, false, carre(T.paper, 72)), 512, dossier + 'android/play-store-512.png');
  }
  /* un aperçu de tout */
  await b.close();
})();
