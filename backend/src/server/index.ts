import 'dotenv/config';
import express from 'express';
import type { Application } from 'express';
import path from 'node:path';
import cors from 'cors';
import helmet from 'helmet';
import routes from '../routes/index.js';
import ErrorHandler from '../middlewares/error.js';
import { errorResponse } from '../utils/response.js';
import '../instrument.js';
import * as Sentry from '@sentry/node';

const app: Application = express();

app.use(helmet());
app.use(cors({
  origin: [
    'https://ambado.vercel.app',
    'http://localhost:5173',
  ],
}));
app.use(express.json());
// File lampiran task yang disimpan lokal disajikan statis
// (spec §16; mode fallback bila Supabase Storage tidak
// dikonfigurasi — lihat src/utils/storage.ts).
app.use('/uploads', express.static(path.join(process.cwd(), 'uploads')));
app.use('/api/v1', routes);

Sentry.setupExpressErrorHandler(app);

// Route yang tidak dikenal -> 404 envelope spec v2 §4.2
app.use((_req, res): void => {
  errorResponse(res, 'Resource tidak ditemukan', 'NOT_FOUND', null, 404);
});
app.use(ErrorHandler);

export default app;
