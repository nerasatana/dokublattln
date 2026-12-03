import { useEffect } from 'react';
import { formatDate, pdfFileName } from '../helpers.js';

// While printing, the page title equals the PDF file name (browsers suggest it);
// printing always uses the light theme.
export function useEntryPrint(entry, printInfoRef) {
  useEffect(() => {
    if (!entry) return;
    let saved = null;
    function beforePrint() {
      saved = { title: document.title, currentTheme: document.documentElement.dataset.theme };
      const now = new Date();
      document.title = pdfFileName(entry.title, now);
      document.documentElement.dataset.theme = 'light';
      if (printInfoRef.current) {
        printInfoRef.current.textContent = `Exportiert am ${formatDate(now.toISOString())} aus Dokublattln`;
      }
    }
    function afterPrint() {
      if (!saved) return;
      document.title = saved.title;
      document.documentElement.dataset.theme = saved.currentTheme;
      saved = null;
    }
    window.addEventListener('beforeprint', beforePrint);
    window.addEventListener('afterprint', afterPrint);
    return () => {
      window.removeEventListener('beforeprint', beforePrint);
      window.removeEventListener('afterprint', afterPrint);
    };
  }, [entry, printInfoRef]);
}
