import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import fs from 'node:fs';

// Su Vercel l'indirizzo segue da solo il dominio di produzione: quando colleghi il dominio non devi cambiare nulla.
const sito = JSON.parse(fs.readFileSync('./src/site.json', 'utf8'));
const site = process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : sito.url;

// La mappa contiene solo pagine da indicizzare, con la data vera dell'ultima modifica.
const st = JSON.parse(fs.readFileSync('./src/data/stagione.json', 'utf8'));
const fuori = ['/privacy/', ...st.partite.filter((p) => !p.confermata).map((p) => `/partite/${p.slug}/`)];
const ultima = st.partite.filter((p) => p.finita).at(-1)?.data;
const date = fs.readdirSync('./src/content/articoli').filter((f) => f.endsWith('.md')).map((f) => { const t = fs.readFileSync(`./src/content/articoli/${f}`, 'utf8'); const g = (k) => t.match(new RegExp(`^${k}: *["']?([^"'\\n]+)`, 'm'))?.[1]; return [f.slice(0, -3).toLowerCase(), new Date(g('aggiornato') || g('data')).toISOString()]; });

export default defineConfig({
  site,
  trailingSlash: 'always',
  build: { inlineStylesheets: 'always' },
  integrations: [sitemap({ filter: (p) => !fuori.some((x) => p.includes(x)), serialize(v) { const d = date.find(([k]) => v.url.includes(`/articoli/${k}/`))?.[1] || ultima; return { ...v, lastmod: d }; } })],
});
