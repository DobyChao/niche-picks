import type { MergedShop } from '@/lib/types';
import {
  applyShopListQuery,
  type ShopListFilters,
  type ShopSort,
  type SortAnchor,
  DEFAULT_FILTERS,
} from './shop-list-prefs';
import { GUIDE_CENTER, isExample, quickCategory, type View } from './guide';
import type { PersonalPlace } from './personal';

export interface Query {
  text: string;
  group: string;
  sort: ShopSort;
  filters: ShopListFilters;
  score: number;
  price: number;
}

export const initialQuery: Query = {
  text: '',
  group: '',
  sort: 'updated',
  filters: DEFAULT_FILTERS,
  score: 0,
  price: 0,
};
export const defaultAnchor: SortAnchor = {
  ...GUIDE_CENTER,
  source: 'map_center',
  label: '上海市中心',
  updatedAt: '',
};

export function discover(
  shops: MergedShop[],
  personal: Map<string, PersonalPlace> | undefined,
  view: View,
  query: Query,
  anchor: SortAnchor | null,
  area: string[] | null,
) {
  const inArea = area && new Set(area);
  const { group, sort, filters, score, price, text } = query;
  const available = shops.filter((shop) => {
    if (inArea && !inArea.has(shop.id)) return false;
    if (filters.syncBadge && isExample(shop.id)) return false;
    if (view === 'favorites' && !personal?.get(shop.id)?.favorite) return false;
    if (view === 'visited' && !personal?.get(shop.id)?.visited) return false;
    if (group && quickCategory(shop) !== group) return false;
    if (score && (shop.avgRating ?? -1) < score) return false;
    if (price && (shop.avgPrice == null || shop.avgPrice > price)) return false;
    return true;
  });
  const items = applyShopListQuery(available, text, sort, filters, anchor);
  if (view !== 'discover' && sort === 'updated') {
    const field = view === 'favorites' ? 'favorite' : 'visited';
    const time = (shop: MergedShop) => personal?.get(shop.id)?.[field] || '';
    items.sort((a, b) => time(b.shop).localeCompare(time(a.shop)));
  }
  return items;
}
