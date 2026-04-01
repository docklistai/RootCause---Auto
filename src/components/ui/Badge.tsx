import { clsx } from 'clsx';

type BadgeVariant = 'accent' | 'warning' | 'danger' | 'success' | 'caution' | 'neutral' | 'monitor' | 'ghost';

const variantStyles: Record<BadgeVariant, string> = {
  accent: 'bg-blue-500/10 text-blue-400 border border-blue-500/20',
  warning: 'bg-amber-500/10 text-amber-400 border border-amber-500/20',
  danger: 'bg-red-500/10 text-red-400 border border-red-500/20',
  success: 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20',
  caution: 'bg-orange-500/10 text-orange-400 border border-orange-500/20',
  neutral: 'bg-slate-700/40 text-slate-300 border border-slate-600/30',
  monitor: 'bg-slate-700/30 text-slate-400 border border-slate-600/20',
  ghost: 'text-slate-400 border border-slate-700/40',
};

interface BadgeProps {
  children: React.ReactNode;
  variant?: BadgeVariant;
  size?: 'sm' | 'md';
  className?: string;
  dot?: boolean;
}

export function Badge({ children, variant = 'neutral', size = 'sm', className, dot }: BadgeProps) {
  return (
    <span className={clsx(
      'inline-flex items-center gap-1.5 font-medium rounded-full',
      size === 'sm' ? 'px-2 py-0.5 text-xs' : 'px-3 py-1 text-sm',
      variantStyles[variant],
      className
    )}>
      {dot && (
        <span className={clsx(
          'w-1.5 h-1.5 rounded-full flex-shrink-0',
          variant === 'accent' && 'bg-blue-400',
          variant === 'warning' && 'bg-amber-400',
          variant === 'danger' && 'bg-red-400',
          variant === 'success' && 'bg-emerald-400',
          variant === 'caution' && 'bg-orange-400',
          (variant === 'neutral' || variant === 'monitor' || variant === 'ghost') && 'bg-slate-400',
        )} />
      )}
      {children}
    </span>
  );
}

export function UrgencyBadge({ urgency }: { urgency: string }) {
  const config = {
    monitor: { label: 'Safe to Monitor', variant: 'monitor' as BadgeVariant, dot: true },
    caution: { label: 'Caution', variant: 'caution' as BadgeVariant, dot: true },
    urgent: { label: 'Urgent', variant: 'warning' as BadgeVariant, dot: true },
    stop: { label: 'Stop Driving', variant: 'danger' as BadgeVariant, dot: true },
  };
  const c = config[urgency as keyof typeof config] || config.monitor;
  return <Badge variant={c.variant} dot={c.dot}>{c.label}</Badge>;
}

export function StatusBadge({ status }: { status: string }) {
  const config = {
    unresolved: { label: 'Unresolved', variant: 'warning' as BadgeVariant },
    in_progress: { label: 'In Progress', variant: 'accent' as BadgeVariant },
    solved: { label: 'Solved', variant: 'success' as BadgeVariant },
  };
  const c = config[status as keyof typeof config] || config.unresolved;
  return <Badge variant={c.variant} dot>{c.label}</Badge>;
}

export function DifficultyBadge({ difficulty }: { difficulty: string }) {
  const config = {
    easy: { label: 'Easy', variant: 'success' as BadgeVariant },
    moderate: { label: 'Moderate', variant: 'caution' as BadgeVariant },
    advanced: { label: 'Advanced', variant: 'danger' as BadgeVariant },
  };
  const c = config[difficulty as keyof typeof config] || config.easy;
  return <Badge variant={c.variant}>{c.label}</Badge>;
}

export function CostBadge({ cost }: { cost: string }) {
  const config = {
    free: { label: 'Free', variant: 'success' as BadgeVariant },
    low: { label: 'Low Cost', variant: 'success' as BadgeVariant },
    medium: { label: 'Mid Cost', variant: 'caution' as BadgeVariant },
    high: { label: 'High Cost', variant: 'danger' as BadgeVariant },
  };
  const c = config[cost as keyof typeof config] || config.low;
  return <Badge variant={c.variant}>{c.label}</Badge>;
}

export function SystemBadge({ system }: { system: string }) {
  return (
    <span className="inline-flex items-center px-2 py-0.5 text-xs font-medium rounded bg-slate-800/60 text-slate-400 border border-slate-700/40">
      {system}
    </span>
  );
}
