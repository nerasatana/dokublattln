import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import type { RefObject } from 'react';
import { formatDate, pdfFileName } from '../helpers.ts';
import type { Entry } from '#shared/types.ts';

// While printing, the page title equals the PDF file name (browsers suggest it);
// printing always uses the light theme.
export const useEntryPrint = (entry: Entry | null, printInfoRef: RefObject<HTMLElement | null>) => {
  const { t } = useTranslation();
  useEffect(() => {
    if (!entry) return;
    let saved: { title: string; currentTheme: string | undefined } | null = null;
    const beforePrint = () => {
      saved = { title: document.title, currentTheme: document.documentElement.dataset.theme };
      const now = new Date();
      document.title = pdfFileName(entry?.title, now);
      document.documentElement.dataset.theme = 'light';
      if (printInfoRef.current) {
        printInfoRef.current.textContent = t('detail.printInfo', { date: formatDate(now.toISOString()) });
      }
    };
    const afterPrint = () => {
      if (!saved) return;
      document.title = saved.title;
      document.documentElement.dataset.theme = saved.currentTheme;
      saved = null;
    };
    window.addEventListener('beforeprint', beforePrint);
    window.addEventListener('afterprint', afterPrint);
    return () => {
      window.removeEventListener('beforeprint', beforePrint);
      window.removeEventListener('afterprint', afterPrint);
    };
  }, [entry, printInfoRef, t]);
};
