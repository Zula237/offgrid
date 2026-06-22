# PRD — Offgrid Signal Hunter (offline coverage + GPS)

## One-sentence brief

Mobile app for iOS and Android that works offline to show where a user has a chance of finding mobile signal (2G/3G/4G/5G) and guides them there using offline coverage map tiles, precomputed radio models, DEM terrain, GPS/compass, and optional on-device measurements for calibration.

## 1. Problem and user scenarios

### Primary users

- **Hiker / bushcrafter / overlander:** Needs to find a practical “signal run” from a valley without coverage and identify the closest viewpoint with the highest chance of reception.
- **Digital nomad in a van:** Plans overnight or daytime work locations and wants a probability heatmap for upload performance, for example greater than 5 Mbps uplink, plus fallback expectations for SMS or VoLTE.
- **Field technician / emergency volunteer:** Needs the fastest reachable point with coverage from a specific operator or band, for example Vodafone 700 MHz / n28, without a data connection.
- **Low-battery emergency user:** With very limited battery, needs a low-power mode that shows the nearest likely signal point once, without continuous GPS polling or animations.

### Jobs to be done

1. Find the nearest chance of any mobile signal, at least 2G/SMS.
2. Find the best uplink location for uploading media, for example greater than 10 Mbps.
3. Navigate there on foot or forest tracks, fully offline.
4. Understand whether terrain shadowing makes the prediction unreliable.
5. Choose the best operator, technology, and band to target.

### Anti-goals for v1

- Do not position the app as a safety-certified critical communication tool.
- Do not require online services after the user has downloaded the required regional data packs.

## 2. Measurable goals

- **Time to first insight:** Under 10 seconds after app launch for map, heatmap, and compass guidance to the closest candidate.
- **Regional pack size:** Up to 600 MB per country for Czech Republic, with sub-region packs up to 250 MB.
- **Prediction error:** Binary coverage yes/no error no more than 15 percentage points against ground-truth validation measurements.
- **Battery:** One hour of active “signal hunt” navigation consumes less than 8% battery on iPhone 13 Pro and Pixel 7 reference devices.
- **Reliability:** Crash-free rate of at least 99.5%.

## 3. Data and licensing

### Data sources

- **Regulatory coverage layers:** Published regulator maps or shapes for availability and aggregated bands. These may be raster-only and require vectorization and generalization.
- **OpenCelliD (ODbL):** Cell positions such as eNodeB/gNodeB data, with variable crowdsourced quality. Used for direction, band, and distance estimates.
- **Ookla Open Data (CC BY 4.0):** Quarterly performance grids for download, upload, and latency. Used as prior data and calibration input.
- **Mozilla Location Service:** Treat carefully because of licensing constraints; use primarily as a reference source if compatible.
- **OSM / OpenMapTiles:** Basemap, navigation graph, tracks, and forest roads.
- **DEM:** SRTM/ASTER around 30 m resolution, and optionally EU-DEM, for terrain shadowing.

### Licensing principles

- Keep derived coverage tiles separated from the basemap and provide attribution in the app and About screen.
- Respect ODbL share-alike obligations for derived database works.
- Provide CC BY 4.0 attribution for Ookla-derived data.
- Avoid copying proprietary operator coverage maps directly; fuse public data and opt-in measurements instead.

## 4. Product architecture

```text
[Data ingest] → [ETL/QA] → [Radio model & fusion] → [Tiling] → [Packager]
→ [Signed manifest + CDN] → [App updater] → [On-device store]
→ [Renderer] → [Signal Hunt UI]
```

### Key architecture decisions

- **Tile formats:** Use PMTiles for heatmaps because of single-file packaging, range-friendly access, and fast indexes. Support MBTiles for basemap fallback where library support is stronger.
- **Renderer:** Use MapLibre GL Native on iOS and Android with an OpenMapTiles-derived style.
- **Coverage layer:** Use multi-zoom raster heatmap tiles and vector isolines for probability thresholds.
- **Terrain:** Render hillshade on device and include precomputed line-of-sight penalties in coverage tiles.

## 5. Radio model

The model should provide a fast probability of usable signal, `P(signal)`, from 0 to 1, plus an estimated uplink value.

### Offline batch pipeline

1. **Cell seed:** Ingest OpenCelliD or equivalent sources. Estimate position, band proxy, antenna height, and sectorization, assuming 3 × 120° sectors where unknown.
2. **Pathloss:** Apply Okumura-Hata / COST-231 variants with land-cover clutter to estimate path loss as a function of distance, frequency, and antenna height.
3. **Terrain line of sight:** Use DEM to estimate line of sight and coarse Fresnel clearance, producing a signal penalty.
4. **Fusion:** Combine multiple cells and operators with max-combining on an RSRP proxy, then calibrate with empirical grids such as Ookla data.
5. **Discretization:** Write probability heatmaps, for example 256 levels, to zoom levels 8–14.

### Rationale for precomputation

Real-time on-device Hata/DEM/LOS computation is too expensive for v1 because it increases latency and battery usage. The v1 client should query precomputed tiles and lightweight local indexes.

### Optional field calibration

- Android can passively log RSRP/RSRQ/NR metrics with runtime permission and careful battery management.
- iOS should rely mostly on prediction and visual estimates because low-level radio metrics are not generally available through public APIs.
- Opt-in uploads must be anonymous, coarse, and privacy-preserving.

## 6. On-device data model

```text
/packs/
  cz_base.mbtiles
  cz_coverage.pmtiles
  cz_dem.pmtiles
/index/
  manifest.json
  manifest.sig
  cells_vlite.bin
```

- `cz_base.mbtiles`: OpenMapTiles light basemap.
- `cz_coverage.pmtiles`: Probability heatmap and isolines.
- `cz_dem.pmtiles`: Hillshade and elevation rasters for visual terrain context.
- `manifest.json`: Version, ETag, hash, minimum app version, and changed tile references.
- `manifest.sig`: Ed25519 signature verified before applying updates.
- `cells_vlite.bin`: Optional FlatBuffers or compact binary quadtree index of approximate cell positions for compass hints.

## 7. v1 features

1. **Signal Hunt:** One-tap “Find signal” flow with goals such as any signal, data above 10 Mbps, VoLTE, or operator-specific target. Shows up to three nearest candidates, compass guidance, and estimated time.
2. **Heatmap and isolines:** Toggle by operator, technology, low-band/mid-band class, probability, and upload estimate.
3. **Offline route:** Short walking route over OSM-derived paths, without spoken turn-by-turn navigation.
4. **Terrain shadow visualization:** Hillshade plus estimated line-of-sight shadow overlays.
5. **Antenna Finder:** Compass vector to the most likely serving cell from `cells_vlite.bin`, clearly labeled as an estimate on iOS.
6. **Measurement opt-in:** Android logger with 5–30 second intervals, local correction, and optional anonymous upload.
7. **Place planner:** Given an area of interest and goal, recommend three to five spots scored by accessibility, signal, and elevation gain.
8. **Offline updates:** Pausable delta updates for packs.
9. **Attribution and legal:** Dedicated license and attribution screen.

## 8. UX flows

### First run

1. Select one or more regions.
2. Download packs.
3. Show a short onboarding explaining legends, confidence, accuracy, and battery tradeoffs.

### Find signal

1. Choose target goal.
2. Show map, compass, and three ranked candidates.
3. Tap a candidate.
4. Route offline.
5. On arrival, check predicted quality and, where available, measured radio values.

### Trip planning

1. Draw or import a route.
2. Highlight dead zones and ridge boosts.
3. Export route and recommendations to GPX.

## 9. Technical implementation

### Client

- **Libraries:** MapLibre GL Native, PMTiles binding in C++ or Rust, SQLite for user data, and FlatBuffers or another compact binary format for `cells_vlite.bin`.
- **Languages:** Native Kotlin and Swift, or Kotlin Multiplatform with a shared core for tile access and compass logic.
- **Location:** Use Fused Location Provider on Android and Core Location on iOS with adaptive duty cycling.
- **Performance:** Enforce tile cache memory limits, prefetch nearby zooms, and target render budget below 12 ms per frame.
- **Battery:** Step GPS rate down from 1 Hz to 0.2 Hz where possible and use geofencing or stationarity detection when stopped.

### Server and ETL

- **Ingest:** OpenCelliD dumps, Ookla grids, DEM files, and OSM extracts.
- **ETL:** Python, GDAL, tippecanoe/tilemaker, and r5 or OSRM for a walking graph.
- **Model:** Batch pathloss and LOS computation with Spark or GeoPandas depending on scale.
- **Tiling:** Raster heatmaps, WebP fallback where needed, and MVT isolines.
- **Packaging:** PMTiles, signed manifests, and upload to CDN.

### Updates

- Update data quarterly and app-visible packs roughly monthly, without requiring a fixed client release cadence.
- Use delta updates based on lists of changed tiles.

## 10. Candidate selection heuristic

```pseudo
inputs: user_pos, goal(any | uplink10 | volte | operator)
C = queryCoverageTiles(user_pos, radius = 8 km)
for each candidate_spot in C:
  score = w1 * P_signal
        + w2 * Uplink_est
        + w3 * elevation_gain(user_pos, candidate_spot)
        + w4 * LOS_margin
  penalize if slope > 25°
  penalize if private_land
  penalize if no_path
return top K spots where path_length <= 5 km and elevation_gain <= 300 m
```

The uplink proxy should combine RSRP, band class, crowdsourced uplink grid, and coarse cell-load heuristics. LOS margin should use a simplified first Fresnel zone for representative frequencies such as 800, 1800, and 3500 MHz.

## 11. Platform limitations

- **iOS:** RSRP/RSRQ/PCI are not generally available through public APIs. The product should frame iOS output as prediction plus visual estimate.
- **Android:** `TelephonyManager#getAllCellInfo()` can provide RSRP/RSRQ/TA/NR values but requires runtime permissions and battery-aware polling.
- **5G NSA vs SA:** Hide raw network complexity behind user-facing “usability” and confidence.

## 12. Privacy

- Crowdsourcing is off by default.
- Default operation remains on-device.
- Opt-in uploads use coarse 200–500 m locations, no identifiers, TLS, and signed payloads.
- Store aggregate grids rather than precise user tracks.

## 13. QA and quality measurement

- Run field tests in Krušné hory, Šumava, and Jeseníky across forests, valleys, and ridges.
- A/B test compass versus map-arrow guidance for time to first connection.
- Benchmark battery use with scripted signal-hunt routes.
- Validate predictions against independent measurements with ROC/AUC and target F1 greater than 0.8 for usable data.

## 14. Monetization and distribution

- **Free core:** One region and basic heatmap.
- **Pro:** More regions, uplink goals, planner, crowdsourced corrections, and faster pack updates.
- **Enterprise:** Offline SDK and private packs for emergency services or field organizations.

## 15. Risks and mitigations

- **Operator marketing maps differ from reality:** Use fused public data, field calibration, and confidence overlays.
- **DEM and clutter resolution limits:** Show uncertainty hatching in high-risk terrain and dense urban areas.
- **Licensing complexity:** Separate data products, provide attribution, and complete legal review before release.
- **Battery drain:** Use adaptive duty cycling and low-power mode.
- **iOS measurement limits:** Ensure the app remains useful through heatmaps, LOS modeling, and uplink priors without raw RSRP.

## 16. Roadmap

### MVP

- Czech Republic offline packs.
- Any-signal heatmap.
- “Find signal” flow.
- Offline route.
- Compass guidance to candidates.

### v1

- Operator and technology filters.
- Uplink goals.
- Place planner.
- DEM shadow visualization.
- Delta updates.

### v2

- Crowdsourced correction.
- Camp sweet-spot mode.
- GPX export.
- Enterprise exports.
- More detailed band modeling.

## 17. Telemetry

- **Local telemetry:** Time to connection, number of turns or steps, selected candidate, and success.
- **Optional upload:** Aggregated heatmap error data only; no PII.

## Appendix A. Terminology

- **RSRP/RSRQ/SINR:** Signal strength and quality metrics.
- **Low-band:** 700/800 MHz; better range and penetration in valleys.
- **Mid-band:** 1800/2100/2600 MHz; better capacity and speed.
- **n78:** 3.5 GHz; high throughput but strongly line-of-sight dependent.
- **LOS/Fresnel:** Optical visibility and propagation clearance; obstructions reduce quality.

## Appendix B. Internal API sketch

```ts
// Candidate spots around user
GET /v1/candidates?lat=..&lon=..&goal=uplink10&radius_km=8
// → { spots: [{lat, lon, score, los_margin, est_uplink, operator_hint}], tiles: [z/x/y@z14..] }

// Manifest
GET /packs/cz/manifest.json
// → { version, etag, changed: [tileids], minAppVersion }

// Cells lite index
GET /packs/cz/cells_vlite.bin
// → FlatBuffers schema v1
```
