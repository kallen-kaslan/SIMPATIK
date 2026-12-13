import type { StyleSpecification } from "maplibre-gl";

export type GayaBasemap = StyleSpecification;
export type KonfigurasiTile = { url: string; attribution: string };

export function urlBasemap(value: string | undefined) {
  const url = value?.trim();
  if (!url || /[\x00-\x1f\x7f]/.test(value!)) return null;
  try {
    const parsed = new URL(url);
    const template = url.slice(url.indexOf("/", "https://".length));
    return parsed.protocol === "https:" && !parsed.username && !parsed.password &&
      !parsed.search && !parsed.hash && !/[*{}%]/.test(parsed.hostname) &&
      ["{z}", "{x}", "{y}"].every((part) => template.includes(part)) &&
      !/[{}]/.test(template.replace(/\{[zxy]\}/g, ""))
      ? url
      : null;
  } catch {
    return null;
  }
}

function tile(value: string | undefined, attribution: string | undefined): KonfigurasiTile | null {
  const url = urlBasemap(value);
  const label = attribution?.trim();
  return url && label ? { url, attribution: label } : null;
}

export function konfigurasiBasemap(input = {
  jalan: process.env.NEXT_PUBLIC_MAP_TILE_URL,
  citra: process.env.NEXT_PUBLIC_MAP_SATELLITE_TILE_URL,
  attributionJalan: process.env.NEXT_PUBLIC_MAP_TILE_ATTRIBUTION,
  attributionCitra: process.env.NEXT_PUBLIC_MAP_SATELLITE_TILE_ATTRIBUTION,
}) {
  return {
    jalan: tile(input.jalan, input.attributionJalan),
    citra: tile(input.citra, input.attributionCitra),
  };
}

export function originBasemap(value: string | undefined) {
  const url = urlBasemap(value);
  return url ? new URL(url).origin : null;
}

export function offsetLabelPeta(index: number): [number, number] {
  return [0, index === 0 ? -24 : index === 1 ? 24 : -46];
}

export function pesanPetaError(message: string) {
  return /webgl|shader|context|gpu|graphics/i.test(message)
    ? "Perangkat grafis tidak dapat menampilkan peta. Tabel hasil tetap dapat digunakan."
    : "Peta dasar belum tersedia. Titik tetap dapat ditinjau.";
}

export function gayaBasemap(tile: KonfigurasiTile | string | null): GayaBasemap {
  const style: GayaBasemap = {
    version: 8,
    sources: {},
    layers: [
      {
        id: "background",
        type: "background",
        paint: { "background-color": "#eaf0eb" },
      },
    ],
  };
  const basemap = typeof tile === "string"
    ? { url: urlBasemap(tile), attribution: "" }
    : tile;
  if (!basemap?.url) return style;
  style.sources.basemap = {
    type: "raster",
    tiles: [basemap.url],
    tileSize: 256,
    maxzoom: 19,
    attribution: basemap.attribution,
  };
  style.layers.push({
    id: "basemap",
    type: "raster",
    source: "basemap",
    paint: { "raster-opacity": 1 },
  });
  return style;
}
