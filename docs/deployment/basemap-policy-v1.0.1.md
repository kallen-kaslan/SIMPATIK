# Basemap Policy — V1.0.1

Basemap is optional. Empty or invalid configuration renders local background-only map; points, labels, inspection, matching, and exports must remain usable.

## Configuration

`NEXT_PUBLIC_MAP_TILE_URL` and `NEXT_PUBLIC_MAP_SATELLITE_TILE_URL` are browser-visible build-time values. Each must be an approved HTTPS raster template containing `{z}`, `{x}`, and `{y}`. Credentials, private tokens, wildcard hosts, fragments, and encoded template placeholders are rejected. Satellite never falls back to road URL.

Each active URL needs matching attribution:

- `NEXT_PUBLIC_MAP_TILE_ATTRIBUTION`
- `NEXT_PUBLIC_MAP_SATELLITE_TILE_ATTRIBUTION`

Attribution must match provider terms and current source credits. Current code displays configured text in custom map footer and passes it to MapLibre source metadata. Provider approval, CORS, rate limits, privacy, and licensing remain deployment-owner decisions.

## CSP

`next.config.ts` derives `img-src` and `connect-src` origins only from validated configured URLs. No wildcard, implicit public provider, or arbitrary external origin is allowed. CSP remains strict when no provider is configured.

## Provider findings

Historical development used OpenStreetMap raster and Esri World Imagery. They are not enabled by this release. OSM requires attribution, active viewport use, cache compliance, and no bulk/offline use; browser requests must follow current tile policy and referrer/network requirements. Esri credits and terms can change by source/extent, and World Imagery metadata reports `exportTilesAllowed: false`. Use an internal/self-hosted tile host only after written approval and correct dynamic attribution, or keep no-basemap mode. Current app accepts approved configured attribution text; it does not fetch provider credit metadata dynamically.

References reviewed 2026-12-10:

- https://operations.osmfoundation.org/policies/tiles/
- https://www.openstreetmap.org/copyright
- https://osmfoundation.org/wiki/Licence/Attribution_Guidelines
- https://services.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer?f=pjson
- https://developers.arcgis.com/documentation/glossary/esri-attribution
- https://doc.esri.com/en/arcgis-online/latest/reference/display-copyrights.html
- https://goto.arcgisonline.com/termsofuse/viewtermsofuse

## Validation boundary

No office server, GeoServer, intranet tile endpoint, or production browser was accessed. Provider URL, CORS, proxy, and attribution must be validated on approved QA/server environments before enabling values.
