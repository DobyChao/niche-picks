import { db } from '@/lib/db';
import type { ServerShop, ServerReview, PendingSync } from '@/lib/types';
import { bearerAuthHeaders, getSavedSyncIdentity } from '@/lib/sync/auth';

export type AutoPullResult =
  | { status: 'skipped'; reason: 'no-identity' | 'throttled' }
  | { status: 'success'; shopCount: number; reviewCount: number }
  | { status: 'error'; error: string };

export async function pullRemoteData(userToken: string) {
  const res = await fetch('/api/sync/pull?since=1970-01-01T00:00:00Z', {
    headers: bearerAuthHeaders(userToken),
  });

  const data = await res.json().catch(() => ({}));

  if (!res.ok || data?.ok === false) {
    throw new Error(data?.error || `拉取失败 (HTTP ${res.status})`);
  }

  if (!Array.isArray(data?.shops) || !Array.isArray(data?.reviews) || !Array.isArray(data?.syncStatuses)) {
    throw new Error('同步数据不完整，本机数据未更改');
  }
  const {
    shops,
    reviews,
    syncStatuses,
  }: {
    shops: ServerShop[];
    reviews: ServerReview[];
    syncStatuses: Pick<PendingSync, 'syncId' | 'status'>[];
  } = data;
  const list = (value: unknown): string[] => {
    const parsed = typeof value === 'string' ? JSON.parse(value) : value;
    return Array.isArray(parsed) ? parsed : [];
  };
  const resolved = syncStatuses
    .filter((s) => s.status === 'approved' || s.status === 'rejected')
    .map((s) => s.syncId);
  // Update the shared clone and resolve only acknowledged changes in one transaction.
  await db.transaction('rw', [db.localShops, db.localReviews, db.shopChanges, db.reviewChanges], async () => {
    await db.localShops.clear();
    await db.localReviews.clear();
    await db.localShops.bulkPut(
      shops.map((s) => ({ ...s, tags: list(s.tags), photos: list(s.photos), isDeleted: !!s.isDeleted })),
    );
    await db.localReviews.bulkPut(
      reviews.map((r) => ({ ...r, tags: list(r.tags), isDeleted: !!r.isDeleted })),
    );
    if (resolved.length) {
      await db.shopChanges
        .where('syncId')
        .anyOf(resolved)
        .and((c) => c.status === 'pending')
        .delete();
      await db.reviewChanges
        .where('syncId')
        .anyOf(resolved)
        .and((c) => c.status === 'pending')
        .delete();
    }
  });

  return { success: true, shopCount: shops.length, reviewCount: reviews.length };
}

const AUTO_PULL_THROTTLE_MS = 10_000;
let lastAutoPullAt = 0;

export async function autoPullIfReady(force = false): Promise<AutoPullResult> {
  if (typeof window === 'undefined') {
    return { status: 'skipped', reason: 'no-identity' };
  }

  const { token } = getSavedSyncIdentity();
  if (!token) {
    return { status: 'skipped', reason: 'no-identity' };
  }

  if (!force && Date.now() - lastAutoPullAt < AUTO_PULL_THROTTLE_MS) {
    return { status: 'skipped', reason: 'throttled' };
  }

  try {
    const result = await pullRemoteData(token);
    lastAutoPullAt = Date.now();
    return {
      status: 'success',
      shopCount: result.shopCount,
      reviewCount: result.reviewCount,
    };
  } catch (error) {
    return {
      status: 'error',
      error: error instanceof Error ? error.message : '未知错误',
    };
  }
}
