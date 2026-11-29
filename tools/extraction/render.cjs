const { chromium } = require('playwright'); const fs = require('fs');
(async () => {
  const [,, sceneP, texP, outP, animsCsv, flip, scale] = process.argv;
  const b = await chromium.launch(); const pg = await b.newPage();
  pg.on('pageerror', e => console.log('ERR', e.message));
  await pg.goto('file://' + __dirname + '/render.html');
  const scene = JSON.parse(fs.readFileSync(sceneP)); const texs = {};
  const paths = new Set(scene.meshes.map(m => m.tex).filter(Boolean)); if (!paths.size) paths.add(texP);
  for (const p of paths) texs[p] = 'data:image/png;base64,' + fs.readFileSync(p).toString('base64');
  for (const m of scene.meshes) if (!m.tex) m.tex = texP;
  if (process.env.ZONES) await pg.evaluate(() => { window.ZONES = 1; window.NO_COLOR = 1; });
  await pg.evaluate(async ([s, t]) => setup(s, t), [scene, texs]);
  if (process.env.CONTACT) { const u = await pg.evaluate(([a, f, s, c]) => contact(a, s, f, c), [animsCsv.split(','), flip === '1', +scale, +process.env.CONTACT]);
    fs.writeFileSync(outP + '.png', Buffer.from(u.split(',')[1], 'base64')); await b.close(); return; }
  let r;
  if (process.env.BOX) {
    const specs = animsCsv.split(',').map(t => { const [name, max, out] = t.split(':'); return { name, max: max ? +max : 0, out: out || name }; });
    // BOX=auto : boîte = union des bornes des animations demandées (effets de sorts), marge de 4 unités (+ PAD, pour le contour) ;
    // une animation aux bornes aberrantes (sommet à 1e38 dans certains squelettes) : bornes sans ces pièces-là (boundsSain), sinon elle ne compte pas
    const box = process.env.BOX === 'auto'
      ? await pg.evaluate(([sp, f, pad]) => { let b = [1e9, 1e9, -1e9, -1e9]; for (const x of sp) { let c = bounds(x.name, f); if (c.some(v => Math.abs(v) > 800)) c = boundsSain(x.name, f); if (c.some(v => Math.abs(v) > 800)) continue; b = [Math.min(b[0], c[0]), Math.min(b[1], c[1]), Math.max(b[2], c[2]), Math.max(b[3], c[3])]; } const m = 4 + pad; return [b[0] - m, b[1] - m, b[2] + m, b[3] + m]; }, [specs, flip === '1', +process.env.PAD || 0])
      : process.env.BOX.split(',').map(Number);
    // planche trop haute pour un canevas (gros monstre, beaucoup d'animations) : rendue en plusieurs morceaux de même cellule,
    // écrits <sortie>.png, <sortie>~1.png… (trim_pack.py les reprend ensemble, séparés par des virgules)
    const morceaux = async sp => {
      const x = await pg.evaluate(([sp, f, s, bx]) => sheetFixed(sp, s, f, bx, 4096), [sp, flip === '1', +scale, box]);
      if (x.url.length > 100 || sp.length < 2) return [x];
      const m = Math.ceil(sp.length / 2); return [...await morceaux(sp.slice(0, m)), ...await morceaux(sp.slice(m))];
    };
    const parts = await morceaux(specs);
    parts.slice(1).forEach((x, i) => {
      fs.writeFileSync(`${outP}~${i + 1}.png`, Buffer.from(x.url.split(',')[1], 'base64'));
      fs.writeFileSync(`${outP}~${i + 1}.json`, JSON.stringify({ frames: x.frames, meta: { image: require('path').basename(outP) + `~${i + 1}.png`, size: {}, scale: '1', cell: x.cell, origin: x.origin } }));
    });
    r = parts[0];
  } else r = await pg.evaluate(([a, f, s]) => sheet(a, s, f, 4), [animsCsv.split(','), flip === '1', +scale]);
  fs.writeFileSync(outP + '.png', Buffer.from(r.url.split(',')[1], 'base64'));
  fs.writeFileSync(outP + '.json', JSON.stringify({ frames: r.frames, meta: { image: require('path').basename(outP) + '.png', size: {}, scale: '1', cell: r.cell, origin: r.origin } }, null, 1));
  console.log('cell', r.cell, 'origin', r.origin);
  await b.close();
})();
