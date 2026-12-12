'use client';

import { useEffect, useRef, useState } from 'react';
import { Camera, MapPin, X } from 'lucide-react';
import { addShop, db, updateShop } from '@/lib/db';
import { searchPois } from '@/lib/amap';
import type { MergedShop } from '@/lib/types';
import type { Place } from '@/lib/map-data';
import { savePersonal } from '@/lib/personal';
import Input from '@/components/ui/Input';
import Button from '@/components/ui/Button';
import Toast from '@/components/ui/Toast';

export interface ShopDraft {
  name: string;
  address: string;
  category: string;
  phone: string;
  businessHours: string;
  tags: string;
  lng: string;
  lat: string;
  amapPoiId: string;
  photo?: Blob | null;
}

export function makeDraft(shop?: MergedShop | Place, photo?: Blob): ShopDraft {
  return {
    name: shop?.name ?? '',
    address: shop?.address ?? '',
    category: shop?.category ?? '',
    phone: shop?.phone ?? '',
    businessHours: shop && 'businessHours' in shop ? (shop.businessHours ?? '') : '',
    tags: shop && 'tags' in shop ? (shop.tags?.join(', ') ?? '') : '',
    lng: shop?.lng?.toFixed(6) ?? '',
    lat: shop?.lat?.toFixed(6) ?? '',
    amapPoiId: shop?.amapPoiId ?? '',
    photo,
  };
}

async function coverPhoto(file: File) {
  const image = await createImageBitmap(file);
  const canvas = document.createElement('canvas');
  const ratio = Math.min(1, 1200 / Math.max(image.width, image.height));
  canvas.width = Math.round(image.width * ratio);
  canvas.height = Math.round(image.height * ratio);
  canvas.getContext('2d')!.drawImage(image, 0, 0, canvas.width, canvas.height);
  image.close();
  return new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject()), 'image/webp', 0.88),
  );
}

export default function ShopForm({
  shop,
  draft,
  onSubmit,
  onCancel,
  onRepickLocation,
  city,
}: {
  shop?: MergedShop;
  draft: ShopDraft;
  onSubmit: (data: ShopDraft) => void;
  onCancel: () => void;
  onRepickLocation: (draft: ShopDraft) => void;
  city: string;
}) {
  const [fields, setFields] = useState(draft);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [focus, setFocus] = useState(false);
  const [suggestions, setSuggestions] = useState<Place[]>([]);
  const preview = useRef<HTMLLabelElement>(null);
  const { name, lng, lat, photo } = fields;
  useEffect(() => {
    if (!focus) return;
    let current = true;
    const timer = setTimeout(async () => {
      const places = await searchPois(
        name.trim(),
        lng && lat ? { lng: +lng, lat: +lat } : undefined,
        city,
        2000,
      ).catch(() => []);
      if (current) setSuggestions(places);
    }, 350);
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [name, lng, lat, focus, city]);
  useEffect(() => {
    if (!preview.current) return;
    const url = photo && URL.createObjectURL(photo);
    preview.current.style.backgroundImage = url ? 'url(' + url + ')' : '';
    return () => {
      if (url) URL.revokeObjectURL(url);
    };
  }, [photo]);

  function input(key: Exclude<keyof ShopDraft, 'photo'>) {
    return {
      value: fields[key],
      onChange: (e: React.ChangeEvent<HTMLInputElement>) => {
        setFields((prev) => ({ ...prev, [key]: e.target.value }));
        setError('');
      },
    };
  }
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return setError('请填写店铺名称');
    if (!!lng !== !!lat) return setError('请同时填写经纬度，或留空稍后再选位置');
    if (Math.abs(+lng) > 180 || Math.abs(+lat) > 90)
      return setError('经度应在 -180 到 180 之间，纬度应在 -90 到 90 之间');
    setBusy(true);
    try {
      const data = {
        name: name.trim(),
        address: fields.address.trim(),
        category: fields.category.trim(),
        phone: fields.phone.trim(),
        businessHours: fields.businessHours.trim(),
        amapPoiId: fields.amapPoiId,
        lng: lng ? +lng : null,
        lat: lat ? +lat : null,
        tags: [
          ...new Set(
            fields.tags
              .split(/[,，、]/)
              .map((t) => t.trim())
              .filter(Boolean),
          ),
        ].slice(0, 20),
      };
      await db.transaction(
        'rw',
        [db.localShops, db.localReviews, db.shopChanges, db.reviewChanges, db.personal],
        async () => {
          const id = shop ? shop.id : await addShop(data);
          if (shop) await updateShop(shop.id, data);
          if (photo !== undefined) await savePersonal(id, { photo: photo ?? undefined });
        },
      );
      onSubmit(fields);
    } catch {
      setBusy(false);
      setError('未能保存，请检查浏览器存储空间后重试');
    }
  }

  return (
    <form onSubmit={submit}>
      <div className="px-5 sm:px-6 py-5 space-y-4">
        <div className="flex items-end gap-4">
          <div
            className="relative min-w-0 flex-1"
            onBlur={(e) => {
              if (!e.currentTarget.contains(e.relatedTarget)) setFocus(false);
            }}
          >
            <Input
              id="shop-name"
              label="店铺名称 *"
              required
              autoFocus
              autoComplete="off"
              placeholder="输入店名"
              maxLength={80}
              onFocus={() => setFocus(true)}
              {...input('name')}
            />
            {focus && !!suggestions.length && (
              <div className="float-panel absolute top-full mt-1 z-30 max-h-52 overflow-auto left-0 right-0">
                {suggestions.map((p, i) => (
                  <button
                    type="button"
                    key={i}
                    className="menu-item block!"
                    onClick={() => {
                      setFields({
                        ...fields,
                        ...makeDraft(p),
                        tags: fields.tags,
                        businessHours: fields.businessHours,
                        photo,
                      });
                      setFocus(false);
                      setSuggestions([]);
                    }}
                  >
                    <span className="truncate block">{p.name}</span>
                    <span className="text-xs text-muted block truncate">{p.address}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
          <div className="relative">
            <label
              ref={preview}
              className="bg-background bg-cover bg-center cursor-pointer w-18 h-17 rounded-xl text-muted text-[11px] gap-1 flex flex-col items-center justify-center border border-dashed border-border focus-within:ring-2 ring-primary/40"
            >
              {!photo && (
                <>
                  <Camera size={19} />
                  本机封面
                </>
              )}
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                aria-label="上传本机封面"
                className="sr-only"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  e.target.value = '';
                  setBusy(true);
                  try {
                    const blob = await coverPhoto(file);
                    setFields((prev) => ({ ...prev, photo: blob }));
                    setError('');
                  } catch {
                    setError('图片读取失败，请换一张 JPG、PNG 或 WebP 图片');
                  } finally {
                    setBusy(false);
                  }
                }}
              />
            </label>
            {photo && (
              <button
                type="button"
                aria-label="移除照片"
                onClick={() => setFields({ ...fields, photo: null })}
                className="absolute -top-2 -right-2 rounded-full bg-foreground text-white p-1"
              >
                <X size={13} />
              </button>
            )}
          </div>
        </div>
        <div className="relative">
          <Input
            id="shop-address"
            label="地址"
            placeholder="输入地址，或在地图上选点"
            maxLength={200}
            {...input('address')}
          />
          <button
            type="button"
            onClick={() => onRepickLocation(fields)}
            disabled={busy}
            className="absolute right-0 top-0 text-[13px] font-semibold text-primary-hover flex gap-1 items-center"
          >
            <MapPin size={15} />
            {shop ? '从地图重新选取位置' : '地图选点'}
          </button>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Input id="shop-lng" label="经度" type="number" step="any" placeholder="选填" {...input('lng')} />
          <Input id="shop-lat" label="纬度" type="number" step="any" placeholder="选填" {...input('lat')} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Input
            id="shop-category"
            label="分类"
            placeholder="例如 咖啡"
            maxLength={40}
            list="shop-kinds"
            {...input('category')}
          />
          <datalist id="shop-kinds">
            {['美食', '咖啡', '甜品', '酒吧', '茶馆', '书店', '花店', '唱片店'].map((c) => (
              <option key={c}>{c}</option>
            ))}
          </datalist>
          <Input
            id="shop-hours"
            label="营业时间"
            placeholder="09:00–22:00"
            maxLength={80}
            {...input('businessHours')}
          />
        </div>
        <Input
          id="shop-tags"
          label="标签"
          placeholder="安静，适合办公，宠物友好"
          hint="多个标签用逗号分隔"
          {...input('tags')}
        />
        <Input
          id="shop-phone"
          label="电话"
          type="tel"
          maxLength={40}
          placeholder="联系电话"
          {...input('phone')}
        />
        {error && <Toast variant="error">{error}</Toast>}
      </div>
      <div className="flex gap-3 px-6 pt-3 pb-5 sticky bottom-0 bg-white border-t border-border">
        <Button variant="secondary" onClick={onCancel}>
          取消
        </Button>
        <Button type="submit" disabled={busy} className="flex-1">
          {busy ? '处理中…' : shop ? '更新店铺' : '添加店铺'}
        </Button>
      </div>
    </form>
  );
}
