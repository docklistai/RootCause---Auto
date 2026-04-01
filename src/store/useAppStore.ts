import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { Vehicle, DiagnosticCase, DiagnosisFormData } from '../types';
import { createAnonymousUserId } from '../lib/userIdentity';

interface SessionAnswer {
  question: string;
  reason: string;
  answer: string;
  reasoningChain?: string;
}

interface ActiveSession {
  caseId: string;
  vehicleId: string;
  context: Partial<DiagnosisFormData>;
  answers: SessionAnswer[];
  hypotheses: Array<{
    causeName: string;
    system: string;
    confidenceScore: number;
    trend?: 'up' | 'down' | 'stable';
  }>;
  overallConfidence: number;
  urgency: string;
  systems: string[];
  questionCount: number;
  reportData: DiagnosticCase | null;
  phase: 'idle' | 'questioning' | 'generating' | 'complete';
}

interface AppState {
  // Persisted data
  vehicles: Vehicle[];
  cases: DiagnosticCase[];
  appUserId: string;
  sessionToken: string;
  hasOnboarded: boolean;
  userName: string;
  userEmail: string;

  // Session (not persisted)
  activeSession: ActiveSession | null;
  selectedCase: DiagnosticCase | null;
  currentDiagnosisForm: Partial<DiagnosisFormData>;
  currentDiagnosisStep: number;
  sidebarOpen: boolean;

  // Vehicle actions
  setVehicles: (vehicles: Vehicle[]) => void;
  addVehicle: (v: Vehicle) => void;
  updateVehicle: (id: string, updates: Partial<Vehicle>) => void;
  removeVehicle: (id: string) => void;

  // Case actions
  setCases: (cases: DiagnosticCase[]) => void;
  addCase: (c: DiagnosticCase) => void;
  updateCase: (id: string, updates: Partial<DiagnosticCase>) => void;
  removeCase: (id: string) => void;
  clearCases: () => void;

  // Session actions
  startSession: (vehicleId: string, form: Partial<DiagnosisFormData>) => string;
  updateSession: (updates: Partial<ActiveSession>) => void;
  clearSession: () => void;
  setSelectedCase: (c: DiagnosticCase | null) => void;

  // Form actions
  updateDiagnosisForm: (data: Partial<DiagnosisFormData>) => void;
  setDiagnosisStep: (step: number) => void;
  resetDiagnosisForm: () => void;

  // UI / profile actions
  toggleSidebar: () => void;
  setSidebarOpen: (open: boolean) => void;
  setAppUserId: (id: string) => void;
  setSessionToken: (token: string) => void;
  setHasOnboarded: (v: boolean) => void;
  setUserProfile: (name: string, email: string) => void;
}

const defaultForm: Partial<DiagnosisFormData> = {
  vehicle: {},
  symptomDescription: '',
  warningLights: [],
  conditions: [],
  recentWork: [],
  isDrivable: null,
  restartFix: null,
  noises: '',
  smells: '',
  frequency: '',
  duration: '',
  weatherRelevant: null,
};

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      vehicles: [],
      cases: [],
      appUserId: createAnonymousUserId(),
      sessionToken: '',
      hasOnboarded: false,
      userName: '',
      userEmail: '',
      activeSession: null,
      selectedCase: null,
      currentDiagnosisForm: defaultForm,
      currentDiagnosisStep: 1,
      sidebarOpen: false,

      setVehicles: (vehicles) => set({ vehicles }),
      addVehicle: (v) => set(s => ({ vehicles: [...s.vehicles, v] })),
      updateVehicle: (id, updates) => set(s => ({
        vehicles: s.vehicles.map(v => v.id === id ? { ...v, ...updates } : v)
      })),
      removeVehicle: (id) => set(s => ({ vehicles: s.vehicles.filter(v => v.id !== id) })),

      setCases: (cases) => set({ cases }),
      addCase: (c) => set(s => ({ cases: [c, ...s.cases] })),
      updateCase: (id, updates) => set(s => ({
        cases: s.cases.map(c => c.id === id ? { ...c, ...updates } : c)
      })),
      removeCase: (id) => set(s => ({ cases: s.cases.filter(c => c.id !== id) })),
      clearCases: () => set({ cases: [] }),

      startSession: (vehicleId, form) => {
        const id = `case_${Date.now()}`;
        set({
          activeSession: {
            caseId: id,
            vehicleId,
            context: form,
            answers: [],
            hypotheses: [],
            overallConfidence: 0,
            urgency: 'caution',
            systems: [],
            questionCount: 0,
            reportData: null,
            phase: 'questioning',
          }
        });
        return id;
      },

      updateSession: (updates) => set(s => ({
        activeSession: s.activeSession ? { ...s.activeSession, ...updates } : null
      })),

      clearSession: () => set({ activeSession: null }),
      setSelectedCase: (c) => set({ selectedCase: c }),

      updateDiagnosisForm: (data) => set(s => ({
        currentDiagnosisForm: { ...s.currentDiagnosisForm, ...data }
      })),
      setDiagnosisStep: (step) => set({ currentDiagnosisStep: step }),
      resetDiagnosisForm: () => set({ currentDiagnosisForm: defaultForm, currentDiagnosisStep: 1 }),

      toggleSidebar: () => set(s => ({ sidebarOpen: !s.sidebarOpen })),
      setSidebarOpen: (open) => set({ sidebarOpen: open }),
      setAppUserId: (id) => set({ appUserId: id }),
      setSessionToken: (token) => set({ sessionToken: token }),
      setHasOnboarded: (v) => set({ hasOnboarded: v }),
      setUserProfile: (name, email) => set({ userName: name, userEmail: email }),
    }),
    {
      name: 'rootcause-store',
      storage: createJSONStorage(() => localStorage),
      merge: (persistedState, currentState) => {
        const typedState = (persistedState as Partial<AppState>) || {};
        return {
          ...currentState,
          ...typedState,
          appUserId: typedState.appUserId || currentState.appUserId,
          sessionToken: typedState.sessionToken || currentState.sessionToken,
        };
      },
      partialize: (s) => ({
        vehicles: s.vehicles,
        cases: s.cases,
        appUserId: s.appUserId,
        sessionToken: s.sessionToken,
        hasOnboarded: s.hasOnboarded,
        userName: s.userName,
        userEmail: s.userEmail,
      }),
    }
  )
);
