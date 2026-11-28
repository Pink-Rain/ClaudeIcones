# ClaudeIcones — moteur de relief, plusieurs projets

Un seul moteur de rendu en relief (dans `moteur/`), dont je me sers pour **plusieurs projets**.
**Chaque projet a sa propre direction artistique, et elles ne se ressemblent pas** : matières, palette,
lumière, étalonnage et règles changent d'un projet à l'autre. Ne pas reprendre la DA d'un projet
pour un autre sans qu'on le demande.

| Projet | DA en bref | Feuille de DA | Dossiers |
|---|---|---|---|
| **Eraser** (jeu) | dark medieval fantasy : tokens, cadres, boutiques, armurerie, objets « Relique » ; métaux patinés, étalonnage ancien | section [Eraser](#eraser) ci-dessous | `icones/armes/`, `icones/objets/`, planches `recap-*`, `armurerie-*`, `objets-*` |
| **Grimoire · Dream Map** (appli) | journal de rêves et de sommeil sur une carte du monde ; nuit douce, or rose, émail crépuscule, pastels, mignon | [`projets/dream-map/DA.md`](projets/dream-map/DA.md) · planche [`planches/dream-map-da.png`](planches/dream-map-da.png) | `icones/logo/`, `icones/ui/`, `icones/humeur*/`, `icones/ui-a-valider/` |

Les briques du moteur (relief, lumières, matières, formes) sont communes ; chaque projet a ses
propres modules par-dessus (voir « Le moteur » plus bas).

---

# Eraser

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

---

# Grimoire · Dream Map

Feuille de DA : [`projets/dream-map/DA.md`](projets/dream-map/DA.md). Planche : `planches/dream-map-da.png`.

## Logo (`icones/logo/`)
- `icones/logo/logo.png` : PNG 512 × 512 fond transparent. La Terre (Atlantique) dans un croissant de lune
  en laque indigo, cerclage d'or, cinq étoiles d'or suspendues qui éclairent le globe.
  Code : `moteur/logo.js`, aperçu `moteur/logo.html` (fond sombre, fond clair, 128/64/32 px),
  export PNG : `moteur/logo.html?export=1` (data URL dans `<pre id="out">`).
- Continents : `moteur/logo-geo.js`, chemins SVG précalculés (Natural Earth 50m, projection orthographique)
  par `moteur/gen-logo-geo.mjs` (node + `world-atlas`, `d3-geo`, `topojson-client`) ; changer le cadrage :
  `node gen-logo-geo.mjs logo-geo.js <lon> <lat> <zoom>`.
- `icones/logo/pistes/` : 5 pistes pour l'appli (journal de rêves, suivi du sommeil, carte du monde),
  PNG 512 × 512 détourés (fond transparent) : `nuit-sur-le-monde`, `epingle-de-lune`, `constellations`,
  `terre-endormie`, `astrolabe`. Planche : `planches/logos-5-pistes.png`.
  Code : `moteur/logos.js`, aperçu `moteur/logos.html` (damier, fonds sombre / clair, 64 et 32 px ;
  `?only=astrolabe|constellations`, `?export=1`). La Terre y est lue pixel par pixel dans
  `moteur/world-mask.js` (masque équirectangulaire 2048 × 1024, généré par `moteur/gen-world-mask.mjs`).
- `icones/logo/etoiles/` : série « continents en étoiles » (5 pistes centrées, sans lune ajoutée) :
  `ciel-monde`, `phase`, `planisphere`, `orbite`, `oeil-des-reves`. Planche : `planches/logos-etoiles.png`.
  Code : `moteur/logos-etoiles.js`, aperçu `moteur/logos.html?set=etoiles` (`&export=1` pour les PNG).
- `icones/logo/ciel-monde/` : le logo retenu (Ciel-monde) décliné en 12 directions artistiques, mêmes étoiles :
  `or`, `sans-bord`, `cuivre`, `argent`, `bronze-antique`, `parchemin`, `cyanotype`, `encre-or`, `aube`,
  `bois-laiton`, `obsidienne-nacre`, `neon`. Planche : `planches/logos-ciel-monde-DA.png`.
  Code : `moteur/logos-ciel.js`, aperçu `moteur/logos.html?set=ciel`.
- `icones/logo/app/` : Ciel-monde dans la DA de l'appli (nuit indigo, abricot, crème), mêmes étoiles :
  `glyphe-creme`, `glyphe-ambre`, `pastille-nuit`, `pastille-ambre`, `tuile` en SVG + PNG 1024,
  `relief-app` en PNG 512. Les `*-petit.svg` sont redessinés pour ≤ 48 px (trame de points, traits épais).
  Code : `moteur/logos-app.js` ; maquettes (en-tête, lancement, accueil, onglets, tailles) :
  `moteur/maquette-app.html` (`?export=1`), planche `planches/logo-maquette-app.png`.
  Police des maquettes : EB Garamond (OFL), dans `moteur/fonts/`.
- `icones/logo/aube/` : « Aube pastel » (Ciel-monde) déclinée, rendu relief, PNG 512 détourés :
  `aube`, `aube-sans-bord`, `aube-abricot`, `crepuscule`, `lever-de-soleil`, `aube-encree`, `aurore`,
  `aube-brumeuse`, `aube-fine`. Code : `moteur/logos-aube.js` ; maquettes dans l'appli :
  `moteur/maquette-app.html?set=aube`, planche `planches/logo-aube-maquettes.png`.
- `icones/logo/crepuscule/` : « Crépuscule » (série Aube) avec 18 bordures, PNG 512 détourés. Code :
  `moteur/logos-crepuscule.js` ; maquettes `moteur/maquette-app.html?set=crepuscule`,
  planches `planches/logo-crepuscule-grille.png` et `planches/logo-crepuscule-bordures.png`.
- **Logo retenu** : Crépuscule · double filet → `icones/logo/final/`
  `dream-map-logo-512.png` (détouré) et ses tailles 256 / 192 / 128 / 64 / 48 / 32 / 16 ;
  `favicon.ico` (16, 32, 48) ; icônes opaques sur fond indigo pour iOS / Android :
  `apple-touch-icon.png` (180), `app-icon-192.png`, `app-icon-512.png`.
  Source : `moteur/logos-crepuscule.js`, variante `double-filet`.

## Kit d'interface (`icones/ui/`)
Icônes PNG 512 × 512 détourées, dans la DA du logo (or rose en relief, émail crépuscule, double filet).
- **`icones/ui/pret/<taille>/`** : les 78 icônes retenues, prêtes à l'emploi en 512, 256, 128, 64, 48, 32, 24 et 16 px
  (liste `READY` de `moteur/logos-ui.js`) : lunes crépuscule et contour, boussole sans fond, réglages sans fond,
  zoom + / − et recentrer « fin », nouveau rêve B, vue PC, retour, carte, journal, micro, téléphone, fiche du rêve,
  médias (lien B), lucidité B, sommeil (lit, coucher, endormissement, réveil, lever), clarté 1 à 5,
  humeur (17 visages : colère … fou rire), météo (11 : soleil … arc-en-ciel). Les `*-encre` vont sur les boutons abricot.
- **`icones/ui/`** : toutes les sources 512 (y compris les premières versions de la boussole et des réglages).
- Code : `moteur/logos-ui.js` (liste `READY` = validées) ; maquettes Carte, Journal, Note rapide, fiche du rêve :
  `moteur/maquette-ui.html` (`?export=1`), planche `planches/kit-interface.png`.

## Humeur : explorations (`icones/humeur-propals/`)
Une émotion (la joie, poussée à l'extrême) déclinée en 16 personnages pour choisir une famille avant de
dessiner les 18 émotions : classique, lune, étoile, nuage, planète, mouton, grenouille, chat, hibou, fantôme,
monstre, trait simple, bulle croquis, oreiller, méduse, champignon. Code : `moteur/logos-emoji.js`,
page `moteur/propals.html` (`?export=1`), planches `planches/humeur-propals-joie*.png`.

## Humeur, DA ciel (`icones/humeur/`)
18 émotions (colère, dégoût, pleurs, peur, soupir, tristesse, ennui, agacement, gêne, ironie, gloussement,
tendresse, amour, cool, émerveillement, joie, fou rire, sourire) × 3 familles : `etoile-*`, `nuage-*`,
`planete-*` (planètes toutes uniques). Traits exagérés. Code : `moteur/logos-humeur.js`, page
`moteur/humeur.html` (`?fam=etoile|nuage|planete`, `?export=1`), planches `planches/humeur-*.png`.

## Humeur retenue : émojis d'origine (`icones/humeur-fluent/`)
Les 18 émojis de référence (Microsoft Fluent Emoji 3D, licence MIT : `LICENSE-fluentui-emoji.txt`, à garder
avec les fichiers), **légèrement désaturés** (saturation × 0,68) : `desature/`, et dans
`icones/ui/pret/<taille>/humeur-*.png`. Script : `moteur/desature-fluent.cjs`.
Essai écarté gardé pour mémoire : recoloration crépuscule pastel (`crepuscule/`, script `moteur/recolor-fluent.cjs`).

## Moments de la journée
`icones/ui/moment-aube`, `-journee`, `-crepuscule`, `-nuit` : médaillons de ciel (code `moteur/logos-ui.js`),
planche `planches/moments.png`.

## Icônes à valider (`icones/ui-a-valider/`)
Série 2 à valider (journal et lecture) : enregistrer (+ encre), page-precedente / page-suivante, rechercher,
aujourdhui, filtre-tout / filtre-lucides (+ encre), marque-reve, marque-sommeil, deplier, replier, voir-carte,
etiquette, compte-lieux / -personnes / -notes. Planche `planches/nouvelles-icones-2.png`.
Propositions écartées gardées : qualité en lune endormie (`qualite-lune-*`),
glisser avec la main (`glisser-main`). Validées : qualité 1-5 (ciel de la nuit), glisser (épingle), énergie, vidéo. Les 28 autres sont validées : `icones/ui/` et zip.
Page : `moteur/nouvelles.html`, planches `planches/nouvelles-icones*.png`.

---

# Le moteur (`moteur/`), commun aux projets
Tout tourne dans un navigateur, en canvas 512 × 512, sans dépendance.

**Commun** :
- `relief.js` : moteur de relief (albédo, hauteur, matière, lumières, ombres portées,
  reflets, patine et usure par matière, tonemap). `Relief.createLayers()`, `Relief.render()`, `Relief.compose()`.
- `helpers.js` : formes (plumes, crânes, gemmes, chaînes, runes…).
- `props.js` : objets (livres, bougies, fioles, armes, tonneaux, roues…).
- `armory.js` : sa boîte à outils `Armory.kit` (métaux, halos, repères) sert aussi à Dream Map.
- Les réglages de rendu (lumières, usure, étalonnage) se passent à `Relief.render()` : c'est là que
  chaque projet impose sa DA, pas dans le moteur.

**Propre à Eraser** :
- `props-strange.js` : accessoires étranges (corbeau, cage, boule de cristal, bocal à œil, tarot, breloques).
- `base.js` : tokens de base. `frames*.js` : cadres épiques.
- `stalls.js` (symboles, planches), `shops2.js` (pack 1), `shops3.js` (pack 2), `backdrops.js` (fonds A et B).
- `armory.js` + `weapons.js` (armurerie), `items.js` (objets).

**Propre à Dream Map** : `logo*.js`, `logos*.js` (logo et ses pistes), `logos-ui.js` (kit d'interface),
`logos-humeur.js`, `logos-emoji.js`, `logos-kawaii.js` (essais d'humeur), `world-mask.js`, `logo-geo.js`
(la Terre), `maquette-*.html`, `nouvelles.html`, `humeur.html`, scripts `*-fluent.cjs`,
`planche-da-dream-map.cjs` (planche de DA).

## Voir et régénérer les planches (Eraser)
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
Donne ce dépôt à une session Claude Code et dis-lui **sur quel projet tu travailles**, par exemple :
« lis le README et `projets/dream-map/DA.md`, on travaille sur Dream Map ». Chaque projet a sa DA :
la session ne doit pas mélanger celle d'Eraser et celle de Dream Map.
