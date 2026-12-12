import { guardAmapCallback, AMAP_CALLBACK_TIMEOUT_MS } from './amap-guard';
import type { Point, Place, Position } from './map-data';

type Pair = [number, number];
interface Poi {
  name: string;
  address: string;
  pname: string;
  cityname: string;
  adname: string;
  type: string;
  location?: Point;
  tel: string;
  id: string;
}
type SearchCallback = (status: string, result: { poiList?: { pois: Poi[] } }) => void;
type AddressCallback = (
  status: string,
  result: { regeocode?: { formattedAddress: string; addressComponent: { city: string; province: string } } },
) => void;
export interface AmapInstance {
  setZoomAndCenter: (zoom: number, center: Pair, immediately?: boolean) => void;
  destroy: () => void;
  resize?: () => void;
  getCenter: () => Point;
  getZoom: () => number;
  lngLatToContainer: (point: Pair) => Position;
  containerToLngLat: (pixel: Position) => Point;
  on(name: 'click', handler: (event: { lnglat: Point }) => void): void;
  on(name: string, handler: () => void): void;
  setFeatures: (features: string[]) => void;
}
export interface AmapMarker {
  setMap: (map: AmapInstance | null) => void;
  setTop: (top: boolean) => void;
}
export interface AmapApi {
  Marker: new (options: {
    map: AmapInstance;
    position: Pair;
    content: HTMLElement;
    anchor: 'center';
    offset: Position;
    bubble: boolean;
  }) => AmapMarker;
  Map: new (container: HTMLElement, options: Record<string, unknown>) => AmapInstance;
  Pixel: new (x: number, y: number) => Position;
  plugin: (plugins: string[], ready: () => void) => void;
  Geocoder: new () => { getAddress: (center: Pair, callback: AddressCallback) => void };
  PlaceSearch: new (options: Record<string, unknown>) => {
    search: (keyword: string, callback: SearchCallback) => void;
    searchNearBy: (keyword: string, center: Pair, radius: number, callback: SearchCallback) => void;
  };
  DistrictSearch: new (options: Record<string, unknown>) => {
    search: (
      keyword: string,
      callback: (
        status: string,
        data: { districtList?: { name: string; center: Point; level: string }[] },
      ) => void,
    ) => void;
  };
}
declare global {
  interface Window {
    AMap?: AmapApi;
    _AMapSecurityConfig?: { serviceHost: string };
  }
}

let loading: Promise<AmapApi | null> | undefined;
export function loadAMap() {
  const key = process.env.NEXT_PUBLIC_AMAP_KEY;
  if (!key) return Promise.resolve(null);
  if (!loading)
    loading = new Promise<AmapApi | null>((resolve) => {
      window._AMapSecurityConfig = { serviceHost: window.location.origin + '/_AMapService' };
      const timer = window.setTimeout(() => resolve(null), 10000);
      const script = document.createElement('script');
      script.src = 'https://webapi.amap.com/maps?v=2.0&key=' + encodeURIComponent(key);
      script.onerror = () => {
        clearTimeout(timer);
        resolve(null);
      };
      script.onload = () => {
        window.AMap?.plugin(['AMap.Geocoder', 'AMap.PlaceSearch', 'AMap.DistrictSearch'], () => {
          clearTimeout(timer);
          resolve(window.AMap ?? null);
        });
      };
      document.head.appendChild(script);
    });
  return loading;
}

export async function addressOf(point: Point) {
  const api = await loadAMap();
  if (!api) return;
  return new Promise<{ address: string; city: string } | undefined>((resolve) => {
    const done: AddressCallback = (status, data) => {
      const info = data?.regeocode;
      if (status !== 'complete' || !info) return resolve(undefined);
      const { city, province } = info.addressComponent;
      resolve({ address: info.formattedAddress, city: String(city || province || '').replace(/市$/, '') });
    };
    new api.Geocoder().getAddress(
      [point.lng, point.lat],
      guardAmapCallback(AMAP_CALLBACK_TIMEOUT_MS, done, () => resolve(undefined)),
    );
  });
}

export async function searchPois(query: string, center?: Point, city?: string, radius = 3000) {
  const api = await loadAMap();
  if (!api || (!query && !center)) return [];
  return new Promise<Place[]>((resolve) => {
    const search = new api.PlaceSearch({ city, pageSize: 12, extensions: 'all' });
    const done: SearchCallback = (status, result) => {
      const list = status === 'complete' ? (result?.poiList?.pois ?? []) : [];
      resolve(
        list.flatMap((poi) =>
          poi.location
            ? [
                {
                  name: poi.name,
                  lng: poi.location.lng,
                  lat: poi.location.lat,
                  category: poi.type
                    ?.split(';')
                    .map((part) => part.trim())
                    .filter((part) => part && !part.endsWith('相关'))
                    .at(-1),
                  phone: String(poi.tel || ''),
                  amapPoiId: poi.id,
                  address: String(
                    poi.address || [poi.pname, poi.cityname, poi.adname].filter(Boolean).join(''),
                  ),
                },
              ]
            : [],
        ),
      );
    };
    const callback = guardAmapCallback(AMAP_CALLBACK_TIMEOUT_MS, done, () => resolve([]));
    if (center) search.searchNearBy(query, [center.lng, center.lat], radius, callback);
    else search.search(query, callback);
  });
}
