import { Link, NavLink, Route, Routes } from 'react-router-dom';
import { FileDown, Folders, Moon, Plus, Sun, Tags as TagsIcon, Trash2 } from 'lucide-react';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import AppBar from '@mui/material/AppBar';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import IconButton from '@mui/material/IconButton';
import MuiLink from '@mui/material/Link';
import Toolbar from '@mui/material/Toolbar';
import { createTheme, ThemeProvider } from '@mui/material/styles';
import { useTheme } from './theme.ts';
import { muiTexts, muiThemes } from './muiTheme.ts';
import LanguageMenu from './components/LanguageMenu.tsx';
import Logo from './components/Logo.tsx';
import Home from './pages/Home.tsx';
import NewEntry from './pages/NewEntry.tsx';
import NewChoice from './pages/NewChoice.tsx';
import Detail from './pages/Detail.tsx';
import Edit from './pages/Edit.tsx';
import Trash from './pages/Trash.tsx';
import Export from './pages/Export.tsx';
import Categories from './pages/Categories.tsx';
import Tags from './pages/Tags.tsx';
import NotFound from './pages/NotFound.tsx';

const App = () => {
  const { currentTheme, toggle } = useTheme();
  const isDark = currentTheme === 'dark';
  const { t } = useTranslation();
  // MUI's own texts (e.g. "No options") follow the chosen language
  const theme = useMemo(() => createTheme(muiThemes[currentTheme], muiTexts(t)), [currentTheme, t]);

  return (
    <ThemeProvider theme={theme}>
      <MuiLink className='skip-link' href='#content'>
        {t('nav.skipToContent')}
      </MuiLink>
      <AppBar component='header' position='sticky' color='inherit' elevation={0} className='site-header'>
        {/* width: in the AppBar's flex column the auto margins of .site-header-inner would shrink it */}
        <Toolbar
          disableGutters
          className='site-header-inner'
          sx={{ width: '100%', minHeight: { xs: 'auto', sm: 'auto' } }}
        >
          <Link to='/' className='brand'>
            <Box component='span' className='brand-icon' aria-hidden='true'>
              <Logo />
            </Box>
            <Box component='span' className='brand-text'>
              Dokublattln
            </Box>
          </Link>
          <nav aria-label={t('nav.label')} className='main-nav'>
            <Button
              component={NavLink}
              to='/categories'
              variant='text'
              className='nav-link'
              title={t('nav.categories')}
            >
              <Folders aria-hidden='true' size={18} />
              <Box component='span' className='nav-text nav-text-page'>
                {t('nav.categories')}
              </Box>
            </Button>
            <Button component={NavLink} to='/tags' variant='text' className='nav-link' title={t('nav.tags')}>
              <TagsIcon aria-hidden='true' size={18} />
              <Box component='span' className='nav-text nav-text-page'>
                {t('nav.tags')}
              </Box>
            </Button>
            <Button component={NavLink} to='/export' variant='text' className='nav-link' title={t('nav.export')}>
              <FileDown aria-hidden='true' size={18} />
              <Box component='span' className='nav-text nav-text-page'>
                {t('nav.export')}
              </Box>
            </Button>
            <Button component={NavLink} to='/trash' variant='text' className='nav-link' title={t('nav.trash')}>
              <Trash2 aria-hidden='true' size={18} />
              <Box component='span' className='nav-text nav-text-page'>
                {t('nav.trash')}
              </Box>
            </Button>
            <Box component='span' className='nav-divider' aria-hidden='true' />
            <IconButton
              className='nav-link nav-icon-button'
              onClick={toggle}
              aria-label={isDark ? t('nav.lightThemeOn') : t('nav.darkThemeOn')}
              title={isDark ? t('nav.lightTheme') : t('nav.darkTheme')}
            >
              {isDark ? <Sun aria-hidden='true' size={18} /> : <Moon aria-hidden='true' size={18} />}
            </IconButton>
            <LanguageMenu />
            <Button
              component={Link}
              to='/new'
              variant='contained'
              size='small'
              className='nav-action'
              sx={{ gap: '0.45rem' }}
            >
              <Plus aria-hidden='true' size={18} strokeWidth={2.5} />
              <Box component='span' className='nav-text'>
                {t('nav.newEntry')}
              </Box>
            </Button>
          </nav>
        </Toolbar>
      </AppBar>
      <main id='content' className='content'>
        <Routes>
          <Route path='/' element={<Home />} />
          <Route path='/new' element={<NewChoice />} />
          <Route path='/new/:mode' element={<NewEntry />} />
          <Route path='/entry/:id' element={<Detail />} />
          <Route path='/entry/:id/edit' element={<Edit />} />
          <Route path='/trash' element={<Trash />} />
          <Route path='/export' element={<Export />} />
          <Route path='/categories' element={<Categories />} />
          <Route path='/tags' element={<Tags />} />
          <Route path='*' element={<NotFound />} />
        </Routes>
      </main>
    </ThemeProvider>
  );
};

export default App;
