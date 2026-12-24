import { useSyncExternalStore } from 'react';
import { ADMIN_EN } from './admin-i18n.en';

export type AdminLang = 'zh' | 'en';

const STORAGE_KEY = 'golden-stalk:admin-lang';

const readLang = (): AdminLang => {
  try {
    return window.localStorage.getItem(STORAGE_KEY) === 'en' ? 'en' : 'zh';
  } catch {
    return 'zh';
  }
};

let currentLang: AdminLang = readLang();

const listeners = new Set<() => void>();

const subscribe = (listener: () => void): (() => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

export const getAdminLang = (): AdminLang => currentLang;

export const setAdminLang = (lang: AdminLang): void => {
  if (lang === currentLang) return;
  currentLang = lang;
  try {
    window.localStorage.setItem(STORAGE_KEY, lang);
  } catch {
    /* ignore storage failures */
  }
  listeners.forEach((listener) => listener());
};

/**
 * Translate admin UI text. The key is the Chinese source text, so in Chinese
 * mode the original literal is returned untouched.
 */
export const tr = (zh: string, fallback?: string): string => {
  if (currentLang === 'zh') return zh;
  return ADMIN_EN[zh] ?? fallback ?? zh;
};

export const useAdminLang = (): AdminLang =>
  useSyncExternalStore(subscribe, getAdminLang, getAdminLang);
