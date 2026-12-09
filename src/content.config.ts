import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

/** Front matter is optional. Everything has a sensible default derived from the file path. */
const frontmatter = z.object({
  /** Overrides the title derived from the file name. */
  title: z.string().optional(),
  /** Short summary shown in the article list (default: start of the text). */
  description: z.string().optional(),
  /** Image shown in the article list, relative to the Markdown file (`media/poza.jpg`). */
  image: z.string().optional(),
  /** Set to `true` to hide the article/page without deleting it. */
  draft: z.boolean().default(false),
});

/** Keep the raw relative path (without extension) as the id; routes derive slugs from it. */
const rawId = ({ entry }: { entry: string }) => entry.replace(/\.md$/i, '');

/** content/articles/DD/MM/YYYY/<titlu-articol>.md */
const articles = defineCollection({
  loader: glob({ base: './content/articles', pattern: ['**/*.md', '!**/media/**'], generateId: rawId }),
  schema: frontmatter,
});

/** content/pages/<meniu>/<submeniu>/.../<titlu-pagina>.md */
const pages = defineCollection({
  loader: glob({ base: './content/pages', pattern: ['**/*.md', '!**/media/**'], generateId: rawId }),
  schema: frontmatter,
});

export const collections = { articles, pages };
