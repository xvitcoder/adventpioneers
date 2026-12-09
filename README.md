# adventpioneers.org

A static blog built with [Astro](https://astro.build) and TypeScript. There is no database: every article and page is a Markdown file in `content/`.

## Commands

```sh
npm install        # once
npm run dev        # local preview at http://localhost:4321; new files appear on refresh
npm run build      # type-check and build the static site into dist/
npm run preview    # serve the built dist/ folder locally
```

Requires Node.js 22.23+.

## Adding an article

Create a Markdown file in `content/articles/DD/MM/YYYY/` (day/month/year):

```
content/articles/08/12/2026/speranta-binecuvantata.md
content/articles/08/12/2026/media/brosura.pdf        <- optional media for that day
```

- Articles are listed newest first. Articles from the same day are sorted by title.
- The URL is `/articole/2026/12/08/speranta-binecuvantata/`.
- An invalid date or a misplaced file stops the build with a clear error message.

## Adding a page

Create a Markdown file anywhere under `content/pages/`. Folders become menus and sub-menus (any depth):

```
content/pages/
├── 01-Biblioteca/
│   ├── 01-Cărți/
│   │   ├── 01-Istoria pionierilor.md
│   │   ├── media/istoria-pionierilor.pdf
│   │   └── 02-Studii biblice/
│   │       └── Sabatul în Scriptură.md
│   └── 02-Video/01-Adevărul Prezent.md
├── 02-Despre noi/
│   ├── index.md                 <- optional intro text for the "Despre noi" page
│   ├── 01-Cine suntem.md
│   └── 02-Crezul nostru.md
└── 03-Contact.md                <- top-level menu item without a sub-menu
```

- **Order:** an optional number prefix (`01-`, `2_`, `3.`) sets the menu order and is not displayed. Items without a number come after numbered ones, in alphabetical order.
- **Labels:** taken from the folder or file name (`Cine suntem`), or from the front matter `title`.
- **URLs:** generated without diacritics, e.g. `/biblioteca/carti/istoria-pionierilor/`.
- Every folder gets its own page listing its contents, plus the text of its `index.md` if there is one.
- `articole`, `pagina` and `media` are reserved and can't be used as top-level folder names.

## Front matter (optional)

```yaml
---
title: Speranța binecuvântată       # default: from the file name
description: Short summary          # default: first paragraph (articles)
image: media/poza.jpg               # article list image; default: first image in the text, else the site logo
draft: true                         # hidden on the live site, visible in `npm run dev`
---
```

## Media, PDF books and YouTube

Put files in a `media/` folder next to the Markdown file and link to them with a relative path:

| You write (on its own line)                          | The site shows                                  |
| ---------------------------------------------------- | ----------------------------------------------- |
| `[Istoria pionierilor](media/carte.pdf)`             | Book viewer with **Citește** and **Descarcă PDF** buttons |
| `https://www.youtube.com/watch?v=ID` or `[Title](https://youtu.be/ID)` | Video preview; the player loads on click |
| `[Predica](media/predica.mp3)` / `.mp4`              | Audio / video player                            |
| `![Description](media/foto.jpg)`                     | Image                                           |

A link inside a sentence stays a normal link (useful as a plain download link).

Tip: use simple file names for media (`istoria-pionierilor.pdf`): lowercase, no spaces or diacritics.

## Where to change things

| What                                      | File                         |
| ----------------------------------------- | ---------------------------- |
| Site name, tagline, articles per page     | `src/lib/site.ts`            |
| Colors, fonts, layout                     | `src/styles/global.css`      |
| Header image                              | `src/assets/header-pioneers.jpg` |
| Folder → article/page/menu logic          | `src/lib/content.ts`         |
| PDF / YouTube / audio embeds              | `src/lib/remark-media.ts`    |

## Deploying

The site is hosted on **GitHub Pages** at <https://adventpioneers.org>.

**To publish**, commit and push to `main`:

```sh
git add content/
git commit -m "Add article: ..."
git push
```

The workflow `.github/workflows/deploy.yml` builds and publishes the site in about a minute. Progress is shown under the repository's **Actions** tab. If the build fails (e.g. an invalid date folder), the live site stays unchanged; fix the error and push again. Run `npm run build` locally first to catch errors before pushing.

Setup, for reference:

- **Settings → Pages:** source *GitHub Actions*, custom domain `adventpioneers.org`, *Enforce HTTPS* on.
- **Custom domain** is kept in `public/CNAME`; don't delete it.
- **DNS:** four `A` records for `@` (`185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153`) and a `CNAME` for `www` → `xvitcoder.github.io`.
- **HTTPS certificate** (Let's Encrypt) is issued and renewed by GitHub automatically.

`npm run build` produces a plain static site in `dist/`, so it can also be moved to any other static host.

## Credits

Header image: cropped from the *Adventist Pioneer Library* banner on [ellenwhiteaudio.org](https://ellenwhiteaudio.org/ebooks-of-the-pioneers/).
