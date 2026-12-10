[2026-12-10] fix: second audit: meadow seed winter window now ends at bud-break (S6 below/above collapsed or spanned the year where the soil never cools to 6 °C, e.g. Scilly); heavy-rain, frost-band, sea-cell, supply-list and annuals wording aligned with the rules and statement
[2026-12-10] docs: method statement V0.3 (new file; V0.2 and Josh Styles' reviewed copy kept in SharePoint as the record). Adds first autumn frost, fallbacks, soil inference, slider cross-over, display thresholds, RHS sources, six-site Table 6 and reviewer question 12 on frost
[2026-12-10] feat: review by Josh Styles: cell-grown trees group (30 groups); ferns and snowdrops/bluebells wet-sensitive; meadow seed best into early winter (stratification); cornfield annuals best in autumn; "wetland plants"; UK-sourced stock, invasive pond plant and English bluebell advice; made-ground warning
[2026-12-10] fix: frost forecast uses the same 2 °C ground-frost proxy as the frost dates (was 0 °C); graph frost band labelled as information (planting cap stays at >50%, to revisit); cards 03 and 04 share one root-zone wetter/drier reading; page method text now matches the rules; replay extended to six sites (Braemar, Keswick, Aberystwyth, Cambridge added)
[2026-12-08] docs: method statement issued as V0.2, 08.12.2026 (cover, Table 7 and file names)
[2026-12-08] docs: Word master updated for ERA5-only data, long-term average default and Fort William replay results (Table 6); the late-November topsoil example in 9.4 removed, as it came from the mixed-model data
[2026-12-08] decision: calendar opens on the long-term average again; matching to this year moved the Kew frost-safe date from 6 May to 27 March after a mild early March 2026, against the downgrade-only principle. Still available as a button
[2026-12-08] fix: weather history is ERA5 throughout (models=era5_seamless). Open-Meteo default switches to IFS in 2017, so soil moisture now was compared with a different model (Fort William 0.48 to 0.70, 11 false-leaning wet weeks in 2026 vs 4). Last ~5 days come from IFS shifted to ERA5 level. Replay rerun at Kew and Fort William: docs/replay.js
[2026-12-07] docs: Word master section 6.1 and question 10 updated: the user chooses the form of supply, no root-balled default
[2026-12-07] decision: no default for how a palette’s deciduous trees are supplied; their dates stay hidden until the user picks (colleague feedback: an unnoticed default could set the wrong season). Saplings and whips added as an option. The postcode calendar still shows every group, as each stock type has its own row
[2026-12-07] docs: Word master adds section 6.1 (uploaded palettes), limitation 09 and reviewer questions 10-11; section 08 corrected, as the calendar opens matched to this year and can move windows earlier, which sits awkwardly with the downgrade-only rule
[2026-12-07] fix: entering a postcode (or picking a map point) now clears an uploaded palette and shows the full calendar; palettes with no location ask for the site postcode under the upload button, so the main box has one meaning
[2026-12-07] decision: palette exports without a location (older PDFs, CSV) need a postcode; site names are not geocoded, as a guess could be wrong and would send client project names to an outside service
[2026-12-07] feat: "Upload Site Planting Palette" (PDF, Excel, CSV from app.kewreach.com) as an alternative to a postcode; read in the browser so client files are never uploaded. Species timed by type (deciduous by stock, evergreen, borderline-hardy); root-balled is the default as its windows are the more cautious. pdf.js is self-hosted for the same privacy reason
[2026-12-04] docs: Word master explains that Open-Meteo fills the last ~5 days (before final ERA5 arrives) from ECMWF IFS, so recent weather runs to yesterday but those days are model output, not final reanalysis
[2026-12-04] fix: footer now carries the Open-Meteo attribution link, CC BY 4.0 licence link, a note of how the data were changed and the Copernicus credit, as the Open-Meteo licence requires (colleague licence check); free-API commercial-use question still open
[2026-12-04] docs: hero blurb reworded to mention the 2-week forecast, at user request
[2026-12-04] fix: footer RBG Kew logo set to 47px so its visible artwork matches the Kew Reach logo (that PNG has ~21% transparent padding)
[2026-12-04] fix: removed the "Photo — Kew Reach" label from the hero photo at user request; credit kept in the footer sources line
[2026-12-04] fix: footer shows Kew Reach and RBG Kew logos side by side at the same size (60px)
[2026-12-04] fix: hero photo sized to the yellow keyline (0.90 x height) and flush to the screen edge; page content widened (max 1760px) so text starts nearer the left; larger Kew Reach logo; white RBG Kew logo added bottom right of the navy at user request
[2026-12-04] decision: methodological statement master moved to Kew Reach SharePoint (KR - Documents/Non-Project Specific/1.4 - Products/Planting Calendar); code stays in this repo, matching how other Kew Reach tools keep docs there and code here. docs/ docx is a snapshot only
[2026-12-04] feat: daily weather symbols in the forecast from the WMO weather code; drawn flat in brand colours as a deliberate exception to the design system no-icons rule (display only, not used in rules)
[2026-12-04] fix: forecast boxes headed "Fri 4th" in brand green (deeper green on frost days) instead of separate day and date numbers
[2026-12-04] fix: forecast limited to 14 days in both the rules and the download, matching the two 7-day rows on the page; Word master updated from 16-day to 14-day
[2026-12-04] fix: forecast shown as two 7-day rows (Next 7 days, Days 8-14) instead of one scrolling 16-day strip; rules still read all forecast days
[2026-12-04] feat: season setting defaults to "Match this year so far" (active button light green, slider moves = custom); plant groups now a tick-list dropdown beside Your soil; controls re-laid as compact adjusters + wide map; hover hint above first bars
[2026-12-04] docs: soil moisture labelled as a model estimate (ERA5) in the tool and the Word master; no ground readings are used, COSMOS-UK noted as a possible check
[2026-12-04] fix: waterlogging frequency now smoothed over 21 days (was 29) to match the methodological statement; frost wording in the Word master set to 11 days (a centred window needs an odd length). Cached normals refresh via v8
[2026-12-04] decision: the Word methodological statement (master edited in OneDrive) is the source of truth; PDF removed, methodology_spec.py kept for reference only and must not be used to rebuild. Doc now says frost/frozen smoothing 10 days and waterlogging 21 days; tool still uses 11 and 29
[2026-12-04] docs: methodological statement V0.1 (Kew Reach print kit) for expert review of the advice metrics; rebuild from docs/methodology_spec.py when the method changes
[2026-12-04] fix: wet/dry rules now use 6-week rain + root-zone (7-28 cm) moisture; topsoil (0-7 cm) swings within days and read "drier than normal" after a wet month. Table shows 2/4/6 weeks. Saved weather is reused when the service refuses (daily limit hit during testing). Calendar key moved below the graph
[2026-12-04] fix: recent-weather rules retuned by replaying 1996-2025 at Kew and Fort William (old wet rule fired 31% of winter weeks, dry 42% of summer weeks); now one 8-week rain figure AND topsoil vs usual, each firing ~2-15% of weeks; chart taller with fitted scale
[2026-12-04] feat: recent weather (2/4/8-week rain and soil temp vs normal, topsoil wetness now) and 16-day forecast adjust this week and the next two; downgrade-only, scaled by drainage, switchable (boss review: data was fetched but recent weather did not affect advice)
[2026-12-04] decision: tried repeated month labels per group, full-height blue month lines and a print layout; reverted at user request as too busy
[2026-12-04] feat: both soil layers on by default and a hover box with soil composition; BGS WMS needs its 1 km layer too, as the detailed one only draws below 1:47,000
[2026-12-04] fix: soil texture/drainage drop-downs moved into the calendar header row so they read as calendar settings, with a "what do these mean" explainer
[2026-12-04] fix: soil override moved below the map with plain-English options and a live "what changed" note; users read the drop-downs as map controls
[2026-12-04] fix: audit — frost-safe now uses a 2 °C ground-frost proxy plus nights >7 °C; ERA5 air frost put tender planting ~4 weeks early
[2026-12-04] fix: dryness is plant-available water vs the site's own field capacity (was relative, so every site was "dry" each summer and autumn sowing vanished); dry only caps at possible
[2026-12-04] fix: sea-dominated ERA5 cells (e.g. Scilly) have no soil moisture; detected and wet/dry rules skipped instead of blanking seed rows
[2026-12-04] fix: Soilscapes classes mapped by explicit 27-row table (bogs had no pH, saltmarsh was loam, restored spoil was free-draining)
[2026-12-04] fix: plant rows per science review — Mediterranean shrubs row (spring), tender annual examples moved, lawn autumn window earlier, evergreen autumn best ends at soil 10 °C
[2026-12-04] decision: weather split into 30-yr normals (cached 30 days) + last 13 months (cached 6 h); one 30-yr download uses most of Open-Meteo's free per-minute quota
[2026-12-04] feat: soil map panel (Leaflet + OSM, Soilscapes tiles, BGS WMS); click to query soil or build the calendar for that point
[2026-12-04] decision: live copy published as public repo delislenc/planting-calendar (GitHub Pages); this folder is the source, re-push there to update
[2026-12-04] decision: hosting outside Claude; artifact CSP blocks the postcode, weather and soil APIs the page needs live
[2026-12-04] decision: Kew Reach logo uses PNG; the design system SVGs have lost their fill styles and render black
[2026-12-04] refactor: restyled to Kew Reach Design System (Plex Serif/DM Sans/DM Mono, navy/green, no glyph icons; constraint marks are coloured underlines)
[2026-12-04] decision: waterlogging risk = how often soil is in the location's wettest 10% of days; ERA5 moisture plateaus all winter, so a plain index downgraded the whole bare-root season on clay
[2026-12-04] decision: windows are tied to local markers (soil-temp crossings, frost dates, dormancy), not fixed months, so sliders and soil shift them consistently
[2026-12-04] decision: SoilGrids only as last resort; it is slow and often times out, while Soilscapes + BGS cover GB
[2026-12-04] todo: Northern Ireland has no open soil API wired in (AFBI map); urban NI points fall back to loam
[2026-12-04] feat: postcode-driven planting calendar with 30-yr Open-Meteo climate, Cranfield/BGS soil and season sliders
