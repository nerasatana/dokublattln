// Light/dark via data-theme on <html>. Without an explicit choice the system setting applies (choice in localStorage).
// index.html applies the same logic before the first paint – keep both in sync!
import { useEffect, useState } from 'react';

const STORAGE_KEY = 'doku-theme';
const systemQuery = window.matchMedia('(prefers-color-scheme: dark)');

function storedTheme() {
  try {
    const value = localStorage.getItem(STORAGE_KEY);
    return value === 'light' || value === 'dark' ? value : null;
  } catch {
    return null; // e.g. private mode with blocked storage
  }
}

function systemTheme() {
  return systemQuery.matches ? 'dark' : 'light';
}

function applyTheme(currentTheme) {
  document.documentElement.dataset.theme = currentTheme;
}

export function useTheme() {
  const [currentTheme, setCurrentTheme] = useState(() => storedTheme() ?? systemTheme());

  useEffect(() => {
    applyTheme(currentTheme);
  }, [currentTheme]);

  // Follow the system setting – only as long as nobody toggled manually.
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
