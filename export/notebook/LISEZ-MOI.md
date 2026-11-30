# Note Book — les fichiers d'encre

Ce dossier contient tout le dessin à la main de Note Book, **déjà dessiné** : contours de post-it, fonds, autocollants.
L'app n'embarque aucun moteur graphique. Elle affiche ces fichiers, colorés par le thème, avec quelques lignes de CSS.

- Les fichiers sont produits par le moteur d'encre du dépôt ClaudeIcones (`moteur/encre.js`), avec la commande
  `node moteur/export-notebook.cjs`. **Ne pas les retoucher à la main** : quand la DA change, on relance l'export.
- `manifest.json` décrit tout : thèmes, proportions, listes, chemins. L'app le lit (ou en recopie les valeurs).
- `exemple.html` est un exemple complet et testé (à ouvrir depuis un serveur) : un post-it de chaque sorte, en Papier et en Nuit.

## Le principe : le numéro de tirage

À sa création, chaque élément (post-it, autocollant) reçoit au hasard un **numéro de tirage**, un entier enregistré avec lui.
Il ne change plus jamais. Chaque élément du dossier existe en **24 variantes** (`01` à `24`) :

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
- `ecolier` et `ecolier-plume` (les deux versions sont encore en comparaison) — une ligne à la fois :
  `fonds/{fond}/lignes/{nn}.svg`, un calque de 8 px de haut sur toute la largeur, posé sous chaque ligne de texte
  (centré environ 6 px sous la ligne de base), une variante différente par ligne (`variante(tirage, k)`).
  Une fois sur deux (`tirage % 2`), une marge : `fonds/{fond}/marge/{nn}.svg`, 8 px de large, toute la hauteur, à 8 px du bord gauche.

### Autocollants — `autocollants/{autocollant}/{nn}.svg`
`oeil`, `cle`, `etoile`, `cafe`, `hachures` (provisoires). Ils ont des parties **couleur papier** (la pastille) :
on les insère donc **dans la page** (le texte du SVG dans le DOM, pas en masque ni en `<img>`), dans un conteneur
avec `color: var(--encre)` ; le SVG utilise `currentColor` et `var(--papier)`. Ils se redimensionnent librement
(le dessin garde ses proportions). Les types d'autocollants et leur taille réglable sont en cours de conception.

## À savoir

- **Même origine** : les masques CSS ne marchent qu'avec des fichiers servis par l'app elle-même (Electron, WebView
  Android avec un schéma d'app, serveur local). En `file://`, les navigateurs les bloquent.
- Les masques marchent dans Chromium (Electron pour Windows, WebView Android) avec les propriétés préfixées `-webkit-mask`.
- **Encre animée** (validée, et désactivable dans les réglages) : un contour peut s'animer s'il est inséré dans la page
  plutôt qu'en masque (chemins avec `pathLength="1"`, `stroke-dasharray: 1`, `stroke-dashoffset` de 1 à 0).
  À faire seulement si l'utilisateur n'a pas coupé les animations (et respecter `prefers-reduced-motion`).
- Polices : IM Fell English (titres), IM Fell DW Pica (texte), IBM Plex Mono (petites informations).
- La DA complète et ses décisions sont dans l'artéfact « Note Book — Design » (pages DA et choix, Post-it, Autocollants).
