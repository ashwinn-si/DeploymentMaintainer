import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { reloadOnceForNewBuild } from './lib/lazyWithReload.js';
import { BrowserRouter, useLocation } from 'react-router-dom';
import { ErrorBoundary } from './components/ErrorBoundary.jsx';
import { Toaster } from 'react-hot-toast';
import { MotionConfig } from 'framer-motion';
import App from './App.jsx';
import { ThemeProvider } from './context/ThemeContext.jsx';
import { AuthProvider } from './context/AuthContext.jsx';
import { isMockEnabled } from './dev/mockFlag.js';
import './index.css';

// Keyed to the path so leaving a crashed page recovers without a reload.
function RoutedBoundary() {
  const { pathname } = useLocation();
  return (
    <ErrorBoundary resetKey={pathname}>
      <App />
    </ErrorBoundary>
  );
}

// Vite emits this when a preloaded chunk 404s, i.e. the tab predates the latest deploy.
window.addEventListener('vite:preloadError', (event) => {
  if (reloadOnceForNewBuild()) event.preventDefault();
});

function renderApp() {
  // main.jsx is not a hot-reload boundary, so re-running it must reuse the existing root. A second
  // createRoot() on the same element corrupts React's DOM and crashes the page.
  const root = import.meta.hot?.data.root ?? createRoot(document.getElementById('root'));
  if (import.meta.hot) import.meta.hot.data.root = root;
  root.render(
    <StrictMode>
      <MotionConfig reducedMotion="user">
      <ThemeProvider>
        <AuthProvider>
          <BrowserRouter>
            <RoutedBoundary />
            {/* Toaster must live inside BrowserRouter: toast content can include <Link>s
                (e.g. "View log"), which need Router context to render. */}
            <Toaster
              position="bottom-center"
              toastOptions={{
                style: {
                  background: 'var(--surface)',
                  border: '1px solid var(--border)',
                  boxShadow: 'var(--shadow-overlay)',
                  borderRadius: '8px',
                  fontSize: '14px',
                  fontWeight: 500,
                  color: 'var(--text)',
                },
                success: { iconTheme: { primary: 'var(--success-fg)', secondary: 'var(--surface)' } },
                error: { iconTheme: { primary: 'var(--danger-fg)', secondary: 'var(--surface)' } },
              }}
            />
          </BrowserRouter>
        </AuthProvider>
      </ThemeProvider>
      </MotionConfig>
    </StrictMode>
  );
}

// This whole branch is statically eliminated from production builds: `import.meta.env.DEV`
// is a compile-time constant, so the dead branch (and its dynamic import) never bundles.
if (import.meta.env.DEV && isMockEnabled()) {
  import('./dev/mockApi.js').then(({ installMockFetch }) => {
    installMockFetch();
    renderApp();
  });
} else {
  renderApp();
}
