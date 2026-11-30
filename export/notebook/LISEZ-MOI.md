# Note Book — les fichiers d'encre

Ce dossier contient tout le dessin à la main de Note Book, **déjà dessiné** : contours de post-it, fonds, autocollants.
L'app n'embarque aucun moteur graphique. Elle affiche ces fichiers, colorés par le thème, avec quelques lignes de CSS.

- Les fichiers sont produits par le moteur d'encre du dépôt ClaudeIcones (`moteur/encre.js`), avec la commande
  `node moteur/export-notebook.cjs`. **Ne pas les retoucher à la main** : quand la DA change, on relance l'export.
- `manifest.json` décrit tout : thèmes, proportions, listes, chemins. L'app le lit (ou en recopie les valeurs).
- `exemple.html` est un exemple complet et testé (à ouvrir depuis un serveur) : un post-it de chaque sorte, en Papier et en Nuit,
  avec des autocollants posés, étirés et tournés.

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

## À savoir

- **Même origine** : les masques CSS ne marchent qu'avec des fichiers servis par l'app elle-même (Electron, WebView
  Android avec un schéma d'app, serveur local). En `file://`, les navigateurs les bloquent.
- Les masques marchent dans Chromium (Electron pour Windows, WebView Android) avec les propriétés préfixées `-webkit-mask`.
- **Encre animée** (validée, et désactivable dans les réglages) : un contour peut s'animer s'il est inséré dans la page
  plutôt qu'en masque (chemins avec `pathLength="1"`, `stroke-dasharray: 1`, `stroke-dashoffset` de 1 à 0).
  À faire seulement si l'utilisateur n'a pas coupé les animations (et respecter `prefers-reduced-motion`).
- Polices : IM Fell English (titres), IM Fell DW Pica (texte), IBM Plex Mono (petites informations).
- La DA complète et ses décisions sont dans l'artéfact « Note Book — Design » (pages DA et choix, Post-it, Autocollants).
