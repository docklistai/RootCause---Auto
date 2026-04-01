export function createAnonymousUserId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `rc_user_${crypto.randomUUID()}`;
  }

  return `rc_user_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}
