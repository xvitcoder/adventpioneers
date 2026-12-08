/** Site-wide settings. Edit these to change names, texts and list size. */
export const SITE = {
  name: 'Advent Pioneers',
  tagline: 'Pe urmele pionierilor adventiști',
  description: 'Articole, cărți și materiale despre credința și istoria pionierilor adventiști de ziua a șaptea.',
  lang: 'ro',
  locale: 'ro-RO',
  /** Number of articles per page in the article list. */
  articlesPerPage: 10,
  headerImageCredit:
    'Fotografie: pionieri adventiști (1915), R. H. Terrell — domeniu public, prin Wikimedia Commons.',
} as const;

const dateFormat = new Intl.DateTimeFormat(SITE.locale, {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
});

export const formatDate = (d: Date): string => dateFormat.format(d);
export const isoDate = (d: Date): string => d.toISOString().slice(0, 10);
