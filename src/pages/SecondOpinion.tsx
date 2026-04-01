import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { clsx } from 'clsx';
import {
  ShieldCheck, AlertTriangle, XCircle, CheckCircle,
  DollarSign, Search, Zap, Info, ChevronRight
} from 'lucide-react';
import { Button } from '../components/ui/Button';
import { PageTransition } from '../components/ui/PageTransition';
import { toast } from '../components/ui/Toast';
import { useAppStore } from '../store/useAppStore';
import type { DiagnosticContext } from '../lib/claude';
import { usePlan } from '../store/useSubscriptionStore';
import { LockedButton, ProBadge } from '../components/ui/ProGate';
import { usePageTitle } from '../lib/usePageTitle';
import { apiClient } from '../lib/api';
import type { DiagnosticIntake } from '../../shared/contracts';

interface SecondOpinionResult {
  verdict: 'looks_correct' | 'uncertain' | 'questionable' | 'likely_wrong';
  confidence: number;
  reasoning: string;
  fits_symptoms: boolean;
  fit_explanation: string;
  concerns: string[];
  what_to_verify: string[];
  alternative_causes: string[];
  cost_assessment: string;
  cost_note: string;
  recommendation: string;
}

function ElapsedTimer() {
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setSeconds(s => s + 1), 1000);
    return () => clearInterval(id);
  }, []);
  return <span className="tabular-nums text-slate-700 text-xs">{seconds}s</span>;
}

const verdictConfig = {
  looks_correct: {
    icon: CheckCircle,
    color: 'text-emerald-400',
    bg: 'bg-emerald-500/8 border-emerald-500/25',
    label: 'Diagnosis looks correct',
    sub: 'The proposed diagnosis is consistent with your symptoms.',
  },
  uncertain: {
    icon: AlertTriangle,
    color: 'text-amber-400',
    bg: 'bg-amber-500/8 border-amber-500/25',
    label: 'Uncertain — verify first',
    sub: 'The diagnosis could be right, but there are questions worth asking.',
  },
  questionable: {
    icon: AlertTriangle,
    color: 'text-orange-400',
    bg: 'bg-orange-500/8 border-orange-500/25',
    label: 'Questionable — proceed with caution',
    sub: 'This diagnosis has issues. Get more information before authorising.',
  },
  likely_wrong: {
    icon: XCircle,
    color: 'text-red-400',
    bg: 'bg-red-500/10 border-red-500/30',
    label: 'Likely incorrect diagnosis',
    sub: 'The proposed diagnosis does not align well with your described symptoms.',
  },
};

const costColors = {
  reasonable: 'text-emerald-400',
  high: 'text-amber-400',
  very_high: 'text-red-400',
  cannot_assess: 'text-slate-500',
};

const EXAMPLE_SCENARIOS = [
  {
    label: 'DPF replacement quote',
    diagnosis: 'Blocked DPF — needs replacement',
    fix: 'Replace DPF unit',
    quote: '£1,200',
    symptoms: 'Car goes into limp mode after motorway driving. DPF and engine light on.',
  },
  {
    label: 'Rough idle — coil packs',
    diagnosis: 'Faulty coil packs causing rough idle',
    fix: 'Replace all 4 coil packs',
    quote: '£380',
    symptoms: 'Rough idle when cold, fine when warm. No warning lights.',
  },
  {
    label: 'Overheating — head gasket',
    diagnosis: 'Head gasket failure',
    fix: 'Full head gasket replacement',
    quote: '£1,800',
    symptoms: 'Temperature gauge rising. White smoke from exhaust.',
  },
];

const DEMO_SECOND_OPINION: SecondOpinionResult = {
  verdict: 'uncertain',
  confidence: 62,
  reasoning: 'DPF regeneration failure is a legitimate diagnosis for these symptoms, but replacement is rarely the correct first step. A blocked DPF is usually the result of excessive short-journey driving preventing passive regeneration. Before replacement is considered, an active forced regeneration attempt and root-cause check (EGR valve condition, DPF pressure sensor, swirl flaps) should be performed — these are far cheaper interventions that are frequently overlooked.',
  fits_symptoms: true,
  fit_explanation: 'Limp mode triggered after motorway driving combined with a DPF warning light is consistent with a DPF that cannot complete passive regeneration. The symptoms fit the fault, but the proposed fix jumps ahead of more targeted and significantly cheaper diagnostics.',
  concerns: [
    'No mention of attempting a forced/active regeneration before recommending replacement (cost: ~£80 vs £1,200+)',
    'Quote does not address whether the root cause of DPF blockage has been identified — a new DPF fitted without fixing the cause will block again',
    'EGR valve condition, swirl flap operation, and DPF differential pressure sensor readings are not mentioned',
  ],
  what_to_verify: [
    'Ask if a forced regeneration has been attempted and what the outcome was',
    'Request the live DPF soot loading percentage — above 90% typically means cleaning/regen is needed, not replacement',
    'Ask whether the EGR valve and DPF differential pressure sensor have been tested and confirmed working',
    'Get a second quote — DPF replacement on most vehicles should be achievable for £600–£900 fitted',
  ],
  alternative_causes: [
    'Blocked DPF that can be cleared with a forced regeneration or professional clean (typically £150–£250)',
    'Faulty DPF differential pressure sensor giving false blockage readings',
    'Blocked EGR cooler preventing the combustion temperatures needed for regeneration',
  ],
  cost_assessment: 'high',
  cost_note: '£1,200 is at the top end for DPF work. If the DPF can be cleaned or regenerated, costs should be significantly lower. Do not authorise replacement without exploring cheaper options first.',
  recommendation: 'Do not authorise DPF replacement yet. Insist on a forced regeneration attempt first, request live soot load percentage, and confirm the root cause of DPF failure is identified and will be addressed. If regeneration genuinely fails and the DPF is confirmed beyond recovery, get at least one additional quote before proceeding.',
};

export function SecondOpinion() {
  usePageTitle('Second Opinion — RootCause');
  const { vehicles, cases } = useAppStore();
  const { isPro } = usePlan();
  const [selectedVehicleId, setSelectedVehicleId] = useState('');
  const [mechanicDiagnosis, setMechanicDiagnosis] = useState('');
  const [proposedFix, setProposedFix] = useState('');
  const [quoteAmount, setQuoteAmount] = useState('');
  const [symptoms, setSymptoms] = useState('');
  const [analysing, setAnalysing] = useState(false);
  const [result, setResult] = useState<SecondOpinionResult | null>(null);
  const [usedFreeCheck, setUsedFreeCheck] = useState(false);

  const loadExample = (ex: typeof EXAMPLE_SCENARIOS[0]) => {
    setMechanicDiagnosis(ex.diagnosis);
    setProposedFix(ex.fix);
    setQuoteAmount(ex.quote);
    setSymptoms(ex.symptoms);
    setResult(null);
  };

  const loadFromCase = (caseId: string) => {
    const c = cases.find(x => x.id === caseId);
    if (!c) return;
    setSymptoms(c.symptomDescription || '');
    if (c.vehicle) {
      const v = vehicles.find(v => v.make === c.vehicle!.make && v.model === c.vehicle!.model);
      if (v) setSelectedVehicleId(v.id);
    }
    setMechanicDiagnosis('');
    setProposedFix('');
    setQuoteAmount('');
    setResult(null);
  };

  const handleAnalyse = async () => {
    if (!mechanicDiagnosis || !symptoms) {
      toast.warning('Fill in diagnosis and symptoms');
      return;
    }
    if (!isPro && usedFreeCheck) {
      toast.warning('Free limit reached', 'Upgrade to Pro for unlimited Second Opinion checks');
      return;
    }
    setAnalysing(true);
    setResult(null);

    const vehicle = vehicles.find(v => v.id === selectedVehicleId) || vehicles[0];
    const ctx: DiagnosticContext = {
      vehicle: {
        make: vehicle?.make || 'Unknown',
        model: vehicle?.model || 'Unknown',
        year: vehicle?.year || 2020,
        fuel: vehicle?.fuelType || 'petrol',
        transmission: vehicle?.transmission || 'manual',
        mileage: vehicle?.mileage || 0,
      },
      symptomDescription: symptoms,
      warningLights: [],
      conditions: [],
      recentWork: [],
      isDrivable: null,
      restartFix: null,
    };
    const backendIntake: DiagnosticIntake = {
      vehicle: {
        make: String(ctx.vehicle.make),
        model: String(ctx.vehicle.model),
        year: Number(ctx.vehicle.year) || new Date().getFullYear(),
        fuel: String(ctx.vehicle.fuel),
        transmission: String(ctx.vehicle.transmission),
        mileage: Number(ctx.vehicle.mileage) || 0,
      },
      symptomDescription: ctx.symptomDescription,
      warningLights: ctx.warningLights,
      conditions: ctx.conditions,
      recentWork: ctx.recentWork,
      isDrivable: ctx.isDrivable,
      restartFix: ctx.restartFix,
    };

    try {
      const backendResult = await apiClient.analyzeSecondOpinion({
        mechanicDiagnosis,
        proposedFix,
        quoteAmount,
        intake: backendIntake,
      });
      setResult({
        verdict: backendResult.verdict,
        confidence: backendResult.confidence,
        reasoning: backendResult.reasoning,
        fits_symptoms: backendResult.fitsSymptoms,
        fit_explanation: backendResult.fitExplanation,
        concerns: backendResult.concerns,
        what_to_verify: backendResult.whatToVerify,
        alternative_causes: backendResult.alternativeCauses,
        cost_assessment: backendResult.costAssessment,
        cost_note: backendResult.costNote,
        recommendation: backendResult.recommendation,
      });
      setAnalysing(false);
      if (!isPro) setUsedFreeCheck(true);
      toast.success('Evaluated via RootCause API', 'Second Opinion is now running against the backend scaffold');
    } catch {
      // Demo mode — show a sample second opinion
      await new Promise(r => setTimeout(r, 1200));
      setResult(DEMO_SECOND_OPINION);
      setAnalysing(false);
      toast.info('Demo mode', 'Start the RootCause API for live analysis');
    }
  };

  const V = result ? verdictConfig[result.verdict] : null;
  const VIcon = V?.icon;

  return (
    <PageTransition>
      <div className="max-w-3xl mx-auto px-4 py-8">
        <div className="mb-6">
          <p className="text-blue-400 text-xs font-medium uppercase tracking-wider mb-2">Diagnostic Tool</p>
          <div className="flex items-center gap-2 mb-1">
            <h1 className="text-2xl font-bold text-slate-100">Second Opinion</h1>
            {isPro && <ProBadge small />}
          </div>
          <p className="text-slate-400 text-sm max-w-xl">
            A mechanic has given you a diagnosis and quote. Tell RootCause what they said and what your car is doing — we'll evaluate whether it makes sense before you spend.
          </p>
        </div>

        {/* Free tier limit banner */}
        {!isPro && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            className={`mb-5 p-3 rounded-xl border flex items-center justify-between gap-3 ${usedFreeCheck ? 'border-amber-500/30 bg-amber-500/8' : 'border-slate-700/40 bg-slate-800/20'}`}
          >
            <p className={`text-xs ${usedFreeCheck ? 'text-amber-400' : 'text-slate-500'}`}>
              {usedFreeCheck
                ? 'Free limit reached — 1 Second Opinion check used. Upgrade for unlimited checks.'
                : 'Free plan: 1 Second Opinion check. Unlimited with Pro.'}
            </p>
            <LockedButton feature="Unlimited Second Opinion" label="Upgrade" className="flex-shrink-0 !text-[11px] !px-2.5 !py-1.5" />
          </motion.div>
        )}

        {/* Load from saved case */}
        {cases.length > 0 && (
          <div className="mb-4">
            <p className="text-xs text-slate-600 mb-2">Pre-fill from a saved case:</p>
            <select
              onChange={e => { if (e.target.value) loadFromCase(e.target.value); e.target.value = ''; }}
              className="w-full bg-slate-800/60 border border-slate-700/60 text-slate-400 rounded-xl px-3 py-2 text-sm focus:border-blue-500/60 focus:outline-none"
            >
              <option value="">— select a saved case —</option>
              {cases.slice(0, 10).map(c => (
                <option key={c.id} value={c.id} className="bg-slate-900 text-slate-200">
                  {c.vehicle?.make} {c.vehicle?.model} · {c.symptomDescription.slice(0, 60)}{c.symptomDescription.length > 60 ? '…' : ''}
                </option>
              ))}
            </select>
          </div>
        )}

        {/* Example shortcuts */}
        <div className="mb-5">
          <p className="text-xs text-slate-600 mb-2">Try an example:</p>
          <div className="flex flex-wrap gap-2">
            {EXAMPLE_SCENARIOS.map(ex => (
              <button
                key={ex.label}
                onClick={() => loadExample(ex)}
                className="px-3 py-1.5 text-xs text-slate-400 hover:text-slate-200 bg-slate-800/40 hover:bg-slate-700/40 border border-slate-700/40 rounded-lg transition-colors"
              >
                {ex.label}
              </button>
            ))}
          </div>
        </div>

        {/* Input form */}
        <div className="p-5 rounded-2xl bg-slate-900/60 border border-slate-800/40 mb-5 space-y-4">
          {vehicles.length > 0 && (
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1.5">Your vehicle</label>
              <select value={selectedVehicleId} onChange={e => setSelectedVehicleId(e.target.value)}
                className="w-full bg-slate-800/60 border border-slate-700/60 text-slate-200 rounded-xl px-3 py-2.5 text-sm focus:border-blue-500/60 focus:outline-none">
                <option value="" className="bg-slate-900">Select a vehicle (recommended)</option>
                {vehicles.map(v => (
                  <option key={v.id} value={v.id} className="bg-slate-900">
                    {v.year} {v.make} {v.model}{v.nickname ? ` — "${v.nickname}"` : ''}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1.5">What the mechanic says is wrong</label>
              <input value={mechanicDiagnosis} onChange={e => setMechanicDiagnosis(e.target.value)}
                placeholder="e.g. Blocked DPF — needs replacement"
                className="w-full bg-slate-800/60 border border-slate-700/60 text-slate-200 rounded-xl px-3 py-2.5 text-sm placeholder-slate-600 focus:border-blue-500/60 focus:outline-none" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1.5">Proposed fix</label>
              <input value={proposedFix} onChange={e => setProposedFix(e.target.value)}
                placeholder="e.g. Replace DPF unit"
                className="w-full bg-slate-800/60 border border-slate-700/60 text-slate-200 rounded-xl px-3 py-2.5 text-sm placeholder-slate-600 focus:border-blue-500/60 focus:outline-none" />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1.5">Quote amount <span className="text-slate-600 font-normal">(optional)</span></label>
            <input value={quoteAmount} onChange={e => setQuoteAmount(e.target.value)}
              placeholder="e.g. £850 or $1,200"
              className="w-full bg-slate-800/60 border border-slate-700/60 text-slate-200 rounded-xl px-3 py-2.5 text-sm placeholder-slate-600 focus:border-blue-500/60 focus:outline-none" />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1.5">What your car is actually doing</label>
            <textarea value={symptoms} onChange={e => setSymptoms(e.target.value)} rows={3}
              placeholder="Describe your symptoms honestly — what you notice, when it happens, any warning lights..."
              className="w-full bg-slate-800/60 border border-slate-700/60 text-slate-200 rounded-xl px-3 py-2.5 text-sm placeholder-slate-600 focus:border-blue-500/60 focus:outline-none resize-none" />
          </div>

          <div className="flex items-start gap-2 p-3 rounded-xl bg-blue-500/5 border border-blue-500/15">
            <Info className="w-4 h-4 text-blue-400 mt-0.5 flex-shrink-0" />
            <p className="text-xs text-slate-400 leading-relaxed">
              RootCause will evaluate whether the proposed diagnosis logically fits your symptoms, flag concerns, and tell you what to verify before authorising any repair.
            </p>
          </div>

          <Button fullWidth size="lg" onClick={handleAnalyse} loading={analysing}
            disabled={!mechanicDiagnosis || !symptoms || (!isPro && usedFreeCheck)} icon={<ShieldCheck className="w-4 h-4" />}>
            {analysing ? 'Evaluating diagnosis...' : 'Get Second Opinion'}
          </Button>

        </div>

        {/* Result */}
        <AnimatePresence>
          {analysing && !result && (
            <motion.div key="loading" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="flex items-center gap-4 p-5 rounded-2xl bg-slate-900/60 border border-slate-800/40">
              <div className="w-8 h-8 rounded-full border border-blue-500/30 border-t-blue-500 animate-spin flex-shrink-0" />
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <p className="text-sm font-medium text-slate-200">Evaluating the proposed diagnosis...</p>
                  <ElapsedTimer />
                </div>
                <p className="text-xs text-slate-500 mt-0.5">Cross-referencing symptoms with proposed fault and checking common misdiagnosis patterns</p>
              </div>
            </motion.div>
          )}

          {result && V && VIcon && (
            <motion.div key="result" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
              {/* Verdict */}
              <div className={clsx('rounded-2xl border p-5', V.bg)}>
                <div className="flex items-start gap-4">
                  <div className={clsx('w-12 h-12 rounded-2xl flex items-center justify-center border flex-shrink-0', V.bg)}>
                    <VIcon className={clsx('w-6 h-6', V.color)} />
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2 flex-wrap mb-1">
                      <h2 className={clsx('font-bold text-lg', V.color)}>{V.label}</h2>
                      <span className={clsx('text-sm font-medium px-2 py-0.5 rounded-full border', V.bg, V.color)}>
                        {result.confidence}% confidence
                      </span>
                    </div>
                    <p className="text-sm text-slate-400 mb-3">{V.sub}</p>
                    <div className="p-3 rounded-xl bg-slate-900/50 border border-slate-800/30">
                      <p className="text-sm text-slate-300 leading-relaxed">{result.reasoning}</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Fit assessment */}
              <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800/40">
                <div className="flex items-center gap-2 mb-2">
                  {result.fits_symptoms
                    ? <CheckCircle className="w-4 h-4 text-emerald-400" />
                    : <XCircle className="w-4 h-4 text-red-400" />}
                  <span className={clsx('text-sm font-semibold', result.fits_symptoms ? 'text-emerald-400' : 'text-red-400')}>
                    {result.fits_symptoms ? 'Diagnosis fits your symptoms' : 'Diagnosis does not fit your symptoms'}
                  </span>
                </div>
                <p className="text-sm text-slate-400 leading-relaxed">{result.fit_explanation}</p>
              </div>

              {/* Cost */}
              {result.cost_note && (
                <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800/40 flex items-start gap-3">
                  <DollarSign className={clsx('w-4 h-4 mt-0.5 flex-shrink-0', costColors[result.cost_assessment as keyof typeof costColors] || 'text-slate-500')} />
                  <div>
                    <p className={clsx('text-sm font-semibold mb-0.5', costColors[result.cost_assessment as keyof typeof costColors] || 'text-slate-400')}>
                      Cost: {result.cost_assessment?.replace('_', ' ')}
                    </p>
                    <p className="text-sm text-slate-400">{result.cost_note}</p>
                  </div>
                </div>
              )}

              {/* Concerns */}
              {result.concerns.length > 0 && (
                <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800/40 space-y-2">
                  <div className="flex items-center gap-2 mb-1">
                    <AlertTriangle className="w-4 h-4 text-amber-400" />
                    <p className="text-sm font-semibold text-amber-400">Concerns</p>
                  </div>
                  {result.concerns.map((c, i) => (
                    <div key={i} className="flex items-start gap-2 p-2.5 rounded-lg bg-amber-500/5 border border-amber-500/15">
                      <AlertTriangle className="w-3.5 h-3.5 text-amber-400 mt-0.5 flex-shrink-0" />
                      <p className="text-xs text-slate-300">{c}</p>
                    </div>
                  ))}
                </div>
              )}

              {/* What to verify */}
              {result.what_to_verify.length > 0 && (
                <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800/40 space-y-2">
                  <div className="flex items-center gap-2 mb-1">
                    <Search className="w-4 h-4 text-blue-400" />
                    <p className="text-sm font-semibold text-blue-400">Verify before authorising</p>
                  </div>
                  {result.what_to_verify.map((v, i) => (
                    <div key={i} className="flex items-start gap-2 p-2.5 rounded-lg bg-blue-500/5 border border-blue-500/15">
                      <span className="text-xs font-bold text-blue-600 mt-0.5 flex-shrink-0">{i + 1}.</span>
                      <p className="text-xs text-slate-300">{v}</p>
                    </div>
                  ))}
                </div>
              )}

              {/* Alternatives */}
              {result.alternative_causes.length > 0 && (
                <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800/40 space-y-1.5">
                  <p className="text-sm font-semibold text-slate-300 mb-2">Other possible causes worth ruling out</p>
                  {result.alternative_causes.map((a, i) => (
                    <div key={i} className="flex items-start gap-2">
                      <ChevronRight className="w-3.5 h-3.5 text-slate-600 mt-0.5 flex-shrink-0" />
                      <p className="text-xs text-slate-400">{a}</p>
                    </div>
                  ))}
                </div>
              )}

              {/* Recommendation */}
              <div className="p-4 rounded-2xl bg-slate-800/40 border border-slate-700/40">
                <div className="flex items-center gap-2 mb-2">
                  <Zap className="w-4 h-4 text-blue-400" />
                  <p className="text-sm font-semibold text-slate-100">RootCause recommends</p>
                </div>
                <p className="text-sm text-slate-300 leading-relaxed">{result.recommendation}</p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {!result && !analysing && (
          <div className="text-center py-10">
            <div className="w-12 h-12 rounded-2xl bg-slate-800/60 border border-slate-700/40 flex items-center justify-center mx-auto mb-3">
              <ShieldCheck className="w-6 h-6 text-slate-600" />
            </div>
            <p className="text-sm font-medium text-slate-500 mb-1">Enter the mechanic's diagnosis above</p>
            <p className="text-xs text-slate-700">RootCause will evaluate it against your symptoms</p>
          </div>
        )}
      </div>
    </PageTransition>
  );
}
