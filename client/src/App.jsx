import { Link, NavLink, Route, Routes } from 'react-router-dom';
import { FileDown, Moon, Plus, Sun, Trash2 } from 'lucide-react';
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
import { usePageTitle } from './helpers.js';
import AppBar from '@mui/material/AppBar';
import Button from '@mui/material/Button';
import IconButton from '@mui/material/IconButton';
import Toolbar from '@mui/material/Toolbar';
import Typography from '@mui/material/Typography';

export default function App() {
  const { currentTheme, toggle } = useTheme();
  const isDark = currentTheme === 'dark';

  return (
    <ThemeProvider theme={muiThemes[currentTheme]}>
      <a className="skip-link" href="#content">
        Zum Inhalt springen
      </a>
      {/* Look and stickiness from .site-header / .site-header-inner in styles.css */}
      <AppBar component="header" position="sticky" color="inherit" elevation={0} className="site-header">
        {/* width: in the AppBar's flex column the auto margins of .site-header-inner would shrink it */}
        <Toolbar disableGutters className="site-header-inner" sx={{ width: '100%', minHeight: { xs: 'auto', sm: 'auto' } }}>
          <Link to="/" className="brand">
            <span className="brand-icon" aria-hidden="true">
              <Logo />
            </span>
            Dokublattln
          </Link>
          <nav aria-label="Hauptnavigation" className="main-nav">
            {/* Pages: NavLink marks the current one with aria-current="page" */}
            <Button component={NavLink} to="/export" variant="text" className="nav-link" title="PDF-Export">
              <FileDown aria-hidden="true" size={18} />
              <span className="nav-text nav-text-page">PDF-Export</span>
            </Button>
            <Button component={NavLink} to="/trash" variant="text" className="nav-link" title="Papierkorb">
              <Trash2 aria-hidden="true" size={18} />
              <span className="nav-text nav-text-page">Papierkorb</span>
            </Button>
            <span className="nav-divider" aria-hidden="true" />
            {/* Shows the icon of the theme it switches to */}
            <IconButton
              className="nav-link theme-toggle"
              onClick={toggle}
              aria-label={isDark ? 'Helles Design einschalten' : 'Dunkles Design einschalten'}
              title={isDark ? 'Helles Design' : 'Dunkles Design'}
            >
              {isDark ? <Sun aria-hidden="true" size={18} /> : <Moon aria-hidden="true" size={18} />}
            </IconButton>
            {/* Main action last: the rightmost, most prominent spot. Icon and text as children with a gap:
                on narrow screens the text is hidden and the icon stays centred */}
            <Button component={Link} to="/new" variant="contained" size="small" className="nav-action" sx={{ gap: '0.45rem' }}>
              <Plus aria-hidden="true" size={18} strokeWidth={2.5} />
              <span className="nav-text">Neuer Eintrag</span>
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
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
    </ThemeProvider>
  );
}

function NotFound() {
  usePageTitle('Seite nicht gefunden');
  return <Typography>Diese Seite gibt es nicht.</Typography>;
}
