// Régénère export/notebook/sceau/ (le sceau d'un livre, pour l'app Note Book) depuis le moteur d'encre.
// Le sceau dépend du contenu du livre : il ne peut pas être pré-dessiné. On en extrait donc le code,
// sans dépendance, en deux saveurs : sceau.js (balise <script> ou require) et sceau.mjs (import).
// Usage : node moteur/export-sceau.cjs   (aussi appelé à la fin de export-notebook.cjs)
const fs = require('fs');
const path = require('path');

const source = fs.readFileSync(path.join(__dirname, 'encre.js'), 'utf8');

/* une fonction du moteur, recopiée telle quelle (de « function nom( » jusqu'à son accolade fermante) */
function fonction(nom) {
  const debut = source.indexOf('  function ' + nom + '(');
  if (debut < 0) throw new Error('fonction introuvable : ' + nom);
  let i = source.indexOf('{', debut), n = 0;
  for (; i < source.length; i++) { if (source[i] === '{') n++; else if (source[i] === '}' && --n === 0) break; }
  return source.slice(debut, i + 1);
}
/* une ligne « var nom = … ; » du moteur */
function variable(nom) {
  const m = source.match(new RegExp('^  var ' + nom + ' = .*;$', 'm'));
  if (!m) throw new Error('variable introuvable : ' + nom);
  return m[0];
}

const corps = [
  variable('TAU'), variable('OPQ'), variable('angDiff'),
  fonction('hash'), fonction('rng'), fonction('noise1'), fonction('f1'), fonction('curve'), fonction('polyD'), fonction('handLine'),
  fonction('sceauLivre'), fonction('sceauRayon')
].join('\n');

const api = `
  /* La plume : elle reçoit les tracés du sceau et les écrit en SVG, à la couleur courante (currentColor). */
  function Plume() { this.items = []; }
  Plume.prototype.s = function (d, w, op) { this.items.push('<path d="' + d + '" fill="none" stroke="currentColor" stroke-width="' + w + '" opacity="' + op + '" stroke-linecap="round" stroke-linejoin="round"/>'); };
  Plume.prototype.f = function (d, op) { this.items.push('<path d="' + d + '" fill="currentColor" opacity="' + (op == null ? 1 : op) + '"/>'); };

  /* sceau(livre, { tirage }) → { svg, taille }
     livre = { chapitres: [chapitre] } ; chapitre = { pages: [page], sous: [chapitre] } ;
     page = { postits: [{ largeur: 1 | 2 | 3 }] }   (ou { postits: n, largeurs: [1, 2, …] })
     tirage : le numéro de tirage du livre (un entier, fixé à sa création).
     taille : la largeur et la hauteur du SVG, en pixels CSS. Le sceau s'affiche à cette taille, jamais mis à l'échelle. */
  function sceau(livre, o) {
    o = o || {};
    var R = Math.ceil(sceauRayon(livre)) + 8, p = new Plume();
    sceauLivre(p, livre, { cx: R, cy: R, seed: o.tirage == null ? 1 : o.tirage });
    return {
      taille: 2 * R,
      svg: '<svg xmlns="http://www.w3.org/2000/svg" width="' + 2 * R + '" height="' + 2 * R + '" viewBox="0 0 ' + 2 * R + ' ' + 2 * R + '" aria-hidden="true">' + p.items.join('') + '</svg>'
    };
  }

  /* dessiner(canvas, livre, { tirage, couleur }) → taille
     La même chose dans un <canvas> : plus léger pour la page quand la bibliothèque a beaucoup de livres.
     couleur : par défaut la couleur CSS du canvas (mettre « color: var(--encre) » dessus) ;
     à redessiner quand le thème change. */
  function dessiner(canvas, livre, o) {
    o = o || {};
    var R = Math.ceil(sceauRayon(livre)) + 8, T = 2 * R, ratio = (typeof devicePixelRatio === 'number' && devicePixelRatio) || 1, traits = [];
    sceauLivre({ s: function (d, w, op) { traits.push([d, w, op]); }, f: function (d, op) { traits.push([d, 0, op == null ? 1 : op]); } }, livre, { cx: R, cy: R, seed: o.tirage == null ? 1 : o.tirage });
    canvas.width = Math.round(T * ratio); canvas.height = Math.round(T * ratio); canvas.style.width = T + 'px'; canvas.style.height = T + 'px';
    var ctx = canvas.getContext('2d'), couleur = o.couleur || getComputedStyle(canvas).color;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0); ctx.clearRect(0, 0, T, T);
    ctx.fillStyle = couleur; ctx.strokeStyle = couleur; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    traits.forEach(function (t) { ctx.globalAlpha = t[2]; var p = new Path2D(t[0]); if (t[1]) { ctx.lineWidth = t[1]; ctx.stroke(p); } else ctx.fill(p); });
    ctx.globalAlpha = 1;
    return T;
  }
`;

const entete = `/* Note Book — le sceau d'un livre (bibliothèque).
   FICHIER GÉNÉRÉ par « node moteur/export-sceau.cjs » depuis moteur/encre.js (dépôt ClaudeIcones) : ne pas retoucher.
   Aucune dépendance. Mode d'emploi : export/notebook/LISEZ-MOI.md, section « Le sceau d'un livre ». */
`;

const dossier = path.join(__dirname, '..', 'export', 'notebook', 'sceau');
fs.mkdirSync(dossier, { recursive: true });
fs.writeFileSync(path.join(dossier, 'sceau.js'), entete +
  "(function (racine) {\n  'use strict';\n" + corps + '\n' + api +
  "  var NoteBookSceau = { sceau: sceau, dessiner: dessiner, rayon: sceauRayon };\n" +
  "  if (typeof module === 'object' && module.exports) module.exports = NoteBookSceau; else racine.NoteBookSceau = NoteBookSceau;\n" +
  "})(typeof globalThis !== 'undefined' ? globalThis : this);\n");
fs.writeFileSync(path.join(dossier, 'sceau.mjs'), entete + corps + '\n' + api + '\nexport { sceau, dessiner, sceauRayon as rayon };\n');
console.log('sceau.js et sceau.mjs écrits dans ' + dossier);
