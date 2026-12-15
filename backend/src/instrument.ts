// Inisialisasi Sentry (T7 keamanan): diimpor paling awal dari
// src/server/index.ts. File ini HARUS .ts, bukan .js — tsconfig
// tanpa allowJs tidak menyalin file .js ke dist/, sehingga server
// hasil build crash ERR_MODULE_NOT_FOUND saat boot di Render
// (dev/test lewat tsx tidak menangkapnya).
import * as Sentry from '@sentry/node';

Sentry.init({
  dsn: process.env.SENTRY_DSN,
  environment: process.env.NODE_ENV || 'development',
  tracesSampleRate: 1.0,
});
