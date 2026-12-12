import type { PersonalPlace } from '@/lib/personal';
import Dexie, { type Table } from 'dexie';
import { useLiveQuery } from 'dexie-react-hooks';
import type {
  ServerShop,
  ServerReview,
  ShopChange,
  ReviewChange,
  MergedShop,
  MergedReview,
  ChangeStatus,
} from '@/lib/types';
import { v4 as uuidv4 } from 'uuid';

class LocalDB extends Dexie {
  localShops!: Table<ServerShop, string>;
  localReviews!: Table<ServerReview, string>;
  shopChanges!: Table<ShopChange, string>;
  reviewChanges!: Table<ReviewChange, string>;
  personal!: Table<PersonalPlace, string>;

  constructor() {
    super('XiaozhongReviewDB_v2');
    this.version(1).stores({
      localShops: 'id, category, isDeleted',
      localReviews: 'id, shopId, visitDate, isDeleted',
      shopChanges: 'id, status, syncId',
      reviewChanges: 'id, shopId, status, syncId',
    });
    this.version(2).stores({
      personal: 'id',
      // Keep the v2 store intact for existing installations. It is no longer read or written.
      exampleReviews: 'id, shopId',
    });
  }
}

export const db = new LocalDB();

// ─── 合并读取（桶 B 优先，桶 A 兜底） ──────────────────────────────────────────

function merge<T extends ServerShop | ServerReview>(
  base: T[],
  changes: (T & { status: ChangeStatus; syncId: string | null })[],
) {
  const result = new Map<string, T & { _syncBadge: 'synced' | ChangeStatus; _syncId: string | null }>();
  for (const item of base) {
    if (!item.isDeleted) result.set(item.id, { ...item, _syncBadge: 'synced', _syncId: null });
  }
  for (const change of changes) {
    if (change.isDeleted) result.delete(change.id);
    else result.set(change.id, { ...change, _syncBadge: change.status, _syncId: change.syncId });
  }
  return Array.from(result.values());
}

export async function getMergedReviews(shopId?: string): Promise<MergedReview[]> {
  const [bases, changes] = await Promise.all([
    shopId ? db.localReviews.where('shopId').equals(shopId).toArray() : db.localReviews.toArray(),
    shopId ? db.reviewChanges.where('shopId').equals(shopId).toArray() : db.reviewChanges.toArray(),
  ]);
  return merge<ServerReview>(bases, changes);
}

export async function getMergedShops(): Promise<MergedShop[]> {
  const [bases, changes, reviews] = await Promise.all([
    db.localShops.toArray(),
    db.shopChanges.toArray(),
    getMergedReviews(),
  ]);
  const totals = new Map<string, { rating: number; count: number; price: number; prices: number }>();
  for (const review of reviews) {
    const stat = totals.get(review.shopId) ?? { rating: 0, count: 0, price: 0, prices: 0 };
    stat.count++;
    stat.rating += review.rating;
    if (review.avgPrice != null) {
      stat.price += review.avgPrice;
      stat.prices++;
    }
    totals.set(review.shopId, stat);
  }
  return merge<ServerShop>(bases, changes).map((shop) => {
    const stat = totals.get(shop.id);
    return {
      ...shop,
      // Early offline drafts sometimes omitted optional text fields.
      address: shop.address ?? '',
      category: shop.category ?? '',
      tags: shop.tags ?? [],
      reviewCount: stat?.count ?? 0,
      avgRating: stat ? stat.rating / stat.count : undefined,
      avgPrice: stat?.prices ? stat.price / stat.prices : undefined,
    };
  });
}

// ─── Shop helpers ──────────────────────────────────────────────────────────────

export async function addShop(
  data: Omit<ServerShop, 'id' | 'isDeleted' | 'createdAt' | 'updatedAt'>,
): Promise<string> {
  const id = uuidv4();
  const now = new Date().toISOString();
  await db.shopChanges.put({
    ...data,
    id,
    isDeleted: false,
    createdAt: now,
    updatedAt: now,
    status: 'draft',
    syncId: null,
  });
  return id;
}

export async function updateShop(id: string, data: Partial<ServerShop>): Promise<void> {
  await db.transaction('rw', [db.shopChanges, db.localShops], async () => {
    const change = await db.shopChanges.get(id);
    if (change?.status === 'pending') throw new Error('店铺正在审核中');
    const current = change ?? (await db.localShops.get(id));
    if (!current) throw new Error('找不到店铺');
    await db.shopChanges.put({
      ...current,
      ...data,
      id,
      updatedAt: new Date().toISOString(),
      status: 'draft',
      syncId: null,
    });
  });
}

// Removing a never-published shop also discards its dependent drafts and device-only cover.
async function discardLocalShop(id: string) {
  await db.reviewChanges
    .where('shopId')
    .equals(id)
    .and((r) => r.status === 'draft')
    .delete();
  await db.personal.delete(id);
  await db.shopChanges.delete(id);
}

export async function deleteShop(id: string): Promise<void> {
  await db.transaction('rw', [db.localShops, db.shopChanges, db.reviewChanges, db.personal], async () => {
    const change = await db.shopChanges.get(id);
    if (change?.status === 'pending') throw new Error('店铺正在审核中');
    if (!(await db.localShops.get(id))) {
      await discardLocalShop(id);
      return;
    }
    await updateShop(id, { isDeleted: true });
  });
}

// ─── Review helpers ────────────────────────────────────────────────────────────

export async function addReview(
  data: Omit<ServerReview, 'id' | 'isDeleted' | 'createdAt' | 'updatedAt'>,
): Promise<string> {
  const id = uuidv4();
  const now = new Date().toISOString();
  await db.reviewChanges.put({
    ...data,
    id,
    isDeleted: false,
    createdAt: now,
    updatedAt: now,
    status: 'draft',
    syncId: null,
  });
  return id;
}

export async function updateReview(id: string, data: Partial<ServerReview>): Promise<void> {
  await db.transaction('rw', [db.reviewChanges, db.localReviews], async () => {
    const change = await db.reviewChanges.get(id);
    if (change?.status === 'pending') throw new Error('点评正在审核中');
    const current = change ?? (await db.localReviews.get(id));
    if (!current) throw new Error('找不到点评');
    await db.reviewChanges.put({
      ...current,
      ...data,
      id,
      updatedAt: new Date().toISOString(),
      status: 'draft',
      syncId: null,
    });
  });
}

export async function deleteReview(id: string): Promise<void> {
  await db.transaction('rw', [db.reviewChanges, db.localReviews], async () => {
    if (await db.localReviews.get(id)) await updateReview(id, { isDeleted: true });
    else if ((await db.reviewChanges.get(id))?.status === 'draft') await db.reviewChanges.delete(id);
  });
}

// ─── 桶 A 原始数据读取 ──────────────────────────────────────────────────────────

export async function getOriginalShop(id: string): Promise<ServerShop | null> {
  return (await db.localShops.get(id)) ?? null;
}

export async function getOriginalReview(id: string): Promise<ServerReview | null> {
  return (await db.localReviews.get(id)) ?? null;
}

// ─── 变更列表与回退 ────────────────────────────────────────────────────────────

export interface ChangeEntry {
  id: string;
  entity: 'shop' | 'review';
  name: string;
  action: 'create' | 'update' | 'delete';
  status: ChangeStatus;
  updatedAt: string;
  shopId?: string;
  shopName?: string;
}

export async function getAllChanges(): Promise<ChangeEntry[]> {
  const [shopChanges, reviewChanges] = await Promise.all([
    db.shopChanges.toArray(),
    db.reviewChanges.toArray(),
  ]);

  const [shopBases, reviewBases] = await Promise.all([
    db.localShops.bulkGet([
      ...new Set([...shopChanges.map((s) => s.id), ...reviewChanges.map((r) => r.shopId)]),
    ]),
    db.localReviews.bulkGet(reviewChanges.map((r) => r.id)),
  ]);
  const shopNameMap = new Map(shopBases.flatMap((s) => (s ? [[s.id, s.name] as const] : [])));
  const existingReviews = new Set(reviewBases.flatMap((r) => (r ? [r.id] : [])));
  const entries: ChangeEntry[] = [];

  for (const c of shopChanges) {
    const existsInBase = shopNameMap.has(c.id);
    const name = c.name || '(未命名店铺)';
    shopNameMap.set(c.id, name);
    entries.push({
      id: c.id,
      entity: 'shop',
      name,
      action: c.isDeleted ? 'delete' : existsInBase ? 'update' : 'create',
      status: c.status,
      updatedAt: c.updatedAt,
    });
  }

  for (const c of reviewChanges) {
    const existsInBase = existingReviews.has(c.id);
    const shopName = shopNameMap.get(c.shopId);
    entries.push({
      id: c.id,
      entity: 'review',
      name: c.content ? (c.content.length > 20 ? c.content.slice(0, 20) + '...' : c.content) : '(点评)',
      action: c.isDeleted ? 'delete' : existsInBase ? 'update' : 'create',
      status: c.status,
      updatedAt: c.updatedAt,
      shopId: c.shopId,
      shopName,
    });
  }

  return entries.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export async function revertChange(entity: 'shop' | 'review', id: string): Promise<void> {
  await db.transaction('rw', [db.localShops, db.shopChanges, db.reviewChanges, db.personal], async () => {
    if (entity === 'shop') {
      if ((await db.shopChanges.get(id))?.status !== 'draft') return;
      if (await db.localShops.get(id)) await db.shopChanges.delete(id);
      else await discardLocalShop(id);
    } else if ((await db.reviewChanges.get(id))?.status === 'draft') {
      await db.reviewChanges.delete(id);
    }
  });
}

// ─── 响应式 hooks ──────────────────────────────────────────────────────────────

export function useMergedShops() {
  return useLiveQuery(getMergedShops, []);
}

export function useMergedReviews(shopId?: string) {
  return useLiveQuery(() => getMergedReviews(shopId), [shopId]);
}

export function useAllChanges() {
  return useLiveQuery(() => getAllChanges(), []);
}

// ─── Re-exports ────────────────────────────────────────────────────────────────

export { useLiveQuery };
