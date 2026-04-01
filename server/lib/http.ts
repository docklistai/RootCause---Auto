import { randomUUID } from 'node:crypto';
import type { IncomingMessage, ServerResponse } from 'node:http';

export function sendJson(res: ServerResponse, status: number, body: unknown) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET,POST,PATCH,DELETE,OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type,X-RootCause-Session',
  });
  res.end(JSON.stringify(body));
}

export function getRequestSessionToken(req: IncomingMessage): string | null {
  const header = req.headers['x-rootcause-session'];
  if (typeof header === 'string' && header.trim().length > 0) {
    return header.trim();
  }

  return null;
}

export function unauthorized(res: ServerResponse) {
  sendJson(res, 401, {
    error: 'unauthorized',
    requestId: randomUUID(),
  });
}

export async function readJson<T>(req: IncomingMessage): Promise<T> {
  const chunks: Buffer[] = [];
  for await (const chunk of req) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }
  const raw = Buffer.concat(chunks).toString('utf8');
  return raw ? (JSON.parse(raw) as T) : ({} as T);
}

export function notFound(res: ServerResponse) {
  sendJson(res, 404, {
    error: 'not_found',
    requestId: randomUUID(),
  });
}
