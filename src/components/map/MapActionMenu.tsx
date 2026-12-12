'use client';

import { useEffect, useState } from 'react';
import { Check, Flag, MapPin, Plus, Radar, X } from 'lucide-react';
import type { MergedShop } from '@/lib/types';
import { isLocated, project, type Camera, type Place, type Size } from '@/lib/map-data';
import { formatDistance, haversineDistance } from '@/lib/geo';
import { addressOf } from '@/lib/amap';

export default function MapActionMenu({
  place,
  camera,
  size,
  shops,
  picking,
  onAdd,
  onClose,
  onAnchor,
  onSelect,
}: {
  place: Place;
  camera: Camera;
  size: Size;
  shops: MergedShop[];
  picking: boolean;
  onAdd: (place: Place) => void;
  onClose: () => void;
  onAnchor: () => void;
  onSelect: (shop: MergedShop) => void;
}) {
  const [nearby, setNearby] = useState(false);
  const [address, setAddress] = useState(place.address);
  const { x, y } = project(place, camera, size);
  const width = Math.min(264, size.width - 24);
  const left = Math.max(
    12,
    Math.min(size.width - width - 12, x + width + 18 > size.width ? x - width - 12 : x + 12),
  );
  const top = Math.min(Math.max(10, y - 75), Math.max(10, size.height - (nearby ? 315 : 190)));
  useEffect(() => {
    if (place.name) return;
    let active = true;
    addressOf(place)
      .then((result) => {
        if (active && result?.address) setAddress(result.address);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [place]);
  const close = shops
    .filter(isLocated)
    .map((shop) => ({
      shop,
      distance: haversineDistance(place.lng, place.lat, shop.lng, shop.lat),
    }))
    .filter((p) => p.distance < 1500)
    .sort((a, b) => a.distance - b.distance)
    .slice(0, 5);
  return (
    <>
      <MapPin
        size={32}
        strokeWidth={1.5}
        className="absolute pointer-events-none text-white fill-primary drop-shadow-md"
        style={{ left: x - 16, top: y - 32 }}
      />
      <div
        className="absolute z-30 float-panel overflow-y-auto"
        style={{ left, top, width, maxHeight: size.height - top - 10 }}
      >
        <div className="flex items-center gap-1 pl-3 border-b border-border py-1 mb-1">
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold">{place.name || address || '已选位置'}</p>
            <p className="truncate text-xs text-muted">
              {(place.name && address) || place.lng.toFixed(5) + ', ' + place.lat.toFixed(5)}
            </p>
          </div>
          <button className="round-tool" onClick={onClose} aria-label="关闭位置菜单">
            <X size={16} />
          </button>
        </div>
        <button className="menu-item text-primary font-semibold" onClick={() => onAdd({ ...place, address })}>
          {picking ? <Check size={17} /> : <Plus size={17} />}
          {picking ? '确认选取此位置' : '在这里添加店铺'}
        </button>
        {!picking && (
          <>
            <button className="menu-item" onClick={onAnchor}>
              <Flag size={17} />
              设为距离起点
            </button>
            <button className="menu-item" aria-expanded={nearby} onClick={() => setNearby(!nearby)}>
              <Radar size={17} />
              显示附近店铺
            </button>
            {nearby &&
              (!close.length ? (
                <p className="text-xs text-muted px-3 py-2">1.5 公里内还没有店铺</p>
              ) : (
                close.map(({ shop, distance }) => (
                  <button key={shop.id} className="menu-item" onClick={() => onSelect(shop)}>
                    <span className="truncate">{shop.name}</span>
                    <span className="text-xs text-muted ml-auto">{formatDistance(distance)}</span>
                  </button>
                ))
              ))}
          </>
        )}
      </div>
    </>
  );
}
