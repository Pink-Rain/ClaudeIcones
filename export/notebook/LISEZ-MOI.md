# Note Book — les fichiers d'encre

Ce dossier contient tout le dessin à la main de Note Book, **déjà dessiné** : contours de post-it, fonds, autocollants.
L'app n'embarque aucun moteur graphique. Elle affiche ces fichiers, colorés par le thème, avec quelques lignes de CSS.
Trois exceptions, livrées en petits fichiers de code sans dépendance : le **sceau d'un livre** (bibliothèque, `sceau/`), calculé
depuis le contenu, le **décor du menu d'un livre** (`menu/`), calculé depuis le tirage de chaque chapitre (les illustrations
du menu, elles, sont déjà dessinées : `menu/illustrations/`), et les **visuels d'étiquettes** d'un post-it (`etiquettes/`),
dessinés autour du texte des étiquettes, à sa taille.

- Les fichiers sont produits par le moteur d'encre du dépôt ClaudeIcones (`moteur/encre.js`), avec la commande
  `node moteur/export-notebook.cjs`. **Ne pas les retoucher à la main** : quand la DA change, on relance l'export.
- `manifest.json` décrit tout : thèmes, proportions, listes, chemins. L'app le lit (ou en recopie les valeurs).
- `exemple.html` est un exemple complet et testé (à ouvrir depuis un serveur) : un post-it de chaque sorte, en Papier et en Nuit,
  avec des autocollants posés, étirés et tournés, et deux sceaux de livre (en SVG et en canvas).

## Le principe : le numéro de tirage

À sa création, chaque élément (post-it, autocollant) reçoit au hasard un **numéro de tirage**, un entier enregistré avec lui.
Il ne change plus jamais. Chaque contour et chaque fond existe en **24 variantes** (`01` à `24`), chaque autocollant en **12** :

```js
const variante = (tirage, decalage = 0) => String(((tirage + decalage) % 24 + 24) % 24 + 1).padStart(2, '0');
```

Le post-it affiche toujours la variante de son tirage : il a sa forme à lui, et la retrouve à chaque ouverture.
C'est une décision de DA : un élément unique, mais stable.

## Les thèmes

Tout le dessin est de **la couleur d'encre du thème**. Deux variables CSS suffisent :

| Thème | `--papier` | `--encre` |
|---|---|---|
| Papier | `#fbfbf8` | `#0e0e0f` |
| Nuit | `#0e0e0f` | `#fbfbf8` |
| Café (en test) | `#ece2cf` | `#3a2618` |

## Les proportions

Un post-it a une largeur en colonnes et une hauteur qui suit le contenu. Ses dessins existent en 4 proportions
(`haut`, `carre`, `large`, `tres-large`) et **s'étirent** à la taille réelle du post-it : la forme suit, le trait garde
son épaisseur (`vector-effect: non-scaling-stroke`). On prend la proportion la plus proche, et on la recalcule quand
la taille du post-it change (la variante, elle, ne change pas) :

```js
const proportion = (l, h) => Object.entries(manifest.proportions)
  .sort((a, b) => Math.abs(Math.log(l / h / a[1].rapport)) - Math.abs(Math.log(l / h / b[1].rapport)))[0][0];
```

## Les calques d'un post-it, de bas en haut

1. **le fond** ; 2. **le contour** ; 3. **le contenu** (texte, cases, images) ; 4. **les autocollants**.

Les calques d'encre sont des `div` en `position: absolute` dans le post-it (`position: relative`), coloriés par
`background: var(--encre)` et découpés par le fichier en **masque** :

```css
.encre {
  position: absolute; pointer-events: none; background: var(--encre);
  -webkit-mask: var(--src) center / 100% 100% no-repeat; mask: var(--src) center / 100% 100% no-repeat;
}
```

```html
<div class="encre" style="--src: url(contours/encre/large/07.svg); left: -11.111%; top: -22.222%; width: 122.222%; height: 144.444%"></div>
```

### Contours — `contours/{contour}/{proportion}/{nn}.svg`
`trait`, `encre`, `pointille`, `onde`, `ruban`, `aiguille`. Le dessin déborde du post-it (le trait dépasse aux coins) :
on place le calque avec les valeurs `cadre` de la proportion dans `manifest.json` (`left`, `top`, `width`, `height`,
en pourcentage du post-it).

### Fonds
- `aucun` : rien.
- `plein` — `fonds/plein/{proportion}/{nn}.svg`, placé comme un contour (valeurs `cadre`). **Le texte passe en `var(--papier)`.**
- `voile` — `fonds/voile/{proportion}/{nn}.svg`, placé comme un contour.
- `grain` — `fonds/grain/{nn}.webp` : il ne suit pas la forme, on le **répète** sans l'étirer :
  `inset: 0; mask-size: 400px 400px; mask-repeat: repeat` (avec les préfixes `-webkit-`).
- `aquarelle`, `sale` — `fonds/{fond}/{proportion}/{nn}.webp` : `inset: 0`, étiré à 100 % × 100 %.
- `ecolier` — des lignes à la plume, une à la fois : `fonds/ecolier/lignes/{nn}.svg`, un calque de 8 px de haut sur
  toute la largeur, posé sous chaque ligne de texte (centré environ 6 px sous la ligne de base), une variante
  différente par ligne (`variante(tirage, k)`). Une fois sur deux (`tirage % 2`), une marge :
  `fonds/ecolier/marge/{nn}.svg`, 8 px de large, toute la hauteur, à 8 px du bord gauche.

### Autocollants — `autocollants/{famille}/{id}/{nn}.{svg|webp}`

Six familles : `formes`, `fleches`, `traits`, `taches`, `illustrations`, `ornements`. La liste complète est dans
`manifest.json` → `autocollants` : pour chaque `id`, son `nom`, sa `famille`, sa taille d'origine (`largeur`, `hauteur`,
en px), son `format` et sa règle de `redimension`. Chaque autocollant existe en **12 tirages** (`tirages_autocollants`).

Un autocollant posé sur un post-it s'enregistre ainsi :

```json
{ "id": "tache-cafe-1", "tirage": 8, "x": 92, "y": 8, "largeur": 70, "hauteur": 70, "angle": -12 }
```

- `tirage` : choisi au hasard à la pose, puis fixe (même principe que les post-it) ; variante = `tirage % 12 + 1`.
- `x`, `y` : le **centre** de l'autocollant, en % de la largeur et de la hauteur du post-it (il suit le post-it quand
  celui-ci change de taille). Il peut déborder du post-it.
- `largeur`, `hauteur` : en px. À la pose, la taille d'origine du manifest.
- `angle` : en degrés, libre.

**Afficher** : une boîte en `position: absolute`, centrée sur (`x`, `y`), tournée autour de son centre :

```css
.autocollant { position: absolute; color: var(--encre); transform: translate(-50%, -50%) rotate(var(--angle)); transform-origin: center; }
.autocollant svg { width: 100%; height: 100%; display: block; overflow: visible; }
.autocollant.matiere { background: var(--encre); -webkit-mask: var(--src) center / 100% 100% no-repeat; mask: var(--src) center / 100% 100% no-repeat; }
```

- `format: "svg"` : on insère **le texte du SVG dans la boîte** (pas en `<img>`) : il utilise `currentColor` et
  `var(--papier)`, donc il suit le thème. Le dessin peut dépasser un peu de sa boîte (`overflow: visible`).
- `format: "webp"` (taches de matière, formes à l'aquarelle, quelques ornements) : la boîte reçoit la classe
  `matiere` et `--src: url(...)` ; l'image sert de masque, la couleur vient de `var(--encre)`.

**Redimensionner et tourner** (quand l'autocollant est sélectionné) : un cadre fin autour de la boîte, avec des poignées.

| Poignée | Effet | Pour |
|---|---|---|
| Coins (diagonale) | agrandit / réduit en **gardant les proportions** ; le coin opposé reste fixe | tous |
| Haut et bas | change seulement la **hauteur** | `redimension: "libre"` |
| Gauche et droite | change seulement la **largeur** | `redimension: "libre"` |
| Rond au-dessus du cadre | **tourne** autour du centre ; aimanté tous les 15° (Maj pour tourner librement) | tous |

- `"libre"` : formes, flèches, traits, taches. Étirés, leur trait garde son épaisseur (les SVG ont
  `vector-effect: non-scaling-stroke`) : un rond devient un ovale tracé avec la même plume.
- `"proportions"` : illustrations, ornements. Pas de poignées sur les côtés : on ne les déforme pas.
- Échelle permise : de `echelle.min` (0,4) à `echelle.max` (4) fois la taille d'origine, sur chaque côté.
- Les poignées se calculent dans le repère tourné de l'autocollant (on fait tourner la souris dans l'autre sens
  avant de mesurer), sinon étirer un autocollant penché tire de travers.
- Sur téléphone : pincer à deux doigts = coins (proportions) ; tourner à deux doigts = rotation.
- Un autocollant posé sur un post-it au fond **plein** reste à `var(--encre)` : il ne se voit que là où il dépasse.
  À trancher plus tard (l'inverser en `var(--papier)` sur un fond plein, par exemple).

## Le sceau d'un livre (bibliothèque) — `sceau/sceau.js` ou `sceau/sceau.mjs`

Dans la bibliothèque, chaque livre est représenté par son **sceau**. Il se calcule à partir du **contenu** du livre,
donc il ne peut pas être pré-dessiné : c'est le seul élément livré sous forme de code. `sceau/sceau.js` (balise
`<script>` ou `require`, il crée `NoteBookSceau`) et `sceau/sceau.mjs` (`import`) sont le même code, sans aucune
dépendance (~13 Ko), généré depuis le moteur. **Ne pas le retoucher** : on relance `node moteur/export-sceau.cjs`.

### Ce que le sceau montre

- **Un anneau par chapitre**, dans l'ordre : le premier au centre. Tracé à la plume : plein par endroits, presque
  invisible ailleurs ; il gonfle en fuseau là où partent les post-it.
- **L'espace après un anneau** dépend du nombre de pages du chapitre (sous-chapitres compris) : `6 + 4 × √pages`,
  30 au plus. Le dernier chapitre est fermé par un anneau invisible.
- **Un trait par post-it**, de l'anneau de son chapitre jusqu'à l'anneau suivant. Ceux d'une même page sont côte à côte.
  Épaisseur selon la **largeur** du post-it : 1 très fin, 2 normal, 3 un peu plus épais.
- **Un voile de fils** suit chaque chapitre qui a des sous-chapitres et ondule par bouffées, d'autant plus qu'il en a.
- Les anneaux ne sont **pas tout à fait concentriques** (c'est voulu).

### Les données à lui donner

```js
const livre = {
  chapitres: [                       // dans l'ordre du livre
    {
      pages: [                       // dans l'ordre
        { postits: [{ largeur: 1 }, { largeur: 2 }, { largeur: 1 }] },   // largeur en colonnes : 1, 2 ou 3
        { postits: [{ largeur: 3 }] }
      ],
      sous: [                        // les sous-chapitres, même forme (pages, sous), à n'importe quelle profondeur
        { pages: [{ postits: [{ largeur: 1 }] }], sous: [] }
      ]
    }
  ]
};
```

Les pages d'un chapitre sont lues dans l'ordre : ses pages à lui, puis celles de ses sous-chapitres (récursivement).
Seuls comptent la **structure** et la **largeur** des post-it : le texte n'entre pas en jeu.

Le livre a son **numéro de tirage** (un entier tiré au hasard à sa création, enregistré avec lui, comme pour les post-it) :
deux livres au même contenu ont ainsi des sceaux différents, et un livre retrouve toujours le sien.

### L'afficher

```js
// En SVG (une chaîne) : il prend la couleur du texte, donc celle du thème avec « color: var(--encre) ».
const { svg, taille } = NoteBookSceau.sceau(livre, { tirage: livre.tirage });
element.innerHTML = svg;

// Ou dans un <canvas> : plus léger quand la bibliothèque a beaucoup de livres.
// Le canvas doit déjà être dans la page (il prend sa couleur CSS) ; le redessiner quand le thème change.
const taille2 = NoteBookSceau.dessiner(canvas, livre, { tirage: livre.tirage });   // ou { couleur: '#fbfbf8' }

NoteBookSceau.rayon(livre);   // le rayon (sans dessiner), pour réserver la place
```

- **Jamais mis à l'échelle** : le sceau s'affiche à sa taille (`taille` × `taille` pixels CSS). Sa taille, c'est son contenu.
- **Chaque livre a une place fixe** dans la bibliothèque : on ne la recalcule pas quand un sceau grandit.
- Le calcul prend quelques dizaines de millisecondes pour un gros livre : le refaire quand le contenu change
  (ajout, déplacement, largeur d'un post-it ; nouvelle page ; nouveau chapitre), pas à chaque affichage.
  On peut garder le résultat en cache, avec pour clé le tirage et la structure.
- Un gros sceau en SVG pèse quelques centaines de Ko : au-delà d'une dizaine de livres à l'écran, préférer le canvas.

## Le menu d'un livre — `menu/`

Le menu d'un livre est un **axe vertical** qui va du nom du livre jusqu'à l'atelier. Chaque chapitre y est un **tronçon** :
un dessin posé sur l'axe, une boîte de texte d'un côté, et tout un décor de construction autour (cadres, cercles en pointillé,
nœuds, petits carrés, mires, poussière d'encre). Inspiration : l'image 17 en priorité, un peu les images 10, 15 et 16.

Ce qu'on livre :
- `menu/menu.js` (balise `<script>` ou `require`, il crée `NoteBookMenu`) et `menu/menu.mjs` (`import`) : le même code, sans
  dépendance (~45 Ko), généré depuis le moteur. Il calcule le plan, **le décor de l'axe** et **les cadres des boîtes**, qui
  dépendent du tirage de chaque chapitre. **Ne pas le retoucher** : on relance `node moteur/export-menu.cjs`.
- `menu/illustrations/<id>.svg` : la banque d'illustrations, **déjà dessinée** (52 gravures), à la couleur du thème.
- `menu/illustrations.json` : la liste (id, nom, famille, mots qui l'évoquent).
- `menu/exemple.html` : un menu complet et testé (à ouvrir depuis un serveur), en Papier et en Nuit.

### Les règles (décidées ensemble — à respecter)

**L'axe, de haut en bas**
1. En haut, **le nom du livre**, en petites capitales espacées (IBM Plex Mono), dans un cercle en pointillé. Le toucher
   ramène à **la bibliothèque**.
2. Puis **un tronçon par chapitre**, dans l'ordre du livre.
3. **Le brouillon** du livre vient toujours en dernier, **comme un chapitre** (son article dit combien de post-it sont à ranger,
   et propose « Ranger, un à la fois »).
4. Puis **l'atelier** (le nouveau nom des étiquettes), sous la flèche qui termine l'axe, à la place du « forearm » de l'image 17.
5. Tout en bas : **corbeille** et **réglages**, discrets. La fin de l'axe répond à la tête : l'atelier dans un cercle en pointillé, traversé d'une
   ligne à deux carrés ; ses détails (règle graduée, arcs, nœuds, mire) viennent du **tirage du livre** : deux livres ne finissent
   pas pareil.
6. Sur téléphone, le menu prend tout l'écran (une croix pour le fermer) ; sur PC, c'est une colonne de 440 px qu'on peut
   épingler ou laisser flottante (à trancher sur la maquette).

**Un tronçon par chapitre**
7. **Un dessin par chapitre** (pas par sous-chapitre), posé sur l'axe, décalé du côté opposé à la boîte.
8. **Les boîtes alternent** : le 1ᵉʳ chapitre à droite, le 2ᵉ à gauche, et ainsi de suite.
9. **La hauteur d'un tronçon est fixe** (300 px sur téléphone, 300 sur PC) : le menu ne grandit **jamais** parce qu'un chapitre
   se remplit. Une boîte longue déborde sur le tronçon suivant, où la boîte est de l'autre côté ; c'est voulu.
10. Le menu ne change que quand on **ajoute, supprime ou déplace** un chapitre.

**Le décor (le hasard, mais tenu)**
11. Chaque chapitre a son **numéro de tirage**, tiré à sa création et enregistré avec lui (le brouillon aussi, un par livre). Tout son décor en découle :
    **unique, mais toujours le même** à chaque ouverture.
12. Le tirage choisit **un gabarit parmi onze**, réglés à la main : orbite, cadre, grille, équerres, repères, constellation,
    cible, axes, triangulation, arcs, cartouche (pas de bande hachurée : écartée). **Deux chapitres qui se suivent n'ont jamais le même gabarit.**
13. Puis il **fait varier les formes** du gabarit (ex. l'orbite : un cercle, deux, ou une ellipse et sa planète) et **pioche
    deux ou trois touches** dans une réserve commune (mire, losange, rangée de nœuds, arc gradué, croix, tirets, double
    cercle, flèche, carrés sur l'axe). **Pas de traînée de poussière d'encre** : écartée.
14. **Un chapitre déplacé garde son décor.** S'il change de côté, le décor se retourne **en miroir** (le dessin, lui, garde son sens).
15. Plus tard, pas maintenant : un « nouveau tirage » du décor à la demande, et une densité de décor variable.

**Le dessin d'un chapitre**
16. À la création du chapitre, on **tire un dessin au hasard** dans la banque, **de préférence parmi les moins utilisés**
    dans le livre, **ou un dessin que le nom du chapitre évoque** (les `mots` de `illustrations.json`).
17. On peut **le changer directement** depuis le menu. On pourra aussi **importer ses propres images** (passées à l'encre du thème).

**La boîte : un article de dictionnaire**
18. **Le mot**, c'est le nom du chapitre (IM Fell English, 22 px).
19. Dessous, en IBM Plex Mono : **la syllabation et la prononciation** (`per·son·nages  /pɛʁ.sɔ.naʒ/`), puis en italique
    **la nature** (`n. m. pl.`). Elles se calculent hors ligne avec un lexique français (phonétique et catégorie) ; pour un nom
    composé, mot à mot ; pour un mot inconnu, la syllabation par règles, sans phonétique.
20. Un chapitre **sans nom** s'appelle « Chapitre », numéroté comme les homonymes d'un dictionnaire : chapitre¹, chapitre².
21. **La définition**, ce sont **les sous-chapitres**, numérotés, entre guillemets (`1. « Famille Aubrac »`), puis **les pages**
    du chapitre, en italique, précédées d'un tiret.
22. **L'accordéon** : toucher un sous-chapitre le déplie **sur place**, dans la boîte ; on voit ses pages (en italique) et ses
    propres sous-chapitres (en retrait, en mono à partir du deuxième niveau), qui se déplient à leur tour. Un `+` marque ce qui
    se déplie, un `−` ce qui est ouvert. **Ouvrir un sous-chapitre referme les autres.**
23. La boîte **garde toujours sa largeur** (160 px, 178 sur PC). Ce qui ne tient pas **revient à la ligne**, proprement aligné.
    Elle ne grandit que vers le bas.
24. Le **fond** de la boîte est celui du thème : une boîte ouverte **passe par-dessus** les dessins.
25. Le **cadre** de la boîte est tracé à la main et vient du tirage : **six façons de tracer un côté** (plein, à mi-course,
    absent avec juste une amorce, doublé, interrompu, gradué), tirées **pour chacun des quatre côtés** (1 296 cadres), avec
    **au moins deux côtés bien présents** ; parfois un petit carré plein à un coin.
26. **Où l'on est** : décidé, **« entouré à la plume »**. La ligne de la page ouverte est entourée d'un ovale tracé d'un
    geste, qui ne se referme pas tout à fait, comme on entoure un mot dans un dictionnaire (`M.ici(tirage)`, le tirage de
    la page). Si le sous-chapitre qui la contient est replié, l'ovale **remonte** sur la ligne visible qui la contient
    (le sous-chapitre, sinon le mot du chapitre). Une seule marque à la fois. Pas de nœud plein sur l'axe, rien d'autre ne pâlit.

### Le code

```js
const M = NoteBookMenu;   // ou : import * as M from './menu/menu.mjs'

// 1. le plan : un objet par chapitre (dans l'ordre, brouillon compris), avec son tirage
const plan = M.plan(chapitres.map((c) => ({ tirage: c.tirage, boiteH: hauteurBoiteFermee(c) })), { largeur: 390 }); // 440 sur PC
//   plan.largeur, plan.hauteur : la taille du menu
//   plan.troncons[i] : { y0, y1, cote (1 = boîte à droite), centre: [x, y], tailleDessin, boite: { x, y, w }, noeud: [x, y] }
//   plan.finY : là où finit le dernier tronçon (l'atelier est en finY + 166, corbeille et réglages en finY + 214)

// 2. le décor de tout l'axe, en une fois (un SVG qui prend la couleur du texte : « color: var(--encre) »)
decor.innerHTML = M.decor(plan, { tirage: livre.tirage });   // à poser en position absolue, plan.largeur × plan.hauteur
M.gabarits(plan);                         // le gabarit tiré pour chaque chapitre (pour information)

// 3. le dessin de chaque chapitre : le fichier SVG, inséré dans la page (pas en <img>, pour qu'il prenne la couleur),
//    dans un carré de côté tailleDessin × 380 / 300, centré sur centre
// 4. la boîte : position (boite.x, boite.y), largeur boite.w, hauteur libre ; son cadre :
cadre.innerHTML = M.cadre(boite.w, hauteurEstimee, chapitre.tirage);   // à étirer sur toute la boîte (il garde l'épaisseur de ses traits)

// 5. où l'on est : l'ovale à la plume sur la ligne de la page ouverte (ou sur la ligne visible qui la contient)
ligne.style.position = 'relative';
ligne.insertAdjacentHTML('beforeend', M.ici(page.tirage));
Object.assign(ligne.lastChild.style, { position: 'absolute', left: '-7px', top: '-2px', width: 'calc(100% + 12px)', height: 'calc(100% + 4px)', pointerEvents: 'none' });
```

- Les illustrations et le décor utilisent deux couleurs : `currentColor` (l'encre) et `var(--papier)` (pour les réserves de
  papier). Il suffit que le conteneur ait `color: var(--encre)` et que `--papier` soit défini.
- Le décor ne dépend que des tirages et de l'ordre des chapitres : on le recalcule quand on ajoute, supprime ou déplace un
  chapitre, et on peut le garder en cache (clé : la liste des tirages).
- Le titre, les textes des boîtes, l'atelier, la corbeille et les réglages sont du **texte HTML**, posés par l'app sur le décor.


## Les étiquettes d'un post-it — `etiquettes/`

Les utilisateurs **créent leurs étiquettes** (un nom, une valeur : texte, chiffre, emoji, date…) et **donnent à chacune un
visuel**. Un post-it peut donc mélanger plusieurs visuels. On ne choisit rien par type d'étiquette : ce sont des visuels, au choix.

Ce qu'on livre :
- `etiquettes/etiquettes.js` (balise `<script>` ou `require`, il crée `NoteBookEtiquettes`) et `etiquettes/etiquettes.mjs`
  (`import`) : le même code, sans dépendance, généré depuis le moteur. **Ne pas le retoucher** : on relance
  `node moteur/export-etiquettes.cjs`.
- `etiquettes/exemple.html` : trois post-it complets et testés (dont un avec les six visuels à la fois), en Papier et en Nuit.
  Il montre la méthode : **l'app pose le texte, le mesure, puis demande le dessin** autour.

### Le hasard : le tirage du post-it

Oui, c'est aléatoire, avec le même système que tout le reste : **tout vient du numéro de tirage du post-it**. Chaque morceau
en tire ses propres nombres (le module s'en charge), toujours les mêmes : un post-it retrouve exactement ses étiquettes à
chaque ouverture, et deux post-it ne les ont jamais tout à fait pareilles. Ce qui est tiré :
- le trait des neutres (longueur, tremblé ; en bas, le petit bout : point, losange, nœud ou rien) ;
- le papier épinglé (inclinaison, débordement, épingle à tête ronde, punaise ou ruban adhésif, coin parfois corné) ;
- chaque tampon (inclinaison, petit décalage, bordure simple, double ou à coins pointés, cercle double ou pointillé, usure
  plus forte d'un côté) ;
- ce qui pend (longueur et croisement des fils, inclinaison, un fil ou deux pour la note, œillet renforcé ou non, nœud).

Ce qui **n'est pas** tiré : les places (ci-dessous), qui sont des règles.

### Les règles (décidées ensemble — à respecter)

1. **Six visuels** : neutre en haut, neutre en bas, épinglé, tampons, suspendues une par une, suspendues sur une seule note.
2. **La hauteur du post-it suit son contenu** : pas de vide entre le texte et ce qui est en bas.
3. Typographie d'une étiquette : le **nom** en petites capitales espacées (IBM Plex Mono, très petit, un peu pâle), la
   **valeur** en IM Fell DW Pica.

**Neutre en haut**
4. La ligne d'étiquettes **au-dessus du titre** (elles reviennent à la ligne si besoin), puis un **trait simple** à la main
   dessous, **qui part de la droite**, sans rien au bout.

**Neutre en bas**
5. Sous le contenu, un trait à la main **qui part toujours de la gauche** (un petit bout tiré au hasard), puis la ligne d'étiquettes.

**Épinglé**
6. Un petit papier **épinglé en travers du coin en haut à droite** : il **dépasse** de la boîte et **passe par-dessus le
   contour**. Les étiquettes y sont l'une sous l'autre (nom au-dessus, valeur dessous).
7. Il est **juste aussi large que ses étiquettes** (au moins 54 px) et son contour est fin.
8. Le contenu **s'écarte** pour ne pas passer dessous (un flotteur à droite, rendu par le module) ; la ligne « neutre en
   haut » s'arrête avant lui.

**Tampons**
9. Un **petit** coup de tampon par étiquette, **en grappe dans le coin en bas à droite**, qui mord un peu sur le contour :
   **le 1er dans le coin, le 2e juste au-dessus, le 3e juste à sa gauche**, puis en diagonale, encore au-dessus, encore à gauche.
10. **Un emoji seul → un tampon rond** (28 px), sans le nom, l'emoji passé **en gris** (encré). **Sinon → un rectangle** de
    24 px de haut, aussi large que son texte : le nom en tout petit, la valeur en capitales (IBM Plex Mono). Les chiffres
    sont des rectangles (« Chapitre 2 » se lit mieux qu'un « 2 » seul).
11. Le dessin du tampon se pose **par-dessus** son texte : son usure mange un peu les lettres.
12. **Neutre en bas et tampons partagent la même ligne** : les neutres à gauche, la grappe dans le coin.

**Suspendues** (sous le post-it)
13. Le post-it est **percé** près du bord bas ; de petits **fils** (une boucle, deux brins) passent par-dessus le contour.
14. **Une seule note** : toutes ses étiquettes sur une même petite note, **à gauche**, **en ligne**, qui **reviennent à la
    ligne** quand la place manque (texte au plus 62 % de la largeur du post-it, 50 % s'il y a aussi des étiquettes une par une).
    Elle pend par un fil (et penche un peu plus) ou par deux.
15. **Une par une** : une étiquette de bagage par fil (coin coupé, œillet), **au milieu** ; **à droite de la note** s'il y a
    une note unique. Les fils ne percent jamais la grappe de tampons. Trop serrées, elles se décalent en hauteur une sur deux.
16. Ce qui pend prend de la place : **laisser `dessous` px sous le post-it** (dans une liste ou un tableau, le suivant ne
    doit pas passer dessus).

### Le code

```js
const Et = NoteBookEtiquettes;   // ou : import * as Et from './etiquettes/etiquettes.mjs'
// Toutes les tailles sont en pixels CSS, mesurées sur le texte réellement posé (après document.fonts.ready).

Et.filet(largeur, postit.tirage, 'haut' | 'bas');          // le SVG du trait (largeur × 6)

const E = Et.epingle(texteL, texteH, postit.tirage);       // texteL, texteH : le bloc de texte épinglé, sans son padding
//   E.svg (à left/top -16px dans la boîte), E.l × E.h, E.droite et E.haut (right / top, négatifs), E.angle (deg, autour de 50 % 20 %),
//   E.retrait : { l, h } la taille du flotteur à droite en haut du contenu

const taille = Et.tailleTampon(valeur, largeurDuPlusLongTexte);  // { l, h, rond } — Et.estEmoji(valeur) dit si c'est rond
const G = Et.tampons(tailles, postit.tirage);
//   G.l × G.h : la boîte de la grappe, dans le coin (marge droite -9px, bas -7px)
//   G.tampons[i] : { l, h, droite, bas, angle, svg } — en absolu dans la grappe, le svg à left/top -4px, par-dessus le texte

const S = Et.suspendues(postit.largeur, postit.hauteur, { note: { l, h } | null, une: [{ l, h }], grappe: G ? G.l : 0 }, postit.tirage);
//   S.svg : à left/top -20px du post-it ; S.dessous : la place à laisser dessous
//   S.note : { x, y, angle } → la note à left x - l/2, top y, tournée autour de (l/2, 0)
//   S.une[i] : { x, y, angle } → l'étiquette à left x - l/2, top y - 7, tournée autour de (l/2, 7)
//   tailles : note = largeur du texte + 26 et 17 + lignes × 17 + 7 ; une par une = max(34, texte + 16) et 43
//   la largeur maximale du texte de la note : Et.largeurNote(postit.largeur, ilYaDesUneParUne)
```

- Le dessin utilise `currentColor` (l'encre) et `var(--papier)` (les papiers, et l'usure des tampons).
- On recalcule quand le post-it change de taille ou que ses étiquettes changent ; le hasard, lui, ne bouge pas (le tirage).
- `exemple.html` est le meilleur point de départ : il fait tout, dans l'ordre (épingle, haut, contenu, bas, dessous).


## À savoir

- **Même origine** : les masques CSS ne marchent qu'avec des fichiers servis par l'app elle-même (Electron, WebView
  Android avec un schéma d'app, serveur local). En `file://`, les navigateurs les bloquent.
- Les masques marchent dans Chromium (Electron pour Windows, WebView Android) avec les propriétés préfixées `-webkit-mask`.
- **Encre animée** (validée, et désactivable dans les réglages) : un contour peut s'animer s'il est inséré dans la page
  plutôt qu'en masque (chemins avec `pathLength="1"`, `stroke-dasharray: 1`, `stroke-dashoffset` de 1 à 0).
  À faire seulement si l'utilisateur n'a pas coupé les animations (et respecter `prefers-reduced-motion`).
- Polices : IM Fell English (titres), IM Fell DW Pica (texte), IBM Plex Mono (petites informations).
- La DA complète et ses décisions sont dans l'artéfact « Note Book — Design » (pages DA et choix, Post-it, Autocollants, Bibliothèque, Menu, Étiquettes).
