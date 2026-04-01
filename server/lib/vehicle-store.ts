import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { StoredVehicleRecord } from '../../shared/contracts.js';

const dataDir = path.join(process.cwd(), 'server-data');
const vehicleFile = path.join(dataDir, 'vehicles.json');

async function ensureStore() {
  await mkdir(dataDir, { recursive: true });
  try {
    await readFile(vehicleFile, 'utf8');
  } catch {
    await writeFile(vehicleFile, '[]', 'utf8');
  }
}

async function readVehicles(): Promise<StoredVehicleRecord[]> {
  await ensureStore();
  const raw = await readFile(vehicleFile, 'utf8');
  return JSON.parse(raw) as StoredVehicleRecord[];
}

async function writeVehicles(vehicles: StoredVehicleRecord[]) {
  await ensureStore();
  await writeFile(vehicleFile, JSON.stringify(vehicles, null, 2), 'utf8');
}

export async function listVehicles(userId?: string): Promise<StoredVehicleRecord[]> {
  const vehicles = await readVehicles();
  return vehicles.filter((item) => !userId || item.userId === userId);
}

export async function saveVehicle(record: StoredVehicleRecord): Promise<StoredVehicleRecord> {
  const vehicles = await readVehicles();
  const existingIndex = vehicles.findIndex((item) => item.id === record.id);
  if (existingIndex >= 0) {
    vehicles[existingIndex] = record;
  } else {
    vehicles.unshift(record);
  }
  await writeVehicles(vehicles);
  return record;
}

export async function patchVehicle(id: string, updates: Partial<StoredVehicleRecord>, userId?: string): Promise<StoredVehicleRecord | null> {
  const vehicles = await readVehicles();
  const existingIndex = vehicles.findIndex((item) => item.id === id && (!userId || item.userId === userId));
  if (existingIndex < 0) return null;
  const next = { ...vehicles[existingIndex], ...updates, userId: vehicles[existingIndex].userId };
  vehicles[existingIndex] = next;
  await writeVehicles(vehicles);
  return next;
}

export async function deleteVehicle(id: string, userId?: string): Promise<boolean> {
  const vehicles = await readVehicles();
  const next = vehicles.filter((item) => item.id !== id || (userId && item.userId !== userId));
  if (next.length === vehicles.length) return false;
  await writeVehicles(next);
  return true;
}

export async function clearVehicleStore(userId?: string): Promise<void> {
  if (!userId) {
    await writeVehicles([]);
    return;
  }

  const vehicles = await readVehicles();
  await writeVehicles(vehicles.filter((item) => item.userId !== userId));
}
