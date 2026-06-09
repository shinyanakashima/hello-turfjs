import maplibregl, { type StyleSpecification } from 'maplibre-gl';
import { distance, point } from '@turf/turf';
import { Geodesic } from 'geographiclib-geodesic';
import 'maplibre-gl/dist/maplibre-gl.css';
import './style.css';

const geod = Geodesic.WGS84;

/** ベースマップ（ラスタタイル）定義。いずれも API キー不要。 */
type BasemapId = 'osm' | 'gsi-std' | 'gsi-photo';

const BASEMAPS: Record<BasemapId, { tiles: string; attribution: string; maxzoom: number }> = {
  osm: {
    tiles: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution:
      '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    maxzoom: 19,
  },
  'gsi-std': {
    tiles: 'https://cyberjapandata.gsi.go.jp/xyz/std/{z}/{x}/{y}.png',
    attribution:
      '<a href="https://maps.gsi.go.jp/development/ichiran.html">地理院タイル</a>',
    maxzoom: 18,
  },
  'gsi-photo': {
    tiles: 'https://cyberjapandata.gsi.go.jp/xyz/seamlessphoto/{z}/{x}/{y}.jpg',
    attribution:
      '<a href="https://maps.gsi.go.jp/development/ichiran.html">地理院タイル（シームレス空中写真）</a>',
    maxzoom: 18,
  },
};

function buildStyle(id: BasemapId): StyleSpecification {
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

const map = new maplibregl.Map({
  container: 'map',
  style: buildStyle('osm'),
  center: [143.15935811359836, 42.92912695561927], // 研究所（柏林台付近）
  zoom: 11,
});
map.addControl(new maplibregl.NavigationControl(), 'top-right');
map.addControl(new maplibregl.ScaleControl(), 'bottom-left');

// クリックで選択した地点。最大2点を保持する。
const points: [number, number][] = [];
const markers: maplibregl.Marker[] = [];
const LINE_SOURCE = 'measure-line';

/** 計測用ラインのソース／レイヤを地図に追加する（スタイル切替後も呼ぶ）。 */
function ensureLineLayer(): void {
  if (!map.getSource(LINE_SOURCE)) {
    map.addSource(LINE_SOURCE, {
      type: 'geojson',
      data: { type: 'FeatureCollection', features: [] },
    });
  }
  if (!map.getLayer('measure-line-layer')) {
    map.addLayer({
      id: 'measure-line-layer',
      type: 'line',
      source: LINE_SOURCE,
      paint: { 'line-color': '#e6391a', 'line-width': 3, 'line-dasharray': [2, 1] },
    });
  }
}

function fmtCoord([lng, lat]: [number, number]): string {
  return `${lat.toFixed(6)}, ${lng.toFixed(6)}`;
}

function $(id: string): HTMLElement {
  const el = document.getElementById(id);
  if (!el) throw new Error(`#${id} not found`);
  return el;
}

function render(): void {
  $('pointA').textContent = points[0] ? fmtCoord(points[0]) : '未設定';
  $('pointB').textContent = points[1] ? fmtCoord(points[1]) : '未設定';

  // ライン更新
  const source = map.getSource(LINE_SOURCE) as maplibregl.GeoJSONSource | undefined;
  if (source) {
    source.setData(
      points.length === 2
        ? { type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: points } }
        : { type: 'FeatureCollection', features: [] },
    );
  }

  if (points.length < 2) {
    $('distTurf').textContent = '—';
    $('distGeod').textContent = '—';
    $('azimuth').textContent = '—';
    return;
  }

  const [a, b] = points;

  // Turf.js: 球面（Haversine）での直線距離（km）
  const dTurfKm = distance(point(a), point(b), { units: 'kilometers' });
  $('distTurf').textContent = `${dTurfKm.toFixed(3)} km`;

  // GeographicLib: WGS84 楕円体での測地線距離（m）と方位角
  const r = geod.Inverse(a[1], a[0], b[1], b[0]);
  const meters = r.s12 ?? 0;
  $('distGeod').textContent = `${(meters / 1000).toFixed(3)} km (${meters.toFixed(1)} m)`;
  $('azimuth').textContent = r.azi1 != null ? `${r.azi1.toFixed(4)}°` : '—';
}

function addPoint(lngLat: [number, number]): void {
  if (points.length >= 2) reset();
  points.push(lngLat);

  const label = points.length === 1 ? 'A' : 'B';
  const color = points.length === 1 ? '#1a73e8' : '#e6391a';
  const marker = new maplibregl.Marker({ color }).setLngLat(lngLat).setPopup(
    new maplibregl.Popup({ closeButton: false }).setText(`地点${label}`),
  );
  marker.addTo(map);
  markers.push(marker);

  render();
}

function reset(): void {
  points.length = 0;
  markers.forEach((m) => m.remove());
  markers.length = 0;
  render();
}

map.on('load', () => {
  ensureLineLayer();
  render();
});

map.on('click', (e) => addPoint([e.lngLat.lng, e.lngLat.lat]));

// ベースマップ切替（スタイル差し替え後にライン／マーカーを復元）
$('basemap').addEventListener('change', (e) => {
  const id = (e.target as HTMLSelectElement).value as BasemapId;
  map.setStyle(buildStyle(id));
  map.once('styledata', () => {
    ensureLineLayer();
    render();
  });
});

$('reset').addEventListener('click', reset);
