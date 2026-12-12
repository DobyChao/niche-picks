'use client';

import Image from 'next/image';
import { useEffect, useRef } from 'react';
import { Check, Heart, MapPin, Star, Store } from 'lucide-react';
import type { MergedShop } from '@/lib/types';
import { formatDistance } from '@/lib/geo';
import { getArt, isExample } from '@/lib/guide';
import type { PersonalPlace } from '@/lib/personal';

export function ShopPhoto({ shop, photo }: { shop: MergedShop; photo?: Blob }) {
  const image = useRef<HTMLImageElement>(null);
  useEffect(() => {
    if (!photo || !image.current) return;
    const src = URL.createObjectURL(photo);
    image.current.src = src;
    return () => URL.revokeObjectURL(src);
  }, [photo]);
  const art = getArt(shop);
  if (photo) {
    // Local object URLs do not need the image optimizer.
    // eslint-disable-next-line @next/next/no-img-element
    return <img ref={image} alt="店铺封面" className="object-cover w-full h-full" />;
  }
  if (isExample(shop.id))
    return (
      <Image
        loading="eager"
        unoptimized
        src={'/guide/' + art + '.webp'}
        width={356}
        height={356}
        alt=""
        className="object-cover w-full h-full"
      />
    );
  return (
    <span className="flex items-center justify-center h-full bg-[#f9f4ed] text-[#bba180]">
      {art ? (
        <Image
          unoptimized
          src={'/guide/' + art + '-pin.webp'}
          width={100}
          height={100}
          className="w-[62%] h-[62%] object-contain"
          alt=""
        />
      ) : (
        <Store size={40} strokeWidth={1.6} />
      )}
    </span>
  );
}

export function Rating({ shop }: { shop: MergedShop }) {
  return (
    <span className="shop-rating">
      {shop.avgRating != null ? (
        <strong>
          <Star size={16} fill="currentColor" strokeWidth={1.8} />
          {shop.avgRating.toFixed(1)}
        </strong>
      ) : (
        <span>暂无评分</span>
      )}
      {shop.avgPrice != null && <span>¥{Math.round(shop.avgPrice)}/人</span>}
      {shop.category && <span className="truncate">{shop.category}</span>}
    </span>
  );
}

export function FavoriteButton({
  shop,
  saved,
  onToggle,
}: {
  shop: MergedShop;
  saved: boolean;
  onToggle: () => void;
}) {
  return (
    <button
      className="heart-btn"
      aria-label={(saved ? '取消收藏' : '收藏') + ' ' + shop.name}
      aria-pressed={saved}
      onClick={onToggle}
    >
      <Heart size={21} strokeWidth={1.9} fill={saved ? 'currentColor' : 'none'} />
    </button>
  );
}

export default function ShopCard({
  shop,
  distance,
  origin,
  personal,
  active,
  onOpen,
  onToggle,
  onHover,
}: {
  shop: MergedShop;
  distance: number | null;
  origin?: string;
  personal?: PersonalPlace;
  active: boolean;
  onOpen: () => void;
  onToggle: () => void;
  onHover: (hover: boolean) => void;
}) {
  return (
    <article
      className={'shop-row' + (active ? ' is-active' : '')}
      onMouseEnter={() => onHover(true)}
      onMouseLeave={() => onHover(false)}
    >
      <button
        className="shop-button"
        onClick={onOpen}
        onFocus={() => onHover(true)}
        onBlur={() => onHover(false)}
        aria-label={shop.name}
        aria-describedby={'shop-info-' + shop.id}
      >
        <span className="shop-thumb">
          <ShopPhoto shop={shop} photo={personal?.photo} />
        </span>
        <span className="shop-content" id={'shop-info-' + shop.id}>
          <span className="shop-title truncate">{shop.name}</span>
          <Rating shop={shop} />
          <span className="shop-location">
            <MapPin size={14} strokeWidth={2} />
            {distance != null && (
              <span className="shrink-0" title={'距' + origin}>
                {formatDistance(distance)}
              </span>
            )}
            {distance != null && shop.address && <i />}
            <span className="truncate">{shop.address || (distance == null ? '暂未填写地址' : '')}</span>
          </span>
          {(personal?.visited || shop.tags?.length > 0 || shop._syncBadge !== 'synced') && (
            <span className="shop-tags">
              {!!personal?.visited && (
                <span className="visited-tag">
                  <Check size={12} />
                  去过
                </span>
              )}
              {shop._syncBadge !== 'synced' && (
                <span className="draft-tag">{shop._syncBadge === 'draft' ? '草稿' : '待审核'}</span>
              )}
              {shop.tags?.slice(0, 3).map((tag, i) => (
                <span key={i}>{tag}</span>
              ))}
            </span>
          )}
        </span>
      </button>
      <FavoriteButton shop={shop} saved={!!personal?.favorite} onToggle={onToggle} />
    </article>
  );
}
