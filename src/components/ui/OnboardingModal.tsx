import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, Check, MessageSquare, Server, Settings2, Sparkles, Zap } from 'lucide-react';
import { Button } from './Button';
import { apiClient } from '../../lib/api';

const DEMO_QUESTIONS = [
  {
    q: 'Does the issue happen immediately on startup or only after driving?',
    answer: 'Only after driving a while',
    hyps: [
      { label: 'Emissions restriction', pct: 62, color: '#4f8ef7' },
      { label: 'Air / fuel imbalance', pct: 23, color: '#f59e0b' },
      { label: 'Control fault', pct: 10, color: '#f97316' },
    ],
  },
  {
    q: 'Does restarting the engine temporarily clear the fault?',
    answer: 'Yes, clears completely',
    hyps: [
      { label: 'Intermittent system protection', pct: 71, color: '#4f8ef7' },
      { label: 'Sensor plausibility issue', pct: 18, color: '#f59e0b' },
      { label: 'Actuator response issue', pct: 6, color: '#f97316' },
    ],
  },
];

function DemoPreview() {
  const [qi, setQi] = useState(0);
  const [phase, setPhase] = useState<0 | 1 | 2 | 3>(0);
  const [typed, setTyped] = useState('');
  const q = DEMO_QUESTIONS[qi];

  useEffect(() => {
    setTyped('');
    setPhase(0);
    let i = 0;
    const t = setInterval(() => {
      setTyped(q.q.slice(0, i + 1));
      i++;
      if (i >= q.q.length) {
        clearInterval(t);
        setTimeout(() => setPhase(1), 300);
      }
    }, 22);
    return () => clearInterval(t);
  }, [q.q]);

  useEffect(() => {
    if (phase === 1) {
      const t = setTimeout(() => setPhase(2), 600);
      return () => clearTimeout(t);
    }
    if (phase === 2) {
      const t = setTimeout(() => setPhase(3), 2200);
      return () => clearTimeout(t);
    }
    if (phase === 3) {
      const t = setTimeout(() => {
        setQi((current) => (current + 1) % DEMO_QUESTIONS.length);
      }, 500);
      return () => clearTimeout(t);
    }
  }, [phase]);

  return (
    <motion.div
      animate={{ opacity: phase === 3 ? 0 : 1 }}
      transition={{ duration: 0.4 }}
      className="rounded-xl bg-slate-900/80 border border-slate-800/60 overflow-hidden text-left"
    >
      <div className="flex items-center gap-2 px-3 py-2 border-b border-slate-800/60 bg-slate-950/60">
        <div className="w-1.5 h-1.5 rounded-full bg-blue-400 animate-pulse" />
        <p className="text-[10px] font-medium text-blue-400 uppercase tracking-wider">Live Diagnosis Preview</p>
      </div>

      <div className="p-3 space-y-2.5">
        <div className="flex items-start gap-2">
          <div className="w-6 h-6 rounded-md bg-blue-600/15 border border-blue-500/20 flex items-center justify-center flex-shrink-0 mt-0.5">
            <MessageSquare className="w-3 h-3 text-blue-400" />
          </div>
          <p className="text-xs text-slate-200 leading-snug font-medium">
            {typed}
            {phase === 0 && <span className="animate-blink border-r border-blue-400 ml-0.5 inline-block h-3 w-0.5 align-middle" />}
          </p>
        </div>

        <AnimatePresence>
          {phase >= 1 && (
            <motion.div initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} className="ml-8">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-blue-600/15 border border-blue-500/40 text-blue-300 text-xs font-medium">
                <Check className="w-3 h-3 text-blue-400" />
                {q.answer}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence>
          {phase >= 2 && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-1.5 pt-1 border-t border-slate-800/40">
              <p className="text-[10px] text-slate-600 font-medium uppercase tracking-wider mb-1">Fault probability</p>
              {q.hyps.map((h) => (
                <div key={h.label}>
                  <div className="flex justify-between mb-0.5">
                    <span className="text-[10px] text-slate-500">{h.label}</span>
                    <span className="text-[10px] font-bold" style={{ color: h.color }}>{h.pct}%</span>
                  </div>
                  <div className="h-1 bg-slate-800 rounded-full overflow-hidden">
                    <motion.div
                      className="h-full rounded-full"
                      style={{ backgroundColor: h.color }}
                      initial={{ width: 0 }}
                      animate={{ width: `${h.pct}%` }}
                      transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
                    />
                  </div>
                </div>
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  );
}

export function OnboardingModal() {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [show, setShow] = useState(() => !localStorage.getItem('rc_onboarding_seen'));
  const [checking, setChecking] = useState(false);
  const [apiReachable, setApiReachable] = useState<boolean | null>(null);
  const [aiConfigured, setAiConfigured] = useState(false);
  const [provider, setProvider] = useState<'anthropic' | 'mock'>('mock');

  const dismiss = () => {
    localStorage.setItem('rc_onboarding_seen', '1');
    setShow(false);
  };

  const checkBackend = async () => {
    setChecking(true);
    try {
      const bootstrap = await apiClient.getBootstrap();
      setApiReachable(true);
      setAiConfigured(bootstrap.ai.configured);
      setProvider(bootstrap.ai.provider);
    } catch {
      setApiReachable(false);
      setAiConfigured(false);
      setProvider('mock');
    } finally {
      setChecking(false);
    }
  };

  useEffect(() => {
    if (show) {
      void checkBackend();
    }
  }, [show]);

  if (!show) return null;

  const stepVariants = {
    enter: (dir: number) => ({ opacity: 0, x: dir > 0 ? 40 : -40 }),
    center: { opacity: 1, x: 0 },
    exit: (dir: number) => ({ opacity: 0, x: dir > 0 ? -40 : 40 }),
  };

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="absolute inset-0 bg-black/70 backdrop-blur-sm"
        onClick={dismiss}
      />

      <motion.div
        initial={{ opacity: 0, scale: 0.94, y: 16 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.94, y: 16 }}
        transition={{ type: 'spring', stiffness: 320, damping: 28 }}
        className="relative z-10 w-full max-w-md bg-[#0e1015] border border-slate-800/80 rounded-2xl shadow-2xl overflow-hidden"
      >
        <div className="h-0.5 w-full bg-gradient-to-r from-blue-600 via-blue-400 to-blue-600" />

        <div className="p-8 min-h-[400px] flex flex-col">
          <AnimatePresence mode="wait" custom={step}>
            {step === 1 && (
              <motion.div
                key="step1"
                custom={1}
                variants={stepVariants}
                initial="enter"
                animate="center"
                exit="exit"
                transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                className="flex flex-col flex-1"
              >
                <div className="w-14 h-14 rounded-2xl bg-blue-600/15 border border-blue-500/25 flex items-center justify-center mb-6">
                  <Zap className="w-7 h-7 text-blue-400" />
                </div>
                <h2 className="text-2xl font-bold text-slate-100 mb-2">Welcome to RootCause</h2>
                <p className="text-slate-400 text-sm leading-relaxed mb-6">
                  AI-powered vehicle diagnostics with a backend-owned model path. The browser is now just the client.
                </p>
                <div className="flex flex-wrap gap-2 mb-8">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-800/80 border border-slate-700/60 text-xs text-slate-300 font-medium">
                    Backend AI
                  </span>
                  <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-800/80 border border-slate-700/60 text-xs text-slate-300 font-medium">
                    Structured diagnostics
                  </span>
                  <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-800/80 border border-slate-700/60 text-xs text-slate-300 font-medium">
                    Safer secret handling
                  </span>
                </div>
                <div className="mt-auto">
                  <Button size="lg" fullWidth iconRight={<ArrowRight className="w-4 h-4" />} onClick={() => setStep(2)}>
                    See the flow
                  </Button>
                </div>
              </motion.div>
            )}

            {step === 2 && (
              <motion.div
                key="step2"
                custom={1}
                variants={stepVariants}
                initial="enter"
                animate="center"
                exit="exit"
                transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                className="flex flex-col flex-1"
              >
                <div className="mb-4">
                  <p className="text-xs font-medium text-blue-400 uppercase tracking-wider mb-1">Live preview</p>
                  <h2 className="text-xl font-bold text-slate-100 mb-1">How RootCause works</h2>
                  <p className="text-slate-500 text-xs leading-relaxed">
                    The app collects structured symptoms, asks targeted questions, and uses the backend to return the next best diagnostic step.
                  </p>
                </div>

                <DemoPreview />

                <div className="mt-4 p-3 rounded-xl bg-slate-800/40 border border-slate-700/30">
                  <p className="text-xs text-slate-400 leading-relaxed">
                    <span className="text-slate-300 font-medium">What changed:</span> provider keys live on the server, not in the browser.
                  </p>
                </div>

                <div className="mt-auto pt-4">
                  <Button size="lg" fullWidth iconRight={<ArrowRight className="w-4 h-4" />} onClick={() => setStep(3)}>
                    Check backend status
                  </Button>
                </div>
              </motion.div>
            )}

            {step === 3 && (
              <motion.div
                key="step3"
                custom={1}
                variants={stepVariants}
                initial="enter"
                animate="center"
                exit="exit"
                transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                className="flex flex-col flex-1"
              >
                <div className="w-14 h-14 rounded-2xl bg-amber-500/15 border border-amber-500/25 flex items-center justify-center mb-6">
                  <Server className="w-7 h-7 text-amber-400" />
                </div>
                <h2 className="text-xl font-bold text-slate-100 mb-2">Backend connectivity</h2>
                <p className="text-slate-400 text-sm leading-relaxed mb-4">
                  RootCause now expects the backend API to own provider access. Check that the API is reachable and whether live AI is configured on the server.
                </p>

                <div className="rounded-xl bg-slate-800/60 border border-slate-700/50 px-4 py-4 mb-4 space-y-2">
                  <div className="flex items-center gap-2">
                    <div className={`w-1.5 h-1.5 rounded-full ${apiReachable === true && aiConfigured ? 'bg-emerald-400' : apiReachable === true ? 'bg-amber-400' : apiReachable === false ? 'bg-red-400' : 'bg-slate-600'}`} />
                    <p className="text-xs text-slate-300">
                      {checking
                        ? 'Checking backend status...'
                        : apiReachable === false
                        ? 'Backend is unreachable from the app.'
                        : aiConfigured
                        ? `Backend reachable. Live AI is configured via ${provider}.`
                        : 'Backend reachable, but running in mock mode.'}
                    </p>
                  </div>
                  <p className="text-xs text-slate-500">
                    API base URL: <span className="font-mono">{apiClient.baseUrl}</span>
                  </p>
                </div>

                <div className="rounded-xl bg-slate-800/40 border border-slate-700/30 p-3 mb-4">
                  <div className="flex items-start gap-2">
                    <Sparkles className="w-4 h-4 text-blue-400 mt-0.5 flex-shrink-0" />
                    <p className="text-xs text-slate-400 leading-relaxed">
                      If the backend is in mock mode, the app still works for UI flow and deterministic demos. To enable live AI, set `ANTHROPIC_API_KEY` on the API process.
                    </p>
                  </div>
                </div>

                <div className="mt-auto flex flex-col gap-2">
                  <Button size="lg" fullWidth onClick={() => void checkBackend()} iconRight={<Server className="w-4 h-4" />}>
                    {checking ? 'Checking...' : 'Refresh Status'}
                  </Button>
                  <Button variant="ghost" size="lg" fullWidth onClick={dismiss} iconRight={<Settings2 className="w-4 h-4" />}>
                    Continue to app
                  </Button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </motion.div>
    </div>
  );
}
