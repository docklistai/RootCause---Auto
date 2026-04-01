export type FuelType = 'petrol' | 'diesel' | 'hybrid' | 'electric' | 'lpg';
export type TransmissionType = 'manual' | 'automatic' | 'cvt' | 'dct';
export type EngineType = '3-cylinder' | '4-cylinder' | '6-cylinder' | 'v8' | 'rotary' | 'electric';

export interface Vehicle {
  id: string;
  userId: string;
  make: string;
  model: string;
  year: number;
  engine: EngineType;
  fuelType: FuelType;
  transmission: TransmissionType;
  mileage: number;
  nickname?: string;
  caseCount: number;
  notes?: string;
}

export type UrgencyLevel = 'monitor' | 'caution' | 'urgent' | 'stop';
export type CaseStatus = 'unresolved' | 'in_progress' | 'solved';
export type AnswerType = 'choice' | 'text' | 'boolean' | 'scale';

export interface DiagnosticQuestion {
  id: string;
  caseId: string;
  question: string;
  reason: string;
  answer?: string;
  answerType: AnswerType;
  options?: string[];
}

export interface DiagnosticHypothesis {
  id: string;
  caseId: string;
  causeName: string;
  system: string;
  confidenceScore: number;
  shortExplanation: string;
  supportFactors: string[];
  weakeningFactors: string[];
  recommendedChecks: DiagnosticCheck[];
  warnings: string[];
}

export interface DiagnosticCheck {
  what: string;
  expectedResult: string;
  difficulty: 'easy' | 'moderate' | 'advanced';
  costLevel: 'free' | 'low' | 'medium' | 'high';
  requiresGarage: boolean;
}

export interface CaseOutcome {
  id: string;
  caseId: string;
  solved: boolean;
  fixDescription?: string;
  repairCostBand?: 'under-50' | '50-200' | '200-500' | '500-1500' | 'over-1500';
  notes?: string;
}

export interface DiagnosticCase {
  id: string;
  userId: string;
  vehicleId: string;
  vehicle?: Vehicle;
  title: string;
  symptomDescription: string;
  summary?: string;
  warningLights: string[];
  conditions: string[];
  recentWork: string[];
  urgency: UrgencyLevel;
  status: CaseStatus;
  hypotheses: DiagnosticHypothesis[];
  questions: DiagnosticQuestion[];
  outcome?: CaseOutcome;
  missingInformation: string[];
  doNotDoYet: string[];
  repairPathSummary?: RepairPathItem[];
  createdAt: string;
  updatedAt: string;
}

export interface RepairPathItem {
  label: string;
  description: string;
  costBand: 'free' | 'low' | 'medium' | 'high';
  stage: 'check' | 'repair' | 'replace';
}

export interface FaultType {
  id: string;
  title: string;
  icon: string;
  description: string;
  commonCauses: string[];
  misdiagnoses: string[];
  urgencyNote: string;
  isUrgent: boolean;
}

export type DiagnosisStep = 1 | 2 | 3 | 4;

export interface DiagnosisFormData {
  vehicle: Partial<Vehicle>;
  symptomDescription: string;
  warningLights: string[];
  conditions: string[];
  recentWork: string[];
  isDrivable: boolean | null;
  restartFix: boolean | null;
  noises: string;
  smells: string;
  frequency: string;
  duration: string;
  weatherRelevant: boolean | null;
}
