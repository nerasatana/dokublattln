import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { createBrowserRouter, RouterProvider } from 'react-router-dom';
import { StyledEngineProvider } from '@mui/material/styles';
import App from './App.jsx';
import './styles.css';

// A data router (instead of <BrowserRouter>): only it supports useBlocker, which asks before leaving
// a form with unsaved changes. The pages themselves stay in <Routes> inside App.
const router = createBrowserRouter([{ path: '*', element: <App /> }]);

createRoot(document.getElementById('root')).render(
  <StrictMode>
    {/* injectFirst: MUI's styles come before styles.css, so the classes from styles.css win over
        MUI's defaults (e.g. the layout of Box, Stack and List elements) */}
    <StyledEngineProvider injectFirst>
      <RouterProvider router={router} />
    </StyledEngineProvider>
  </StrictMode>,
);
