import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { clsx } from 'clsx';
import {
  Cpu, X, ChevronDown,
  AlertTriangle, CheckCircle, XCircle, Info, Zap
} from 'lucide-react';
import { Button } from '../components/ui/Button';
import { PageTransition } from '../components/ui/PageTransition';
import { toast } from '../components/ui/Toast';
import { YouTubeCard } from '../components/diagnostic/YouTubeCard';
import { usePlan } from '../store/useSubscriptionStore';
import { LockedButton } from '../components/ui/ProGate';
import { useAppStore } from '../store/useAppStore';
import type { DiagnosticContext } from '../lib/claude';
import { OBDConnector } from '../components/ui/OBDConnector';
import { usePageTitle } from '../lib/usePageTitle';
import { apiClient } from '../lib/api';
import type { DiagnosticIntake } from '../../shared/contracts';

interface OBDCodeResult {
  code: string;
  title: string;
  what_it_means: string;
  common_causes: Array<{ cause: string; likelihood: string; explanation: string }>;
  common_misdiagnoses: string[];
  first_checks: string[];
  urgency: string;
  urgency_note: string;
}

interface OBDAnalysisResult {
  codes: OBDCodeResult[];
  combined_pattern?: string;
  priority_code?: string;
}

const urgencyConfig = {
  monitor: { color: 'text-slate-400', bg: 'bg-slate-700/20 border-slate-600/30', label: 'Monitor' },
  caution: { color: 'text-amber-400', bg: 'bg-amber-500/8 border-amber-500/20', label: 'Caution' },
  urgent: { color: 'text-orange-400', bg: 'bg-orange-500/8 border-orange-500/20', label: 'Urgent' },
  stop: { color: 'text-red-400', bg: 'bg-red-500/10 border-red-500/25', label: 'Stop Driving' },
};

const likelihoodColor = {
  high: 'text-red-400',
  medium: 'text-amber-400',
  low: 'text-slate-500',
};

function CodeCard({ result, index }: { result: OBDCodeResult; index: number }) {
  const [open, setOpen] = useState(index === 0);
  const urg = urgencyConfig[result.urgency as keyof typeof urgencyConfig] || urgencyConfig.caution;

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.1 }}
      className="rounded-2xl bg-slate-900/60 border border-slate-800/40 overflow-hidden"
    >
      <button
        onClick={() => setOpen(o => !o)}
        className="w-full flex items-center gap-3 p-4 text-left hover:bg-slate-800/20 transition-colors"
      >
        <div className="flex items-center gap-3 flex-1 min-w-0">
          <span className="font-mono text-sm font-bold text-blue-400 bg-blue-500/10 border border-blue-500/20 rounded-lg px-2.5 py-1 flex-shrink-0">
            {result.code}
          </span>
          <div className="min-w-0">
            <p className="font-semibold text-slate-100 text-sm truncate">{result.title}</p>
            <p className="text-xs text-slate-500 truncate mt-0.5">{result.what_it_means}</p>
          </div>
        </div>
        <div className="flex items-center gap-2 flex-shrink-0">
          <span className={clsx('text-xs font-medium px-2 py-0.5 rounded-full border', urg.bg, urg.color)}>
            {urg.label}
          </span>
          <motion.div animate={{ rotate: open ? 180 : 0 }} transition={{ duration: 0.2 }}>
            <ChevronDown className="w-4 h-4 text-slate-600" />
          </motion.div>
        </div>
      </button>

      <motion.div
        initial={false}
        animate={{ height: open ? 'auto' : 0, opacity: open ? 1 : 0 }}
        transition={{ duration: 0.3, ease: 'easeOut' }}
        style={{ overflow: 'hidden' }}
      >
        <div className="px-4 pb-5 pt-1 border-t border-slate-800/30 space-y-4">
          {/* What it really means */}
          <div className="p-3 rounded-xl bg-slate-800/30 border border-slate-700/30">
            <p className="text-xs font-medium text-slate-400 mb-1">What this code actually means</p>
            <p className="text-sm text-slate-200 leading-relaxed">{result.what_it_means}</p>
          </div>

          {/* Common causes ranked */}
          <div>
            <p className="text-xs font-medium text-slate-500 mb-2">Likely causes — ranked</p>
            <div className="space-y-2">
              {result.common_causes.map((c, i) => (
                <div key={i} className="flex items-start gap-3 p-3 rounded-xl bg-slate-800/20 border border-slate-700/20">
                  <span className="text-xs font-bold text-slate-600 mt-0.5 w-4 flex-shrink-0">#{i + 1}</span>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-0.5 flex-wrap">
                      <span className="text-sm font-medium text-slate-200">{c.cause}</span>
                      <span className={clsx('text-xs font-medium', likelihoodColor[c.likelihood as keyof typeof likelihoodColor] || 'text-slate-500')}>
                        {c.likelihood} likelihood
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 leading-relaxed">{c.explanation}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Do not do */}
          {result.common_misdiagnoses.length > 0 && (
            <div>
              <div className="flex items-center gap-1.5 mb-2">
                <XCircle className="w-3.5 h-3.5 text-red-400" />
                <p className="text-xs font-medium text-red-400">Common expensive mistakes</p>
              </div>
              <div className="space-y-1.5">
                {result.common_misdiagnoses.map((m, i) => (
                  <div key={i} className="flex items-start gap-2 p-2.5 rounded-lg bg-red-500/5 border border-red-500/15">
                    <XCircle className="w-3.5 h-3.5 text-red-400 mt-0.5 flex-shrink-0" />
                    <p className="text-xs text-slate-300">{m}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* First checks */}
          {result.first_checks.length > 0 && (
            <div>
              <div className="flex items-center gap-1.5 mb-2">
                <CheckCircle className="w-3.5 h-3.5 text-emerald-400" />
                <p className="text-xs font-medium text-emerald-400">What to check first</p>
              </div>
              <div className="space-y-2">
                {result.first_checks.map((check, i) => (
                  <div key={i} className="p-2.5 rounded-lg bg-emerald-500/5 border border-emerald-500/15 space-y-2">
                    <div className="flex items-start gap-2">
                      <span className="text-xs font-bold text-emerald-600 mt-0.5 flex-shrink-0">{i + 1}.</span>
                      <p className="text-xs text-slate-300">{check}</p>
                    </div>
                    <YouTubeCard
                      query={`how to ${check} OBD fault code ${result.code}`}
                      title={`How to: ${check.slice(0, 50)}${check.length > 50 ? '...' : ''}`}
                      description={`${result.code} — step-by-step guide`}
                    />
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Urgency note */}
          <div className={clsx('p-3 rounded-xl border flex items-start gap-2', urg.bg)}>
            <AlertTriangle className={clsx('w-4 h-4 mt-0.5 flex-shrink-0', urg.color)} />
            <p className={clsx('text-xs leading-relaxed', urg.color)}>{result.urgency_note}</p>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}

function ElapsedTimer() {
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setSeconds(s => s + 1), 1000);
    return () => clearInterval(id);
  }, []);
  return <span className="tabular-nums text-slate-700 text-xs">{seconds}s</span>;
}

const COMMON_CODES = ['P0420', 'P2002', 'P0171', 'P0300', 'P2181', 'P0087', 'P0101', 'P244A', 'P0401', 'P0700'];

const DEMO_OBD_RESULT: OBDAnalysisResult = {
  codes: [
    {
      code: 'P0420',
      title: 'Catalyst System Efficiency Below Threshold (Bank 1)',
      what_it_means: 'The downstream oxygen sensor is detecting that the catalytic converter is no longer converting exhaust gases efficiently enough. This is the ECU flagging a worn or failing cat — not necessarily a complete failure.',
      common_causes: [
        { cause: 'Worn catalytic converter', likelihood: 'high', explanation: 'On high-mileage vehicles the catalyst substrate degrades naturally. At 80k+ miles this is the most common root cause.' },
        { cause: 'Faulty downstream O2 sensor', likelihood: 'medium', explanation: 'A lazy or failed post-cat O2 sensor gives false efficiency readings. Far cheaper than the cat — always rule this out first.' },
        { cause: 'Exhaust leak near catalytic converter', likelihood: 'medium', explanation: 'A small exhaust leak upstream of the post-cat sensor pulls in fresh oxygen and skews the reading, making a good cat look bad.' },
        { cause: 'Engine running rich (fuel poisoning cat)', likelihood: 'low', explanation: 'Chronic rich running from a bad injector or fuel pressure regulator can contaminate and destroy a catalytic converter over time.' },
      ],
      common_misdiagnoses: [
        'Replacing the catalytic converter before checking the O2 sensor — the sensor is ~£40, the cat can be £400+',
        'Ignoring exhaust leaks and fitting a new cat that then fails from the same underlying issue',
      ],
      first_checks: [
        'Check downstream O2 sensor live data — it should oscillate minimally compared to the upstream sensor',
        'Inspect the exhaust manifold and downpipe for cracks or leaks with the engine running',
        'Check for pending codes like P0136 or P0137 that might indicate sensor issues',
      ],
      urgency: 'caution',
      urgency_note: 'Safe to drive for now, but do not ignore this. A failing cat causes poor fuel economy, failed emissions tests, and eventual overheating. Diagnose within the next few weeks.',
    },
  ],
};

const DEMO_OBD_MULTI_RESULT: OBDAnalysisResult = {
  codes: [
    {
      code: 'P0171',
      title: 'System Too Lean (Bank 1)',
      what_it_means: 'The engine is running lean — too much air and not enough fuel in the mixture. The ECU is compensating as much as it can but the trim has hit its limit.',
      common_causes: [
        { cause: 'Vacuum or intake air leak', likelihood: 'high', explanation: 'Any unmetered air entering after the MAF sensor richens the air-fuel ratio. Listen for hissing at idle and check all hoses and the intake manifold gasket.' },
        { cause: 'Dirty or faulty MAF sensor', likelihood: 'high', explanation: 'A contaminated MAF underreports airflow, causing the ECU to inject too little fuel. Try cleaning with MAF cleaner spray first.' },
        { cause: 'Clogged fuel injectors or weak fuel pump', likelihood: 'medium', explanation: 'Insufficient fuel delivery causes lean conditions, especially under load at higher RPM.' },
      ],
      common_misdiagnoses: [
        'Replacing O2 sensors when the real cause is a vacuum leak or dirty MAF',
        'Chasing fuel injectors before ruling out cheap fixes like the MAF sensor',
      ],
      first_checks: [
        'Spray carburetor cleaner around vacuum hoses with engine running — RPM will change if there is a leak',
        'Clean the MAF sensor with specialist cleaner (£8) and clear the code — retest before buying anything',
      ],
      urgency: 'caution',
      urgency_note: 'Running lean long-term can cause engine damage. Diagnose promptly — start with the free checks above.',
    },
    {
      code: 'P0300',
      title: 'Random / Multiple Cylinder Misfire Detected',
      what_it_means: 'The ECU has detected misfires across multiple cylinders or cannot isolate the misfire to a single cylinder. This indicates a systemic issue rather than a single component failure.',
      common_causes: [
        { cause: 'Worn spark plugs', likelihood: 'high', explanation: 'Old or fouled plugs are the most common cause of random misfires. Check service history for when they were last replaced.' },
        { cause: 'Lean mixture from P0171 causing misfires', likelihood: 'high', explanation: 'These two codes together strongly suggest the lean condition is causing combustion instability. Fix P0171 first.' },
        { cause: 'Faulty ignition coil(s)', likelihood: 'medium', explanation: 'A weak coil may fire inconsistently across temperature and load cycles, causing random misfires.' },
      ],
      common_misdiagnoses: [
        'Replacing coil packs without checking spark plugs first',
        'Replacing injectors before addressing the lean condition causing the misfires',
      ],
      first_checks: [
        'Check spark plug condition and gap — if over 40k miles, replace all plugs first',
        'Address the P0171 lean condition — resolving it may clear the misfires entirely',
      ],
      urgency: 'urgent',
      urgency_note: 'Misfires cause catalytic converter damage if left unresolved. Limit driving and address soon — start with spark plugs as they are cheap and high probability.',
    },
  ],
  combined_pattern: 'The P0171 lean code and P0300 random misfire are almost certainly linked. A lean mixture causes incomplete combustion and misfires. Resolve the lean condition first (MAF sensor, vacuum leaks) — the misfire code may clear itself.',
  priority_code: 'Address P0171 first — fixing the lean condition is likely to resolve the P0300 misfires without further parts.',
};

export function OBDCodes() {
  usePageTitle('OBD Code Analyser — RootCause');
  const { vehicles } = useAppStore();
  const { isPro, limits } = usePlan();
  const [codes, setCodes] = useState<string[]>([]);
  const [input, setInput] = useState('');
  const [symptom, setSymptom] = useState('');
  const [selectedVehicleId, setSelectedVehicleId] = useState('');
  const [analysing, setAnalysing] = useState(false);
  const [result, setResult] = useState<OBDAnalysisResult | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const addCode = (code: string) => {
    const clean = code.toUpperCase().trim();
    if (!clean || codes.includes(clean)) return;
    if (!isPro && codes.length >= limits.maxOBDCodes) return; // enforce limit
    setCodes(c => [...c, clean]);
    setInput('');
    inputRef.current?.focus();
  };

  const removeCode = (code: string) => setCodes(c => c.filter(x => x !== code));

  const handleInputKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      if (input.trim()) addCode(input);
    }
  };

  const handleAnalyse = async () => {
    if (codes.length === 0) { toast.warning('Add at least one code'); return; }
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
      symptomDescription: symptom || 'No symptoms described',
      warningLights: codes,
      conditions: [],
      recentWork: [],
      isDrivable: null,
      restartFix: null,
      obdCodes: codes,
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
      obdCodes: ctx.obdCodes,
    };

    try {
      const backendResult = await apiClient.analyzeObd({ codes, intake: backendIntake });
      setResult({
        codes: backendResult.codes.map((code) => ({
          code: code.code,
          title: code.title,
          what_it_means: code.whatItMeans,
          common_causes: code.likelyCauses.map((cause) => ({
            cause: cause.cause,
            likelihood: cause.likelihood,
            explanation: cause.explanation,
          })),
          common_misdiagnoses: code.commonMisdiagnoses,
          first_checks: code.firstChecks,
          urgency: code.urgency,
          urgency_note: code.urgencyNote,
        })),
        combined_pattern: backendResult.combinedPattern,
        priority_code: backendResult.priorityCode,
      });
      setAnalysing(false);
      toast.success('Analysed via RootCause API', 'OBD analysis is now being served from the backend scaffold');
    } catch {
      // Demo mode — show a sample analysis
      await new Promise(r => setTimeout(r, 900));
      const demo = codes.length > 1 ? DEMO_OBD_MULTI_RESULT : {
        ...DEMO_OBD_RESULT,
        codes: [{ ...DEMO_OBD_RESULT.codes[0], code: codes[0] || 'P0420' }],
      };
      setResult(demo);
      setAnalysing(false);
      toast.info('Demo mode', 'Start the RootCause API for live analysis');
    }
  };

  return (
    <PageTransition>
      <div className="max-w-3xl mx-auto px-4 py-8">
        <div className="mb-8">
          <p className="text-blue-400 text-xs font-medium uppercase tracking-wider mb-2">Diagnostic Tool</p>
          <h1 className="text-2xl font-bold text-slate-100 mb-1">OBD Code Intelligence</h1>
          <p className="text-slate-400 text-sm max-w-xl">
            Paste your fault codes and get a contextual interpretation — not just generic definitions, but what they likely mean for your specific vehicle and symptoms.
          </p>
        </div>

        <OBDConnector onCodesFound={(newCodes) => {
          newCodes.forEach(code => addCode(code));
        }} />

        {/* Input panel */}
        <div className="p-5 rounded-2xl bg-slate-900/60 border border-slate-800/40 mb-5 space-y-4">
          {/* Vehicle selector */}
          {vehicles.length > 0 && (
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1.5">Vehicle (optional)</label>
              <select
                value={selectedVehicleId}
                onChange={e => setSelectedVehicleId(e.target.value)}
                className="w-full bg-slate-800/60 border border-slate-700/60 text-slate-200 rounded-xl px-3 py-2.5 text-sm focus:border-blue-500/60 focus:outline-none"
              >
                <option value="" className="bg-slate-900">Select a vehicle (improves accuracy)</option>
                {vehicles.map(v => (
                  <option key={v.id} value={v.id} className="bg-slate-900">
                    {v.year} {v.make} {v.model}{v.nickname ? ` — "${v.nickname}"` : ''}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Code input */}
          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1.5">Fault codes</label>
            <div className="flex items-center gap-2 flex-wrap p-3 rounded-xl bg-slate-800/60 border border-slate-700/60 min-h-12 focus-within:border-blue-500/60 transition-colors">
              {codes.map(code => (
                <motion.span
                  key={code}
                  initial={{ opacity: 0, scale: 0.85 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.85 }}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-blue-600/15 border border-blue-500/30 text-blue-300 rounded-lg text-sm font-mono font-medium"
                >
                  {code}
                  <button onClick={() => removeCode(code)} className="hover:text-red-400 transition-colors">
                    <X className="w-3 h-3" />
                  </button>
                </motion.span>
              ))}
              <input
                ref={inputRef}
                value={input}
                onChange={e => setInput(e.target.value.toUpperCase())}
                onKeyDown={handleInputKeyDown}
                placeholder={codes.length === 0 ? 'Type code e.g. P2002, then Enter' : 'Add another...'}
                className="flex-1 min-w-24 bg-transparent text-slate-200 text-sm placeholder-slate-600 outline-none font-mono"
              />
            </div>
            <div className="flex items-center justify-between mt-1.5">
              <p className="text-xs text-slate-600">Press Enter or comma after each code</p>
              {!isPro && (
                <p className="text-xs text-slate-600">
                  Free: <span className={codes.length >= limits.maxOBDCodes ? 'text-amber-500' : 'text-slate-500'}>{codes.length}/{limits.maxOBDCodes}</span> code
                  {' '}— <LockedButton feature="Multi-code OBD" label="add more" className="inline-flex !px-1.5 !py-0.5 text-[10px]" />
                </p>
              )}
            </div>
          </div>

          {/* Quick codes */}
          <div>
            <p className="text-xs text-slate-600 mb-2">Common codes — click to add:</p>
            <div className="flex flex-wrap gap-1.5">
              {COMMON_CODES.filter(c => !codes.includes(c)).map(c => (
                <button
                  key={c}
                  onClick={() => addCode(c)}
                  className="px-2 py-0.5 text-xs font-mono text-slate-500 hover:text-slate-300 bg-slate-800/40 hover:bg-slate-700/40 border border-slate-700/40 rounded transition-colors"
                >
                  {c}
                </button>
              ))}
            </div>
          </div>

          {/* Optional symptom context */}
          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1.5">
              Symptom context <span className="text-slate-600 font-normal">(optional — improves accuracy)</span>
            </label>
            <input
              value={symptom}
              onChange={e => setSymptom(e.target.value)}
              placeholder="e.g. Car goes into limp mode on motorway"
              className="w-full bg-slate-800/60 border border-slate-700/60 text-slate-200 rounded-xl px-3 py-2.5 text-sm placeholder-slate-600 focus:border-blue-500/60 focus:outline-none"
            />
          </div>

          <Button
            fullWidth
            size="lg"
            onClick={handleAnalyse}
            loading={analysing}
            disabled={codes.length === 0}
            icon={<Cpu className="w-4 h-4" />}
          >
            {analysing ? 'Analysing codes...' : `Analyse ${codes.length > 0 ? codes.length : ''} Code${codes.length !== 1 ? 's' : ''}`}
          </Button>

        </div>

        {/* Results */}
        <AnimatePresence>
          {analysing && !result && (
            <motion.div
              key="loading"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex items-center gap-4 p-5 rounded-2xl bg-slate-900/60 border border-slate-800/40"
            >
              <div className="w-8 h-8 rounded-full border border-blue-500/30 border-t-blue-500 animate-spin flex-shrink-0" />
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <p className="text-sm font-medium text-slate-200">Interpreting codes in context...</p>
                  <ElapsedTimer />
                </div>
                <p className="text-xs text-slate-500 mt-0.5">Cross-referencing vehicle type, symptoms, and known failure patterns</p>
              </div>
            </motion.div>
          )}

          {result && (
            <motion.div key="results" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4">
              {result.combined_pattern && (
                <div className="p-4 rounded-xl bg-blue-500/5 border border-blue-500/15 flex items-start gap-3">
                  <Info className="w-4 h-4 text-blue-400 mt-0.5 flex-shrink-0" />
                  <div>
                    <p className="text-xs font-medium text-blue-400 mb-0.5">Combined code pattern</p>
                    <p className="text-sm text-slate-300">{result.combined_pattern}</p>
                  </div>
                </div>
              )}
              {result.priority_code && (
                <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-amber-500/5 border border-amber-500/15">
                  <Zap className="w-3.5 h-3.5 text-amber-400" />
                  <p className="text-xs text-amber-300/80">{result.priority_code}</p>
                </div>
              )}
              {result.codes.map((code, i) => (
                <CodeCard key={code.code} result={code} index={i} />
              ))}
            </motion.div>
          )}
        </AnimatePresence>

        {!result && !analysing && (
          <div className="text-center py-10">
            <div className="w-12 h-12 rounded-2xl bg-slate-800/60 border border-slate-700/40 flex items-center justify-center mx-auto mb-3">
              <Cpu className="w-6 h-6 text-slate-600" />
            </div>
            <p className="text-sm font-medium text-slate-500 mb-1">Enter your OBD codes above</p>
            <p className="text-xs text-slate-700">Get contextual interpretation beyond generic definitions</p>
          </div>
        )}
      </div>
    </PageTransition>
  );
}
