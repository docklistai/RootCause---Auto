interface SessionRecord {
    token: string;
    userId: string;
    createdAt: string;
    updatedAt: string;
}
export declare function createAnonymousSession(): Promise<SessionRecord>;
export declare function getSessionByToken(token: string): Promise<SessionRecord | null>;
export declare function touchSession(token: string): Promise<void>;
export {};
