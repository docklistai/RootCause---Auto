import type { FaultExplanationRequest, FaultExplanationResponse, SymptomSuggestionsRequest, SymptomSuggestionsResponse, WarningLightImageRequest, WarningLightImageResponse } from '../../shared/contracts.js';
export declare function getAiStatus(): {
    provider: "anthropic" | "mock";
    configured: boolean;
};
export declare function getSymptomSuggestions(request: SymptomSuggestionsRequest): Promise<SymptomSuggestionsResponse>;
export declare function analyzeWarningLightImage(request: WarningLightImageRequest): Promise<WarningLightImageResponse>;
export declare function getFaultExplanation(request: FaultExplanationRequest): Promise<FaultExplanationResponse>;
