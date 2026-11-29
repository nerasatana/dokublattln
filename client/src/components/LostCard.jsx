import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, House, Search } from 'lucide-react';
import { keyframes } from '@mui/material/styles';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import InputAdornment from '@mui/material/InputAdornment';
import Paper from '@mui/material/Paper';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import Logo from './Logo.jsx';
import ButtonRow from './ButtonRow.jsx';
import SecondaryButton from './SecondaryButton.jsx';

// Card for "nothing here" pages (unknown address, missing entry): illustration, title, text,
// optionally a search field, then the ways back. Colours and radii from styles.css, so light and dark fit.

const sway = keyframes`
  0%, 100% { transform: rotate(-6deg); }
  50% { transform: rotate(6deg); }
`;

/** The logo leaf, gently swaying from its stem (still with reduced motion). Size via font-size of the parent. */
export function SwayingLeaf() {
  return (
    <Box
      component="span"
      sx={{
        display: 'inline-flex',
        '& .logo': {
          width: '0.9em',
          height: '0.9em',
          transformOrigin: '50% 95%',
          animation: `${sway} 4s ease-in-out infinite`,
          '@media (prefers-reduced-motion: reduce)': { animation: 'none' },
        },
      }}
    >
      <Logo size={64} />
    </Box>
  );
}

/** "404" whose 0 is the swaying leaf – the illustration of all "not found" pages */
export function Leaf404() {
  return (
    <>
      4<SwayingLeaf />4
    </>
  );
}

const CARD_SX = {
  maxWidth: '36rem',
  mx: 'auto',
  mt: { xs: '1rem', sm: '3rem' },
  px: { xs: '1.25rem', sm: '2.5rem' },
  py: { xs: '2rem', sm: '2.75rem' },
  textAlign: 'center',
  background: 'var(--surface)',
  backgroundImage: 'radial-gradient(circle at 50% 0%, var(--primary-soft), transparent 70%)',
  color: 'var(--text)',
  border: '1px solid var(--border)',
  borderRadius: 'var(--radius-large)',
  boxShadow: 'var(--shadow-2)',
};

// Large primary-coloured line above the title (e.g. "4🍃4"); decorative only
const ILLUSTRATION_SX = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: '0.1em',
  mb: '1rem',
  color: 'var(--primary)',
  fontSize: 'clamp(4.5rem, 3rem + 8vw, 7rem)',
  fontWeight: 800,
  lineHeight: 1,
  letterSpacing: '-0.04em',
  fontVariantNumeric: 'tabular-nums',
  userSelect: 'none',
};

/**
 * illustration: content of the big line above the title. actions: extra buttons before "Zur Startseite"
 * (then that one becomes a secondary button). search: show the "search instead" field.
 */
export default function LostCard({ illustration, title, children, actions, search = true }) {
  const location = useLocation();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  // Opened directly (typed or bookmarked address) there is nothing in the app to go back to
  const canGoBack = location.key !== 'default';
  const HomeButton = actions ? SecondaryButton : Button;

  function handleSearch(event) {
    event.preventDefault();
    const q = query.trim();
    navigate(q ? `/?q=${encodeURIComponent(q)}` : '/');
  }

  return (
    <Paper component="section" elevation={0} sx={CARD_SX} aria-labelledby="lost-title">
      <Box sx={ILLUSTRATION_SX} aria-hidden="true">
        {illustration}
      </Box>
      <Typography variant="h1" id="lost-title" sx={{ mb: '0.5rem' }}>
        {title}
      </Typography>
      <Typography sx={{ m: '0 auto 1.5rem', maxWidth: '28rem', color: 'var(--text-muted)' }}>{children}</Typography>

      {search && (
        <Box component="form" role="search" onSubmit={handleSearch} sx={{ maxWidth: '26rem', mx: 'auto', mb: '1.25rem' }}>
          <TextField
            fullWidth
            size="small"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Stattdessen suchen …"
            slotProps={{
              htmlInput: { 'aria-label': 'Einträge durchsuchen', enterKeyHint: 'search' },
              input: {
                startAdornment: (
                  <InputAdornment position="start">
                    <Search aria-hidden="true" size={18} />
                  </InputAdornment>
                ),
              },
            }}
          />
        </Box>
      )}

      <ButtonRow sx={{ justifyContent: 'center' }}>
        {actions}
        <HomeButton
          component={Link}
          to="/"
          {...(actions ? {} : { variant: 'contained' })}
          startIcon={<House aria-hidden="true" size={18} />}
        >
          Zur Startseite
        </HomeButton>
        {canGoBack && (
          <SecondaryButton onClick={() => navigate(-1)} startIcon={<ArrowLeft aria-hidden="true" size={18} />}>
            Zurück
          </SecondaryButton>
        )}
      </ButtonRow>
    </Paper>
  );
}

/** The address or ID in the text: monospace, may wrap anywhere */
export function Code({ children }) {
  return (
    <Box component="code" sx={{ overflowWrap: 'anywhere', color: 'var(--text)' }}>
      {children}
    </Box>
  );
}
