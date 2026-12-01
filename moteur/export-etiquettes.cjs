// Régénère export/notebook/etiquettes/ (les visuels d'étiquettes d'un post-it, pour l'app Note Book) depuis le moteur d'encre :
//  etiquettes.js / etiquettes.mjs : sans dépendance. L'app mesure le texte de ses étiquettes, le module dessine autour
//  et dit où poser chaque chose (tout est tiré du numéro de tirage du post-it).
// Usage : node moteur/export-etiquettes.cjs
const fs = require('fs');
const path = require('path');

const source = fs.readFileSync(path.join(__dirname, 'encre.js'), 'utf8');
function bloc(debut, nom) {
  const i0 = source.indexOf(debut);
  if (i0 < 0) throw new Error('introuvable : ' + nom);
  let i = i0, n = 0, ouvert = false;
  for (; i < source.length; i++) {
    const c = source[i];
    if (c === '{' || c === '[') { n++; ouvert = true; }
    else if (c === '}' || c === ']') { if (--n === 0 && ouvert) break; }
    else if (c === ';' && !ouvert) break;
  }
  let fin = i + 1; if (source[fin] === ';') fin++;
  return source.slice(i0, fin);
}
const fonction = (n) => bloc('\n  function ' + n + '(', n).replace(/^\n/, '  ');
const variable = (n) => { const m = source.match(new RegExp('\\n  var ' + n + ' = ')); if (!m) throw new Error('variable introuvable : ' + n); return bloc(m[0], n).replace(/^\n/, '  '); };
const methode = (n) => bloc('\n  Pen.prototype.' + n + ' = function', 'Pen.' + n).replace(/^\n/, '  ');

const corps = [
  variable('TAU'), variable('DETAIL'), variable('STYLES'), variable('PASS_SEEDS'), variable('Formes'),
  ...['hash', 'rng', 'noise1', 'f1', 'curve', 'polyD', 'handLine', 'handCircle', 'circleD', 'dist', 'polyLen', 'orient', 'mixPt', 'sstep',
    'wobble', 'handPath', 'hatchSegs', 'style', 'ruban', 'attr', 'toSVG', 'Pen'].map(fonction),
  ...['_op', 's', 'f', 'fs', 'dot', 'at', 'layers', 'graine', '_sd', 'gomme', 'trait', 'noeud', 'hachures', 'ruban', 'reserve'].map(methode),
  ...['carreau', 'filetEtiquettes', 'etiquetteEpinglee', 'tamponEncreur', 'etiquettesSuspendues', 'noteSuspendue'].map(fonction)
].join('\n');

const api = `
  var COULEURS = { ink: 'currentColor', paper: 'var(--papier, #fbfbf8)' };
  function enSVG(fn, o) { var pen = new Pen(1); fn(pen); return toSVG(pen.layers(COULEURS, { fusion: 'suite' }), o).replace('<svg ', '<svg style="overflow:visible" '); }
  /* Les décalages de tirage : chaque morceau d'un même post-it tire ses propres nombres, toujours les mêmes. */
  var T = { epingle: 0, haut: 2, bas: 3, note: 7, une: 9, tampon: 50 };

  /* estEmoji(valeur) → vrai si la valeur n'est qu'un emoji (son tampon est rond) */
  function estEmoji(v) { try { return new RegExp('\\\\p{Extended_Pictographic}', 'u').test(v) && Array.from(v).length <= 3; } catch (e) { return false; } }

  /* filet(largeur, tirage, ou) → le SVG du petit trait (largeur × 6) entre une ligne d'étiquettes neutres et le contenu.
     ou : 'haut' (un trait simple, qui part de la droite) ou 'bas' (part de la gauche, un petit bout tiré au bout). */
  function filet(largeur, tirage, ou) {
    var haut = ou === 'haut';
    return enSVG(function (pen) { filetEtiquettes(pen, largeur, tirage + (haut ? T.haut : T.bas), haut ? { aligne: 'droite', simple: true } : { aligne: 'gauche' }); }, { w: largeur, h: 6 });
  }

  /* epingle(texteL, texteH, tirage, marges) → le petit papier épinglé en travers du coin en haut à droite.
     texteL, texteH : la taille mesurée du texte des étiquettes épinglées (posé avec un padding 13 10 8 11).
     marges : le padding du contenu du post-it, { haut: 16, droite: 17 } par défaut.
     Rend { svg, l, h, droite, haut, angle, retrait: { l, h } } : la boîte (l × h) se pose en position absolue,
     right: droite px, top: haut px (négatifs : elle déborde), rotate(angle deg) autour de 50 % 20 % ; le svg dedans à
     left/top -16px. retrait : la place à garder en haut à droite du contenu (un flotteur à droite), pour que le texte s'écarte. */
  function epingle(texteL, texteH, tirage, marges) {
    marges = marges || { haut: 16, droite: 17 };
    var r = rng(tirage + T.epingle), l = Math.max(54, Math.ceil(texteL) + 23), h = Math.ceil(texteH) + 22;
    var angle = (r() - .5) * 9, droite = -(8 + Math.round(r() * 9)), haut = -(10 + Math.round(r() * 8));
    return { l: l, h: h, droite: droite, haut: haut, angle: +angle.toFixed(2),
      retrait: { l: Math.max(0, Math.round(l + droite - marges.droite + 6)), h: Math.max(0, Math.round(haut + h + 4 - marges.haut)) },
      svg: enSVG(function (pen) { etiquetteEpinglee(pen, l, h, tirage + 1); }, { x: -16, y: -16, w: l + 32, h: h + 32 }) };
  }

  /* tailleTampon(valeur, texteL) → { l, h, rond } : un emoji seul → rond de 28 (sans le nom) ;
     sinon un rectangle de 24 de haut, aussi large que le plus long de ses deux textes (nom, valeur) + 13. */
  function tailleTampon(valeur, texteL) { return estEmoji(valeur) ? { l: 28, h: 28, rond: true } : { l: Math.ceil(texteL) + 13, h: 24, rond: false }; }

  /* tampons(tailles, tirage) → la grappe dans le coin en bas à droite. tailles : [{ l, h, rond }] dans l'ordre des étiquettes.
     Le 1er dans le coin, le 2e au-dessus, le 3e à sa gauche, puis en diagonale, encore au-dessus, encore à gauche…
     Rend { l, h, tampons: [{ droite, bas, angle, svg }] } : une boîte l × h posée dans le coin (elle mord un peu sur le
     contour : marge droite -9px, bas -7px) ; chaque tampon en absolu dedans (right, bottom, rotate), son svg à left/top -4px,
     PAR-DESSUS son texte (l'usure du tampon mange un peu les lettres). */
  var CASES = [[0, 0], [0, 1], [1, 0], [1, 1], [0, 2], [2, 0], [2, 1], [1, 2]];
  function tampons(tailles, tirage) {
    var cols = {}, larges = {}, out = tailles.map(function (s, k) {
      var rr = rng(tirage + T.tampon + k * 11), angle = (rr() - .5) * 12, jx = (rr() - .5) * 3, jy = rr() * 2;
      var c = CASES[k % CASES.length][0], li = CASES[k % CASES.length][1], rx = 0;
      for (var q = 0; q < c; q++) rx += (larges[q] || 0) + 2;
      var by = cols[c] || 0;
      cols[c] = by + s.h + 1; if (!li) larges[c] = s.l;
      return { l: s.l, h: s.h, droite: Math.round(rx + jx + (li ? (k % 2 ? 3 : -2) : 0)), bas: Math.round(by + jy), angle: +angle.toFixed(1),
        svg: enSVG(function (pen) { tamponEncreur(pen, s.l, s.h, tirage + T.tampon + 10 + k * 11, { forme: s.rond ? 'rond' : 'rect' }); }, { x: -4, y: -4, w: s.l + 8, h: s.h + 8 }) };
    });
    return { l: Math.max.apply(null, out.map(function (s) { return s.droite + s.l; })), h: Math.max.apply(null, out.map(function (s) { return s.bas + s.h; })), tampons: out };
  }

  /* largeurNote(l, avecUneParUne) → la largeur maximale du TEXTE de la note unique (au-delà, ses étiquettes reviennent à la ligne) */
  function largeurNote(l, avecUne) { return (avecUne ? l * .5 : l * .62) - 24; }
  /* suspendues(l, h, quoi, tirage) → ce qui pend sous le post-it (l × h : sa taille réelle, mesurée).
     quoi : { note: { l, h } ou null — la note unique : texte + 26 de large, 17 + lignes × 17 + 7 de haut ;
              une: [{ l, h }] — chaque étiquette une par une : max(34, texte + 16) de large, 43 de haut ;
              grappe : la largeur de la grappe de tampons s'il y en a (les fils ne percent pas les tampons) }.
     Rend { svg, dessous, note, une } : le svg (trous, fils, papiers) se pose en absolu à left/top -20px du post-it ;
     dessous : la place à laisser sous le post-it. note : { x, y, angle } — sa boîte de texte à left x - l/2, top y,
     rotate(angle) autour de (l/2, 0), padding 17 12 0. une : [{ x, y, angle }] — chaque boîte à left x - l/2, top y - 7,
     rotate(angle) autour de (l/2, 7), padding-top 13. La note pend à gauche ; les étiquettes une par une au milieu,
     ou à droite de la note s'il y en a une ; trop serrées, elles se décalent en hauteur une sur deux. */
  function suspendues(l, h, quoi, tirage) {
    var note = quoi.note || null, une = quoi.une || [], pos = null, posU = [], fin = l - (quoi.grappe ? quoi.grappe + 4 : 0);
    var pen = new Pen(1);
    if (note) pos = noteSuspendue(pen, l, h, note.l, note.h, tirage + T.note, { gauche: true });
    if (une.length) posU = etiquettesSuspendues(pen, l, h, une.map(function (t) { return { w: t.l, h: t.h }; }), tirage + T.une, pos ? { de: pos.x + note.l / 2 + 4, a: fin, droite: true } : { a: fin, milieu: true });
    var bas = Math.max.apply(null, [pos ? pos.y + note.h + 6 : 0].concat(posU.map(function (p, k) { return p.y + une[k].h - 7; })));
    var dessous = Math.max(0, Math.ceil(bas - h + 12));
    var svg = toSVG(pen.layers(COULEURS, { fusion: 'suite' }), { x: -20, y: -20, w: l + 40, h: h + dessous + 40 }).replace('<svg ', '<svg style="overflow:visible" ');
    return { svg: svg, dessous: dessous,
      note: pos ? { x: +pos.x.toFixed(1), y: +pos.y.toFixed(1), angle: +pos.a.toFixed(2) } : null,
      une: posU.map(function (p) { return { x: +p.x.toFixed(1), y: +p.y.toFixed(1), angle: +p.a.toFixed(2) }; }) };
  }
`;
const entete = `/* Note Book — les visuels d'étiquettes d'un post-it (neutre en haut, en bas, épinglé, tampons, suspendues).
   FICHIER GÉNÉRÉ par « node moteur/export-etiquettes.cjs » depuis moteur/encre.js (dépôt ClaudeIcones) : ne pas retoucher.
   Aucune dépendance. Mode d'emploi : export/notebook/LISEZ-MOI.md, section « Les étiquettes d'un post-it ». */
`;
const dossier = path.join(__dirname, '..', 'export', 'notebook', 'etiquettes');
fs.mkdirSync(dossier, { recursive: true });
const noms = 'filet, epingle, tailleTampon, tampons, largeurNote, suspendues, estEmoji';
fs.writeFileSync(path.join(dossier, 'etiquettes.js'), entete + "(function (racine) {\n  'use strict';\n" + corps + '\n' + api +
  '  var NoteBookEtiquettes = { ' + noms.split(', ').map((n) => n + ': ' + n).join(', ') + " };\n  if (typeof module === 'object' && module.exports) module.exports = NoteBookEtiquettes; else racine.NoteBookEtiquettes = NoteBookEtiquettes;\n})(typeof globalThis !== 'undefined' ? globalThis : this);\n");
fs.writeFileSync(path.join(dossier, 'etiquettes.mjs'), entete + corps + '\n' + api + '\nexport { ' + noms + ' };\n');
console.log('etiquettes.js, etiquettes.mjs dans ' + dossier);
