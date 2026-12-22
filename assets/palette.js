// Reads a Kew Reach Palette export (PDF report, Excel data or CSV schedule) and sorts its species by planting type.
// Author: Nick de Lisle. Runs entirely in the browser: the file is never sent anywhere.

/* ------------------------- Planting type by species ------------------------- */
const words = s => new Set(s.trim().split(/\s+/));
const EVERGREEN = words(`Abies Araucaria Aucuba Azara Buxus Calocedrus Camellia Cedrus Chamaecyparis Choisya Cryptomeria Cunninghamia Cupressus Cuprocyparis Cupressocyparis
  Drimys Embothrium Escallonia Eucryphia Fatsia Garrya Griselinia Ilex Juniperus Laurus Arbutus Leptospermum Ligustrum Luma Mahonia Osmanthus Phillyrea Picea Pieris Pinus
  Podocarpus Pseudotsuga Rhododendron Sarcococca Sciadopitys Sequoia Sequoiadendron Skimmia Taxus Thuja Thujopsis Torreya Trochodendron Tsuga`);
const DECIDUOUS = words(`Acer Aesculus Alnus Amelanchier Aralia Asimina Berberis Betula Broussonetia Buddleja Carpinus Carya Castanea Catalpa Celtis Cercidiphyllum Cercis
  Chionanthus Cladrastis Cornus Corylus Cotinus Crataegus Cydonia Davidia Diospyros Elaeagnus Eucommia Euonymus Euptelea Fagus Frangula Franklinia Fraxinus Ginkgo Gleditsia Gymnocladus
  Halesia Hamamelis Heptacodium Hibiscus Hippophae Hovenia Hydrangea Idesia Juglans Kalopanax Koelreuteria Laburnum Larix Liquidambar Liriodendron Maackia Maclura Magnolia Malus Mespilus
  Metasequoia Morus Nothofagus Nyssa Ostrya Oxydendrum Parrotia Paulownia Phellodendron Philadelphus Photinia Pistacia Platanus Populus Prunus Pseudolarix Ptelea Pterocarya Pterostyrax Pyrus Quercus
  Rhamnus Rhus Robinia Rosa Salix Sambucus Sapindus Sassafras Sorbus Aria Cormus Torminalis Hedlundia Karpatiosorbus Staphylea Stewartia Styphnolobium Sophora Styrax Syringa Tamarix Taxodium Tetradium
  Tilia Toona Ulmus Viburnum Xanthoceras Zelkova`);
// Species that break their genus's usual habit. Semi-evergreens keep leaves into winter, so they are timed as evergreens.
const EVERGREEN_SP = new Set(['Quercus ilex','Quercus suber','Quercus coccifera','Quercus rotundifolia','Quercus canariensis','Quercus faginea','Quercus trojana','Quercus hispanica','Quercus turneri',
  'Magnolia grandiflora','Nothofagus dombeyi','Prunus laurocerasus','Prunus lusitanica','Photinia fraseri','Photinia serratifolia','Viburnum tinus','Viburnum davidii','Viburnum rhytidophyllum',
  'Cornus capitata','Elaeagnus pungens','Elaeagnus ebbingei','Elaeagnus submacrophylla','Euonymus japonicus','Euonymus fortunei','Rhamnus alaternus','Crataegus lavallei','Crataegus lavalleei','Ulmus parvifolia',
  'Berberis darwinii','Berberis julianae','Pistacia lentiscus']);
// Borderline-hardy or tender in much of the UK: they need a full season to root before their first winter
const SPRING = words(`Acacia Albizia Brahea Callistemon Chamaerops Chitalpa Citrus Cordyline Eriobotrya Eucalyptus Ficus Jacaranda Lagerstroemia Melia Olea Phoenix Pittosporum Punica Schinus Trachycarpus`);

// Never timed: tree of heaven is a listed invasive species, illegal to plant, grow or sell in England and Wales
// (Regulation (EU) 1143/2014 as retained, art. 7; Invasive Alien Species (Enforcement and Permitting) Order 2019). The whole genus is held back, as Tony Kirkham advised
const BANNED = words('Ailanthus');

const genusOf = sci => sci.replace(/^[x×X]\s*/, '').split(/\s+/)[0];
const keyOf = sci => sci.replace(/^[x×X]\s*/, '').replace(/\s[x×]\s*/g, ' ').split(/\s+/).slice(0, 2).join(' ');
const known = g => BANNED.has(g) || EVERGREEN.has(g) || DECIDUOUS.has(g) || SPRING.has(g);
// 'spring' | 'evergreen' | 'deciduous' | null (not recognised). leaf: the leaf type given in the file, if any
export function habitOf(sci, leaf = ''){
  const g = genusOf(sci);
  if (SPRING.has(g)) return 'spring';
  if (/evergreen/i.test(leaf)) return 'evergreen';
  if (/deciduous/i.test(leaf)) return 'deciduous';
  if (EVERGREEN.has(g) || EVERGREEN_SP.has(keyOf(sci))) return 'evergreen';
  return DECIDUOUS.has(g) ? 'deciduous' : null;
}
// grade tells a bare-root whip from a larger bare-root tree
const stockOf = (s, grade = '') => /cell|plug/i.test(s) ? 'cell' : /bare/i.test(s) ? (/whip|transplant|sapling|seedling/i.test(s + grade) ? 'whip' : 'bare') : /ball/i.test(s) ? 'ball' : /contain|pot\b|potted|air/i.test(s) ? 'pot' : /whip|transplant|sapling|seedling/i.test(s) ? 'whip' : '';

/* ------------------------------ Shared helpers ------------------------------ */
const SCI = /^(?:[x×X]\s?)?[A-Z][a-zë-]{2,}\s(?:[x×]\s?)?(?:[a-zë-]{2,}|['‘’].+)/;
const clean = s => String(s ?? '').replace(/\s+/g, ' ').trim();
function parseLatLon(s){
  const m = clean(s).replace(/[−–]/g, '-').match(/(-?\d{1,2}\.\d{2,})\s*,\s*(-?\d{1,3}\.\d{2,})/);
  return m ? { lat: +m[1], lon: +m[2] } : null;
}
const parsePostcode = s => (clean(s).toUpperCase().match(/\b[A-Z]{1,2}\d[A-Z\d]?\s*\d[A-Z]{2}\b/) || [null])[0];

/* ---------------------------- Excel and CSV tables ---------------------------- */
function fromTables(tables){
  const out = { site: '', area: '', where: '', items: [] }, seen = new Map();
  for (const rows of tables){
    const h = rows.findIndex(r => r.some(c => /^(scientific|botanical|latin) name$/i.test(clean(c))));
    for (const r of h < 0 ? rows : rows.slice(0, h)){
      const k = clean(r[0]).replace(/:$/, '').toLowerCase(), v = clean(r[1]);
      if (k === 'site' && !out.site) out.site = v;
      if (k === 'planting area' && !out.area) out.area = v;
      if (/^(location|postcode|address)$/.test(k)) out.where += ' ' + v;
    }
    if (h < 0) continue;
    const col = re => rows[h].findIndex(c => re.test(clean(c)));
    const cSci = col(/^(scientific|botanical|latin) name$/i), cName = col(/^(species|common name|name)$/i), cQty = col(/^(quantity|qty)$/i), cLeaf = col(/^leaf type$/i), cStock = col(/^stock( type)?$/i), cGrade = col(/^grade$/i);
    for (const r of rows.slice(h + 1)){
      const sci = clean(r[cSci]); if (!SCI.test(sci)) continue;
      let it = seen.get(sci);
      if (!it){ it = { sci, name: cName < 0 ? '' : clean(r[cName]), qty: 0, leaf: '', stock: '' }; seen.set(sci, it); out.items.push(it); }
      it.qty = it.qty || +r[cQty] || 0; it.leaf = it.leaf || clean(r[cLeaf]); it.stock = it.stock || stockOf(clean(r[cStock]), clean(r[cGrade]));
    }
  }
  return out;
}
function parseCSV(text){
  const rows = []; let row = [], cell = '', q = false;
  text = text.replace(/^\uFEFF/, '');
  const sep = (text.split('\n')[0].match(/;/g) || []).length > (text.split('\n')[0].match(/,/g) || []).length ? ';' : ',';
  for (let i = 0; i < text.length; i++){
    const c = text[i];
    if (q){ if (c === '"'){ if (text[i+1] === '"'){ cell += '"'; i++; } else q = false; } else cell += c; }
    else if (c === '"') q = true;
    else if (c === sep){ row.push(cell); cell = ''; }
    else if (c === '\n'){ row.push(cell.replace(/\r$/, '')); rows.push(row); row = []; cell = ''; }
    else cell += c;
  }
  if (cell || row.length){ row.push(cell); rows.push(row); }
  return rows;
}
// Minimal .xlsx reader: an .xlsx is a zip of XML sheets, and browsers can inflate zip data themselves
async function parseXLSX(buf){
  const dv = new DataView(buf), dec = new TextDecoder(); let e = buf.byteLength - 22;
  while (e >= 0 && dv.getUint32(e, true) !== 0x06054b50) e--;
  if (e < 0) throw new Error('This doesn’t look like a valid .xlsx file (no zip directory found).');
  const files = {}; let p = dv.getUint32(e + 16, true);
  for (let n = dv.getUint16(e + 10, true); n > 0; n--){
    const nl = dv.getUint16(p + 28, true), name = dec.decode(new Uint8Array(buf, p + 46, nl));
    files[name] = { method: dv.getUint16(p + 10, true), size: dv.getUint32(p + 20, true), at: dv.getUint32(p + 42, true) };
    p += 46 + nl + dv.getUint16(p + 30, true) + dv.getUint16(p + 32, true);
  }
  const read = async name => {
    const f = files[name]; if (!f) return '';
    const start = f.at + 30 + dv.getUint16(f.at + 26, true) + dv.getUint16(f.at + 28, true), raw = new Uint8Array(buf, start, f.size);
    return f.method === 0 ? dec.decode(raw) : new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text();
  };
  const un = s => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n)).replace(/&amp;/g, '&');
  const texts = x => un([...x.matchAll(/<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/g)].map(m => m[1]).join(''));
  const shared = [...(await read('xl/sharedStrings.xml')).matchAll(/<si>([\s\S]*?)<\/si>/g)].map(m => texts(m[1]));
  const colNo = s => [...s].reduce((n, c) => n * 26 + c.charCodeAt(0) - 64, 0) - 1;
  const tables = [];
  for (const name of Object.keys(files).filter(n => /^xl\/worksheets\/[^/]+\.xml$/.test(n)).sort()){
    tables.push([...(await read(name)).matchAll(/<row[\s>][\s\S]*?<\/row>/g)].map(m => {
      const r = [];
      for (const c of m[0].matchAll(/<c r="([A-Z]+)\d+"([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)){
        const v = ((c[3] || '').match(/<v>([\s\S]*?)<\/v>/) || [])[1];
        r[colNo(c[1])] = /t="s"/.test(c[2]) ? shared[+v] : /t="inlineStr"/.test(c[2]) ? texts(c[3] || '') : un(v || '');
      }
      return r;
    }));
  }
  return tables;
}

/* -------------------------------- PDF reports -------------------------------- */
// Two layouts: the older table with a "Scientific name" column, and the newer "Planting schedule" with the scientific name under the common one
const titled = s => clean(s).toLowerCase().replace(/(^|[\s(-])([a-z])/g, (_, a, b) => a + b.toUpperCase());
export async function fromPDF(pdfjs, data){
  const doc = await pdfjs.getDocument({ data, isEvalSupported: false, verbosity: 0 }).promise;
  const out = { site: '', area: '', where: '', items: [] }, seen = new Set();
  const addSp = (sci, name, qty) => { if (!seen.has(sci)){ seen.add(sci); out.items.push({ sci, name, qty, leaf: '', stock: '' }); } };
  let mode = '', done = false, sciX = 0, nameX = 0;
  for (let n = 1; n <= doc.numPages && !done; n++){
    const items = (await (await doc.getPage(n)).getTextContent()).items.filter(i => i.str && i.str.trim()).map(i => ({ x: i.transform[4], y: i.transform[5], w: i.width, s: i.str }));
    // group into lines, then join neighbouring words into cells
    const lines = [];
    for (const it of items.sort((a, b) => b.y - a.y || a.x - b.x)){ const l = lines[lines.length - 1]; if (l && Math.abs(l.y - it.y) < 2.5) l.its.push(it); else lines.push({ y: it.y, its: [it] }); }
    for (const l of lines){
      l.cells = [];
      for (const it of l.its.sort((a, b) => a.x - b.x)){ const c = l.cells[l.cells.length - 1]; if (c && it.x - c.end < 7){ c.s += (it.x - c.end > 0.8 && !/\s$/.test(c.s) ? ' ' : '') + it.s; c.end = it.x + it.w; } else l.cells.push({ x: it.x, end: it.x + it.w, s: it.s }); }
      l.cells.forEach(c => { c.s = clean(c.s); }); l.text = l.its.map(i => clean(i.s)).join(' ');
    }
    let pend = [], from = 0;                                       // name lines waiting for their scientific name
    for (let i = 0; i < lines.length && !done; i++){
      const l = lines[i], C = l.cells;
      if (n === 1 && !mode){
        const strip = l.text.match(/^SITE\s+(.+?)\s+AREA\s+(.+?)\s+LOCATION\s/);   // newer reports print one line in capitals
        if (strip && !out.site){ out.site = titled(strip[1]); out.area = titled(strip[2]); }
        const v = k => { const j = C.findIndex(c => new RegExp(`^${k}:$`, 'i').test(c.s)); return j >= 0 && C[j+1] ? C[j+1].s : ''; };
        out.site = out.site || v('site'); out.area = out.area || v('(planting )?area');
        if (/\b(location|postcode|address)\b/i.test(l.text)) out.where += ' ' + l.text;
      }
      const hs = C.find(c => /^scientific name$/i.test(c.s));
      if (hs){ mode = 'table'; sciX = hs.x; nameX = C[0].x; continue; }
      if (/planting\s+schedule/i.test(l.text) && /^\d+\s*—/.test(l.text)){ mode = 'sched'; continue; }
      if (mode === 'sched' && /^\d+\s*—/.test(l.text)){ done = true; break; }
      if (mode === 'sched' && /^species$/i.test((C[0] || {}).s)){ nameX = C[0].x; pend = []; from = i + 1; continue; }
      if (mode === 'table'){
        const c = C.find(c => Math.abs(c.x - sciX) < 4);
        if (c && SCI.test(c.s)) addSp(c.s, C[0] !== c ? C[0].s : '', +C[C.length - 1].s || 0);
      } else if (mode === 'sched' && nameX){
        const at = k => { const q = lines[k] && lines[k].cells.find(c => Math.abs(c.x - nameX) < 4); return q ? q.s : ''; };
        const s = at(i); if (!s) continue;
        let dn = i + 1; while (dn < lines.length && !at(dn)) dn++;
        // not a scientific name, or a common name such as "Tree of Heaven" whose scientific name is on the next line
        if (!SCI.test(s) || (!known(genusOf(s)) && SCI.test(at(dn)))){ pend.push(s); continue; }
        const mid = lines.slice(from, i + 1).flatMap(q => q.cells).find(c => c.x > nameX + 100 && /^\d+$/.test(c.s));
        addSp(s, pend.join(' '), mid ? +mid.s : 0); pend = []; from = i + 1;
      }
    }
  }
  if (doc.destroy) doc.destroy();
  return out;
}

/* ---------------------------------- Entry ---------------------------------- */
export async function readPalette(file){
  if (file.size > 30e6) throw new Error(`“${file.name}” is ${(file.size / 1e6).toFixed(0)} MB. Please choose a palette export under 30 MB.`);
  const ext = (file.name.split('.').pop() || '').toLowerCase(); let p;
  if (ext === 'pdf'){
    const pdfjs = await import('./vendor/pdfjs/pdf.min.mjs');
    pdfjs.GlobalWorkerOptions.workerSrc = new URL('./vendor/pdfjs/pdf.worker.min.mjs', import.meta.url).href;
    try { p = await fromPDF(pdfjs, new Uint8Array(await file.arrayBuffer())); }
    catch (e){ throw new Error(`“${file.name}” couldn’t be read as a PDF. It may be damaged or password-protected. (Detail: ${e.message})`); }
  }
  else if (ext === 'xlsx') p = fromTables(await parseXLSX(await file.arrayBuffer()));
  else if (ext === 'csv') p = fromTables([parseCSV(await file.text())]);
  else throw new Error(`“${file.name}” isn’t a file type this can read. Please use a PDF, Excel (.xlsx) or CSV export from Palette.`);
  return finish(p, file.name);
}
function finish(p, fileName){
  if (!p.items.length) throw new Error(`No plants were found in “${fileName}”. Please use a report, data file or schedule exported from Palette, with a scientific name for each plant.`);
  const banned = p.items.filter(i => BANNED.has(genusOf(i.sci))); p.items = p.items.filter(i => !banned.includes(i));
  for (const it of p.items) it.habit = habitOf(it.sci, it.leaf);
  return { site: p.site, area: p.area, fileName, coords: parseLatLon(p.where), postcode: parsePostcode(p.where + ' ' + p.site), items: p.items.filter(i => i.habit), unknown: p.items.filter(i => !i.habit), banned };
}
