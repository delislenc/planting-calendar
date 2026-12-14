// Build the stored soil map: for every 1 km square of England and Wales, the BGS soil parent material and the soil most
// likely to sit on it, used where Soilscapes has no soil type (most built-up areas: 58% of postcodes).
//   node build-soil.mjs <folder holding SoilParentMateriall_V1_portal1km.shp and .dbf>
// Sources: BGS Soil Parent Material Model 1 km (Open Government Licence; https://www.bgs.ac.uk/?wpdmdl=72034) and
// Cranfield Soilscapes, read at random points through the same service the page uses.
// Method: take the 15 nearest points Soilscapes has mapped on the same parent material (within 60 km), and use their
// commonest texture and drainage, nearer points counting for more. Tested on points left out with everything within 5 km
// (or 25 km) of them; the result is printed. BGS texture read directly is no better than assuming loam.
// Output: ../soil/<e>_<n>.bin, one gzipped JSON file per 100 km National Grid square, and ../soil/meta.json
import fs from 'fs'; import path from 'path'; import zlib from 'zlib'; import { fileURLToPath } from 'url'; import { osgb } from './osgb.mjs';
const HERE = path.dirname(fileURLToPath(import.meta.url)), OUT = path.join(HERE, '..', 'soil'), SRC = process.argv[2], TRIES = 16000, N = 15, MAX = 60000;
if (!SRC) throw new Error('Usage: node build-soil.mjs <folder holding SoilParentMateriall_V1_portal1km.shp and .dbf>');
const html = fs.readFileSync(path.join(HERE, '..', 'index.html'), 'utf8'), cut = (s, e) => { const a = html.indexOf(s), b = html.indexOf(e, a); if (a < 0 || b < 0) throw new Error(`"${s}" not found in index.html`); return html.slice(a, b); };
const { classifySoil, TEX, DRAIN } = new Function(cut('const TEX = {', '/* ------------------------- 4.') + '\nreturn { classifySoil, TEX, DRAIN };')();
const URL0 = html.match(/const SOILSCAPES_URL = '([^']+)'/)[1];

// ---- BGS squares, by kilometre ----
const bgs = new Map();
{
  const f = path.join(SRC, 'SoilParentMateriall_V1_portal1km'), b = fs.readFileSync(f + '.dbf'), s = fs.readFileSync(f + '.shp'), n = b.readUInt32LE(4), hl = b.readUInt16LE(8), rl = b.readUInt16LE(10), F = {};
  for (let p = 32, o = 1; b[p] !== 13; p += 32){ F[b.toString('latin1', p, p + 11).replace(/\0.*/, '')] = [o, b[p + 16]]; o += b[p + 16]; }
  const get = (i, k) => b.toString('latin1', hl + i * rl + F[k][0], hl + i * rl + F[k][0] + F[k][1]).trim();
  for (let i = 0, p = 100; i < n; i++, p += 8 + s.readInt32BE(p + 4) * 2){
    const e = Math.floor((s.readDoubleLE(p + 12) + s.readDoubleLE(p + 28)) / 2000), m = Math.floor((s.readDoubleLE(p + 20) + s.readDoubleLE(p + 36)) / 2000);
    bgs.set(`${e}_${m}`, { e, m, pm: get(i, 'ESB_DESC'), tex: get(i, 'SOIL_TEX'), depth: get(i, 'SOIL_DEPTH'), lime: get(i, 'CARB_CNTNT') });
  }
  console.log(bgs.size, 'BGS squares');
}
// ---- Soilscapes at random points (the same points every time) ----
const cache = path.join(HERE, '.cache', `soilscapes-${TRIES}.json`); let pts;
if (fs.existsSync(cache)) pts = JSON.parse(fs.readFileSync(cache));
else {
  let seed = 7, i = 0; const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648, list = Array.from({ length: TRIES }, () => [+(50 + rnd() * 5.7).toFixed(5), +(-5.6 + rnd() * 7.3).toFixed(5)]); pts = [];
  await Promise.all(Array.from({ length: 6 }, async () => { while (i < list.length){ const [la, lo] = list[i++];
    for (let a = 0; ; a++) try {
      const j = await (await fetch(`${URL0}/0/query?geometry=${lo},${la}&geometryType=esriGeometryPoint&inSR=4326&spatialRel=esriSpatialRelIntersects&outFields=SOILSCAPE&returnGeometry=false&f=json`, { signal: AbortSignal.timeout(20000) })).json();
      if (j.error) throw new Error(JSON.stringify(j.error)); const s = j.features?.[0]?.attributes.SOILSCAPE; if (s) pts.push([la, lo, s]); break;
    } catch (e){ if (a >= 4) throw new Error(`Soilscapes at ${la}, ${lo}: ${e.message}`); await new Promise(r => setTimeout(r, 2000 * (a + 1))); } } }));
  fs.mkdirSync(path.dirname(cache), { recursive: true }); fs.writeFileSync(cache, JSON.stringify(pts));
}
const land = pts.map(([la, lo]) => osgb(la, lo)), P = pts.filter(p => !/^\s*(unclassified|water)/i.test(p[2])).map(([la, lo, s]) => { const [e, n] = osgb(la, lo), t = classifySoil({ name: s }, null); return { e, n, c: `${t.texture}/${t.drainage}`, pm: bgs.get(`${Math.floor(e / 1000)}_${Math.floor(n / 1000)}`)?.pm }; });
console.log(pts.length, 'land points,', P.length, 'with a soil type');
// ---- the estimate ----
const by = new Map(); for (const p of P) if (p.pm && p.pm !== 'NA') (by.get(p.pm) || by.set(p.pm, []).get(p.pm)).push(p);
function pick(list, e, n, gap){
  const near = list.map(p => [Math.hypot(p.e - e, p.n - n), p.c]).filter(x => x[0] > gap && x[0] < MAX + gap).sort((a, b) => a[0] - b[0]).slice(0, N); if (near.length < 3) return null;
  const c = {}; let sum = 0; for (const [d, k] of near){ const w = 1 / (d + 5000); c[k] = (c[k] || 0) + w; sum += w; }
  const [k, w] = Object.entries(c).sort((a, b) => b[1] - a[1])[0]; return { c: k, share: w / sum };
}
const estimate = (e, n, pm, gap = -1) => (pm && pm !== 'NA' && pick(by.get(pm) || [], e, n, gap)) || pick(P, e, n, gap);   // too few on this parent material: nearest points of any
for (const [lab, f] of [['assume loam', () => 'loam/free'], ['estimate, nothing within 5 km', p => estimate(p.e, p.n, p.pm, 5000)?.c], ['estimate, nothing within 25 km', p => estimate(p.e, p.n, p.pm, 25000)?.c]]){
  let ok = 0, t = 0, d = 0, wet = 0, nWet = 0, days = 0, n = 0; for (const p of P){ const r = f(p); if (!r) continue; n++; const [a, b] = r.split('/'), [x, y] = p.c.split('/'); ok += r === p.c; t += a === x; d += b === y; days += Math.abs(TEX[a].spring - TEX[x].spring); if (y !== 'free'){ nWet++; wet += b === 'free'; } }
  const q = v => (100 * v / n).toFixed(0) + '%'; console.log(`${lab.padEnd(32)} n ${n}: both right ${q(ok)}, texture ${q(t)}, drainage ${q(d)}, spring dates out by ${(days / n).toFixed(1)} days on average; of the wetter soils, called free-draining ${(100 * wet / nWet).toFixed(0)}%`);
}
// ---- files ----
const CL = Object.keys(TEX).flatMap(t => Object.keys(DRAIN).map(d => `${t}/${d}`)), tiles = new Map(); let done = 0, none = 0;
const cellLand = new Set(land.map(([e, n]) => `${Math.floor(e / 20000)}_${Math.floor(n / 20000)}`));   // keep squares near England and Wales
for (const q of bgs.values()){
  const a = Math.floor(q.e / 20), b = Math.floor(q.m / 20); let near = false; for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) near ||= cellLand.has(`${a + i}_${b + j}`); if (!near) continue;
  const r = estimate(q.e * 1000 + 500, q.m * 1000 + 500, q.pm); if (!r){ none++; continue; }
  const k = `${Math.floor(q.e / 100)}_${Math.floor(q.m / 100)}`; if (!tiles.has(k)) tiles.set(k, { v: 1, combos: [], ix: new Map(), sq: {} });
  const T = tiles.get(k), name = [q.pm, q.tex, q.depth, q.lime].join('|'); if (!T.ix.has(name)){ T.ix.set(name, T.combos.length); T.combos.push([q.pm, q.tex, q.depth, q.lime]); }
  T.sq[(q.m % 100) * 100 + q.e % 100] = [T.ix.get(name), CL.indexOf(r.c), Math.round(r.share * 100)]; done++;
}
fs.mkdirSync(OUT, { recursive: true }); let bytes = 0;
for (const [k, T] of tiles){ const A = [[], [], []]; for (let i = 0; i < 10000; i++){ const s = T.sq[i]; A[0].push(s ? s[0] : -1); A[1].push(s ? s[1] : -1); A[2].push(s ? s[2] : 0); }
  const z = zlib.gzipSync(JSON.stringify({ v: 1, classes: CL, combos: T.combos, combo: A[0], soil: A[1], share: A[2] }), { level: 9 }); bytes += z.length; fs.writeFileSync(path.join(OUT, k + '.bin'), z); }
fs.writeFileSync(path.join(OUT, 'meta.json'), JSON.stringify({ v: 1, built: new Date().toISOString().slice(0, 10), points: P.length, source: 'Contains British Geological Survey materials © UKRI 2026 (Soil Parent Material Model 1 km, Open Government Licence); likely soil estimated from Cranfield Soilscapes; built by tools/build-soil.mjs' }, null, 1));
console.log(done, 'squares in', tiles.size, 'files,', (bytes / 1024).toFixed(0), 'KB; no estimate for', none);
