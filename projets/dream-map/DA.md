# Feuille de DA — Grimoire · Dream Map

Appli de **journal de rêves et de suivi du sommeil, posée sur une carte du monde**.
Planche visuelle : [`planches/dream-map-da.png`](../../planches/dream-map-da.png).

> Cette DA est propre à Dream Map. Le moteur sert aussi à d'autres projets (Eraser, etc.)
> qui ont leur propre DA : ne rien en reprendre ici par défaut, et inversement.

## 1. L'ambiance en une phrase
**Une nuit douce, au crépuscule pastel, précieuse sans être lourde, et mignonne.**
Le précieux vient de l'or rose et de l'émail ; la douceur, des pastels et des formes rondes ;
le rêve, des étoiles, des lunes et des nuages nacrés.

## 2. Le logo
- **Retenu : Crépuscule · double filet.** Un globe en émail dont le ciel va de l'indigo (haut)
  à la pêche (bas) ; les continents n'existent qu'en points lumineux reliés en fausses
  constellations ; deux filets d'or rose l'entourent, le ciel « respire » entre les deux.
- Fichiers : `icones/logo/final/` (PNG détouré 512 → 16, `favicon.ico`, icônes d'appli opaques
  sur indigo pour iOS / Android). Source : `moteur/logos-crepuscule.js`, variante `double-filet`.
- Le vide entre les deux filets est transparent : sur fond clair, ce fond apparaît entre les fils.
- Taille maxi du rendu : 512 px (grille du moteur).

## 3. Couleurs

### Interface (relevées sur l'appli)
| Rôle | Hex |
|---|---|
| Nuit, en-tête | `#090917` |
| Panneaux | `#100e22` |
| Cartes | `#1a1733` |
| Carte du monde (centre → bord) | `#221e45` → `#1f1c3f` → `#120f26` |
| Traits, bordures | `#39335c` |
| **Abricot** (boutons, onglet actif) | `#dc8d4a` |
| Crème (texte) | `#f1e4cc` |
| Texte secondaire | `#988ea8` |
| Brume des lieux | `#4c5886` |
| Danger (supprimer) | `#e27482` |

### Icônes
| Rôle | Hex |
|---|---|
| **Or rose** (glyphes, filets) | `#d49a84` (clair `#ecc0aa`, sombre `#9a5e4e`) |
| **Émail crépuscule** (dégradé, haut → bas) | `#181438` → `#3a2e70` → `#8c6096` → `#de9684` |
| Encre indigo (icônes posées sur l'abricot) | `#2c2250` |
| Nacre (nuages) | `#f6f2fc` → `#c4b4e0` |
| Pastels d'appoint | lavande `#b29ee6`, rose `#ec9aba`, pêche `#f6b890`, menthe `#8cc4a0` |

## 4. Matières et rendu
- **Or rose** : métal 0,95, rugosité 0,28. Pour les glyphes (+, ×, chevrons, flèches…) et les filets.
- **Émail** : verre lisse en dégradé, jamais texturé. Le crépuscule est la matière signature.
- **Nacre** : nuages, oreillers, médaillons clairs.
- Rendu du moteur de relief : lumière clé en haut à gauche, lumière d'appoint froide en bas à droite,
  usure quasi nulle (0,05), grain très faible, pas d'ombre portée, **détourage net** (aucun halo
  semi-transparent autour de l'icône).
- PNG 512 × 512 fond transparent, puis 256, 128, 64, 48, 32, 24, 16.

## 5. Motifs
- **Le double filet** d'or rose : cerclage des éléments ronds importants (logo, gros bouton
  « Ajouter », bouton « Note vocale »).
- **Étincelle à 4 branches** : touche de magie (nouvelle version, clarté 5, recentrer).
- **Constellation** : points lumineux reliés par des traits fins.
- **Croissant de lune** d'or rose, **nuages nacrés**, **médaillons de ciel** (moments de la journée,
  qualité du sommeil).

## 6. Typographie
Serif élégante (les maquettes utilisent EB Garamond, OFL, dans `moteur/fonts/`) ;
« GRIMOIRE » en petites capitales très espacées au-dessus de « Dream Map ».

## 7. Familles d'icônes (pour ne pas dessiner deux fois le même sens)
| Famille | Sert à | Exemple |
|---|---|---|
| Étoile + nuage | Clarté du rêve (1 → 5) | étoile cachée → étoile éclatante |
| Phases de lune (or rose) | Lucidité (0 → 5) | nouvelle lune → pleine lune |
| Médaillon de ciel de nuit | Qualité du sommeil (1 → 5) | orage → nuit étoilée |
| Médaillon de paysage | Moments de la journée | aube, journée, crépuscule, nuit |
| Piles | Énergie au réveil (1 → 5) | du corail au vert |
| Météo pastel | Météo du rêve | soleil … arc-en-ciel |
| Émojis Fluent désaturés (× 0,68) | Humeur | 18 émotions |
| Glyphes or rose | Actions | ajouter, fermer, coché, flèches… |

## 8. Réutiliser les icônes : oui, sans demander
**Une icône sert partout où son sens est le même.** La réutiliser à un autre endroit est voulu, pas une
exception : pas besoin de demander l'accord. On ne dessine une nouvelle icône que pour un **sens nouveau**
(ou une version « -encre » quand elle se pose sur l'abricot). Réutilisations déjà validées, par exemple :

| Icône | Aussi utilisée pour |
|---|---|
| `compte-lieux` | « Lieux visités » |
| `compte-personnes` | « Personnes croisées » |
| `imaginaire` | les tuiles « Imaginaires » (lieux et personnes) |
| `modifier` | le bouton « ✎ Modifier » des fiches |
| `lieu-reel`, `imaginaire`, `vehicule`, `personne` | les choix « Nature » des fiches |
| `lucidite-b-0…5` | la lucidité sur les cartes des rêves (à la place de ◔ ◑ ●) |
| `qualite-*`, `energie-*`, `humeur-*` | les nuits sur la fiche d'une personne |
| `sieste` | les « Rêves de sieste » |
| `le-plus` | « Le plus visité » et « La plus présente » |
| `lune-crepuscule`, `lune-contour`, `sommeil` | les filtres Rêves, Notes rapides, Sommeils |

## 9. Règles apprises (retours sur les essais)
1. **Une idée claire par icône**, silhouette lisible à 24 px (ce qui n'empêche pas de la réutiliser, voir §8).
2. **Jamais de sombre sur sombre** : fond clair → traits encre ; fond sombre → traits crème ou or.
3. **Pas de textures bruitées** (lave, gaz, givre…) : des aplats lisses en dégradé.
4. **Exagérer** quand on dessine des visages (yeux, bouche, joues).
5. Sur l'abricot, utiliser la version **« -encre »** (l'or rose ne ressort pas).
6. Les **échelles 1 → 5** progressent à la fois par la couleur et par un élément qui apparaît.
7. Un anneau ou un accessoire ne **croise jamais un visage**.
8. Pas de forme ambiguë (une main au doigt levé a été lue comme un doigt d'honneur).
9. Pas d'imitation de logos de marque : YouTube = tuile vidéo corail générique ;
   « Se connecter avec Google » = le « G » officiel de Google (règles de Google).
10. Rester mignon et doux : pastels, formes rondes, joues roses.

## 10. Ce qui a été essayé et écarté
Versions plates en SVG (jugées laides), lune or rose de l'en-tête, gros boutons de zoom ronds,
« Nouveau rêve » trop gros, oreillers pour la qualité, main au doigt levé, émojis redessinés
(étoiles, nuages, planètes texturées), émojis recolorés en pastel (gardés dans
`icones/humeur-fluent/crepuscule/` pour mémoire), arc-en-ciel à bandes.

## 11. Livrables et code
- Zip de livraison : logo + toutes les icônes validées en 8 tailles + `LISEZMOI.txt`.
- Icônes validées : `icones/ui/pret/<taille>/` (liste `READY` dans `moteur/logos-ui.js`).
- Humeur : `icones/humeur-fluent/desature/` (licence MIT de Microsoft à garder avec les fichiers).
- Pages d'aperçu : `moteur/maquette-ui.html` (écrans de l'appli), `moteur/nouvelles.html`,
  `moteur/logos.html?set=…`, `moteur/maquette-app.html?set=crepuscule`.
