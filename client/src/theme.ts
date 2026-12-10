// Light/dark via data-theme on <html>; without an explicit choice the system setting applies.
// index.html applies the same logic before the first paint – keep both in sync!
import { useEffect, useState } from 'react';

const STORAGE_KEY = 'doku-theme';
const systemQuery = window.matchMedia('(prefers-color-scheme: dark)');

export type Theme = 'light' | 'dark';

function storedTheme(): Theme | null {
  try {
    const value = localStorage.getItem(STORAGE_KEY);
    return value === 'light' || value === 'dark' ? value : null;
  } catch {
    return null; // e.g. private mode with blocked storage
  }
}

function systemTheme(): Theme {
  return systemQuery.matches ? 'dark' : 'light';
}

function applyTheme(currentTheme: Theme) {
  document.documentElement.dataset.theme = currentTheme;
}

export function useTheme() {
  const [currentTheme, setCurrentTheme] = useState<Theme>(() => storedTheme() ?? systemTheme());

  useEffect(() => {
    applyTheme(currentTheme);
  }, [currentTheme]);

  useEffect(() => {
    const handleSystemChange = () => {
      if (!storedTheme()) setCurrentTheme(systemTheme());
    };
    systemQuery.addEventListener('change', handleSystemChange);
    return () => systemQuery.removeEventListener('change', handleSystemChange);
  }, []);

  function toggle() {
    const next = currentTheme === 'dark' ? 'light' : 'dark';
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // not storable – applies until reload
    }
    setCurrentTheme(next);
  }

  return { currentTheme, toggle };
}
