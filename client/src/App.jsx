import { Link, NavLink, Route, Routes } from 'react-router-dom';
import { FileDown, Folders, Moon, Plus, Sun, Tags as TagsIcon, Trash2 } from 'lucide-react';
import { ThemeProvider } from '@mui/material/styles';
import { useTheme } from './theme.js';
import { muiThemes } from './muiTheme.js';
import Logo from './components/Logo.jsx';
import Home from './pages/Home.jsx';
import NewEntry from './pages/NewEntry.jsx';
import NewChoice from './pages/NewChoice.jsx';
import Detail from './pages/Detail.jsx';
import Edit from './pages/Edit.jsx';
import Trash from './pages/Trash.jsx';
import Export from './pages/Export.jsx';
import Categories from './pages/Categories.jsx';
import Tags from './pages/Tags.jsx';
import NotFound from './pages/NotFound.jsx';
import AppBar from '@mui/material/AppBar';
import Button from '@mui/material/Button';
import IconButton from '@mui/material/IconButton';
import Toolbar from '@mui/material/Toolbar';
import Box from '@mui/material/Box';
import MuiLink from '@mui/material/Link';

export default function App() {
  const { currentTheme, toggle } = useTheme();
  const isDark = currentTheme === 'dark';

  return (
    <ThemeProvider theme={muiThemes[currentTheme]}>
      <MuiLink className="skip-link" href="#content">
        Zum Inhalt springen
      </MuiLink>
      <AppBar component="header" position="sticky" color="inherit" elevation={0} className="site-header">
        {/* width: in the AppBar's flex column the auto margins of .site-header-inner would shrink it */}
        <Toolbar
          disableGutters
          className="site-header-inner"
          sx={{ width: '100%', minHeight: { xs: 'auto', sm: 'auto' } }}
        >
          <Link to="/" className="brand">
            <Box component="span" className="brand-icon" aria-hidden="true">
              <Logo />
            </Box>
            <Box component="span" className="brand-text">
              Dokublattln
            </Box>
          </Link>
          <nav aria-label="Hauptnavigation" className="main-nav">
            <Button component={NavLink} to="/categories" variant="text" className="nav-link" title="Kategorien">
              <Folders aria-hidden="true" size={18} />
              <Box component="span" className="nav-text nav-text-page">
                Kategorien
              </Box>
            </Button>
            <Button component={NavLink} to="/tags" variant="text" className="nav-link" title="Tags">
              <TagsIcon aria-hidden="true" size={18} />
              <Box component="span" className="nav-text nav-text-page">
                Tags
              </Box>
            </Button>
            <Button component={NavLink} to="/export" variant="text" className="nav-link" title="PDF-Export">
              <FileDown aria-hidden="true" size={18} />
              <Box component="span" className="nav-text nav-text-page">
                PDF-Export
              </Box>
            </Button>
            <Button component={NavLink} to="/trash" variant="text" className="nav-link" title="Papierkorb">
              <Trash2 aria-hidden="true" size={18} />
              <Box component="span" className="nav-text nav-text-page">
                Papierkorb
              </Box>
            </Button>
            <Box component="span" className="nav-divider" aria-hidden="true" />
            <IconButton
              className="nav-link theme-toggle"
              onClick={toggle}
              aria-label={isDark ? 'Helles Design einschalten' : 'Dunkles Design einschalten'}
              title={isDark ? 'Helles Design' : 'Dunkles Design'}
            >
              {isDark ? <Sun aria-hidden="true" size={18} /> : <Moon aria-hidden="true" size={18} />}
            </IconButton>
            <Button
              component={Link}
              to="/new"
              variant="contained"
              size="small"
              className="nav-action"
              sx={{ gap: '0.45rem' }}
            >
              <Plus aria-hidden="true" size={18} strokeWidth={2.5} />
              <Box component="span" className="nav-text">
                Neuer Eintrag
              </Box>
            </Button>
          </nav>
        </Toolbar>
      </AppBar>
      <main id="content" className="content">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/new" element={<NewChoice />} />
          <Route path="/new/:mode" element={<NewEntry />} />
          <Route path="/entry/:id" element={<Detail />} />
          <Route path="/entry/:id/edit" element={<Edit />} />
          <Route path="/trash" element={<Trash />} />
          <Route path="/export" element={<Export />} />
          <Route path="/categories" element={<Categories />} />
          <Route path="/tags" element={<Tags />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
    </ThemeProvider>
  );
}
