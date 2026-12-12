'use client';

import { useEffect, useEffectEvent, useRef } from 'react';
import { loadAMap, type AmapInstance } from '@/lib/amap';
import { withinShanghai, type Camera, type Point, type Size, type Streets } from '@/lib/map-data';
import { drawStreets } from './draw-streets';

interface Props {
  liveMap: AmapInstance | null;
  onReady: (map: AmapInstance) => void;
  onCamera: (camera: Camera) => void;
  onPick: (point: Point) => void;
  onInteraction: () => void;
  camera: Camera;
  size: Size;
  data: Streets | null;
  labels: boolean;
  exampleMode: boolean;
  pins: { x: number; y: number }[];
}

export default function MapBase({
  liveMap,
  onReady,
  onCamera,
  onPick,
  onInteraction,
  camera,
  size,
  data,
  labels,
  exampleMode,
  pins,
}: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const service = useRef<HTMLDivElement>(null);
  const currentCamera = useEffectEvent(() => camera);
  const pick = useEffectEvent((point: Point) => onPick({ lng: point.lng, lat: point.lat }));
  const interact = useEffectEvent(() => onInteraction());
  useEffect(() => {
    let disposed = false;
    let map: AmapInstance | undefined;
    loadAMap()
      .then((api) => {
        if (!api || disposed || !service.current) return;
        const initial = currentCamera();
        const instance = new api.Map(service.current, {
          zoom: initial.zoom,
          center: [initial.lng, initial.lat],
          viewMode: '2D',
          resizeEnable: true,
          mapStyle: 'amap://styles/whitesmoke',
          zoomEnable: true,
          dragEnable: true,
          zooms: [8, 18],
          scrollWheel: false,
          doubleClickZoom: false,
          keyboardEnable: false,
          rotateEnable: false,
          jogEnable: false,
        });
        map = instance;
        let ready = false;
        const readCamera = () => {
          if (disposed) return;
          const { lng, lat } = instance.getCenter();
          onCamera({ lng, lat, zoom: instance.getZoom() });
        };
        instance.on('complete', () => {
          if (disposed || ready) return;
          ready = true;
          // Respect any interaction with the offline map while the SDK was loading.
          const next = currentCamera();
          if (next.lng !== initial.lng || next.lat !== initial.lat || next.zoom !== initial.zoom)
            instance.setZoomAndCenter(next.zoom, [next.lng, next.lat], true);
          for (const event of ['mapmove', 'zoomchange', 'moveend', 'zoomend', 'resize'])
            instance.on(event, readCamera);
          instance.on('dragstart', () => interact());
          instance.on('click', (event) => pick(event.lnglat));
          onReady(instance);
          readCamera();
        });
      })
      .catch(() => {
        /* continue with the packaged streets */
      });
    return () => {
      disposed = true;
      map?.destroy();
    };
  }, [onReady, onCamera]);

  useEffect(() => {
    liveMap?.resize?.();
  }, [liveMap, size]);
  useEffect(() => {
    liveMap?.setFeatures(labels ? ['bg', 'road', 'point', 'building'] : ['bg', 'road']);
  }, [liveMap, labels]);
  const offline = withinShanghai(camera);
  useEffect(() => {
    if (!data || liveMap || !offline) return;
    const draw = () => {
      if (canvas.current) drawStreets(canvas.current, data, camera, size, labels, pins);
    };
    const frame = requestAnimationFrame(draw);
    document.fonts.addEventListener('loadingdone', draw);
    return () => {
      cancelAnimationFrame(frame);
      document.fonts.removeEventListener('loadingdone', draw);
    };
  }, [data, camera, size, labels, liveMap, offline, pins]);

  return (
    <>
      {/* AMap sets its host to position:relative. Size the inner host explicitly. */}
      <div
        className="absolute inset-0"
        data-map-surface={liveMap ? true : undefined}
        data-testid={liveMap ? 'map-surface' : undefined}
        tabIndex={liveMap ? 0 : -1}
        aria-label="地图，拖动平移，滚轮缩放，单击选点"
        onTouchMoveCapture={onInteraction}
      >
        <div className="size-full" ref={service} />
      </div>
      {!liveMap &&
        (offline ? (
          <canvas ref={canvas} className="absolute inset-0 w-full h-full" aria-hidden />
        ) : (
          <div className="absolute inset-0 map-grid">
            <span>该区域无离线街道图 · 仅显示相对位置</span>
          </div>
        ))}
      <div className={'map-credit' + (liveMap ? ' live' : '')}>
        {exampleMode && <span>含示例店铺</span>}
        {!liveMap && offline && (
          <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">
            © OpenStreetMap
          </a>
        )}
      </div>
    </>
  );
}
