'use client';

import { useEffect, useRef, useState } from 'react';
import { loadAMap, type AmapInstance } from '@/lib/amap';
import { withinShanghai, type Camera, type Size, type Streets } from '@/lib/map-data';
import { drawStreets } from './draw-streets';

interface Props {
  camera: Camera;
  size: Size;
  data: Streets | null;
  labels: boolean;
  exampleMode: boolean;
  pins: { x: number; y: number }[];
}

export default function MapBase({ camera, size, data, labels, exampleMode, pins }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const service = useRef<HTMLDivElement>(null);
  const [liveMap, setLiveMap] = useState<AmapInstance | null>(null);
  const [initial] = useState(camera);
  useEffect(() => {
    let disposed = false;
    let map: AmapInstance | undefined;
    loadAMap()
      .then((api) => {
        if (!api || disposed || !service.current) return;
        map = new api.Map(service.current, {
          zoom: initial.zoom,
          center: [initial.lng, initial.lat],
          viewMode: '2D',
          resizeEnable: true,
          mapStyle: 'amap://styles/whitesmoke',
          zoomEnable: false,
          dragEnable: false,
          animateEnable: false,
        });
        map.on('complete', () => {
          if (!disposed && map) setLiveMap(map);
        });
      })
      .catch(() => {
        /* continue with the packaged streets */
      });
    return () => {
      disposed = true;
      map?.destroy();
    };
  }, [initial]);

  useEffect(() => {
    liveMap?.resize?.();
  }, [liveMap, size]);
  useEffect(() => {
    liveMap?.setFeatures(labels ? ['bg', 'road', 'point', 'building'] : ['bg', 'road']);
  }, [liveMap, labels]);
  useEffect(() => {
    liveMap?.setZoomAndCenter(camera.zoom, [camera.lng, camera.lat], true);
  }, [liveMap, camera]);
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
      <div className="absolute inset-0" ref={service} />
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
