'use client';

import { RefreshCw } from 'lucide-react';
import Button from '@/components/ui/Button';

export default function AppError({ reset }: { reset: () => void }) {
  return (
    <section role="alert" className="m-auto p-6 text-center max-w-sm">
      <h1 className="font-bold text-xl">暂时无法打开小众点评</h1>
      <p className="mt-3 mb-5 text-sm leading-6 text-muted">
        请确认浏览器允许保存网站数据，然后重试。为保留本机的记录和草稿，请勿清除网站数据。
      </p>
      <Button onClick={reset}>
        <RefreshCw size={16} />
        重新加载
      </Button>
    </section>
  );
}
