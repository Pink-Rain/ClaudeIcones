// Régénère export/notebook/ (les fichiers de l'app Note Book) depuis le moteur d'encre.
// Usage : node moteur/export-notebook.cjs     (Chromium + Playwright)
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

(async () => {
  const racine = path.join(__dirname, '..', 'export', 'notebook');
  const garder = new Set(['LISEZ-MOI.md', 'exemple.html', 'sceau', 'menu', 'etiquettes']);
  if (fs.existsSync(racine)) for (const f of fs.readdirSync(racine)) if (!garder.has(f)) fs.rmSync(path.join(racine, f), { recursive: true, force: true });
  const navigateur = await chromium.launch();
  const page = await navigateur.newPage();
  page.on('pageerror', (e) => { console.error('Erreur dans la page :', e.message); process.exitCode = 1; });
  await page.goto('file://' + path.join(__dirname, 'export-notebook.html'));
  await page.waitForFunction(() => document.title === 'fini' || document.title === 'erreur', null, { timeout: 600000 });
  const chemins = await page.evaluate(() => Object.keys(window.__fichiers));
  let octets = 0;
  for (let i = 0; i < chemins.length; i += 50) {
    const lot = await page.evaluate((c) => c.map((k) => [k, window.__fichiers[k]]), chemins.slice(i, i + 50));
    for (const [k, v] of lot) {
      const dest = path.join(racine, k);
      fs.mkdirSync(path.dirname(dest), { recursive: true });
      const buf = v.startsWith('data:') ? Buffer.from(v.slice(v.indexOf(',') + 1), 'base64') : Buffer.from(v, 'utf8');
      fs.writeFileSync(dest, buf); octets += buf.length;
    }
  }
  await navigateur.close();
  console.log(chemins.length + ' fichiers, ' + (octets / 1048576).toFixed(1) + ' Mo, dans ' + racine);
  require('./export-sceau.cjs');
  require('./export-menu.cjs');
  require('./export-etiquettes.cjs');
})();
