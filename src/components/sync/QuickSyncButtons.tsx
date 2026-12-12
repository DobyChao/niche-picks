import { ArrowUpFromLine, RefreshCw } from 'lucide-react';

export type SyncAction = 'refresh' | 'push';

export interface QuickSyncProps {
  drafts: number;
  busy: SyncAction | null;
  onSync: (action: SyncAction) => void;
}

export default function QuickSyncButtons({
  drafts,
  busy,
  onSync,
  compact = false,
}: QuickSyncProps & { compact?: boolean }) {
  const buttonClass = compact ? 'round-tool' : 'quick-sync';
  const size = compact ? 18 : 14;
  return (
    <div className={compact ? 'list-sync' : 'flex items-center px-1.5 gap-1.5 pb-2'}>
      <button
        className={buttonClass}
        title="刷新"
        aria-label="刷新"
        aria-busy={busy === 'refresh'}
        disabled={!!busy}
        onClick={() => onSync('refresh')}
      >
        <RefreshCw size={size} className={busy === 'refresh' ? 'animate-spin' : ''} />
        {!compact && '刷新'}
      </button>
      <button
        className={buttonClass}
        title={drafts ? `快捷推送 ${drafts} 条变更` : '没有待推送的变更'}
        aria-label="快捷推送"
        aria-busy={busy === 'push'}
        disabled={!!busy || !drafts}
        onClick={() => onSync('push')}
      >
        <ArrowUpFromLine size={size} className={busy === 'push' ? 'animate-spin' : ''} />
        {!compact && '快捷推送'}
        {drafts > 0 && <b aria-hidden>{drafts > 99 ? '99+' : drafts}</b>}
      </button>
    </div>
  );
}
