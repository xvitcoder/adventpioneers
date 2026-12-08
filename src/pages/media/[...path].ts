/**
 * Serves the files from every `media/` folder inside content/ at /media/<path-in-content>.
 * At build time each file is copied into the static site; in dev mode it is read on request.
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import type { APIRoute, GetStaticPaths } from 'astro';
import { CONTENT_DIR } from '../../lib/paths';

const MIME: Record<string, string> = {
  '.pdf': 'application/pdf',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.mp3': 'audio/mpeg',
  '.m4a': 'audio/mp4',
  '.ogg': 'audio/ogg',
  '.wav': 'audio/wav',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
};

async function listMediaFiles(): Promise<string[]> {
  const entries = await fs.readdir(CONTENT_DIR, { recursive: true, withFileTypes: true });
  return entries
    .filter((e) => e.isFile() && !e.name.startsWith('.'))
    .map((e) => path.relative(CONTENT_DIR, path.join(e.parentPath, e.name)))
    .filter((rel) => rel.split(path.sep).slice(0, -1).includes('media'))
    .map((rel) => rel.split(path.sep).join('/'));
}

export const getStaticPaths = (async () => {
  const files = await listMediaFiles();
  return files.map((file) => ({ params: { path: file } }));
}) satisfies GetStaticPaths;

export const GET: APIRoute = async ({ params }) => {
  const file = path.join(CONTENT_DIR, params.path ?? '');
  const body = await fs.readFile(file);
  const type = MIME[path.extname(file).toLowerCase()] ?? 'application/octet-stream';
  return new Response(body, { headers: { 'Content-Type': type } });
};
