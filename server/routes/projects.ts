import { Router } from 'express';
import { z } from 'zod';
import { unlink } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { RowDataPacket, ResultSetHeader } from 'mysql2';
import { pool } from '../db.js';
import { requireAuth, type AuthedRequest } from '../auth.js';

export const projectsRouter = Router();

projectsRouter.use(requireAuth);

const __dirname = path.dirname(fileURLToPath(import.meta.url));
// Folder lokal untuk menyimpan gambar (thumbnail project).
const UPLOAD_DIR = path.resolve(__dirname, '../../storage/uploads');
const PUBLIC_UPLOADS = '/storage/uploads';

/** Convert a stored value into something the browser can load. */
function toClientUrl(value: string | null): string | null {
  if (!value) return null;
  if (value.startsWith('data:') || value.startsWith('http')) return value;
  return `${PUBLIC_UPLOADS}/${value}`;
}

/**
 * Normalize a `document` value read from MySQL into a real object. Depending on
 * the driver/engine (notably MariaDB, which reports JSON as LONGTEXT), a JSON
 * column can come back as a raw string instead of a parsed object.
 */
function parseDocument(value: unknown): unknown {
  if (typeof value !== 'string') return value;
  try {
    return JSON.parse(value);
  } catch {
    return value;
  }
}

interface ProjectRow extends RowDataPacket {
  id: number;
  user_id: number;
  name: string;
  document: unknown;
  thumbnail_url: string | null;
  created_at: string;
  updated_at: string;
}

// Light validation of the editor document — enough to reject junk, not to mirror the full shape.
const documentSchema = z.object({
  frames: z.array(z.unknown()),
  canvas: z.object({}).passthrough(),
  activeFrameId: z.string(),
}).passthrough();

const createSchema = z.object({
  name: z.string().trim().min(1).max(200).optional(),
  document: documentSchema,
});

const updateSchema = z.object({
  name: z.string().trim().min(1).max(200).optional(),
  document: documentSchema.optional(),
  thumbnailUrl: z.string().max(1024).nullable().optional(),
}).refine((d) => d.name !== undefined || d.document !== undefined || d.thumbnailUrl !== undefined, {
  message: 'Nothing to update',
});

/** GET /api/projects — list projects, most recently edited first. */
projectsRouter.get('/', async (req: AuthedRequest, res) => {
  // JSON_LENGTH on the frames array gives the frame count without shipping the
  // whole document to the client — the list renders folders, not full docs.
  const [rows] = await pool.query<(ProjectRow & { frame_count: number })[]>(
    `SELECT id, name, thumbnail_url, created_at, updated_at,
            JSON_LENGTH(document, '$.frames') AS frame_count
     FROM projects WHERE user_id = ? ORDER BY updated_at DESC`,
    [req.userId],
  );
  const projects = rows.map((p) => ({
    ...p,
    frame_count: Number(p.frame_count ?? 0),
    thumbnail_url: toClientUrl(p.thumbnail_url),
  }));
  res.json({ projects });
});

/** POST /api/projects — create a new project. */
projectsRouter.post('/', async (req: AuthedRequest, res) => {
  const parsed = createSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid input' });
    return;
  }
  const { name, document } = parsed.data;

  const [result] = await pool.query<ResultSetHeader>(
    'INSERT INTO projects (user_id, name, document) VALUES (?, ?, ?)',
    [req.userId, name ?? 'Untitled', JSON.stringify(document)],
  );
  const [rows] = await pool.query<ProjectRow[]>(
    'SELECT id, user_id, name, document, thumbnail_url, created_at, updated_at FROM projects WHERE id = ? LIMIT 1',
    [result.insertId],
  );
  const project = {
    ...rows[0],
    document: parseDocument(rows[0].document),
    thumbnail_url: toClientUrl(rows[0].thumbnail_url),
  };
  res.status(201).json({ project });
});

/** GET /api/projects/:id — one project. */
projectsRouter.get('/:id', async (req: AuthedRequest, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) {
    res.status(400).json({ error: 'Invalid project id' });
    return;
  }
  const [rows] = await pool.query<ProjectRow[]>(
    'SELECT id, user_id, name, document, thumbnail_url, created_at, updated_at FROM projects WHERE id = ? AND user_id = ? LIMIT 1',
    [id, req.userId],
  );
  if (!rows[0]) {
    res.status(404).json({ error: 'Project not found' });
    return;
  }
  const project = {
    ...rows[0],
    document: parseDocument(rows[0].document),
    thumbnail_url: toClientUrl(rows[0].thumbnail_url),
  };
  res.json({ project });
});

/** PUT /api/projects/:id — update name/document/thumbnail (used by autosave). */
projectsRouter.put('/:id', async (req: AuthedRequest, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) {
    res.status(400).json({ error: 'Invalid project id' });
    return;
  }
  const parsed = updateSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid input' });
    return;
  }
  const { name, document, thumbnailUrl } = parsed.data;

  // Snapshot the old refs before the update so we can prune whatever the
  // new version no longer references (a replaced thumbnail).
  const [beforeRows] = await pool.query<ProjectRow[]>(
    'SELECT thumbnail_url FROM projects WHERE id = ? AND user_id = ? LIMIT 1',
    [id, req.userId],
  );
  const before = beforeRows[0];

  const newThumbFile = thumbnailUrl == null
    ? null
    : thumbnailUrl.startsWith(PUBLIC_UPLOADS + '/')
      ? thumbnailUrl.slice(PUBLIC_UPLOADS.length + 1)
      : thumbnailUrl;

  const sets: string[] = [];
  const vals: unknown[] = [];
  if (name !== undefined) { sets.push('name = ?'); vals.push(name); }
  if (document !== undefined) {
    sets.push('document = ?'); vals.push(JSON.stringify(document));
  }
  if (thumbnailUrl !== undefined) {
    sets.push('thumbnail_url = ?');
    vals.push(newThumbFile);
  }

  vals.push(id, req.userId);
  const [result] = await pool.query<ResultSetHeader>(
    `UPDATE projects SET ${sets.join(', ')} WHERE id = ? AND user_id = ?`,
    vals,
  );
  if (result.affectedRows === 0) {
    res.status(404).json({ error: 'Project not found' });
    return;
  }

  // Best-effort cleanup of a replaced thumbnail file.
  if (thumbnailUrl !== undefined && before?.thumbnail_url && before.thumbnail_url !== newThumbFile) {
    void unlink(path.join(UPLOAD_DIR, before.thumbnail_url)).catch(() => {});
  }

  res.json({ ok: true });
});

/** DELETE /api/projects/:id — remove a project and its thumbnail file. */
projectsRouter.delete('/:id', async (req: AuthedRequest, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) {
    res.status(400).json({ error: 'Invalid project id' });
    return;
  }
  const [rows] = await pool.query<ProjectRow[]>(
    'SELECT thumbnail_url FROM projects WHERE id = ? AND user_id = ? LIMIT 1',
    [id, req.userId],
  );

  const [result] = await pool.query<ResultSetHeader>(
    'DELETE FROM projects WHERE id = ? AND user_id = ?',
    [id, req.userId],
  );
  if (result.affectedRows === 0) {
    res.status(404).json({ error: 'Project not found' });
    return;
  }

  const thumb = rows[0]?.thumbnail_url;
  if (thumb) void unlink(path.join(UPLOAD_DIR, thumb)).catch(() => {});

  res.json({ ok: true });
});
