import type { StoredCaseRecord } from '../../shared/contracts.js';
export declare function listCases(userId?: string): Promise<StoredCaseRecord[]>;
export declare function saveCase(record: StoredCaseRecord): Promise<StoredCaseRecord>;
export declare function patchCase(id: string, updates: Partial<StoredCaseRecord>, userId?: string): Promise<StoredCaseRecord | null>;
export declare function deleteCase(id: string, userId?: string): Promise<boolean>;
export declare function clearCaseStore(userId?: string): Promise<void>;
