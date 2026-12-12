'use client';

import Image from 'next/image';
import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import type { AmapInstance, AmapMarker } from '@/lib/amap';
import { MapPin } from 'lucide-react';
import type { MergedShop } from '@/lib/types';
import { getArt } from '@/lib/guide';
import { isLocated, type Point, type Position, type Size } from '@/lib/map-data';

interface Pin {
  x: number;
  y: number;
  labelWidth: number;
  shop: MergedShop & Point;
  others: MergedShop[];
}

export function placeMarkers(
  shops: MergedShop[],
  toScreen: (point: Point) => Position,
  size: Size,
  focus?: string,
) {
  const placed: Pin[] = [];
  const compact = size.width <= 580 || size.height <= 460;
  const cell = compact ? 44 : 74;
  const labelWidth = compact ? 76 : 158;
  const grid = new Map<string, Pin[]>();
  const located = shops.filter(isLocated).sort((a, b) => Number(b.id === focus) - Number(a.id === focus));
  for (const shop of located) {
    const { x, y } = toScreen(shop);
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
    const pin = { x, y, shop, others: [], labelWidth };
    const key = [gx, gy].join();
    grid.set(key, [...(grid.get(key) ?? []), pin]);
    placed.push(pin);
  }
  // Make room for nearby names and pins without moving their geographic anchors.
  const radius = compact ? 19 : 29;
  const rowHeight = compact ? 20 : 28;
  const columns = Math.ceil((labelWidth + 5) / cell);
  for (const pin of placed) {
    const gx = Math.floor(pin.x / cell);
    const gy = Math.floor(pin.y / cell);
    for (let i = gx - columns; i <= gx + columns; i++) {
      for (let j = gy - 1; j <= gy + 2; j++) {
        const group = grid.get([i, j].join());
        if (!group) continue;
        for (const other of group) {
          if (pin === other) continue;
          const dx = Math.abs(other.x - pin.x);
          const dy = other.y - pin.y;
          if (Math.abs(dy) < rowHeight) pin.labelWidth = Math.min(pin.labelWidth, dx - 5);
          if (dy > 0 && dy < radius * 2 + rowHeight)
            pin.labelWidth = Math.min(pin.labelWidth, 2 * (dx - radius - 4));
        }
      }
    }
    if (pin.labelWidth < (compact ? 32 : 56)) pin.labelWidth = 0;
  }
  return placed;
}

// Let AMap place this node in the same composited layer as its own markers.
// React still owns the button, so both map modes share the UI and interactions.
function NativeMarker({
  map,
  point,
  active,
  children,
}: {
  map: AmapInstance;
  point: Point;
  active: boolean;
  children: ReactNode;
}) {
  const [host] = useState(() => document.createElement('div'));
  const marker = useRef<AmapMarker | null>(null);
  const { lng, lat } = point;
  useLayoutEffect(() => {
    const api = window.AMap!;
    const instance = new api.Marker({
      map,
      position: [lng, lat],
      content: host,
      anchor: 'center',
      offset: new api.Pixel(0, 0),
      bubble: false,
    });
    marker.current = instance;
    return () => {
      instance.setMap(null);
      marker.current = null;
    };
  }, [map, host, lng, lat]);
  useLayoutEffect(() => {
    marker.current?.setTop(active);
  }, [active, lng, lat]);
  return createPortal(children, host);
}

export default function ShopMarker({
  map,
  pin,
  active,
  labels,
  onClick,
  onHover,
}: {
  map: AmapInstance | null;
  pin: Pin;
  active: boolean;
  labels: boolean;
  onClick: () => void;
  onHover: (hover: boolean) => void;
}) {
  const art = getArt(pin.shop);
  const button = (
    <button
      className={'shop-marker' + (active ? ' highlighted' : '')}
      style={map ? { left: 0, top: 0 } : { left: pin.x, top: pin.y }}
      onClick={onClick}
      onMouseEnter={() => onHover(true)}
      onMouseLeave={() => onHover(false)}
      title={pin.shop.name}
      aria-label={
        pin.others.length ? '附近 ' + (pin.others.length + 1) + ' 家店铺' : '地图标记 · ' + pin.shop.name
      }
    >
      {art ? (
        <Image
          src={'/guide/' + art + '-pin.webp'}
          loading="eager"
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
      <span
        className={(labels && pin.labelWidth) || active ? '' : 'only-on-hover'}
        style={{ maxWidth: active || !pin.labelWidth ? undefined : pin.labelWidth }}
        aria-hidden
      >
        {pin.shop.name}
      </span>
    </button>
  );
  if (map)
    return (
      <NativeMarker map={map} point={pin.shop} active={active}>
        {button}
      </NativeMarker>
    );
  return button;
}
