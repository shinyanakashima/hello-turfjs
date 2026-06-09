import type { StyleSpecification } from 'maplibre-gl';

/** ベースマップ（ラスタタイル）定義。いずれも API キー不要。 */
export type BasemapId = 'gsi-photo' | 'gsi-std' | 'osm';

export const BASEMAPS: Record<
  BasemapId,
  { label: string; tiles: string; attribution: string; maxzoom: number }
> = {
  'gsi-photo': {
    label: '地理院 衛星写真',
    tiles: 'https://cyberjapandata.gsi.go.jp/xyz/seamlessphoto/{z}/{x}/{y}.jpg',
    attribution:
      '<a href="https://maps.gsi.go.jp/development/ichiran.html">地理院タイル（シームレス空中写真）</a>',
    maxzoom: 18,
  },
  'gsi-std': {
    label: '地理院 標準地図',
    tiles: 'https://cyberjapandata.gsi.go.jp/xyz/std/{z}/{x}/{y}.png',
    attribution: '<a href="https://maps.gsi.go.jp/development/ichiran.html">地理院タイル</a>',
    maxzoom: 18,
  },
  osm: {
    label: 'OpenStreetMap',
    tiles: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution:
      '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    maxzoom: 19,
  },
};

/** デフォルトのベースマップ: 地理院 衛星写真。 */
export const DEFAULT_BASEMAP: BasemapId = 'gsi-photo';

export function buildStyle(id: BasemapId): StyleSpecification {
  const base = BASEMAPS[id];
  return {
    version: 8,
    sources: {
      base: {
        type: 'raster',
        tiles: [base.tiles],
        tileSize: 256,
        maxzoom: base.maxzoom,
        attribution: base.attribution,
      },
    },
    layers: [{ id: 'base-layer', source: 'base', type: 'raster' }],
  };
}
