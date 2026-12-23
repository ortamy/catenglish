import React from 'react';

export type SkeletonVariant = 'text' | 'card' | 'row' | 'avatar' | 'scene3d';

interface SkeletonProps {
  variant?: SkeletonVariant;
  className?: string;
  count?: number;
  label?: string;
}

const BASE_BAR =
  'rounded-lg bg-[var(--surface-muted)] border border-[var(--border-hairline)] catenglish-shimmer-bar motion-safe:animate-pulse';

export const Skeleton: React.FC<SkeletonProps> = ({
  variant = 'text',
  className = '',
  count = 1,
  label = 'Loading content',
}) => {
  const items = Array.from({ length: Math.max(1, count) });

  if (variant === 'avatar') {
    return (
      <div
        role="status"
        aria-label={label}
        data-testid="skeleton-avatar"
        className={`inline-block w-12 h-12 rounded-full bg-[var(--surface-muted)] border border-[var(--border-hairline)] catenglish-shimmer-bar motion-safe:animate-pulse shrink-0 ${className}`}
      />
    );
  }

  if (variant === 'scene3d') {
    return (
      <div
        role="status"
        aria-label={label}
        data-testid="skeleton-scene3d"
        className={`w-full min-h-[260px] rounded-2xl bg-[var(--stage-backdrop)] border border-[var(--border-hairline)] motion-safe:animate-pulse flex items-center justify-center ${className}`}
      >
        <div className="w-20 h-20 rounded-full bg-[var(--surface-muted)] border border-[var(--border-hairline)] catenglish-shimmer-bar" />
      </div>
    );
  }

  if (variant === 'card') {
    return (
      <div role="status" aria-label={label} data-testid="skeleton-card" className={`space-y-3 ${className}`}>
        {items.map((_, idx) => (
          <div
            key={idx}
            className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-card)] p-4 sm:p-5 space-y-3"
          >
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-xl bg-[var(--surface-muted)] catenglish-shimmer-bar motion-safe:animate-pulse shrink-0" />
              <div className="flex-1 space-y-2 min-w-0">
                <div className={`h-4 w-2/5 ${BASE_BAR}`} />
                <div className={`h-3 w-3/5 ${BASE_BAR}`} />
              </div>
            </div>
            <div className={`h-3 w-full ${BASE_BAR}`} />
            <div className={`h-3 w-4/5 ${BASE_BAR}`} />
          </div>
        ))}
      </div>
    );
  }

  if (variant === 'row') {
    return (
      <div role="status" aria-label={label} data-testid="skeleton-row" className={`space-y-2.5 ${className}`}>
        {items.map((_, idx) => (
          <div
            key={idx}
            className="flex items-center gap-3 px-3.5 py-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-card)]"
          >
            <div className="w-9 h-9 rounded-full bg-[var(--surface-muted)] catenglish-shimmer-bar motion-safe:animate-pulse shrink-0" />
            <div className="flex-1 space-y-1.5 min-w-0">
              <div className={`h-3.5 w-1/3 ${BASE_BAR}`} />
              <div className={`h-3 w-2/3 ${BASE_BAR}`} />
            </div>
            <div className={`h-6 w-14 rounded-lg ${BASE_BAR} shrink-0`} />
          </div>
        ))}
      </div>
    );
  }

  return (
    <div role="status" aria-label={label} data-testid="skeleton-text" className={`space-y-2 ${className}`}>
      {items.map((_, idx) => (
        <div
          key={idx}
          className={`h-3.5 ${idx === items.length - 1 && items.length > 1 ? 'w-3/5' : 'w-full'} ${BASE_BAR}`}
        />
      ))}
    </div>
  );
};
