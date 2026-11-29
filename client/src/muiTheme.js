// styles.css stays the source of the design. MUI's palette needs real colour values, so those are
// mirrored here – keep them in sync with :root and :root[data-theme="dark"] in styles.css.
import { createElement } from 'react';
import { CircleAlert, CircleCheck, Info, TriangleAlert } from 'lucide-react';
import { createTheme } from '@mui/material/styles';

const PALETTES = {
  light: {
    mode: 'light',
    // light: written out because --highlight in styles.css uses it
    primary: { main: '#3b6b29', light: '#628853', dark: '#2e5520', contrastText: '#ffffff' },
    error: { main: '#a51f15', contrastText: '#ffffff' },
    background: { default: '#f5f2e9', paper: '#fffdf8' },
    text: { primary: '#1f2a1c', secondary: '#585c4c' },
    divider: '#e3ddcc',
  },
  dark: {
    mode: 'dark',
    primary: { main: '#9fcf6a', light: '#b2d888', dark: '#b8de8d', contrastText: '#142010' },
    error: { main: '#fd8a80', contrastText: '#1a0605' },
    background: { default: '#1e2022', paper: '#26282b' },
    text: { primary: '#eceeea', secondary: '#b8bcb6' },
    divider: '#3a3d41',
  },
};

// Inside MUI fields MUI draws the frame itself, so the styles.css rules for bare inputs are switched
// off. Two classes beat those element rules, including :hover / :focus-visible / [aria-invalid].
const RESET_NATIVE_INPUT = {
  '& .MuiInputBase-input, & .MuiInputBase-input:hover, & .MuiInputBase-input:focus-visible, & .MuiInputBase-input[aria-invalid="true"]':
    {
      border: 0,
      borderRadius: 0,
      boxShadow: 'none',
      outline: 'none',
      background: 'transparent',
      transition: 'none',
    },
  '& textarea.MuiInputBase-input': { resize: 'vertical' },
};

const INHERIT_FONT = {
  fontFamily: 'inherit',
  fontSize: 'inherit',
  fontWeight: 'inherit',
  lineHeight: 'inherit',
  letterSpacing: 'inherit',
};

function build(mode) {
  return createTheme({
    palette: PALETTES[mode],
    shape: { borderRadius: 10 },
    typography: {
      fontFamily: "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif",
      button: { textTransform: 'none', fontWeight: 600, fontSize: '1rem' },
    },
    components: {
      MuiButton: {
        defaultProps: { disableElevation: true },
        styleOverrides: {
          root: {
            minWidth: 0, // icon-only header buttons stay square
            borderRadius: 10,
            lineHeight: 1.2,
            padding: '0.65rem 1.1rem',
            '&, &:hover, &:active': { boxShadow: 'var(--shadow-1)' },
          },
          sizeSmall: { padding: '0.45rem 0.8rem', fontSize: '0.92rem' },
          // So filled and outlined buttons are equally tall
          contained: { border: '1px solid transparent' },
          startIcon: { marginLeft: 0, marginRight: '0.45rem' },
        },
        variants: [
          {
            props: { variant: 'outlined', color: 'inherit' },
            style: {
              borderColor: 'var(--border-strong)',
              background: 'var(--surface)',
              '&:hover': { borderColor: 'var(--primary)', background: 'var(--surface-2)' },
            },
          },
          {
            props: { variant: 'outlined', color: 'error' },
            style: {
              borderColor: 'var(--danger-border)',
              background: 'var(--surface)',
              '&:hover': { borderColor: 'var(--danger-border)', background: 'var(--danger-soft)' },
            },
          },
          { props: { variant: 'text' }, style: { '&, &:hover, &:active': { boxShadow: 'none' } } },
        ],
      },
      MuiButtonBase: {
        styleOverrides: { root: { '&.Mui-focusVisible': { outline: '3px solid var(--focus)', outlineOffset: 2 } } },
      },
      // Lists only provide semantics; "revert" falls back to plain <ul>/<li> styles. The select menu
      // (also a List) keeps MUI's layout. :where() keeps specificity low.
      MuiList: {
        styleOverrides: {
          root: {
            '&:where(:not(.MuiMenu-list))': {
              margin: 'revert',
              padding: 'revert',
              listStyle: 'revert',
              position: 'revert',
            },
          },
        },
      },
      MuiListItem: {
        defaultProps: { disablePadding: true, disableGutters: true },
        styleOverrides: {
          root: {
            display: 'revert',
            width: 'revert',
            padding: 'revert',
            position: 'revert',
            alignItems: 'revert',
            justifyContent: 'revert',
            textAlign: 'revert',
            textDecoration: 'revert',
          },
        },
      },
      // Typography only provides semantics; the text looks like plain <h1>/<h2>/<h3>/<p>.
      // Classes in styles.css (e.g. ".panel-head h2") still win.
      MuiTypography: {
        variants: [
          {
            props: { variant: 'h1' },
            style: {
              ...INHERIT_FONT,
              fontSize: 'clamp(1.5rem, 1.2rem + 1vw, 1.9rem)',
              fontWeight: 700,
              lineHeight: 1.25,
              letterSpacing: '-0.02em',
              margin: '0 0 0.75rem',
            },
          },
          {
            props: { variant: 'h2' },
            style: {
              ...INHERIT_FONT,
              fontSize: '1.05rem',
              fontWeight: 700,
              letterSpacing: '-0.01em',
              margin: '0 0 0.6rem',
            },
          },
          {
            props: { variant: 'h3' },
            style: { ...INHERIT_FONT, fontSize: '1.17em', fontWeight: 700, margin: '1em 0' },
          },
          { props: { variant: 'body1' }, style: { ...INHERIT_FONT, margin: '1em 0' } },
        ],
      },
      MuiAccordionSummary: {
        // The summary is a <button>, which would otherwise get the browser's small button font
        styleOverrides: { root: { font: 'inherit' } },
      },
      MuiIconButton: {
        styleOverrides: {
          root: {
            width: '2.1rem',
            height: '2.1rem',
            padding: 0,
            borderRadius: 8,
            color: 'var(--text-muted)',
            '&:hover': { background: 'var(--surface-2)' },
            '&.Mui-disabled': { opacity: 0.4, color: 'var(--text-muted)' },
          },
        },
      },
      MuiInputBase: {
        styleOverrides: { root: { ...RESET_NATIVE_INPUT, background: 'var(--surface)' } },
      },
      MuiOutlinedInput: {
        styleOverrides: {
          notchedOutline: { borderColor: 'var(--border-strong)' },
          root: {
            '&:hover:not(.Mui-focused):not(.Mui-error):not(.Mui-disabled) .MuiOutlinedInput-notchedOutline': {
              borderColor: 'var(--text-muted)',
            },
          },
        },
      },
      MuiInputLabel: {
        styleOverrides: { root: { marginBottom: 0, fontWeight: 500 } },
      },
      MuiFormHelperText: {
        styleOverrides: { root: { marginLeft: 2, fontSize: '0.88rem' } },
      },
      MuiToggleButtonGroup: {
        styleOverrides: {
          root: {
            padding: 3,
            gap: 3,
            border: '1px solid var(--border)',
            borderRadius: 999,
            background: 'var(--surface)',
          },
          grouped: { border: 0, margin: 0, borderRadius: 999 },
          firstButton: { borderRadius: 999 },
          middleButton: { borderRadius: 999 },
          lastButton: { borderRadius: 999, marginLeft: 0, borderLeft: 0 },
        },
      },
      MuiToggleButton: {
        styleOverrides: {
          root: {
            gap: '0.35rem',
            padding: '0.35rem 0.8rem',
            border: 0,
            borderRadius: 999,
            color: 'var(--text-muted)',
            font: 'inherit',
            fontSize: '0.88rem',
            fontWeight: 600,
            lineHeight: 'inherit',
            textTransform: 'none',
            '&:hover': { color: 'var(--text)', background: 'var(--surface-2)' },
            '&.Mui-selected, &.Mui-selected:hover': { background: 'var(--primary)', color: 'var(--on-primary)' },
          },
        },
      },
      MuiDialog: {
        styleOverrides: {
          paper: {
            background: 'var(--surface)',
            backgroundImage: 'none', // MUI lightens dark papers by elevation
            color: 'var(--text)',
            border: '1px solid var(--border)',
            borderRadius: 'var(--radius-large)',
            boxShadow: '0 24px 48px -12px rgb(15 23 42 / 0.35)',
          },
        },
      },
      MuiBackdrop: {
        // Only the visible backdrop of dialogs – menus use an invisible one
        styleOverrides: {
          root: {
            '&:not(.MuiBackdrop-invisible)': { backgroundColor: 'rgb(2 6 23 / 0.55)', backdropFilter: 'blur(2px)' },
          },
        },
      },
      MuiAlert: {
        defaultProps: {
          iconMapping: {
            error: createElement(CircleAlert, { size: 20 }),
            success: createElement(CircleCheck, { size: 20 }),
            warning: createElement(TriangleAlert, { size: 20 }),
            info: createElement(Info, { size: 20 }),
          },
        },
        styleOverrides: {
          root: {
            alignItems: 'flex-start',
            padding: '0.75rem 1rem',
            border: '1px solid',
            borderRadius: 'var(--radius)',
            fontSize: 'inherit',
            lineHeight: 'inherit',
            fontWeight: 500,
          },
          icon: { marginRight: '0.6rem', padding: '0.1rem 0 0', opacity: 1, fontSize: 'inherit', color: 'inherit' },
          message: { padding: 0, minWidth: 0, overflowWrap: 'anywhere' },
        },
        variants: [
          {
            props: { severity: 'error' },
            style: { color: 'var(--danger)', background: 'var(--danger-soft)', borderColor: 'var(--danger-border)' },
          },
          {
            props: { severity: 'success' },
            style: { color: 'var(--success)', background: 'var(--success-soft)', borderColor: 'var(--success-border)' },
          },
          {
            props: { severity: 'warning' },
            style: {
              padding: '0.9rem 1rem',
              color: 'var(--text)',
              background: 'var(--warning-soft)',
              borderColor: 'var(--warning-border)',
              '& .MuiAlert-icon, & .MuiAlertTitle-root': { color: 'var(--warning)' },
            },
          },
          {
            props: { severity: 'info' },
            style: {
              alignItems: 'center',
              padding: '0.65rem 0.9rem',
              border: 0,
              color: 'var(--primary-text)',
              background: 'var(--primary-soft)',
              '& .MuiAlert-icon': { padding: 0, marginRight: '0.5rem' },
            },
          },
        ],
      },
      MuiAlertTitle: {
        styleOverrides: { root: { margin: '0 0 0.4rem', fontSize: 'inherit', fontWeight: 700, lineHeight: 'inherit' } },
      },
    },
  });
}

export const muiThemes = { light: build('light'), dark: build('dark') };
