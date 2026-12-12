import { GUIDE_CENTER } from './guide';

export interface Point {
  lng: number;
  lat: number;
}
export interface Camera extends Point {
  zoom: number;
}
export interface Size {
  width: number;
  height: number;
}
export interface Position {
  x: number;
  y: number;
}

type Line = [kind: number, name: string, coordinates: number[]];
type Label = [name: string, x: number, y: number, parkSize: number];
export interface Streets {
  lines: Line[];
  labels: Label[];
}
export type Place = Point & {
  name: string;
  address: string;
  category?: string;
  phone?: string;
  amapPoiId?: string;
  shopId?: string;
};

export function isLocated<T extends { lng: number | null; lat: number | null }>(p: T): p is T & Point {
  return typeof p.lng === 'number' && typeof p.lat === 'number';
}

export function pixelsPerMeter(camera: Camera) {
  return 2 ** camera.zoom / (156543.034 * Math.cos((camera.lat * Math.PI) / 180));
}

export function project(point: Point, camera: Camera, size: Size) {
  const scale = (256 * 2 ** camera.zoom) / 360;
  return {
    x: size.width / 2 + (point.lng - camera.lng) * scale,
    y: size.height / 2 - ((point.lat - camera.lat) * scale) / Math.cos((camera.lat * Math.PI) / 180),
  };
}

export function translate(camera: Camera, x: number, y: number): Camera {
  const scale = (256 * 2 ** camera.zoom) / 360;
  return {
    lng: Math.min(180, Math.max(-180, camera.lng + x / scale)),
    lat: Math.min(84, Math.max(-84, camera.lat - (y / scale) * Math.cos((camera.lat * Math.PI) / 180))),
    zoom: camera.zoom,
  };
}

export function zoomAround(camera: Camera, delta: number, dx = 0, dy = 0) {
  const zoom = Math.max(8, Math.min(18, camera.zoom + delta));
  const ratio = 1 - 2 ** (camera.zoom - zoom);
  return { ...translate(camera, dx * ratio, dy * ratio), zoom };
}

export function guideCamera({ width, height }: Size): Camera {
  const scale = Math.min(width / 8150, height / 6650);
  // Leave room for the labels below pins and the floating actions at the bottom.
  const camera = { ...GUIDE_CENTER, lat: 31.2243, zoom: Math.log2(Math.max(4500, 134000 * scale)) };
  return height >= 267 && height < 350 ? translate(camera, 0, 11) : camera;
}

export function fitPoints(points: Point[], size: Size): Camera {
  if (points.length === 0) return guideCamera(size);
  const xs = points.map((p) => p.lng);
  const ys = points.map((p) => p.lat);
  const minX = Math.min(...xs),
    maxX = Math.max(...xs);
  const minY = Math.min(...ys),
    maxY = Math.max(...ys);
  const center = { lng: (minX + maxX) / 2, lat: (minY + maxY) / 2 };
  const scale = Math.min(
    (size.width - 120) / (maxX - minX),
    (Math.max(60, size.height - 160) * Math.cos((center.lat * Math.PI) / 180)) / (maxY - minY),
  );
  return { ...center, zoom: Math.max(8, Math.min(15.5, Math.log2((360 * scale) / 256))) };
}

export function withinShanghai(p: Point) {
  return p.lng > 121.37 && p.lng < 121.587 && p.lat > 31.146 && p.lat < 31.309;
}

// The compact Shanghai extract stores metre offsets from a local GCJ-02 origin.
export function fromGrid(x: number, y: number) {
  return { lng: 121.48 + x / 95200, lat: 31.23 - y / 111200 };
}

export function streetSearch(data: Streets | null, query: string, center: Point) {
  if (!data || !query.trim()) return [];
  const matches = new Map<string, Place & { distance: number }>();
  const add = (name: string, x: number, y: number, address: string) => {
    const point = fromGrid(x, y);
    const distance = Math.hypot(point.lng - center.lng, point.lat - center.lat);
    if ((matches.get(name)?.distance ?? Infinity) > distance) {
      matches.set(name, { ...point, name, address, distance });
    }
  };
  for (const [name, x, y, park] of data.labels) {
    if (name.includes(query))
      add(name + (park ? '' : '站'), x, y, park ? '上海 · 公园广场' : '上海 · 轨道交通');
  }
  for (const [, name, coords] of data.lines) {
    if (!name.includes(query)) continue;
    const pos = 2 * Math.floor(coords.length / 4);
    add(name, coords[pos], coords[pos + 1], '上海 · 道路');
  }
  return [...matches.values()].sort((a, b) => a.distance - b.distance).slice(0, 8);
}

export function streetAt(data: Streets | null, p: Point) {
  if (!data || !withinShanghai(p)) return '';
  const x = (p.lng - 121.48) * 95200,
    y = (31.23 - p.lat) * 111200;
  let nearest = 130;
  let street = '';
  for (const [kind, name, line] of data.lines) {
    if (!name || kind <= 0 || kind === 5) continue;
    for (let i = 2; i < line.length; i += 2) {
      const ax = line[i - 2],
        ay = line[i - 1],
        dx = line[i] - ax,
        dy = line[i + 1] - ay;
      const t = Math.min(1, Math.max(0, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)));
      const distance = Math.hypot(ax + t * dx - x, ay + t * dy - y);
      if (distance < nearest) {
        nearest = distance;
        street = name;
      }
    }
  }
  return street ? '上海市' + street + '附近' : '';
}
