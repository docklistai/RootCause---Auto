import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAppStore } from '../store/useAppStore';
import { streamFaultExplanation } from '../lib/claude';
import { motion, AnimatePresence } from 'framer-motion';
import { clsx } from 'clsx';
import {
  BookOpen, AlertTriangle, XCircle, ChevronRight, ChevronLeft,
  Key, TrendingDown, Activity, Thermometer, Battery, Wind,
  Waves, Shuffle, ArrowRight, ShieldAlert, Zap, Car
} from 'lucide-react';
import { usePageTitle } from '../lib/usePageTitle';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { PageTransition } from '../components/ui/PageTransition';
import { faultTypes } from '../data/sampleData';
import type { FaultType } from '../types';
import { YouTubeCard } from '../components/diagnostic/YouTubeCard';

const iconMap: Record<string, React.ElementType> = {
  key: Key, 'alert-triangle': AlertTriangle, 'trending-down': TrendingDown,
  activity: Activity, thermometer: Thermometer, 'alert-circle': AlertTriangle,
  battery: Battery, wind: Wind, waves: Waves, shuffle: Shuffle,
};

const colorMap = [
  'text-blue-400 bg-blue-500/10 border-blue-500/20',
  'text-amber-400 bg-amber-500/10 border-amber-500/20',
  'text-orange-400 bg-orange-500/10 border-orange-500/20',
  'text-violet-400 bg-violet-500/10 border-violet-500/20',
  'text-red-400 bg-red-500/10 border-red-500/20',
  'text-yellow-400 bg-yellow-500/10 border-yellow-500/20',
  'text-emerald-400 bg-emerald-500/10 border-emerald-500/20',
  'text-slate-300 bg-slate-500/10 border-slate-500/20',
  'text-cyan-400 bg-cyan-500/10 border-cyan-500/20',
  'text-pink-400 bg-pink-500/10 border-pink-500/20',
];

function FaultDetail({ fault, color, onBack }: { fault: FaultType, color: string, onBack: () => void }) {
  const navigate = useNavigate();
  const Icon = iconMap[fault.icon] || BookOpen;
  const { vehicles } = useAppStore();
  const [aiVehicleIdx, setAiVehicleIdx] = useState(0);
  const [aiText, setAiText] = useState('');
  const [aiLoading, setAiLoading] = useState(false);

  const handleExplainForCar = async () => {
    const v = vehicles[aiVehicleIdx];
    if (!v) return;
    setAiText('');
    setAiLoading(true);
    await streamFaultExplanation(
      fault.title,
      fault.description,
      { make: v.make, model: v.model, year: v.year, fuel: v.fuelType },
      (chunk) => {
        if (chunk.type === 'text' && chunk.text) setAiText(t => t + chunk.text);
        if (chunk.type === 'done' || chunk.type === 'error') setAiLoading(false);
      }
    );
  };

  return (
    <motion.div
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -20 }}
      transition={{ duration: 0.3 }}
    >
      <div className="flex items-center justify-between mb-6">
        <button onClick={onBack} className="flex items-center gap-1.5 text-sm text-slate-400 hover:text-slate-200 transition-colors">
          <ChevronLeft className="w-4 h-4" />
          Back to Learn
        </button>
        <button
          onClick={() => navigate('/diagnose')}
          className="flex items-center gap-1.5 text-xs font-medium text-blue-400 hover:text-blue-300 bg-blue-500/8 hover:bg-blue-500/12 border border-blue-500/20 hover:border-blue-500/35 px-3 py-1.5 rounded-lg transition-all"
        >
          <ArrowRight className="w-3.5 h-3.5" />
          Diagnose this
        </button>
      </div>

      <div className={clsx('flex items-center gap-4 p-5 rounded-2xl border mb-6 bg-opacity-5', color.replace(/text-\S+/, '').replace(/bg-\S+/, '').trim(), 'bg-slate-900/40')}>
        <div className={clsx('w-12 h-12 rounded-2xl flex items-center justify-center border', color)}>
          <Icon className="w-6 h-6" />
        </div>
        <div>
          <div className="flex items-center gap-2 mb-1">
            <h1 className="text-xl font-bold text-slate-100">{fault.title}</h1>
            {fault.isUrgent && <Badge variant="danger">Urgent</Badge>}
          </div>
          <p className="text-sm text-slate-400">{fault.description}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
        <div className="p-5 rounded-2xl bg-slate-900/60 border border-slate-800/40">
          <div className="flex items-center gap-2 mb-3">
            <Activity className="w-4 h-4 text-blue-400" />
            <h2 className="font-semibold text-slate-100 text-sm">Common causes</h2>
          </div>
          <ul className="space-y-2">
            {fault.commonCauses.map((cause, i) => (
              <motion.li key={i} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.06 }}
                className="flex items-start gap-2 text-sm text-slate-300">
                <span className="text-blue-400 flex-shrink-0 mt-1">·</span>
                {cause}
              </motion.li>
            ))}
          </ul>
        </div>

        <div className="p-5 rounded-2xl bg-slate-900/60 border border-slate-800/40">
          <div className="flex items-center gap-2 mb-3">
            <XCircle className="w-4 h-4 text-red-400" />
            <h2 className="font-semibold text-slate-100 text-sm">Common misdiagnoses</h2>
          </div>
          <ul className="space-y-2">
            {fault.misdiagnoses.map((m, i) => (
              <motion.li key={i} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.06 }}
                className="flex items-start gap-2 text-sm text-slate-300">
                <span className="text-red-400 flex-shrink-0 mt-1">·</span>
                {m}
              </motion.li>
            ))}
          </ul>
        </div>
      </div>

      <div className={clsx('p-4 rounded-2xl border flex items-start gap-3 mb-4',
        fault.isUrgent ? 'bg-red-500/5 border-red-500/20' : 'bg-amber-500/5 border-amber-500/15')}>
        <ShieldAlert className={clsx('w-5 h-5 mt-0.5 flex-shrink-0', fault.isUrgent ? 'text-red-400' : 'text-amber-400')} />
        <div>
          <p className={clsx('text-sm font-semibold mb-0.5', fault.isUrgent ? 'text-red-300' : 'text-amber-300')}>
            {fault.isUrgent ? 'Act immediately' : 'Urgency guidance'}
          </p>
          <p className="text-sm text-slate-400">{fault.urgencyNote}</p>
        </div>
      </div>

      {/* YouTube tutorials section */}
      <div className="mb-4 p-5 rounded-2xl bg-slate-900/60 border border-slate-800/40">
        <div className="flex items-center gap-2 mb-3">
          <div className="w-5 h-5 rounded-sm bg-red-600 flex items-center justify-center">
            <svg viewBox="0 0 24 24" className="w-3 h-3 fill-white"><path d="M8 5v14l11-7z"/></svg>
          </div>
          <h2 className="font-semibold text-slate-100 text-sm">Watch & Learn</h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <YouTubeCard
            query={`${fault.title} explained how to diagnose`}
            title={`${fault.title} — How to diagnose`}
            description="Step-by-step diagnostic guide"
          />
          <YouTubeCard
            query={`${fault.title} common causes symptoms`}
            title={`${fault.title} — Common causes & symptoms`}
            description="What to look for"
          />
          {fault.commonCauses[0] && (
            <YouTubeCard
              query={`how to check ${fault.commonCauses[0]}`}
              title={`How to check: ${fault.commonCauses[0].length > 40 ? fault.commonCauses[0].slice(0, 40) + '…' : fault.commonCauses[0]}`}
              description="DIY inspection guide"
            />
          )}
          <YouTubeCard
            query={`${fault.title} misdiagnosis avoid costly mistakes`}
            title={`Avoid misdiagnosing ${fault.title}`}
            description="Common expensive mistakes"
          />
        </div>
      </div>

      {/* Explain for my car — AI contextualisation */}
      {vehicles.length > 0 && (
        <div className="mb-4 p-4 rounded-2xl bg-slate-900/60 border border-slate-800/40">
          <div className="flex items-center gap-2 mb-3">
            <div className="w-6 h-6 rounded-md bg-blue-600/15 border border-blue-500/20 flex items-center justify-center flex-shrink-0">
              <Zap className="w-3 h-3 text-blue-400" />
            </div>
            <p className="text-sm font-semibold text-slate-200">Explain for my car</p>
          </div>
          <div className="flex items-center gap-2 mb-3 flex-wrap">
            {vehicles.map((v, i) => (
              <button
                key={v.id}
                onClick={() => { setAiVehicleIdx(i); setAiText(''); }}
                className={clsx(
                  'flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-all',
                  aiVehicleIdx === i
                    ? 'bg-blue-600/15 border-blue-500/30 text-blue-300'
                    : 'bg-slate-800/40 border-slate-700/40 text-slate-500 hover:text-slate-300'
                )}
              >
                <Car className="w-3 h-3" />
                {v.year} {v.make} {v.model}
              </button>
            ))}
          </div>
          {aiText ? (
            <p className="text-sm text-slate-300 leading-relaxed">{aiText}{aiLoading && <span className="animate-pulse ml-0.5 text-blue-400">▍</span>}</p>
          ) : (
            <button
              onClick={handleExplainForCar}
              disabled={aiLoading}
              className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-blue-600/10 border border-blue-500/20 text-blue-400 text-xs font-medium hover:bg-blue-600/15 transition-colors disabled:opacity-50"
            >
              {aiLoading ? <><span className="w-3 h-3 border border-blue-400/40 border-t-blue-400 rounded-full animate-spin" />Explaining...</> : <><Zap className="w-3.5 h-3.5" />Explain how this affects my {vehicles[aiVehicleIdx]?.make} {vehicles[aiVehicleIdx]?.model}</>}
            </button>
          )}
        </div>
      )}

      <Button size="lg" fullWidth onClick={() => navigate('/diagnose')} iconRight={<ArrowRight className="w-4 h-4" />}>
        Diagnose this fault type
      </Button>
    </motion.div>
  );
}

export function Learn() {
  usePageTitle('Learn — RootCause');
  const [selected, setSelected] = useState<FaultType | null>(null);
  const selectedIdx = faultTypes.findIndex(f => f.id === selected?.id);
  const selectedColor = selectedIdx >= 0 ? colorMap[selectedIdx % colorMap.length] : '';

  return (
    <PageTransition>
      <div className="max-w-3xl mx-auto px-4 py-8">
        <AnimatePresence mode="wait">
          {selected ? (
            <FaultDetail key="detail" fault={selected} color={selectedColor} onBack={() => setSelected(null)} />
          ) : (
            <motion.div key="list" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <div className="mb-8">
                <p className="text-blue-400 text-xs font-medium uppercase tracking-wider mb-2">Learn</p>
                <h1 className="text-2xl font-bold text-slate-100 mb-1">Common Fault Types</h1>
                <p className="text-slate-400 text-sm max-w-lg">Understanding what your car is doing is the first step to knowing what it needs.</p>
              </div>

              <div className="p-4 rounded-2xl bg-blue-500/5 border border-blue-500/15 flex items-start gap-3 mb-6">
                <BookOpen className="w-4 h-4 text-blue-400 mt-0.5 flex-shrink-0" />
                <p className="text-sm text-slate-400 leading-relaxed">
                  These guides explain common causes and where people go wrong. For a full structured diagnosis of your specific vehicle, use the Start Diagnosis flow.
                </p>
              </div>

              <div className="space-y-2">
                {faultTypes.map((fault, i) => {
                  const Icon = iconMap[fault.icon] || BookOpen;
                  const color = colorMap[i % colorMap.length];
                  return (
                    <motion.button
                      key={fault.id}
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.3, delay: i * 0.05 }}
                      whileHover={{ x: 4 }}
                      onClick={() => setSelected(fault)}
                      className="group w-full text-left p-5 rounded-2xl bg-slate-900/60 border border-slate-800/40 hover:border-slate-700/60 transition-colors"
                    >
                      <div className="flex items-start gap-4">
                        <div className={clsx('w-10 h-10 rounded-xl flex items-center justify-center border flex-shrink-0', color)}>
                          <Icon className="w-5 h-5" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <h3 className="font-semibold text-slate-100 text-sm group-hover:text-white transition-colors">{fault.title}</h3>
                            {fault.isUrgent && <Badge variant="danger" size="sm">Urgent</Badge>}
                          </div>
                          <p className="text-xs text-slate-500 leading-relaxed line-clamp-2">{fault.description}</p>
                        </div>
                        <ChevronRight className="w-4 h-4 text-slate-600 group-hover:text-slate-400 transition-colors mt-1 flex-shrink-0" />
                      </div>
                    </motion.button>
                  );
                })}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </PageTransition>
  );
}
