import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';
import { initSchema } from './db.js';
import { uploadsRouter, UPLOAD_DIR } from './routes/uploads.js';
import { projectsRouter } from './routes/projects.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT ?? 4000);

app.use(express.json({ limit: '25mb' }));

// In dev the SPA is served by Vite (5173) and proxies /api here, so same-origin.
// CORS with credentials is a safety net if the API is hit directly during dev.
if (process.env.NODE_ENV !== 'production') {
  app.use(
    cors({
      origin: process.env.APP_URL ?? 'http://localhost:5173',
    }),
  );
}

// Serve the local uploads folder (screenshots, images, thumbnails).
app.use('/storage/uploads', express.static(UPLOAD_DIR, {
  maxAge: '30d',
  immutable: true,
}));

// === API routes ===
app.get('/api/health', (_req, res) => {
  res.json({ ok: true });
});

app.use('/api/uploads', uploadsRouter);
app.use('/api/projects', projectsRouter);

// === Frontend sweep (runs last) ===
// Serve static files in production
if (process.env.NODE_ENV === 'production') {
  const distPath = path.join(__dirname, '..');
  app.use(express.static(distPath));
  app.get(/.*/, (_req, res) => {
    res.sendFile(path.join(distPath, 'index.html'));
  });
}

async function start() {
  try {
    await initSchema();
    console.log('[server] schema ready');
  } catch (err) {
    console.error('[server] failed to init schema:', err);
    process.exit(1);
  }
  app.listen(PORT, () => {
    console.log(`[server] listening on http://localhost:${PORT}`);
  });
}

void start();
