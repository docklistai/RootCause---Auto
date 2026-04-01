import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { clsx } from 'clsx';
import {
  ChevronRight, Info,
  CheckCircle, MessageSquare, FileText, Cpu, Zap, AlertTriangle
} from 'lucide-react';
import { Button } from '../components/ui/Button';
import { UrgencyBadge } from '../components/ui/Badge';
import { DiagnosticLoader } from '../components/ui/LoadingState';
import { PageTransition } from '../components/ui/PageTransition';
import { useAppStore } from '../store/useAppStore';
import type { DiagnosticContext } from '../lib/claude';
import { diagnosticQuestions, sampleCases } from '../data/sampleData';
import type { DiagnosticCase, FuelType, TransmissionType } from '../types';
import { ReasoningChain, ConfidenceMeter, SystemRadar } from '../components/diagnostic/ReasoningChain';
import { ProGate } from '../components/ui/ProGate';
import { usePlan } from '../store/useSubscriptionStore';
import { usePageTitle } from '../lib/usePageTitle';
import { apiClient } from '../lib/api';
import { buildDiagnosticIntake } from '../lib/diagnosticIntake';
import type { DiagnosticCaseResponse } from '../../shared/contracts';

interface LiveQuestion {
  question: string;
  reason: string;
  options: string[];
}

interface LiveHypothesis {
  causeName: string;
  system: string;
  confidenceScore: number;
  trend?: 'up' | 'down' | 'stable';
}

const INITIAL_HYPOTHESES: LiveHypothesis[] = [
  { causeName: 'Analysing symptoms...', system: '—', confidenceScore: 0 },
];

function buildDiagnosticCaseFromApi(
  result: DiagnosticCaseResponse,
  ctx: DiagnosticContext,
  answers: Array<{ question: string; answer: string }>,
  userId: string
): DiagnosticCase {
  const id = result.caseId;
  const vehicleId = typeof ctx.vehicle.id === 'string' && ctx.vehicle.id.length > 0 ? ctx.vehicle.id : `vehicle_${id}`;
  return {
    id,
    userId,
    vehicleId,
    vehicle: {
      id: vehicleId,
      userId,
      make: ctx.vehicle.make,
      model: ctx.vehicle.model,
      year: typeof ctx.vehicle.year === 'number' ? ctx.vehicle.year : parseInt(ctx.vehicle.year as string) || 0,
      fuelType: (ctx.vehicle.fuel?.toLowerCase() as FuelType) || 'petrol',
      transmission: (ctx.vehicle.transmission?.toLowerCase() as TransmissionType) || 'manual',
      mileage: typeof ctx.vehicle.mileage === 'number' ? ctx.vehicle.mileage : parseInt(ctx.vehicle.mileage as string) || 0,
      engine: '4-cylinder',
      caseCount: 0,
    },
    title: `${ctx.vehicle.year} ${ctx.vehicle.make} ${ctx.vehicle.model} — ${ctx.symptomDescription.slice(0, 50)}`,
    symptomDescription: ctx.symptomDescription,
    warningLights: ctx.warningLights || [],
    conditions: ctx.conditions || [],
    recentWork: ctx.recentWork || [],
    urgency: result.urgency,
    status: 'unresolved',
    summary: result.summary,
    hypotheses: result.hypotheses.map((h, i) => ({
      id: `hyp_${i}`,
      caseId: id,
      causeName: h.causeName,
      system: h.system,
      confidenceScore: h.confidenceScore,
      shortExplanation: h.shortExplanation,
      supportFactors: h.supportFactors,
      weakeningFactors: h.weakeningFactors,
      recommendedChecks: result.recommendedChecks.map((check) => ({
        what: check.what,
        expectedResult: check.expectedResult,
        difficulty: check.difficulty,
        costLevel: check.costLevel,
        requiresGarage: check.requiresGarage,
      })),
      warnings: [],
    })),
    questions: answers.map((a, i) => ({
      id: `q_${i}`,
      caseId: id,
      question: a.question,
      reason: '',
      answer: a.answer,
      answerType: 'choice' as const,
    })),
    missingInformation: result.missingInformation,
    doNotDoYet: result.doNotDoYet,
    repairPathSummary: result.recommendedChecks.map((check) => ({
      label: check.what,
      description: `${check.expectedResult} Why: ${check.reason}`,
      costBand: check.costLevel,
      stage: 'check' as const,
    })),
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
}

/* ── Elapsed timer ──────────────────────────────────────── */
function ElapsedTimer() {
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setSeconds(s => s + 1), 1000);
    return () => clearInterval(id);
  }, []);
  return <span className="tabular-nums text-slate-700 text-xs">{seconds}s</span>;
}

/* ── Streaming text display ─────────────────────────────── */
function StreamingText({ text, done }: { text: string; done: boolean }) {
  return (
    <span className="text-slate-300">
      {text}
      {!done && <span className="animate-blink border-r border-blue-400 ml-0.5 inline-block h-4 w-0.5 align-middle" />}
    </span>
  );
}

/* ── Animated confidence bar ────────────────────────────── */
function LiveConfidenceBar({ score, prev, color }: { score: number; prev?: number; color: string }) {
  return (
    <div className="h-1 bg-slate-800 rounded-full overflow-hidden">
      <motion.div
        className="h-full rounded-full"
        style={{ backgroundColor: color }}
        initial={{ width: `${prev ?? 0}%` }}
        animate={{ width: `${score}%` }}
        transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
      />
    </div>
  );
}

const barColors = ['#4f8ef7', '#f59e0b', '#f97316', '#475569', '#8b5cf6'];

export function DiagnosticSession() {
  usePageTitle('Diagnosing... — RootCause');
  const navigate = useNavigate();
  const { currentDiagnosisForm, updateSession, startSession, clearSession, appUserId } = useAppStore();
  const { isPro, limits } = usePlan();
  const maxQ = limits.maxQuestions;
  const sessionVehicleId = typeof currentDiagnosisForm.vehicle?.id === 'string' && currentDiagnosisForm.vehicle.id.length > 0
    ? currentDiagnosisForm.vehicle.id
    : 'local';

  // Redirect if user navigated here without filling in symptoms; otherwise start session
  useEffect(() => {
    if (!currentDiagnosisForm.symptomDescription || (currentDiagnosisForm.symptomDescription as string).length < 5) {
      navigate('/diagnose', { replace: true });
      return;
    }
    startSession(sessionVehicleId, currentDiagnosisForm);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const [phase, setPhase] = useState<'loading' | 'questioning' | 'generating' | 'done' | 'error'>('loading');
  const [currentQuestion, setCurrentQuestion] = useState<LiveQuestion | null>(null);
  const [questionText, setQuestionText] = useState('');
  const [questionDone, setQuestionDone] = useState(false);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [answers, setAnswers] = useState<Array<{ question: string; answer: string }>>([]);
  const [hypotheses, setHypotheses] = useState<LiveHypothesis[]>(INITIAL_HYPOTHESES);
  const [prevHypotheses, setPrevHypotheses] = useState<LiveHypothesis[]>([]);
  const [systems, setSystems] = useState<string[]>([]);
  const [urgency, setUrgency] = useState('caution');
  const [questionCount, setQuestionCount] = useState(0);
  const [loadingMsg, setLoadingMsg] = useState('Mapping symptom pattern...');
  const [reasoningChain, setReasoningChain] = useState('');
  const [reasoningStreaming, setReasoningStreaming] = useState(false);
  const abortRef = useRef(false);
  const autoAdvanceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  // Keep a stable ref to handleAnswer so setTimeout doesn't close over stale state
  const handleAnswerRef = useRef<() => void>(() => {});

  // Build context from form data
  const context: DiagnosticContext = {
    vehicle: {
      make: (currentDiagnosisForm.vehicle?.make as string) || '',
      model: (currentDiagnosisForm.vehicle?.model as string) || '',
      year: (currentDiagnosisForm.vehicle?.year as number) || new Date().getFullYear(),
      fuel: (currentDiagnosisForm.vehicle?.fuelType as string) || 'petrol',
      transmission: (currentDiagnosisForm.vehicle?.transmission as string) || 'manual',
      mileage: (currentDiagnosisForm.vehicle?.mileage as number) || 0,
    },
    symptomDescription: currentDiagnosisForm.symptomDescription || '',
    warningLights: currentDiagnosisForm.warningLights || [],
    conditions: currentDiagnosisForm.conditions || [],
    recentWork: currentDiagnosisForm.recentWork || [],
    isDrivable: currentDiagnosisForm.isDrivable ?? null,
    restartFix: currentDiagnosisForm.restartFix ?? null,
    noises: currentDiagnosisForm.noises,
    smells: currentDiagnosisForm.smells,
    frequency: currentDiagnosisForm.frequency,
    duration: currentDiagnosisForm.duration,
    previousAnswers: answers,
  };

  const loadingMessages = [
    'Mapping symptom pattern...',
    'Identifying likely systems...',
    'Preparing diagnostic questions...',
  ];

  async function fetchNextQuestion() {
    abortRef.current = false;
    setQuestionText('');
    setQuestionDone(false);
    setReasoningChain('');
    setReasoningStreaming(true);
    try {
      const backend = await apiClient.analyzeDiagnosticCase({
        intake: buildDiagnosticIntake(currentDiagnosisForm, answers),
      });
      if (abortRef.current) return;
      const backendQuestion: LiveQuestion = {
        question: backend.nextQuestion.question,
        reason: backend.nextQuestion.reason,
        options: backend.nextQuestion.options,
      };
      setPrevHypotheses(hypotheses);
      setHypotheses(backend.hypotheses.map((h, i) => ({
        causeName: h.causeName,
        system: h.system,
        confidenceScore: h.confidenceScore,
        trend: i === 0 ? 'up' : 'stable',
      })));
      setSystems(backend.affectedSystems);
      setUrgency(backend.urgency);
      setCurrentQuestion(backendQuestion);
      setQuestionText(backendQuestion.question);
      setReasoningChain(backend.summary);
      setReasoningStreaming(false);
      setQuestionDone(true);
      setPhase('questioning');
    } catch {
      // Demo mode — use scripted questions with a fake streaming delay
      await new Promise(res => setTimeout(res, 900));
      if (abortRef.current) return;
      const demoQ = diagnosticQuestions[questionCount % diagnosticQuestions.length];
      const demoLiveQ: LiveQuestion = {
        question: demoQ.question,
        reason: demoQ.reason,
        options: demoQ.options,
      };
      // Simulate sample hypotheses updating
      const sampleHyps = sampleCases[0].hypotheses.slice(0, 4).map(h => ({
        causeName: h.causeName,
        system: h.system,
        confidenceScore: Math.round(h.confidenceScore * (0.7 + Math.random() * 0.3)),
        trend: 'stable' as const,
      }));
      setHypotheses(sampleHyps);
      setCurrentQuestion(demoLiveQ);
      setQuestionText(demoLiveQ.question);
      setReasoningStreaming(false);
      setQuestionDone(true);
      setPhase('questioning');
    }
  }

  useEffect(() => {
    let i = 0;
    const interval = setInterval(() => {
      i = (i + 1) % loadingMessages.length;
      setLoadingMsg(loadingMessages[i]);
    }, 600);
    fetchNextQuestion().finally(() => clearInterval(interval));
    return () => { clearInterval(interval); abortRef.current = true; };
  }, []);

  // Auto-navigate to report when analysis is complete
  useEffect(() => {
    if (phase === 'done') {
      const t = setTimeout(() => navigate('/report'), 2000);
      return () => clearTimeout(t);
    }
  }, [phase, navigate]);

  // Clear abandoned session when navigating away without completing
  const phaseRef = useRef(phase);
  phaseRef.current = phase;
  useEffect(() => {
    return () => {
      if (phaseRef.current !== 'done') clearSession();
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Letter keys (A/B/C/D/E) to select options, Enter to confirm
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (phase !== 'questioning' || !questionDone) return;
      const idx = ['a','b','c','d','e'].indexOf(e.key.toLowerCase());
      if (idx >= 0) {
        const opts = currentQuestion
          ? [...currentQuestion.options.filter(o => o.toLowerCase() !== 'not sure'), 'Not sure']
          : [];
        if (opts[idx]) { e.preventDefault(); setSelectedOption(opts[idx]); }
        return;
      }
      if (e.key === 'Enter' && phase === 'questioning') {
        setSelectedOption(current => {
          if (!current || !currentQuestion) return current;
          e.preventDefault();
          if (autoAdvanceTimerRef.current) {
            clearTimeout(autoAdvanceTimerRef.current);
            autoAdvanceTimerRef.current = null;
          }
          const answer = current;
          setAnswers(prevAnswers => {
            const newAnswers = [...prevAnswers, { question: currentQuestion.question, answer }];
            setQuestionCount(q => {
              const newCount = q + 1;
              if (newCount >= maxQ) {
                setPhase('generating');
                generateFullReport(newAnswers);
              } else {
                setPhase('loading');
                setLoadingMsg('Updating probability model...');
                fetchNextQuestion();
              }
              return newCount;
            });
            return newAnswers;
          });
          return null;
        });
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, questionDone, currentQuestion, maxQ]);

  async function handleAnswer() {
    if (!selectedOption || !currentQuestion) return;
    // Cancel any pending auto-advance timer
    if (autoAdvanceTimerRef.current) {
      clearTimeout(autoAdvanceTimerRef.current);
      autoAdvanceTimerRef.current = null;
    }
    const newAnswers = [...answers, { question: currentQuestion.question, answer: selectedOption }];
    setAnswers(newAnswers);
    setSelectedOption(null);
    setQuestionCount(q => q + 1);

    if (questionCount >= maxQ - 1) {
      // Generate final report
      setPhase('generating');
      await generateFullReport(newAnswers);
    } else {
      setPhase('loading');
      setLoadingMsg('Updating probability model...');
      await fetchNextQuestion();
    }
  }

  // Keep ref current so the auto-advance timer can call latest version
  handleAnswerRef.current = handleAnswer;

  // Auto-advance 700ms after an option is selected
  useEffect(() => {
    if (autoAdvanceTimerRef.current) {
      clearTimeout(autoAdvanceTimerRef.current);
      autoAdvanceTimerRef.current = null;
    }
    if (!selectedOption || !questionDone || phase !== 'questioning') return;
    autoAdvanceTimerRef.current = setTimeout(() => {
      handleAnswerRef.current();
    }, 700);
    return () => {
      if (autoAdvanceTimerRef.current) clearTimeout(autoAdvanceTimerRef.current);
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedOption, questionDone, phase]);

  async function generateFullReport(finalAnswers: typeof answers) {
    try {
      const backend = await apiClient.analyzeDiagnosticCase({
        intake: buildDiagnosticIntake(currentDiagnosisForm, finalAnswers),
      });
      setPrevHypotheses(hypotheses);
      setHypotheses(backend.hypotheses.slice(0, 5).map((h, i) => ({
        causeName: h.causeName,
        system: h.system,
        confidenceScore: h.confidenceScore,
        trend: i === 0 ? 'up' : 'stable',
      })));
      setUrgency(backend.urgency);
      setSystems(backend.affectedSystems);
      updateSession({ reportData: buildDiagnosticCaseFromApi(backend, context, finalAnswers, appUserId) });
      setPhase('done');
    } catch {
      // Demo mode — show the sample report after a fake generation delay
      const demoHyps = sampleCases[0].hypotheses.slice(0, 4);
      setPrevHypotheses(hypotheses);
      // Animate bars up to final values
      for (let step = 0; step < 3; step++) {
        await new Promise(res => setTimeout(res, 400));
        setHypotheses(demoHyps.map((h, i) => ({
          causeName: h.causeName,
          system: h.system,
          confidenceScore: Math.round(h.confidenceScore * (0.5 + step * 0.25)),
          trend: i === 0 ? 'up' as const : 'stable' as const,
        })));
      }
      await new Promise(res => setTimeout(res, 600));
      setUrgency(sampleCases[0].urgency);
      setSystems(['Emissions', 'Drivetrain']);
      updateSession({ reportData: sampleCases[0] });
      setPhase('done');
    }
  }

  if (phase === 'loading' && questionCount === 0) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-8">
        <DiagnosticLoader title={loadingMsg} messages={loadingMessages} />
      </div>
    );
  }

  if (phase === 'generating') {
    return (
      <div className="max-w-5xl mx-auto px-4 py-8">
        <div className="flex flex-col items-center justify-center py-16 gap-6">
          <div className="relative w-16 h-16">
            <div className="absolute inset-0 rounded-full border border-blue-500/20 animate-ping" />
            <div className="absolute inset-0 rounded-full border-t-2 border-blue-500 animate-spin" />
            <div className="absolute inset-0 flex items-center justify-center">
              <Cpu className="w-6 h-6 text-blue-400" />
            </div>
          </div>
          <div className="text-center">
            <p className="text-lg font-semibold text-slate-100 mb-1">Generating Diagnostic Report</p>
            <div className="flex items-center justify-center gap-2 mt-1">
              <p className="text-sm text-slate-500">Synthesising all responses into a ranked intelligence report...</p>
              <ElapsedTimer />
            </div>
          </div>
          {/* Live updating bars */}
          <div className="w-full max-w-xs space-y-2">
            {hypotheses.slice(0, 4).map((h, i) => (
              <div key={h.causeName}>
                <div className="flex justify-between mb-1">
                  <span className="text-xs text-slate-500 truncate max-w-40">{h.causeName}</span>
                  <span className="text-xs font-bold" style={{ color: barColors[i] }}>{h.confidenceScore}%</span>
                </div>
                <LiveConfidenceBar score={h.confidenceScore} prev={prevHypotheses[i]?.confidenceScore} color={barColors[i]} />
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (phase === 'done') {
    const topHyp = hypotheses[0]?.causeName !== 'Analysing symptoms...' ? hypotheses[0] : null;
    return (
      <PageTransition>
        <div className="max-w-5xl mx-auto px-4 py-8">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.4 }}
            className="flex flex-col items-center py-12 gap-6"
          >
            <motion.div
              initial={{ scale: 0.5, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: 'spring', stiffness: 300, damping: 20 }}
              className="w-20 h-20 rounded-full bg-emerald-500/15 border-2 border-emerald-500/40 flex items-center justify-center"
            >
              <CheckCircle className="w-10 h-10 text-emerald-400" />
            </motion.div>
            <div className="text-center">
              <h2 className="text-2xl font-bold text-slate-100 mb-2">Analysis Complete</h2>
              <p className="text-slate-400 text-sm">Your diagnostic intelligence report is ready.</p>
            </div>

            {/* Top hypothesis preview */}
            {topHyp && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.25, duration: 0.4 }}
                className="w-full max-w-sm p-4 rounded-2xl bg-slate-900/70 border border-slate-800/50 text-left space-y-3"
              >
                <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">Top finding</p>
                <div className="flex items-center justify-between">
                  <p className="text-sm font-semibold text-slate-100 leading-snug pr-4">{topHyp.causeName}</p>
                  <span className="text-base font-bold text-blue-400 flex-shrink-0">{topHyp.confidenceScore}%</span>
                </div>
                <div className="h-1 bg-slate-800 rounded-full overflow-hidden">
                  <motion.div
                    className="h-full rounded-full bg-blue-500"
                    initial={{ width: 0 }}
                    animate={{ width: `${topHyp.confidenceScore}%` }}
                    transition={{ duration: 0.9, ease: 'easeOut', delay: 0.4 }}
                  />
                </div>
                {hypotheses.length > 1 && (
                  <p className="text-xs text-slate-600">+{hypotheses.length - 1} more hypothes{hypotheses.length - 1 === 1 ? 'is' : 'es'} in full report</p>
                )}
              </motion.div>
            )}

            <motion.div
              initial={{ width: 0 }}
              animate={{ width: '100%' }}
              transition={{ duration: 2, ease: 'linear' }}
              className="h-0.5 bg-blue-500 rounded-full max-w-xs"
            />
            <div className="flex flex-col items-center gap-2">
              <Button
                size="lg"
                onClick={() => navigate('/report')}
                iconRight={<FileText className="w-4 h-4" />}
              >
                View Full Report
              </Button>
            </div>
          </motion.div>
        </div>
      </PageTransition>
    );
  }

  if (phase === 'error') {
    return (
      <PageTransition>
        <div className="max-w-2xl mx-auto px-4 py-16">
          <div className="text-center space-y-6">
            <div className="w-16 h-16 rounded-2xl flex items-center justify-center mx-auto border bg-red-500/15 border-red-500/30">
              <AlertTriangle className="w-8 h-8 text-red-400" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-slate-100 mb-2">Analysis failed</h2>
              <p className="text-slate-400 text-sm leading-relaxed max-w-sm mx-auto">
                Something went wrong while generating the diagnostic session. Check that the RootCause API is running, then try again.
              </p>
            </div>
            <div className="flex items-center justify-center gap-3 flex-wrap">
              <Button onClick={() => navigate('/settings')} size="lg">
                Check Backend
              </Button>
              <Button variant="secondary" size="lg" onClick={() => navigate('/diagnose')}>
                Start Over
              </Button>
            </div>
          </div>
        </div>
      </PageTransition>
    );
  }

  const q = currentQuestion;
  const progress = ((questionCount + (selectedOption ? 1 : 0)) / maxQ) * 100;

  return (
    <PageTransition>
      <div className="max-w-5xl mx-auto px-4 py-6">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <p className="text-xs font-medium text-blue-400 uppercase tracking-wider mb-1">Diagnostic Session</p>
            <h1 className="text-xl font-bold text-slate-100">
              {context.vehicle.year} {context.vehicle.make} {context.vehicle.model}
            </h1>
            <p className="text-sm text-slate-500 mt-0.5 max-w-sm truncate">{context.symptomDescription}</p>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1.5 text-xs text-blue-400 bg-blue-500/10 border border-blue-500/20 rounded-full px-2.5 py-1">
              <div className="w-1.5 h-1.5 rounded-full bg-blue-400 animate-pulse" />
              Live
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
          {/* Question panel */}
          <div className="lg:col-span-3 space-y-4">
            {/* Progress */}
            <div className="flex items-center gap-3">
              <div className="flex-1 h-1.5 bg-slate-800 rounded-full overflow-hidden">
                <motion.div
                  className="h-full bg-blue-500 rounded-full"
                  initial={{ width: 0 }}
                  animate={{ width: `${progress}%` }}
                  transition={{ duration: 0.5 }}
                />
              </div>
              <div className="flex items-center gap-1.5 flex-shrink-0">
                <span className="text-xs text-slate-500">
                  {questionCount + 1} / {maxQ}
                </span>
                {!isPro && (
                  <span className="text-[10px] text-amber-500/60 bg-amber-500/8 border border-amber-500/15 rounded-full px-1.5 py-0.5">
                    Free
                  </span>
                )}
              </div>
            </div>

            <AnimatePresence mode="wait">
              {phase === 'loading' ? (
                <motion.div
                  key="loading"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="p-6 rounded-2xl bg-slate-900/60 border border-slate-800/40 flex items-center gap-4"
                >
                  <div className="w-8 h-8 rounded-full border border-blue-500/30 border-t-blue-500 animate-spin flex-shrink-0" />
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-medium text-slate-200">{loadingMsg}</p>
                      <ElapsedTimer />
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Question {questionCount + 1} of {maxQ} — refining fault path
                    </p>
                  </div>
                </motion.div>
              ) : q ? (
                <motion.div
                  key={`q-${questionCount}`}
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                  className="p-1 rounded-2xl bg-slate-900/60 border border-slate-800/40"
                >
                  <div className="p-5 space-y-5">
                    {/* Why this question */}
                    <div className="flex items-start gap-2.5 p-3 rounded-xl bg-blue-500/5 border border-blue-500/15">
                      <Info className="w-4 h-4 text-blue-400 mt-0.5 flex-shrink-0" />
                      <p className="text-xs text-slate-400 leading-relaxed">{q.reason}</p>
                    </div>

                    {/* Question */}
                    <div className="flex items-start gap-3">
                      <div className="w-8 h-8 rounded-lg bg-blue-600/15 border border-blue-500/20 flex items-center justify-center flex-shrink-0 mt-0.5">
                        <MessageSquare className="w-4 h-4 text-blue-400" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <Zap className="w-3 h-3 text-blue-400" />
                          <p className="text-xs text-slate-500 font-medium">RootCause asks:</p>
                        </div>
                        <p className="text-base font-semibold text-slate-100 leading-snug">
                          <StreamingText text={questionText} done={questionDone} />
                        </p>
                      </div>
                    </div>

                    {/* Reasoning chain — Pro only */}
                    {(reasoningChain || reasoningStreaming) && (
                      isPro ? (
                        <ReasoningChain
                          reasoning={reasoningChain}
                          isStreaming={reasoningStreaming}
                        />
                      ) : (
                        <ProGate
                          feature="AI Reasoning Chain"
                          description="See exactly how RootCause narrows the fault path"
                          compact={false}
                        >
                          <ReasoningChain reasoning={reasoningChain} />
                        </ProGate>
                      )
                    )}

                    {/* Options — only show when question text is ready */}
                    <AnimatePresence>
                      {questionDone && (
                        <motion.div
                          initial={{ opacity: 0, y: 8 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ duration: 0.25 }}
                          className="space-y-2 pl-11"
                        >
                          {q.options.filter(opt => opt.toLowerCase() !== 'not sure').map((opt, i) => (
                            <motion.button
                              key={opt}
                              initial={{ opacity: 0, y: 6 }}
                              animate={{ opacity: 1, y: 0 }}
                              transition={{ delay: i * 0.05 }}
                              type="button"
                              onClick={() => setSelectedOption(opt)}
                              className={clsx(
                                'w-full text-left px-4 py-3 rounded-xl text-sm border transition-all duration-150 flex items-center gap-3',
                                selectedOption === opt
                                  ? 'bg-blue-600/15 border-blue-500/40 text-blue-300 font-medium'
                                  : 'bg-slate-800/30 border-slate-700/40 text-slate-300 hover:border-slate-600 hover:bg-slate-800/50'
                              )}
                            >
                              <kbd className={clsx(
                                'hidden md:flex w-5 h-5 rounded text-[10px] font-bold items-center justify-center flex-shrink-0 border transition-colors',
                                selectedOption === opt
                                  ? 'bg-blue-500/20 border-blue-500/40 text-blue-400'
                                  : 'bg-slate-700/60 border-slate-600/40 text-slate-500'
                              )}>
                                {String.fromCharCode(65 + i)}
                              </kbd>
                              <span className="flex items-center gap-2 flex-1">
                                {selectedOption === opt && <CheckCircle className="w-3.5 h-3.5 text-blue-400 flex-shrink-0" />}
                                {opt}
                              </span>
                            </motion.button>
                          ))}
                          <button
                            onClick={() => setSelectedOption("Not sure")}
                            className={clsx(
                              'w-full text-left px-4 py-2.5 rounded-xl text-sm border transition-all flex items-center gap-3',
                              selectedOption === "Not sure"
                                ? 'bg-slate-700/30 border-slate-600/40 text-slate-400'
                                : 'border-slate-800/40 hover:border-slate-700/40 text-slate-500 hover:text-slate-400'
                            )}
                          >
                            <kbd className={clsx(
                              'hidden md:flex w-5 h-5 rounded text-[10px] font-bold items-center justify-center flex-shrink-0 border transition-colors',
                              selectedOption === "Not sure"
                                ? 'bg-slate-600/40 border-slate-600/40 text-slate-400'
                                : 'bg-slate-700/60 border-slate-600/40 text-slate-500'
                            )}>
                              {String.fromCharCode(65 + q.options.filter(o => o.toLowerCase() !== 'not sure').length)}
                            </kbd>
                            Not sure
                          </button>
                          {selectedOption && (
                            <p className="text-xs text-slate-600 text-center mt-1 hidden md:block">
                              Press <kbd className="px-1.5 py-0.5 bg-slate-800 border border-slate-700 rounded text-slate-500 text-[10px] font-mono">Enter ↵</kbd> to confirm
                            </p>
                          )}
                        </motion.div>
                      )}
                    </AnimatePresence>

                    {questionDone && (
                      <div className="flex justify-end pt-2 items-center gap-3">
                        {selectedOption && (
                          <p className="text-xs text-slate-600 hidden md:block">Auto-advancing...</p>
                        )}
                        <div className="relative overflow-hidden rounded-lg">
                          <Button
                            onClick={handleAnswer}
                            disabled={!selectedOption}
                            iconRight={<ChevronRight className="w-4 h-4" />}
                          >
                            {questionCount >= maxQ - 1 ? 'Complete Analysis' : 'Next Question'}
                          </Button>
                          {selectedOption && (
                            <motion.div
                              key={selectedOption}
                              className="absolute bottom-0 left-0 h-0.5 bg-blue-300/70 rounded-full pointer-events-none"
                              initial={{ width: 0 }}
                              animate={{ width: '100%' }}
                              transition={{ duration: 0.7, ease: 'linear' }}
                            />
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                </motion.div>
              ) : null}
            </AnimatePresence>

            {/* Answered history */}
            {answers.length > 0 && (
              <div className="p-4 rounded-xl bg-slate-900/40 border border-slate-800/30">
                <p className="text-xs font-medium text-slate-600 uppercase tracking-wider mb-3">Answered</p>
                <div className="space-y-2">
                  {answers.map(({ question, answer }, i) => (
                    <div key={i} className="flex items-start gap-2">
                      <CheckCircle className="w-3.5 h-3.5 text-emerald-500 mt-0.5 flex-shrink-0" />
                      <div className="min-w-0">
                        <p className="text-xs text-slate-500 leading-snug">{question}</p>
                        <p className="text-xs font-medium text-slate-300">{answer}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Live intelligence panel */}
          <div className="lg:col-span-2">
            <div className="p-4 rounded-2xl bg-slate-900/60 border border-slate-800/40 sticky top-20 space-y-4">
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-blue-400 animate-pulse" />
                <span className="text-xs font-medium text-slate-400 uppercase tracking-wider">Live Intelligence</span>
              </div>

              {/* Confidence meter */}
              <ConfidenceMeter
                overall={hypotheses[0]?.confidenceScore ?? 0}
                answersGiven={answers.length}
                totalExpected={maxQ}
                note="Answer more questions to increase diagnostic confidence."
              />

              {/* Systems radar */}
              {systems.length > 0 && (
                <div>
                  <p className="text-xs text-slate-600 mb-2">Systems under investigation</p>
                  <SystemRadar systems={systems} />
                </div>
              )}

              {/* Hypotheses */}
              <div className="space-y-3">
                <p className="text-xs text-slate-600">Current hypotheses</p>
                <AnimatePresence>
                  {hypotheses.map((h, i) => (
                    <motion.div
                      key={h.causeName}
                      layout
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.3, delay: i * 0.05 }}
                      className="space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span className="text-xs text-slate-600 flex-shrink-0">#{i + 1}</span>
                          <span className="text-xs text-slate-300 truncate font-medium">{h.causeName}</span>
                        </div>
                        <div className="flex items-center gap-1 flex-shrink-0">
                          {h.trend === 'up' && <motion.span initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-emerald-400 text-xs">↑</motion.span>}
                          {h.trend === 'down' && <motion.span initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-red-400 text-xs">↓</motion.span>}
                          <motion.span
                            key={h.confidenceScore}
                            initial={{ opacity: 0, y: -4 }}
                            animate={{ opacity: 1, y: 0 }}
                            className="text-xs font-bold text-slate-300"
                          >
                            {h.confidenceScore}%
                          </motion.span>
                        </div>
                      </div>
                      <LiveConfidenceBar
                        score={h.confidenceScore}
                        prev={prevHypotheses[i]?.confidenceScore}
                        color={barColors[i % barColors.length]}
                      />
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>

              {/* Urgency */}
              <div className="pt-3 border-t border-slate-800/40">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs text-slate-600">Urgency</span>
                  <UrgencyBadge urgency={urgency} />
                </div>
              </div>

              {/* Generate early */}
              {answers.length >= 2 && phase === 'questioning' && (
                <div className="pt-3 border-t border-slate-800/40">
                  <button
                    onClick={() => {
                      if (autoAdvanceTimerRef.current) {
                        clearTimeout(autoAdvanceTimerRef.current);
                        autoAdvanceTimerRef.current = null;
                      }
                      setPhase('generating');
                      generateFullReport(answers);
                    }}
                    className="w-full flex items-center justify-center gap-2 text-xs text-blue-500 hover:text-blue-400 py-2 transition-colors"
                  >
                    <Zap className="w-3.5 h-3.5" />
                    Generate report now ({answers.length}/{maxQ} answered)
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </PageTransition>
  );
}
