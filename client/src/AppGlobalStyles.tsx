import CssBaseline from '@mui/material/CssBaseline';
import GlobalStyles from '@mui/material/GlobalStyles';

const AppGlobalStyles = () => (
  <>
    <CssBaseline />
    <GlobalStyles
      styles={{
        html: { overflowY: 'scroll' },
        svg: { flex: 'none' },
        ':focus-visible:not(.MuiButtonBase-root, .MuiInputBase-input)': {
          outline: '3px solid var(--focus)',
          outlineOffset: 2,
          borderRadius: 'var(--radius-tiny)',
        },
        "h1[tabindex='-1']:focus": { outline: 'none' },
        mark: {
          background: 'var(--highlight)',
          color: 'var(--highlight-text)',
          borderRadius: 'var(--radius-tiny)',
          padding: '0 0.15em',
        },
        'mark.mark-current': { outline: '2px solid var(--text)', outlineOffset: 1 },
        '@media (prefers-reduced-motion: reduce)': { '*': { transition: 'none !important' } },
        '@page': { size: 'A4', margin: '15mm 15mm 18mm' },
        '@media print': {
          ':root': { fontSize: '10.5pt' },
          body: { background: '#fff', WebkitPrintColorAdjust: 'exact', printColorAdjust: 'exact' },
          mark: { background: 'none', color: 'inherit' },
          'a, .MuiLink-root': { color: 'inherit', textDecoration: 'none' },
          '.MuiDialog-root': { display: 'none' },
        },
      }}
    />
  </>
);

export default AppGlobalStyles;
