import type { StoredVehicleRecord } from '../../shared/contracts.js';
export declare function listVehicles(userId?: string): Promise<StoredVehicleRecord[]>;
export declare function saveVehicle(record: StoredVehicleRecord): Promise<StoredVehicleRecord>;
export declare function patchVehicle(id: string, updates: Partial<StoredVehicleRecord>, userId?: string): Promise<StoredVehicleRecord | null>;
export declare function deleteVehicle(id: string, userId?: string): Promise<boolean>;
export declare function clearVehicleStore(userId?: string): Promise<void>;
