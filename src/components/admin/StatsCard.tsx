import { LucideIcon } from 'lucide-react';

interface StatsCardProps {
  label: string;
  value: string | number;
  helper?: string;
  icon: LucideIcon;
}

export function StatsCard({ label, value, helper, icon: Icon }: StatsCardProps) {
  return (
    <div className="admin-stat-card bg-surface-container-lowest border border-outline-variant rounded-lg p-5 flex flex-col gap-2">
      <div className="flex items-center justify-between gap-2">
        <span className="font-label text-xs font-bold uppercase tracking-wider text-secondary">
          {label}
        </span>
        <span className="w-8 h-8 rounded bg-surface-container-low border border-outline-variant inline-flex items-center justify-center text-primary shrink-0">
          <Icon className="h-4 w-4" aria-hidden="true" />
        </span>
      </div>
      <div className="font-headline text-[30px] leading-[36px] font-semibold text-on-surface tabular-nums">
        {value}
      </div>
      {helper && (
        <span className="font-body text-xs text-on-surface-variant">{helper}</span>
      )}
    </div>
  );
}
