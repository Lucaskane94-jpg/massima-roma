import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const articoli = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/articoli' }),
  schema: z.object({
    titolo: z.string(),
    titoloSeo: z.string().nullish(),
    sommario: z.string(),
    categoria: z.enum(['serie-a', 'eurocup', 'approfondimenti', 'analisi', 'mercato', 'club', 'tifosi']),
    tipo: z.string().nullish(),
    data: z.coerce.date(),
    aggiornato: z.coerce.date().nullish(),
    partita: z.string().nullish(),
    immagine: z.string().nullish(),
    immagineCredito: z.string().nullish(),
    grafico: z.array(z.object({ voce: z.string(), valore: z.number() })).nullish(),
    graficoDidascalia: z.string().nullish(),
    fonti: z.array(z.object({ nome: z.string(), link: z.string() })).nullish(),
    bozza: z.boolean().default(false),
    automatico: z.boolean().default(false),
    impronta: z.string().nullish(),
  }),
});
export const collections = { articoli };
