# Local Planting Calendar

A one-page, year-round planting calendar for any postcode in England or Wales. The timings come from that location's own weather history and mapped soil type.

**Live:** https://delislenc.github.io/planting-calendar/ (public, from the repo [delislenc/planting-calendar](https://github.com/delislenc/planting-calendar)).

**Methodological statement (master, Word):** Kew Reach SharePoint › KR - Documents › Non-Project Specific › 1.4 - Products › Planting Calendar. The copy in `docs/` is a snapshot; edit the SharePoint one.

## Run it

```powershell
node serve.js
```

Then open http://localhost:8765. No install or API keys are needed. Use the local server rather than opening the file directly, because some soil-map services check where requests come from.

## What it does

- **Postcode → location** via postcodes.io. Partial or retired postcodes fall back to the district centre.
- **30 years of daily weather up to yesterday** (ERA5-Land and ERA5, with the last ~5 days filled from ECMWF IFS and matched to it). The 30-year normals are stored with the site (`normals/`), so a lookup only asks Open-Meteo for the last 12 months and the 14-day forecast (about 30 calls instead of about 830): air and soil temperature, frost, rain and soil moisture. From these it works out local key dates: last frost, frost-safe date, when the soil passes 6/8/10/12 °C, and the dormant season for bare-root planting.
- **Soil**: Cranfield Soilscapes (England & Wales), or, where it has no soil type (most built-up areas, 58% of postcodes), an estimate from the BGS Soil Parent Material model stored in `soil/`. Scotland and Northern Ireland are not covered for now: no soil map we could use there was good enough (see CHANGELOG, 2026-12-14). `COVERED` in `index.html` sets the area. Texture and drainage move the dates: clay and peat warm late and waterlog, while sand and chalk warm early and dry out. There is a manual override.
- **31 plant groups** in 8 botanical life-form families (Raunkiær life forms, as recorded in Kew's Plants of the World Online), each with a plain-English name and examples. Each group can be toggled on or off.
- **Site palette upload**: a PDF, Excel or CSV export from [Palette](https://app.kewreach.com/) gives one calendar row per species. The file is read in the browser (`assets/palette.js`, with a self-hosted pdf.js in `assets/vendor/`) and never uploaded.
- **Save as PDF** (`assets/export.js`) opens a print-ready A4 landscape copy of the calendar on screen, with the details that normally show on hover written out. The browser's own "Save as PDF" makes the file.
- **Season sliders** shift spring warm-up and autumn cool-down by up to ±6 weeks. The calendar opens on the long-term average; "Match this year so far" sets them from the last 4 weeks of modelled soil temperatures.

The method, sources and limits are explained at the bottom of the page.

## Stored normals (rebuild every January)

`normals/land/<y>_<x>.bin` holds the normals for each ERA5-Land grid cell (0.1°) over the UK, and `normals/rain/<y>_<x>.bin` the rain for each ERA5 cell (0.25°). They are built by `tools/build-normals.mjs` from Open-Meteo's public archive on AWS (CC BY 4.0): the same data and daily processing as the Open-Meteo API, run through the page's own `buildNormals()`. The page picks the cell the API used for the recent weather and moves temperatures to the site's height, as the API does. If a file is missing or out of date it downloads the 30 years as before.

The normals cover the 30 full years before the current one, so they go out of date on 1 January. Rebuild once ERA5 has the whole of the previous year (about 5 January), check, then publish:

```powershell
cd tools; npm install; node build-normals.mjs
node check-normals.mjs <folder of saved API responses>
```

Until it is rebuilt, the page keeps using the previous year's normals (its status line names the years used); files older than that are ignored and the page downloads the 30 years instead.

## Stored soil estimate

`soil/<e>_<n>.bin` covers one 100 km National Grid square at 1 km: the BGS parent material, and the commonest Soilscapes texture and drainage among the 15 nearest mapped points on the same parent material. It only needs rebuilding if either map changes. Unzip the [BGS 1 km model](https://www.bgs.ac.uk/datasets/soil-parent-material-model/) into a folder of its own, then:

```powershell
node tools/build-soil.mjs <folder>
```

The script prints how often the estimate is right at points it has not seen.

## Brand

Styled to the Kew Reach Design System. The fonts, logo, yellow keyline and first-party photo in `assets/` are copied from the design system artifact.

## Notes

- Open-Meteo's free tier is rate-limited per minute, hour and day, per network. Each location's processed climate is cached in `localStorage`, and a rate-limited request retries automatically. With the stored normals, a new location costs about 30 calls.
- The soil maps show the typical soil of the area, not your plot.
