import { apiClient } from './api';

export interface StreamChunk {
  type: 'text' | 'done' | 'error';
  text?: string;
  error?: string;
}

export interface DiagnosticContext {
  vehicle: {
    id?: string;
    make: string;
    model: string;
    year: number | string;
    fuel: string;
    transmission: string;
    mileage: number | string;
  };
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
  previousAnswers?: Array<{ question: string; answer: string }>;
}

let bootstrapCache:
  | { configured: boolean; provider: 'anthropic' | 'mock' }
  | null = null;

async function getBootstrapStatus() {
  if (bootstrapCache) return bootstrapCache;
  try {
    const bootstrap = await apiClient.getBootstrap();
    bootstrapCache = bootstrap.ai;
    return bootstrap.ai;
  } catch {
    return { configured: false, provider: 'mock' as const };
  }
}

export function hasApiKey(): boolean {
  return true;
}

export async function validateApiKey(_key: string): Promise<{ valid: boolean; error?: string }> {
  try {
    const status = await getBootstrapStatus();
    return status.configured
      ? { valid: true }
      : { valid: false, error: 'Server AI provider is not configured yet' };
  } catch {
    return { valid: false, error: 'Could not reach RootCause API' };
  }
}

export async function streamDiagnosticQuestion(
  _context: DiagnosticContext,
  onChunk: (chunk: StreamChunk) => void
): Promise<void> {
  onChunk({ type: 'done' });
}

export async function streamFullDiagnosis(
  _context: DiagnosticContext,
  onChunk: (chunk: StreamChunk) => void
): Promise<void> {
  onChunk({ type: 'done' });
}

export async function streamOBDAnalysis(
  _codes: string[],
  _context: DiagnosticContext,
  onChunk: (chunk: StreamChunk) => void
): Promise<void> {
  onChunk({ type: 'done' });
}

export async function streamSecondOpinion(
  _mechanicDiagnosis: string,
  _proposedFix: string,
  _quoteAmount: string,
  _context: DiagnosticContext,
  onChunk: (chunk: StreamChunk) => void
): Promise<void> {
  onChunk({ type: 'done' });
}

export async function analyseWarningLightImage(
  imageBase64: string,
  mimeType: 'image/jpeg' | 'image/png' | 'image/webp' | 'image/gif'
): Promise<string[]> {
  try {
    const response = await apiClient.analyzeWarningLights({ imageBase64, mimeType });
    return response.lights;
  } catch {
    return [];
  }
}

export async function getSymptomSuggestions(partial: string, fuelType?: string): Promise<string[]> {
  try {
    const response = await apiClient.getSymptomSuggestions({ partial, fuelType });
    return response.suggestions;
  } catch {
    return [];
  }
}

export function tryParseJSON<T>(text: string): T | null {
  try {
    const match = text.match(/\{[\s\S]*\}/);
    if (!match) return null;
    return JSON.parse(match[0]) as T;
  } catch {
    return null;
  }
}

export async function streamFaultExplanation(
  faultTitle: string,
  faultDescription: string,
  vehicle: { make: string; model: string; year: number | string; fuel: string },
  onChunk: (chunk: StreamChunk) => void
) {
  try {
    const response = await apiClient.getFaultExplanation({
      faultTitle,
      faultDescription,
      vehicle,
    });
    onChunk({ type: 'text', text: response.text });
    onChunk({ type: 'done' });
  } catch (err) {
    onChunk({ type: 'error', error: err instanceof Error ? err.message : 'Unknown error' });
  }
}
