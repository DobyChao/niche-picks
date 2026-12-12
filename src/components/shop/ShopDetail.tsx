'use client';

import { useState } from 'react';
import {
  ArrowLeft,
  Check,
  Clock3,
  Copy,
  Flag,
  Footprints,
  MapPin,
  Navigation,
  Map,
  Link2,
  Pencil,
  PenLine,
  Phone,
  Trash2,
  X,
} from 'lucide-react';
import {
  db,
  deleteReview,
  deleteShop,
  getOriginalReview,
  getOriginalShop,
  useLiveQuery,
  useMergedReviews,
} from '@/lib/db';
import { examples, isExample } from '@/lib/guide';
import { isLocated } from '@/lib/map-data';
import type { MergedShop, MergedReview } from '@/lib/types';
import type { PersonalPlace } from '@/lib/personal';
import { createAnchor, type SortAnchor } from '@/lib/shop-list-prefs';
import Button from '@/components/ui/Button';
import Modal from '@/components/ui/Modal';
import Badge from '@/components/ui/Badge';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import StarRating from '@/components/ui/StarRating';
import ReviewForm from '@/components/review/ReviewForm';
import { FavoriteButton, Rating, ShopPhoto } from './ShopCard';

function ReviewItem({
  review,
  onEdit,
  onRemove,
}: {
  review: MergedReview;
  onEdit: () => void;
  onRemove: () => void;
}) {
  const [showOriginal, setShowOriginal] = useState(false);
  const original = useLiveQuery(
    () => (review._syncBadge === 'synced' ? null : getOriginalReview(review.id)),
    [review.id, review._syncBadge],
  );
  const item = (showOriginal && original) || review;
  const canEdit = !isExample(review.id) && review._syncBadge !== 'pending';
  return (
    <article className="py-4 border-b last:border-0 border-border">
      <div className="flex gap-2 items-center">
        <b className="flex items-center justify-center w-8 h-8 shrink-0 rounded-full bg-[#f9eddb] text-[#92562d] text-sm">
          {(item.author || '匿名')[0]}
        </b>
        <div className="min-w-0 flex-1">
          <div className="text-sm font-semibold truncate">{item.author || '匿名'}</div>
          <div className="text-xs text-muted">
            {item.visitDate ? item.visitDate + ' 到访' : item.createdAt?.slice(0, 10)}
          </div>
        </div>
        <StarRating rating={item.rating} />
        <b className="text-sm">{item.rating.toFixed(1)}</b>
      </div>
      <p className="mt-3 mb-2 text-[15px] leading-7 text-[#393c38] whitespace-pre-wrap break-words">
        {item.content}
      </p>
      <div className="flex gap-1 flex-wrap items-center">
        {item.tags?.map((t, i) => (
          <Badge key={i} variant="muted">
            {t}
          </Badge>
        ))}
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-muted">
        {item.avgPrice != null && <span>¥{item.avgPrice}/人</span>}
        {review._syncBadge !== 'synced' && (
          <Badge variant="warning">{review._syncBadge === 'draft' ? '草稿' : '待审核'}</Badge>
        )}
        {original && (
          <button className="text-primary-hover" onClick={() => setShowOriginal(!showOriginal)}>
            {showOriginal ? '显示变更' : '显示原始'}
          </button>
        )}
        {canEdit && (
          <>
            <button className="ml-auto py-1 hover:text-primary" onClick={onEdit}>
              编辑点评
            </button>
            <button className="py-1 hover:text-red-600" onClick={onRemove}>
              删除点评
            </button>
          </>
        )}
      </div>
    </article>
  );
}

interface Props {
  shop: MergedShop;
  demoReviews: MergedReview[];
  personal?: PersonalPlace;
  onBack: () => void;
  onMap: () => void;
  onEdit: () => void;
  onFavorite: () => void;
  onVisit: () => void;
  onAnchor: (point: SortAnchor) => void;
  notify: (message: string) => void;
}

export default function ShopDetail({
  shop,
  demoReviews,
  personal,
  onBack,
  onMap,
  onEdit,
  onFavorite,
  onVisit,
  onAnchor,
  notify,
}: Props) {
  const local = useMergedReviews(shop.id);
  const [reviewForm, setReviewForm] = useState<MergedReview | 'new' | null>(null);
  const [showOriginal, setShowOriginal] = useState(false);
  const original = useLiveQuery(
    () => (shop._syncBadge === 'synced' ? null : getOriginalShop(shop.id)),
    [shop.id, shop._syncBadge],
  );
  const [remove, setRemove] = useState<'shop' | MergedReview | null>(null);
  const demo = isExample(shop.id);
  const reviews = demo
    ? [
        ...demoReviews.filter((r) => r.shopId === shop.id),
        ...examples.find((s) => s.shop.id === shop.id)!.reviews,
      ]
    : [...(local ?? [])];
  reviews.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  const info = (showOriginal && original) || shop;
  const visited = !!personal?.visited;
  const canEdit = !demo && shop._syncBadge !== 'pending';
  async function confirmDelete() {
    if (!remove) return;
    try {
      if (remove === 'shop') {
        await deleteShop(shop.id);
        onBack();
        notify('店铺已删除');
      } else {
        if (demo) await db.exampleReviews.delete(remove.id);
        else await deleteReview(remove.id);
        notify('点评已删除');
      }
    } catch {
      notify('未能删除，请稍后重试');
    } finally {
      setRemove(null);
    }
  }
  const copyLink = async () => {
    try {
      const url = new URL('/', location.origin);
      url.searchParams.set('shop', shop.id);
      await navigator.clipboard.writeText(url.href);
      notify('店铺链接已复制，同步成员可以打开');
    } catch {
      notify('请从浏览器地址栏复制链接');
    }
  };
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(info.address);
      notify('地址已复制');
    } catch {
      notify('请长按地址复制');
    }
  };
  return (
    <>
      <div className="flex items-center justify-between px-4 h-15 shrink-0 border-b border-border">
        <button className="flex items-center gap-1.5 text-sm font-semibold py-2" onClick={onBack}>
          <ArrowLeft size={17} />
          返回列表
        </button>
        <div className="flex gap-2 items-center">
          {!demo && shop._syncBadge === 'synced' && (
            <button className="round-tool" title="复制店铺链接" aria-label="复制店铺链接" onClick={copyLink}>
              <Link2 size={18} />
            </button>
          )}
          {canEdit && (
            <>
              <button className="round-tool" title="编辑店铺" aria-label="编辑店铺" onClick={onEdit}>
                <Pencil size={17} />
              </button>
              <button
                className="round-tool hover:text-red-600!"
                title="删除店铺"
                aria-label="删除店铺"
                onClick={() => setRemove('shop')}
              >
                <Trash2 size={17} />
              </button>
            </>
          )}
          {demo && <Badge variant="muted">虚构示例</Badge>}
          <FavoriteButton shop={shop} saved={!!personal?.favorite} onToggle={onFavorite} />
        </div>
      </div>
      <div className="list-scroll scrollbar-none px-[var(--gutter)]">
        <div className="my-5 flex items-center gap-4">
          <div className="size-24 rounded-2xl overflow-hidden shrink-0">
            <ShopPhoto shop={shop} photo={personal?.photo} />
          </div>
          <div className="min-w-0 flex-1 space-y-2">
            <h1 className="font-bold text-[22px] break-words leading-snug">{info.name}</h1>
            <Rating shop={{ ...shop, category: info.category }} />
            <div className="flex flex-wrap gap-1.5">
              {info.tags?.map((tag, i) => (
                <Badge key={i} variant="muted">
                  {tag}
                </Badge>
              ))}
            </div>
          </div>
        </div>
        {shop._syncBadge !== 'synced' && (
          <div className="p-3 rounded-xl bg-warning-muted flex items-center justify-between text-sm text-warning mb-3">
            {shop._syncBadge === 'draft' ? '本机草稿' : '已提交，正在等待审核'}
            {original && (
              <button onClick={() => setShowOriginal(!showOriginal)}>
                {showOriginal ? '显示变更' : '显示原始'}
              </button>
            )}
          </div>
        )}
        <div className="space-y-3 text-sm text-[#525750]">
          {info.address && (
            <div className="flex items-center gap-2">
              <MapPin size={16} />
              <span className="break-words min-w-0">{info.address}</span>
              <button className="p-1 text-muted ml-auto" onClick={copy} aria-label="复制地址">
                <Copy size={15} />
              </button>
            </div>
          )}
          {info.businessHours && (
            <p className="flex gap-2 items-center">
              <Clock3 size={16} />
              {info.businessHours}
            </p>
          )}
          {info.phone && (
            <a className="flex gap-2 items-center hover:text-primary" href={'tel:' + info.phone}>
              <Phone size={16} />
              {info.phone}
            </a>
          )}
        </div>
        <div className="flex items-center gap-2 mt-5 mb-5 flex-wrap">
          <Button
            size="sm"
            variant={visited ? 'primary' : 'secondary'}
            aria-pressed={visited}
            onClick={onVisit}
            className="h-10 flex-1 whitespace-nowrap text-sm"
          >
            {visited ? <Check size={16} /> : <Footprints size={16} />}
            {visited ? '已去过' : '去过'}
          </Button>
          {isLocated(info) && (
            <>
              <Button
                size="sm"
                variant="secondary"
                className="h-10 flex-1 whitespace-nowrap text-sm"
                onClick={() => onAnchor(createAnchor('shop', info.lng, info.lat, info.name, shop.id))}
              >
                <Flag size={15} />
                设为起点
              </Button>
              {demo ? (
                <Button
                  variant="secondary"
                  size="sm"
                  className="h-10 flex-1 whitespace-nowrap text-sm"
                  onClick={onMap}
                >
                  <Map size={15} />
                  看地图
                </Button>
              ) : (
                <a
                  className="flex-1 min-w-20 h-10 flex gap-1.5 justify-center items-center text-sm text-primary-hover bg-primary-muted font-semibold rounded-[10px]"
                  href={
                    'https://uri.amap.com/navigation?to=' +
                    info.lng +
                    ',' +
                    info.lat +
                    ',' +
                    encodeURIComponent(info.name) +
                    '&mode=walk&coordinate=gaode'
                  }
                  target="_blank"
                  rel="noreferrer"
                >
                  <Navigation size={15} />
                  导航
                </a>
              )}
            </>
          )}
        </div>
        <div className="pt-5 pb-1 border-t border-border flex items-center justify-between">
          <h2 className="font-bold text-lg">点评 ({reviews.length})</h2>
          <Button size="sm" className="rounded-full px-4 py-2 text-sm" onClick={() => setReviewForm('new')}>
            <PenLine size={15} />
            写点评
          </Button>
        </div>
        {!reviews.length && (
          <p className="text-sm text-muted text-center py-12">还没有点评，写下你的第一印象吧</p>
        )}
        {reviews.map((r) => (
          <ReviewItem key={r.id} review={r} onEdit={() => setReviewForm(r)} onRemove={() => setRemove(r)} />
        ))}
      </div>
      {reviewForm && (
        <Modal open maxWidth="md" label="点评" onClose={() => setReviewForm(null)}>
          <div className="flex items-center justify-between gap-3 px-6 py-4 border-b border-border">
            <h2 className="text-lg font-bold truncate">
              {reviewForm === 'new' ? '写点评' : '编辑点评'} · {shop.name}
            </h2>
            <button className="round-tool" aria-label="关闭" onClick={() => setReviewForm(null)}>
              <X size={19} />
            </button>
          </div>
          <ReviewForm
            shopId={shop.id}
            review={reviewForm === 'new' ? undefined : reviewForm}
            onSubmit={() => {
              setReviewForm(null);
              notify('点评已保存');
            }}
            onCancel={() => setReviewForm(null)}
          />
        </Modal>
      )}
      <ConfirmDialog
        open={!!remove}
        title={remove === 'shop' ? '删除店铺' : '删除点评'}
        message={
          remove === 'shop'
            ? shop._syncBadge === 'draft' && !original
              ? '确认删除「' + shop.name + '」及关联的本机点评和封面吗？'
              : '确认删除「' + shop.name + '」吗？提交前可在同步管理中回退。'
            : '确定要删除这条点评吗？'
        }
        confirmText="删除"
        variant="danger"
        onConfirm={confirmDelete}
        onCancel={() => setRemove(null)}
      />
    </>
  );
}
