import { setupWorker } from 'msw/browser';
import { handlers } from './handlers';

// Brauzerda ishlaydigan MSW mock serveri
export const worker = setupWorker(...handlers);
