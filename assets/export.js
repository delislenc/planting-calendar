// Builds the printable planting calendar (A4 landscape) from what is on screen, with the hover details written out.
// Author: Nick de Lisle. Opens in a new tab; the browser's own "Save as PDF" makes the file, so nothing is uploaded.

const CSS = `
@font-face{font-family:"DM Sans";src:url(assets/fonts/DMSans-Light.ttf);font-weight:300}
@font-face{font-family:"DM Sans";src:url(assets/fonts/DMSans-SemiBold.ttf);font-weight:600}
@font-face{font-family:"IBM Plex Serif";src:url(assets/fonts/IBMPlexSerif-Light.ttf);font-weight:300}
@page{size:A4 landscape;margin:0}
*{box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact}
html{background:#EFEFEE} body{margin:0;color:#2B2B4F;font:300 9pt/12.5pt "DM Sans",Arial,sans-serif}
b,strong,th{font-weight:600;color:#242456} i{font-style:italic} em{font-style:normal} p{margin:0 0 2mm} a{color:inherit}
.bar{position:sticky;top:0;z-index:5;display:flex;flex-wrap:wrap;gap:8px 20px;align-items:center;justify-content:center;padding:12px 20px;background:#242456;color:#fff;font-size:15px;line-height:1.4}
.bar button{font:600 15px "DM Sans",Arial,sans-serif;color:#242456;background:#00BD9E;border:0;border-radius:10px;padding:11px 20px;cursor:pointer} .bar button:focus-visible{outline:3px solid #FFD200}
.page{position:relative;width:297mm;height:210mm;margin:8mm auto;background:#fff;overflow:hidden;break-after:page;box-shadow:0 2px 8px rgba(36,36,86,.12)}
.page:last-child{break-after:auto}
.hd{position:absolute;left:12mm;right:12mm;top:8mm;height:11mm;border-bottom:.5pt solid #D9D9D6;display:flex;justify-content:space-between;align-items:flex-start;font-size:8pt;color:#54547A} .hd img{width:27mm}
.ft{position:absolute;left:12mm;right:12mm;bottom:6mm;height:6mm;display:flex;gap:4mm;align-items:flex-end;font-size:7.5pt;line-height:9pt;color:#54547A} .ft img{width:15mm} .ft .r{flex:1;border-top:.5pt solid #D9D9D6;margin-bottom:3pt} .ft b{font-size:9pt}
.bd{position:absolute;left:12mm;right:12mm;top:22mm;bottom:15mm}
.bd>*{display:flow-root}
h1,h2{margin:0;font:300 21pt/25pt "IBM Plex Serif",Georgia,serif;color:#00BD9E} h2{padding-bottom:2.5mm}
h3{margin:0 0 1mm;font:600 10.5pt/14pt "DM Sans",Arial,sans-serif;color:#242456}
.mut{color:#54547A}
.facts{display:grid;grid-template-columns:repeat(4,1fr);gap:0 7mm;padding:1.5mm 0 3mm;font-size:8.5pt;line-height:11.5pt} .facts b{display:block}
/* year grid */
.yr{display:grid;grid-template-columns:62mm minmax(0,1fr) 65mm;column-gap:3mm;font-size:var(--fs);line-height:var(--rh)}
.yr .mo{display:grid;grid-template-columns:repeat(52,1fr);font-weight:600;color:#242456} .yr .mo span{border-left:.5pt solid #A7A7BB;padding-left:.8mm}
.yr .g{grid-column:1/-1;font-weight:600;color:#242456;height:var(--rh);border-bottom:.5pt solid #A7A7BB}
.yr .n,.yr .d{height:var(--rh);white-space:nowrap;overflow:hidden} .yr .d{font-weight:600;color:#242456;letter-spacing:-.01em}
.wk{display:grid;grid-template-columns:repeat(52,1fr);height:var(--rh);padding:.25mm 0}
.wk span{position:relative;border-right:.35pt solid #fff;background:#F7F7F6} .wk .l1{background:#99E5D8} .wk .l2{background:#00BD9E} .wk .m0{border-left:.5pt solid #A7A7BB}
.wk .ch::after{content:"";position:absolute;left:0;right:0;top:0;height:.6mm;background:#CF98D9}
.wk .now{outline:.9pt solid #242456;outline-offset:-.45pt;z-index:1}
.key{display:flex;flex-wrap:wrap;gap:.6mm 6mm;padding-top:2.5mm;font-size:8.5pt;line-height:12pt} .key i{display:inline-block;width:4.5mm;height:2.8mm;margin-right:1.5mm;vertical-align:-.3mm}
/* tables */
table{width:100%;border-collapse:collapse} th,td{text-align:left;vertical-align:top;padding:1mm 3mm 1mm 0} thead th{border-bottom:.75pt solid #242456} tbody td,tbody th{border-bottom:.5pt solid #D9D9D6}
.num td,.num th{font-variant-numeric:tabular-nums}
.cols{display:grid;gap:0 9mm;padding-bottom:4mm} .c3{grid-template-columns:repeat(3,1fr)} .c2{grid-template-columns:repeat(2,1fr)} .rn td,.rn th{white-space:nowrap} .cw li{padding-bottom:.3mm} .cw{grid-template-columns:1.35fr 1fr 1fr} .kv td{padding:.55mm 3mm .55mm 0}
.mt{table-layout:fixed} .mt th:first-child{width:43mm} .mt td,.mt thead th{padding:.8mm 0 .8mm 1mm} .chart{margin-left:43mm;height:40mm;position:relative} .chart svg{width:100%;height:100%;display:block} .chart span{position:absolute;right:100%;margin-right:1.5mm;white-space:nowrap;transform:translateY(-50%);font-size:8pt}
.fc{table-layout:fixed;font-size:8.5pt;line-height:11pt} .fc th:first-child{width:22mm} .fc td,.fc thead th{padding:1mm 1mm 1mm 1.2mm} .fc svg{height:7mm;display:block} .fc .fr{background:#CCF0FF}
ul{margin:0;padding:0;list-style:none} li{position:relative;padding:0 0 1.2mm 4mm} li::before{content:"";position:absolute;left:0;top:4pt;width:4.5pt;height:4.5pt;border-radius:50%;background:#00BD9E}
/* plant by plant */
.gh{padding:1mm 0 1mm} .pl{display:grid;grid-template-columns:78mm minmax(0,1fr);column-gap:7mm;align-items:start;padding:1.8mm 0 2.2mm;border-top:.5pt solid #A7A7BB} .pl .ex{font-size:8.5pt;line-height:11.5pt;color:#54547A}
.pl table{font-size:8.5pt;line-height:11.5pt} .pl td{padding:.7mm 3mm .7mm 0} .pl tr:last-child td{border-bottom:0} .pl td:nth-child(1){width:44mm;white-space:nowrap} .pl td:nth-child(2){width:35mm;white-space:nowrap;font-weight:600;color:#242456} .pl .sw{display:inline-block;width:3mm;height:3mm;border-radius:.5mm;margin-right:1.6mm;vertical-align:-.4mm;border:.4pt solid #A7A7BB}
.sp{display:grid;grid-template-columns:repeat(4,1fr);column-gap:6mm;font-size:8.5pt;line-height:11.5pt;padding-bottom:.8mm} .sp.last{padding-bottom:3mm}
.note{border:.75pt solid #242456;border-radius:10px;padding:2.5mm 4mm;margin-bottom:3mm}
@media print{html{background:#fff} .bar{display:none} .page{margin:0;box-shadow:none}}
`;

export async function openExport(win, X){
  const { state, E, esc, dateLabel, MONTHS, MONTH_START, LEVEL, REASON, CATS, GROUPS } = X, C = state.climate, L = state.loc, doc = win.document;
  const today = new Date(), made = today.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
  const shifted = E.sh.summer || E.sh.winter, E0 = { ...E, applyR: false };   // the normal year: printed dates should not hinge on this fortnight's weather, which is listed apart
  const pal = X.paletteGroups(), shown = X.shownGroups(), waiting = X.paletteWaiting(), P = state.palette;
  const cap = s => s.charAt(0).toUpperCase() + s.slice(1), low = s => s.charAt(0).toLowerCase() + s.slice(1);

  /* ---- dates ---- */
  // week numbers -> "3 Sep – 4 Nov and 26 Feb – 8 Apr", joined over New Year
  const ranges = (ws, stack) => {
    if (ws.length === 52) return 'All year';
    const s = new Set(ws), out = [];
    for (const w of ws) if (!s.has((w + 51) % 52)){ let e = w; while (s.has((e + 1) % 52)) e = (e + 1) % 52; out.push(`${dateLabel(w * 7)} – ${dateLabel(e === 51 ? 364 : e * 7 + 6)}`); }
    if (stack) return out.join('<br>');
    return out.length > 1 ? out.slice(0, -1).join(', ') + ' and ' + out[out.length - 1] : out[0] || '';
  };
  const group = (list, key) => { const m = new Map(); for (const x of list){ const k = key(x); m.has(k) ? m.get(k).push(x) : m.set(k, [x]); } return m; };

  /* ---- one plant row: every hover detail, gathered by rating and condition ---- */
  function details(cat){
    const norm = X.computeRow(cat, E0).map((wk, w) => ({ ...wk, w })), now = X.computeRow(cat, E).map((wk, w) => ({ ...wk, w }));
    const rows = [], sw = l => `<span class="sw" style="background:${['#F7F7F6', '#99E5D8', '#00BD9E'][l]}"></span>`;
    const reasons = wks => {   // each reason once, with its dates when it covers only part of the period
      const by = new Map(); for (const k of wks) for (const r of new Set(k.why)) by.has(r) ? by.get(r).push(k.w) : by.set(r, [k.w]);
      return [...by].map(([r, ws]) => `${esc(REASON[r])}${ws.length < wks.length ? ` (${ranges(ws.sort((a, b) => a - b))})` : ''}.`);
    };
    for (const lv of [2, 1, 0]) for (const [cond, wks] of group(norm.filter(k => k.level === lv), k => lv === 1 ? X.conditionText(cat, k.w, k, E0) : '')){
      const why = reasons(wks);
      if (lv === 0 && wks.some(k => !k.why.length)) why.unshift(why.length ? 'Otherwise outside the planting season for this group.' : 'Outside the planting season for this group.');
      if (lv === 0 && why.length > 1) why.push(why.shift());
      rows.push(`<tr><td>${sw(lv)}${LEVEL[lv]}</td><td>${ranges(wks.map(k => k.w), 1)}</td><td>${[cond && `<b>${esc(cond)}</b>`, ...why].filter(Boolean).join(' ')}</td></tr>`);
    }
    const changed = now.filter(k => k.adj);
    for (const [, wks] of group(changed, k => [k.level, k.base, k.adj].join('|'))){
      const k = wks[0];
      rows.push(`<tr><td>${sw(k.level)}Changed just now</td><td>${ranges(wks.map(x => x.w), 1)}</td><td><b>${LEVEL[k.level]} instead of ${low(LEVEL[k.base])}.</b> ${k.level === 1 ? esc(X.conditionText(cat, k.w, k, E)) + ' ' : ''}${k.adj.map(r => esc(REASON[r]) + '.').join(' ')}</td></tr>`);
    }
    return { html: `<table><tbody>${rows.join('')}</tbody></table>`, now, best: ranges(norm.filter(k => k.level === 2).map(k => k.w)) };
  }
  const cache = new Map(), det = cat => { if (!cache.has(cat.id)) cache.set(cat.id, details(cat)); return cache.get(cat.id); };

  /* ---- page 1: the year ---- */
  const monthAt = MONTH_START.map(s => Math.ceil(s / 7));
  const bar = wks => `<div class="wk">${wks.map((k, w) => `<span class="l${k.level}${monthAt.includes(w) ? ' m0' : ''}${k.adj ? ' ch' : ''}${w === X.nowW ? ' now' : ''}"></span>`).join('')}</div>`;
  const row = (name, cat) => { const d = det(cat); return `<div class="n">${name}</div>${bar(d.now)}<div class="d">${d.best || 'No best time here'}</div>`; };
  const spName = it => `${esc(it.name || it.sci)}${it.name ? ` <i>${esc(it.sci)}</i>` : ''}`;
  const nSpecies = pal.reduce((n, g) => n + g.items.length, 0), general = GROUPS.filter(g => shown.some(c => c.g === g.id));
  const nGen = shown.length + general.length, bySpecies = nSpecies + pal.length + nGen <= 38;
  const lines = 1 + (bySpecies ? nSpecies + pal.length : pal.length ? pal.length + 1 : 0) + nGen;
  const yr = [`<div></div><div class="mo">${MONTHS.map((m, i) => `<span style="grid-column:${monthAt[i] + 1}/${(i === 11 ? 52 : monthAt[i + 1]) + 1}">${m}</span>`).join('')}</div><div class="d">${shifted ? 'Best time, with your season setting' : 'Best time in a normal year'}</div>`];
  if (pal.length && !bySpecies) yr.push('<div class="g">Your palette</div>');
  for (const g of pal){
    if (bySpecies){ yr.push(`<div class="g">${esc(g.name)}</div>`); for (const it of g.items) yr.push(row(spName(it), g.cat)); }
    else yr.push(row(`${esc(g.name)} (${g.items.length})`, g.cat));
  }
  for (const g of general){ yr.push(`<div class="g">${esc(g.name)}</div>`); for (const c of shown.filter(c => c.g === g.id)) yr.push(row(esc(c.name), c)); }

  const eff = X.effectiveSoil(), soilTxt = `${X.TEX[eff.texture].label}, ${low(X.DRAIN[eff.drainage].label)}`;
  const season = state.seasonMode === 'normal' ? 'Long-term average' : `Spring warm-up ${X.shiftWords(E.sh.summer)}, autumn cool-down ${X.shiftWords(E.sh.winter)}`;
  const last3 = E.R ? (E.R.nowW + 2) % 52 : null, until = last3 == null ? '' : dateLabel(last3 === 51 ? 364 : last3 * 7 + 6);
  const facts = [['Soil', soilTxt + (eff.overridden ? ' (your own setting)' : ' (from the soil maps)')], ['Season', season],
    ['Weather', `${C.years} years, ${C.firstYear} to ${C.lastYear}, and the last 12 months`],
    ['Recent weather and forecast', E.applyR && until ? `Included up to ${until}. After that, make a new copy.` : 'Not included']];

  const blocks = [];   // [html, options]
  const title = P ? esc(P.site || P.fileName || L.label) : esc(L.label);
  blocks.push([`<h1>Planting calendar for ${title}</h1><div class="mut">${P && L.label !== P.site ? esc(L.label) + ', ' : ''}${esc(L.place)}${L.country ? ', ' + esc(L.country) : ''}</div><div class="facts">${facts.map(([a, b]) => `<div><b>${a}</b>${esc(b)}</div>`).join('')}</div>`]);
  const skipped = [waiting.length && `<b>${X.plural(waiting.length)} not included.</b> Choose how your deciduous trees will be supplied, then make this again.`,
    P && P.banned.length && `<b>Not timed.</b> ${P.banned.map(u => `<i>${esc(u.sci)}</i>`).join(', ')}. ${X.BANNED_WHY.replace(/<[^>]+>/g, '')}`,
    P && P.unknown.length && `<b>Not recognised.</b> ${P.unknown.map(u => `<i>${esc(u.sci)}</i>`).join(', ')}.`].filter(Boolean);
  if (skipped.length) blocks.push([`<div class="note">${skipped.join('<br>')}</div>`]);
  blocks.push([`<div class="yr" id="yr">${yr.join('')}</div>`, { fit: lines }]);
  blocks.push([`<div class="key"><span><i style="background:#00BD9E"></i>Best time</span><span><i style="background:#99E5D8"></i>Suitable, with conditions</span><span><i style="background:#F7F7F6;border:.4pt solid #A7A7BB"></i>Not suitable</span><span><i style="border:.9pt solid #242456"></i>This week</span>${[...cache.values()].some(d => d.now.some(k => k.adj)) ? '<span><i style="background:#CF98D9;height:.8mm;vertical-align:.8mm"></i>Changed by recent weather or the forecast</span>' : ''}<span>Each block is one week. Conditions and reasons are in the plant by plant pages.</span></div>`]);

  /* ---- plant by plant ---- */
  let first = true; const H2 = () => first ? (first = false, '<h2 style="padding-top:4mm">Plant by plant</h2>') : '';
  const pot = c => c.potNote ? `<p class="ex">${c.potNote}</p>` : '';
  for (const g of pal){
    const n = g.items.length;
    blocks.push([`${H2()}<div class="pl"><div><h3>${esc(g.name)}</h3><p class="ex">${n} ${n > 1 ? 'species in your palette, all with the same planting dates' : 'species in your palette'}. Listed below.</p>${pot(g.cat)}</div>${det(g.cat).html}</div>`, { keep: 1 }]);
    for (let i = 0; i < n; i += 4) blocks.push([`<div class="sp${i + 4 >= n ? ' last' : ''}">${g.items.slice(i, i + 4).map(it => `<div>${spName(it)}${it.qty ? `, <span style="white-space:nowrap">quantity ${esc(it.qty)}</span>` : ''}</div>`).join('')}</div>`]);
  }
  for (const g of general) shown.filter(c => c.g === g.id).forEach((c, i) => {
    const head = i ? '' : `<div class="gh"><h3 style="margin:0">${esc(g.name)}</h3></div>`;
    blocks.push([`${H2()}${head}<div class="pl"><div><b>${esc(c.name)}</b><p class="ex">${c.ex ? esc(c.ex) : ''}</p>${pot(c)}</div>${det(c).html}</div>`, {}]);
  });

  /* ---- your site ---- */
  const M = E.M, nv = E.never, sd = k => nv[k] || dateLabel(M[k]), raw = state.soilRaw, b = raw.bgs, kv = rows => `<table class="kv"><tbody>${rows.filter(r => r[1]).map(([k, v]) => `<tr><td>${k}</td><td><b>${v}</b></td></tr>`).join('')}</tbody></table>`;
  const keyDates = kv([['Last frost, usually', C.frostRare ? 'Frosts are rare here' : dateLabel(M.LF)], ['Frost-safe after', C.frostRare ? '' : dateLabel(M.LF90)], ['Tender plants out from', dateLabel(M.TS)], ['First autumn frost', C.frostRare || C.FF >= 364 ? 'Rare' : dateLabel(M.FF)],
    ['Soil reaches 8 °C', cap(sd('s8u'))], ['Soil reaches 10 °C', cap(sd('s10u'))], ['Soil drops below 10 °C', cap(sd('s10d'))], ['Soil drops below 8 °C', cap(sd('s8d'))], ['Dormant (bare-root) season', `${dateLabel(M.DS)} – ${dateLabel(M.DE)}`]]);
  const soil = kv([['Mapped soil type', raw.ss ? esc(raw.ss.name) : b ? `Probably ${esc(X.soilWords(b))}, estimated from the geology` : 'No soil map here, medium loam assumed'], ['Soil used here', esc(soilTxt)], ['Acidity', state.soil.phText && esc(state.soil.phText)], ['Formed from', b && b.pm && esc(X.cap(b.pm))], ['Depth', b && b.depth && esc(X.cap(b.depth))], ['Lime', b && b.lime && esc(X.cap(b.lime.replace('(', ' (')))]]);
  const place = kv([['Coordinates', `${L.lat.toFixed(4)}, ${L.lon.toFixed(4)}`], ['Weather grid square', `${C.gridLat.toFixed(2)}, ${C.gridLon.toFixed(2)}`], ['Height above sea level', `${Math.round(C.elevation)} m`], ['Latest weather used', C.cur.lastDate ? new Date(C.cur.lastDate + 'T12:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }) : '–']]);
  blocks.push([`<h2>Your site</h2><div class="cols c3"><div><h3>${shifted ? 'Key dates, with your season setting' : 'Key dates in a normal year'}</h3>${keyDates}</div><div><h3>Soil</h3>${soil}</div><div><h3>Location</h3>${place}<h3 style="padding-top:3mm">What this soil means</h3><p>${X.SOIL_NOTES[eff.texture]}</p>${C.smOK ? '' : '<p style="padding-top:2mm">The nearest weather grid square is mostly sea, so there is no soil moisture here. Waterlogging and dry soil are left out.</p>'}</div></div>`, { page: 1 }]);
  const days = i => Array.from({ length: (MONTH_START[i + 1] ?? 365) - MONTH_START[i] }, (_, k) => MONTH_START[i] + k), avg = (a, i) => { const v = days(i).map(d => a[d]).filter(x => x != null && Number.isFinite(x)); return v.length ? v.reduce((p, q) => p + q, 0) / v.length : null; };
  const mrow = (n, a, f) => `<tr><th>${n}</th>${MONTHS.map((_, i) => { const v = avg(a, i); return `<td>${v == null ? '–' : f(v)}</td>`; }).join('')}</tr>`, deg = v => `${(Math.abs(v) < .05 ? 0 : v).toFixed(1).replace('-', '−')} °C`;
  const W = 1200, H = 230, all = [...E.stW, ...E.atW], y0 = Math.floor(Math.min(0, ...all) - 1), y1 = Math.ceil(Math.max(...all) + 1), x = d => (d + .5) / 365 * W, y = v => H - (v - y0) / (y1 - y0) * H;
  const path = a => a.map((v, d) => `${d ? 'L' : 'M'}${x(d).toFixed(1)} ${y(v).toFixed(1)}`).join(''), ticks = [0, 5, 10, 15, 20, 25].filter(v => v > y0 && v < y1);
  const svg = `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none">${E.frost.map((f, d) => f > .3 ? `<rect x="${(d / 365 * W).toFixed(1)}" y="0" width="${(W / 365 + .3).toFixed(2)}" height="${H}" fill="#CCF0FF"/>` : '').join('')}${ticks.map(v => `<line x1="0" x2="${W}" y1="${y(v)}" y2="${y(v)}" stroke="#D9D9D6" vector-effect="non-scaling-stroke"/>`).join('')}<path d="${path(E.atW)}" fill="none" stroke="#7B7B98" stroke-width="1.6" stroke-dasharray="5 3" vector-effect="non-scaling-stroke"/><path d="${path(E.stW)}" fill="none" stroke="#242456" stroke-width="2.2" vector-effect="non-scaling-stroke"/></svg>${ticks.filter(v => v % 10 === 0).map(v => `<span style="top:${y(v) / H * 100}%">${v} °C</span>`).join('')}`;
  blocks.push([`<h3>Temperature and frost through the year</h3><p class="mut">Solid line, soil in the top 7 cm. Dashed line, air. Blue, air frost on more than 30% of nights. The table gives the average for each month.</p><div class="chart">${svg}</div><table class="mt num"><thead><tr><th></th>${MONTHS.map(m => `<th>${m}</th>`).join('')}</tr></thead><tbody>${mrow(shifted ? 'Soil, your setting' : 'Soil, normal year', E.stW, deg)}${mrow(shifted ? 'Air, your setting' : 'Air, normal year', E.atW, deg)}${mrow('Nights with an air frost', E.frost, v => Math.round(v * 100) + '%')}${mrow('Soil, last 12 months', C.cur.st, deg)}</tbody></table>`]);

  /* ---- recent weather ---- */
  const R = E.R, fc = (C.fcast || []).slice(0, 14);
  if (R){
    const pct = p => p.pct == null ? '–' : (d => `${d > 0 ? '+' : d < 0 ? '−' : ''}${Math.abs(d)}%`)(Math.round((p.pct - 1) * 100)), sg = v => v == null || !Number.isFinite(v) ? '–' : `${v > .05 ? '+' : v < -.05 ? '−' : ''}${Math.abs(v).toFixed(1)} °C`;
    const rain = `<table class="num rn"><thead><tr><th></th><th>Rain</th><th>Normal</th><th>Difference</th><th>Soil against normal</th></tr></thead><tbody>${[['Last 2 weeks', R.P.w2], ['Last 4 weeks', R.P.w4], ['Last 6 weeks', R.P.w6]].map(([n, p]) => `<tr><td>${n}</td>${p ? `<td>${p.rain.toFixed(0)} mm</td><td>${p.norm.toFixed(0)} mm</td><td><b>${pct(p)}</b></td><td>${sg(p.stA)}</td>` : '<td>–</td><td>–</td><td>–</td><td>–</td>'}</tr>`).join('')}</tbody></table>`;
    const one = v => (Math.abs(v) < .05 ? 0 : v).toFixed(1).replace('-', '−'), rz = X.rzWords(R, C), names = l => { const o = []; for (const g of pal) if (det(g.cat).now[X.nowW].level === l) o.push(`${g.name} (your palette)`); for (const c of shown) if (det(c).now[X.nowW].level === l) o.push(c.name); return o.length ? `<ul>${o.map(n => `<li>${esc(n)}</li>`).join('')}</ul>` : '<p>Nothing this week.</p>'; };
    blocks.push([`<h2>Recent weather and the next two weeks</h2><div class="cols cw"><div>${rain}${rz ? `<p style="padding-top:2mm"><b>Root zone (7–28 cm, estimated)</b> ${rz}.</p>` : ''}</div><div><h3>Best to plant or sow this week</h3>${names(2)}</div><div><h3>Suitable this week, with conditions</h3>${names(1)}</div></div>`, { page: 1 }]);
    if (fc.length) blocks.push([`<table class="fc num"><thead><tr><th>Forecast</th>${fc.map(f => { const d = new Date(f.date + 'T12:00'); return `<th>${d.toLocaleDateString('en-GB', { weekday: 'short' })}<br>${d.getDate()} ${MONTHS[d.getMonth()]}</th>`; }).join('')}</tr></thead><tbody>
      <tr><th>Weather</th>${fc.map(f => { const w = X.WX(f.code); return `<td>${w ? w.svg + w.label : '–'}</td>`; }).join('')}</tr><tr><th>Highest</th>${fc.map(f => `<td>${one(f.tmax)} °C</td>`).join('')}</tr>
      <tr><th>Lowest</th>${fc.map(f => `<td${f.tmin <= 2 ? ' class="fr"' : ''}>${one(f.tmin)} °C</td>`).join('')}</tr><tr><th>Rain</th>${fc.map(f => `<td>${(f.rain || 0).toFixed(1)} mm</td>`).join('')}</tr></tbody></table><p class="mut" style="padding-top:2mm">Blue shows a frost risk, a night of 2 °C or below.</p>`]);
    blocks.push([`<h3>What this changes in the calendar${E.applyR ? '' : ' (switched off)'}</h3>${X.recentNotes ? `<ul>${X.recentNotes}</ul>` : '<p>Recent weather has been close to normal and the forecast has no frosts, heavy rain or dry spells that matter, so the calendar shows the usual advice.</p>'}<p class="mut">Only this week and the next two can change. Later weeks keep the normal-year advice.</p>`]);
  }

  /* ---- how to read it ---- */
  blocks.push([`<h2>How to read this calendar</h2><div class="cols c2"><div><h3>Ratings</h3><p><b>Best time</b> is when the plant is most likely to establish well.</p><p>${X.texts.cond}</p><p><b>Not suitable</b> means wait. The plant by plant pages say why.</p><p>${X.texts.water}</p><p>Dates run in whole weeks. They come from the normal year at this location, worked out from ${C.years} years of weather and the soil shown${shifted ? ', and moved by your season setting' : ''}.</p><h3>Pot-grown trees and shrubs</h3><ul>${X.texts.pots}</ul></div><div><h3>Limits</h3><p>${X.texts.limits}</p><h3>Sources</h3><p class="mut">${X.texts.sources}</p><p class="mut">The live calendar is at https://delislenc.github.io/planting-calendar/</p></div></div>`, { }]);

  /* ---- write the tab, then lay the blocks out on pages ---- */
  const file = `Kew Reach planting calendar ${(P && P.site) || L.label} ${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`.replace(/[\\/:*?"<>|]/g, '');
  doc.open(); doc.write(`<!DOCTYPE html><html lang="en-GB"><head><meta charset="utf-8"><meta name="viewport" content="width=1180"><base href="${esc(X.base)}"><title>${esc(file)}</title><style>${CSS}</style></head><body><div class="bar"><button type="button" id="save">Save as PDF</button><span>Choose “Save as PDF” as the printer. If your browser asks, use A4 landscape, no margins and background graphics on.</span></div><main></main></body></html>`); doc.close();
  await Promise.all(['300 12px "DM Sans"', '600 12px "DM Sans"', '300 12px "IBM Plex Serif"'].map(f => doc.fonts.load(f)));
  const main = doc.querySelector('main'), pages = []; let bd;
  const newPage = () => { const p = doc.createElement('section'); p.className = 'page'; p.innerHTML = `<div class="hd"><img src="assets/logos/KewReach_Primary_Dark.svg" alt="Kew Reach"><span>Planting calendar for ${title}</span></div><div class="bd"></div><div class="ft"><img src="assets/logos/RBGKew-black.png" alt="Royal Botanic Gardens, Kew"><span class="r"></span><span>Made on ${made}</span><b></b></div>`; main.appendChild(p); pages.push(p); bd = p.querySelector('.bd'); };
  const over = () => bd.lastElementChild.getBoundingClientRect().bottom > bd.getBoundingClientRect().bottom + .5;
  newPage();
  const MM = 96 / 25.4, used = () => bd.lastElementChild ? bd.lastElementChild.getBoundingClientRect().bottom - bd.getBoundingClientRect().top : 0;
  let prevKeep = null; const problems = [];
  for (const [html, o = {}] of blocks){
    if (o.page && bd.children.length) newPage();
    const el = doc.createElement('div'); el.innerHTML = html;
    if (o.fit){ const rh = Math.min(6.2, (bd.clientHeight - used()) / MM / o.fit - .02 - 11 / o.fit); el.style.setProperty('--rh', rh.toFixed(3) + 'mm'); el.style.setProperty('--fs', Math.min(9, rh * 2.16).toFixed(2) + 'pt'); }   // rows shrink to keep the year on one page
    bd.appendChild(el);
    if (over() && bd.children.length > 1){ el.remove(); const k = prevKeep && prevKeep.parentElement === bd && bd.children.length > 1 ? prevKeep : null; newPage(); if (k) bd.appendChild(k); bd.appendChild(el); }
    if (over()) problems.push(el.textContent.slice(0, 60));
    prevKeep = o.keep ? el : null;
  }
  pages.forEach((p, i) => p.querySelector('.ft b').textContent = `${i + 1} of ${pages.length}`);
  await Promise.all([...doc.images].map(i => i.decode().catch(() => {})));
  doc.getElementById('save').addEventListener('click', () => win.print());
  doc.documentElement.dataset.ready = JSON.stringify({ pages: pages.length, problems });
}
