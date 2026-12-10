import { useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, House, Search } from 'lucide-react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import InputAdornment from '@mui/material/InputAdornment';
import Paper from '@mui/material/Paper';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { usePageTitle } from '../helpers.ts';
import Logo from '../components/Logo.tsx';
import ButtonRow from '../components/ButtonRow.tsx';

const NotFound = () => {
  const { t } = useTranslation();
  usePageTitle(t('notFound.pageTitle'));
  const location = useLocation();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  // Opened directly (typed or bookmarked) there is nothing in the app to go back to
  const canGoBack = location.key !== 'default';

  const handleSearch = (event: FormEvent) => {
    event.preventDefault();
    const q = query.trim();
    navigate(q ? `/?q=${encodeURIComponent(q)}` : '/');
  };

  return (
    <Paper component='section' elevation={0} className='not-found' aria-labelledby='not-found-title'>
      <Box className='not-found-code' aria-hidden='true'>
        4<Logo size={64} />4
      </Box>
      <Typography variant='h1' id='not-found-title' sx={{ mb: '0.5rem' }}>
        {t('notFound.title')}
      </Typography>
      <Typography sx={{ m: '0 auto 1.5rem', maxWidth: '28rem', color: 'var(--text-muted)' }}>
        {t('notFound.text')}
      </Typography>

      <Box component='form' role='search' onSubmit={handleSearch} sx={{ maxWidth: '26rem', mx: 'auto', mb: '1.25rem' }}>
        <TextField
          fullWidth
          size='small'
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={t('notFound.searchInstead')}
          slotProps={{
            htmlInput: { 'aria-label': t('search.label'), enterKeyHint: 'search' },
            input: {
              startAdornment: (
                <InputAdornment position='start'>
                  <Search aria-hidden='true' size={18} />
                </InputAdornment>
              ),
            },
          }}
        />
      </Box>

      <ButtonRow sx={{ justifyContent: 'center' }}>
        <Button component={Link} to='/' variant='contained' startIcon={<House aria-hidden='true' size={18} />}>
          {t('notFound.home')}
        </Button>
        {canGoBack && (
          <Button
            variant='outlined'
            color='inherit'
            onClick={() => navigate(-1)}
            startIcon={<ArrowLeft aria-hidden='true' size={18} />}
          >
            {t('common.back')}
          </Button>
        )}
      </ButtonRow>
    </Paper>
  );
};

export default NotFound;
