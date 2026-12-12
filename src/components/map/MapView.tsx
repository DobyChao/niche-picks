'use client';

import {
  useCallback,
  useEffect,
  useEffectEvent,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
  type Ref,
} from 'react';
import {
  Check,
  Dices,
  Flag,
  Focus,
  Layers3,
  LoaderCircle,
  LocateFixed,
  Maximize,
  Minimize,
  Minus,
  Plus,
  RefreshCw,
  Search,
  X,
} from 'lucide-react';
import type { MergedShop } from '@/lib/types';
import { addressOf, type AmapInstance } from '@/lib/amap';
import { wgs84ToGcj02 } from '@/lib/geo';
import { isExample } from '@/lib/guide';
import { createAnchor, type SortAnchor } from '@/lib/shop-list-prefs';
import {
  fitPoints,
  guideCamera,
  isLocated,
  pixelsPerMeter,
  project,
  streetAt,
  translate,
  withinShanghai,
  zoomAround,
  type Point,
  type Size,
  type Camera,
  type Place,
  type Streets,
} from '@/lib/map-data';
import type { City } from '@/components/layout/NavHeader';
import MapActionMenu from './MapActionMenu';
import MapSearchBox from './MapSearchBox';
import MapGestures from './MapGestures';
import MapBase from './MapBase';
import ShopMarker, { placeMarkers } from './ShopMarker';
import { cities } from './CityPicker';

export interface MapHandle {
  fly: (point: Point, zoom?: number) => void;
  center: () => Camera;
  reset: () => void;
  fit: (shops: MergedShop[]) => void;
}

interface Props {
  ref: Ref<MapHandle>;
  shops: MergedShop[];
  allShops: MergedShop[];
  city: City;
  onCityName: (name: string) => void;
  onAdd: (place: Place) => void;
  onSelect: (shop: MergedShop) => void;
  onLocate: (point: Point) => void;
  selectedId?: string;
  hoveredId?: string;
  onHover: (id?: string) => void;
  picking: boolean;
  onCancelPicking: () => void;
  anchor: SortAnchor | null;
  onAnchor: (point: SortAnchor | null) => void;
  expanded: boolean;
  onExpand: () => void;
  onRandom: () => void;
  onArea: (ids: string[] | null) => void;
  area: boolean;
  notify: (message: string) => void;
  exampleMode: boolean;
}

function initialCamera(shops: MergedShop[], size: Size) {
  try {
    const value = JSON.parse(localStorage.getItem('map_viewport') || 'null');
    if (value && isLocated(value) && value.zoom >= 8 && value.zoom <= 18) return value as Camera;
  } catch {
    /* use default */
  }
  return shops.some((s) => isExample(s.id)) ? guideCamera(size) : fitPoints(shops.filter(isLocated), size);
}

export default function MapView({
  ref,
  shops,
  allShops,
  city,
  onCityName,
  onAdd,
  onSelect,
  onLocate,
  selectedId,
  hoveredId,
  onHover,
  picking,
  onCancelPicking,
  anchor,
  onAnchor,
  expanded,
  onExpand,
  onRandom,
  onArea,
  area,
  notify,
  exampleMode,
}: Props) {
  const root = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState<Size>({ width: 0, height: 0 });
  const [liveMap, setLiveMap] = useState<AmapInstance | null>(null);
  const [viewport, setViewport] = useState<Camera | null>(null);
  const [data, setData] = useState<Streets | null>(null);
  const [popup, setPopup] = useState<'search' | 'layers' | 'anchor' | null>(null);
  const [place, setPlace] = useState<Place | null>(null);
  const [cluster, setCluster] = useState<MergedShop[]>([]);
  const [showNames, setShowNames] = useState(true);
  const [showLabels, setShowLabels] = useState(true);
  const [anchorPick, setAnchorPick] = useState(false);
  const [locating, setLocating] = useState(false);
  const [moved, setMoved] = useState(false);
  const [location, setLocation] = useState<Point | null>(null);
  const baseCamera = useMemo(
    () => (size.width ? initialCamera(allShops, size) : guideCamera(size)),
    [size, allShops],
  );
  const camera = viewport ?? baseCamera;

  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      if (width && height) setSize({ width, height });
    });
    observer.observe(root.current!);
    const controller = new AbortController();
    fetch('/guide/shanghai.json', { signal: controller.signal })
      .then((r) => r.json())
      .then(setData)
      .catch(() => {
        if (!controller.signal.aborted) notify('街道图暂时不可用，请刷新页面重试');
      });
    return () => {
      observer.disconnect();
      controller.abort();
    };
  }, [notify]);

  useEffect(() => {
    if (!viewport) return;
    const persist = () => {
      try {
        localStorage.setItem('map_viewport', JSON.stringify(viewport));
      } catch {}
    };
    const timer = setTimeout(persist, 250);
    window.addEventListener('pagehide', persist);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('pagehide', persist);
    };
  }, [viewport]);

  useEffect(() => {
    if (!city.auto || !size.width) return;
    let active = true;
    const timer = setTimeout(async () => {
      const nearby = Object.entries(cities).find(
        ([, [lng, lat]]) => Math.abs(camera.lng - lng) < 0.35 && Math.abs(camera.lat - lat) < 0.35,
      );
      const online = await addressOf(camera).catch(() => undefined);
      if (active) onCityName(online?.city || nearby?.[0] || '选城市');
    }, 350);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [camera, city.auto, onCityName, size.width]);

  const close = useCallback(() => {
    setPopup(null);
    setPlace(null);
    setCluster([]);
  }, []);
  useEffect(() => {
    const outside = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) close();
    };
    const key = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || document.querySelector('dialog[open]')) return;
      if (popup || place || cluster.length) close();
      else if (anchorPick) setAnchorPick(false);
      else if (picking) onCancelPicking();
      else if (expanded) onExpand();
    };
    document.addEventListener('pointerdown', outside);
    document.addEventListener('keydown', key);
    return () => {
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('keydown', key);
    };
  }, [close, popup, place, cluster, anchorPick, picking, onCancelPicking, expanded, onExpand]);

  const startMoving = useCallback(() => {
    close();
    setMoved(true);
  }, [close]);
  const move = useCallback(
    (next: Camera) => {
      if (liveMap) liveMap.setZoomAndCenter(next.zoom, [next.lng, next.lat], true);
      else setViewport(next);
      startMoving();
    },
    [liveMap, startMoving],
  );
  // A single wheel handler also covers the React markers above the native surface.
  const lastWheel = useRef(-Infinity);
  const wheel = useEffectEvent((event: WheelEvent) => {
    if (
      !event.deltaY ||
      !(event.target instanceof Element) ||
      !event.target.closest('[data-map-surface], .shop-marker, .anchor-dot')
    )
      return;
    event.preventDefault();
    const bounds = root.current!.getBoundingClientRect();
    const dx = event.clientX - bounds.left - size.width / 2,
      dy = event.clientY - bounds.top - size.height / 2;
    if (!liveMap || !window.AMap) {
      const delta = -Math.max(-1, Math.min(1, event.deltaY / (event.ctrlKey ? 40 : 240)));
      move(zoomAround(camera, delta, dx, dy));
      return;
    }
    if (event.timeStamp - lastWheel.current < 100) return;
    lastWheel.current = event.timeStamp;
    const z = liveMap.getZoom();
    const target = Math.max(8, Math.min(18, event.deltaY < 0 ? Math.floor(z + 1.001) : Math.ceil(z - 1.001)));
    if (target === z) return;
    // Place the cursor's coordinate back under the cursor at the target zoom.
    const ratio = 1 - 2 ** (z - target);
    const { lng, lat } = liveMap.containerToLngLat(
      new window.AMap.Pixel(size.width / 2 + dx * ratio, size.height / 2 + dy * ratio),
    );
    move({ lng, lat, zoom: target });
  });
  useEffect(() => {
    const node = root.current!;
    const run = (event: WheelEvent) => wheel(event);
    node.addEventListener('wheel', run, { passive: false, capture: true });
    return () => node.removeEventListener('wheel', run, true);
  }, []);
  const reset = useCallback(() => {
    move(guideCamera(size));
    setMoved(false);
  }, [move, size]);
  const fit = useCallback(
    (items: MergedShop[]) => {
      const located = items.filter(isLocated);
      if (!located.length) {
        notify('这些店铺还没有地图位置');
        return;
      }
      if (located.length === allShops.length && located.every((p) => isExample(p.id))) reset();
      else {
        move(fitPoints(located, size));
        setMoved(false);
      }
    },
    [move, notify, size, reset, allShops.length],
  );

  useImperativeHandle(
    ref,
    () => ({
      fly: ({ lng, lat }, zoom) => {
        move({ lng, lat, zoom: zoom ?? Math.max(camera.zoom, 15.2) });
        setMoved(false);
      },
      reset,
      fit,
      center: () => camera,
    }),
    [camera, move, reset, fit],
  );

  function locate(asAnchor: boolean) {
    close();
    if (!navigator.geolocation) {
      notify('浏览器不支持定位，可以在地图上手动选点');
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const [lng, lat] = wgs84ToGcj02(pos.coords.longitude, pos.coords.latitude);
        setLocating(false);
        setLocation({ lng, lat });
        onLocate({ lng, lat });
        move({ lng, lat, zoom: 15.3 });
        if (asAnchor) onAnchor(createAnchor('location', lng, lat, '我的位置'));
      },
      () => {
        setLocating(false);
        notify('无法获取位置，请允许定位或在地图上选点');
      },
      { timeout: 10000, maximumAge: 30000, enableHighAccuracy: true },
    );
  }
  function choose(point: Point) {
    if (popup || place || cluster.length) {
      close();
      return;
    }
    if (anchorPick) {
      setAnchorPick(false);
      onAnchor(createAnchor('manual', point.lng, point.lat, '地图选点'));
      return;
    }
    setPlace({ ...point, name: '', address: streetAt(data, point) });
  }
  // The SDK owns the projection in online mode, including fractional zoom and viewport changes.
  const toScreen = useCallback(
    (point: Point) =>
      liveMap ? liveMap.lngLatToContainer([point.lng, point.lat]) : project(point, camera, size),
    [liveMap, camera, size],
  );
  const pins = useMemo(
    () => placeMarkers(shops, toScreen, size, hoveredId || selectedId),
    [shops, toScreen, size, hoveredId, selectedId],
  );
  function select(shop: MergedShop) {
    close();
    if (anchorPick && isLocated(shop)) {
      setAnchorPick(false);
      onAnchor(createAnchor('shop', shop.lng, shop.lat, shop.name, shop.id));
    } else if (picking && isLocated(shop)) {
      setPlace({ lng: shop.lng, lat: shop.lat, name: shop.name, address: shop.address });
    } else onSelect(shop);
  }
  const toggle = (type: typeof popup) => {
    close();
    setPopup(popup === type ? null : type);
  };
  const position = (p: Point) => {
    const { x, y } = toScreen(p);
    return { left: x, top: y };
  };
  const scale = pixelsPerMeter(camera);
  const step = [20, 50, 100, 200, 500, 1000, 2000, 5000, 10000, 20000].find((n) => n * scale >= 41) ?? 20000;

  return (
    <div
      className="map-frame"
      ref={root}
      role="region"
      aria-label="店铺地图"
      onKeyDown={(e) => {
        if (!(e.target instanceof HTMLElement) || !e.target.matches('[data-map-surface]')) return;
        const keys: Record<string, number[]> = {
          ArrowLeft: [-60, 0],
          ArrowRight: [60, 0],
          ArrowUp: [0, -60],
          ArrowDown: [0, 60],
        };
        if (keys[e.key]) {
          e.preventDefault();
          move(translate(camera, keys[e.key][0], keys[e.key][1]));
        }
        if (e.key === 'Enter') choose({ lng: camera.lng, lat: camera.lat });
        if (e.key === '+' || e.key === '-') move(zoomAround(camera, e.key === '+' ? 1 : -1));
      }}
    >
      {!!size.width && (
        <>
          <MapBase
            liveMap={liveMap}
            onReady={setLiveMap}
            onCamera={setViewport}
            onInteraction={startMoving}
            onPick={choose}
            pins={pins}
            data={data}
            camera={camera}
            size={size}
            labels={showLabels}
            exampleMode={exampleMode}
          />
          {!liveMap && <MapGestures size={size} camera={camera} onMove={move} onPick={choose} />}
          {pins.map((pin) => (
            <ShopMarker
              map={liveMap}
              key={pin.shop.id}
              pin={pin}
              labels={showNames}
              active={pin.shop.id === (hoveredId || selectedId)}
              onHover={(active) => onHover(active ? pin.shop.id : undefined)}
              onClick={() => {
                if (!pin.others.length) return select(pin.shop);
                close();
                setCluster([pin.shop, ...pin.others]);
              }}
            />
          ))}
          {location && <div className="location-dot" style={position(location)} aria-label="我的位置" />}
          {anchor && (
            <button
              className="anchor-dot"
              title={anchor.label}
              onClick={() => toggle('anchor')}
              style={position(anchor)}
            >
              <Flag size={17} fill="white" />
            </button>
          )}

          {(picking || anchorPick) && (
            <div className="pick-prompt">
              {picking ? '点击地图选取新位置' : '点击地图设置距离起点'}
              <button
                onClick={() => {
                  close();
                  if (picking) onCancelPicking();
                  setAnchorPick(false);
                }}
              >
                取消
              </button>
            </div>
          )}
          {!place && !popup && !picking && !anchorPick && (moved || area) && (
            <button
              className="area-button map-control"
              onClick={() => {
                if (area) onArea(null);
                else
                  onArea(
                    allShops
                      .filter(isLocated)
                      .filter((shop) => {
                        const { x, y } = toScreen(shop);
                        return x >= 0 && x <= size.width && y >= 0 && y <= size.height;
                      })
                      .map((s) => s.id),
                  );
                setMoved(false);
              }}
            >
              {area ? <X size={15} /> : <RefreshCw size={15} />}
              {area ? '取消区域筛选' : '搜索此区域'}
            </button>
          )}

          <div className="map-start">
            {popup !== 'search' && (
              <button
                className="map-control place-open"
                onClick={() => toggle('search')}
                aria-label="搜索地点"
              >
                <Search size={18} />
                <span>搜索地点</span>
              </button>
            )}
            {popup === 'search' && (
              <MapSearchBox
                shops={allShops}
                center={anchor ?? camera}
                city={city.name}
                radius={Math.max(
                  500,
                  Math.min(50000, Math.round(Math.hypot(size.width, size.height) / (2 * scale))),
                )}
                data={withinShanghai(camera) ? data : null}
                onClose={close}
                onSelect={(p) => {
                  close();
                  const match = allShops.find((s) => s.id === p.shopId);
                  if (match && !picking && !anchorPick) {
                    onSelect(match);
                    return;
                  }
                  move({ lng: p.lng, lat: p.lat, zoom: 16 });
                  if (anchorPick) {
                    setAnchorPick(false);
                    onAnchor(createAnchor('manual', p.lng, p.lat, p.name));
                  } else setPlace(p);
                }}
              />
            )}
          </div>

          <div className="map-top-tools">
            <button
              className="map-control"
              title="地图图层"
              aria-label="地图图层"
              aria-expanded={popup === 'layers'}
              onClick={() => toggle('layers')}
            >
              <Layers3 size={20} />
            </button>
            <button
              className="map-control"
              onClick={onExpand}
              title={expanded ? '展开列表' : '全屏地图'}
              aria-label={expanded ? '展开列表' : '全屏地图'}
            >
              {expanded ? <Minimize size={20} /> : <Maximize size={19} />}
            </button>
          </div>
          {popup === 'layers' && (
            <div className="float-panel map-options">
              <button className="menu-item" onClick={() => setShowLabels(!showLabels)}>
                街道与地名{showLabels && <Check className="ml-auto" size={16} />}
              </button>
              <button className="menu-item" onClick={() => setShowNames(!showNames)}>
                店铺名称{showNames && <Check className="ml-auto" size={16} />}
              </button>
              <button className="menu-item" onClick={() => fit(shops)}>
                <Focus size={16} />
                显示全部店铺
              </button>
              <button className="menu-item" onClick={() => toggle('anchor')}>
                <Flag size={16} />
                设置距离起点
              </button>
            </div>
          )}
          {popup === 'anchor' && (
            <div className="float-panel map-options">
              <p className="px-3 py-2 text-xs text-muted truncate">距离起点 · {anchor?.label || '未设置'}</p>
              <button className="menu-item" disabled={locating} onClick={() => locate(true)}>
                使用我的位置
              </button>
              <button
                className="menu-item"
                onClick={() => {
                  close();
                  onAnchor(createAnchor('map_center', camera.lng, camera.lat, '地图中心'));
                }}
              >
                使用地图中心
              </button>
              <button
                className="menu-item"
                onClick={() => {
                  close();
                  setAnchorPick(true);
                }}
              >
                在地图上选择
              </button>
              {anchor && (
                <button
                  className="menu-item text-primary"
                  onClick={() => {
                    close();
                    onAnchor(null);
                  }}
                >
                  清除起点
                </button>
              )}
            </div>
          )}
          <div className="map-end-tools">
            <button
              className="map-control"
              onClick={() => locate(false)}
              disabled={locating}
              title="定位到我的位置"
              aria-label="定位到我的位置"
            >
              {locating ? <LoaderCircle size={19} className="animate-spin" /> : <LocateFixed size={21} />}
            </button>
            <div className="zoom-tools">
              <button
                className="map-control"
                disabled={camera.zoom >= 18}
                title="放大"
                aria-label="放大"
                onClick={() => move(zoomAround(camera, 1))}
              >
                <Plus size={21} />
              </button>
              <button
                className="map-control"
                disabled={camera.zoom <= 8}
                title="缩小"
                aria-label="缩小"
                onClick={() => move(zoomAround(camera, -1))}
              >
                <Minus size={21} />
              </button>
            </div>
          </div>
          <div className="map-scale" style={{ width: scale * step }}>
            {step < 1000 ? step + ' m' : step / 1000 + ' km'}
          </div>
          {!!shops.length && !picking && !anchorPick && !place && (
            <button
              className="random-shop"
              onClick={() => {
                close();
                onRandom();
              }}
            >
              <Dices size={21} strokeWidth={2.1} />
              随机探店
            </button>
          )}
          {!!cluster.length && (
            <div className="float-panel cluster-menu">
              <button className="menu-item justify-between" onClick={close}>
                {cluster.length} 家店铺
                <X size={16} />
              </button>
              {cluster.map((shop) => (
                <button className="menu-item" key={shop.id} onClick={() => select(shop)}>
                  {shop.name}
                </button>
              ))}
            </div>
          )}
          {place && (
            <MapActionMenu
              key={place.lng + ',' + place.lat}
              place={place}
              position={toScreen(place)}
              size={size}
              shops={allShops}
              picking={picking}
              onSelect={select}
              onClose={close}
              onAdd={(p) => {
                close();
                onAdd(p);
              }}
              onAnchor={() => {
                close();
                onAnchor(createAnchor('manual', place.lng, place.lat, place.name || '地图选点'));
              }}
            />
          )}
        </>
      )}
    </div>
  );
}
