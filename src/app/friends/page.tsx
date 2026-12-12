import type { Metadata } from 'next';
import { ArrowUpRight, Map, Navigation } from 'lucide-react';
import { friendLinks } from '@/lib/friends';
import PageHeader from '@/components/ui/PageHeader';
import { Card } from '@/components/ui/Card';

export const metadata: Metadata = { title: '地图与友链 · 小众点评' };

export default function FriendsPage() {
  return (
    <div className="max-w-2xl mx-auto w-full p-4 md:p-6 space-y-5">
      <PageHeader title="地图与友链" description="感谢这些让探索城市更方便的地图服务。" />
      {friendLinks.map(({ url, name, description }, index) => (
        <a className="block" key={url} href={url} target="_blank" rel="noreferrer">
          <Card padding="lg" className="flex items-center gap-4 hover:border-primary/30 transition-colors">
            <span className="shrink-0 p-3 bg-primary-muted text-primary rounded-2xl">
              {index ? <Navigation /> : <Map />}
            </span>
            <div className="flex-1">
              <h2 className="font-bold">{name}</h2>
              <p className="text-muted text-sm mt-1">{description}</p>
            </div>
            <ArrowUpRight size={17} />
          </Card>
        </a>
      ))}
      <p className="text-xs text-muted leading-6">
        离线街道数据 ©{' '}
        <a className="underline" href="https://www.openstreetmap.org/copyright">
          OpenStreetMap 贡献者
        </a>
        ，来自{' '}
        <a className="underline" href="https://download.geofabrik.de/asia/china/shanghai.html">
          Geofabrik 上海数据集
        </a>
        ，按{' '}
        <a className="underline" href="https://opendatacommons.org/licenses/odbl/1-0/">
          ODbL 1.0
        </a>{' '}
        许可提供。示例店铺、照片与点评用于体验功能，不代表实际商家。
      </p>
    </div>
  );
}
