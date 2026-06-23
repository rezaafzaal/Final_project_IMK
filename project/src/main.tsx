import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import './index.css';

// Dev-only testability hook: lets automated tooling reach gesture-only screens
// (Scan Mode / Kuis) deterministically. Stripped from production builds.
if (import.meta.env.DEV) {
  void import('./devHooks');
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
