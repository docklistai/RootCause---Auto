import { randomUUID } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

interface SessionRecord {
  token: string;
  userId: string;
  createdAt: string;
  updatedAt: string;
}

const dataDir = path.join(process.cwd(), 'server-data');
const sessionFile = path.join(dataDir, 'sessions.json');

async function ensureStore() {
  await mkdir(dataDir, { recursive: true });
  try {
    await readFile(sessionFile, 'utf8');
  } catch {
    await writeFile(sessionFile, '[]', 'utf8');
  }
}

async function readSessions(): Promise<SessionRecord[]> {
  await ensureStore();
  const raw = await readFile(sessionFile, 'utf8');
  return JSON.parse(raw) as SessionRecord[];
}

async function writeSessions(sessions: SessionRecord[]) {
  await ensureStore();
  await writeFile(sessionFile, JSON.stringify(sessions, null, 2), 'utf8');
}

export async function createAnonymousSession(): Promise<SessionRecord> {
  const sessions = await readSessions();
  const now = new Date().toISOString();
  const session: SessionRecord = {
    token: randomUUID(),
    userId: `rc_user_${randomUUID()}`,
    createdAt: now,
    updatedAt: now,
  };
  sessions.unshift(session);
  await writeSessions(sessions);
  return session;
}

export async function getSessionByToken(token: string): Promise<SessionRecord | null> {
  const sessions = await readSessions();
  const session = sessions.find((item) => item.token === token);
  if (!session) return null;
  return session;
}

export async function touchSession(token: string): Promise<void> {
  const sessions = await readSessions();
  const index = sessions.findIndex((item) => item.token === token);
  if (index < 0) return;
  sessions[index] = {
    ...sessions[index],
    updatedAt: new Date().toISOString(),
  };
  await writeSessions(sessions);
}
