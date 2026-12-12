'use client';

import Image from 'next/image';
import { MapPin } from 'lucide-react';
import type { MergedShop } from '@/lib/types';
import { getArt } from '@/lib/guide';
import { isLocated, project, type Camera, type Size } from '@/lib/map-data';

interface Pin {
  x: number;
  y: number;
  shop: MergedShop;
  others: MergedShop[];
}

export function placeMarkers(shops: MergedShop[], camera: Camera, size: Size, focus?: string) {
  const placed: Pin[] = [];
  const compact = size.width < 580 || size.height < 460;
  const cell = compact ? 44 : 74;
  const grid = new Map<string, Pin[]>();
  const located = shops.filter(isLocated).sort((a, b) => Number(b.id === focus) - Number(a.id === focus));
  for (const shop of located) {
    const { x, y } = project(shop, camera, size);
    if (x < -40 || x > size.width + 40 || y < -50 || y > size.height + 50) continue;
    const gx = Math.floor(x / cell),
      gy = Math.floor(y / cell);
    let match: Pin | undefined;
    for (let dx = -1; dx <= 1 && !match; dx++) {
      for (let dy = -1; dy <= 1 && !match; dy++) {
        match = grid
          .get([gx + dx, gy + dy].join())
          ?.find((p) => Math.abs(p.x - x) < cell && Math.abs(p.y - y) < cell * 0.94);
      }
    }
    if (match) {
      match.others.push(shop);
      continue;
    }
    const pin = { x, y, shop, others: [] };
    const key = [gx, gy].join();
    grid.set(key, [...(grid.get(key) ?? []), pin]);
    placed.push(pin);
  }
  return placed;
}

export default function ShopMarker({
  pin,
  active,
  labels,
  onClick,
  onHover,
}: {
  pin: Pin;
  active: boolean;
  labels: boolean;
  onClick: () => void;
  onHover: (hover: boolean) => void;
}) {
  const art = getArt(pin.shop);
  return (
    <button
      className={'shop-marker' + (active ? ' highlighted' : '')}
      style={{ left: pin.x, top: pin.y }}
      onClick={onClick}
      onMouseEnter={() => onHover(true)}
      onMouseLeave={() => onHover(false)}
      aria-label={
        pin.others.length ? '附近 ' + (pin.others.length + 1) + ' 家店铺' : '地图标记 · ' + pin.shop.name
      }
    >
      {art ? (
        <Image
          src={'/guide/' + art + '-pin.webp'}
          unoptimized
          alt=""
          width={64}
          height={64}
          draggable={false}
        />
      ) : (
        <MapPin size={40} strokeWidth={2} className="text-white fill-primary drop-shadow-md" />
      )}
      {!!pin.others.length && <b>{pin.others.length + 1}</b>}
      <span className={labels || active ? '' : 'only-on-hover'} aria-hidden>
        {pin.shop.name}
      </span>
    </button>
  );
}
