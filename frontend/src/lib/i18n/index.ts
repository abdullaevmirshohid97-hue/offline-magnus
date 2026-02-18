'use client';

import { createContext, useContext } from 'react';
import { en, Translations } from './en';
import { ru } from './ru';
import { uz } from './uz';

export type Lang = 'en' | 'ru' | 'uz';

const translations: Record<Lang, Translations> = { en, ru, uz };

export function getTranslations(lang: Lang): Translations {
  return translations[lang] || en;
}

export function getLang(): Lang {
  if (typeof window === 'undefined') return 'en';
  return (localStorage.getItem('lang') as Lang) || 'en';
}

export function setLang(lang: Lang) {
  localStorage.setItem('lang', lang);
}

export function getTheme(): 'light' | 'dark' {
  if (typeof window === 'undefined') return 'light';
  return (localStorage.getItem('theme') as 'light' | 'dark') || 'light';
}

export function setTheme(theme: 'light' | 'dark') {
  localStorage.setItem('theme', theme);
  document.documentElement.setAttribute('data-theme', theme);
}

export interface AppContext {
  t: Translations;
  lang: Lang;
  switchLang: (lang: Lang) => void;
  theme: 'light' | 'dark';
  toggleTheme: () => void;
}

export const AppCtx = createContext<AppContext>({
  t: en,
  lang: 'en',
  switchLang: () => {},
  theme: 'light',
  toggleTheme: () => {},
});

export function useApp() {
  return useContext(AppCtx);
}

export { en, ru, uz };
export type { Translations };
