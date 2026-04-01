import { clsx } from 'clsx';

interface ConfidenceBarProps {
  score: number;
  label?: string;
  showLabel?: boolean;
  size?: 'sm' | 'md' | 'lg';
  animated?: boolean;
  rank?: number;
}

function getConfidenceColor(score: number): string {
  if (score >= 60) return 'bg-blue-500';
  if (score >= 35) return 'bg-amber-500';
  if (score >= 15) return 'bg-orange-500';
  return 'bg-slate-500';
}

function getConfidenceGlow(score: number): string {
  if (score >= 60) return 'shadow-[0_0_8px_rgba(59,130,246,0.5)]';
  if (score >= 35) return 'shadow-[0_0_8px_rgba(245,158,11,0.4)]';
  if (score >= 15) return 'shadow-[0_0_6px_rgba(249,115,22,0.3)]';
  return '';
}

export function ConfidenceBar({ score, showLabel = true, size = 'md', animated = true, rank }: ConfidenceBarProps) {
  const height = size === 'sm' ? 'h-1' : size === 'md' ? 'h-1.5' : 'h-2';
  const color = getConfidenceColor(score);
  const glow = getConfidenceGlow(score);

  return (
    <div className="flex items-center gap-3 w-full">
      {rank !== undefined && (
        <span className="text-xs font-bold text-slate-600 w-4 text-right flex-shrink-0">
          #{rank}
        </span>
      )}
      <div className={clsx('flex-1 bg-slate-800/60 rounded-full overflow-hidden', height)}>
        <div
          className={clsx(color, glow, 'h-full rounded-full', animated && 'animate-fill-width')}
          style={{ width: `${score}%` }}
        />
      </div>
      {showLabel && (
        <span className="text-sm font-bold text-slate-200 w-10 text-right flex-shrink-0">
          {score}%
        </span>
      )}
    </div>
  );
}

export function ConfidenceRing({ score }: { score: number }) {
  const radius = 20;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (score / 100) * circumference;
  const color = score >= 60 ? '#4f8ef7' : score >= 35 ? '#f59e0b' : score >= 15 ? '#f97316' : '#475569';

  return (
    <div className="relative w-14 h-14 flex items-center justify-center flex-shrink-0">
      <svg className="w-14 h-14 -rotate-90" viewBox="0 0 56 56">
        <circle cx="28" cy="28" r={radius} fill="none" stroke="#1e2433" strokeWidth="4" />
        <circle
          cx="28" cy="28" r={radius}
          fill="none"
          stroke={color}
          strokeWidth="4"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          style={{ transition: 'stroke-dashoffset 1s cubic-bezier(0.22, 1, 0.36, 1)' }}
        />
      </svg>
      <span className="absolute text-xs font-bold" style={{ color }}>{score}%</span>
    </div>
  );
}
