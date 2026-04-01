import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
const dataDir = path.join(process.cwd(), 'server-data');
const caseFile = path.join(dataDir, 'cases.json');
async function ensureStore() {
    await mkdir(dataDir, { recursive: true });
    try {
        await readFile(caseFile, 'utf8');
    }
    catch {
        await writeFile(caseFile, '[]', 'utf8');
    }
}
async function readCases() {
    await ensureStore();
    const raw = await readFile(caseFile, 'utf8');
    return JSON.parse(raw);
}
async function writeCases(cases) {
    await ensureStore();
    await writeFile(caseFile, JSON.stringify(cases, null, 2), 'utf8');
}
export async function listCases(userId) {
    const cases = await readCases();
    return cases
        .filter((item) => !userId || item.userId === userId)
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}
export async function saveCase(record) {
    const cases = await readCases();
    const existingIndex = cases.findIndex((item) => item.id === record.id);
    const next = {
        ...record,
        updatedAt: new Date().toISOString(),
    };
    if (existingIndex >= 0) {
        cases[existingIndex] = next;
    }
    else {
        cases.unshift(next);
    }
    await writeCases(cases);
    return next;
}
export async function patchCase(id, updates, userId) {
    const cases = await readCases();
    const existingIndex = cases.findIndex((item) => item.id === id && (!userId || item.userId === userId));
    if (existingIndex < 0)
        return null;
    const next = {
        ...cases[existingIndex],
        ...updates,
        userId: cases[existingIndex].userId,
        updatedAt: new Date().toISOString(),
    };
    cases[existingIndex] = next;
    await writeCases(cases);
    return next;
}
export async function deleteCase(id, userId) {
    const cases = await readCases();
    const next = cases.filter((item) => item.id !== id || (userId && item.userId !== userId));
    if (next.length === cases.length)
        return false;
    await writeCases(next);
    return true;
}
export async function clearCaseStore(userId) {
    if (!userId) {
        await writeCases([]);
        return;
    }
    const cases = await readCases();
    await writeCases(cases.filter((item) => item.userId !== userId));
}
