/**
 * Remark plugin that makes media in Markdown "just work":
 *
 * 1. Relative links/images (e.g. `media/carte.pdf`) are resolved against the
 *    Markdown file's folder and rewritten to their public URL under /media/.
 * 2. A paragraph that contains nothing but a single link becomes an embed:
 *      - PDF         -> book viewer with "Citește" / "Descarcă" buttons
 *      - YouTube     -> video preview (thumbnail, plays on click)
 *      - audio/video -> native HTML5 player
 *    Links inside normal text stay normal links.
 */
import fs from 'node:fs';
import path from 'node:path';
import type { Link, Paragraph, PhrasingContent, Root, RootContent, Text } from 'mdast';
import { visit, SKIP } from 'unist-util-visit';
import type { VFile } from 'vfile';
import { CONTENT_DIR, mediaUrl } from './paths.ts';

const AUDIO_EXT = new Set(['.mp3', '.ogg', '.m4a', '.wav']);
const VIDEO_EXT = new Set(['.mp4', '.webm']);

function isRelative(url: string): boolean {
  return !/^([a-z][a-z0-9+.-]*:|\/|#)/i.test(url);
}

/** Resolves a relative URL from a Markdown file to a /media/ URL, if the file exists. */
function resolveMedia(url: string, mdFile: string): string | undefined {
  const [pathPart = ''] = url.split(/[?#]/);
  const absolute = path.resolve(path.dirname(mdFile), decodeURIComponent(pathPart));
  const relative = path.relative(CONTENT_DIR, absolute);
  if (relative.startsWith('..') || path.isAbsolute(relative)) return undefined;
  if (!fs.existsSync(absolute) || !fs.statSync(absolute).isFile()) return undefined;
  return mediaUrl(relative);
}

export function youtubeId(url: string): string | undefined {
  try {
    const u = new URL(url);
    const host = u.hostname.replace(/^www\.|^m\./, '');
    let id: string | null | undefined;
    if (host === 'youtu.be') id = u.pathname.slice(1);
    else if (host === 'youtube.com' || host === 'youtube-nocookie.com') {
      if (u.pathname === '/watch') id = u.searchParams.get('v');
      else id = /^\/(?:embed|shorts|live)\/([^/]+)/.exec(u.pathname)?.[1];
    }
    return id && /^[\w-]{11}$/.test(id) ? id : undefined;
  } catch {
    return undefined;
  }
}

const escapeHtml = (s: string): string =>
  s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

function textOf(nodes: PhrasingContent[]): string {
  let out = '';
  for (const n of nodes) {
    if (n.type === 'text' || n.type === 'inlineCode') out += n.value;
    else if ('children' in n) out += textOf(n.children as PhrasingContent[]);
  }
  return out.trim();
}

function fileName(url: string): string {
  const last = url.split(/[?#]/)[0]!.split('/').pop() ?? '';
  return decodeURIComponent(last);
}

function pdfEmbed(url: string, title: string): string {
  const t = escapeHtml(title);
  const u = escapeHtml(url);
  return `<figure class="embed-pdf">
  <figcaption>
    <span class="embed-pdf__icon" aria-hidden="true">📖</span>
    <span class="embed-pdf__title">${t}</span>
    <span class="embed-pdf__actions">
      <a class="btn" href="${u}" target="_blank" rel="noopener">Citește</a>
      <a class="btn btn--primary" href="${u}" download>Descarcă PDF</a>
    </span>
  </figcaption>
  <iframe class="embed-pdf__frame" src="${u}#view=FitH" title="${t}" loading="lazy"></iframe>
</figure>`;
}

/** `title` is shown as a caption; a bare URL (no title) gets no caption. */
function youtubeEmbed(id: string, title: string | undefined): string {
  const t = escapeHtml(title ?? 'Video YouTube');
  return `<figure class="embed-video">
  <a class="yt-preview" href="https://www.youtube.com/watch?v=${id}" data-youtube-id="${id}" target="_blank" rel="noopener" aria-label="Redă video: ${t}">
    <img src="https://i.ytimg.com/vi/${id}/hqdefault.jpg" alt="" loading="lazy" width="480" height="360">
    <span class="yt-preview__play" aria-hidden="true"></span>
  </a>
  ${title ? `<figcaption>${t}</figcaption>` : ''}
</figure>`;
}

function audioEmbed(url: string, title: string): string {
  return `<figure class="embed-audio"><audio controls preload="none" src="${escapeHtml(url)}"></audio><figcaption>${escapeHtml(title)}</figcaption></figure>`;
}

function videoEmbed(url: string, title: string): string {
  return `<figure class="embed-video"><video controls preload="metadata" src="${escapeHtml(url)}"></video><figcaption>${escapeHtml(title)}</figcaption></figure>`;
}

/** Returns the single link of a paragraph like `[text](url)` or a bare URL, or undefined. */
function soleLink(p: Paragraph): Link | undefined {
  const meaningful = p.children.filter((c) => !(c.type === 'text' && (c as Text).value.trim() === ''));
  return meaningful.length === 1 && meaningful[0]!.type === 'link' ? meaningful[0] : undefined;
}

function embedFor(link: Link): string | undefined {
  const label = textOf(link.children);
  const isBareUrl = label === link.url || label === '';
  const title = (isBareUrl ? link.title : label) || fileName(link.url);

  const ytId = youtubeId(link.url);
  if (ytId) return youtubeEmbed(ytId, isBareUrl ? (link.title ?? undefined) : label);

  if (!link.url.startsWith('/media/')) return undefined;
  const ext = path.extname(link.url.split(/[?#]/)[0]!).toLowerCase();
  if (ext === '.pdf') return pdfEmbed(link.url, title);
  if (AUDIO_EXT.has(ext)) return audioEmbed(link.url, title);
  if (VIDEO_EXT.has(ext)) return videoEmbed(link.url, title);
  return undefined;
}

export function remarkMedia() {
  return (tree: Root, file: VFile) => {
    const mdFile = file.path;

    // 1. Rewrite relative media URLs.
    if (mdFile) {
      visit(tree, (node) => {
        if ((node.type === 'link' || node.type === 'image') && isRelative(node.url)) {
          const resolved = resolveMedia(node.url, mdFile);
          if (resolved) node.url = resolved;
          else if (node.type === 'image' || /^\.?\/?media\//.test(node.url)) {
            file.message(`Fișier media inexistent: "${node.url}"`, node);
          }
        }
      });
    }

    // 2. Turn stand-alone links into embeds.
    visit(tree, 'paragraph', (node: Paragraph, index, parent) => {
      if (!parent || index === undefined) return;
      const link = soleLink(node);
      const html = link && embedFor(link);
      if (!html) return;
      parent.children[index] = { type: 'html', value: html } as RootContent;
      return SKIP;
    });
  };
}
