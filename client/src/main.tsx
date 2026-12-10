import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { createBrowserRouter, RouterProvider } from 'react-router-dom';
import { StyledEngineProvider } from '@mui/material/styles';
import './i18n.ts';
import App from './App.tsx';
import './styles.css';

// A data router: only it supports useBlocker (asking before leaving unsaved changes).
const router = createBrowserRouter([{ path: '*', element: <App /> }]);

createRoot(document.getElementById('root') as HTMLElement).render(
  <StrictMode>
    {/* injectFirst: MUI's styles come before styles.css, so its classes win over MUI's defaults */}
    <StyledEngineProvider injectFirst>
      <RouterProvider router={router} />
    </StyledEngineProvider>
  </StrictMode>,
);
