import { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, useInView } from 'framer-motion';
import { clsx } from 'clsx';
import {
  AlertTriangle, CheckCircle, XCircle, ChevronDown, ChevronUp,
  Wrench, ShieldAlert, DollarSign, HelpCircle, Printer,
  Activity, ArrowRight, Info, Car, RotateCcw, ClipboardList, Star,
  Copy, Check, MessageSquare, Share2, CheckSquare
} from 'lucide-react';
import { Badge, UrgencyBadge, SystemBadge, DifficultyBadge, CostBadge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { PageTransition } from '../components/ui/PageTransition';
import { toast } from '../components/ui/Toast';
import { useAppStore } from '../store/useAppStore';
import type { DiagnosticHypothesis } from '../types';
import { YouTubeCard, YouTubeLink, buildYouTubeQuery } from '../components/diagnostic/YouTubeCard';
import { CarSystemDiagram } from '../components/diagnostic/CarSystemDiagram';
import { MechanicBriefModal } from '../components/diagnostic/MechanicBrief';
import { ProGate, LockedButton } from '../components/ui/ProGate';
import { usePlan } from '../store/useSubscriptionStore';
import { usePageTitle } from '../lib/usePageTitle';
import { apiClient } from '../lib/api';
import type { StoredCaseRecord } from '../../shared/contracts';

function Section({ title, icon: Icon, iconColor = 'text-blue-400', iconBg = 'bg-blue-500/10 border-blue-500/20', children, defaultOpen = true }: {
  title: string, icon: React.ElementType, iconColor?: string, iconBg?: string, children: React.ReactNode, defaultOpen?: boolean
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="rounded-2xl bg-slate-900/60 border border-slate-800/40 overflow-hidden">
      <button
        onClick={() => setOpen(!open)}
        className="w-full flex items-center gap-3 p-5 text-left hover:bg-slate-800/20 transition-colors"
      >
        <div className={`w-8 h-8 rounded-lg flex items-center justify-center border ${iconBg} flex-shrink-0`}>
          <Icon className={`w-4 h-4 ${iconColor}`} />
        </div>
        <span className="font-semibold text-slate-100 text-sm flex-1">{title}</span>
        <motion.div animate={{ rotate: open ? 0 : -90 }} transition={{ duration: 0.2 }}>
          {open ? <ChevronUp className="w-4 h-4 text-slate-600" /> : <ChevronDown className="w-4 h-4 text-slate-600" />}
        </motion.div>
      </button>
      <motion.div
        initial={false}
        animate={{ height: open ? 'auto' : 0, opacity: open ? 1 : 0 }}
        transition={{ duration: 0.3, ease: 'easeOut' }}
        style={{ overflow: 'hidden' }}
      >
        <div className="px-5 pb-5 border-t border-slate-800/30">{children}</div>
      </motion.div>
    </div>
  );
}

function AnimatedConfidenceBar({ score, color }: { score: number; color: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true });
  return (
    <div ref={ref} className="h-1.5 bg-slate-800 rounded-full overflow-hidden">
      <motion.div
        className="h-full rounded-full"
        style={{ backgroundColor: color }}
        initial={{ width: 0 }}
        animate={inView ? { width: `${score}%` } : {}}
        transition={{ duration: 0.9, ease: 'easeOut' }}
      />
    </div>
  );
}

function HypothesisCard({ hyp, rank, vehicleCtx }: { hyp: DiagnosticHypothesis, rank: number, vehicleCtx?: string }) {
  const [expanded, setExpanded] = useState(rank === 1);
  const barColors = ['#4f8ef7', '#f59e0b', '#f97316', '#475569'];

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: rank * 0.08 }}
      className={clsx(
        'rounded-xl border',
        rank === 1 ? 'bg-blue-500/5 border-blue-500/20' : 'bg-slate-800/20 border-slate-700/30'
      )}
    >
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full flex items-center gap-4 p-4 text-left"
      >
        {/* Animated ring */}
        <AnimatedRing score={hyp.confidenceScore} color={barColors[rank - 1] || '#475569'} />
        <div className="flex-1 min-w-0">
          <div className="flex items-start gap-2 flex-wrap mb-1">
            <h3 className="font-semibold text-slate-100 text-sm leading-snug">{hyp.causeName}</h3>
            {rank === 1 && <Badge variant="accent" size="sm">Most Likely</Badge>}
          </div>
          <SystemBadge system={hyp.system} />
        </div>
        <motion.div animate={{ rotate: expanded ? 180 : 0 }} transition={{ duration: 0.2 }}>
          <ChevronDown className="w-4 h-4 text-slate-600 flex-shrink-0" />
        </motion.div>
      </button>

      <motion.div
        initial={false}
        animate={{ height: expanded ? 'auto' : 0, opacity: expanded ? 1 : 0 }}
        transition={{ duration: 0.3, ease: 'easeOut' }}
        style={{ overflow: 'hidden' }}
      >
        <div className="px-4 pb-4 space-y-4 border-t border-slate-800/30 pt-4">
          <p className="text-sm text-slate-300 leading-relaxed">{hyp.shortExplanation}</p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="p-3 rounded-lg bg-emerald-500/5 border border-emerald-500/15">
              <div className="flex items-center gap-1.5 mb-2">
                <CheckCircle className="w-3.5 h-3.5 text-emerald-400" />
                <span className="text-xs font-medium text-emerald-400">What supports this</span>
              </div>
              <ul className="space-y-1">
                {hyp.supportFactors.map((f, i) => (
                  <motion.li
                    key={i}
                    initial={{ opacity: 0, x: -8 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.06 }}
                    className="text-xs text-slate-400 leading-relaxed flex items-start gap-1.5"
                  >
                    <span className="text-emerald-600 mt-0.5 flex-shrink-0">·</span>
                    {f}
                  </motion.li>
                ))}
              </ul>
            </div>

            <div className="p-3 rounded-lg bg-red-500/5 border border-red-500/15">
              <div className="flex items-center gap-1.5 mb-2">
                <XCircle className="w-3.5 h-3.5 text-red-400" />
                <span className="text-xs font-medium text-red-400">What weakens this</span>
              </div>
              {hyp.weakeningFactors.length > 0 ? (
                <ul className="space-y-1">
                  {hyp.weakeningFactors.map((f, i) => (
                    <motion.li
                      key={i}
                      initial={{ opacity: 0, x: -8 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: i * 0.06 }}
                      className="text-xs text-slate-400 leading-relaxed flex items-start gap-1.5"
                    >
                      <span className="text-red-600 mt-0.5 flex-shrink-0">·</span>
                      {f}
                    </motion.li>
                  ))}
                </ul>
              ) : (
                <p className="text-xs text-slate-600 italic">No significant weakening factors</p>
              )}
            </div>
          </div>

          {hyp.recommendedChecks.length > 0 && (
            <div>
              <p className="text-xs font-medium text-slate-500 mb-2">Checks for this hypothesis:</p>
              <div className="space-y-2">
                {hyp.recommendedChecks.map((check, i) => (
                  <div key={i} className="flex flex-col gap-2 p-3 rounded-lg bg-slate-800/30 border border-slate-700/30">
                    <div className="flex items-start gap-3">
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-medium text-slate-200 mb-0.5">{check.what}</p>
                        <p className="text-xs text-slate-500 leading-relaxed">{check.expectedResult}</p>
                      </div>
                      <div className="flex flex-col gap-1 flex-shrink-0 items-end">
                        <DifficultyBadge difficulty={check.difficulty} />
                        <CostBadge cost={check.costLevel} />
                      </div>
                    </div>
                    <YouTubeCard
                      query={buildYouTubeQuery(check.what, vehicleCtx)}
                      title={`How to: ${check.what}`}
                      description={vehicleCtx ? `${vehicleCtx} step-by-step` : undefined}
                    />
                  </div>
                ))}
              </div>
            </div>
          )}

          {hyp.warnings.length > 0 && (
            <div className="space-y-1.5">
              {hyp.warnings.map((w, i) => (
                <div key={i} className="flex items-start gap-2 p-2.5 rounded-lg bg-amber-500/5 border border-amber-500/15">
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-400 mt-0.5 flex-shrink-0" />
                  <p className="text-xs text-amber-300/80 leading-relaxed">{w}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </motion.div>
    </motion.div>
  );
}

function AnimatedRing({ score, color }: { score: number; color: string }) {
  const ref = useRef<SVGSVGElement>(null);
  const inView = useInView(ref, { once: true });
  const radius = 20;
  const circumference = 2 * Math.PI * radius;
  const targetOffset = circumference - (score / 100) * circumference;

  return (
    <div className="relative w-14 h-14 flex items-center justify-center flex-shrink-0">
      <svg ref={ref} className="w-14 h-14 -rotate-90" viewBox="0 0 56 56">
        <circle cx="28" cy="28" r={radius} fill="none" stroke="#1e2433" strokeWidth="4" />
        <motion.circle
          cx="28" cy="28" r={radius}
          fill="none"
          stroke={color}
          strokeWidth="4"
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={inView ? { strokeDashoffset: targetOffset } : {}}
          transition={{ duration: 1, delay: 0.2, ease: 'easeOut' }}
        />
      </svg>
      <span className="absolute text-xs font-bold" style={{ color }}>{score}%</span>
    </div>
  );
}

function CheckItem({ check, n, vehicleCtx }: { check: { what: string, expectedResult: string, difficulty: string, costLevel: string, requiresGarage: boolean }, n: number, vehicleCtx?: string }) {
  const isQuickWin = check.costLevel === 'free' && check.difficulty === 'easy';
  return (
    <motion.div
      initial={{ opacity: 0, x: -12 }}
      whileInView={{ opacity: 1, x: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.35, delay: n * 0.06 }}
      className={`flex items-start gap-4 p-4 rounded-xl border ${isQuickWin ? 'bg-emerald-500/5 border-emerald-500/20' : 'bg-slate-800/20 border-slate-700/30'}`}
    >
      <div className={`w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5 border ${isQuickWin ? 'bg-emerald-500/15 border-emerald-500/30' : 'bg-blue-600/15 border-blue-500/25'}`}>
        {isQuickWin
          ? <Star className="w-3 h-3 text-emerald-400 fill-current" />
          : <span className="text-xs font-bold text-blue-400">{n}</span>
        }
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-1 flex-wrap">
          <p className="text-sm font-medium text-slate-200">{check.what}</p>
          {isQuickWin && <span className="text-[10px] font-semibold text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-1.5 py-0.5 rounded-full">Quick win</span>}
        </div>
        <p className="text-xs text-slate-500 leading-relaxed mb-2">{check.expectedResult}</p>
        <div className="flex items-center gap-2 flex-wrap">
          <DifficultyBadge difficulty={check.difficulty} />
          <CostBadge cost={check.costLevel} />
          {check.requiresGarage && <Badge variant="ghost" size="sm">Garage recommended</Badge>}
          <YouTubeLink
            query={buildYouTubeQuery(check.what, vehicleCtx)}
            label="Watch how-to"
          />
        </div>
      </div>
    </motion.div>
  );
}

const urgencyConfig = {
  monitor: { bg: 'bg-slate-700/20 border-slate-600/30', icon: Activity, iconColor: 'text-slate-400', title: 'Safe to Monitor', text: 'This issue does not require immediate action. Monitor closely and investigate when convenient.' },
  caution: { bg: 'bg-amber-500/8 border-amber-500/25', icon: AlertTriangle, iconColor: 'text-amber-400', title: 'Caution — Limit Driving', text: 'Avoid extended motorway trips until investigated. Continued use risks compounding the fault.' },
  urgent: { bg: 'bg-orange-500/8 border-orange-500/25', icon: AlertTriangle, iconColor: 'text-orange-400', title: 'Urgent — Investigate Soon', text: 'This fault could worsen rapidly. Seek professional diagnosis within the next few days.' },
  stop: { bg: 'bg-red-500/10 border-red-500/30', icon: ShieldAlert, iconColor: 'text-red-400', title: 'Stop Driving', text: 'Continuing to drive carries significant risk of expensive damage or a safety issue. Stop and seek help now.' },
};

const barColors = ['#4f8ef7', '#f59e0b', '#f97316', '#475569'];

export function DiagnosticReport() {
  const navigate = useNavigate();
  const [briefOpen, setBriefOpen] = useState(false);
  const [saved, setSaved] = useState(false);
  const [copied, setCopied] = useState(false);
  const [shared, setShared] = useState(false);
  const { isPro } = usePlan();
  const { activeSession, selectedCase, addCase, clearSession, setSelectedCase, updateCase, updateVehicle } = useAppStore();
  const c = activeSession?.reportData ?? selectedCase ?? null;
  usePageTitle(c ? `${c.vehicle?.make || 'Report'} ${c.vehicle?.model || ''} — RootCause` : 'Diagnostic Report — RootCause');
  const [markedSolved, setMarkedSolved] = useState(() => selectedCase?.status === 'solved');
  const [showSolvedForm, setShowSolvedForm] = useState(false);
  const [fixNote, setFixNote] = useState(() => selectedCase?.outcome?.fixDescription || '');
  const isViewingHistory = !activeSession?.reportData && !!selectedCase;

  useEffect(() => {
    if (!c) {
      navigate('/diagnose', { replace: true });
      return;
    }
    // Auto-save fresh session reports immediately — no manual click needed
    if (activeSession?.reportData && !isViewingHistory) {
      void (async () => {
        try {
          const savedCase = await apiClient.saveCase(c as StoredCaseRecord);
          addCase(savedCase);
          setSelectedCase(savedCase);
        } catch {
          addCase(c);
          setSelectedCase(c);
        } finally {
          if (c.vehicle?.id) {
            const nextCaseCount = Math.max(0, (c.vehicle.caseCount || 0) + 1);
            updateVehicle(c.vehicle.id, { caseCount: nextCaseCount });
            void apiClient.patchVehicle(c.vehicle.id, { caseCount: nextCaseCount }).catch(() => {});
          }
          clearSession();
          setSaved(true);
        }
      })();
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!c) return null;

  const units = localStorage.getItem('rc_units') || 'miles';
  const urg = urgencyConfig[c.urgency] ?? urgencyConfig['caution'];
  const UrgIcon = urg.icon;

  const allChecks = c.hypotheses.flatMap(h => h.recommendedChecks);
  const uniqueChecks = allChecks.filter((ch, i, arr) => arr.findIndex(a => a.what === ch.what) === i);
  const quickWins = uniqueChecks.filter(ch => ch.costLevel === 'free' && ch.difficulty === 'easy');

  const vehicleCtx = c.vehicle ? `${c.vehicle.make} ${c.vehicle.model}` : undefined;
  const activeSystems = [...new Set(c.hypotheses.map(h => h.system))];

  const handleExport = () => {
    if (!c) return;
    const title = c.title || 'Diagnostic Report';
    const vehicle = c.vehicle ? `${c.vehicle.year} ${c.vehicle.make} ${c.vehicle.model}` : '';
    const generatedDate = new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });

    const printContent = `<!DOCTYPE html>
<html lang="en">
<head>
  <title>${title} — RootCause</title>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <style>
    *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
    :root {
      --bg: #0b0f1a; --surface: #111827; --surface2: #1e2535; --border: #1e293b;
      --text: #e2e8f0; --text-muted: #64748b; --text-dim: #94a3b8;
      --blue: #4f8ef7; --emerald: #34d399; --amber: #f59e0b; --red: #f87171;
    }
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; font-size: 13px; line-height: 1.6; color: var(--text); background: var(--bg); padding: 2.5rem 2rem; max-width: 860px; margin: 0 auto; }
    .header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 2rem; gap: 1rem; }
    .header-label { font-size: 10px; font-weight: 700; color: var(--blue); text-transform: uppercase; letter-spacing: 0.1em; margin-bottom: 6px; }
    h1 { font-size: 22px; font-weight: 800; color: #f8fafc; margin-bottom: 6px; }
    .meta { font-size: 12px; color: var(--text-muted); margin-bottom: 2px; }
    .badge { display: inline-block; padding: 4px 12px; border-radius: 999px; font-size: 11px; font-weight: 700; letter-spacing: 0.05em; text-transform: uppercase; }
    .badge-monitor { background: rgba(71,85,105,0.25); color: #94a3b8; border: 1px solid rgba(71,85,105,0.4); }
    .badge-caution { background: rgba(245,158,11,0.12); color: #fbbf24; border: 1px solid rgba(245,158,11,0.3); }
    .badge-urgent  { background: rgba(249,115,22,0.12); color: #fb923c; border: 1px solid rgba(249,115,22,0.3); }
    .badge-stop    { background: rgba(239,68,68,0.12);  color: #f87171; border: 1px solid rgba(239,68,68,0.3); }
    .section { background: var(--surface); border: 1px solid var(--border); border-radius: 12px; padding: 1.25rem 1.5rem; margin: 1rem 0; }
    .section-title { font-size: 13px; font-weight: 700; color: #f1f5f9; margin-bottom: 1rem; padding-bottom: 0.5rem; border-bottom: 1px solid var(--border); }
    .summary-box { background: var(--surface2); border: 1px solid var(--border); border-radius: 8px; padding: 1rem; }
    .summary-box p { font-size: 13px; color: #cbd5e1; line-height: 1.7; }
    .hyp { margin: 0.75rem 0; padding: 1rem; background: var(--surface2); border-radius: 8px; border-left: 3px solid var(--blue); }
    .hyp-top { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 6px; gap: 0.5rem; }
    .hyp-name { font-weight: 700; color: #f1f5f9; font-size: 13px; }
    .hyp-score { font-weight: 800; color: var(--blue); font-size: 15px; white-space: nowrap; }
    .hyp-bar { height: 4px; background: rgba(255,255,255,0.08); border-radius: 2px; margin: 8px 0; }
    .hyp-fill { height: 4px; border-radius: 2px; background: var(--blue); }
    .hyp-desc { color: var(--text-dim); font-size: 12px; margin-top: 6px; line-height: 1.6; }
    .hyp-factors { margin-top: 8px; display: flex; gap: 1rem; flex-wrap: wrap; }
    .hyp-support { font-size: 11px; color: var(--emerald); }
    .hyp-weaken { font-size: 11px; color: var(--red); }
    .hyp-checks { margin-top: 10px; }
    .hyp-checks-title { font-size: 11px; font-weight: 600; color: var(--text-muted); margin-bottom: 6px; text-transform: uppercase; letter-spacing: 0.05em; }
    .hyp-check-item { padding: 6px 8px; background: rgba(255,255,255,0.03); border: 1px solid var(--border); border-radius: 6px; margin-bottom: 4px; font-size: 11px; color: var(--text-dim); }
    .hyp-check-item strong { color: #cbd5e1; font-size: 12px; }
    .check-item { display: flex; gap: 12px; align-items: flex-start; padding: 0.75rem 0; border-bottom: 1px solid rgba(255,255,255,0.04); }
    .check-item:last-child { border-bottom: none; }
    .check-num { width: 24px; height: 24px; border-radius: 50%; background: rgba(79,142,247,0.12); border: 1px solid rgba(79,142,247,0.25); color: var(--blue); font-weight: 700; font-size: 11px; display: flex; align-items: center; justify-content: center; flex-shrink: 0; margin-top: 1px; }
    .check-what { font-weight: 600; color: #e2e8f0; font-size: 13px; margin-bottom: 3px; }
    .check-result { font-size: 12px; color: var(--text-muted); line-height: 1.5; }
    .check-tags { margin-top: 4px; display: flex; gap: 6px; flex-wrap: wrap; }
    .tag { display: inline-block; padding: 2px 8px; border-radius: 999px; font-size: 10px; font-weight: 600; }
    .tag-easy { background: rgba(52,211,153,0.1); color: #34d399; border: 1px solid rgba(52,211,153,0.2); }
    .tag-medium { background: rgba(245,158,11,0.1); color: #f59e0b; border: 1px solid rgba(245,158,11,0.2); }
    .tag-hard { background: rgba(239,68,68,0.1); color: #f87171; border: 1px solid rgba(239,68,68,0.2); }
    .tag-free { background: rgba(52,211,153,0.1); color: #34d399; border: 1px solid rgba(52,211,153,0.2); }
    .tag-low { background: rgba(96,165,250,0.1); color: #60a5fa; border: 1px solid rgba(96,165,250,0.2); }
    .tag-high { background: rgba(239,68,68,0.1); color: #f87171; border: 1px solid rgba(239,68,68,0.2); }
    .dont-item { display: flex; align-items: flex-start; gap: 10px; padding: 0.6rem 0.75rem; background: rgba(239,68,68,0.05); border: 1px solid rgba(239,68,68,0.15); border-radius: 8px; margin-bottom: 6px; font-size: 13px; color: #fca5a5; }
    .repair-item { display: flex; gap: 12px; align-items: flex-start; margin-bottom: 0.75rem; }
    .repair-num { width: 28px; height: 28px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-weight: 700; font-size: 12px; flex-shrink: 0; }
    .repair-num-low  { background: rgba(52,211,153,0.12); border: 1px solid rgba(52,211,153,0.25); color: #34d399; }
    .repair-num-med  { background: rgba(245,158,11,0.12); border: 1px solid rgba(245,158,11,0.25); color: #f59e0b; }
    .repair-num-high { background: rgba(239,68,68,0.12);  border: 1px solid rgba(239,68,68,0.25);  color: #f87171; }
    .repair-label { font-weight: 600; color: #e2e8f0; font-size: 13px; }
    .repair-desc { font-size: 12px; color: var(--text-muted); margin-top: 2px; line-height: 1.5; }
    .footer { margin-top: 2.5rem; padding-top: 1.25rem; border-top: 1px solid var(--border); font-size: 11px; color: var(--text-muted); text-align: center; line-height: 1.8; }
    .footer strong { color: var(--blue); }
    @media print {
      body { background: #fff; color: #0f172a; padding: 1rem; }
      :root { --bg: #fff; --surface: #f8fafc; --surface2: #f1f5f9; --border: #e2e8f0; --text: #0f172a; --text-muted: #64748b; --text-dim: #475569; --blue: #2563eb; --emerald: #16a34a; --amber: #d97706; --red: #dc2626; }
      .dont-item { background: #fef2f2; border-color: #fecaca; color: #991b1b; }
      .header-label { color: #2563eb; }
    }
  </style>
</head>
<body>
  <div class="header">
    <div>
      <p class="header-label">RootCause — Diagnostic Intelligence Report</p>
      <h1>${title}</h1>
      <p class="meta">${vehicle}${c.vehicle?.mileage ? ` &middot; ${c.vehicle.mileage.toLocaleString()} ${units}` : ''}</p>
      <p class="meta">Generated: ${generatedDate}</p>
      <p class="meta" style="margin-top:6px;font-size:11px;">Status: <strong style="color:var(--text-dim)">${c.status || ''}</strong></p>
    </div>
    <span class="badge badge-${c.urgency || 'caution'}">${c.urgency?.toUpperCase() || 'CAUTION'}</span>
  </div>

  <div class="section">
    <div class="section-title">Summary</div>
    <div class="summary-box"><p>${c.summary || ''}</p></div>
  </div>

  ${c.hypotheses?.length ? `
  <div class="section">
    <div class="section-title">Likely Causes &mdash; Ranked by Confidence</div>
    ${c.hypotheses.map((h, i) => {
      const colors = ['#4f8ef7','#f59e0b','#f97316','#475569'];
      const col = colors[i] || '#475569';
      return `<div class="hyp" style="border-left-color:${col}">
      <div class="hyp-top">
        <span class="hyp-name">${i + 1}. ${h.causeName}</span>
        <span class="hyp-score" style="color:${col}">${h.confidenceScore}%</span>
      </div>
      <div class="hyp-bar"><div class="hyp-fill" style="width:${h.confidenceScore}%;background:${col}"></div></div>
      <p class="hyp-desc">${h.shortExplanation}</p>
      ${(h.supportFactors?.length || h.weakeningFactors?.length) ? `<div class="hyp-factors">${h.supportFactors?.length ? `<span class="hyp-support">&#10003; ${h.supportFactors.join(' &middot; ')}</span>` : ''}${h.weakeningFactors?.length ? `<span class="hyp-weaken">&#10007; ${h.weakeningFactors.join(' &middot; ')}</span>` : ''}</div>` : ''}
      ${h.recommendedChecks?.length ? `<div class="hyp-checks"><div class="hyp-checks-title">Checks for this cause</div>${h.recommendedChecks.map(ch => `<div class="hyp-check-item"><strong>${ch.what}</strong> &mdash; ${ch.expectedResult} <span style="color:var(--text-muted)">(${ch.difficulty} &middot; ${ch.costLevel} cost)</span></div>`).join('')}</div>` : ''}
    </div>`;
    }).join('')}
  </div>` : ''}

  ${[...new Map(c.hypotheses?.flatMap(h => h.recommendedChecks).map(ch => [ch.what, ch])).values()].length ? `
  <div class="section">
    <div class="section-title">What to Check First</div>
    ${[...new Map(c.hypotheses.flatMap(h => h.recommendedChecks).map(ch => [ch.what, ch])).values()].map((ch, i) => `
    <div class="check-item">
      <div class="check-num">${i + 1}</div>
      <div>
        <div class="check-what">${ch.what}</div>
        <div class="check-result">${ch.expectedResult}</div>
        <div class="check-tags">
          <span class="tag tag-${ch.difficulty}">${ch.difficulty}</span>
          <span class="tag tag-${ch.costLevel}">${ch.costLevel} cost</span>
          ${ch.requiresGarage ? '<span class="tag" style="background:rgba(148,163,184,0.1);color:#94a3b8;border:1px solid rgba(148,163,184,0.2)">Garage recommended</span>' : ''}
        </div>
      </div>
    </div>`).join('')}
  </div>` : ''}

  ${c.doNotDoYet?.length ? `
  <div class="section">
    <div class="section-title">Do Not Do Yet</div>
    ${c.doNotDoYet.map(item => `<div class="dont-item"><span style="flex-shrink:0">&#10005;</span> ${item}</div>`).join('')}
  </div>` : ''}

  ${c.repairPathSummary?.length ? `
  <div class="section">
    <div class="section-title">Repair Cost Path</div>
    ${c.repairPathSummary.map((r, i) => {
      const cls = (r.costBand === 'free' || r.costBand === 'low') ? 'repair-num-low' : r.costBand === 'medium' ? 'repair-num-med' : 'repair-num-high';
      return `<div class="repair-item"><div class="repair-num ${cls}">${i + 1}</div><div><div class="repair-label">${r.label} <span style="font-size:11px;font-weight:400;color:var(--text-muted)">(${r.costBand})</span></div><div class="repair-desc">${r.description}</div></div></div>`;
    }).join('')}
  </div>` : ''}

  <div class="footer">
    Generated by <strong>RootCause</strong> &mdash; rootcause.app &mdash; ${generatedDate}<br>
    This report provides diagnostic guidance only. Always consult a qualified technician for safety-critical repairs.
  </div>
</body>
</html>`;

    // Open print preview — user can save as PDF directly from the browser dialog
    const printWindow = window.open('', '_blank');
    if (printWindow) {
      printWindow.document.write(printContent);
      printWindow.document.close();
      printWindow.focus();
      setTimeout(() => {
        printWindow.print();
      }, 400);
    } else {
      // Fallback: download HTML if popup blocked
      const blob = new Blob([printContent], { type: 'text/html;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `rootcause-${c.vehicle?.make || 'report'}-${new Date().toISOString().slice(0, 10)}.html`;
      a.click();
      URL.revokeObjectURL(url);
      toast.info('Print popup blocked', 'HTML file downloaded — open to print as PDF');
    }
  };

  const handleCopy = async () => {
    if (!c) return;
    const lines: string[] = [
      `ROOTCAUSE DIAGNOSTIC REPORT`,
      `Generated: ${new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}`,
      ``,
      `VEHICLE: ${c.vehicle?.year} ${c.vehicle?.make} ${c.vehicle?.model}`,
      `STATUS: ${c.urgency?.toUpperCase()} — ${c.status}`,
      ``,
      `SUMMARY`,
      `-------`,
      c.summary || '',
      ``,
      `TOP CAUSES (ranked by probability)`,
      `----------------------------------`,
      ...c.hypotheses.map((h, i) =>
        `${i + 1}. ${h.causeName} — ${h.confidenceScore}% confidence\n   ${h.shortExplanation}`
      ),
      ``,
      `REPAIR PATH`,
      `-----------`,
      ...(c.repairPathSummary || []).map((s, i) => `${i + 1}. [${s.costBand?.toUpperCase()}] ${s.label}: ${s.description}`),
      ``,
      `DO NOT DO YET`,
      `-------------`,
      ...(c.doNotDoYet || []).map(d => `• ${d}`),
      ``,
      `Generated by RootCause — rootcause.app`,
    ];
    const text = lines.join('\n');
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // fallback
      const el = document.createElement('textarea');
      el.value = text;
      document.body.appendChild(el);
      el.select();
      document.execCommand('copy');
      document.body.removeChild(el);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleShare = async () => {
    if (!c) return;
    const text = [
      `RootCause Diagnostic Report`,
      `${c.vehicle?.year} ${c.vehicle?.make} ${c.vehicle?.model}`,
      ``,
      `Most likely cause: ${c.hypotheses[0]?.causeName} (${c.hypotheses[0]?.confidenceScore}% confidence)`,
      c.hypotheses[1] ? `Also consider: ${c.hypotheses[1].causeName} (${c.hypotheses[1].confidenceScore}%)` : '',
      ``,
      c.summary || '',
      ``,
      `Generated by RootCause`,
    ].filter(Boolean).join('\n');

    try {
      if (navigator.share) {
        await navigator.share({ title: c.title, text });
      } else {
        await navigator.clipboard.writeText(text);
        setShared(true);
        setTimeout(() => setShared(false), 2000);
      }
    } catch {
      // user cancelled share — no-op
    }
  };

  const confirmSolved = () => {
    if (!c) return;
    const updates = {
      status: 'solved' as const,
      ...(fixNote.trim() ? {
        outcome: {
          id: `o_${Date.now()}`,
          caseId: c.id,
          solved: true,
          fixDescription: fixNote.trim(),
        }
      } : {}),
    };
    updateCase(c.id, updates);
    void apiClient.patchCase(c.id, updates as Partial<StoredCaseRecord>).catch(() => {});
    setMarkedSolved(true);
    setShowSolvedForm(false);
    toast.success('Case marked as solved', fixNote.trim() ? 'Fix recorded in case history' : undefined);
  };

  const handleMarkSolved = () => {
    if (!c) return;
    if (markedSolved) {
      updateCase(c.id, { status: 'unresolved' });
      void apiClient.patchCase(c.id, { status: 'unresolved' }).catch(() => {});
      setMarkedSolved(false);
      toast.success('Marked as unresolved');
      return;
    }
    setShowSolvedForm(true);
  };

  const briefData = {
    vehicle: {
      year: c.vehicle?.year ?? '',
      make: c.vehicle?.make ?? '',
      model: c.vehicle?.model ?? '',
      fuel: (c.vehicle as { fuelType?: string })?.fuelType ?? 'diesel',
      mileage: c.vehicle?.mileage ?? 0,
    },
    symptoms: c.symptomDescription || '',
    topCause: {
      name: c.hypotheses[0]?.causeName ?? '',
      confidence: c.hypotheses[0]?.confidenceScore ?? 0,
      explanation: c.hypotheses[0]?.shortExplanation ?? '',
    },
    checksToRequest: uniqueChecks.slice(0, 4).map(ch => ch.what),
    doNotAuthorise: c.doNotDoYet ?? [],
    urgency: c.urgency,
  };

  return (
    <PageTransition>
      <MechanicBriefModal open={briefOpen} onClose={() => setBriefOpen(false)} brief={briefData} />
      <div className="max-w-4xl mx-auto px-4 py-6">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          className="flex items-start justify-between gap-4 mb-6"
        >
          <div>
            <p className="text-xs font-medium text-blue-400 uppercase tracking-wider mb-1.5">Diagnostic Intelligence Report</p>
            <h1 className="text-2xl font-bold text-slate-100 mb-1">{c.title}</h1>
            <div className="flex items-center gap-2 flex-wrap mt-2">
              <div className="flex items-center gap-1.5 text-xs text-slate-500">
                <Car className="w-3.5 h-3.5" />
                {c.vehicle?.year} {c.vehicle?.make} {c.vehicle?.model} · {c.vehicle?.mileage?.toLocaleString()} {units}
              </div>
              <UrgencyBadge urgency={c.urgency} />
              {saved && (
                <span className="inline-flex items-center gap-1 text-xs text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 rounded-full px-2 py-0.5">
                  <CheckCircle className="w-3 h-3" /> Saved
                </span>
              )}
            </div>
          </div>
          <div className="flex items-center gap-2 flex-shrink-0 flex-wrap justify-end">
            {isPro
              ? <Button variant="secondary" size="sm" onClick={() => setBriefOpen(true)} icon={<ClipboardList className="w-3.5 h-3.5" />}>Mechanic Brief</Button>
              : <LockedButton feature="Mechanic Brief" label="Mechanic Brief" icon={<ClipboardList className="w-3.5 h-3.5" />} />
            }
            {isPro
              ? <Button variant="secondary" size="sm" onClick={handleExport} icon={<Printer className="w-3.5 h-3.5" />}>Export</Button>
              : <LockedButton feature="PDF Export" label="Export" icon={<Printer className="w-3.5 h-3.5" />} />
            }
            <Button variant="secondary" size="sm" onClick={handleShare} icon={shared ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Share2 className="w-3.5 h-3.5" />}>
              {shared ? 'Copied!' : 'Share'}
            </Button>
            <Button variant="secondary" size="sm" onClick={handleCopy} icon={copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}>
              {copied ? 'Copied!' : 'Copy'}
            </Button>
            <Button size="sm" onClick={() => navigate('/diagnose')} icon={<RotateCcw className="w-3.5 h-3.5" />}>New Diagnosis</Button>
          </div>
        </motion.div>

        <div className="space-y-4">
          {/* A: Summary */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.1 }}
            className={clsx('rounded-2xl border p-5', urg.bg)}
          >
            <div className="flex items-start gap-4">
              <div className={clsx('w-10 h-10 rounded-xl flex items-center justify-center border flex-shrink-0', urg.bg)}>
                <UrgIcon className={`w-5 h-5 ${urg.iconColor}`} />
              </div>
              <div className="flex-1">
                <h2 className="font-bold text-slate-100 mb-1">{urg.title}</h2>
                <p className="text-sm text-slate-400 leading-relaxed mb-3">{urg.text}</p>
                <div className="p-3 rounded-xl bg-slate-900/50 border border-slate-800/30">
                  <p className="text-xs font-medium text-slate-400 mb-1">Summary assessment</p>
                  <p className="text-sm text-slate-300 leading-relaxed">
                    {c.summary || (c.hypotheses[0]
                      ? `Based on the symptoms described, the most likely cause is ${c.hypotheses[0].causeName.toLowerCase()}. ${c.hypotheses[0].shortExplanation}`
                      : 'Diagnostic analysis complete. Review the ranked hypotheses below.'
                    )}
                  </p>
                </div>
              </div>
            </div>
          </motion.div>

          {/* A2: Car system diagram */}
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.12 }}>
            {isPro
              ? <CarSystemDiagram activeSystems={activeSystems} />
              : (
                <ProGate feature="Car System Diagram" description="Visual fault localisation showing which systems are under investigation">
                  <CarSystemDiagram activeSystems={activeSystems} />
                </ProGate>
              )
            }
          </motion.div>

          {/* B: Likely Causes */}
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.15 }}>
            <Section title="Likely Causes — Ranked by Confidence" icon={Activity} defaultOpen={true}>
              <div className="pt-4 space-y-3">
                <div className="p-4 rounded-xl bg-slate-800/30 border border-slate-700/30 mb-5 space-y-3">
                  <p className="text-xs font-medium text-slate-500">Confidence distribution</p>
                  {c.hypotheses.map((h, i) => (
                    <div key={h.id}>
                      <div className="flex justify-between items-center mb-1.5">
                        <span className="text-xs text-slate-300 font-medium">{h.causeName}</span>
                        <div className="flex items-center gap-2">
                          <SystemBadge system={h.system} />
                          <span className="text-xs font-bold" style={{ color: barColors[i] || '#475569' }}>{h.confidenceScore}%</span>
                        </div>
                      </div>
                      <AnimatedConfidenceBar score={h.confidenceScore} color={barColors[i] || '#475569'} />
                    </div>
                  ))}
                </div>
                {c.hypotheses.map((h, i) => (
                  <HypothesisCard key={h.id} hyp={h} rank={i + 1} vehicleCtx={vehicleCtx} />
                ))}
              </div>
            </Section>
          </motion.div>

          {/* C0: Quick Wins */}
          {quickWins.length > 0 && (
            <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.18 }}>
              <div className="rounded-2xl bg-emerald-500/5 border border-emerald-500/20 p-5">
                <div className="flex items-center gap-2 mb-3">
                  <Star className="w-4 h-4 text-emerald-400 fill-current" />
                  <span className="text-sm font-semibold text-emerald-400">Quick Wins — Free DIY Checks</span>
                  <span className="ml-auto text-xs text-emerald-600">{quickWins.length} check{quickWins.length > 1 ? 's' : ''} you can do right now</span>
                </div>
                <div className="space-y-2">
                  {quickWins.map((check, i) => (
                    <div key={i} className="flex items-start gap-3 p-3 rounded-xl bg-emerald-500/5 border border-emerald-500/15">
                      <div className="w-5 h-5 rounded-full bg-emerald-500/20 flex items-center justify-center flex-shrink-0 mt-0.5">
                        <span className="text-[10px] font-bold text-emerald-400">{i + 1}</span>
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-medium text-slate-200 mb-0.5">{check.what}</p>
                        <p className="text-[11px] text-slate-500 leading-snug mb-1.5">{check.expectedResult}</p>
                        <YouTubeCard
                          query={buildYouTubeQuery(check.what, vehicleCtx)}
                          title={`How to: ${check.what}`}
                          description={vehicleCtx ? `Step-by-step guide for ${vehicleCtx}` : undefined}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </motion.div>
          )}

          {/* C: What to check first */}
          <Section title="What to Check First" icon={Wrench} iconColor="text-emerald-400" iconBg="bg-emerald-500/10 border-emerald-500/20" defaultOpen={true}>
            <div className="pt-4 space-y-2">
              <div className="flex items-center gap-2 p-3 rounded-xl bg-blue-500/5 border border-blue-500/15 mb-4">
                <Info className="w-4 h-4 text-blue-400 flex-shrink-0" />
                <p className="text-xs text-slate-400">Ordered from cheapest and least invasive. Start at the top and work down.</p>
              </div>
              {uniqueChecks.map((check, i) => (
                <CheckItem key={i} check={check} n={i + 1} vehicleCtx={vehicleCtx} />
              ))}
            </div>
          </Section>

          {/* D: What not to do */}
          {c.doNotDoYet.length > 0 && (
          <Section title="What Not to Do Yet" icon={XCircle} iconColor="text-red-400" iconBg="bg-red-500/10 border-red-500/20" defaultOpen={true}>
            <div className="pt-4 space-y-2">
              {c.doNotDoYet.map((item, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, x: -12 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.07 }}
                  className="flex items-start gap-3 p-3 rounded-xl bg-red-500/5 border border-red-500/15"
                >
                  <XCircle className="w-4 h-4 text-red-400 mt-0.5 flex-shrink-0" />
                  <p className="text-sm text-slate-300">{item}</p>
                </motion.div>
              ))}
            </div>
          </Section>
          )}

          {/* E: Risk */}
          <Section title="Risk and Urgency Assessment" icon={ShieldAlert} iconColor="text-amber-400" iconBg="bg-amber-500/10 border-amber-500/20">
            <div className="pt-4 space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {[
                  { label: 'Urgency level', value: c.urgency === 'stop' ? 'Stop driving immediately' : c.urgency === 'urgent' ? 'Investigate within days' : c.urgency === 'caution' ? 'Limit driving — investigate soon' : 'Safe to monitor', ok: c.urgency === 'monitor' },
                  { label: 'Drivability', value: c.urgency === 'stop' ? 'Not drivable — stop now' : c.urgency === 'urgent' ? 'Drive with care — short trips only' : 'Drivable — avoid extended trips', ok: c.urgency === 'monitor' },
                  { label: 'Top likely cause', value: c.hypotheses[0]?.causeName || 'See hypotheses below', ok: false },
                  { label: 'Diagnosis confidence', value: `${c.hypotheses[0]?.confidenceScore ?? 0}% on top hypothesis`, ok: (c.hypotheses[0]?.confidenceScore ?? 0) >= 60 },
                ].map(({ label, value, ok }, i) => (
                  <motion.div
                    key={label}
                    initial={{ opacity: 0, y: 8 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ delay: i * 0.07 }}
                    className="flex items-start gap-3 p-3 rounded-xl bg-slate-800/30 border border-slate-700/30"
                  >
                    {ok ? <CheckCircle className="w-4 h-4 text-emerald-400 mt-0.5 flex-shrink-0" /> : <AlertTriangle className="w-4 h-4 text-amber-400 mt-0.5 flex-shrink-0" />}
                    <div>
                      <p className="text-xs text-slate-500">{label}</p>
                      <p className="text-sm font-medium text-slate-200">{value}</p>
                    </div>
                  </motion.div>
                ))}
              </div>
            </div>
          </Section>

          {/* F: Repair path */}
          {(c.repairPathSummary?.length ?? 0) > 0 && (
          <Section title="Repair Cost Path" icon={DollarSign} iconColor="text-slate-300" iconBg="bg-slate-700/30 border-slate-600/30">
            <div className="pt-4 space-y-2">
              {c.repairPathSummary?.map((item, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, x: -12 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.08 }}
                  className="flex items-start gap-3"
                >
                  <div className="flex flex-col items-center gap-1 flex-shrink-0">
                    <div className={clsx(
                      'w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold border',
                      item.costBand === 'free' || item.costBand === 'low' ? 'bg-emerald-500/15 border-emerald-500/25 text-emerald-400' :
                      item.costBand === 'medium' ? 'bg-amber-500/15 border-amber-500/25 text-amber-400' :
                      'bg-red-500/15 border-red-500/25 text-red-400'
                    )}>{i + 1}</div>
                    {i < (c.repairPathSummary?.length ?? 0) - 1 && <div className="w-px h-5 bg-slate-800" />}
                  </div>
                  <div className="flex-1 pb-3">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-sm font-medium text-slate-200">{item.label}</span>
                      <CostBadge cost={item.costBand} />
                    </div>
                    <p className="text-xs text-slate-500 leading-relaxed">{item.description}</p>
                  </div>
                </motion.div>
              ))}
            </div>
          </Section>
          )}

          {/* G: Missing info */}
          {c.missingInformation.length > 0 && (
          <Section title="Missing Information" icon={HelpCircle} iconColor="text-violet-400" iconBg="bg-violet-500/10 border-violet-500/20" defaultOpen={false}>
            <div className="pt-4 space-y-2">
              <p className="text-xs text-slate-500 mb-3">The following would improve diagnosis confidence:</p>
              {c.missingInformation.map((item, i) => (
                <div key={i} className="flex items-start gap-3 p-3 rounded-xl bg-slate-800/20 border border-slate-700/20">
                  <HelpCircle className="w-4 h-4 text-violet-400 mt-0.5 flex-shrink-0" />
                  <p className="text-sm text-slate-300">{item}</p>
                </div>
              ))}
            </div>
          </Section>
          )}

          {/* H: Diagnostic dialogue */}
          {c.questions && c.questions.length > 0 && (
            <Section title={`Diagnostic Dialogue — ${c.questions.length} question${c.questions.length !== 1 ? 's' : ''} answered`} icon={MessageSquare} iconColor="text-blue-400" iconBg="bg-blue-500/10 border-blue-500/20" defaultOpen={false}>
              <div className="pt-4 space-y-3">
                <p className="text-xs text-slate-500 mb-4">The answers you gave during the session that shaped this diagnosis.</p>
                {c.questions.map((q, i) => (
                  <motion.div
                    key={i}
                    initial={{ opacity: 0, y: 8 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ delay: i * 0.06 }}
                    className="p-3 rounded-xl bg-slate-800/20 border border-slate-700/20 space-y-2"
                  >
                    <div className="flex items-start gap-2">
                      <div className="w-5 h-5 rounded-md bg-blue-600/15 border border-blue-500/20 flex items-center justify-center flex-shrink-0 mt-0.5">
                        <MessageSquare className="w-2.5 h-2.5 text-blue-400" />
                      </div>
                      <p className="text-xs font-medium text-slate-300 leading-snug">{q.question}</p>
                    </div>
                    <div className="ml-7">
                      <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-blue-600/10 border border-blue-500/20 text-blue-300 text-xs font-medium">
                        <Check className="w-3 h-3" />
                        {q.answer}
                      </div>
                    </div>
                  </motion.div>
                ))}
              </div>
            </Section>
          )}

          {/* I: Save / History */}
          <div className="rounded-2xl bg-slate-900/60 border border-slate-800/40 p-5 space-y-4">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="font-semibold text-slate-100 mb-1">
                  {isViewingHistory ? (markedSolved ? 'Case Solved' : 'Case History') : saved ? 'Case Saved' : 'Save This Case'}
                </h3>
                <p className="text-sm text-slate-400">
                  {isViewingHistory
                    ? markedSolved
                      ? 'This case is marked as solved.'
                      : 'Viewing a saved case from your history.'
                    : saved
                    ? 'This case has been saved to your history.'
                    : 'Keep this in your history. Return to add updates, mark it solved, or keep refining.'}
                </p>
              </div>
              <div className="flex items-center gap-2 flex-shrink-0 flex-wrap justify-end">
                {isViewingHistory && (
                  <Button
                    variant={markedSolved ? 'secondary' : 'ghost'}
                    size="sm"
                    onClick={handleMarkSolved}
                    icon={<CheckSquare className={`w-3.5 h-3.5 ${markedSolved ? 'text-emerald-400' : ''}`} />}
                  >
                    {markedSolved ? 'Solved ✓' : 'Mark Solved'}
                  </Button>
                )}
                {!isViewingHistory && (
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => navigate('/cases')}
                    icon={<ArrowRight className="w-3.5 h-3.5" />}
                  >
                    {saved ? 'Saved — View Cases' : 'View Cases'}
                  </Button>
                )}
                {isViewingHistory && (
                  <Button variant="secondary" size="sm" onClick={() => navigate('/cases')} icon={<ArrowRight className="w-3.5 h-3.5" />}>
                    Back to Cases
                  </Button>
                )}
                <Button size="sm" onClick={() => navigate('/diagnose')} iconRight={<ArrowRight className="w-3.5 h-3.5" />}>New Diagnosis</Button>
              </div>
            </div>

            {/* Inline "what fixed it?" form */}
            {showSolvedForm && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="border-t border-slate-800/40 pt-4 space-y-3"
              >
                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1.5">What fixed it? <span className="text-slate-600 font-normal">(optional)</span></label>
                  <textarea
                    value={fixNote}
                    onChange={e => setFixNote(e.target.value)}
                    placeholder="e.g. Replaced the DPF pressure sensor, cleared codes. Fault has not returned."
                    rows={2}
                    className="w-full bg-slate-800/60 border border-slate-700/60 text-slate-200 rounded-xl px-3 py-2.5 text-sm placeholder-slate-600 focus:border-blue-500/60 focus:outline-none resize-none"
                  />
                </div>
                <div className="flex items-center justify-end gap-2">
                  <button onClick={() => setShowSolvedForm(false)} className="text-xs text-slate-500 hover:text-slate-300 transition-colors px-2 py-1">
                    Cancel
                  </button>
                  <Button size="sm" onClick={confirmSolved} icon={<CheckCircle className="w-3.5 h-3.5" />}>
                    Confirm solved
                  </Button>
                </div>
              </motion.div>
            )}

            {/* Existing fix note (if already solved with a note) */}
            {markedSolved && !showSolvedForm && selectedCase?.outcome?.fixDescription && (
              <div className="border-t border-slate-800/40 pt-3 flex items-start gap-2">
                <CheckCircle className="w-3.5 h-3.5 text-emerald-400 mt-0.5 flex-shrink-0" />
                <p className="text-xs text-emerald-300/80 leading-relaxed">{selectedCase.outcome.fixDescription}</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </PageTransition>
  );
}
