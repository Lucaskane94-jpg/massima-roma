import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import fs from 'node:fs';

// Su Vercel l'indirizzo segue da solo il dominio di produzione: quando colleghi il dominio non devi cambiare nulla.
const sito = JSON.parse(fs.readFileSync('./src/site.json', 'utf8'));
const site = process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : sito.url;

export default defineConfig({
  site,
  trailingSlash: 'always',
  build: { inlineStylesheets: 'always' },
  integrations: [sitemap({ filter: (p) => !p.includes('/privacy/') })],
});
