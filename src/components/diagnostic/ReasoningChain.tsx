import { motion } from 'framer-motion';
import { Brain, ChevronDown } from 'lucide-react';
import { useState } from 'react';
import { clsx } from 'clsx';

interface ReasoningChainProps {
  reasoning: string;
  isStreaming?: boolean;
  defaultOpen?: boolean;
}

export function ReasoningChain({ reasoning, isStreaming = false, defaultOpen = false }: ReasoningChainProps) {
  const [open, setOpen] = useState(defaultOpen);

  if (!reasoning) return null;

  return (
    <div className="rounded-xl border border-violet-500/20 bg-violet-500/5 overflow-hidden">
      <button
        onClick={() => setOpen(o => !o)}
        className="w-full flex items-center gap-2.5 px-4 py-3 text-left hover:bg-violet-500/5 transition-colors"
      >
        <div className="flex items-center gap-2 flex-1 min-w-0">
          <div className="w-5 h-5 rounded-md bg-violet-500/15 border border-violet-500/25 flex items-center justify-center flex-shrink-0">
            <Brain className="w-3 h-3 text-violet-400" />
          </div>
          <span className="text-xs font-medium text-violet-400">
            {isStreaming ? (
              <span className="flex items-center gap-1.5">
                RootCause is thinking
                <ThinkingDots />
              </span>
            ) : (
              'Diagnostic reasoning'
            )}
          </span>
        </div>
        <motion.div animate={{ rotate: open ? 180 : 0 }} transition={{ duration: 0.2 }}>
          <ChevronDown className="w-3.5 h-3.5 text-violet-500 flex-shrink-0" />
        </motion.div>
      </button>

      <motion.div
        initial={false}
        animate={{ height: open ? 'auto' : 0, opacity: open ? 1 : 0 }}
        transition={{ duration: 0.25, ease: 'easeOut' }}
        style={{ overflow: 'hidden' }}
      >
        <div className="px-4 pb-4 border-t border-violet-500/15">
          <p className="text-xs text-violet-300/70 leading-relaxed mt-3 font-mono">
            {reasoning}
            {isStreaming && (
              <span className="animate-blink border-r border-violet-400 ml-0.5 inline-block h-3.5 w-0.5 align-middle" />
            )}
          </p>
        </div>
      </motion.div>
    </div>
  );
}

function ThinkingDots() {
  return (
    <span className="inline-flex gap-0.5 items-center">
      {[0, 1, 2].map(i => (
        <motion.span
          key={i}
          className="w-1 h-1 rounded-full bg-violet-400 inline-block"
          animate={{ opacity: [0.3, 1, 0.3] }}
          transition={{ duration: 1.2, repeat: Infinity, delay: i * 0.2 }}
        />
      ))}
    </span>
  );
}

// ── Confidence meter ───────────────────────────────────────

interface ConfidenceMeterProps {
  overall: number;
  note?: string;
  answersGiven: number;
  totalExpected?: number;
}

export function ConfidenceMeter({ overall, note, answersGiven, totalExpected = 5 }: ConfidenceMeterProps) {
  const infoLevel = Math.round((answersGiven / totalExpected) * 100);
  const displayConfidence = Math.min(overall, Math.round(infoLevel * 0.7 + overall * 0.3));

  const getLabel = (n: number) => {
    if (n < 25) return { label: 'Low confidence', color: 'text-slate-500' };
    if (n < 50) return { label: 'Building confidence', color: 'text-amber-500' };
    if (n < 70) return { label: 'Moderate confidence', color: 'text-blue-400' };
    if (n < 85) return { label: 'Good confidence', color: 'text-emerald-400' };
    return { label: 'High confidence', color: 'text-emerald-400' };
  };

  const { label, color } = getLabel(displayConfidence);

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-xs text-slate-600">Diagnostic confidence</span>
        <span className={clsx('text-xs font-semibold', color)}>{displayConfidence}%</span>
      </div>
      <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden">
        <motion.div
          className="h-full rounded-full bg-gradient-to-r from-blue-600 to-blue-400"
          initial={{ width: 0 }}
          animate={{ width: `${displayConfidence}%` }}
          transition={{ duration: 0.8, ease: 'easeOut' }}
        />
      </div>
      <div className="flex items-center justify-between text-xs">
        <span className={clsx('font-medium', color)}>{label}</span>
        <span className="text-slate-700">{answersGiven}/{totalExpected} questions answered</span>
      </div>
      {note && displayConfidence < 60 && (
        <p className="text-xs text-slate-600 leading-relaxed">{note}</p>
      )}
    </div>
  );
}

// ── System radar ───────────────────────────────────────────

interface SystemRadarProps {
  systems: string[];
  ruling_out?: string[];
}

const systemColors: Record<string, string> = {
  'Emissions': 'text-blue-400 bg-blue-500/10 border-blue-500/25',
  'DPF': 'text-blue-400 bg-blue-500/10 border-blue-500/25',
  'EGR': 'text-slate-300 bg-slate-600/15 border-slate-600/25',
  'Turbo': 'text-orange-400 bg-orange-500/10 border-orange-500/25',
  'Drivetrain': 'text-amber-400 bg-amber-500/10 border-amber-500/25',
  'Electrical': 'text-violet-400 bg-violet-500/10 border-violet-500/25',
  'Cooling': 'text-cyan-400 bg-cyan-500/10 border-cyan-500/25',
  'Fuel': 'text-emerald-400 bg-emerald-500/10 border-emerald-500/25',
  'Air/Fuel': 'text-emerald-400 bg-emerald-500/10 border-emerald-500/25',
  'Ignition': 'text-yellow-400 bg-yellow-500/10 border-yellow-500/25',
  'Brakes': 'text-red-400 bg-red-500/10 border-red-500/25',
  'Suspension': 'text-pink-400 bg-pink-500/10 border-pink-500/25',
  'Transmission': 'text-teal-400 bg-teal-500/10 border-teal-500/25',
  'Charging': 'text-lime-400 bg-lime-500/10 border-lime-500/25',
  'Exhaust': 'text-slate-400 bg-slate-500/10 border-slate-500/20',
  'ECU': 'text-purple-400 bg-purple-500/10 border-purple-500/20',
};

export function SystemRadar({ systems, ruling_out = [] }: SystemRadarProps) {
  return (
    <div>
      {systems.length > 0 && (
        <div className="flex flex-wrap gap-1.5 mb-2">
          {systems.map((s, i) => (
            <motion.span
              key={s}
              initial={{ opacity: 0, scale: 0.85 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: i * 0.05 }}
              className={clsx(
                'inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium border',
                systemColors[s] || 'text-slate-400 bg-slate-700/30 border-slate-600/30'
              )}
            >
              <span className="w-1 h-1 rounded-full bg-current animate-pulse" />
              {s}
            </motion.span>
          ))}
        </div>
      )}
      {ruling_out.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {ruling_out.map(s => (
            <span key={s} className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs border border-slate-800/60 text-slate-700 line-through">
              {s}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
