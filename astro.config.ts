import { defineConfig } from 'astro/config';
import { unified } from '@astrojs/markdown-remark';
import { remarkMedia } from './src/lib/remark-media.ts';

export default defineConfig({
  site: 'https://adventpioneers.org',
  trailingSlash: 'ignore',
  markdown: {
    // Remark pipeline so our media plugin (PDF / YouTube / audio embeds) can run.
    processor: unified({ remarkPlugins: [remarkMedia] }),
  },
});
