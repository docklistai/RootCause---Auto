import type { IncomingMessage, ServerResponse } from 'node:http';
export declare function sendJson(res: ServerResponse, status: number, body: unknown): void;
export declare function getRequestSessionToken(req: IncomingMessage): string | null;
export declare function unauthorized(res: ServerResponse): void;
export declare function readJson<T>(req: IncomingMessage): Promise<T>;
export declare function notFound(res: ServerResponse): void;
