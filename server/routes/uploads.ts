import { Router } from 'express';
import { randomUUID } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { requireAuth, type AuthedRequest } from '../auth.js';

export const uploadsRouter = Router();

uploadsRouter.use(requireAuth);

const __dirname = path.dirname(fileURLToPath(import.meta.url));
// Gambar disimpan di folder lokal `storage/uploads` di root project.
export const UPLOAD_DIR = path.resolve(__dirname, '../../storage/uploads');
const PUBLIC_UPLOADS = '/storage/uploads';

const EXT_BY_TYPE: Record<string, string> = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/webp': 'webp',
};

/** POST /api/uploads — save an image (base64 body) to the local storage folder. */
uploadsRouter.post('/', async (req: AuthedRequest, res) => {
  const contentType = String(req.body?.contentType ?? '');
  const dataUrl = String(req.body?.dataUrl ?? '');

  const ext = EXT_BY_TYPE[contentType];
  const match = /^data:([^;]+);base64,(.+)$/.exec(dataUrl);
  if (!ext || !match || match[1] !== contentType) {
    res.status(400).json({ error: 'Invalid image payload (PNG, JPG, or WebP expected)' });
    return;
  }

  const buffer = Buffer.from(match[2], 'base64');
  if (buffer.length === 0) {
    res.status(400).json({ error: 'Empty image' });
    return;
  }

  const key = `${randomUUID()}.${ext}`;
  await mkdir(UPLOAD_DIR, { recursive: true });
  await writeFile(path.join(UPLOAD_DIR, key), buffer);

  // Return the URL the browser uses to display the image. The client persists
  // this URL inside the project document.
  res.status(201).json({ url: `${PUBLIC_UPLOADS}/${key}` });
});
