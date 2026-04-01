export type UrgencyLevel = 'monitor' | 'caution' | 'urgent' | 'stop';
export type ConfidenceBand = 'strong' | 'moderate' | 'weak' | 'insufficient';
export interface VehicleProfile {
    make: string;
    model: string;
    year: number;
    fuel: string;
    transmission: string;
    mileage: number;
}
export interface DiagnosticIntake {
    vehicle: VehicleProfile;
    symptomDescription: string;
    warningLights: string[];
    conditions: string[];
    recentWork: string[];
    isDrivable: boolean | null;
    restartFix: boolean | null;
    noises?: string;
    smells?: string;
    frequency?: string;
    duration?: string;
    obdCodes?: string[];
    previousAnswers?: Array<{
        question: string;
        answer: string;
    }>;
}
export interface HypothesisResponse {
    causeName: string;
    system: string;
    confidenceScore: number;
    supportFactors: string[];
    weakeningFactors: string[];
    shortExplanation: string;
}
export interface RecommendedCheckResponse {
    what: string;
    expectedResult: string;
    difficulty: 'easy' | 'moderate' | 'advanced';
    costLevel: 'free' | 'low' | 'medium' | 'high';
    requiresGarage: boolean;
    reason: string;
}
export interface DiagnosticCaseRequest {
    intake: DiagnosticIntake;
}
export interface DiagnosticCaseResponse {
    caseId: string;
    summary: string;
    urgency: UrgencyLevel;
    confidenceBand: ConfidenceBand;
    affectedSystems: string[];
    hypotheses: HypothesisResponse[];
    recommendedChecks: RecommendedCheckResponse[];
    doNotDoYet: string[];
    missingInformation: string[];
    nextQuestion: {
        question: string;
        reason: string;
        options: string[];
    };
}
export interface OBDAnalysisRequest {
    codes: string[];
    intake: DiagnosticIntake;
}
export interface OBDCodeAnalysis {
    code: string;
    title: string;
    whatItMeans: string;
    urgency: UrgencyLevel;
    urgencyNote: string;
    likelyCauses: Array<{
        cause: string;
        likelihood: 'high' | 'medium' | 'low';
        explanation: string;
    }>;
    commonMisdiagnoses: string[];
    firstChecks: string[];
}
export interface OBDAnalysisResponse {
    codes: OBDCodeAnalysis[];
    combinedPattern?: string;
    priorityCode?: string;
}
export interface SecondOpinionRequest {
    mechanicDiagnosis: string;
    proposedFix: string;
    quoteAmount: string;
    intake: DiagnosticIntake;
}
export interface SecondOpinionResponse {
    verdict: 'looks_correct' | 'uncertain' | 'questionable' | 'likely_wrong';
    confidence: number;
    fitsSymptoms: boolean;
    fitExplanation: string;
    reasoning: string;
    concerns: string[];
    whatToVerify: string[];
    alternativeCauses: string[];
    costAssessment: 'reasonable' | 'high' | 'very_high' | 'cannot_assess';
    costNote: string;
    recommendation: string;
}
export interface BootstrapResponse {
    appName: string;
    apiVersion: string;
    capabilities: string[];
    diagnosticModules: string[];
    deploymentMode: 'local' | 'production';
    ai: {
        provider: 'anthropic' | 'mock';
        configured: boolean;
    };
}
export interface SessionResponse {
    sessionToken: string;
    userId: string;
}
export interface CaseQuestionRecord {
    id: string;
    caseId: string;
    question: string;
    reason: string;
    answer?: string;
    answerType: 'choice' | 'text' | 'boolean' | 'scale';
    options?: string[];
}
export interface CaseCheckRecord {
    what: string;
    expectedResult: string;
    difficulty: 'easy' | 'moderate' | 'advanced';
    costLevel: 'free' | 'low' | 'medium' | 'high';
    requiresGarage: boolean;
}
export interface CaseHypothesisRecord {
    id: string;
    caseId: string;
    causeName: string;
    system: string;
    confidenceScore: number;
    shortExplanation: string;
    supportFactors: string[];
    weakeningFactors: string[];
    recommendedChecks: CaseCheckRecord[];
    warnings: string[];
}
export interface CaseOutcomeRecord {
    id: string;
    caseId: string;
    solved: boolean;
    fixDescription?: string;
    repairCostBand?: 'under-50' | '50-200' | '200-500' | '500-1500' | 'over-1500';
    notes?: string;
}
export interface RepairPathRecord {
    label: string;
    description: string;
    costBand: 'free' | 'low' | 'medium' | 'high';
    stage: 'check' | 'repair' | 'replace';
}
export interface StoredCaseRecord {
    id: string;
    userId: string;
    vehicleId: string;
    vehicle?: {
        id: string;
        userId: string;
        make: string;
        model: string;
        year: number;
        engine: '3-cylinder' | '4-cylinder' | '6-cylinder' | 'v8' | 'rotary' | 'electric';
        fuelType: 'petrol' | 'diesel' | 'hybrid' | 'electric' | 'lpg';
        transmission: 'manual' | 'automatic' | 'cvt' | 'dct';
        mileage: number;
        nickname?: string;
        caseCount: number;
        notes?: string;
    };
    title: string;
    symptomDescription: string;
    summary?: string;
    warningLights: string[];
    conditions: string[];
    recentWork: string[];
    urgency: UrgencyLevel;
    status: 'unresolved' | 'in_progress' | 'solved';
    hypotheses: CaseHypothesisRecord[];
    questions: CaseQuestionRecord[];
    outcome?: CaseOutcomeRecord;
    missingInformation: string[];
    doNotDoYet: string[];
    repairPathSummary?: RepairPathRecord[];
    createdAt: string;
    updatedAt: string;
}
export interface StoredVehicleRecord {
    id: string;
    userId: string;
    make: string;
    model: string;
    year: number;
    engine: '3-cylinder' | '4-cylinder' | '6-cylinder' | 'v8' | 'rotary' | 'electric';
    fuelType: 'petrol' | 'diesel' | 'hybrid' | 'electric' | 'lpg';
    transmission: 'manual' | 'automatic' | 'cvt' | 'dct';
    mileage: number;
    nickname?: string;
    caseCount: number;
    notes?: string;
}
export interface SymptomSuggestionsRequest {
    partial: string;
    fuelType?: string;
}
export interface SymptomSuggestionsResponse {
    suggestions: string[];
}
export interface WarningLightImageRequest {
    imageBase64: string;
    mimeType: 'image/jpeg' | 'image/png' | 'image/webp' | 'image/gif';
}
export interface WarningLightImageResponse {
    lights: string[];
}
export interface FaultExplanationRequest {
    faultTitle: string;
    faultDescription: string;
    vehicle: {
        make: string;
        model: string;
        year: number | string;
        fuel: string;
    };
}
export interface FaultExplanationResponse {
    text: string;
}
