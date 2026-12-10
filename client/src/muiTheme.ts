// Colours come from tokens.css only: MUI's palette needs real values, so they are read from there.
import { createTheme, type PaletteOptions, type ThemeOptions } from '@mui/material/styles';
import type { TFunction } from 'i18next';
import type { Theme as Mode } from './theme.ts';
import { tokens } from './designTokens.ts';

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

const INHERIT_FONT = {
  fontFamily: 'inherit',
  fontSize: 'inherit',
  fontWeight: 'inherit',
  lineHeight: 'inherit',
  letterSpacing: 'inherit',
};

const build = (mode: Mode) =>
  createTheme({
    palette: paletteFor(mode),
    typography: {
      fontFamily: "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif",
      // Big deviation: MUI writes button labels in capitals
      button: { textTransform: 'none' },
    },
    components: {
      MuiButtonBase: {
        // Big deviation: MUI marks keyboard focus only with a faint ripple (WCAG 2.4.7)
        styleOverrides: { root: { '&.Mui-focusVisible': { outline: '3px solid var(--focus)', outlineOffset: 2 } } },
      },
      MuiDialog: {
        // Big deviation: in dark mode MUI lightens dialogs by elevation to a light grey
        styleOverrides: { paper: { backgroundImage: 'none' } },
      },
      // Big deviation: MUI lists are padded flex rows; the card, tag and photo layouts in styles.css
      // expect plain <ul>/<li>. The select menu (also a List) keeps MUI's layout.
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
      // Big deviation: MUI's h1 is 6rem and light, h2 3.75rem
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
    },
  });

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
