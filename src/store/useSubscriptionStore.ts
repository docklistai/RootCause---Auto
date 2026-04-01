import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';

export type Plan = 'free' | 'pro';

export interface SubscriptionState {
  plan: Plan;
  // Trial tracking
  trialUsed: boolean;
  diagnosisSessionsThisMonth: number;
  obdLookupsToday: number;
  secondOpinionsThisWeek: number;
  // Actions
  upgradeToPro: () => void;
  downgradeToFree: () => void;
  recordDiagnosisSession: () => void;
  recordOBDLookup: () => void;
  recordSecondOpinion: () => void;
}

// Per-plan limits
export const PLAN_LIMITS = {
  free: {
    maxQuestions: 3,
    maxVehicles: 1,
    maxSavedCases: 5,
    maxOBDCodes: 1,
    obdLookupsPerDay: 2,
    secondOpinionsPerWeek: 1,
    reasoningChain: false,
    mechanicBrief: false,
    carDiagram: false,
    voiceInput: false,
    exportReports: false,
    multiCodeOBD: false,
    fullHypotheses: false,
  },
  pro: {
    maxQuestions: 8,
    maxVehicles: Infinity,
    maxSavedCases: Infinity,
    maxOBDCodes: 10,
    obdLookupsPerDay: Infinity,
    secondOpinionsPerWeek: Infinity,
    reasoningChain: true,
    mechanicBrief: true,
    carDiagram: true,
    voiceInput: true,
    exportReports: true,
    multiCodeOBD: true,
    fullHypotheses: true,
  },
} as const;

export const useSubscription = create<SubscriptionState>()(
  persist(
    (set) => ({
      plan: 'free',
      trialUsed: false,
      diagnosisSessionsThisMonth: 0,
      obdLookupsToday: 0,
      secondOpinionsThisWeek: 0,

      upgradeToPro: () => set({ plan: 'pro', trialUsed: true }),
      downgradeToFree: () => set({ plan: 'free' }),
      recordDiagnosisSession: () => set(s => ({ diagnosisSessionsThisMonth: s.diagnosisSessionsThisMonth + 1 })),
      recordOBDLookup: () => set(s => ({ obdLookupsToday: s.obdLookupsToday + 1 })),
      recordSecondOpinion: () => set(s => ({ secondOpinionsThisWeek: s.secondOpinionsThisWeek + 1 })),
    }),
    {
      name: 'rootcause-subscription',
      storage: createJSONStorage(() => localStorage),
    }
  )
);

// Convenience hook
export function usePlan() {
  const { plan, upgradeToPro } = useSubscription();
  const isPro = plan === 'pro';
  const limits = PLAN_LIMITS[plan];
  const can = (feature: keyof typeof PLAN_LIMITS['pro']) => {
    const val = limits[feature];
    return typeof val === 'boolean' ? val : (val as number) > 0;
  };
  return { plan, isPro, limits, can, upgradeToPro };
}
