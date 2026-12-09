/**
 * Content layer: turns the Markdown files in content/ into articles, pages and the menu tree.
 * All structure comes from the folder layout; no database involved.
 */
import path from 'node:path';
import type { ImageMetadata } from 'astro';
import { getCollection, type CollectionEntry } from 'astro:content';
import { parseName } from './paths.ts';
import siteLogo from '../assets/logo-advent-pioneers.png';

/** First URL segments used by the site itself; page folders can't use them. */
const RESERVED_SEGMENTS = new Set(['articole', 'pagina', 'media', '404']);

/** Drafts are visible while running `npm run dev`, hidden in the built site. */
const isVisible = (e: { data: { draft: boolean } }) => import.meta.env.DEV || !e.data.draft;

const byOrderThenLabel = (a: { order: number; label: string }, b: { order: number; label: string }) =>
  a.order - b.order || a.label.localeCompare(b.label, 'ro');

// ---------------------------------------------------------------------------
// Articles
// ---------------------------------------------------------------------------

export interface Article {
  entry: CollectionEntry<'articles'>;
  title: string;
  date: Date;
  url: string;
  excerpt: string;
  /** Image for the article list: front matter `image`, else the first image in the text, else the site logo. */
  image: ImageMetadata;
  /** True when `image` is the site logo fallback. */
  imageIsFallback: boolean;
  params: { year: string; month: string; day: string; slug: string };
}

/** Every image in content/articles, so list thumbnails can be optimized by astro:assets. */
const articleImages = import.meta.glob<ImageMetadata>(
  '/content/articles/**/*.{png,jpg,jpeg,webp,gif,avif,PNG,JPG,JPEG,WEBP,GIF,AVIF}',
  { eager: true, import: 'default' },
);

/** First local image referenced in the Markdown body (`![...](media/x.jpg)`). */
function firstBodyImage(markdown: string): string | undefined {
  for (const m of markdown.matchAll(/!\[[^\]]*\]\(\s*<?([^)\s>]+)>?[^)]*\)/g)) {
    const src = m[1]!;
    if (!/^([a-z]+:|\/\/|\/)/i.test(src)) return src;
  }
  return undefined;
}

function articleImage(entry: CollectionEntry<'articles'>, where: string): Pick<Article, 'image' | 'imageIsFallback'> {
  const dir = path.posix.dirname(`/content/articles/${entry.id}`);
  const fromFrontmatter = entry.data.image;
  const rel = fromFrontmatter ?? firstBodyImage(entry.body ?? '');
  if (rel) {
    const key = path.posix.normalize(path.posix.join(dir, decodeURI(rel)));
    const image = articleImages[key];
    if (image) return { image, imageIsFallback: false };
    if (fromFrontmatter) throw new Error(`${where}: imaginea "${rel}" din câmpul image nu a fost găsită`);
  }
  return { image: siteLogo, imageIsFallback: true };
}

/** Builds a short plain-text summary from the start of the Markdown body. */
function makeExcerpt(markdown: string, max = 240): string {
  const paragraphs = markdown
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter((p) => p && !/^(#|!\[|>|```|<|\||-{3,})/.test(p)) // skip headings, images, quotes, code, html, tables
    .filter((p) => !/^(\[[^\]]*\]\([^)]*\)|https?:\/\/\S+)$/.test(p)); // skip stand-alone links (embeds)
  const text = (paragraphs[0] ?? '')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1') // links -> text
    .replace(/[*_`~]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (text.length <= max) return text;
  return `${text.slice(0, text.lastIndexOf(' ', max)).replace(/[,;:.!?]$/, '')}…`;
}

function toArticle(entry: CollectionEntry<'articles'>): Article {
  const parts = entry.id.split('/');
  const [dd, mm, yyyy, file] = parts;
  const where = `content/articles/${entry.id}.md`;
  if (parts.length !== 4 || !dd || !mm || !yyyy || !file) {
    throw new Error(`${where}: articolele trebuie să fie în content/articles/ZZ/LL/AAAA/<titlu>.md`);
  }
  const day = Number(dd);
  const month = Number(mm);
  const year = Number(yyyy);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (
    !/^\d{1,2}$/.test(dd) || !/^\d{1,2}$/.test(mm) || !/^\d{4}$/.test(yyyy) ||
    date.getUTCDate() !== day || date.getUTCMonth() !== month - 1
  ) {
    throw new Error(`${where}: data "${dd}/${mm}/${yyyy}" nu este validă (format ZZ/LL/AAAA)`);
  }

  const name = parseName(file);
  const params = {
    year: yyyy,
    month: String(month).padStart(2, '0'),
    day: String(day).padStart(2, '0'),
    slug: name.slug,
  };
  return {
    entry,
    title: entry.data.title ?? name.label,
    date,
    url: `/articole/${params.year}/${params.month}/${params.day}/${params.slug}/`,
    excerpt: entry.data.description ?? makeExcerpt(entry.body ?? ''),
    ...articleImage(entry, where),
    params,
  };
}

/** Caches results during a build; in dev mode content is re-read so new files show up instantly. */
function cached<T>(load: () => Promise<T>): () => Promise<T> {
  let value: Promise<T> | undefined;
  return () => (import.meta.env.DEV ? load() : (value ??= load()));
}

/** All published articles, newest first; same-day articles sorted by title. */
export const getArticles = cached(async (): Promise<Article[]> => {
  const entries = await getCollection('articles', isVisible);
  const articles = entries.map(toArticle);
  articles.sort((a, b) => b.date.getTime() - a.date.getTime() || a.title.localeCompare(b.title, 'ro'));

  const seen = new Map<string, string>();
  for (const a of articles) {
    const other = seen.get(a.url);
    if (other) throw new Error(`Două articole au aceeași adresă ${a.url}: ${other} și ${a.entry.id}`);
    seen.set(a.url, a.entry.id);
  }
  return articles;
});

// ---------------------------------------------------------------------------
// Pages & menu
// ---------------------------------------------------------------------------

export interface Crumb {
  label: string;
  url: string;
}

export interface MenuNode {
  label: string;
  url: string;
  order: number;
  /** Sub-menu items (empty for a plain page). */
  children: MenuNode[];
  /** The Markdown page shown at `url` (a folder's `index.md`, or the page itself). */
  entry?: CollectionEntry<'pages'>;
  /** True when this node is a folder (menu with sub-menu). */
  isFolder: boolean;
  crumbs: Crumb[];
}

export interface SiteStructure {
  /** Top-level menu items. */
  menu: MenuNode[];
  /** Every page / folder that gets its own URL. */
  nodes: MenuNode[];
}

export const getSiteStructure = cached(async (): Promise<SiteStructure> => {
  const entries = await getCollection('pages', isVisible);
  const root: MenuNode = { label: '', url: '/', order: 0, children: [], isFolder: true, crumbs: [] };
  const folders = new Map<string, MenuNode>([['', root]]);

  const folderNode = (rawPath: string[]): MenuNode => {
    const key = rawPath.join('/');
    const existing = folders.get(key);
    if (existing) return existing;
    const parent = folderNode(rawPath.slice(0, -1));
    const name = parseName(rawPath.at(-1)!);
    const node: MenuNode = {
      label: name.label,
      url: `${parent.url}${name.slug}/`,
      order: name.order,
      children: [],
      isFolder: true,
      crumbs: [...parent.crumbs, { label: name.label, url: `${parent.url}${name.slug}/` }],
    };
    parent.children.push(node);
    folders.set(key, node);
    return node;
  };

  for (const entry of entries) {
    const parts = entry.id.split('/');
    const file = parts.pop()!;
    if (file.toLowerCase() === 'index') {
      if (parts.length === 0) {
        throw new Error('content/pages/index.md nu este permis: prima pagină este lista de articole.');
      }
      folderNode(parts).entry = entry;
      continue;
    }
    const parent = folderNode(parts);
    const name = parseName(file);
    const url = `${parent.url}${name.slug}/`;
    parent.children.push({
      label: entry.data.title ?? name.label,
      url,
      order: name.order,
      children: [],
      entry,
      isFolder: false,
      crumbs: [...parent.crumbs, { label: entry.data.title ?? name.label, url }],
    });
  }

  const nodes: MenuNode[] = [];
  const seen = new Map<string, MenuNode>();
  const walk = (node: MenuNode) => {
    node.children.sort(byOrderThenLabel);
    for (const child of node.children) {
      const first = child.url.split('/')[1]!;
      if (RESERVED_SEGMENTS.has(first)) {
        throw new Error(`content/pages: numele "${child.label}" (${child.url}) este rezervat de site. Alegeți alt nume.`);
      }
      const clash = seen.get(child.url);
      if (clash) throw new Error(`content/pages: "${clash.label}" și "${child.label}" au aceeași adresă ${child.url}`);
      seen.set(child.url, child);
      nodes.push(child);
      walk(child);
    }
  };
  walk(root);
  return { menu: root.children, nodes };
});

/** Title for a page/folder node: front matter title of its Markdown, else the menu label. */
export const nodeTitle = (node: MenuNode): string => node.entry?.data.title ?? node.label;
