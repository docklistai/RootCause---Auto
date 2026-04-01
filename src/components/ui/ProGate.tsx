import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Lock, Zap, Check, X, ChevronRight, Star } from 'lucide-react';
import { clsx } from 'clsx';
import { useSubscription } from '../../store/useSubscriptionStore';
import { toast } from './Toast';

// ── Pro badge ─────────────────────────────────────────────

export function ProBadge({ small = false }: { small?: boolean }) {
  return (
    <span className={clsx(
      'inline-flex items-center gap-1 font-bold tracking-wide rounded-full border',
      'bg-gradient-to-r from-amber-500/15 to-orange-500/15 border-amber-500/30 text-amber-400',
      small ? 'text-[9px] px-1.5 py-0.5' : 'text-[10px] px-2 py-0.5'
    )}>
      <Star className={clsx('fill-current', small ? 'w-2 h-2' : 'w-2.5 h-2.5')} />
      PRO
    </span>
  );
}

// ── Feature list used in upgrade modal ────────────────────

const PRO_FEATURES = [
  { label: 'Full AI reasoning chain', desc: 'See exactly how RootCause thinks' },
  { label: 'Up to 8 diagnostic questions', desc: 'vs 3 on free — deeper diagnosis' },
  { label: 'Mechanic Brief generator', desc: 'Ready-to-print garage brief' },
  { label: 'Animated car system diagram', desc: 'Visual fault location' },
  { label: 'Multi-code OBD lookup', desc: 'Analyse up to 10 codes at once' },
  { label: 'Voice input for symptoms', desc: 'Speak instead of type' },
  { label: 'Unlimited vehicles', desc: 'vs 1 on free plan' },
  { label: 'Unlimited saved cases', desc: 'vs 5 on free plan' },
  { label: 'PDF export & reports', desc: 'Download and share your diagnosis' },
  { label: 'Unlimited Second Opinion', desc: 'vs 1 per week on free' },
];

const FREE_LIMITS = [
  '3 questions per session',
  '1 vehicle in garage',
  '5 saved cases',
  '1 OBD code at a time',
  '1 Second Opinion/week',
];

// ── Upgrade modal ─────────────────────────────────────────

interface UpgradeModalProps {
  open: boolean;
  onClose: () => void;
  feature?: string;
}

export function UpgradeModal({ open, onClose, feature }: UpgradeModalProps) {
  const [billing, setBilling] = useState<'monthly' | 'annual'>('annual');
  const { upgradeToPro, trialUsed } = useSubscription();

  const monthly = 12.99;
  const annual = 8.99; // per month billed annually
  const price = billing === 'monthly' ? monthly : annual;
  const saving = Math.round((1 - annual / monthly) * 100);

  const handleUpgrade = () => {
    upgradeToPro();
    toast.success(
      'Welcome to RootCause Pro',
      trialUsed ? 'Pro features unlocked' : '7-day free trial started'
    );
    onClose();
  };

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            className="fixed inset-0 bg-black/75 z-[90] backdrop-blur-sm"
            onClick={onClose}
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 12 }}
            transition={{ type: 'spring', stiffness: 380, damping: 30 }}
            className="fixed inset-0 flex items-center justify-center z-[91] p-4 pointer-events-none"
          >
            <div className="w-full max-w-md bg-[#0a0c12] border border-slate-700/60 rounded-2xl shadow-2xl shadow-black/70 overflow-hidden pointer-events-auto">
              {/* Header */}
              <div className="relative px-6 pt-6 pb-5 border-b border-slate-800/50 bg-gradient-to-b from-amber-500/5 to-transparent">
                <button onClick={onClose} className="absolute top-4 right-4 p-1.5 rounded-lg hover:bg-slate-800/60 transition-colors">
                  <X className="w-4 h-4 text-slate-500" />
                </button>
                <div className="flex items-center gap-2 mb-2">
                  <div className="w-8 h-8 rounded-lg bg-amber-500/15 border border-amber-500/30 flex items-center justify-center">
                    <Zap className="w-4 h-4 text-amber-400 fill-current" />
                  </div>
                  <ProBadge />
                </div>
                <h2 className="text-lg font-bold text-slate-100 mb-1">
                  {feature ? `Unlock ${feature}` : 'Upgrade to RootCause Pro'}
                </h2>
                <p className="text-sm text-slate-400">
                  {trialUsed
                    ? 'Get full access to every diagnostic tool.'
                    : 'Start your 7-day free trial — no card required to start.'}
                </p>
              </div>

              {/* Billing toggle */}
              <div className="px-6 pt-4 pb-2">
                <div className="flex items-center gap-1 p-1 bg-slate-800/60 border border-slate-700/40 rounded-xl w-fit mx-auto">
                  {(['monthly', 'annual'] as const).map(b => (
                    <button
                      key={b}
                      onClick={() => setBilling(b)}
                      className={clsx(
                        'px-4 py-1.5 rounded-lg text-xs font-medium transition-all',
                        billing === b
                          ? 'bg-slate-700 text-slate-100 shadow'
                          : 'text-slate-500 hover:text-slate-300'
                      )}
                    >
                      {b === 'monthly' ? 'Monthly' : (
                        <span className="flex items-center gap-1.5">
                          Annual
                          <span className="px-1 py-0.5 bg-emerald-500/15 text-emerald-400 text-[9px] font-bold rounded">
                            -{saving}%
                          </span>
                        </span>
                      )}
                    </button>
                  ))}
                </div>

                {/* Price */}
                <div className="text-center mt-4 mb-3">
                  <div className="flex items-end justify-center gap-1">
                    <span className="text-3xl font-bold text-slate-100">£{price.toFixed(2)}</span>
                    <span className="text-slate-500 text-sm mb-1">/mo</span>
                  </div>
                  {billing === 'annual' && (
                    <p className="text-xs text-slate-500">Billed £{(annual * 12).toFixed(0)}/year</p>
                  )}
                </div>
              </div>

              {/* Features */}
              <div className="px-6 pb-4 max-h-48 overflow-y-auto">
                <div className="space-y-2">
                  {PRO_FEATURES.map((f, i) => (
                    <div key={i} className="flex items-start gap-2">
                      <Check className="w-3.5 h-3.5 text-emerald-400 mt-0.5 flex-shrink-0" />
                      <div>
                        <span className="text-xs font-medium text-slate-200">{f.label}</span>
                        <span className="text-[11px] text-slate-500"> — {f.desc}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* CTA */}
              <div className="px-6 pb-6 space-y-2">
                <button
                  onClick={handleUpgrade}
                  className="w-full py-3 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-white font-semibold text-sm transition-all shadow-lg shadow-amber-500/20 flex items-center justify-center gap-2"
                >
                  <Zap className="w-4 h-4 fill-current" />
                  {trialUsed ? `Start Pro — £${price.toFixed(2)}/mo` : 'Start Free 7-Day Trial'}
                  <ChevronRight className="w-4 h-4" />
                </button>
                {!trialUsed && (
                  <p className="text-center text-xs text-slate-600">No credit card required · Cancel anytime</p>
                )}
                <button onClick={onClose} className="w-full text-xs text-slate-600 hover:text-slate-400 transition-colors py-1">
                  Maybe later
                </button>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}

// ── ProGate — soft blur overlay ───────────────────────────

interface ProGateProps {
  feature: string;
  description?: string;
  children: React.ReactNode;
  compact?: boolean;
}

export function ProGate({ feature, description, children, compact = false }: ProGateProps) {
  const [modalOpen, setModalOpen] = useState(false);
  const { plan } = useSubscription();

  if (plan === 'pro') return <>{children}</>;

  if (compact) {
    return (
      <>
        <UpgradeModal open={modalOpen} onClose={() => setModalOpen(false)} feature={feature} />
        <button
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-500/8 border border-amber-500/20 hover:border-amber-500/35 transition-colors group"
        >
          <Lock className="w-3 h-3 text-amber-500/70 group-hover:text-amber-400 transition-colors" />
          <span className="text-xs text-amber-500/70 group-hover:text-amber-400 transition-colors">{feature}</span>
          <ProBadge small />
        </button>
      </>
    );
  }

  return (
    <>
      <UpgradeModal open={modalOpen} onClose={() => setModalOpen(false)} feature={feature} />
      <div className="relative rounded-2xl overflow-hidden border border-amber-500/15">
        {/* Blurred content */}
        <div className="pointer-events-none select-none blur-sm opacity-40">
          {children}
        </div>
        {/* Overlay */}
        <div
          onClick={() => setModalOpen(true)}
          className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-gradient-to-t from-slate-950/90 via-slate-950/70 to-transparent cursor-pointer group"
        >
          <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center group-hover:scale-110 transition-transform">
            <Lock className="w-5 h-5 text-amber-400" />
          </div>
          <div className="text-center px-4">
            <div className="flex items-center justify-center gap-1.5 mb-1">
              <p className="text-sm font-semibold text-slate-100">{feature}</p>
              <ProBadge small />
            </div>
            {description && <p className="text-xs text-slate-400">{description}</p>}
          </div>
          <span className="flex items-center gap-1 text-xs font-medium text-amber-400 group-hover:text-amber-300 transition-colors">
            Unlock with Pro <ChevronRight className="w-3.5 h-3.5" />
          </span>
        </div>
      </div>
    </>
  );
}

// ── Inline locked button replacement ─────────────────────

export function LockedButton({ feature, label, icon, className }: { feature: string; label: string; icon?: React.ReactNode; className?: string }) {
  const [modalOpen, setModalOpen] = useState(false);
  return (
    <>
      <UpgradeModal open={modalOpen} onClose={() => setModalOpen(false)} feature={feature} />
      <button
        onClick={() => setModalOpen(true)}
        className={clsx(
          'flex items-center gap-2 px-3 py-2 rounded-xl border border-amber-500/20 bg-amber-500/5 hover:bg-amber-500/8 text-amber-500/70 hover:text-amber-400 transition-all text-xs font-medium',
          className
        )}
      >
        {icon || <Lock className="w-3.5 h-3.5" />}
        {label}
        <ProBadge small />
      </button>
    </>
  );
}

// ── Pricing cards (used in Settings) ─────────────────────

export function PricingSection() {
  const [billing, setBilling] = useState<'monthly' | 'annual'>('annual');
  const [upgradeOpen, setUpgradeOpen] = useState(false);
  const { plan, upgradeToPro, downgradeToFree, trialUsed } = useSubscription();
  const isPro = plan === 'pro';

  const monthly = 12.99;
  const annualPerMonth = 8.99;
  const saving = Math.round((1 - annualPerMonth / monthly) * 100);

  return (
    <>
      <UpgradeModal open={upgradeOpen} onClose={() => setUpgradeOpen(false)} />
      <div className="space-y-4">
        {/* Plan status banner */}
        {isPro ? (
          <div className="flex items-center gap-3 p-4 rounded-xl bg-gradient-to-r from-amber-500/8 to-orange-500/5 border border-amber-500/25">
            <div className="w-9 h-9 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center flex-shrink-0">
              <Zap className="w-4 h-4 text-amber-400 fill-current" />
            </div>
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-0.5">
                <span className="text-sm font-semibold text-slate-100">RootCause Pro</span>
                <ProBadge small />
              </div>
              <p className="text-xs text-slate-400">All features unlocked. Thanks for supporting RootCause.</p>
            </div>
            <button
              onClick={() => { downgradeToFree(); toast.info('Downgraded to Free'); }}
              className="text-xs text-slate-600 hover:text-slate-400 transition-colors px-2"
            >
              Cancel
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-3 p-4 rounded-xl bg-slate-800/40 border border-slate-700/40">
            <div className="w-9 h-9 rounded-xl bg-slate-700/60 border border-slate-600/40 flex items-center justify-center flex-shrink-0">
              <Lock className="w-4 h-4 text-slate-400" />
            </div>
            <div className="flex-1">
              <p className="text-sm font-semibold text-slate-200">Free Plan</p>
              <p className="text-xs text-slate-500">{FREE_LIMITS.slice(0, 3).join(' · ')}</p>
            </div>
            <button
              onClick={() => setUpgradeOpen(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500/15 border border-amber-500/30 text-amber-400 text-xs font-semibold hover:bg-amber-500/20 transition-colors"
            >
              <Zap className="w-3 h-3 fill-current" />
              Upgrade
            </button>
          </div>
        )}

        {/* Plan comparison */}
        {!isPro && (
          <div className="rounded-2xl border border-amber-500/20 bg-gradient-to-b from-amber-500/5 to-transparent p-5">
            <div className="flex items-center gap-2 mb-4">
              <Zap className="w-4 h-4 text-amber-400 fill-current" />
              <span className="text-sm font-semibold text-slate-100">Everything in Pro</span>
            </div>

            {/* Billing toggle */}
            <div className="flex items-center gap-1 p-1 bg-slate-800/60 border border-slate-700/40 rounded-xl w-fit mb-4">
              {(['monthly', 'annual'] as const).map(b => (
                <button
                  key={b}
                  onClick={() => setBilling(b)}
                  className={clsx(
                    'px-3 py-1 rounded-lg text-xs font-medium transition-all',
                    billing === b ? 'bg-slate-700 text-slate-100' : 'text-slate-500 hover:text-slate-300'
                  )}
                >
                  {b === 'monthly' ? 'Monthly' : (
                    <span className="flex items-center gap-1">
                      Annual
                      <span className="text-[9px] font-bold text-emerald-400">-{saving}%</span>
                    </span>
                  )}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mb-4">
              {PRO_FEATURES.map((f, i) => (
                <div key={i} className="flex items-center gap-2">
                  <Check className="w-3.5 h-3.5 text-emerald-400 flex-shrink-0" />
                  <span className="text-xs text-slate-300">{f.label}</span>
                </div>
              ))}
            </div>

            <div className="flex items-center justify-between">
              <div>
                <span className="text-2xl font-bold text-slate-100">
                  £{billing === 'monthly' ? monthly.toFixed(2) : annualPerMonth.toFixed(2)}
                </span>
                <span className="text-slate-500 text-sm">/mo</span>
                {billing === 'annual' && <p className="text-xs text-slate-600">Billed £{(annualPerMonth * 12).toFixed(0)}/year</p>}
              </div>
              <button
                onClick={() => { upgradeToPro(); toast.success('Welcome to Pro!', trialUsed ? 'All features unlocked' : '7-day trial started — enjoy!'); }}
                className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-white font-semibold text-sm transition-all shadow-lg shadow-amber-500/20"
              >
                <Zap className="w-4 h-4 fill-current" />
                {trialUsed ? 'Upgrade' : '7-day free trial'}
              </button>
            </div>
            {!trialUsed && <p className="text-xs text-slate-600 mt-2">No credit card required</p>}
          </div>
        )}
      </div>
    </>
  );
}
