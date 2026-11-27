// Short-lived GLB hosting for Android's Scene Viewer, which only opens models from an https URL (not from a blob).
import { randomUUID } from 'node:crypto';
import express, { Router } from 'express';

const TTL = 15 * 60_000, MAX_FILES = 50;
const files = new Map<string, { buf: Buffer; at: number }>(); // shortcut: in-memory, one server instance; use object storage if this scales out

export const arRoutes = Router();

arRoutes.post('/ar', express.raw({ type: 'model/gltf-binary', limit: '25mb' }), (req, res) => {
  const buf = req.body;
  if (!Buffer.isBuffer(buf) || buf.length < 20 || buf.toString('ascii', 0, 4) !== 'glTF') return void res.status(400).json({ error: 'קובץ מודל לא תקין' });
  const now = Date.now();
  for (const [k, v] of files) if (now - v.at > TTL) files.delete(k);
  while (files.size >= MAX_FILES) files.delete(files.keys().next().value!);
  const id = randomUUID();
  files.set(id, { buf, at: now });
  res.json({ id });
});

arRoutes.get('/ar/:id.glb', (req, res) => {
  const f = files.get(req.params.id);
  if (!f) return void res.status(404).end();
  res.type('model/gltf-binary').set('Cache-Control', 'private, max-age=900').send(f.buf);
});
