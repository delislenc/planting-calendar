// Read hourly series from Open-Meteo's public archive on AWS (s3://openmeteo, CC BY 4.0) and make daily values
// exactly as the Open-Meteo historical API returns them for models=era5_seamless (checked hour by hour and day by day
// at six UK sites, December 2026):
//   - temperature and soil from ERA5-Land (0.1°), rain from ERA5 (0.25°, the cell nearest the requested point)
//   - days run 00-23 UTC, whatever timezone is asked for
//   - the daily minimum is the lowest point of a smooth (Catmull-Rom) curve through the hourly values from 00 UTC to
//     00 UTC the next day, so it can be a little below the coldest hour (65,747 of 65,748 days exact)
//   - temperature and soil temperature are moved to the site's height at 0.65 °C per 100 m (cell height from HSURF)
//   - values are rounded to 1 decimal (soil moisture to 3)
import { OmFileReader, OmHttpBackend, OmDataType } from '@openmeteo/file-reader';

export const BASE = 'https://openmeteo.s3.amazonaws.com/data/';
export const LAPSE = 0.0065;
export const stats = { bytes: 0, calls: 0 };
export const IO = { max: 4 << 20, merge: 256 << 10, conc: 12, files: 2 };
export const GRID = { land: { d: 0.1, model: 'copernicus_era5_land' }, era5: { d: 0.25, model: 'copernicus_era5' } };
export const cellOf = (g, lat, lon) => ({ y: Math.round((lat + 90) / GRID[g].d), x: Math.round((lon + 180) / GRID[g].d) });
export const latOf = (g, y) => +(y * GRID[g].d - 90).toFixed(4), lonOf = (g, x) => +(x * GRID[g].d - 180).toFixed(4);

const readers = new Map();
export function open(path){
  if (!readers.has(path)) readers.set(path, (async () => {
    const be = new OmHttpBackend({ url: BASE + path }), get = be.getBytes.bind(be);
    be.getBytes = async (o, s, sig) => {
      for (let a = 0; ; a++){
        // a stalled request (e.g. after the computer sleeps) would otherwise wait for ever: give up after a minute and retry
        try { const t = AbortSignal.timeout(60000), r = await get(o, s, sig ? AbortSignal.any([sig, t]) : t); stats.bytes += s; stats.calls++; return r; }
        catch (e){ if (a >= 6) throw new Error(`Reading ${path} (bytes ${o}+${s}) failed after ${a + 1} tries: ${e.message}`); await new Promise(r => setTimeout(r, 2000 * (a + 1))); }
      }
    };
    return OmFileReader.create(be);
  })().catch(e => { readers.delete(path); throw e; }));   // don't keep a failed open
  return readers.get(path);
}
export const forget = prefix => { for (const k of readers.keys()) if (k.includes(prefix)) readers.delete(k); };

// Files covering hours [t0, t1) since 1970: one per year up to 2021, then 21-day (504 h) chunks
const CHUNK = 504, C0 = Date.UTC(2022, 0, 1) / 3600e3;
function filesFor(t0, t1){
  const out = [];
  for (let Y = new Date(t0 * 3600e3).getUTCFullYear(); Y <= 2021; Y++){
    const a = Date.UTC(Y, 0, 1) / 3600e3, b = Date.UTC(Y + 1, 0, 1) / 3600e3;
    if (a < t1 && b > t0) out.push({ name: `year_${Y}.om`, start: a, from: a, to: b });
  }
  for (let n = Math.floor(Math.max(t0, C0) / CHUNK); n * CHUNK < t1; n++) out.push({ name: `chunk_${n}.om`, start: n * CHUNK, from: Math.max(n * CHUNK, C0), to: (n + 1) * CHUNK });
  return out;
}
// Hourly values for cells [y0,y1) x [x0,x1) over [t0,t1): Float32Array laid out [y][x][t], NaN where missing
export async function readBlock(grid, variable, y0, y1, x0, x1, t0, t1){
  // the reader gives up on a request after three 30 s timeouts: retry the whole block a few times before failing
  for (let a = 0; ; a++){
    try { return await readBlockOnce(grid, variable, y0, y1, x0, x1, t0, t1); }
    catch (e){ if (a >= 4) throw new Error(`${variable} rows ${y0}-${y1 - 1} hours ${t0}-${t1}: ${e.message}`); console.warn(`retrying ${variable} rows ${y0}-${y1 - 1} after: ${e.message}`); await new Promise(r => setTimeout(r, 10000 * (a + 1))); }
  }
}
async function readBlockOnce(grid, variable, y0, y1, x0, x1, t0, t1){
  const ny = y1 - y0, nx = x1 - x0, nt = t1 - t0, out = new Float32Array(ny * nx * nt).fill(NaN);
  const files = filesFor(t0, t1); let next = 0;
  await Promise.all(Array.from({ length: Math.min(IO.files, files.length) }, async () => { while (next < files.length){ const f = files[next++];
    const r = await open(`${GRID[grid].model}/${variable}/${f.name}`);
    const a = Math.max(t0, f.from), b = Math.min(t1, f.to, f.start + r.getDimensions()[2]); if (b <= a) continue;
    // large merged reads, many in flight: the default (64 KB requests, one after another) is far too slow from the UK
    const d = await r.read({ type: OmDataType.FloatArray, ranges: [{ start: y0, end: y1 }, { start: x0, end: x1 }, { start: a - f.start, end: b - f.start }], ioSizeMax: BigInt(IO.max), ioSizeMerge: BigInt(IO.merge), prefetchConcurrency: IO.conc });
    const w = b - a;
    for (let c = 0; c < ny * nx; c++) out.set(d.subarray(c * w, (c + 1) * w), c * nt + (a - t0));
  } }));
  return out;
}
export async function readStatic(grid, name, y0, y1, x0, x1){
  const r = await open(`${GRID[grid].model}/static/${name}.om`);
  return r.read({ type: OmDataType.FloatArray, ranges: [{ start: y0, end: y1 }, { start: x0, end: x1 }] });
}
// Lowest point of the Catmull-Rom curve through hourly values h[s..e] (neighbours h[s-1] and h[e+1] set its shape)
export function curveMin(h, s, e){
  let m = Infinity;
  for (let k = s; k <= e; k++) if (h[k] < m) m = h[k];
  if (!Number.isFinite(m)) return NaN;
  for (let k = s; k < e; k++){
    const p1 = h[k], p2 = h[k + 1]; if (!(Math.min(p1, p2) <= m + 0.5)) continue;   // the curve can only dip a little below its points
    const p0 = Number.isFinite(h[k - 1]) ? h[k - 1] : p1, p3 = Number.isFinite(h[k + 2]) ? h[k + 2] : p2, m1 = 0.5 * (p2 - p0), m2 = 0.5 * (p3 - p1);
    const a = 2 * p1 + m1 - 2 * p2 + m2, b = -3 * p1 - 2 * m1 + 3 * p2 - m2, c = m1, ts = [];   // v(t) = a t³ + b t² + c t + p1
    if (Math.abs(a) < 1e-12){ if (Math.abs(b) > 1e-12) ts.push(-c / (2 * b)); }
    else { const q = 4 * b * b - 12 * a * c; if (q >= 0){ const r = Math.sqrt(q); ts.push((-2 * b + r) / (6 * a), (-2 * b - r) / (6 * a)); } }
    for (const t of ts) if (t > 0 && t < 1){ const v = ((a * t + b) * t + c) * t + p1; if (v < m) m = v; }
  }
  return m;
}
// Daily value from one cell's hourly series; h[off] is 00 UTC of day 0. For the minimum the series needs one hour
// before day 0 and two after the last day.
export function dailyOf(h, off, nDays, how){
  const out = new Float32Array(nDays).fill(NaN);
  for (let d = 0; d < nDays; d++){
    const s = off + d * 24;
    if (how === 'min'){ out[d] = curveMin(h, s, s + 24); }
    else { let t = 0, n = 0; for (let k = 0; k < 24; k++){ const v = h[s + k]; if (v === v){ t += v; n++; } } out[d] = n === 24 ? (how === 'sum' ? t : t / 24) : NaN; }
  }
  return out;
}
export const round = (v, dp) => { const p = 10 ** dp; return Math.round(v * p) / p; };
