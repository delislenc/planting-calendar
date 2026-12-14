// Build the stored 30-year normals for every UK grid cell, so the page only has to fetch recent weather and the forecast.
//   node build-normals.mjs [--from 1996] [--to 2025] [--cells 1415_1797,1422_1801] [--conc 24] [--band 2] [--skip-rain]
// Source: Open-Meteo's public archive on AWS (s3://openmeteo, CC BY 4.0), the same ERA5-Land / ERA5 data and the same
// daily processing as the Open-Meteo API the page used to call (see om.mjs). The normals themselves are made by the
// page's own buildNormals(), lifted from ../index.html, so the two can never drift apart.
// Output (gzipped JSON, served as-is by GitHub Pages and unzipped in the browser):
//   ../normals/land/<y>_<x>.bin   one ERA5-Land cell (0.1°): everything but rain. The page moves temperatures to the
//                                 site's height (0.65 °C/100 m), as the API does, so anything that depends on a
//                                 temperature threshold (frost dates, frost and frozen-ground risk) is stored in a form
//                                 the page can work out exactly for any height correction between -4 and +4 °C
//   ../normals/rain/<y>_<x>.bin   one ERA5 cell (0.25°): the rain climatology
//   ../normals/meta.json          years, version and source
// Rebuild every January, once ERA5 has the whole of the previous year (about 5 January).
import fs from 'fs'; import path from 'path'; import zlib from 'zlib'; import { fileURLToPath } from 'url';
import { readBlock, readStatic, dailyOf, cellOf, latOf, lonOf, round, stats, LAPSE } from './om.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url)), OUT = path.join(HERE, '..', 'normals');
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const FROM = +arg('from', new Date().getUTCFullYear() - 30), TO = +arg('to', new Date().getUTCFullYear() - 1), CONC = +arg('conc', 24);
const SKIP_RAIN = process.argv.includes('--skip-rain'), BAND = +arg('band', 2);
const ONLY = arg('cells') ? new Set(arg('cells').split(',')) : null;
// Height corrections (°C) covered: beyond them (sites over 600 m from their cell's height) the page uses the API
const DRANGE = [-4, 4];
// a network error in a background prefetch must not stop the build: the read itself is retried (om.mjs)
process.on('unhandledRejection', e => console.warn('ignored background error:', e && e.message));
// The UK, with a margin: ERA5-Land 0.1° rows/columns and the ERA5 0.25° cells around them
const LAND = { y0: cellOf('land', 49.8, 0).y, y1: cellOf('land', 61.0, 0).y + 1, x0: cellOf('land', 0, -8.7).x, x1: cellOf('land', 0, 2.0).x + 1 };
const ERA = { y0: cellOf('era5', 49.75, 0).y, y1: cellOf('era5', 61.0, 0).y + 1, x0: cellOf('era5', 0, -8.75).x, x1: cellOf('era5', 0, 2.0).x + 1 };

// ---- the page's own code ----
const html = fs.readFileSync(path.join(HERE, '..', 'index.html'), 'utf8');
const grab = (start, end) => { const a = html.indexOf(start), b = html.indexOf(end, a); if (a < 0 || b < 0) throw new Error(`Could not find "${start}" in index.html: has the page changed?`); return html.slice(a, b); };
const pageCode = [grab('const MONTH_START', '\n'), grab('const clamp', '\n'), grab('function doyOf', '\n'), grab('const K = {', '\n'), grab('function smooth(', '\n// ERA5 arrives')].join('\n');
const { buildNormals, doyOf, smooth } = new Function(pageCode + '\nreturn { buildNormals, doyOf, smooth };')();

// ---- helpers ----
const T0 = Date.UTC(FROM, 0, 1) / 3600e3, ND = (Date.UTC(TO + 1, 0, 1) / 3600e3 - T0) / 24;
const DATES = Array.from({ length: ND }, (_, d) => new Date((T0 + d * 24) * 3600e3).toISOString().slice(0, 10));
const years = Array.from({ length: TO - FROM + 1 }, (_, i) => FROM + i);
const yearSpan = Y => { const a = Date.UTC(Y, 0, 1) / 3600e3, b = Date.UTC(Y + 1, 0, 1) / 3600e3; return { a, b, d0: (a - T0) / 24, nd: (b - a) / 24 }; };
async function pool(items, fn){ let i = 0; await Promise.all(Array.from({ length: Math.min(CONC, items.length) }, async () => { while (i < items.length){ const k = i++; await fn(items[k], k); } })); }
const gz = o => zlib.gzipSync(JSON.stringify(o), { level: 9 });
const ints = (a, s) => Array.from(a, v => Number.isFinite(v) ? Math.round(v * s) : null);
// Compact storage: arrays as day-to-day differences
const dday = a => a.map((v, i) => v != null && i && a[i - 1] != null ? v - a[i - 1] : v);
// Frost and frozen-ground risk at any height. The API rounds to 0.1 °C, so after moving by D a night counts as an air frost
// (min <= 0) when min + D < 0.05, and frozen ground (soil <= 0.5 or min <= -4) when D < max(0.55 - soil, -3.95 - min).
// For each day of the year: the number of years, how many count at every D in range, and the threshold D (x 1000, sorted,
// as differences) of each that counts only below some D in range. The page counts, then smooths as buildNormals does.
function riskThresholds(tmin, st){
  const n = new Array(365).fill(0), mk = () => ({ all: new Array(365).fill(0), thr: Array.from({ length: 365 }, () => []) }), frost = mk(), frozen = mk();
  const put = (Z, d, thr) => { if (thr > DRANGE[1]) Z.all[d]++; else if (thr > DRANGE[0]) Z.thr[d].push(Math.round(thr * 1000)); };
  DATES.forEach((t, i) => {
    const d = doyOf(t), tm = tmin[i]; if (d == null || !Number.isFinite(tm)) return;
    n[d]++; put(frost, d, 0.05 - tm); put(frozen, d, Math.max(Number.isFinite(st[i]) ? 0.55 - st[i] : -Infinity, -3.95 - tm));
  });
  for (const Z of [frost, frozen]) Z.thr = Z.thr.map(a => dday(a.sort((p, q) => p - q)));
  return { range: DRANGE, n: n.every(v => v === n[0]) ? n[0] : n, frost, frozen };
}
// Frost dates: for each year, the nights that could be its last spring (or first autumn) frost at some height. Walking back
// from 30 June (forward from 1 July), keep each night colder than all those after (before) it: [doy, min x 1000, ...].
// The page finds the first one at or below 2 °C once moved to the site's height, so its frost dates are exact at any height.
function frostRecords(tmin){
  const byYear = new Map();
  DATES.forEach((t, i) => { const d = doyOf(t); if (d == null) return; const Y = t.slice(0, 4); if (!byYear.has(Y)) byYear.set(Y, new Array(365).fill(null)); byYear.get(Y)[d] = Number.isFinite(tmin[i]) ? Math.round(tmin[i] * 1000) : null; });
  const lf = [], ff = [];
  for (const a of byYear.values()){
    if (a.filter(v => v != null).length < 330) continue;                // as buildNormals: incomplete years are left out
    const s = [], f = []; let m = Infinity;
    for (let d = 180; d >= 0; d--) if (a[d] != null && a[d] < m){ m = a[d]; s.push(d, a[d]); }
    m = Infinity; for (let d = 181; d < 365; d++) if (a[d] != null && a[d] < m){ m = a[d]; f.push(d, a[d]); }
    lf.push(s); ff.push(f);
  }
  return { lf, ff };
}
const log = (...a) => console.log(new Date().toISOString().slice(11, 19), ...a);

// Daily series for a block of cells, all years: { key: [Float32Array per cell] }. vars: [[grid, variable, [[key, how], ...]], ...]
// Every variable-year is one task, run CONC at a time; each variable is read once however many daily values it gives.
async function dailyBlock(vars, y0, y1, x0, x1){
  const n = (y1 - y0) * (x1 - x0), out = {};
  for (const [, , outs] of vars) for (const [k] of outs) out[k] = Array.from({ length: n }, () => new Float32Array(ND).fill(NaN));
  await pool(vars.flatMap(v => years.map(Y => [v, Y])), async ([[grid, variable, outs], Y]) => {
    const { a, b, d0, nd } = yearSpan(Y);
    const h = await readBlock(grid, variable, y0, y1, x0, x1, a - 1, b + 2), w = b + 3 - a;   // an hour before and two after the year, for the daily minimum
    for (let c = 0; c < n; c++) for (const [k, how] of outs) out[k][c].set(dailyOf(h.subarray(c * w, (c + 1) * w), 1, nd, how), d0);
  });
  return out;
}

fs.mkdirSync(path.join(OUT, 'land'), { recursive: true }); fs.mkdirSync(path.join(OUT, 'rain'), { recursive: true });
const t00 = Date.now();
log(`Normals ${FROM}-${TO}: land rows ${LAND.y0}-${LAND.y1 - 1}, columns ${LAND.x0}-${LAND.x1 - 1}${ONLY ? `, only ${[...ONLY].join(' ')}` : ''}`);

// ---- 1. rain, ERA5 0.25° ----
if (!SKIP_RAIN){
  const ny = ERA.y1 - ERA.y0, nx = ERA.x1 - ERA.x0;
  const P = (await dailyBlock([['era5', 'precipitation', [['p', 'sum']]]], ERA.y0, ERA.y1, ERA.x0, ERA.x1)).p;
  let n = 0;
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++){
    const y = ERA.y0 + j, x = ERA.x0 + i, p = P[j * nx + i];
    const sum = new Float64Array(365), cnt = new Float64Array(365);
    for (let d = 0; d < ND; d++){ const k = doyOf(DATES[d]); if (k == null || !Number.isFinite(p[d])) continue; sum[k] += round(p[d], 1); cnt[k]++; }
    if (!cnt.some(Boolean)) continue;
    const rain = smooth(smooth(Array.from(sum, (s, k) => cnt[k] ? s / cnt[k] : NaN), 7), 7);   // as buildNormals does for every variable
    fs.writeFileSync(path.join(OUT, 'rain', `${y}_${x}.bin`), gz({ v: 3, y, x, lat: latOf('era5', y), lon: lonOf('era5', x), firstYear: FROM, lastYear: TO, rain: dday(ints(rain, 100)) }));
    n++;
  }
  log(`rain: ${n} cells, ${(stats.bytes / 1e6).toFixed(0)} MB read so far`);
}

// ---- 2. ERA5-Land cells, a band of rows at a time ----
let written = 0;
for (let y0 = LAND.y0; y0 < LAND.y1; y0 += BAND){
  const y1 = Math.min(LAND.y1, y0 + BAND), nx = LAND.x1 - LAND.x0;
  const want = []; for (let y = y0; y < y1; y++) for (let x = LAND.x0; x < LAND.x1; x++) if (!ONLY || ONLY.has(`${y}_${x}`)) want.push([y, x]);
  if (!want.length) continue;
  // with --cells, read just the columns needed
  const xa = ONLY ? Math.min(...want.map(c => c[1])) : LAND.x0, xb = ONLY ? Math.max(...want.map(c => c[1])) + 1 : LAND.x1, bw = xb - xa;
  const el = await readStatic('land', 'HSURF', y0, y1, xa, xb);
  const V = await dailyBlock([['land', 'temperature_2m', [['tmean', 'mean'], ['tmin', 'min']]], ['land', 'soil_temperature_0_to_7cm', [['st', 'mean']]],
    ['land', 'soil_moisture_0_to_7cm', [['sm', 'mean']]], ['land', 'soil_moisture_7_to_28cm', [['rz', 'mean']]]], y0, y1, xa, xb);
  for (const [y, x] of want){
    const c = (y - y0) * bw + (x - xa);
    if (!V.tmean[c].some(Number.isFinite)) continue;                   // sea: no ERA5-Land data
    const time = DATES, sm1 = Array.from(V.sm[c], v => Number.isFinite(v) ? round(v, 3) : null), rz1 = Array.from(V.rz[c], v => Number.isFinite(v) ? round(v, 3) : null);
    // everything that does not depend on a temperature threshold, at the cell's own height (rounded as the API rounds)
    const t = a => Array.from(a, v => Number.isFinite(v) ? round(v, 1) : null);
    const base = buildNormals({ daily: { time, temperature_2m_mean: t(V.tmean[c]), temperature_2m_min: t(V.tmin[c]), soil_temperature_0_to_7cm_mean: t(V.st[c]), soil_moisture_0_to_7cm_mean: sm1, soil_moisture_7_to_28cm_mean: rz1, precipitation_sum: new Array(ND).fill(0) }, elevation: null });
    const C = base.clim;
    fs.writeFileSync(path.join(OUT, 'land', `${y}_${x}.bin`), gz({
      v: 3, nv: base.v, y, x, lat: latOf('land', y), lon: lonOf('land', x), el: el[c], firstYear: base.firstYear, lastYear: base.lastYear,
      clim: { tmean: dday(ints(C.tmean, 100)), tmin: dday(ints(C.tmin, 100)), st: dday(ints(C.st, 100)), sm: dday(ints(C.sm, 1e4)), rz: dday(ints(C.rz, 1e4)) },   // temperatures at the cell's own height
      fc: base.fc, wp: base.wp, smOK: base.smOK, rzOK: base.rzOK, sat: dday(ints(base.sat, 1e4)), avail: dday(ints(base.avail, 1e4)),
      risk: riskThresholds(V.tmin[c], V.st[c]), fr: frostRecords(V.tmin[c]),
    }));
    written++;
  }
  log(`rows ${y0}-${y1 - 1}: ${written} land cells so far, ${(stats.bytes / 1e6).toFixed(0)} MB read in ${stats.calls} requests, ${((Date.now() - t00) / 60e3).toFixed(1)} min`);
}
fs.writeFileSync(path.join(OUT, 'meta.json'), JSON.stringify({ v: 3, firstYear: FROM, lastYear: TO, built: new Date().toISOString().slice(0, 10), heightRange: DRANGE,
  source: 'ERA5-Land and ERA5 (Copernicus Climate Change Service), via Open-Meteo’s public archive on AWS (CC BY 4.0); built by tools/build-normals.mjs' }, null, 1));
log(`done: ${written} land cells in ${((Date.now() - t00) / 60e3).toFixed(1)} min, ${(stats.bytes / 1e6).toFixed(0)} MB read`);
