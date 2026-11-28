// Planche de DA Dream Map : node planche-da-dream-map.cjs (avec sharp ; SHARP=chemin/vers/sharp si besoin).
const sharp = require(process.env.SHARP || 'sharp'); const path = require('path');
const R = path.resolve(__dirname, '..'), U = R + '/icones/ui/', W = 1600, H = 1240;
const T = (x, y, s, t, c = '#f1e4cc', w = 400, extra = '') => `<text x="${x}" y="${y}" font-family="FreeSerif" font-size="${s}" font-weight="${w}" fill="${c}" ${extra}>${t}</text>`;
const sw = (x, y, hex, name) => `<rect x="${x}" y="${y}" width="120" height="70" rx="12" fill="${hex}" stroke="#39335c"/>` + T(x, y + 92, 15, name) + T(x, y + 110, 13, hex, '#988ea8');
const ui = [['#090917', 'Nuit'], ['#100e22', 'Panneaux'], ['#1a1733', 'Cartes'], ['#1f1c3f', 'Carte du monde'], ['#39335c', 'Traits'], ['#dc8d4a', 'Abricot'], ['#f1e4cc', 'Crème'], ['#988ea8', 'Texte second.'], ['#e27482', 'Danger']];
const ic = [['#d49a84', 'Or rose'], ['#2c2250', 'Encre indigo'], ['#f6f2fc', 'Nacre'], ['#b29ee6', 'Lavande'], ['#ec9aba', 'Rose'], ['#f6b890', 'Pêche'], ['#8cc4a0', 'Menthe']];
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><defs><linearGradient id="cr" x1="0" x2="1"><stop offset="0" stop-color="#181438"/><stop offset=".33" stop-color="#3a2e70"/><stop offset=".66" stop-color="#8c6096"/><stop offset="1" stop-color="#de9684"/></linearGradient></defs>
<rect width="100%" height="100%" fill="#0d0b1e"/>
${T(470, 92, 16, 'G R I M O I R E', '#988ea8')}${T(468, 150, 58, 'Dream Map — feuille de DA')}
${T(470, 190, 20, 'Une nuit douce, au crépuscule pastel, précieuse sans être lourde, et mignonne.', '#cdbfe0', 400, 'font-style="italic"')}
${T(470, 250, 22, 'Interface')}${ui.map(([h, n], k) => sw(470 + k * 124, 266, h, n)).join('')}
${T(470, 430, 22, 'Icônes')}${ic.map(([h, n], k) => sw(470 + k * 124, 446, h, n)).join('')}
${T(1340, 430, 22, 'Émail crépuscule')}<rect x="1340" y="446" width="220" height="70" rx="12" fill="url(#cr)"/>
${T(60, 640, 22, 'Kit d’icônes (or rose, émail crépuscule, nacre)')}
${T(60, 900, 22, 'Échelles')}${T(60, 924, 14, 'clarté 1→5 · qualité 1→5 · énergie 1→5 · lucidité 0→5', '#988ea8')}
${T(60, 1110, 22, 'Moments · météo · humeur')}
${T(60, 1220, 14, 'Règles : une idée par icône · jamais sombre sur sombre · pas de textures · version « -encre » sur l’abricot · échelles par couleur ET élément · rester doux et mignon. Détails : projets/dream-map/DA.md', '#988ea8')}
</svg>`;
(async () => {
  const c = [{ input: Buffer.from(svg), left: 0, top: 0 }];
  c.push({ input: await sharp(R + '/icones/logo/final/dream-map-logo-512.png').resize(360).toBuffer(), left: 60, top: 40 });
  const row = async (ids, y, s, x0 = 60, gap = 12) => { for (let k = 0; k < ids.length; k++) c.push({ input: await sharp(U + ids[k] + '.png').resize(s).toBuffer(), left: x0 + k * (s + gap), top: y }); };
  await row(['ajouter', 'nouveau-reve-b', 'carte', 'journal', 'statistiques', 'sommeil', 'micro', 'reglages-sans-fond', 'boussole-sans-fond', 'epingle', 'lune-crepuscule', 'micro-bouton', 'retirer', 'coche', 'completer', 'modifier', 'nouvelle-version'], 660, 80, 60, 10);
  await row(['clarte-1', 'clarte-3', 'clarte-5', 'qualite-1', 'qualite-3', 'qualite-5', 'energie-1', 'energie-3', 'energie-5', 'lucidite-b-0', 'lucidite-b-3', 'lucidite-b-5'], 940, 110, 60, 14);
  await row(['moment-aube', 'moment-journee', 'moment-crepuscule', 'moment-nuit', 'meteo-soleil', 'meteo-pluie', 'meteo-orage', 'meteo-arc-en-ciel'], 1126, 70, 60, 10);
  const em = ['joie', 'amour', 'tristesse', 'peur', 'colere', 'fou-rire', 'gene', 'cool'];
  for (let k = 0; k < em.length; k++) c.push({ input: await sharp(R + '/icones/humeur-fluent/desature/' + em[k] + '.png').resize(70).toBuffer(), left: 870 + k * 80, top: 1126 });
  await sharp({ create: { width: W, height: H, channels: 4, background: '#0d0b1e' } }).composite(c).png().toFile(R + '/planches/dream-map-da.png');
  console.log('ok');
})();
