// Check the stored normals against the Open-Meteo API at test sites.
//   node check-normals.mjs <folder of API responses>
// Each API response is a saved archive request (era5_seamless, 30 years, daily temperature_2m_mean, temperature_2m_min
// and soil_temperature_0_to_7cm_mean, as docs/frozen.js saves them). For each site it builds the normals the old way
// (the page's buildNormals on the API's own temperatures; soil moisture comes from the archive, as it matches the API
// exactly) and the new way (the page's storedNormals on the files in ../normals), and reports the differences.
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
import { readBlock, dailyOf, cellOf, round } from './om.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.join(HERE, '..'), DIR = process.argv[2];
const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const grab = (start, end) => { const a = html.indexOf(start), b = html.indexOf(end, a); if (a < 0 || b < 0) throw new Error(`"${start}" not found in index.html`); return html.slice(a, b); };
const code = [grab('const MONTH_START', '\n'), grab('const clamp', '\n'), grab('function doyOf', '\n'), grab('const K = {', '\n'), grab('function smooth(', '\n// ERA5 arrives'), grab('async function storedNormals(', '\nconst cacheKey')].join('\n');
const { buildNormals, storedNormals } = new Function(code + '\nreturn { buildNormals, storedNormals };')();
// the page fetches normals/...: serve them from disk
const netFetch = globalThis.fetch;
globalThis.fetch = async (p, o) => { if (typeof p !== 'string' || !p.startsWith('normals/')) return netFetch(p, o); const f = path.join(ROOT, p); return fs.existsSync(f) ? new Response(fs.readFileSync(f)) : new Response('', { status: 404 }); };

const days = (a, b) => Math.round(a - b);
for (const f of fs.readdirSync(DIR).filter(f => f.endsWith('.json') && f.includes('@'))){
  const api = JSON.parse(fs.readFileSync(path.join(DIR, f))), D = api.daily;
  const Y0 = +D.time.find(t => t.endsWith('-01-01')).slice(0, 4), Y1 = +D.time.at(-1).slice(0, 4), i0 = D.time.indexOf(`${Y0}-01-01`);
  const time = D.time.slice(i0), nd = time.length, t0 = Date.parse(time[0] + 'T00:00Z') / 3600e3;
  const L = cellOf('land', api.latitude, api.longitude), site = JSON.parse(f.match(/@(.*)\.json$/)?.[1] || 'null');
  const lat = site ? site[0] : api.latitude, lon = site ? site[1] : api.longitude, E = cellOf('era5', lat, lon);
  // archive series are saved beside the API responses (.om-cache), so a re-run downloads nothing
  const get = async (g, c, v, how, dp) => {
    const cf = path.join(DIR, '.om-cache', `${g}_${c.y}_${c.x}_${v}_${how}_${t0}_${nd}.json`);
    if (fs.existsSync(cf)) return JSON.parse(fs.readFileSync(cf));
    const r = Array.from(dailyOf(await readBlock(g, v, c.y, c.y + 1, c.x, c.x + 1, t0 - 1, t0 + nd * 24 + 2), 1, nd, how), x => Number.isFinite(x) ? round(x, dp) : null);
    fs.mkdirSync(path.dirname(cf), { recursive: true }); fs.writeFileSync(cf, JSON.stringify(r)); return r;
  };
  const daily = { time, temperature_2m_mean: D.temperature_2m_mean.slice(i0), temperature_2m_min: D.temperature_2m_min.slice(i0), soil_temperature_0_to_7cm_mean: D.soil_temperature_0_to_7cm_mean.slice(i0),
    soil_moisture_0_to_7cm_mean: await get('land', L, 'soil_moisture_0_to_7cm', 'mean', 3), soil_moisture_7_to_28cm_mean: await get('land', L, 'soil_moisture_7_to_28cm', 'mean', 3), precipitation_sum: await get('era5', E, 'precipitation', 'sum', 1) };
  const A = buildNormals({ daily, elevation: api.elevation, latitude: api.latitude, longitude: api.longitude });
  let S;
  try { S = await storedNormals(lat, lon, { lat: api.latitude, lon: api.longitude, elevation: api.elevation }); }
  catch (e){ console.log(f, 'stored normals not usable:', e.message, `(API years ${Y0}-${Y1})`); continue; }
  const maxd = (a, b) => Math.max(...a.map((v, i) => Number.isFinite(v) && Number.isFinite(b[i]) ? Math.abs(v - b[i]) : 0));
  const band = (a, b) => a.reduce((n, v, i) => n + ((v > 0.3) !== (b[i] > 0.3) ? 1 : 0), 0);
  const lab = d => new Date(Date.UTC(2025, 0, 1 + d)).toUTCString().slice(5, 11), runs = a => { const o = []; let st = null; a.forEach((v, d) => { if (v > 0.3 && st == null) st = d; if (!(v > 0.3) && st != null){ o.push(`${lab(st)}-${lab(d - 1)}`); st = null; } }); if (st != null) o.push(`${lab(st)}-31 Dec`); return o.join(', ') || 'none'; };
  console.log(`    frost band: API ${runs(A.frost)} | stored ${runs(S.frost)} | peak API ${Math.max(...A.frost).toFixed(3)} stored ${Math.max(...S.frost).toFixed(3)}`);
  console.log(`${f.padEnd(28)} LF ${days(S.LF, A.LF)} LF90 ${days(S.LF90, A.LF90)} FF ${days(S.FF, A.FF)} days | frost band days differing ${band(S.frost, A.frost)} (max ${maxd(S.frost, A.frost).toFixed(3)}) | frozen max ${maxd(S.frozen, A.frozen).toFixed(3)} | temps max ${Math.max(maxd(S.clim.tmean, A.clim.tmean), maxd(S.clim.tmin, A.clim.tmin), maxd(S.clim.st, A.clim.st)).toFixed(3)} °C | moisture max ${Math.max(maxd(S.clim.sm, A.clim.sm), maxd(S.clim.rz, A.clim.rz), maxd(S.sat, A.sat), maxd(S.avail, A.avail)).toFixed(4)} | rain max ${maxd(S.clim.rain, A.clim.rain).toFixed(3)} mm | rare ${S.frostRare === A.frostRare ? 'same' : 'DIFFERS'} smOK ${S.smOK === A.smOK} rzOK ${S.rzOK === A.rzOK}`);
}
