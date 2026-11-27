// usage (node, avec world-atlas@2, d3-geo@3, topojson-client@3, sharp) : node gen-world-mask.mjs world-mask.js 2048
// Masque des terres en équirectangulaire (2048 × 1024), encodé en PNG base64 dans un .js.
import fs from 'node:fs';
import sharp from 'sharp';
import { geoEquirectangular, geoPath } from 'd3-geo';
import { feature } from 'topojson-client';
const [,, out, W = '2048'] = process.argv; const w = +W, h = w / 2;
const topo = JSON.parse(fs.readFileSync('node_modules/world-atlas/land-50m.json'));
const land = feature(topo, topo.objects.land);
const proj = geoEquirectangular().scale(w / (2 * Math.PI)).translate([w / 2, h / 2]).precision(0.1);
const d = geoPath(proj).digits(2)(land);
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><rect width="100%" height="100%" fill="#000"/><path d="${d}" fill="#fff"/></svg>`;
const png = await sharp(Buffer.from(svg)).greyscale().png({ compressionLevel: 9, palette: true, colours: 16 }).toBuffer();
fs.writeFileSync(out, `// Terres émergées (Natural Earth 50m), équirectangulaire ${w} × ${h}, généré par gen-world-mask.mjs.\nwindow.WORLD_MASK = { w: ${w}, h: ${h}, src: 'data:image/png;base64,${png.toString('base64')}' };\n`);
console.log(out, png.length);
