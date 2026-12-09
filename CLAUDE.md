# CLAUDE.md

Instructions and decisions for working on **adventpioneers.org**, collected from the project owner.
Content conventions for authors are in `README.md`; this file records the requirements and the reasons behind them.

## Working with the owner

- **If something is unclear, ask. Don't guess.** This applies to ambiguous requests too (e.g. "logo icon" with a banner-shaped file: ask where it goes).
- Keep things **simple**, but with a good design structure.
- Commit and push only when asked. The main branch is `main`; the remote is `git@github.com:xvitcoder/adventpioneers.git`.
- Never force-push over the remote; merge instead.

## What the site is

- A **religious blog** (Seventh-day Adventist pioneers) for the domain `adventpioneers.org`.
- **Articles only, no comments**, no user accounts, **no database**.
- The interface language is **Romanian** (menus, buttons, dates: `ro-RO`).
- Built with **TypeScript + Astro** as a **static site**. New content is published by adding a Markdown file and pushing to `main` (see *Deployment*).

## Content rules (owner-defined, keep them)

- **Articles:** `content/articles/DD/MM/YYYY/<article-title>.md`. The date folders are **day/month/year** (`08/12/2026` = 8 December 2026).
  - The home page shows a rolling list of articles **sorted by date (newest first), then by title**.
- **Pages:** `content/pages/<main-menu>/<sub-menu-1>/.../<sub-menu-n>/<page-title>.md`.
  - Folders become the **top menu with sub-menus** (any depth). Pages are not articles.
- **Media** (PDF books, images, audio, video) goes in a `media/` folder next to the Markdown file that references it:
  - `content/pages/.../media/<file>` or `content/articles/DD/MM/YYYY/media/<file>`
  - The Markdown references the file by relative path (`media/carte.pdf`).
- **PDFs** are shown like books: readable on the page and **downloadable**.
- **YouTube** links show a **preview** (thumbnail); the video **plays online** (embedded player loads on click).
- The owner creates content **manually** by adding Markdown files; the site must pick them up without other configuration.

## Design decisions

- **Header image:** the *Adventist Pioneer Library* banner from ellenwhiteaudio.org (`src/assets/header-pioneers.jpg`), with the text band below the portraits **cropped off**. It's a third-party image; the owner should confirm permission before launch.
- **Header:** not full screen width. It's the same width as the content column (`--container`, 72rem), with **no top spacing** and **square corners**, and is about 40% shorter than the first version.
- **Menu order:** Articole, Biblioteca, Despre noi, Contact (set by the folder number prefixes).
- **Menu:** the **same width as the header image**, items **centered horizontally** (desktop). Stays left-aligned as a vertical list on mobile.
- **Content column** (`--c-content-bg`) is a **slightly darker tone** than the page around it. The owner asked to make it lighter twice; keep it subtle (currently `#f7f3ea` on `#faf7f0`).
- **Article preview list** is wider than the reading column (`--list`, 56rem). Single articles/pages keep the narrower reading width (`--reading`).
- **Article list rows have an image** on the left (stacked on top on mobile). **Rows, not columns** (the owner explicitly rejected a column/grid layout). The image comes from front matter `image:`, else the first image in the text, else the site logo. Thumbnails are optimized by `astro:assets` (WebP, 320/640 px).
- **Logo / browser-tab icon:** `src/assets/logo-advent-pioneers.png` (globe with three angels), used for `public/favicon.ico`, `favicon-32.png` and `apple-touch-icon.png`.
- Palette: navy, parchment, muted gold. Serif fonts for text.

## Articles imported from Advent Messenger

- The current articles are **Romanian translations** of posts from **https://adventmessenger.org/**; the owner says they **have permission**.
- Each translated article ends with a source line: `Sursa: Advent Messenger, traducere din limba engleză. Articolul original: <link>`.
- Use the original publish date for the folder, the WordPress featured image as `image:`, and keep the original media file names in `media/`.
- Ellen G. White book titles use the Romanian names (*Tragedia veacurilor*, *Solii alese*, *Mărturii pentru comunitate*, *Evenimentele ultimelor zile*), with English edition page numbers marked `(ed. engleză)`. Bible quotes use the Cornilescu wording.

## Biblioteca → Video (YouTube channel)

- Content comes from the owner's channel **https://www.youtube.com/@AdventPioneers/playlists**.
- **One page per playlist**, named after the playlist, in `content/pages/01-Biblioteca/02-Video/`, in channel order.
- Each video is shown **with a preview, playing online**, plus its title, publish date, length and description.
- **Do not include Russian-language playlists or videos.** Check the real video title and description, not just the playlist listing: YouTube can auto-translate titles in listings.
- **Fetch metadata only** (title, description, dates). **Never download the videos.** Use `yt-dlp --flat-playlist` / `--skip-download`.
- Many descriptions link to slide PDFs on the old WordPress site (`adventpioneers.org/wp-content/...`), which currently return 404.

## Deployment (GitHub Pages)

- **Live site:** https://adventpioneers.org (HTTPS enforced). Repository: https://github.com/xvitcoder/adventpioneers
- **Every push to `main` deploys automatically** via `.github/workflows/deploy.yml` (`withastro/action` builds, `actions/deploy-pages` publishes). It can also be started manually (`workflow_dispatch`, or `gh run rerun <id>`). Takes about a minute.
- Pages source is **GitHub Actions** (Settings → Pages), not a branch.
- **Custom domain:** set by `public/CNAME` (`adventpioneers.org`). Don't remove it; without it the site would move to `xvitcoder.github.io/adventpioneers/`, where links break because the site is built for the domain root (`site` in `astro.config.ts`). `https://xvitcoder.github.io/adventpioneers/` redirects to the domain.
- **DNS** (registrar's nameservers `ns27/ns28.domaincontrol.com`, GoDaddy):
  - Four `A` records for `@`: `185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153`
  - `CNAME` `www` → `xvitcoder.github.io` (GitHub redirects `www` to the bare domain)
  - The old host `92.205.4.253` was removed. Leave `MX` (email) records alone when editing DNS.
- **HTTPS certificate:** Let's Encrypt, issued and renewed automatically by GitHub, covers `adventpioneers.org` and `www`. If it ever stops working, clear and re-save the custom domain in Settings → Pages to make GitHub retry.
- Check status: `gh run list`, `gh api repos/xvitcoder/adventpioneers/pages`, `dig +short adventpioneers.org`.

## Technical notes

- **Astro 7** uses the Sätteri Markdown processor by default. This project uses `unified()` from `@astrojs/markdown-remark` (in `astro.config.ts`) so the custom remark plugin `src/lib/remark-media.ts` runs (media URL rewriting, PDF/YouTube/audio embeds).
- `npm run dev` runs as a **background daemon** in Astro 7: `npx astro dev status | logs | stop`.
- After changing `remark-media.ts` or the Astro config, rendered Markdown is cached. Run `npx astro dev stop && rm -rf node_modules/.astro && npm run dev`.
- `npm run build` runs `astro check` first. Keep it at **0 errors, 0 warnings**.
- Key files: `src/lib/content.ts` (folders → articles, pages, menu), `src/lib/site.ts` (site name, texts, articles per page), `src/styles/global.css` (all styling).
