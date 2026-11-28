// Fluent Emoji d'origine, légèrement désaturés (formes et couleurs inchangées).
// usage : node desature-fluent.cjs dossier-source dossier-sortie [facteur=0.68]
const sharp = require(process.env.SHARP || 'sharp'); const fs = require('fs');
const [,, src, out, k = '0.68'] = process.argv;
const IDS = ['colere','degout','pleurs','peur','soupir','tristesse','ennui','agacement','gene','ironie','gloussement','tendresse','amour','cool','emerveille','joie','fou-rire','sourire'];
(async () => { fs.mkdirSync(out, { recursive: true });
  for (const id of IDS) await sharp(`${src}/${id}.png`).modulate({ saturation: +k }).png().toFile(`${out}/${id}.png`);
  console.log('ok', IDS.length); })();
