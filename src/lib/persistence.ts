import { get, set, del } from 'idb-keyval';
import type { DiagnosticCase, Vehicle } from '../types';

const KEYS = {
  vehicles: 'rc:vehicles',
  cases: 'rc:cases',
  activeCaseId: 'rc:activeCaseId',
  sessionHistory: 'rc:sessionHistory',
};

export const db = {
  async getVehicles(): Promise<Vehicle[]> {
    return (await get<Vehicle[]>(KEYS.vehicles)) ?? [];
  },
  async saveVehicles(v: Vehicle[]): Promise<void> {
    await set(KEYS.vehicles, v);
  },
  async getCases(): Promise<DiagnosticCase[]> {
    return (await get<DiagnosticCase[]>(KEYS.cases)) ?? [];
  },
  async saveCases(c: DiagnosticCase[]): Promise<void> {
    await set(KEYS.cases, c);
  },
  async getActiveCaseId(): Promise<string | undefined> {
    return get<string>(KEYS.activeCaseId);
  },
  async setActiveCaseId(id: string | null): Promise<void> {
    if (id) await set(KEYS.activeCaseId, id);
    else await del(KEYS.activeCaseId);
  },
  async saveSessionHistory(caseId: string, history: SessionMessage[]): Promise<void> {
    await set(`rc:session:${caseId}`, history);
  },
  async getSessionHistory(caseId: string): Promise<SessionMessage[]> {
    return (await get<SessionMessage[]>(`rc:session:${caseId}`)) ?? [];
  },
};

export interface SessionMessage {
  role: 'user' | 'assistant';
  content: string;
  timestamp: number;
}
