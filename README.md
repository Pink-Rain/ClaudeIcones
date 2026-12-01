# ClaudeIcones — le moteur de tokens d'Eraser

Tout le travail de conception des tokens (septembre 2026) : le moteur de relief,
les accessoires, les cadres et les planches validées.

## Ce qu'on garde (planches dans `planches/`)
1. **Tokens de base** : 8 finitions × 4 états (Neuf, Abîmé, Très abîmé, Détruit).
   Or, Argent, Cuivre, Émail rouge, Émail bleu clair, Rouge vif, Vert vif, Bleu vif.
2. **Cadres épiques** : 20 entités spéciales.
3. **Boutiques, pack 1** : objets entassés, 7 boutiques + Marché ambulant.
4. à 7. **Boutiques, pack 2** : Vitrine, Enseigne, Auvent, Porte (7 boutiques + Marché ambulant chacun).
8. **Fonds sans PNJ, A · Intérieur** : 8 fonds (retenus). Les fonds B ne sont pas gardés.

Le Marché ambulant a la DA « étrange » (aubergine, laiton terni, symboles à l'os,
flammes vertes, corbeau, boule de cristal). Il n'existe pas encore dans l'appli
Eraser (7 types de boutique dans `lib/shop-schema.ts`) : à ajouter.

## Icônes d'objets (`icones/`)
- `icones/armes/` : 82 armes, PNG 512 × 512 fond transparent (style A « Relique », sans fond).
  Planches : `planches/armurerie-1.png`, `planches/armurerie-2.png`.
  Code : `moteur/armory.js` (+ `weapons.js`), aperçu `moteur/armory.html`
  (`?only=Katana|Lance&size=300&cols=2`), export PNG : `moteur/export-armory.html`.

- `icones/objets/` : 49 objets, PNG 512 × 512 fond transparent, rangés par famille
  (`ecrits`, `equipement`, `ingredients`, `alchimie`, `divers`). Planche : `planches/objets-1.png`.
  Code : `moteur/items.js`, aperçu `moteur/items.html`, export PNG : `moteur/export-items.html`.
  Libellés en double dans la liste d'origine, dessinés en deux variantes : Autre (équipement /
  ingrédients), Nourriture (ingrédients / alchimie), Survit / Survie, Outil / Outils, Décoratif / Décoration.

## Le moteur de relief (`moteur/`)
Tout tourne dans un navigateur, en canvas 512 × 512, sans dépendance.
- `relief.js` : moteur de relief (albédo, hauteur, matière, lumières, ombres portées,
  reflets, patine et usure par matière, tonemap). `Relief.createLayers()`, `Relief.render()`, `Relief.compose()`.
- `helpers.js` : formes (plumes, crânes, gemmes, chaînes, runes…).
- `props.js` : objets (livres, bougies, fioles, armes, tonneaux, roues…).
- `props-strange.js` : accessoires étranges (corbeau, cage, boule de cristal, bocal à œil, tarot, breloques).
- `base.js` : tokens de base. `frames*.js` : cadres épiques.
- `stalls.js` (symboles, planches), `shops2.js` (pack 1), `shops3.js` (pack 2), `backdrops.js` (fonds A et B).

## Le moteur d'encre (`moteur/encre.js`) — DA Note Book
Dessin à la main, à plat, sans relief : une encre, un papier (thèmes Papier, Nuit, Café).
Sortie en calques SVG `{ d, fill, stroke, sw, op, dash, tf }`, le format des artboards Note Book.
- **v1** : la base de l'artéfact Note Book (post-it, sceaux, icônes provisoires, autocollants, cases).
  C'est ce fichier qui tourne dans l'artéfact. Contours de post-it : trait, encre (un poil plus marqué
  depuis le 30/11), pointillé, onde, ruban, aiguille ; fonds : aucun, grain, plein, aquarelle, voile, écolier, sale.
  Grain, aquarelle et sale sont de la matière calculée au pixel : `note().img` est
  une image (WebP, sinon PNG) à poser sous les calques ; tout ce qui varie vient du tirage du post-it.
- **v2** : la boîte à outils. Chaque tracé a sa graine, toujours le même trait.
  - Formes (`Encre.Formes`) : ligne, rect, rrect, cercle, ellipse, arc, bézier, polygone, étoile, spirale, vague.
  - Stylo : `trait` / `forme` / `ligne` / `cercle` / `ellipse` (styles `vivant`, `encre`, `pointille`
    = les contours validés ; `fin`, `icone` pour une grille de 24), `plume` (trait plein qui s'affine),
    `remplir`, `hachures` (croisées ou non), `pointilles` (avec fondu), `grain`, `tache`, `eclaboussures`,
    `coulure`, `trainee` (points qui grossissent), `noeud` (plein, creux, double), `faisceau` (fils qui
    s'accumulent), `anneaux`, `onde`, `gomme` (réserver du papier), `echo` (fantôme décalé).
  - Gravure (`Encre.Gravures`) : le burin, des tailles parallèles qui suivent la forme et s'épaississent dans l'ombre
    (`profil`, `ruban`, `Corps`, `pen.graver`, `pen.graverTravers`, `pen.bord`, `pen.reserve`, `sphere`).
    La banque : `Encre.ILLUSTRATIONS` (52 dessins, `dessin(pen, x, y, S, tirage, vertical)` dans un carré de côté S),
    rangés par `Encre.FAMILLES_ILLUS` : animaux, ciel et espace, la mer, le végétal, livres, instruments, signes,
    encre et ornements, esthétique scientifique avec mesures (dans l'esprit de l'image 3), abstraits.
  - Menu d'un livre (images 17, 10, 15, 16) : `Encre.menuPlan(chapitres, o)` (les positions des boîtes) et
    `Encre.menuDecor(pen, plan)` (l'axe, un dessin par chapitre, cadres, nœuds, cercles en pointillé, poussière d'encre).
    Le décor vient du tirage de chaque chapitre : fixe, il ne change que quand on ajoute un chapitre. Tronçons de hauteur
    fixe ; onze gabarits (`Encre.GABARITS`) dont le tirage choisit un (jamais celui du chapitre d'avant), fait varier les
    formes, puis pioche deux ou trois touches dans une réserve commune ; dessinés dans un repère local, ils se retournent en miroir quand le chapitre change de
    côté (`Encre.decorTroncon`). `Encre.cadreBoite(pen, w, h, tirage)` : le cadre d'une boîte, monté côté par côté
    (`Encre.COTES` : plein, à mi-course, absent, doublé, interrompu, gradué ; au moins deux côtés bien présents). La fin de l'axe mène à l'atelier (ex-étiquettes).
  - Étiquettes (visuels ; l'app mesure le texte des étiquettes et le moteur dessine autour) :
    `Encre.filetEtiquettes(pen, largeur, tirage, o)` (le petit trait à la main entre la ligne d'étiquettes et le contenu ;
    `{ aligne: 'droite', simple: true }` pour « en haut » : un trait simple, sans rien au bout, qui part de la droite),
    `Encre.etiquetteEpinglee(pen, w, h, tirage)` (un petit papier épinglé, punaisé ou scotché, en travers du coin, aussi
    large que ses étiquettes), `Encre.tamponEncreur(pen, w, h, tirage, { forme: 'rond' | 'rect' })` (un petit coup de tampon
    par étiquette, en bas à droite : rond pour un emoji seul, rectangle pour un texte ou un chiffre, bordure et usure tirées ;
    le dessin se pose par-dessus le texte) et `Encre.etiquettesSuspendues(pen, w, h, [{ w, h }], tirage)` (le post-it
    percé, des fils, des étiquettes de bagage pendues dessous ; rend la place et l'angle de chaque étiquette) ou
    `Encre.noteSuspendue(pen, w, h, largeurNote, hauteurNote, tirage)` (toutes les étiquettes sur une seule petite note,
    pendue par un fil ou deux). Neutre en bas : `{ aligne: 'gauche' }`, le trait part toujours de la gauche.
    Un post-it peut mélanger les visuels (chaque étiquette a le sien). En bas, la ligne neutre (à gauche) et la grappe
    de tampons (dans le coin : le 1er dans le coin, le 2e au-dessus, le 3e à sa gauche, puis la grappe continue)
    partagent la même ligne ; dessous, la note unique pend à gauche (`{ gauche: true }`, étiquettes en ligne, retour à
    la ligne si la place manque) et les étiquettes une par une au milieu (`{ milieu: true }`), ou à droite de la note
    (`{ de, a, droite: true }`). Le post-it garde la hauteur de son contenu : pas de vide avant le bas.
  - Rendu : `Encre.svg(fn, o)` (texte SVG ; `theme: { ink: 'currentColor', … }` pour une icône qui prend la
    couleur du texte ; `anime: true` pour l'encre qui se trace, coupée si l'appareil réduit les animations),
    `Encre.canvas(fn, o)` (PNG), `Encre.dessin(fn, o)` (les calques).

```js
const svg = Encre.svg((pen, F) => {
  pen.cercle(12, 12, 7, { style: 'icone' });
  pen.plume(F.bezier([5, 19], [9, 13], [14, 8], [19, 5]), { w: 2.4, step: 4 });
}, { w: 24, h: 24, size: 48, theme: 'papier', seed: Encre.hash('mon-icone') });
```

## Export pour l'app Note Book (`export/notebook/`)
Tout le dessin de Note Book, déjà dessiné (24 tirages par élément, 4 proportions), pour que l'app n'embarque pas le moteur :
contours, fonds, autocollants, `manifest.json`, `LISEZ-MOI.md` (le mode d'emploi pour l'app) et `exemple.html`.
Régénérer : `node moteur/export-notebook.cjs` (Chromium + Playwright).
Le menu d'un livre (`export/notebook/menu/`) : `menu.js` / `menu.mjs` (le décor de l'axe et les cadres des boîtes, calculés
depuis le tirage de chaque chapitre, sans dépendance), les 52 illustrations déjà dessinées, `illustrations.json`, `exemple.html`.
Régénérer seulement le menu : `node moteur/export-menu.cjs`. Les règles du menu sont dans `export/notebook/LISEZ-MOI.md`.
« Où l'on est » dans le menu : **entouré à la plume** (`Encre.entourePlume(pen, tirage)`, exporté en `M.ici(tirage)`) —
la ligne de la page ouverte entourée d'un ovale d'un geste ; repliée, la marque remonte sur la ligne visible qui la contient.
L'icône de l'app (`export/notebook/icone/`) : **la pile de post-it gravée** (`Encre.pilePostit`), en Nuit (et en Papier dans
`variante-papier/`) ; PC rond (`icone.ico` 16 à 256 px + PNG jusqu'à 1024), Android complet (adaptative, monochrome, anciennes
icônes, Play Store), sources SVG. Version simplifiée à 48 px et moins. Régénérer :
`node moteur/icone/paquet.cjs export/notebook/icone pile` (sans « pile » : l'ancien essai, le sceau gradué).
Les étiquettes d'un post-it (`export/notebook/etiquettes/`) : `etiquettes.js` / `etiquettes.mjs` (sans dépendance : l'app
mesure le texte de ses étiquettes, le module dessine autour et dit où poser chaque chose, tout tiré du tirage du post-it) et
`exemple.html`. Régénérer seulement les étiquettes : `node moteur/export-etiquettes.cjs`. Les règles sont dans le LISEZ-MOI.

## Voir et régénérer les planches
Ouvrir les pages HTML dans Chrome/Chromium (fichier local) :
- `base.html` — tokens de base (`?only=gold,vividRed&size=230`)
- `frames.html` — cadres épiques (`?cols=5&size=250`, `?only=witch&big=1`)
- `shops2.html` — boutiques (`?pack=1`, `?pack=2&concept=vitrine`, `&bg=A` pour le fond sans PNJ)
- `fonds.html`, `backdrops.html` — fonds ; `combo.html?preset=situation` — combinaisons
- `strange-test.html` — planche d'essai des accessoires étranges

Portrait d'essai : dépose une image `portrait.png` dans `moteur/` ; sinon une silhouette neutre est utilisée.
(Le portrait d'origine venait d'une capture personnelle ; il n'est volontairement pas inclus.)

Rendu automatique (Linux, Chromium) : `./recap.sh` refait les 8 planches récapitulatives
(`shot2.sh`, `boards.sh` sont les scripts de capture ; `crop.cjs` recadre avec `sharp`).

## Pour reprendre avec Claude
Donne ce dépôt à une session Claude Code et dis-lui : « lis le README, le moteur est dans `moteur/` ».
