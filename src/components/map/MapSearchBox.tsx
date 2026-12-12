'use client';

import { useEffect, useState } from 'react';
import { MapPin, Search, Store, X } from 'lucide-react';
import { searchPois } from '@/lib/amap';
import { isLocated, streetSearch, type Place, type Point, type Streets } from '@/lib/map-data';
import { formatDistance, haversineDistance } from '@/lib/geo';
import type { MergedShop } from '@/lib/types';

export default function MapSearchBox({
  shops,
  center,
  data,
  city,
  radius,
  onSelect,
  onClose,
}: {
  shops: MergedShop[];
  center: Point;
  data: Streets | null;
  city: string;
  radius: number;
  onSelect: (place: Place) => void;
  onClose: () => void;
}) {
  const [text, setText] = useState('');
  const [online, setOnline] = useState<Place[]>([]);
  const [loading, setLoading] = useState(false);
  const query = text.toLowerCase().trim();
  const { lng, lat } = center;
  useEffect(() => {
    let active = true;
    const timer = setTimeout(async () => {
      let result = await searchPois(query, { lng, lat }, city, radius).catch(() => []);
      if (active && query && !result.length)
        result = await searchPois(query, undefined, city).catch(() => []);
      if (active) {
        setOnline(result);
        setLoading(false);
      }
    }, 300);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [query, lng, lat, city, radius]);

  const local: Place[] = shops
    .filter(isLocated)
    .filter((s) => [s.name, s.address, s.category, ...(s.tags ?? [])].join(' ').toLowerCase().includes(query))
    .map((s) => ({ name: s.name, address: s.address, lng: s.lng, lat: s.lat, shopId: s.id }));
  const names = new Set(local.map((s) => s.name));
  const places = [...local, ...online.filter((p) => !names.has(p.name)), ...streetSearch(data, query, center)]
    .map((p) => ({ ...p, meters: haversineDistance(lng, lat, p.lng, p.lat) }))
    .sort((a, b) => a.meters - b.meters)
    .slice(0, 20);
  return (
    <div
      className="map-search float-panel"
      onKeyDown={(event) => {
        if (event.key === 'Escape') onClose();
      }}
    >
      <div className="flex items-center pl-2.5 gap-2">
        <Search size={18} className="text-muted" />
        <input
          className="flex-1 min-w-0 outline-none text-sm h-10"
          placeholder="搜索地点..."
          value={text}
          autoFocus
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.nativeEvent.isComposing && places.length) onSelect(places[0]);
          }}
          onChange={(e) => {
            setText(e.target.value);
            setLoading(!!process.env.NEXT_PUBLIC_AMAP_KEY);
            setOnline([]);
          }}
        />
        <button className="round-tool" aria-label="关闭搜索" onClick={onClose}>
          <X size={18} />
        </button>
      </div>
      <div className="overflow-y-auto overscroll-contain border-t border-border py-1">
        {!query && <p className="px-3 py-2 text-xs text-muted">附近地点</p>}
        {places.map((p, i) => (
          <button key={i} className="menu-item" onClick={() => onSelect(p)}>
            {p.shopId ? (
              <Store size={17} className="text-primary" />
            ) : (
              <MapPin size={17} className="text-muted" />
            )}
            <span className="min-w-0 flex-1">
              <strong className="font-semibold truncate block">{p.name}</strong>
              <span className="block text-xs text-muted truncate">{p.address}</span>
            </span>
            <span className="text-muted text-xs">{formatDistance(p.meters)}</span>
          </button>
        ))}
        {loading ? (
          <p className="p-3 text-sm text-muted">正在查找地点…</p>
        ) : (
          !places.length && <p className="p-3 text-sm text-muted">没有找到结果，试试在地图上直接选点</p>
        )}
      </div>
    </div>
  );
}
