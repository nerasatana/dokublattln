import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, House, Search } from 'lucide-react';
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

export default function NotFound() {
  usePageTitle('Seite nicht gefunden');
  const location = useLocation();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  // Opened directly (typed or bookmarked) there is nothing in the app to go back to
  const canGoBack = location.key !== 'default';

  function handleSearch(event) {
    event.preventDefault();
    const q = query.trim();
    navigate(q ? `/?q=${encodeURIComponent(q)}` : '/');
  }

  return (
    <Paper component="section" elevation={0} className="not-found" aria-labelledby="not-found-title">
      <Box className="not-found-code" aria-hidden="true">
        4<Logo size={64} />4
      </Box>
      <Typography variant="h1" id="not-found-title" sx={{ mb: '0.5rem' }}>
        Dieses Blattl gibt es nicht
      </Typography>
      <Typography sx={{ m: '0 auto 1.5rem', maxWidth: '28rem', color: 'var(--text-muted)' }}>
        Vielleicht ist der Link veraltet oder die Adresse hat einen Tippfehler.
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
