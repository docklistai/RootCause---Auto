import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { clsx } from 'clsx';
import {
  Clock, Search, ChevronRight, Car, CheckCircle, Plus, Lock,
  Trash2, MoreVertical, CheckSquare, RotateCcw, ArrowUpDown
} from 'lucide-react';
import { Badge, UrgencyBadge, StatusBadge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { PageTransition } from '../components/ui/PageTransition';
import { toast } from '../components/ui/Toast';
import { useAppStore } from '../store/useAppStore';
import type { DiagnosticCase } from '../types';
import { usePlan } from '../store/useSubscriptionStore';
import { ProBadge, LockedButton } from '../components/ui/ProGate';
import { usePageTitle } from '../lib/usePageTitle';
import { apiClient } from '../lib/api';

function CaseCard({ c, onClick, index, onDelete, onToggleSolved }: {
  c: DiagnosticCase, onClick: () => void, index: number,
  onDelete: () => void, onToggleSolved: () => void
}) {
  const topHypothesis = c.hypotheses[0];
  const [menuOpen, setMenuOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const isSolved = c.status === 'solved';

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, delay: index * 0.06 }}
      className="relative"
    >
      <div
        className="w-full text-left p-5 rounded-2xl bg-slate-900/60 border border-slate-800/40 hover:border-slate-700/60 transition-colors group cursor-pointer"
        onClick={onClick}
      >
        <div className="flex items-start gap-4">
          <div className="w-10 h-10 rounded-xl bg-slate-800/60 border border-slate-700/40 flex items-center justify-center flex-shrink-0">
            <Car className="w-5 h-5 text-slate-400" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between gap-2 mb-1">
              <h3 className="font-semibold text-slate-100 text-sm leading-snug group-hover:text-white transition-colors pr-8">{c.title}</h3>
              <StatusBadge status={c.status} />
            </div>
            <p className="text-xs text-slate-500 mb-3">
              {c.vehicle?.year} {c.vehicle?.make} {c.vehicle?.model}
              {c.vehicle?.nickname && ` · "${c.vehicle.nickname}"`}
            </p>

            {topHypothesis && (
              <div className="flex items-center gap-2 mb-3">
                <div className="h-1 bg-slate-800 rounded-full overflow-hidden w-20">
                  <motion.div
                    className="h-full rounded-full bg-blue-500"
                    initial={{ width: 0 }}
                    animate={{ width: `${topHypothesis.confidenceScore}%` }}
                    transition={{ duration: 0.7, delay: index * 0.06 + 0.2 }}
                  />
                </div>
                <span className="text-xs text-slate-400 font-medium truncate">{topHypothesis.causeName}</span>
                <span className="text-xs text-blue-400 font-bold ml-auto">{topHypothesis.confidenceScore}%</span>
              </div>
            )}

            {c.outcome && (
              <div className="flex items-center gap-1.5 mb-2">
                <CheckCircle className="w-3.5 h-3.5 text-emerald-400" />
                <span className="text-xs text-emerald-400">{c.outcome.fixDescription}</span>
              </div>
            )}

            <div className="flex items-center gap-2 flex-wrap">
              <UrgencyBadge urgency={c.urgency} />
              {c.warningLights.slice(0, 2).map(l => (
                <Badge key={l} variant="warning" size="sm">{l}</Badge>
              ))}
              {c.warningLights.length > 2 && (
                <span className="text-xs text-slate-600">+{c.warningLights.length - 2}</span>
              )}
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-slate-600 group-hover:text-slate-400 transition-colors mt-1 flex-shrink-0" />
        </div>

        <div className="flex items-center justify-between mt-4 pt-3 border-t border-slate-800/30">
          <span className="text-xs text-slate-600">
            {new Date(c.createdAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}
          </span>
          <div className="flex items-center gap-1.5">
            <span className="text-xs text-slate-600">{c.hypotheses.length} hypotheses</span>
            <span className="text-slate-700">·</span>
            <span className="text-xs text-slate-600">{c.questions.length} questions</span>
          </div>
        </div>
      </div>

      {/* Action menu button */}
      <div className="absolute top-4 right-12">
        <button
          onClick={e => { e.stopPropagation(); setMenuOpen(v => !v); setConfirmDelete(false); }}
          className="p-1.5 rounded-lg text-slate-600 hover:text-slate-400 hover:bg-slate-800/60 transition-colors"
        >
          <MoreVertical className="w-4 h-4" />
        </button>

        <AnimatePresence>
          {menuOpen && (
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: -4 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: -4 }}
              transition={{ duration: 0.15 }}
              className="absolute right-0 top-8 z-20 w-44 bg-[#0e1015] border border-slate-700/60 rounded-xl shadow-xl overflow-hidden"
              onClick={e => e.stopPropagation()}
            >
              <button
                onClick={() => { onToggleSolved(); setMenuOpen(false); }}
                className="w-full flex items-center gap-2.5 px-3 py-2.5 text-xs text-slate-300 hover:bg-slate-800/60 transition-colors"
              >
                {isSolved
                  ? <><RotateCcw className="w-3.5 h-3.5 text-slate-400" /> Mark as Unresolved</>
                  : <><CheckSquare className="w-3.5 h-3.5 text-emerald-400" /> Mark as Solved</>
                }
              </button>
              <div className="border-t border-slate-800/60" />
              {confirmDelete ? (
                <div className="px-3 py-2.5 space-y-1.5">
                  <p className="text-xs text-red-400 font-medium">Delete this case?</p>
                  <div className="flex items-center gap-1.5">
                    <button onClick={() => setConfirmDelete(false)} className="flex-1 text-xs text-slate-500 hover:text-slate-300 transition-colors py-1">Cancel</button>
                    <button onClick={() => { onDelete(); setMenuOpen(false); }} className="flex-1 text-xs font-medium text-red-400 hover:text-red-300 bg-red-500/10 rounded-lg py-1 transition-colors">Delete</button>
                  </div>
                </div>
              ) : (
                <button
                  onClick={() => setConfirmDelete(true)}
                  className="w-full flex items-center gap-2.5 px-3 py-2.5 text-xs text-red-400 hover:bg-red-500/8 transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Delete Case
                </button>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  );
}

const filterOptions = ['All', 'Unresolved', 'In Progress', 'Solved'];
const sortOptions = ['Newest', 'Oldest', 'Urgency'] as const;
type SortOption = typeof sortOptions[number];

const urgencyOrder: Record<string, number> = { stop: 0, urgent: 1, caution: 2, monitor: 3 };

export function SavedCases() {
  usePageTitle('Saved Cases — RootCause');
  const navigate = useNavigate();
  const { cases, setCases, setSelectedCase, removeCase, updateCase, updateVehicle } = useAppStore();
  const { isPro, limits } = usePlan();
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('All');
  const [sort, setSort] = useState<SortOption>('Newest');
  const atLimit = !isPro && cases.length >= limits.maxSavedCases;

  useEffect(() => {
    void (async () => {
      try {
        const backendCases = await apiClient.listCases();
        setCases(backendCases as DiagnosticCase[]);
      } catch {
        // local store remains the fallback source of truth if backend is unavailable
      }
    })();
  }, [setCases]);

  const filtered = cases
    .filter(c => {
      const matchSearch = !search ||
        c.title.toLowerCase().includes(search.toLowerCase()) ||
        c.vehicle?.make?.toLowerCase().includes(search.toLowerCase()) ||
        c.vehicle?.model?.toLowerCase().includes(search.toLowerCase());
      const matchFilter = filter === 'All' ||
        (filter === 'Unresolved' && c.status === 'unresolved') ||
        (filter === 'In Progress' && c.status === 'in_progress') ||
        (filter === 'Solved' && c.status === 'solved');
      return matchSearch && matchFilter;
    })
    .sort((a, b) => {
      if (sort === 'Newest') return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      if (sort === 'Oldest') return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
      if (sort === 'Urgency') return (urgencyOrder[a.urgency] ?? 3) - (urgencyOrder[b.urgency] ?? 3);
      return 0;
    });

  return (
    <PageTransition>
      <div className="max-w-3xl mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-8">
          <div>
            <p className="text-blue-400 text-xs font-medium uppercase tracking-wider mb-2">Case History</p>
            <div className="flex items-center gap-2 mb-1">
              <h1 className="text-2xl font-bold text-slate-100">Saved Cases</h1>
              {isPro && <ProBadge small />}
            </div>
            <p className="text-slate-400 text-sm">
              {cases.length} case{cases.length !== 1 ? 's' : ''} saved
              {!isPro && <span className="text-slate-600"> · Free plan: {limits.maxSavedCases} max</span>}
            </p>
          </div>
          {atLimit
            ? <LockedButton feature="Unlimited Case History" label="New Case" icon={<Plus className="w-3.5 h-3.5" />} />
            : <Button onClick={() => navigate('/diagnose')} icon={<Plus className="w-4 h-4" />}>New Case</Button>
          }
        </div>

        <div className="flex items-center gap-3 mb-5 flex-wrap">
          <div className="relative flex-1 min-w-48">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-600" />
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search cases..."
              className="w-full bg-slate-800/60 border border-slate-700/60 text-slate-200 rounded-xl pl-9 pr-4 py-2.5 text-sm placeholder-slate-600 focus:border-blue-500/60 focus:outline-none"
            />
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-800/40 border border-slate-700/40">
              {filterOptions.map(f => (
                <button
                  key={f}
                  onClick={() => setFilter(f)}
                  className={clsx(
                    'px-3 py-1.5 rounded-lg text-xs font-medium transition-all',
                    filter === f ? 'bg-slate-700 text-slate-100' : 'text-slate-500 hover:text-slate-300'
                  )}
                >
                  {f}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-1.5 pl-2 border-l border-slate-700/40">
              <ArrowUpDown className="w-3 h-3 text-slate-600" />
              <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-800/40 border border-slate-700/40">
                {sortOptions.map(s => (
                  <button
                    key={s}
                    onClick={() => setSort(s)}
                    className={clsx(
                      'px-2.5 py-1.5 rounded-lg text-xs font-medium transition-all',
                      sort === s ? 'bg-slate-700 text-slate-100' : 'text-slate-500 hover:text-slate-300'
                    )}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {cases.length > 0 && <div className="grid grid-cols-3 gap-3 mb-6">
          {[
            { label: 'Unresolved', count: cases.filter(c => c.status === 'unresolved').length, color: 'text-amber-400' },
            { label: 'In Progress', count: cases.filter(c => c.status === 'in_progress').length, color: 'text-blue-400' },
            { label: 'Solved', count: cases.filter(c => c.status === 'solved').length, color: 'text-emerald-400' },
          ].map(({ label, count, color }, i) => (
            <motion.div
              key={label}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.07 }}
              className="p-3 rounded-xl bg-slate-900/40 border border-slate-800/40 text-center"
            >
              <p className={`text-2xl font-bold ${color} mb-0.5`}>{count}</p>
              <p className="text-xs text-slate-600">{label}</p>
            </motion.div>
          ))}
        </div>}

        {atLimit && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-5 p-4 rounded-xl border border-amber-500/20 bg-amber-500/5 flex items-center justify-between gap-3"
          >
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-amber-500/15 flex items-center justify-center flex-shrink-0">
                <Lock className="w-4 h-4 text-amber-400" />
              </div>
              <div>
                <p className="text-sm font-medium text-amber-300">Case limit reached</p>
                <p className="text-xs text-slate-500">Free plan stores up to {limits.maxSavedCases} cases. Upgrade to save unlimited diagnostics.</p>
              </div>
            </div>
            <LockedButton feature="Unlimited Case History" label="Upgrade" icon={<Plus className="w-3.5 h-3.5" />} />
          </motion.div>
        )}

        {filtered.length > 0 ? (
          <div className="space-y-3">
            {filtered.map((c, i) => (
              <CaseCard
                key={c.id}
                c={c}
                index={i}
                onClick={() => { setSelectedCase(c); navigate('/report'); }}
                onDelete={() => {
                  if (c.vehicle?.id) {
                    const nextCaseCount = Math.max(0, (c.vehicle.caseCount || 0) - 1);
                    updateVehicle(c.vehicle.id, { caseCount: nextCaseCount });
                    void apiClient.patchVehicle(c.vehicle.id, { caseCount: nextCaseCount }).catch(() => {});
                  }
                  removeCase(c.id);
                  void apiClient.deleteCase(c.id).catch(() => {});
                  toast.success('Case deleted');
                }}
                onToggleSolved={() => {
                  const next = c.status === 'solved' ? 'unresolved' : 'solved';
                  updateCase(c.id, { status: next });
                  void apiClient.patchCase(c.id, { status: next }).catch(() => {});
                  toast.success(next === 'solved' ? 'Marked as solved' : 'Marked as unresolved');
                }}
              />
            ))}
          </div>
        ) : (
          <div className="text-center py-16">
            <div className="w-14 h-14 rounded-2xl bg-slate-800/60 border border-slate-700/40 flex items-center justify-center mx-auto mb-4">
              <Clock className="w-7 h-7 text-slate-600" />
            </div>
            <h3 className="font-semibold text-slate-300 mb-1">
              {search || filter !== 'All' ? 'No matching cases' : 'No cases saved yet'}
            </h3>
            <p className="text-sm text-slate-500 mb-4">
              {search || filter !== 'All' ? 'Try adjusting your search or filter' : 'Start your first diagnosis to build a case history.'}
            </p>
            {!search && filter === 'All' && (
              <Button onClick={() => navigate('/diagnose')}>Start First Diagnosis</Button>
            )}
          </div>
        )}
      </div>
    </PageTransition>
  );
}
