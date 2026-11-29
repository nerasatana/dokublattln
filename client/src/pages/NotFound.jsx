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
import { usePageTitle } from '../helpers.js';
import Logo from '../components/Logo.jsx';
import ButtonRow from '../components/ButtonRow.jsx';
import SecondaryButton from '../components/SecondaryButton.jsx';

// Unknown address: a big "404" whose 0 is the logo leaf (gently swaying), a short explanation,
// a search field and the ways back. Colours and radii from styles.css, so light and dark mode fit.

const sway = keyframes`
  0%, 100% { transform: rotate(-6deg); }
  50% { transform: rotate(6deg); }
`;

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

const CODE_SX = {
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
  // The leaf as the "0": as tall as the digits, swaying from its stem
  '& .logo': {
    width: '0.9em',
    height: '0.9em',
    transformOrigin: '50% 95%',
    animation: `${sway} 4s ease-in-out infinite`,
    '@media (prefers-reduced-motion: reduce)': { animation: 'none' },
  },
};

export default function NotFound() {
  usePageTitle('Seite nicht gefunden');
  const location = useLocation();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  // Opened directly (typed or bookmarked address) there is nothing in the app to go back to
  const canGoBack = location.key !== 'default';

  function handleSearch(event) {
    event.preventDefault();
    const q = query.trim();
    navigate(q ? `/?q=${encodeURIComponent(q)}` : '/');
  }

  return (
    <Paper component="section" elevation={0} sx={CARD_SX} aria-labelledby="not-found-title">
      <Box sx={CODE_SX} aria-hidden="true">
        4<Logo size={64} />4
      </Box>
      <Typography variant="h1" id="not-found-title" sx={{ mb: '0.5rem' }}>
        Dieses Blattl gibt es nicht
      </Typography>
      <Typography sx={{ m: '0 auto 1.5rem', maxWidth: '28rem', color: 'var(--text-muted)' }}>
        Die Seite{' '}
        <Box component="code" sx={{ overflowWrap: 'anywhere', color: 'var(--text)' }}>
          {location.pathname}
        </Box>{' '}
        wurde nicht gefunden. Vielleicht ist der Link veraltet oder die Adresse hat einen Tippfehler.
      </Typography>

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

      <ButtonRow sx={{ justifyContent: 'center' }}>
        <Button component={Link} to="/" variant="contained" startIcon={<House aria-hidden="true" size={18} />}>
          Zur Startseite
        </Button>
        {canGoBack && (
          <SecondaryButton onClick={() => navigate(-1)} startIcon={<ArrowLeft aria-hidden="true" size={18} />}>
            Zurück
          </SecondaryButton>
        )}
      </ButtonRow>
    </Paper>
  );
}
