'use client';

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent,
} from 'react';
import Link from 'next/link';
import { ChevronLeft, Dices, LoaderCircle, X } from 'lucide-react';
import NavHeader, { type City } from '@/components/layout/NavHeader';
import MapView, { type MapHandle } from '@/components/map/MapView';
import ShopDetail from '@/components/shop/ShopDetail';
import ShopForm, { makeDraft, type ShopDraft } from '@/components/shop/ShopForm';
import ShopList from '@/components/shop/ShopList';
import { Rating, ShopPhoto } from '@/components/shop/ShopCard';
import Button from '@/components/ui/Button';
import Modal from '@/components/ui/Modal';
import { db, useAllChanges, useLiveQuery, useMergedShops } from '@/lib/db';
import type { MergedReview, MergedShop } from '@/lib/types';
import { savePersonal, usePersonal } from '@/lib/personal';
import { isExample, withExampleReviews, type View } from '@/lib/guide';
import { discover, defaultAnchor, initialQuery, type Query } from '@/lib/discovery';
import {
  createAnchor,
  extractCategories,
  loadShopListPrefs,
  loadSortAnchor,
  saveShopListPrefs,
  saveSortAnchor,
  type SortAnchor,
} from '@/lib/shop-list-prefs';
import { isLocated, type Camera, type Place } from '@/lib/map-data';
import { getSavedSyncIdentity } from '@/lib/sync/auth';
import { autoPullIfReady } from '@/lib/sync/pull';
import { pushLocalChanges } from '@/lib/sync/push';

function currentView(): View {
  const view = new URLSearchParams(window.location.search).get('view');
  return view === 'favorites' || view === 'visited' ? view : 'discover';
}

function currentShop() {
  return new URLSearchParams(location.search).get('shop');
}

function listUrl(view: View, shop?: string) {
  const params = new URLSearchParams();
  if (view !== 'discover') params.set('view', view);
  if (shop) params.set('shop', shop);
  return params.size ? '/?' + params.toString() : '/';
}

function loadCity(): City {
  try {
    const saved = JSON.parse(localStorage.getItem('map_city') ?? '{}');
    if (saved.mode === 'manual' && saved.city) return { name: saved.city, auto: false };
  } catch {}
  return { name: '上海', auto: true };
}

function initialExamples(empty: boolean) {
  const flag = localStorage.getItem('guide_examples');
  if (flag !== null) return flag === 'true';
  return empty && !getSavedSyncIdentity().token;
}

interface Editor {
  shop?: MergedShop;
  draft: ShopDraft;
}
interface Props {
  local: MergedShop[];
  demoReviews: MergedReview[];
}

export default function HomePage() {
  const local = useMergedShops();
  const examples = useLiveQuery(() => db.exampleReviews.toArray(), []);
  if (!local || !examples)
    return (
      <div className="flex items-center justify-center h-full bg-white">
        <LoaderCircle className="text-primary animate-spin" aria-label="正在打开店铺地图" />
      </div>
    );
  return <Explore local={local} demoReviews={examples} />;
}

function Explore({ local, demoReviews }: Props) {
  const [view, setView] = useState(currentView);
  const [showExamples, setExamples] = useState(() => initialExamples(!local.length));
  const [query, setQuery] = useState<Query>(() => ({ ...initialQuery, ...loadShopListPrefs() }));
  const [anchor, setAnchor] = useState(loadSortAnchor);
  const [area, setArea] = useState<string[] | null>(null);
  const [city, setCity] = useState(loadCity);
  const examples = showExamples && city.name === '上海';
  const [gps, setGps] = useState<SortAnchor | null>(null);
  const [active, setActive] = useState(currentShop);
  const previousCamera = useRef<Camera | null>(null);
  const [hover, setHover] = useState<string>();
  const [random, setRandom] = useState<MergedShop | null>(null);
  const [editor, setEditor] = useState<Editor | null>(() =>
    new URLSearchParams(location.search).has('add') ? { draft: makeDraft() } : null,
  );
  const [picking, setPicking] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [width, setWidth] = useState<number>();
  const [height, setHeight] = useState<number>();
  const [busy, setBusy] = useState<'refresh' | 'push' | null>(null);
  const [toast, setToast] = useState<{ message: string; identity?: boolean } | null>(null);
  const drag = useRef<{
    x: number;
    y: number;
    width: number;
    height: number;
    mobile: boolean;
    started: boolean;
  } | null>(null);
  const shell = useRef<HTMLDivElement>(null);
  const map = useRef<MapHandle>(null);
  const personal = usePersonal();
  const changes = useAllChanges();
  const drafts = changes?.filter((c) => c.status === 'draft').length ?? 0;
  const notify = useCallback((message: string, identity?: boolean) => setToast({ message, identity }), []);
  const displayAnchor = anchor ?? gps ?? (examples ? defaultAnchor : null);
  const shops = useMemo(
    () => (examples ? local.concat(withExampleReviews(demoReviews)) : local),
    [examples, local, demoReviews],
  );
  const categories = useMemo(() => extractCategories(shops), [shops]);
  const selected = shops.find((shop) => shop.id === active);
  const items = useMemo(
    () => discover(shops, personal, view, query, displayAnchor, area),
    [shops, personal, view, query, displayAnchor, area],
  );
  const visible = useMemo(() => {
    const list = items.map((i) => i.shop);
    if (selected && !list.some((s) => s.id === selected.id)) list.unshift(selected);
    return list;
  }, [items, selected]);

  useEffect(() => {
    autoPullIfReady();
    if (location.search.includes('add=')) history.replaceState(null, '', '/');
    const onPop = () => {
      setView(currentView());
      setActive(currentShop());
      if (!currentShop() && previousCamera.current) {
        map.current?.fly(previousCamera.current, previousCamera.current.zoom);
        previousCamera.current = null;
      }
      setRandom(null);
      setExpanded(false);
      setPicking(false);
      setEditor(null);
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);
  // Links may resolve after a background pull. Recenter once when their location becomes available.
  const selectedLng = selected?.lng,
    selectedLat = selected?.lat;
  useEffect(() => {
    if (selectedLng != null && selectedLat != null) map.current?.fly({ lng: selectedLng, lat: selectedLat });
  }, [active, selectedLng, selectedLat]);
  useEffect(() => {
    localStorage.setItem('guide_examples', String(showExamples));
  }, [showExamples]);
  const { sort, filters, price, score, group } = query;
  useEffect(() => {
    saveShopListPrefs({ sort, filters, price, score, group });
  }, [sort, filters, price, score, group]);
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(timer);
  }, [toast]);

  function reset() {
    setQuery({ ...initialQuery, sort: query.sort });
    setArea(null);
  }

  function showList(next: View = view) {
    if (next !== view) history.pushState(null, '', listUrl(next));
    else if (currentShop()) history.replaceState(null, '', listUrl(next));
    previousCamera.current = null;
    setView(next);
    setActive(null);
  }

  function switchView(next: View) {
    showList(next);
    setHover(undefined);
    setExpanded(false);
    setPicking(false);
    setEditor(null);
    reset();
    const matches = discover(shops, personal, next, initialQuery, null, null).map((i) => i.shop);
    if (examples && next === 'discover') map.current?.reset();
    else if (matches.some(isLocated)) map.current?.fit(matches);
  }

  function toggleExamples() {
    setExamples(!examples);
    showList();
    reset();
    if (!examples) {
      map.current?.reset();
      changeCity('上海');
    } else if (local.some(isLocated)) map.current?.fit(local);
    notify(examples ? '示例店铺已隐藏' : '已显示上海示例店铺');
  }

  function changeCity(name?: string, center?: [number, number]) {
    setCity({ name: name || city.name, auto: !name });
    localStorage.setItem('map_city', JSON.stringify({ mode: name ? 'manual' : 'auto', city: name ?? '' }));
    if (!center) return;
    showList();
    reset();
    if (name === '上海') map.current?.reset();
    else map.current?.fly({ lng: center[0], lat: center[1] }, 13);
    if (name !== '上海' && examples) notify('已离开上海，示例店铺已隐藏');
    if (anchor) {
      setAnchor(null);
      saveSortAnchor(null);
    }
  }
  const setCityName = useCallback(
    (name: string) => setCity((prev) => (prev.auto && name !== prev.name ? { name, auto: true } : prev)),
    [],
  );

  function select(shop: MergedShop) {
    setRandom(null);
    setHover(undefined);
    if (!active) {
      previousCamera.current = map.current?.center() ?? null;
      history.pushState({ fromList: true }, '', listUrl(view, shop.id));
    } else {
      history.replaceState({ fromList: !!history.state?.fromList }, '', listUrl(view, shop.id));
    }
    setActive(shop.id);
    setExpanded(false);
  }
  function back() {
    setHover(undefined);
    if (history.state?.fromList && previousCamera.current) {
      history.back();
      return;
    }
    showList();
    if (examples && view === 'discover' && !area && items.some((item) => isExample(item.shop.id)))
      map.current?.reset();
    else if (items.some((item) => isLocated(item.shop))) map.current?.fit(items.map((item) => item.shop));
  }
  function draw() {
    const choices = visible.length > 1 ? visible.filter((s) => s.id !== random?.id) : visible;
    if (choices.length) setRandom(choices[Math.floor(Math.random() * choices.length)]);
  }
  async function mark(shop: MergedShop, key: 'favorite' | 'visited') {
    const existed = !!personal?.get(shop.id)?.[key];
    try {
      await savePersonal(shop.id, { [key]: existed ? undefined : new Date().toISOString() });
      notify(
        key === 'favorite'
          ? existed
            ? '已取消收藏'
            : '已加入我的收藏'
          : existed
            ? '已移除到访记录'
            : '已加入探店足迹',
      );
    } catch {
      notify('未能保存，请检查浏览器存储空间');
    }
  }
  function changeAnchor(next: SortAnchor | null) {
    setAnchor(next);
    saveSortAnchor(next);
    setQuery((q) => ({ ...q, sort: next ? 'distance' : 'updated' }));
    notify(next ? '已按距离「' + next.label + '」由近到远排列' : '已清除距离起点');
  }
  function changeQuery(next: Query) {
    if (next.sort === 'distance' && !anchor && !gps && map.current) {
      const center = map.current.center();
      changeAnchor(createAnchor('map_center', center.lng, center.lat, '地图中心'));
    }
    setQuery(next);
    if (
      view === 'discover' &&
      !area &&
      (query.text !== next.text ||
        query.group !== next.group ||
        query.filters.category !== next.filters.category)
    ) {
      const found = discover(shops, personal, view, next, displayAnchor, null).map((item) => item.shop);
      if (found.some(isLocated) && (!examples || found.every((shop) => !isExample(shop.id))))
        map.current?.fit(found);
      else if (examples && found.length) map.current?.reset();
    }
  }

  async function sync(action: 'refresh' | 'push') {
    if (busy) return;
    const { token, authorName } = getSavedSyncIdentity();
    if (!token) {
      notify('未设置同步身份', true);
      return;
    }
    setBusy(action);
    try {
      if (action === 'refresh') {
        const result = await autoPullIfReady(true);
        if (result.status === 'success')
          notify('已刷新 ' + result.shopCount + ' 家店铺、' + result.reviewCount + ' 条点评');
        if (result.status === 'error') notify('同步失败，' + result.error);
      } else {
        const result = await pushLocalChanges(token, authorName);
        notify(
          result.refreshFailed
            ? '推送成功，请重新刷新云端数据'
            : result.count
              ? '已推送 ' + result.count + ' 条变更'
              : '没有待推送的变更',
        );
      }
    } catch (err) {
      notify(err instanceof Error ? err.message : '同步失败，请重试');
    } finally {
      setBusy(null);
    }
  }

  function pick(place: Place) {
    if (editor && picking) {
      const fields = editor.draft;
      setEditor({
        ...editor,
        draft: {
          ...fields,
          lng: place.lng.toFixed(6),
          lat: place.lat.toFixed(6),
          address: place.address || fields.address,
          amapPoiId: place.amapPoiId ?? '',
        },
      });
      setPicking(false);
      setExpanded(false);
    } else setEditor({ draft: makeDraft(place) });
  }
  function saved(fields: ShopDraft) {
    setEditor(null);
    setExpanded(false);
    if (!editor?.shop) {
      showList('discover');
      setArea(null);
      setQuery({ ...initialQuery });
    }
    if (fields.lng && fields.lat) map.current?.fly({ lng: +fields.lng, lat: +fields.lat });
    notify(editor?.shop ? '店铺信息已更新' : '店铺已添加，保存在本机草稿');
  }
  function startResize(event: PointerEvent<HTMLDivElement>) {
    const panel = event.currentTarget.parentElement!;
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = {
      x: event.clientX,
      y: event.clientY,
      width: panel.clientWidth,
      height: panel.nextElementSibling!.clientHeight,
      mobile: getComputedStyle(shell.current!).flexDirection === 'column-reverse',
      started: false,
    };
  }
  function resize(event: PointerEvent<HTMLDivElement>) {
    const d = drag.current;
    if (!d) return;
    const dx = event.clientX - d.x,
      dy = event.clientY - d.y;
    if (!d.started && Math.abs(d.mobile ? dy : dx) < 5) return;
    d.started = true;
    if (d.mobile) setHeight(Math.min(shell.current!.clientHeight - 235, Math.max(100, d.height + dy)));
    else setWidth(Math.min(640, window.innerWidth - 330, Math.max(350, d.width + dx)));
  }
  const style = {
    '--panel-size': width ? 'min(' + width + 'px, 60vw)' : undefined,
    '--map-height': height ? 'clamp(100px,' + height + 'px,100% - 225px)' : undefined,
  } as CSSProperties;

  return (
    <>
      <NavHeader
        home={{
          view,
          onView: switchView,
          city,
          onCity: changeCity,
          examples,
          onExamples: toggleExamples,
          onAdd: () => {
            if (!picking) setEditor({ draft: makeDraft() });
            setPicking(false);
          },
          drafts,
          busy,
          sync,
        }}
      />
      <div ref={shell} className="explore-shell" style={style}>
        <section className={'shop-panel' + (expanded ? ' folded' : '')} aria-label="店铺列表">
          <div
            className="panel-resizer"
            onPointerDown={startResize}
            onPointerMove={resize}
            onPointerUp={() => {
              if (!drag.current?.started) setExpanded(true);
              drag.current = null;
            }}
            onPointerCancel={() => {
              drag.current = null;
            }}
          >
            <button
              aria-label="折叠列表"
              title="拖动调整大小，点击折叠"
              onClick={(e) => {
                if (e.detail === 0) setExpanded(true);
              }}
            >
              <ChevronLeft size={15} />
            </button>
          </div>
          <div className="panel-content" style={{ display: selected ? 'none' : undefined }}>
            {active && !selected && (
              <div
                role="status"
                className="flex items-center gap-2 mx-4 my-2 px-3 py-2 rounded-xl bg-primary-muted text-sm"
              >
                <span className="flex-1">本机暂时没有这家店，可能需要先同步。</span>
                <Link className="text-primary-hover" href="/sync">
                  前往同步
                </Link>
                <button className="round-tool" aria-label="关闭提示" onClick={() => showList()}>
                  <X size={16} />
                </button>
              </div>
            )}
            <ShopList
              items={items}
              categories={categories}
              view={view}
              area={!!area}
              origin={displayAnchor?.label}
              query={query}
              onQuery={changeQuery}
              onReset={reset}
              onExplore={() => switchView('discover')}
              onShopClick={select}
              onFavorite={(s) => mark(s, 'favorite')}
              onHover={setHover}
              hoveredId={hover}
              anchor={anchor}
              clearAnchor={() => changeAnchor(null)}
              onAdd={() => setEditor({ draft: makeDraft() })}
              personal={personal}
            />
          </div>
          {selected && (
            <div className="panel-content">
              <ShopDetail
                key={selected.id}
                shop={selected}
                personal={personal?.get(selected.id)}
                demoReviews={demoReviews}
                onBack={back}
                onMap={() => {
                  if (isLocated(selected)) map.current?.fly(selected);
                  setExpanded(true);
                }}
                onFavorite={() => mark(selected, 'favorite')}
                onVisit={() => mark(selected, 'visited')}
                onEdit={() =>
                  setEditor({ shop: selected, draft: makeDraft(selected, personal?.get(selected.id)?.photo) })
                }
                onAnchor={changeAnchor}
                notify={notify}
              />
            </div>
          )}
        </section>
        <section className="explore-map">
          <MapView
            ref={map}
            allShops={shops}
            shops={visible}
            city={city}
            onCityName={setCityName}
            onLocate={(p) => setGps(createAnchor('location', p.lng, p.lat, '我的位置'))}
            onSelect={select}
            selectedId={active ?? undefined}
            onHover={setHover}
            hoveredId={hover}
            onAdd={pick}
            picking={picking}
            onCancelPicking={() => {
              setPicking(false);
              setExpanded(false);
            }}
            anchor={anchor}
            onAnchor={changeAnchor}
            expanded={expanded}
            onExpand={() => setExpanded(!expanded)}
            area={!!area}
            onArea={setArea}
            notify={notify}
            onRandom={draw}
            exampleMode={examples}
          />
        </section>
      </div>
      {toast && (
        <div
          role="status"
          className="fixed bottom-7 left-1/2 -translate-x-1/2 rounded-2xl bg-[#242624] text-white px-5 py-3 shadow-lg z-50 text-sm flex items-center gap-2 w-max max-w-[90vw]"
        >
          {toast.message}
          {toast.identity && (
            <Link href="/identity" className="text-orange-200">
              去设置
            </Link>
          )}
        </div>
      )}
      {editor && !picking && (
        <Modal
          open
          label={editor.shop ? '编辑店铺' : '新增店铺'}
          maxWidth="lg"
          onClose={() => setEditor(null)}
        >
          <div className="sticky top-0 z-10 bg-white border-b border-border flex items-center justify-between gap-3 px-6 py-4">
            <h2 className="text-xl font-bold">{editor.shop ? '编辑店铺' : '新增店铺'}</h2>
            <button aria-label="关闭" className="round-tool" onClick={() => setEditor(null)}>
              <X size={18} />
            </button>
          </div>
          <ShopForm
            {...editor}
            city={city.name}
            onCancel={() => setEditor(null)}
            onSubmit={saved}
            onRepickLocation={(draft) => {
              setEditor({ ...editor, draft });
              setPicking(true);
              setExpanded(true);
              if (draft.lng && draft.lat) map.current?.fly({ lng: +draft.lng, lat: +draft.lat });
            }}
          />
        </Modal>
      )}
      {random && (
        <Modal open label="随机探店" onClose={() => setRandom(null)}>
          <div className="relative h-52 overflow-hidden">
            <ShopPhoto shop={random} photo={personal?.get(random.id)?.photo} />
            <button
              className="round-tool bg-white absolute top-3 right-3"
              aria-label="关闭"
              onClick={() => setRandom(null)}
            >
              <X size={19} />
            </button>
          </div>
          <div className="p-6">
            <p className="flex items-center gap-2 text-sm font-semibold text-primary-hover">
              <Dices size={19} />
              今天就去这家
            </p>
            <h2 className="font-bold text-2xl my-3 break-words">{random.name}</h2>
            <Rating shop={random} />
            <p className="text-sm text-muted mt-3">{random.address}</p>
            <div className="flex gap-3 mt-6">
              {visible.length > 1 && (
                <Button variant="secondary" onClick={draw}>
                  换一家
                </Button>
              )}
              <Button className="flex-1" onClick={() => select(random)}>
                查看详情
              </Button>
            </div>
          </div>
        </Modal>
      )}
    </>
  );
}
