import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './styles/style.css';
// import App from './MockupApp.tsx';
import App from './App';
import * as Sentry from "@sentry/react";

Sentry.init({
  dsn: import.meta.env.VITE_SENTRY_DSN,
  environment: import.meta.env.MODE,
  tracesSampleRate: 1.0,
});

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Sentry.ErrorBoundary fallback={<p>Terjadi kesalahan pada aplikasi.</p>}>
      <App />
    </Sentry.ErrorBoundary>
  </StrictMode>,
)
