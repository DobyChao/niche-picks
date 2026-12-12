import { Star } from 'lucide-react';
import { cn } from '@/lib/cn';

export default function StarRating({
  rating,
  size = 'sm',
  className,
  onChange,
}: {
  rating: number;
  size?: 'sm' | 'md';
  className?: string;
  onChange?: (n: number) => void;
}) {
  const pixels = size === 'sm' ? 15 : 29;
  return (
    <span
      className={cn('inline-flex items-center gap-0.5', className)}
      aria-label={rating.toFixed(1) + ' 分'}
    >
      {[1, 2, 3, 4, 5].map((i) => {
        const content = (
          <span className="relative block">
            <Star size={pixels} className="text-[#e2e3e0]" fill="currentColor" strokeWidth={1} />
            <Star
              size={pixels}
              className="absolute left-0 top-0 text-[#ff8725]"
              fill="currentColor"
              strokeWidth={1}
              style={{ clipPath: 'inset(0 ' + Math.min(100, Math.max(0, (i - rating) * 100)) + '% 0 0)' }}
            />
          </span>
        );
        return onChange ? (
          <button type="button" key={i} aria-label={i + ' 分'} onClick={() => onChange(i)}>
            {content}
          </button>
        ) : (
          <span key={i}>{content}</span>
        );
      })}
    </span>
  );
}
