// usage (node, avec world-atlas@2, d3-geo@3, topojson-client@3) : node gen-logo-geo.mjs logo-geo.js 38 -34 1.05
// Arguments : fichier de sortie, longitude et latitude (rotation d3), zoom du globe, résolution (50m).
import fs from 'node:fs';
import { geoOrthographic, geoPath, geoGraticule } from 'd3-geo';
import { feature } from 'topojson-client';
const [,, out, lon = "38", lat = "-34", zoom = "1.05", res = "50m"] = process.argv;
const topo = JSON.parse(fs.readFileSync(`node_modules/world-atlas/land-${res}.json`));
const land = feature(topo, topo.objects.land);
// Géométrie du logo dans le canevas 512 : disque extérieur (lune) et disque du globe.
const G = { R: 230, cx: 256, cy: 256, gx: 333, gy: 250, gr: 218 };
const proj = geoOrthographic().rotate([+lon, +lat]).translate([G.gx, G.gy]).scale(G.gr * +zoom).clipAngle(90).precision(0.3);
const path = geoPath(proj).digits(1);
const grat = geoGraticule().step([30, 30]).precision(2)();
const src = `// Logo — continents en projection orthographique (Natural Earth ${res} via world-atlas), générés par gen-logo-geo.mjs.\nwindow.LogoGeo = ${JSON.stringify({ ...G, rotate: [+lon, +lat], land: path(land), graticule: path(grat) })};\n`;
fs.writeFileSync(out, src);
console.log(out, src.length);
