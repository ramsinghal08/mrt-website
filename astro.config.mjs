import { defineConfig } from 'astro/config';

// BASE_PATH is the folder the site is hosted in: empty for iitbmartian.github.io, "/repo-name" for a project page.
const base = process.env.BASE_PATH ?? '';
const old = { '/rover': '/rovers', '/subsystems': '/rovers', '/gallery': '/rovers', '/competitions': '/results', '/updates': '/results' };

export default defineConfig({
  site: process.env.SITE_URL ?? 'https://iitbmartian.github.io',
  base: base || '/',
  redirects: Object.fromEntries(Object.entries(old).map(([from, dest]) => [from, base + dest])),
  devToolbar: { enabled: false },
});
