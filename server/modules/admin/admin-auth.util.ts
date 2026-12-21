import type { Request } from 'express';

export function extractAdminToken(req: Request): string | null {
  const raw = req.headers['x-app-auth-token'];
  const header = Array.isArray(raw) ? raw[0] : raw;
  if (typeof header !== 'string') return null;
  const match = /^Bearer ([^\s]+)$/i.exec(header.trim());
  return match ? match[1] : null;
}
