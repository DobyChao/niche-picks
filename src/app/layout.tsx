import type { Metadata, Viewport } from 'next';
import '@fontsource-variable/noto-sans-sc';
import { SecondaryHeader } from '@/components/layout/NavHeader';
import './globals.css';

export const metadata: Metadata = {
  title: '小众点评 · 好店地图',
  description: '沿着地图找好店，和朋友一起收藏、记录每一次探店。',
};
export const viewport: Viewport = { themeColor: '#ffffff', viewportFit: 'cover' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN">
      <body className="flex flex-col bg-background text-foreground">
        <SecondaryHeader />
        <main className="flex flex-1 flex-col min-h-0 overflow-y-auto">{children}</main>
      </body>
    </html>
  );
}
