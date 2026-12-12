'use client';

import { useEffect, useState } from 'react';
import { LocateFixed, Search } from 'lucide-react';
import { loadAMap } from '@/lib/amap';
import { GUIDE_CENTER } from '@/lib/guide';

interface CityPickerProps {
  currentCity: string;
  isAuto: boolean;
  onCitySelect: (city: string, center: [number, number]) => void;
  onAutoMode: () => void;
  onClose: () => void;
}

export const cities: Record<string, [number, number]> = {
  上海: [GUIDE_CENTER.lng, GUIDE_CENTER.lat],
  北京: [116.397428, 39.90923],
  广州: [113.264385, 23.129112],
  深圳: [114.057868, 22.543099],
  杭州: [120.153576, 30.287459],
  成都: [104.065735, 30.659462],
  南京: [118.767413, 32.041544],
  武汉: [114.298572, 30.584355],
  重庆: [106.504962, 29.533155],
  西安: [108.948024, 34.263161],
};

export default function CityPicker({
  currentCity,
  isAuto,
  onCitySelect,
  onAutoMode,
  onClose,
}: CityPickerProps) {
  const [text, setText] = useState('');
  const [remote, setRemote] = useState<Record<string, [number, number]>>({});
  const query = text.trim().replace(/市$/, '');
  useEffect(() => {
    if (!query) return;
    let active = true;
    const timer = setTimeout(async () => {
      const api = await loadAMap();
      if (!api || !active) return;
      const service = new api.DistrictSearch({ level: 'city', subdistrict: 0 });
      service.search(query, (status, result) => {
        if (!active || status !== 'complete') return;
        setRemote(
          Object.fromEntries(
            (result.districtList ?? [])
              .filter((d) => d.center && ['province', 'city'].includes(d.level))
              .map((d) => [d.name.replace(/市$/, ''), [d.center.lng, d.center.lat]]),
          ),
        );
      });
    }, 300);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [query]);
  const options = Object.entries({ ...remote, ...cities }).filter(([name]) => name.includes(query));
  return (
    <div
      className="p-2"
      onKeyDown={(e) => {
        if (e.key === 'Escape') onClose();
      }}
    >
      <label className="flex gap-2 items-center bg-background px-3 rounded-xl text-muted mb-2">
        <Search size={17} />
        <input
          autoFocus
          placeholder="搜索城市"
          value={text}
          className="bg-transparent py-2.5 text-foreground text-sm w-full outline-none"
          onChange={(e) => {
            setText(e.target.value);
            setRemote({});
          }}
        />
      </label>
      <button onClick={onAutoMode} className="menu-item" aria-pressed={isAuto}>
        <LocateFixed size={16} />
        跟随地图切换城市
      </button>
      <div className="grid grid-cols-4 gap-1.5 py-3">
        {options.map(([name, center]) => (
          <button
            key={name}
            className="menu-item justify-center px-1!"
            aria-pressed={currentCity === name}
            onClick={() => onCitySelect(name, center)}
          >
            {name}
          </button>
        ))}
      </div>
      {!options.length && <p className="text-sm text-muted p-2">没有找到城市</p>}
      {!process.env.NEXT_PUBLIC_AMAP_KEY && (
        <p className="text-xs text-muted px-2 leading-5">
          离线街道图覆盖上海市中心，其他地区可查看店铺相对位置。
        </p>
      )}
    </div>
  );
}
