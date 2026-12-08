/**
 * Path and naming helpers shared by the content layer, the remark plugin and routes.
 * This file must not import any `astro:*` modules (it is used from astro.config.ts).
 */
import path from 'node:path';

/** Absolute path to the `content/` folder at the project root. */
export const CONTENT_DIR = path.resolve(process.cwd(), 'content');

/** Public URL prefix under which files from `content/` are served. */
export const MEDIA_URL_PREFIX = '/media';

/**
 * Turns a file or folder name into a URL-safe slug.
 * "Speranța revenirii" -> "speranta-revenirii"
 */
export function slugify(name: string): string {
  return name
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '') // strip diacritics (ă, â, î, ș, ț ...)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/** Optional ordering prefix: "01-Despre noi", "2_Cărți", "3. Contact". */
const ORDER_PREFIX = /^(\d+)\s*[-_.]\s*/;

export interface ParsedName {
  /** Sort key taken from a numeric prefix, or `Infinity` when there is none. */
  order: number;
  /** Human readable label, without the ordering prefix. */
  label: string;
  /** URL segment. */
  slug: string;
}

/**
 * Parses a folder or file name (without extension) into order, label and slug.
 * "02-Biblioteca" -> { order: 2, label: "Biblioteca", slug: "biblioteca" }
 * "cine-suntem"   -> { order: Infinity, label: "Cine suntem", slug: "cine-suntem" }
 */
export function parseName(raw: string): ParsedName {
  const match = ORDER_PREFIX.exec(raw);
  const order = match?.[1] ? Number(match[1]) : Number.POSITIVE_INFINITY;
  const rest = match ? raw.slice(match[0].length) : raw;
  const words = rest.replace(/[-_]+/g, ' ').replace(/\s+/g, ' ').trim();
  const label = words.charAt(0).toLocaleUpperCase('ro-RO') + words.slice(1);
  return { order, label, slug: slugify(rest) };
}

/** Converts a path relative to `content/` into its public media URL. */
export function mediaUrl(relativeToContent: string): string {
  const posix = relativeToContent.split(path.sep).join('/');
  return `${MEDIA_URL_PREFIX}/${posix.split('/').map(encodeURIComponent).join('/')}`;
}
