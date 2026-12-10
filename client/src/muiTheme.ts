// Colours come from tokens.css only: MUI's palette needs real values, so they are read from there.
import { createElement } from 'react';
import { CircleAlert, CircleCheck, Info, TriangleAlert } from 'lucide-react';
import { createTheme, type PaletteOptions, type ThemeOptions } from '@mui/material/styles';
import type { TFunction } from 'i18next';
import type { Theme as Mode } from './theme.ts';
import { tokens } from './designTokens.ts';

declare module '@mui/material/Button' {
  interface ButtonPropsVariantOverrides {
    plain: true;
  }
}

export const paletteFor = (mode: Mode): PaletteOptions => {
  const t = tokens[mode];
  return {
    mode,
    primary: { main: t.primary, light: t.highlight, dark: t['primary-hover'], contrastText: t['on-primary'] },
    error: { main: t.danger, contrastText: t['on-danger'] },
    warning: { main: t.warning, contrastText: t.bg },
    background: { default: t.bg, paper: t.surface },
    text: { primary: t.text, secondary: t['text-muted'] },
    divider: t.border,
  };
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

const POPUP_PAPER = {
  background: 'var(--surface-raised)',
  backgroundImage: 'none',
  border: '1px solid var(--border-strong)',
  borderRadius: 'var(--radius-small)',
  boxShadow: 'var(--shadow-popup)',
};

const INHERIT_FONT = {
  fontFamily: 'inherit',
  fontSize: 'inherit',
  fontWeight: 'inherit',
  lineHeight: 'inherit',
  letterSpacing: 'inherit',
};

const build = (mode: Mode) => {
  return createTheme({
    palette: paletteFor(mode),
    shape: { borderRadius: parseFloat(tokens.light['radius-small']) },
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
            borderRadius: 'var(--radius-small)',
            lineHeight: 1.2,
            padding: '0.65rem 1.1rem',
            '&, &:hover, &:active': { boxShadow: 'var(--shadow-1)' },
          },
          sizeSmall: { padding: '0.45rem 0.8rem', fontSize: 'var(--font-md)' },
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
          // Clickable areas like photos or titles: no button look, the classes in styles.css style them
          {
            props: { variant: 'plain' },
            style: {
              display: 'block',
              padding: 0,
              font: 'inherit',
              color: 'inherit',
              textAlign: 'inherit',
              lineHeight: 'inherit',
              borderRadius: 0,
              '&, &:hover, &:active': { boxShadow: 'none' },
            },
          },
        ],
      },
      // Looks like the plain <a> in styles.css; classes there still win
      MuiLink: {
        defaultProps: { underline: 'always' },
        styleOverrides: {
          root: { color: 'var(--primary-text)', textDecorationColor: 'currentColor', textUnderlineOffset: 2 },
        },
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
              fontSize: 'var(--font-h1)',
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
              fontSize: 'var(--font-lg)',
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
            borderRadius: 'var(--radius-small)',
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
        styleOverrides: { root: { marginLeft: 2, fontSize: 'var(--font-sm)' } },
      },
      MuiToggleButtonGroup: {
        styleOverrides: {
          root: {
            padding: 3,
            gap: 3,
            border: '1px solid var(--border)',
            borderRadius: 'var(--radius-pill)',
            background: 'var(--surface)',
          },
          grouped: { border: 0, margin: 0, borderRadius: 'var(--radius-pill)' },
          firstButton: { borderRadius: 'var(--radius-pill)' },
          middleButton: { borderRadius: 'var(--radius-pill)' },
          lastButton: { borderRadius: 'var(--radius-pill)', marginLeft: 0, borderLeft: 0 },
        },
      },
      MuiToggleButton: {
        styleOverrides: {
          root: {
            gap: '0.35rem',
            padding: '0.35rem 0.8rem',
            border: 0,
            borderRadius: 'var(--radius-pill)',
            color: 'var(--text-muted)',
            font: 'inherit',
            fontSize: 'var(--font-sm)',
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
            boxShadow: 'var(--shadow-dialog)',
          },
        },
      },
      // Dropdowns (tag suggestions, selects): clearly set off from the form behind them
      MuiAutocomplete: {
        styleOverrides: {
          paper: POPUP_PAPER,
          option: { '&.Mui-focused': { background: 'var(--primary-soft)' } },
        },
      },
      MuiMenu: {
        styleOverrides: {
          paper: POPUP_PAPER,
        },
      },
      MuiMenuItem: {
        styleOverrides: {
          root: { '&:hover, &.Mui-focusVisible': { background: 'var(--primary-soft)' } },
        },
      },
      MuiBackdrop: {
        // Only the visible backdrop of dialogs – menus use an invisible one
        styleOverrides: {
          root: {
            '&:not(.MuiBackdrop-invisible)': { backgroundColor: 'var(--backdrop)', backdropFilter: 'blur(2px)' },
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
};

export const muiThemes = { light: build('light'), dark: build('dark') };

/** MUI's built-in texts in the current language; merged into the theme with createTheme(theme, …). */
export const muiTexts = (t: TFunction): ThemeOptions => ({
  components: {
    MuiAutocomplete: {
      defaultProps: {
        noOptionsText: t('mui.noOptions'),
        loadingText: t('mui.loading'),
        openText: t('mui.open'),
        closeText: t('mui.close'),
        clearText: t('mui.clear'),
      },
    },
    MuiAlert: { defaultProps: { closeText: t('mui.close') } },
  },
});
