import { ADMIN_EN } from './admin-i18n.en';

/**
 * Admin console is English-only: look up the English display text for a
 * Chinese source key, falling back to the original key when not mapped.
 */
export const tr = (zh: string, fallback?: string): string => ADMIN_EN[zh] ?? fallback ?? zh;
