// Régénère export/notebook/menu/ (le menu d'un livre, pour l'app Note Book) depuis le moteur d'encre :
//  - menu.js / menu.mjs : le décor de l'axe et les cadres des boîtes, calculés depuis le tirage de chaque chapitre
//    (ils dépendent du livre : on en extrait le code, sans dépendance, comme pour le sceau) ;
//  - illustrations/<id>.svg : la banque d'illustrations, déjà dessinée (à la couleur du thème) ;
//  - illustrations.json : la liste (nom, famille, mots qui l'évoquent).
// Usage : node moteur/export-menu.cjs
const fs = require('fs');
const path = require('path');

const source = fs.readFileSync(path.join(__dirname, 'encre.js'), 'utf8');
/* un bloc du moteur, de son début jusqu'à l'accolade (ou au crochet) qui le ferme */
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
  variable('TAU'), variable('DETAIL'), variable('STYLES'), variable('PASS_SEEDS'), variable('Formes'), variable('GABARITS'), variable('COTES'),
  '  var DESSINS_MENU = {}; /* les dessins sont livrés à part, déjà dessinés (illustrations/) */',
  ...['hash', 'rng', 'noise1', 'f1', 'curve', 'polyD', 'handLine', 'handCircle', 'circleD', 'dist', 'polyLen', 'orient', 'mixPt', 'sstep',
    'wobble', 'handPath', 'hatchSegs', 'style', 'ruban', 'attr', 'toSVG', 'Pen'].map(fonction),
  ...['_op', 's', 'f', 'fs', 'dot', 'at', 'layers', 'graine', '_sd', 'gomme', 'trait', 'noeud', 'hachures', 'ruban', 'reserve'].map(methode),
  ...['regle', 'carreau', 'mire', 'coteMesure', 'coteBoite', 'cadreBoite', 'entourePlume', 'menuPlan', 'decorTroncon', 'menuDecor'].map(fonction)
].join('\n');

const api = `
  var COULEURS = { ink: 'currentColor', paper: 'var(--papier, #fbfbf8)' };
  function enSVG(fn, w, h, o) { var pen = new Pen(1); fn(pen); return toSVG(pen.layers(COULEURS, { fusion: 'suite' }), Object.assign({ w: w, h: h }, o)); }

  /* plan(chapitres, o) → le plan du menu (les positions, en pixels CSS)
     chapitres : dans l'ordre du livre, [{ tirage, boiteH }] — tirage : le numéro de tirage du chapitre (fixé à sa
     création) ; boiteH : la hauteur de sa boîte fermée (sert seulement à ne pas faire passer de ligne dessus).
     o : largeur (390 sur téléphone, 440 dans la colonne du PC), boiteL (largeur des boîtes : 160 / 178), S (taille du dessin : 236 / 250).
     Rend { largeur, hauteur, axe, troncons: [{ y0, y1, cote (1 boîte à droite, -1 à gauche), centre: [x, y], S, boite: { x, y, w } }], finY }. */
  function plan(chapitres, o) {
    o = o || {}; var L = o.largeur || 390, PC = L > 400;
    var P = menuPlan(chapitres.map(function (c) { return { seed: c.tirage, boiteH: c.boiteH || 120 }; }), { w: L, axe: L / 2, boiteW: o.boiteL || (PC ? 178 : 160), S: o.S || (PC ? 250 : 236) });
    return { largeur: P.w, hauteur: P.h, axe: P.axe, finY: P.finY, interne: P,
      troncons: P.troncons.map(function (T) { return { y0: T.y0, y1: T.y1, cote: T.cote, centre: T.centre, S: T.S, tailleDessin: T.S * .92, boite: { x: T.boite.x, y: T.boite.y, w: T.boite.w }, noeud: T.noeud }; }) };
  }
  /* decor(plan, { tirage }) → le SVG du décor de tout le menu (tirage : celui du livre, il décide des détails de la fin de l'axe) (l'axe, la tête, les gabarits de chaque chapitre, la fin), sans les dessins.
     Il prend la couleur du texte : le poser avec « color: var(--encre) ». Taille : plan.largeur × plan.hauteur. */
  function decor(p, o) { o = o || {}; return enSVG(function (pen) { menuDecor(pen, p.interne, { seed: o.tirage == null ? 7 : o.tirage, sansDessins: true }); }, p.largeur, p.hauteur); }
  /* gabarits(plan) → le nom du gabarit tiré pour chaque chapitre (après decor) */
  function gabarits(p) { return p.interne.troncons.map(function (T) { return T.gabarit; }); }
  /* cadre(w, h, tirage) → le SVG du cadre d'une boîte, tracé à la main. À étirer sur la boîte (preserveAspectRatio="none",
     les traits gardent leur épaisseur avec vector-effect: non-scaling-stroke, déjà posé). */
  /* ici(tirage) → le SVG de « où l'on est » : l'ovale tracé à la plume autour de la ligne de la page ouverte.
     À poser en absolu sur la ligne : left -7px, top -2px, largeur 100 % + 12px, hauteur 100 % + 4px (il s'étire,
     les traits gardent leur épaisseur). tirage : celui de la page ouverte. */
  function ici(tirage) { return enSVG(function (pen) { entourePlume(pen, tirage); }, 100, 100).replace('<svg ', '<svg preserveAspectRatio="none" style="overflow:visible" ').replace(/<path /g, '<path vector-effect="non-scaling-stroke" '); }
  function cadre(w, h, tirage) { return enSVG(function (pen) { cadreBoite(pen, w, h, tirage); }, w, h).replace('<svg ', '<svg preserveAspectRatio="none" style="overflow:visible" ').replace(/<path /g, '<path vector-effect="non-scaling-stroke" '); }
`;

const entete = `/* Note Book — le menu d'un livre : le décor de l'axe et les cadres des boîtes.
   FICHIER GÉNÉRÉ par « node moteur/export-menu.cjs » depuis moteur/encre.js (dépôt ClaudeIcones) : ne pas retoucher.
   Aucune dépendance. Mode d'emploi : export/notebook/LISEZ-MOI.md, section « Le menu d'un livre ». */
`;
const dossier = path.join(__dirname, '..', 'export', 'notebook', 'menu');
fs.rmSync(path.join(dossier, 'illustrations'), { recursive: true, force: true }); /* exemple.html est écrit à la main : on le garde */
fs.mkdirSync(path.join(dossier, 'illustrations'), { recursive: true });
const exportes = '{ plan: plan, decor: decor, gabarits: gabarits, cadre: cadre, ici: ici, GABARITS: GABARITS, COTES: COTES }';
fs.writeFileSync(path.join(dossier, 'menu.js'), entete + "(function (racine) {\n  'use strict';\n" + corps + '\n' + api +
  '  var NoteBookMenu = ' + exportes + ";\n  if (typeof module === 'object' && module.exports) module.exports = NoteBookMenu; else racine.NoteBookMenu = NoteBookMenu;\n})(typeof globalThis !== 'undefined' ? globalThis : this);\n");
fs.writeFileSync(path.join(dossier, 'menu.mjs'), entete + corps + '\n' + api + '\nexport { plan, decor, gabarits, cadre, ici, GABARITS, COTES };\n');

/* la banque d'illustrations, déjà dessinée : un carré de 380 dont le dessin occupe les 300 du milieu */
require('./encre.js');
const E = globalThis.Encre;
const MOTS = {
  baleine: ['mer', 'océan', 'baleine', 'voyage', 'eau', 'profondeur', 'lieux'], meduse: ['mer', 'méduse', 'eau', 'thèmes', 'rêve', 'lumière'], poulpe: ['mer', 'poulpe', 'pieuvre', 'intrigue', 'mystère', 'bras'],
  nuee: ['oiseaux', 'nuée', 'vol', 'liberté', 'groupe', 'migration', 'ciel'], banc: ['poissons', 'banc', 'mer', 'groupe', 'foule'], papillon: ['papillon', 'insecte', 'nuit', 'collection', 'nature'],
  soleil: ['soleil', 'été', 'jour', 'lumière', 'chaleur'], 'trou-noir': ['trou noir', 'intrigue', 'mystère', 'espace', 'secret', 'vide'], anneaux: ['planète', 'espace', 'saturne', 'univers', 'monde'],
  geante: ['planète', 'jupiter', 'espace', 'monde', 'géant'], lune: ['lune', 'nuit', 'rêve', 'sommeil', 'calendrier'], galaxie: ['galaxie', 'univers', 'espace', 'idées', 'cosmos'],
  orbites: ['orbite', 'planète', 'cycle', 'système', 'thèmes'], constellation: ['étoiles', 'constellation', 'liens', 'ciel', 'nuit', 'personnages'], phases: ['lune', 'phases', 'mois', 'cycle', 'calendrier', 'temps'],
  eclipse: ['éclipse', 'ombre', 'secret', 'fin', 'mystère'], phare: ['phare', 'mer', 'côte', 'lieux', 'repère', 'guide'], ancre: ['ancre', 'mer', 'port', 'ancrage', 'bases', 'fondations'],
  nautile: ['nautile', 'coquillage', 'spirale', 'mer', 'croissance', 'mémoire'], arbre: ['arbre', 'famille', 'généalogie', 'racines', 'origines', 'nature'], fougere: ['fougère', 'printemps', 'croissance', 'végétal', 'jardin', 'début'],
  champignon: ['champignon', 'forêt', 'réseau', 'automne', 'nature', 'récoltes'], pile: ['livres', 'lectures', 'bibliothèque', 'études', 'à lire'], manuscrit: ['livre', 'manuscrit', 'écriture', 'chapitre', 'histoire', 'notes'],
  etagere: ['livres', 'étagère', 'bibliothèque', 'lectures', 'collection'], parchemin: ['parchemin', 'lettre', 'histoire', 'archives', 'documents', 'contrat'], grimoire: ['grimoire', 'magie', 'secret', 'livre', 'sorts'],
  rose: ['boussole', 'voyage', 'carte', 'direction', 'nord', 'chapitre'], armillaire: ['sphère', 'astronomie', 'monde', 'science', 'système'], astrolabe: ['astrolabe', 'mesure', 'étoiles', 'navigation', 'science'],
  sablier: ['temps', 'sablier', 'chronologie', 'délai', 'histoire', 'passé'], cle: ['clé', 'secret', 'accès', 'maison', 'solution', 'énigme'], fils: ['personnages', 'gens', 'liens', 'relations', 'famille', 'amis'],
  labyrinthe: ['labyrinthe', 'intrigue', 'énigme', 'chemin', 'problème', 'recherche'], encrier: ['encre', 'brouillon', 'écriture', 'tache', 'notes'], cafe: ['café', 'brouillon', 'matin', 'pause', 'vrac'],
  'anneaux-sonores': ['son', 'musique', 'onde', 'voix', 'écho'], sceau: ['sceau', 'signe', 'officiel', 'technique'], reseau: ['réseau', 'carte', 'routes', 'lieux', 'ville'],
  montagne: ['montagne', 'données', 'relief', 'sommet', 'objectif'], lorenz: ['chaos', 'papillon', 'hasard', 'théorie', 'science'], phyllotaxie: ['tournesol', 'nature', 'graines', 'mathématiques', 'motif'],
  courbes: ['carte', 'relief', 'géographie', 'terrain', 'lieux'], globe: ['globe', 'monde', 'terre', 'voyage', 'pays'], ondes: ['ondes', 'son', 'musique', 'signal', 'émotions'],
  helice: ['adn', 'biologie', 'génétique', 'famille', 'science'], sismographe: ['secousse', 'événements', 'chronologie', 'crise', 'mesure'], 'carte-ciel': ['ciel', 'étoiles', 'carte', 'astronomie', 'nuit'],
  'orbites-mesures': ['mesures', 'système', 'planètes', 'plan', 'calculs'], harmonographe: ['mouvement', 'pendule', 'harmonie', 'musique', 'motif'], cercles: ['cercles', 'onde', 'méditation', 'calme', 'temps'],
  spirale: ['spirale', 'idées', 'cycle', 'croissance', 'vrac']
};
const COUL = { ink: 'currentColor', paper: 'var(--papier, #fbfbf8)' };
const liste = [];
Object.keys(E.ILLUSTRATIONS).forEach((id, i) => {
  const I = E.ILLUSTRATIONS[id], tirage = E.hash('illustration-' + id);
  const svg = E.svg((pen) => I.dessin(pen, 150, 150, 300, tirage, true), { x: -40, y: -40, w: 380, h: 380, theme: COUL, titre: I.nom });
  fs.writeFileSync(path.join(dossier, 'illustrations', id + '.svg'), svg);
  liste.push({ id, nom: I.nom, famille: E.FAMILLES_ILLUS[I.famille], mots: MOTS[id] || [], fichier: 'illustrations/' + id + '.svg' });
});
fs.writeFileSync(path.join(dossier, 'illustrations.json'), JSON.stringify({ genere: new Date().toISOString().slice(0, 10), carre: { fichier: 380, dessin: 300 }, familles: E.FAMILLES_ILLUS, illustrations: liste }, null, 2));
const taille = fs.readdirSync(path.join(dossier, 'illustrations')).reduce((t, f) => t + fs.statSync(path.join(dossier, 'illustrations', f)).size, 0);
console.log('menu.js, menu.mjs, ' + liste.length + ' illustrations (' + (taille / 1048576).toFixed(1) + ' Mo) dans ' + dossier);
