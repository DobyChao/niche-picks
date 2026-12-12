'use client';

import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import {
  ArrowDownWideNarrow,
  Check,
  ChevronDown,
  Ellipsis,
  Flag,
  Footprints,
  Heart,
  Search,
  SlidersHorizontal,
  Store,
  X,
} from 'lucide-react';
import { cn } from '@/lib/cn';
import type { MergedShop, SyncBadge } from '@/lib/types';
import { type Query, initialQuery } from '@/lib/discovery';
import {
  type ShopListDisplayItem,
  type SortAnchor,
  type ShopSort,
  type ReviewFilter,
  countActiveFilters,
} from '@/lib/shop-list-prefs';
import type { PersonalPlace } from '@/lib/personal';
import type { View } from '@/lib/guide';
import QuickSyncButtons, { type QuickSyncProps } from '@/components/sync/QuickSyncButtons';
import Modal from '@/components/ui/Modal';
import Button from '@/components/ui/Button';
import ShopCard from './ShopCard';

const groups = [
  ['全部', ''],
  ['美食', 'restaurant'],
  ['咖啡', 'coffee'],
  ['甜品', 'cake'],
  ['酒吧', 'bar'],
];
const titles = { discover: '发现好店', favorites: '我的收藏', visited: '探店足迹' };

interface Props {
  items: ShopListDisplayItem[];
  quickSync: QuickSyncProps;
  query: Query;
  onQuery: (query: Query) => void;
  view: View;
  area: boolean;
  categories: string[];
  onReset: () => void;
  onShopClick: (shop: MergedShop) => void;
  onFavorite: (shop: MergedShop) => void;
  onHover: (id?: string) => void;
  hoveredId?: string;
  anchor: SortAnchor | null;
  clearAnchor: () => void;
  origin?: string;
  onAdd: () => void;
  personal?: Map<string, PersonalPlace>;
  onExplore: () => void;
}

function Choices({
  title,
  value,
  options,
  onChange,
}: {
  title: string;
  value: string;
  options: [string, string][];
  onChange: (value: string) => void;
}) {
  return (
    <fieldset>
      <legend className="text-sm font-semibold mb-2.5">{title}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map(([id, label]) => (
          <button
            key={id}
            aria-pressed={value === id}
            onClick={() => onChange(id)}
            className={cn(
              'text-sm py-2 px-3.5 rounded-xl transition-colors',
              value === id
                ? 'text-primary-hover bg-primary-muted font-semibold'
                : 'bg-background text-[#595a57] hover:bg-[#efefec]',
            )}
          >
            {label}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

function Filters({
  query,
  categories,
  onSubmit,
  onClose,
}: {
  query: Query;
  categories: string[];
  onSubmit: (query: Query) => void;
  onClose: () => void;
}) {
  const [next, setNext] = useState(query);
  const filter = next.filters;
  return (
    <Modal open maxWidth="md" onClose={onClose} label="筛选店铺">
      <div className="flex items-center justify-between px-6 py-4 border-b border-border sticky top-0 bg-white z-10">
        <h2 className="text-lg font-bold">筛选店铺</h2>
        <button className="round-tool" aria-label="关闭筛选" onClick={onClose}>
          <X size={19} />
        </button>
      </div>
      <div className="space-y-5 p-6">
        <Choices
          title="店铺分类"
          options={categoryOptions(categories)}
          value={filter.category || next.group}
          onChange={(v) => setNext({ ...next, group: '', filters: { ...filter, category: v || null } })}
        />
        <Choices
          title="评分"
          options={[
            ['0', '不限'],
            ['4', '4 分以上'],
            ['4.5', '4.5 分以上'],
            ['4.8', '4.8 分以上'],
          ]}
          value={String(next.score)}
          onChange={(v) => setNext({ ...next, score: +v })}
        />
        <Choices
          title="人均消费"
          options={[
            ['0', '不限'],
            ['30', '¥30 以内'],
            ['50', '¥50 以内'],
            ['100', '¥100 以内'],
          ]}
          value={String(next.price)}
          onChange={(v) => setNext({ ...next, price: +v })}
        />
        <Choices
          title="点评"
          options={[
            ['', '不限'],
            ['has', '已有点评'],
            ['none', '暂无点评'],
          ]}
          value={filter.hasReviews || ''}
          onChange={(v) =>
            setNext({ ...next, filters: { ...filter, hasReviews: (v || null) as ReviewFilter } })
          }
        />
        <Choices
          title="同步状态"
          options={[
            ['', '不限'],
            ['draft', '草稿'],
            ['pending', '待审核'],
            ['synced', '已同步'],
          ]}
          value={filter.syncBadge || ''}
          onChange={(v) =>
            setNext({ ...next, filters: { ...filter, syncBadge: (v || null) as SyncBadge | null } })
          }
        />
      </div>
      <div className="flex gap-3 px-6 pb-5 pt-3 sticky bottom-0 bg-white">
        <Button
          variant="secondary"
          onClick={() => setNext({ ...initialQuery, text: query.text, sort: query.sort })}
        >
          重置
        </Button>
        <Button className="flex-1" onClick={() => onSubmit(next)}>
          查看结果
        </Button>
      </div>
    </Modal>
  );
}

function categoryOptions(categories: string[]): [string, string][] {
  return [['', '全部'], ...categories.map((name): [string, string] => [name, name])];
}

export default function ShopList({
  items,
  quickSync,
  query,
  onQuery,
  view,
  area,
  categories,
  onReset,
  onShopClick,
  onFavorite,
  onHover,
  hoveredId,
  anchor,
  clearAnchor,
  origin,
  onAdd,
  personal,
  onExplore,
}: Props) {
  const [menu, setMenu] = useState<'sort' | 'filters' | 'more' | null>(null);
  const search = useRef<HTMLInputElement>(null);
  const controls = useRef<HTMLDivElement>(null);
  const scroll = useRef<HTMLDivElement>(null);
  const count = countActiveFilters(query.filters) + Number(query.score > 0) + Number(query.price > 0);
  const filterLabel = count ? `筛选 (${count})` : '筛选';
  const filtered = !!(query.text || query.group || count || area);
  const sortLabels: Record<ShopSort, string> = {
    updated: view === 'favorites' ? '最近收藏' : view === 'visited' ? '最近到访' : '最近更新',
    distance: '距离最近',
    rating: '评分最高',
    created: '最近添加',
    name: '名称 A-Z',
  };
  useEffect(() => {
    const outside = (e: PointerEvent) => {
      if (!controls.current?.contains(e.target as Node) && menu !== 'filters') setMenu(null);
    };
    const key = (e: KeyboardEvent) => {
      if (document.querySelector('dialog[open]')) return;
      if (e.key === '/' && !(e.target instanceof HTMLInputElement)) {
        e.preventDefault();
        search.current?.focus();
      }
      if (e.key === 'Escape') setMenu(null);
    };
    document.addEventListener('keydown', key);
    document.addEventListener('pointerdown', outside);
    return () => {
      document.removeEventListener('keydown', key);
      document.removeEventListener('pointerdown', outside);
    };
  }, [menu]);
  useEffect(() => {
    scroll.current?.scrollTo(0, 0);
  }, [query, view, area]);

  function change(patch: Partial<Query>) {
    setMenu(null);
    onQuery({ ...query, ...patch });
  }
  const icon = view === 'favorites' ? <Heart /> : view === 'visited' ? <Footprints /> : <Store />;
  return (
    <>
      <div className="list-controls" ref={controls}>
        <div className="list-search">
          <Search size={20} strokeWidth={2} />
          <input
            ref={search}
            placeholder="搜索店铺、地址或标签"
            aria-label="搜索店铺、地址或标签"
            value={query.text}
            onChange={(e) => change({ text: e.target.value })}
            onKeyDown={(e) => {
              if (e.key === 'Escape') change({ text: '' });
              if (e.key === 'Enter' && !e.nativeEvent.isComposing && items.length === 1)
                onShopClick(items[0].shop);
            }}
          />
          {query.text ? (
            <button className="round-tool" aria-label="清空搜索" onClick={() => change({ text: '' })}>
              <X size={17} />
            </button>
          ) : (
            <kbd>/</kbd>
          )}
        </div>
        <div className="categories">
          {groups.map(([label, art]) => {
            const group = art ? label : '';
            const selected = query.filters.category
              ? query.filters.category === group
              : query.group === group;
            return (
              <button
                key={label}
                className="category"
                aria-pressed={selected}
                onClick={() =>
                  change({ group: selected ? '' : group, filters: { ...query.filters, category: null } })
                }
              >
                {art && (
                  <Image unoptimized width={22} height={22} src={'/guide/' + art + '-pin.webp'} alt="" />
                )}
                {label}
              </button>
            );
          })}
          <button
            className="category more"
            aria-label="更多分类"
            aria-expanded={menu === 'more'}
            onClick={() => setMenu(menu === 'more' ? null : 'more')}
          >
            <Ellipsis size={19} />
          </button>
        </div>
        {menu === 'more' && (
          <div className="float-panel category-menu">
            <Choices
              title="全部分类"
              options={categoryOptions(categories)}
              value={query.filters.category || query.group}
              onChange={(v) => change({ group: '', filters: { ...query.filters, category: v || null } })}
            />
          </div>
        )}
        <div className="list-heading">
          <h1>
            {query.text ? '搜索结果' : titles[view]}
            <small>{items.length}</small>
          </h1>
          <QuickSyncButtons {...quickSync} compact />
          <div className="relative flex items-center">
            <button
              className="list-sort"
              aria-label={sortLabels[query.sort]}
              onClick={() => setMenu(menu === 'sort' ? null : 'sort')}
              aria-expanded={menu === 'sort'}
            >
              <span>{sortLabels[query.sort]}</span>
              <ChevronDown className="sort-chevron" size={15} />
              <ArrowDownWideNarrow className="sort-icon" size={17} />
            </button>
            {menu === 'sort' && (
              <div className="float-panel sort-menu">
                {(Object.keys(sortLabels) as ShopSort[]).map((sort) => (
                  <button
                    key={sort}
                    className="menu-item"
                    aria-pressed={query.sort === sort}
                    onClick={() => change({ sort })}
                  >
                    {sortLabels[sort]}
                    {sort === query.sort && <Check size={15} className="ml-auto" />}
                  </button>
                ))}
              </div>
            )}
            <i />
            <button
              className={cn('list-sort list-filter', !!count && 'text-primary')}
              aria-label={filterLabel}
              onClick={() => setMenu('filters')}
            >
              <SlidersHorizontal size={16} />
              <span>{filterLabel}</span>
            </button>
          </div>
        </div>
        {(anchor || area || !!count) && (
          <div className="flex items-center gap-2 text-xs pb-3">
            {anchor && (
              <button
                className="flex items-center gap-1 truncate bg-background px-2 py-1 rounded-md"
                onClick={clearAnchor}
              >
                <Flag size={12} />
                <span className="truncate">{anchor.label}</span>
                <X size={13} />
              </button>
            )}
            {area && <span>当前地图范围</span>}
            {query.filters.category && (
              <span className="truncate text-primary">{query.filters.category}</span>
            )}
            {(area || !!count) && (
              <button onClick={onReset} className="ml-auto text-primary-hover whitespace-nowrap">
                清空筛选
              </button>
            )}
          </div>
        )}
      </div>
      <div className="list-scroll scrollbar-none" ref={scroll}>
        {items.map(({ shop, distanceMeters }) => (
          <ShopCard
            key={shop.id}
            shop={shop}
            personal={personal?.get(shop.id)}
            distance={distanceMeters}
            origin={origin}
            active={shop.id === hoveredId}
            onOpen={() => onShopClick(shop)}
            onToggle={() => onFavorite(shop)}
            onHover={(active) => onHover(active ? shop.id : undefined)}
          />
        ))}
        {!items.length && (
          <div className="flex flex-col p-6 text-center items-center justify-center min-h-[75%]">
            <span className="rounded-full bg-primary-muted p-4 text-primary mb-3">
              {filtered ? <Search /> : icon}
            </span>
            <h2 className="font-bold">
              {filtered
                ? '没有找到匹配的店铺'
                : view === 'favorites'
                  ? '还没有收藏'
                  : view === 'visited'
                    ? '还没有探店足迹'
                    : '还没有店铺'}
            </h2>
            <p className="text-sm text-muted mt-2 mb-5">
              {filtered
                ? '换个关键词，或试试其他筛选条件'
                : view === 'favorites'
                  ? '点店名旁的爱心，把喜欢的店留在这里'
                  : view === 'visited'
                    ? '在店铺里标记「去过」或写一条点评'
                    : '点地图选址，记录第一家小店'}
            </p>
            <Button
              variant="secondary"
              onClick={filtered ? onReset : view === 'discover' ? onAdd : onExplore}
            >
              {filtered ? '重置搜索和筛选' : view === 'discover' ? '添加第一家店' : '去探索'}
            </Button>
          </div>
        )}
      </div>
      {menu === 'filters' && (
        <Filters query={query} categories={categories} onClose={() => setMenu(null)} onSubmit={change} />
      )}
    </>
  );
}
