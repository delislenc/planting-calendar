# Local Planting Calendar

A one-page, year-round planting calendar for any UK postcode. The timings come from that location's own weather history and mapped soil type.

**Live:** https://delislenc.github.io/planting-calendar/ (public, from the repo [delislenc/planting-calendar](https://github.com/delislenc/planting-calendar)).

**Methodological statement (master, Word):** Kew Reach SharePoint › KR - Documents › Non-Project Specific › 1.4 - Products › Planting Calendar. The copy in `docs/` is a snapshot; edit the SharePoint one.

## Run it

```powershell
node serve.js
```

Then open http://localhost:8765. No install or API keys are needed. Use the local server rather than opening the file directly, because some soil-map services check where requests come from.

## What it does

- **Postcode → location** via postcodes.io. Partial or retired postcodes fall back to the district centre.
- **30 years of daily weather up to yesterday** (Open-Meteo, ERA5 only, with the last ~5 days filled from ECMWF IFS and matched to it): air and soil temperature, frost, rain and soil moisture. From these it works out local key dates: last frost, frost-safe date, when the soil passes 6/8/10/12 °C, and the dormant season for bare-root planting.
- **Soil**: Cranfield Soilscapes (England & Wales) and BGS Soil Parent Material (Great Britain), with ISRIC SoilGrids as a fallback (e.g. Northern Ireland). Texture and drainage move the dates: clay and peat warm late and waterlog, while sand and chalk warm early and dry out. There is a manual override.
- **28 plant groups** in 8 botanical life-form families (Raunkiær life forms, as recorded in Kew's Plants of the World Online), each with a plain-English name and examples. Each group can be toggled on or off.
- **Site palette upload**: a PDF, Excel or CSV export from [Palette](https://app.kewreach.com/) gives one calendar row per species. The file is read in the browser (`assets/palette.js`, with a self-hosted pdf.js in `assets/vendor/`) and never uploaded.
- **Season sliders** shift spring warm-up and autumn cool-down by up to ±6 weeks. The calendar opens on the long-term average; "Match this year so far" sets them from the last 4 weeks of modelled soil temperatures.

The method, sources and limits are explained at the bottom of the page.

## Brand

Styled to the Kew Reach Design System. The fonts, logo, yellow keyline and first-party photo in `assets/` are copied from the design system artifact.

## Notes

- Open-Meteo's free tier is rate-limited per minute. Each location's processed climate is cached in `localStorage` for the day, and a rate-limited request retries automatically.
- The soil maps show the typical soil of the area, not your plot.
