import { useNavigate, Link } from 'react-router-dom';
import { motion, useInView, useScroll, useTransform } from 'framer-motion';
import { useRef, useEffect, useState } from 'react';
import {
  Zap, ArrowRight, CheckCircle, ChevronRight,
  Activity, AlertTriangle, Battery, Car, Thermometer,
  Search, ShieldCheck, TrendingDown, Waves, Wind,
  BookOpen, Command, Lock, Mic, FileText, Brain, Gauge
} from 'lucide-react';
import { fadeUp, staggerContainer } from '../components/ui/PageTransition';
import { usePageTitle } from '../lib/usePageTitle';

/* ── Typewriter ─────────────────────────────────────────── */
const phrases = [
  'Car goes into limp mode after 30 miles...',
  'Rough idle only when cold, fine when warm...',
  'Battery dies overnight after stereo install...',
  'Overheating after thermostat replacement...',
  'Vibration under acceleration at speed...',
];

function Typewriter() {
  const [phraseIdx, setPhraseIdx] = useState(0);
  const [displayed, setDisplayed] = useState('');
  const [deleting, setDeleting] = useState(false);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    const phrase = phrases[phraseIdx];
    if (paused) {
      const t = setTimeout(() => { setDeleting(true); setPaused(false); }, 2200);
      return () => clearTimeout(t);
    }
    if (!deleting && displayed.length < phrase.length) {
      const t = setTimeout(() => setDisplayed(phrase.slice(0, displayed.length + 1)), 38);
      return () => clearTimeout(t);
    }
    if (!deleting && displayed.length === phrase.length) {
      setPaused(true);
      return;
    }
    if (deleting && displayed.length > 0) {
      const t = setTimeout(() => setDisplayed(displayed.slice(0, -1)), 18);
      return () => clearTimeout(t);
    }
    if (deleting && displayed.length === 0) {
      setDeleting(false);
      setPhraseIdx((phraseIdx + 1) % phrases.length);
    }
  }, [displayed, deleting, phraseIdx, paused]);

  return (
    <span className="text-blue-400">
      {displayed}
      <span className="animate-blink border-r-2 border-blue-400 ml-0.5 inline-block h-5 w-0.5 align-middle" />
    </span>
  );
}

/* ── Animated report demo card ──────────────────────────── */
function AnimatedReportCard() {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: '-80px' });

  const hypotheses = [
    { label: 'Blocked DPF / Failed Regen', pct: 62, color: '#4f8ef7' },
    { label: 'Exhaust Pressure Sensor', pct: 23, color: '#f59e0b' },
    { label: 'EGR Restriction', pct: 10, color: '#f97316' },
    { label: 'Turbo Actuator Issue', pct: 5, color: '#475569' },
  ];

  return (
    <div ref={ref} className="bg-slate-900/60 border border-slate-700/50 rounded-2xl p-6 space-y-4 shadow-2xl shadow-black/40">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
          <span className="text-xs font-medium text-slate-500 uppercase tracking-wider">Diagnostic Intelligence Report</span>
        </div>
        <span className="text-xs text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 rounded-full px-2 py-0.5">Ready</span>
      </div>
      <div>
        <p className="text-slate-100 font-semibold mb-0.5">Limp mode after 30 miles</p>
        <p className="text-xs text-slate-500">2018 VW Passat 2.0 TDI · 87,400 miles</p>
      </div>
      <div className="space-y-3">
        {hypotheses.map(({ label, pct, color }, i) => (
          <div key={label}>
            <div className="flex justify-between items-center mb-1.5">
              <span className="text-xs text-slate-300">{label}</span>
              <motion.span
                className="text-xs font-bold"
                style={{ color }}
                initial={{ opacity: 0 }}
                animate={inView ? { opacity: 1 } : {}}
                transition={{ delay: 0.3 + i * 0.15 }}
              >
                {pct}%
              </motion.span>
            </div>
            <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden">
              <motion.div
                className="h-full rounded-full"
                style={{ backgroundColor: color }}
                initial={{ width: 0 }}
                animate={inView ? { width: `${pct}%` } : {}}
                transition={{ duration: 0.9, delay: 0.2 + i * 0.15, ease: [0.22, 1, 0.36, 1] }}
              />
            </div>
          </div>
        ))}
      </div>
      <div className="pt-2 border-t border-slate-800/60 flex items-center justify-between">
        <span className="text-xs font-medium text-amber-400 flex items-center gap-1.5">
          <div className="w-1.5 h-1.5 rounded-full bg-amber-400" />
          Caution — limit driving
        </span>
        <span className="text-xs text-slate-600">Check DPF codes first</span>
      </div>
    </div>
  );
}

/* ── Section reveal wrapper ─────────────────────────────── */
function Reveal({ children, delay = 0 }: { children: React.ReactNode, delay?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: '-60px' });
  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y: 32 }}
      animate={inView ? { opacity: 1, y: 0 } : {}}
      transition={{ duration: 0.6, delay, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}

/* ── Data ───────────────────────────────────────────────── */
const features = [
  { icon: Search, title: 'Plain English input', desc: 'Describe symptoms naturally — no jargon required.' },
  { icon: Activity, title: 'Ranked hypotheses', desc: 'Every cause gets a confidence score and the reasoning behind it.' },
  { icon: TrendingDown, title: 'Real diagnostic path', desc: 'Checks sequenced from cheapest to most invasive.' },
  { icon: ShieldCheck, title: 'Misdiagnosis protection', desc: 'Warns against costly wrong turns before you spend.' },
  { icon: AlertTriangle, title: 'Urgency signals', desc: 'Clear risk classification with honest reasoning.' },
];

const steps = [
  { n: '01', title: 'Tell us what the car is doing', desc: 'Describe symptoms in plain English. Add context like when it happens, any warning lights, and recent work done.' },
  { n: '02', title: 'RootCause identifies likely systems', desc: 'The AI analyses your input and asks targeted follow-up questions to narrow the fault path intelligently.' },
  { n: '03', title: 'Get ranked causes with confidence', desc: 'A structured report: ranked hypotheses, support and weakening factors, and what would confirm each theory.' },
  { n: '04', title: 'Follow a prioritised check path', desc: 'Clear next steps ordered by cost and diagnostic value. Warnings against common expensive mistakes.' },
];

const differentiators = [
  'Not just fault codes — full contextual reasoning',
  'Not generic AI chat — structured diagnostic logic',
  'Confidence-ranked hypotheses, not guesses',
  'Built to reduce guesswork, not increase it',
  'Honest uncertainty, not black-box answers',
];

const issueCards = [
  { icon: Car, title: 'No Start', color: 'text-blue-400 bg-blue-500/10 border-blue-500/20', desc: "Won't turn over or cranks but doesn't fire" },
  { icon: AlertTriangle, title: 'Limp Mode', color: 'text-amber-400 bg-amber-500/10 border-amber-500/20', desc: 'Reduced power protection state triggered' },
  { icon: TrendingDown, title: 'Loss of Power', color: 'text-orange-400 bg-orange-500/10 border-orange-500/20', desc: 'Sluggish acceleration or reduced pull' },
  { icon: Activity, title: 'Rough Idle', color: 'text-violet-400 bg-violet-500/10 border-violet-500/20', desc: 'Vibration or hunting at idle speed' },
  { icon: Thermometer, title: 'Overheating', color: 'text-red-400 bg-red-500/10 border-red-500/20', desc: 'Temperature gauge rising above normal' },
  { icon: AlertTriangle, title: 'Warning Lights', color: 'text-yellow-400 bg-yellow-500/10 border-yellow-500/20', desc: 'Dashboard illuminated with faults' },
  { icon: Battery, title: 'Battery Drain', color: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20', desc: 'Flat battery after sitting overnight' },
  { icon: Wind, title: 'Smoke', color: 'text-slate-400 bg-slate-500/10 border-slate-500/20', desc: 'White, blue, or black exhaust smoke' },
  { icon: Waves, title: 'Vibration', color: 'text-cyan-400 bg-cyan-500/10 border-cyan-500/20', desc: 'Shake through wheel, seat or body' },
  { icon: BookOpen, title: 'Intermittent Faults', color: 'text-pink-400 bg-pink-500/10 border-pink-500/20', desc: 'Random problems that come and go' },
];

/* ── Main ───────────────────────────────────────────────── */
export function Landing() {
  usePageTitle('RootCause — AI Car Diagnostics');
  const navigate = useNavigate();
  const heroRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: heroRef, offset: ['start start', 'end start'] });
  const heroOpacity = useTransform(scrollYProgress, [0, 0.8], [1, 0]);
  const heroY = useTransform(scrollYProgress, [0, 1], [0, 80]);

  return (
    <div className="min-h-screen bg-[#09090c] text-slate-200 overflow-x-hidden">
      {/* Nav */}
      <motion.nav
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="fixed top-0 left-0 right-0 z-50 h-16 flex items-center justify-between px-6 md:px-10 border-b border-slate-800/40 glass"
      >
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-lg bg-blue-600/20 border border-blue-500/30 flex items-center justify-center">
            <Zap className="w-3.5 h-3.5 text-blue-400" />
          </div>
          <span className="font-bold text-slate-100 tracking-tight">RootCause</span>
        </div>
        <div className="hidden md:flex items-center gap-6 text-sm text-slate-400">
          <a href="#how" className="hover:text-slate-200 transition-colors">How it works</a>
          <a href="#issues" className="hover:text-slate-200 transition-colors">Common Issues</a>
          <a href="#pricing" className="hover:text-slate-200 transition-colors">Pricing</a>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate('/diagnose')}
            className="hidden md:flex items-center gap-1.5 text-xs text-slate-600 hover:text-slate-400 transition-colors px-3 py-1.5 rounded-lg border border-slate-800 hover:border-slate-700"
          >
            <Command className="w-3 h-3" />
            <span>K</span>
          </button>
          <button
            onClick={() => navigate('/diagnose')}
            className="flex items-center gap-2 bg-blue-600 hover:bg-blue-500 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors shadow-lg shadow-blue-500/20"
          >
            Start Diagnosis
          </button>
        </div>
      </motion.nav>

      {/* Hero */}
      <section ref={heroRef} className="relative pt-32 pb-20 px-6 overflow-hidden min-h-screen flex items-center">
        {/* Grid bg */}
        <div className="absolute inset-0 opacity-[0.025]"
          style={{ backgroundImage: 'linear-gradient(to right, #4f8ef7 1px, transparent 1px), linear-gradient(to bottom, #4f8ef7 1px, transparent 1px)', backgroundSize: '72px 72px' }} />
        {/* Glows */}
        <div className="absolute top-1/3 left-1/4 w-96 h-96 bg-blue-600/6 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-1/3 right-1/4 w-64 h-64 bg-violet-600/4 rounded-full blur-3xl pointer-events-none" />

        <motion.div style={{ opacity: heroOpacity, y: heroY }} className="relative max-w-6xl mx-auto w-full">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            {/* Left: Text */}
            <motion.div variants={staggerContainer} initial="hidden" animate="visible">
              <motion.div variants={fadeUp} custom={0} className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-blue-500/20 bg-blue-500/5 text-blue-400 text-xs font-medium mb-8">
                <div className="w-1.5 h-1.5 rounded-full bg-blue-400 animate-pulse" />
                AI-Powered Diagnostic Intelligence
              </motion.div>

              <motion.h1 variants={fadeUp} custom={1} className="text-5xl md:text-6xl font-bold tracking-tight text-slate-50 mb-5 leading-tight">
                Car diagnostics<br />
                <span className="gradient-text">that think.</span>
              </motion.h1>

              <motion.div variants={fadeUp} custom={2} className="text-base text-slate-500 mb-2 font-mono h-6">
                <Typewriter />
              </motion.div>

              <motion.p variants={fadeUp} custom={3} className="text-lg text-slate-400 mb-8 leading-relaxed max-w-lg">
                Describe what your car is doing. RootCause narrows the fault, ranks the likely causes, and guides you to the right fix — before you spend a penny.
              </motion.p>

              <motion.div variants={fadeUp} custom={4} className="flex flex-col sm:flex-row gap-3 mb-10">
                <button
                  onClick={() => navigate('/diagnose')}
                  className="flex items-center justify-center gap-2.5 bg-blue-600 hover:bg-blue-500 text-white font-semibold px-8 py-4 rounded-xl transition-all shadow-xl shadow-blue-500/25 text-base group"
                >
                  <Zap className="w-5 h-5" />
                  Start a Diagnosis
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                </button>
                <a
                  href="#how"
                  className="flex items-center justify-center gap-2 text-slate-300 hover:text-slate-100 font-medium px-6 py-4 rounded-xl border border-slate-700/40 hover:border-slate-600 transition-all text-base"
                >
                  See How It Works
                  <ChevronRight className="w-4 h-4" />
                </a>
              </motion.div>

              <motion.div variants={fadeUp} custom={5} className="flex items-center gap-4">
                <div className="flex items-center gap-2 px-3 py-1.5 rounded-full border border-emerald-500/20 bg-emerald-500/5">
                  <div className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                  <p className="text-xs text-emerald-400 font-medium">No backend · Your API key · Your data</p>
                </div>
              </motion.div>
            </motion.div>

            {/* Right: Live report demo */}
            <motion.div
              initial={{ opacity: 0, x: 40 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.7, delay: 0.3, ease: [0.22, 1, 0.36, 1] }}
              className="relative"
            >
              <div className="absolute -inset-4 bg-blue-500/5 rounded-3xl blur-2xl" />
              <div className="relative">
                <AnimatedReportCard />
                {/* Floating chips */}
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 1.2, duration: 0.5 }}
                  className="absolute -top-3 -left-3 bg-slate-900 border border-slate-700/60 rounded-xl px-3 py-2 shadow-xl flex items-center gap-2"
                >
                  <div className="w-6 h-6 rounded-lg bg-blue-500/15 border border-blue-500/25 flex items-center justify-center">
                    <Activity className="w-3 h-3 text-blue-400" />
                  </div>
                  <div>
                    <p className="text-xs font-medium text-slate-200">4 hypotheses ranked</p>
                    <p className="text-xs text-slate-600">Confidence-weighted</p>
                  </div>
                </motion.div>
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 1.5, duration: 0.5 }}
                  className="absolute -bottom-3 -right-3 bg-slate-900 border border-slate-700/60 rounded-xl px-3 py-2 shadow-xl flex items-center gap-2"
                >
                  <div className="w-6 h-6 rounded-lg bg-emerald-500/15 border border-emerald-500/25 flex items-center justify-center">
                    <ShieldCheck className="w-3 h-3 text-emerald-400" />
                  </div>
                  <div>
                    <p className="text-xs font-medium text-slate-200">3 checks prioritised</p>
                    <p className="text-xs text-slate-600">Cheapest first</p>
                  </div>
                </motion.div>
              </div>
            </motion.div>
          </div>
        </motion.div>
      </section>

      {/* Feature strip */}
      <Reveal>
        <section className="py-10 border-y border-slate-800/40 bg-slate-900/20">
          <div className="max-w-6xl mx-auto px-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
              {features.map(({ icon: Icon, title, desc }, i) => (
                <motion.div
                  key={title}
                  initial={{ opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.4, delay: i * 0.07 }}
                  className="flex flex-col gap-3 p-4 rounded-xl bg-slate-900/40 border border-slate-800/40 hover:border-slate-700/60 transition-colors"
                >
                  <div className="w-8 h-8 rounded-lg bg-blue-500/10 border border-blue-500/20 flex items-center justify-center">
                    <Icon className="w-4 h-4 text-blue-400" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-slate-200 mb-1">{title}</p>
                    <p className="text-xs text-slate-500 leading-relaxed">{desc}</p>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        </section>
      </Reveal>

      {/* How it works */}
      <section id="how" className="py-24 px-6">
        <div className="max-w-5xl mx-auto">
          <Reveal>
            <div className="text-center mb-14">
              <p className="text-blue-400 text-sm font-medium tracking-wider uppercase mb-3">Process</p>
              <h2 className="text-3xl md:text-4xl font-bold text-slate-100 mb-4">How RootCause works</h2>
              <p className="text-slate-400 max-w-lg mx-auto">A structured, reasoning-first approach to vehicle fault diagnosis.</p>
            </div>
          </Reveal>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {steps.map(({ n, title, desc }, i) => (
              <motion.div
                key={n}
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: i * 0.1 }}
                className="flex gap-5 p-6 rounded-2xl bg-slate-900/40 border border-slate-800/40 hover:border-slate-700/50 transition-colors group"
              >
                <div className="flex-shrink-0">
                  <span className="text-3xl font-bold text-slate-700 group-hover:text-slate-600 transition-colors">{n}</span>
                </div>
                <div>
                  <h3 className="font-semibold text-slate-100 mb-2">{title}</h3>
                  <p className="text-sm text-slate-400 leading-relaxed">{desc}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Why different */}
      <section className="py-20 px-6 bg-slate-900/20">
        <div className="max-w-5xl mx-auto">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            <Reveal>
              <div>
                <p className="text-blue-400 text-sm font-medium tracking-wider uppercase mb-3">Difference</p>
                <h2 className="text-3xl md:text-4xl font-bold text-slate-100 mb-4">Why RootCause is different</h2>
                <p className="text-slate-400 mb-8 leading-relaxed">
                  Most tools either read codes and leave you guessing, or give you unstructured text. RootCause is built around how skilled diagnostic technicians actually think.
                </p>
                <ul className="space-y-3 mb-8">
                  {differentiators.map((item, i) => (
                    <motion.li
                      key={item}
                      initial={{ opacity: 0, x: -16 }}
                      whileInView={{ opacity: 1, x: 0 }}
                      viewport={{ once: true }}
                      transition={{ duration: 0.4, delay: i * 0.08 }}
                      className="flex items-start gap-3"
                    >
                      <CheckCircle className="w-5 h-5 text-blue-400 flex-shrink-0 mt-0.5" />
                      <span className="text-slate-300 text-sm">{item}</span>
                    </motion.li>
                  ))}
                </ul>
                <button
                  onClick={() => navigate('/diagnose')}
                  className="flex items-center gap-2 bg-blue-600 hover:bg-blue-500 text-white font-medium px-6 py-3 rounded-xl transition-colors text-sm"
                >
                  Try it now
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </Reveal>
            <Reveal delay={0.15}>
              <AnimatedReportCard />
            </Reveal>
          </div>
        </div>
      </section>

      {/* Common issues */}
      <section id="issues" className="py-24 px-6">
        <div className="max-w-6xl mx-auto">
          <Reveal>
            <div className="text-center mb-14">
              <p className="text-blue-400 text-sm font-medium tracking-wider uppercase mb-3">Coverage</p>
              <h2 className="text-3xl md:text-4xl font-bold text-slate-100 mb-4">Common issues RootCause can help with</h2>
              <p className="text-slate-400 max-w-lg mx-auto">Real car problems, reasoned through properly.</p>
            </div>
          </Reveal>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            {issueCards.map(({ icon: Icon, title, color, desc }, i) => (
              <motion.button
                key={title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.4, delay: i * 0.05 }}
                whileHover={{ y: -3, transition: { duration: 0.2 } }}
                onClick={() => navigate('/diagnose')}
                className="flex flex-col items-center gap-3 p-4 rounded-xl bg-slate-900/40 border border-slate-800/40 hover:border-slate-700/60 transition-colors text-center"
              >
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center border ${color}`}>
                  <Icon className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-slate-200 mb-1">{title}</p>
                  <p className="text-xs text-slate-500 leading-relaxed">{desc}</p>
                </div>
              </motion.button>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section id="pricing" className="py-24 px-6">
        <div className="max-w-4xl mx-auto">
          <Reveal>
            <div className="text-center mb-14">
              <p className="text-blue-400 text-sm font-medium tracking-wider uppercase mb-3">Pricing</p>
              <h2 className="text-3xl md:text-4xl font-bold text-slate-100 mb-4">Simple, honest pricing</h2>
              <p className="text-slate-400 max-w-lg mx-auto">Start diagnosing for free. Upgrade when you need the full toolkit.</p>
            </div>
          </Reveal>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Free */}
            <motion.div
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5 }}
              className="p-7 rounded-2xl bg-slate-900/40 border border-slate-800/40 flex flex-col"
            >
              <div className="mb-6">
                <p className="text-xs font-medium text-slate-500 uppercase tracking-wider mb-3">Free</p>
                <div className="flex items-baseline gap-1 mb-2">
                  <span className="text-4xl font-bold text-slate-100">£0</span>
                  <span className="text-slate-500 text-sm">/ forever</span>
                </div>
                <p className="text-sm text-slate-500">Get started, no card required.</p>
              </div>
              <ul className="space-y-3 mb-8 flex-1">
                {[
                  { icon: CheckCircle, label: '3 diagnostic questions per session', ok: true },
                  { icon: CheckCircle, label: '1 vehicle in garage', ok: true },
                  { icon: CheckCircle, label: '5 saved cases', ok: true },
                  { icon: CheckCircle, label: '1 OBD code lookup', ok: true },
                  { icon: Lock, label: 'AI reasoning chain', ok: false },
                  { icon: Lock, label: 'Mechanic brief generator', ok: false },
                  { icon: Lock, label: 'Car system diagram', ok: false },
                  { icon: Lock, label: 'Voice input', ok: false },
                ].map(({ icon: Icon, label, ok }) => (
                  <li key={label} className="flex items-center gap-3">
                    <Icon className={`w-4 h-4 flex-shrink-0 ${ok ? 'text-emerald-400' : 'text-slate-700'}`} />
                    <span className={`text-sm ${ok ? 'text-slate-300' : 'text-slate-600'}`}>{label}</span>
                  </li>
                ))}
              </ul>
              <button
                onClick={() => navigate('/diagnose')}
                className="w-full py-3 rounded-xl border border-slate-700/60 text-slate-300 hover:border-slate-600 hover:text-slate-100 transition-colors text-sm font-medium"
              >
                Start for free
              </button>
            </motion.div>

            {/* Pro */}
            <motion.div
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: 0.1 }}
              className="p-7 rounded-2xl bg-gradient-to-br from-blue-950/60 to-slate-900/80 border border-blue-500/25 flex flex-col relative overflow-hidden"
            >
              <div className="absolute top-0 right-0 px-3 py-1.5 bg-gradient-to-r from-amber-500 to-orange-500 rounded-bl-xl rounded-tr-2xl">
                <span className="text-xs font-bold text-white">PRO</span>
              </div>
              <div className="absolute top-0 right-0 w-48 h-48 bg-blue-500/5 rounded-full blur-3xl pointer-events-none" />
              <div className="mb-6">
                <p className="text-xs font-medium text-blue-400 uppercase tracking-wider mb-3">Pro</p>
                <div className="flex items-baseline gap-1 mb-1">
                  <span className="text-4xl font-bold text-slate-100">£8.99</span>
                  <span className="text-slate-500 text-sm">/ month</span>
                </div>
                <p className="text-xs text-slate-600 mb-2">Billed annually · or £12.99/mo monthly</p>
                <p className="text-sm text-slate-400">Everything you need to diagnose like a pro.</p>
              </div>
              <ul className="space-y-3 mb-8 flex-1">
                {[
                  { icon: Activity, label: '8 deep diagnostic questions' },
                  { icon: Car, label: 'Unlimited vehicles in garage' },
                  { icon: FileText, label: 'Unlimited saved cases' },
                  { icon: Gauge, label: 'Unlimited OBD code lookups' },
                  { icon: Brain, label: 'AI reasoning chain — see the logic' },
                  { icon: FileText, label: 'Mechanic brief — print-ready for your garage' },
                  { icon: ShieldCheck, label: 'Car system diagram — visual fault map' },
                  { icon: Mic, label: 'Voice input for symptoms' },
                ].map(({ icon: Icon, label }) => (
                  <li key={label} className="flex items-center gap-3">
                    <Icon className="w-4 h-4 flex-shrink-0 text-blue-400" />
                    <span className="text-sm text-slate-300">{label}</span>
                  </li>
                ))}
              </ul>
              <button
                onClick={() => navigate('/settings')}
                className="w-full py-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold transition-colors shadow-lg shadow-blue-500/20"
              >
                Start free 7-day trial
              </button>
              <p className="text-xs text-slate-600 text-center mt-3">No card needed for trial · Cancel anytime</p>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Trust section */}
      <Reveal>
        <section className="py-20 px-6 bg-slate-900/20 border-y border-slate-800/40">
          <div className="max-w-4xl mx-auto text-center">
            <div className="w-12 h-12 rounded-2xl bg-blue-600/15 border border-blue-500/20 flex items-center justify-center mx-auto mb-6">
              <ShieldCheck className="w-6 h-6 text-blue-400" />
            </div>
            <h2 className="text-3xl font-bold text-slate-100 mb-4">"Built to guide, not guess."</h2>
            <p className="text-slate-400 max-w-2xl mx-auto mb-10 leading-relaxed">
              RootCause never pretends certainty where there is uncertainty. Every output shows confidence scores, supporting evidence, and what information is missing. Transparent reasoning, not black-box answers.
            </p>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {[
                { label: 'Transparent uncertainty', sub: 'Ranked probabilities, not definitive answers' },
                { label: 'Low-cost checks first', sub: 'Cheapest diagnostics always prioritised' },
                { label: 'Honest risk guidance', sub: 'Clear urgency signals with reasoning' },
                { label: 'Misdiagnosis warnings', sub: 'Protect against expensive wrong turns' },
              ].map(({ label, sub }, i) => (
                <motion.div
                  key={label}
                  initial={{ opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.4, delay: i * 0.08 }}
                  className="p-4 rounded-xl bg-slate-900/50 border border-slate-800/40"
                >
                  <p className="text-sm font-semibold text-slate-200 mb-1">{label}</p>
                  <p className="text-xs text-slate-500">{sub}</p>
                </motion.div>
              ))}
            </div>
          </div>
        </section>
      </Reveal>

      {/* CTA */}
      <section className="py-28 px-6 text-center relative overflow-hidden">
        <div className="absolute inset-0 opacity-[0.03]"
          style={{ backgroundImage: 'radial-gradient(circle, #4f8ef7 1px, transparent 1px)', backgroundSize: '32px 32px' }} />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[300px] bg-blue-600/6 rounded-full blur-3xl pointer-events-none" />
        <Reveal>
          <div className="relative max-w-2xl mx-auto">
            <h2 className="text-4xl md:text-5xl font-bold text-slate-100 mb-4">
              Start your first diagnosis now
            </h2>
            <p className="text-slate-400 mb-10 text-lg">
              Tell RootCause what your car is doing. It will think through the fault like a skilled diagnostic technician.
            </p>
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => navigate('/diagnose')}
              className="inline-flex items-center gap-3 bg-blue-600 hover:bg-blue-500 text-white font-semibold px-10 py-5 rounded-2xl transition-colors shadow-2xl shadow-blue-500/25 text-lg group"
            >
              <Zap className="w-5 h-5" />
              Start a Diagnosis
              <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
            </motion.button>
          </div>
        </Reveal>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-800/40 py-10 px-6">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="w-6 h-6 rounded bg-blue-600/20 border border-blue-500/30 flex items-center justify-center">
              <Zap className="w-3 h-3 text-blue-400" />
            </div>
            <span className="font-bold text-slate-500 text-sm">RootCause</span>
          </div>
          <p className="text-xs text-slate-700 text-center max-w-sm">
            RootCause provides diagnostic guidance, not professional mechanical advice. Always consult a qualified technician for safety-critical repairs.
          </p>
          <div className="flex items-center gap-4 text-xs text-slate-700">
            <Link to="/privacy" className="hover:text-slate-400 transition-colors">Privacy</Link>
            <Link to="/terms" className="hover:text-slate-400 transition-colors">Terms</Link>
            <a href="mailto:hello@rootcause.app" className="hover:text-slate-400 transition-colors">Contact</a>
          </div>
        </div>
      </footer>
    </div>
  );
}
