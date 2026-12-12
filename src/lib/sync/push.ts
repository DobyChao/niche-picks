import { db } from '@/lib/db';
import { bearerAuthHeaders, validateSyncToken } from '@/lib/sync/auth';
import { pullRemoteData } from '@/lib/sync/pull';
import type { ChangeLogItem, ReviewChange, ShopChange } from '@/lib/types';

function snapshotOf(change: ShopChange | ReviewChange) {
  const snapshot: Partial<typeof change> = { ...change };
  delete snapshot.syncId;
  delete snapshot.status;
  return snapshot;
}

export async function pushLocalChanges(userToken: string, authorName: string) {
  const draftShopChanges = await db.shopChanges.where('status').equals('draft').toArray();
  const draftReviewChanges = await db.reviewChanges.where('status').equals('draft').toArray();

  if (draftShopChanges.length === 0 && draftReviewChanges.length === 0) {
    await validateSyncToken(userToken);
    return { success: true, message: '没有需要同步的变更' };
  }

  const [shops, reviews] = await Promise.all([
    db.localShops.bulkGet(draftShopChanges.map((c) => c.id)),
    db.localReviews.bulkGet(draftReviewChanges.map((c) => c.id)),
  ]);
  const changes: ChangeLogItem[] = [];
  const now = new Date().toISOString();

  for (const [index, c] of draftShopChanges.entries()) {
    const snapshot = snapshotOf(c);
    const existsInBase = shops[index];
    changes.push({
      entity: 'shop',
      entityId: c.id,
      action: c.isDeleted ? 'delete' : existsInBase ? 'update' : 'create',
      snapshot,
      timestamp: now,
    });
  }

  for (const [index, c] of draftReviewChanges.entries()) {
    const snapshot = snapshotOf(c);
    const existsInBase = reviews[index];
    changes.push({
      entity: 'review',
      entityId: c.id,
      action: c.isDeleted ? 'delete' : existsInBase ? 'update' : 'create',
      snapshot,
      timestamp: now,
    });
  }

  const res = await fetch('/api/sync/push', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...bearerAuthHeaders(userToken) },
    body: JSON.stringify({ authorName, changes }),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || `同步失败 (HTTP ${res.status})`);
  }

  const { syncId, autoApproved } = await res.json();

  if (!syncId) throw new Error('服务器未确认推送，草稿已保留');

  await db.transaction('rw', [db.shopChanges, db.reviewChanges], async () => {
    // An edit made while the request was in flight must stay a draft.
    const sameRevision = (sent: (ShopChange | ReviewChange)[]) => {
      const revision = new Map(sent.map((c) => [c.id, c.updatedAt]));
      return (c: ShopChange | ReviewChange) => revision.has(c.id) && revision.get(c.id) === c.updatedAt;
    };
    await db.shopChanges
      .where('status')
      .equals('draft')
      .and(sameRevision(draftShopChanges))
      .modify({ status: 'pending', syncId });
    await db.reviewChanges
      .where('status')
      .equals('draft')
      .and(sameRevision(draftReviewChanges))
      .modify({ status: 'pending', syncId });
  });

  if (autoApproved) {
    try {
      await pullRemoteData(userToken);
    } catch {
      return { success: true, syncId, count: changes.length, autoApproved: true, refreshFailed: true };
    }
  }

  return { success: true, syncId, count: changes.length, autoApproved: !!autoApproved };
}
