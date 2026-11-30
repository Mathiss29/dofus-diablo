// « Ordres téléphone : » 4B : position (coordonnées de carte) de chaque sous-zone de chasse de la V1, pour la choisir sur
// la carte peinte officielle. Moyenne des cartes extérieures de la sous-zone dans public/assets/mondes/<zone>/monde.json.
// Usage : node tools/ordres/positions.mjs (réécrit src/data/ordres.json › positions).
import { readFileSync, writeFileSync } from 'node:fs';
const f = new URL('../../src/data/ordres.json', import.meta.url), o = JSON.parse(readFileSync(f, 'utf8'));
const pos = {};
for (const [zone, subs] of Object.entries(o.chasse)) {
  const m = JSON.parse(readFileSync(new URL(`../../public/assets/mondes/${zone}/monde.json`, import.meta.url), 'utf8'));
  for (const s of subs) {
    const l = m.maps.filter(c => c.sub === s && !c.inside);
    if (l.length) pos[s] = [+(l.reduce((a, c) => a + c.x, 0) / l.length).toFixed(1), +(l.reduce((a, c) => a + c.y, 0) / l.length).toFixed(1)];
  }
}
// réécrit seulement la ligne « positions » (le reste du fichier garde sa mise en page)
const ligne = `  "positions": ${JSON.stringify(pos)}`;
let t = readFileSync(f, 'utf8').replace(/,\n  "positions": .*\n/, '\n');
t = t.replace(/\n}\s*$/, `,\n${ligne}\n}\n`);
JSON.parse(t);
writeFileSync(f, t);
console.log(pos);
