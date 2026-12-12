'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import {
  ArrowUpFromLine,
  Check,
  ChevronDown,
  Cloud,
  Compass,
  Footprints,
  Heart,
  MapPin,
  MessageSquareText,
  Plus,
  RefreshCw,
  Settings2,
  ShieldCheck,
  UserRound,
  Users,
} from 'lucide-react';
import { cn } from '@/lib/cn';
import type { View } from '@/lib/guide';
import CityPicker from '@/components/map/CityPicker';

const views = [
  { id: 'discover', label: '探索地图', Icon: Compass },
  { id: 'favorites', label: '我的收藏', Icon: Heart },
  { id: 'visited', label: '探店足迹', Icon: Footprints },
] as const;

const pages = [
  { href: '/identity', label: '同步身份', Icon: UserRound },
  { href: '/friends', label: '友情链接', Icon: Users },
  { href: '/feedback', label: '意见箱', Icon: MessageSquareText },
  { href: '/admin', label: '管理后台', Icon: ShieldCheck },
];

export interface City {
  name: string;
  auto: boolean;
}

interface HomeProps {
  view: View;
  onView: (view: View) => void;
  onAdd: () => void;
  examples: boolean;
  onExamples: () => void;
  city: City;
  onCity: (name?: string, center?: [number, number]) => void;
  drafts: number;
  busy: 'refresh' | 'push' | null;
  sync: (action: 'refresh' | 'push') => void;
}

export function SecondaryHeader() {
  return usePathname() === '/' ? null : <NavHeader />;
}

export default function NavHeader({ home }: { home?: HomeProps }) {
  const [menu, setMenu] = useState<'city' | 'profile' | null>(null);
  const header = useRef<HTMLElement>(null);
  const pathname = usePathname();
  useEffect(() => {
    if (!menu) return;
    const outside = (event: PointerEvent) => {
      if (!header.current?.querySelector('[data-menu="' + menu + '"]')?.contains(event.target as Node))
        setMenu(null);
    };
    const key = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMenu(null);
    };
    document.addEventListener('pointerdown', outside);
    document.addEventListener('keydown', key);
    return () => {
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('keydown', key);
    };
  }, [menu]);

  function navItems() {
    return views.map(({ id, label, Icon }) => {
      const active = home?.view === id;
      return (
        <Link
          key={id}
          href={id === 'discover' ? '/' : '/?view=' + id}
          aria-current={active ? 'page' : undefined}
          className={cn('nav-view', active && 'active')}
          aria-label={label}
          title={label}
          onClick={(event) => {
            setMenu(null);
            if (home && !event.metaKey && !event.ctrlKey) {
              event.preventDefault();
              home.onView(id);
            }
          }}
        >
          <Icon size={19} strokeWidth={active ? 2.4 : 2} />
          <span>{label}</span>
        </Link>
      );
    });
  }

  return (
    <header ref={header} className="app-header">
      <div className="flex items-center">
        <Link
          href="/"
          className="brand"
          aria-label="小众点评首页"
          onClick={(e) => {
            if (home && !e.metaKey && !e.ctrlKey) {
              e.preventDefault();
              home.onView('discover');
            }
          }}
        >
          <Image src="/guide/mark.webp" width={34} height={42} priority unoptimized alt="" />
          <span>小众点评</span>
        </Link>
        {home && (
          <div className="city-menu" data-menu="city">
            <button
              className="flex items-center gap-1.5 hover:text-primary"
              aria-expanded={menu === 'city'}
              onClick={() => setMenu(menu === 'city' ? null : 'city')}
            >
              <MapPin size={18} strokeWidth={2.2} />
              <span className="max-w-20 truncate">{home.city.name}</span>
              <ChevronDown size={14} />
            </button>
            {menu === 'city' && (
              <div className="float-panel city-picker">
                <CityPicker
                  currentCity={home.city.name}
                  isAuto={home.city.auto}
                  onCitySelect={(name, center) => {
                    setMenu(null);
                    home.onCity(name, center);
                  }}
                  onAutoMode={() => {
                    setMenu(null);
                    home.onCity();
                  }}
                  onClose={() => setMenu(null)}
                />
              </div>
            )}
          </div>
        )}
      </div>
      <nav aria-label="主导航" className="nav-views">
        {navItems()}
      </nav>
      <div className="nav-actions">
        <Link
          href="/sync"
          className={cn('sync-link', pathname === '/sync' && 'text-primary')}
          aria-label="同步管理"
          title="同步管理"
        >
          <Cloud size={21} />
          <span>同步</span>
          {!!home?.drafts && <b>{home.drafts > 99 ? '99+' : home.drafts}</b>}
        </Link>
        {home ? (
          <button className="nav-add" aria-label="新增店铺" onClick={home.onAdd}>
            <Plus size={19} strokeWidth={2.5} />
            <span>新增店铺</span>
          </button>
        ) : (
          <Link className="nav-add" href="/?add=1" aria-label="新增店铺">
            <Plus size={19} />
            <span>新增店铺</span>
          </Link>
        )}
        <div className="relative" data-menu="profile">
          <button
            className="avatar-button"
            aria-expanded={menu === 'profile'}
            aria-label={menu === 'profile' ? '关闭菜单' : '打开菜单'}
            onClick={() => setMenu(menu === 'profile' ? null : 'profile')}
          >
            <Image src="/guide/avatar.webp" width={38} height={38} alt="" unoptimized />
            <ChevronDown size={15} />
            {!!home?.drafts && <i className="draft-dot" />}
          </button>
          {menu === 'profile' && (
            <div className="float-panel profile-menu">
              <Link className="menu-item" href="/sync" onClick={() => setMenu(null)}>
                <Cloud size={17} />
                同步管理
              </Link>
              {home && (
                <div className="flex items-center px-1.5 gap-1.5 pb-2">
                  <button
                    className="quick-sync"
                    aria-label="刷新"
                    disabled={!!home.busy}
                    onClick={() => home.sync('refresh')}
                  >
                    <RefreshCw size={14} className={home.busy === 'refresh' ? 'animate-spin' : ''} />
                    刷新
                  </button>
                  <button
                    className="quick-sync"
                    title={home.drafts ? '快捷推送' : '没有待推送的变更'}
                    disabled={!!home.busy || !home.drafts}
                    onClick={() => home.sync('push')}
                  >
                    <ArrowUpFromLine size={14} className={home.busy === 'push' ? 'animate-spin' : ''} />
                    快捷推送{home.drafts || ''}
                  </button>
                </div>
              )}
              {pages.map(({ href, label, Icon }) => (
                <Link className="menu-item" key={href} href={href} onClick={() => setMenu(null)}>
                  <Icon size={17} />
                  {label}
                </Link>
              ))}
              {home && (
                <div className="border-t border-border mt-1 pt-1">
                  <button
                    className="menu-item"
                    aria-pressed={home.examples}
                    onClick={() => {
                      home.onExamples();
                      setMenu(null);
                    }}
                  >
                    <Settings2 size={17} />
                    显示上海示例店铺{home.examples && <Check className="ml-auto" size={15} />}
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
