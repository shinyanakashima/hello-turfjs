import { useEffect, useMemo, useRef, useState } from 'react';
import maplibregl from 'maplibre-gl';
import { distance, point } from '@turf/turf';
import { Geodesic } from 'geographiclib-geodesic';
import { MapPin, RotateCcw } from 'lucide-react';

import { BASEMAPS, DEFAULT_BASEMAP, buildStyle, type BasemapId } from '@/lib/basemaps';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

const geod = Geodesic.WGS84;
const LINE_SOURCE = 'measure-line';

type LngLat = [number, number];

function fmtCoord([lng, lat]: LngLat): string {
  return `${lat.toFixed(6)}, ${lng.toFixed(6)}`;
}

/** 計測用ラインのソース／レイヤを地図に追加する（スタイル切替後も呼ぶ）。 */
function ensureLineLayer(map: maplibregl.Map): void {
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

function updateLine(map: maplibregl.Map, points: LngLat[]): void {
  const source = map.getSource(LINE_SOURCE) as maplibregl.GeoJSONSource | undefined;
  if (!source) return;
  source.setData(
    points.length === 2
      ? { type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: points } }
      : { type: 'FeatureCollection', features: [] },
  );
}

export default function App() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const markersRef = useRef<maplibregl.Marker[]>([]);
  const pointsRef = useRef<LngLat[]>([]);

  const [points, setPoints] = useState<LngLat[]>([]);
  const [basemap, setBasemap] = useState<BasemapId>(DEFAULT_BASEMAP);

  // 地図の初期化（マウント時のみ）
  useEffect(() => {
    if (!containerRef.current) return;

    const map = new maplibregl.Map({
      container: containerRef.current,
      style: buildStyle(DEFAULT_BASEMAP),
      center: [143.15935811359836, 42.92912695561927], // 研究所（柏林台付近）
      zoom: 11,
    });
    mapRef.current = map;
    map.addControl(new maplibregl.NavigationControl(), 'top-right');
    map.addControl(new maplibregl.ScaleControl(), 'bottom-left');

    const syncPoints = () => setPoints([...pointsRef.current]);

    const addPoint = (lngLat: LngLat) => {
      if (pointsRef.current.length >= 2) {
        markersRef.current.forEach((m) => m.remove());
        markersRef.current = [];
        pointsRef.current = [];
      }
      pointsRef.current.push(lngLat);

      const isA = pointsRef.current.length === 1;
      const marker = new maplibregl.Marker({ color: isA ? '#1a73e8' : '#e6391a' })
        .setLngLat(lngLat)
        .setPopup(new maplibregl.Popup({ closeButton: false }).setText(isA ? '地点A' : '地点B'))
        .addTo(map);
      markersRef.current.push(marker);

      updateLine(map, pointsRef.current);
      syncPoints();
    };

    map.on('load', () => {
      ensureLineLayer(map);
      updateLine(map, pointsRef.current);
    });
    map.on('click', (e) => addPoint([e.lngLat.lng, e.lngLat.lat]));

    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, []);

  // ベースマップ切替（初回はスキップ）
  const isFirstBasemap = useRef(true);
  useEffect(() => {
    if (isFirstBasemap.current) {
      isFirstBasemap.current = false;
      return;
    }
    const map = mapRef.current;
    if (!map) return;
    map.setStyle(buildStyle(basemap));
    map.once('styledata', () => {
      ensureLineLayer(map);
      updateLine(map, pointsRef.current);
    });
  }, [basemap]);

  const reset = () => {
    markersRef.current.forEach((m) => m.remove());
    markersRef.current = [];
    pointsRef.current = [];
    if (mapRef.current) updateLine(mapRef.current, []);
    setPoints([]);
  };

  const result = useMemo(() => {
    if (points.length < 2) return null;
    const [a, b] = points;
    const turfKm = distance(point(a), point(b), { units: 'kilometers' });
    const r = geod.Inverse(a[1], a[0], b[1], b[0]);
    const meters = r.s12 ?? 0;
    return {
      turfKm,
      geodKm: meters / 1000,
      geodM: meters,
      azimuth: r.azi1 ?? null,
    };
  }, [points]);

  return (
    <div className="relative h-full w-full">
      <div ref={containerRef} className="absolute inset-0" />

      <Card className="absolute left-3 top-3 z-10 w-[320px] max-w-[calc(100vw-1.5rem)] bg-background/95 backdrop-blur">
        <CardHeader className="p-4 pb-3">
          <CardTitle className="text-base">2点間の距離計測</CardTitle>
          <CardDescription className="text-xs">
            地図をクリックして地点A・地点Bを設定してください。
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4 p-4 pt-0">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground">ベースマップ</label>
            <Select value={basemap} onValueChange={(v) => setBasemap(v as BasemapId)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {(Object.keys(BASEMAPS) as BasemapId[]).map((id) => (
                  <SelectItem key={id} value={id}>
                    {BASEMAPS[id].label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <dl className="space-y-2 text-sm">
            <div>
              <dt className="flex items-center gap-1 font-medium">
                <MapPin className="h-3.5 w-3.5 text-[#1a73e8]" /> 地点A
              </dt>
              <dd className="tabular-nums text-muted-foreground">
                {points[0] ? fmtCoord(points[0]) : '未設定'}
              </dd>
            </div>
            <div>
              <dt className="flex items-center gap-1 font-medium">
                <MapPin className="h-3.5 w-3.5 text-[#e6391a]" /> 地点B
              </dt>
              <dd className="tabular-nums text-muted-foreground">
                {points[1] ? fmtCoord(points[1]) : '未設定'}
              </dd>
            </div>
            <div>
              <dt className="font-medium">直線距離 (Turf / 球面)</dt>
              <dd className="tabular-nums text-muted-foreground">
                {result ? `${result.turfKm.toFixed(3)} km` : '—'}
              </dd>
            </div>
            <div>
              <dt className="font-medium">測地線距離 (GeographicLib / 楕円体)</dt>
              <dd className="tabular-nums text-muted-foreground">
                {result ? `${result.geodKm.toFixed(3)} km (${result.geodM.toFixed(1)} m)` : '—'}
              </dd>
            </div>
            <div>
              <dt className="font-medium">方位角 (A→B)</dt>
              <dd className="tabular-nums text-muted-foreground">
                {result?.azimuth != null ? `${result.azimuth.toFixed(4)}°` : '—'}
              </dd>
            </div>
          </dl>

          <Button variant="outline" className="w-full" onClick={reset}>
            <RotateCcw /> リセット
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
