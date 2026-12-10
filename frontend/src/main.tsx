import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { AppProviders } from './app/providers';
import { AppRouter } from './app/router';
import './index.css';

// Agar .env da VITE_USE_MOCKS=true bo'lsa, ilova chizilishidan oldin MSW mock serverini yoqadi
async function enableMocksIfNeeded() {
  if (import.meta.env.VITE_USE_MOCKS !== 'true') {
    return;
  }
  const { worker } = await import('./mocks/browser');
  await worker.start({
    onUnhandledRequest: 'bypass',
  });
}

enableMocksIfNeeded().then(() => {
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <AppProviders>
        <AppRouter />
      </AppProviders>
    </StrictMode>,
  );
});
