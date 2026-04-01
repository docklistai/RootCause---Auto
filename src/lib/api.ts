import type {
  BootstrapResponse,
  DiagnosticCaseRequest,
  DiagnosticCaseResponse,
  FaultExplanationRequest,
  FaultExplanationResponse,
  OBDAnalysisRequest,
  OBDAnalysisResponse,
  SessionResponse,
  SecondOpinionRequest,
  SecondOpinionResponse,
  StoredCaseRecord,
  StoredVehicleRecord,
  SymptomSuggestionsRequest,
  SymptomSuggestionsResponse,
  WarningLightImageRequest,
  WarningLightImageResponse,
} from '../../shared/contracts';
import { useAppStore } from '../store/useAppStore';

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:8787').replace(/\/$/, '');
let sessionBootstrapPromise: Promise<SessionResponse> | null = null;

async function createAnonymousSession(): Promise<SessionResponse> {
  const response = await fetch(`${API_BASE_URL}/api/session/anonymous`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
  });

  if (!response.ok) {
    throw new Error(`Session bootstrap failed (${response.status})`);
  }

  const session = await response.json() as SessionResponse;
  const store = useAppStore.getState();
  store.setAppUserId(session.userId);
  store.setSessionToken(session.sessionToken);
  return session;
}

async function ensureSession(): Promise<SessionResponse> {
  const store = useAppStore.getState();
  if (store.sessionToken && store.appUserId) {
    return {
      sessionToken: store.sessionToken,
      userId: store.appUserId,
    };
  }

  if (!sessionBootstrapPromise) {
    sessionBootstrapPromise = createAnonymousSession().finally(() => {
      sessionBootstrapPromise = null;
    });
  }

  return sessionBootstrapPromise;
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const isSessionEndpoint = path === '/api/session/anonymous';
  const session = isSessionEndpoint ? null : await ensureSession();
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(session?.sessionToken ? { 'X-RootCause-Session': session.sessionToken } : {}),
      ...(init?.headers || {}),
    },
  });

  if (response.status === 401 && !isSessionEndpoint) {
    const refreshedSession = await createAnonymousSession();
    const retryResponse = await fetch(`${API_BASE_URL}${path}`, {
      ...init,
      headers: {
        'Content-Type': 'application/json',
        'X-RootCause-Session': refreshedSession.sessionToken,
        ...(init?.headers || {}),
      },
    });

    if (!retryResponse.ok) {
      throw new Error(`API request failed (${retryResponse.status})`);
    }

    if (retryResponse.status === 204) {
      return undefined as T;
    }

    return retryResponse.json() as Promise<T>;
  }

  if (!response.ok) {
    throw new Error(`API request failed (${response.status})`);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return response.json() as Promise<T>;
}

export const apiClient = {
  baseUrl: API_BASE_URL,
  ensureSession(): Promise<SessionResponse> {
    return ensureSession();
  },
  getBootstrap(): Promise<BootstrapResponse> {
    return request('/api/bootstrap');
  },
  getSession(): Promise<SessionResponse> {
    return request('/api/session');
  },
  analyzeDiagnosticCase(payload: DiagnosticCaseRequest): Promise<DiagnosticCaseResponse> {
    return request('/api/diagnostics/analyze', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
  analyzeObd(payload: OBDAnalysisRequest): Promise<OBDAnalysisResponse> {
    return request('/api/obd/analyze', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
  analyzeSecondOpinion(payload: SecondOpinionRequest): Promise<SecondOpinionResponse> {
    return request('/api/second-opinion', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
  getSymptomSuggestions(payload: SymptomSuggestionsRequest): Promise<SymptomSuggestionsResponse> {
    return request('/api/ai/symptom-suggestions', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
  analyzeWarningLights(payload: WarningLightImageRequest): Promise<WarningLightImageResponse> {
    return request('/api/ai/warning-lights', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
  getFaultExplanation(payload: FaultExplanationRequest): Promise<FaultExplanationResponse> {
    return request('/api/ai/fault-explanation', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
  listCases(): Promise<StoredCaseRecord[]> {
    return request('/api/cases');
  },
  saveCase(payload: StoredCaseRecord): Promise<StoredCaseRecord> {
    return request('/api/cases', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
  patchCase(id: string, payload: Partial<StoredCaseRecord>): Promise<StoredCaseRecord> {
    return request(`/api/cases/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },
  async deleteCase(id: string): Promise<void> {
    await request(`/api/cases/${id}`, {
      method: 'DELETE',
    });
  },
  async clearCases(): Promise<void> {
    await request('/api/cases', {
      method: 'DELETE',
    });
  },
  listVehicles(): Promise<StoredVehicleRecord[]> {
    return request('/api/vehicles');
  },
  saveVehicle(payload: StoredVehicleRecord): Promise<StoredVehicleRecord> {
    return request('/api/vehicles', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
  patchVehicle(id: string, payload: Partial<StoredVehicleRecord>): Promise<StoredVehicleRecord> {
    return request(`/api/vehicles/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },
  async deleteVehicle(id: string): Promise<void> {
    await request(`/api/vehicles/${id}`, {
      method: 'DELETE',
    });
  },
  async clearVehicles(): Promise<void> {
    await request('/api/vehicles', {
      method: 'DELETE',
    });
  },
};
