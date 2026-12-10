import { Link, NavLink, Route, Routes } from 'react-router-dom';
import { FileDown, Folders, Moon, Plus, Sun, Tags as TagsIcon, Trash2 } from 'lucide-react';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import IconButton from '@mui/material/IconButton';
import Container from '@mui/material/Container';
import Divider from '@mui/material/Divider';
import Toolbar from '@mui/material/Toolbar';
import { createTheme, ThemeProvider } from '@mui/material/styles';
import { useTheme } from './theme.ts';
import { muiTexts, muiThemes } from './muiTheme.ts';
import AppGlobalStyles from './AppGlobalStyles.tsx';
import {
  StyledBrand,
  StyledBrandText,
  StyledContent,
  StyledHeader,
  StyledNav,
  StyledNavLink,
  StyledNavText,
  StyledSkipLink,
} from './StyledApp.tsx';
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
      <AppGlobalStyles />
      <StyledSkipLink href='#content'>{t('nav.skipToContent')}</StyledSkipLink>
      <StyledHeader component='header' position='sticky' color='inherit'>
        <Container maxWidth='lg'>
          <Toolbar disableGutters>
            <StyledBrand to='/'>
              <Logo />
              <StyledBrandText>Dokublattln</StyledBrandText>
            </StyledBrand>
            <StyledNav aria-label={t('nav.label')}>
              <StyledNavLink component={NavLink} to='/categories' color='inherit' title={t('nav.categories')}>
                <Folders aria-hidden='true' size={18} />
                <StyledNavText hideBelow='md'>{t('nav.categories')}</StyledNavText>
              </StyledNavLink>
              <StyledNavLink component={NavLink} to='/tags' color='inherit' title={t('nav.tags')}>
                <TagsIcon aria-hidden='true' size={18} />
                <StyledNavText hideBelow='md'>{t('nav.tags')}</StyledNavText>
              </StyledNavLink>
              <StyledNavLink component={NavLink} to='/export' color='inherit' title={t('nav.export')}>
                <FileDown aria-hidden='true' size={18} />
                <StyledNavText hideBelow='md'>{t('nav.export')}</StyledNavText>
              </StyledNavLink>
              <StyledNavLink component={NavLink} to='/trash' color='inherit' title={t('nav.trash')}>
                <Trash2 aria-hidden='true' size={18} />
                <StyledNavText hideBelow='md'>{t('nav.trash')}</StyledNavText>
              </StyledNavLink>
              <Divider orientation='vertical' flexItem variant='middle' />
              <IconButton
                color='inherit'
                onClick={toggle}
                aria-label={isDark ? t('nav.lightThemeOn') : t('nav.darkThemeOn')}
                title={isDark ? t('nav.lightTheme') : t('nav.darkTheme')}
              >
                {isDark ? <Sun aria-hidden='true' size={18} /> : <Moon aria-hidden='true' size={18} />}
              </IconButton>
              <LanguageMenu />
              <StyledNavLink component={Link} to='/new' variant='contained'>
                <Plus aria-hidden='true' size={18} strokeWidth={2.5} />
                <StyledNavText hideBelow='sm'>{t('nav.newEntry')}</StyledNavText>
              </StyledNavLink>
            </StyledNav>
          </Toolbar>
        </Container>
      </StyledHeader>
      <StyledContent component='main' id='content' maxWidth='lg'>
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
      </StyledContent>
    </ThemeProvider>
  );
};

export default App;
