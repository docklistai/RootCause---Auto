import type { BootstrapResponse, DiagnosticCaseRequest, DiagnosticCaseResponse, OBDAnalysisRequest, OBDAnalysisResponse, SecondOpinionRequest, SecondOpinionResponse } from '../../shared/contracts.js';
export declare function getBootstrap(): BootstrapResponse;
export declare function analyzeDiagnosticCase(request: DiagnosticCaseRequest): DiagnosticCaseResponse;
export declare function analyzeObd(request: OBDAnalysisRequest): OBDAnalysisResponse;
export declare function analyzeSecondOpinion(request: SecondOpinionRequest): SecondOpinionResponse;
