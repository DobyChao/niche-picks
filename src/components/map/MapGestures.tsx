'use client';

import { useEffect, useRef } from 'react';
import { translate, zoomAround, type Camera, type Point, type Position, type Size } from '@/lib/map-data';

export default function MapGestures({
  camera,
  size,
  onMove,
  onPick,
}: {
  camera: Camera;
  size: Size;
  onMove: (camera: Camera) => void;
  onPick: (point: Point) => void;
}) {
  const el = useRef<HTMLDivElement>(null);
  const pointers = useRef(new Map<number, Position>());
  const start = useRef<{ camera: Camera; x: number; y: number; distance: number; moved: boolean } | null>(
    null,
  );
  const middle = () => {
    const [a, b] = [...pointers.current.values()];
    return b
      ? { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, distance: Math.hypot(a.x - b.x, a.y - b.y) }
      : { ...a, distance: 0 };
  };
  function local(event: React.PointerEvent<HTMLDivElement>) {
    const box = event.currentTarget.getBoundingClientRect();
    return { x: event.clientX - box.left - size.width / 2, y: event.clientY - box.top - size.height / 2 };
  }

  useEffect(() => {
    const node = el.current;
    function wheel(e: WheelEvent) {
      e.preventDefault();
      const rect = node!.getBoundingClientRect();
      const delta = -Math.max(-1, Math.min(1, e.deltaY / (e.ctrlKey ? 40 : 240)));
      onMove(
        zoomAround(
          camera,
          delta,
          e.clientX - rect.left - size.width / 2,
          e.clientY - rect.top - size.height / 2,
        ),
      );
    }
    node?.addEventListener('wheel', wheel, { passive: false });
    return () => node?.removeEventListener('wheel', wheel);
  }, [size, camera, onMove]);

  function release(event: React.PointerEvent<HTMLDivElement>) {
    if (!pointers.current.delete(event.pointerId)) return;
    const pos = local(event);
    if (start.current && !start.current.moved && event.type !== 'pointercancel') {
      const { lng, lat } = translate(camera, pos.x, pos.y);
      onPick({ lng, lat });
    }
    start.current = pointers.current.size ? { ...middle(), camera, moved: true } : null;
  }

  return (
    <div
      className="absolute inset-0 touch-none cursor-grab active:cursor-grabbing"
      ref={el}
      data-testid="map-surface"
      aria-label="地图，拖动平移，滚轮缩放，单击选点"
      tabIndex={0}
      onKeyDown={(e) => {
        const keys: Record<string, number[]> = {
          ArrowLeft: [-60, 0],
          ArrowRight: [60, 0],
          ArrowUp: [0, -60],
          ArrowDown: [0, 60],
        };
        if (keys[e.key]) {
          e.preventDefault();
          onMove(translate(camera, keys[e.key][0], keys[e.key][1]));
        }
        if (e.key === 'Enter') onPick({ lng: camera.lng, lat: camera.lat });
        if (e.key === '+' || e.key === '-') onMove(zoomAround(camera, e.key === '+' ? 1 : -1));
      }}
      onPointerDown={(e) => {
        if (e.button !== 0) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        pointers.current.set(e.pointerId, local(e));
        start.current = { ...middle(), camera, moved: pointers.current.size > 1 };
      }}
      onPointerMove={(e) => {
        const initial = start.current;
        if (!initial || !pointers.current.has(e.pointerId)) return;
        pointers.current.set(e.pointerId, local(e));
        const { x, y, distance } = middle();
        if (Math.hypot(x - initial.x, y - initial.y) < 4 && !initial.moved) return;
        initial.moved = true;
        const scale = initial.distance && distance ? Math.log2(distance / initial.distance) : 0;
        const next = zoomAround(initial.camera, scale, initial.x, initial.y);
        onMove(translate(next, initial.x - x, initial.y - y));
      }}
      onPointerUp={release}
      onPointerCancel={release}
    />
  );
}
