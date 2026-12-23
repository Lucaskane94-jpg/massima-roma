import { logo } from '../../lib/logo.mjs';
// Immagini 1200x675 per Google Discover e i social, disegnate al momento della pubblicazione.
import satori from 'satori'; import { Resvg } from '@resvg/resvg-js'; import fs from 'node:fs'; import path from 'node:path';
import { articoli, partite, COMP, CAT, SITO, vinta, giornoLungo, ora } from '../../lib/dati';
const font = (w) => { const d = path.resolve('node_modules/@fontsource/inter/files'); return ['latin', 'latin-ext'].map((s) => ({ name: 'Inter', weight: w, style: 'normal', data: fs.readFileSync(`${d}/inter-${s}-${w}-normal.woff`) })); };
const fonts = [...font(400), ...font(700)];
const h = (style, children) => ({ type: 'div', props: { style: { display: 'flex', ...style }, children } });
const palla = `data:image/svg+xml;base64,${Buffer.from(logo().replace('<svg ', '<svg width="512" height="512" ')).toString('base64')}`;
// Un colore per ogni tipo di pezzo, così le copertine non sono tutte uguali.
const TEMI = {
  notte: { bg: 'linear-gradient(120deg, #000 30%, #4a1d04 100%)', t: '#fff', o: '#f0b840', s: '#c9c4bd' },
  oro: { bg: 'linear-gradient(120deg, #ffd978 0%, #eda41f 100%)', t: '#160f00', o: '#6b3d00', s: '#4d3200' },
  arancio: { bg: 'linear-gradient(120deg, #e96a14 0%, #a33806 100%)', t: '#fff', o: '#ffe2a6', s: '#ffe9d6' },
  carta: { bg: 'linear-gradient(120deg, #fffaf0 0%, #f0dfbd 100%)', t: '#1d1d1f', o: '#8a4b00', s: '#5e5648' },
};
const tela = (T, figli) => h({ width: 1200, height: 675, backgroundImage: T.bg, color: T.t, fontFamily: 'Inter', flexDirection: 'column', padding: 60, justifyContent: 'space-between', position: 'relative' }, [{ type: 'img', props: { src: palla, width: 430, height: 430, style: { position: 'absolute', left: 735, top: 118 } } }, ...figli]);
const alto = (T, t) => h({ fontSize: 32, color: T.o, fontWeight: 700 }, t);
const piede = (T, t) => h({ justifyContent: 'space-between', fontSize: 28, color: T.s }, [h({}, t), h({ color: T.t, fontWeight: 700 }, 'Massima Roma')]);
const nomi = (T, p, f) => { const larga = f ? 660 : 690, z = Math.min(104, ...[p.casa, p.ospite].map((x) => Math.floor((f ? 830 : 1190) / x.breve.length))); const r = (x, k) => h({ justifyContent: 'space-between', fontSize: z, fontWeight: 700, letterSpacing: '-0.05em', lineHeight: 1.14, width: larga }, [h({}, x.breve), h({ color: T.o }, f ? String(p.punti[k]) : ' ')]); return h({ flexDirection: 'column' }, [r(p.casa, 0), r(p.ospite, 1)]); };
const gara = (p, f) => { const T = f ? (vinta(p) ? TEMI.oro : TEMI.notte) : p.comp === 'eurocup' ? TEMI.notte : TEMI.arancio; return tela(T, [alto(T, f ? `Finale, ${COMP[p.comp]}` : `${COMP[p.comp]}, ${p.giornata}ª giornata`), nomi(T, p, f), piede(T, p.confermata ? `${giornoLungo(p.data)}, ore ${ora(p.data)}` : giornoLungo(p.data))]); };
const testo = (T, t, k) => tela(T, [alto(T, k), h({ fontSize: t.length > 60 ? 58 : 70, fontWeight: 700, letterSpacing: '-0.045em', lineHeight: 1.12, width: 670 }, t), piede(T, SITO.sottotitolo)]);
export async function getStaticPaths() {
  const a = (await articoli()).filter((x) => !x.data.immagine).map((x) => ({ params: { id: x.id }, props: { a: x.data } }));
  return [{ params: { id: 'sito' }, props: {} }, ...a, ...partite.map((p) => ({ params: { id: `partita-${p.slug}` }, props: { p } }))];
}
export async function GET({ props: { a, p } }) {
  const m = p || (a?.partita && partite.find((x) => x.slug === a.partita));
  const albero = m ? gara(m, m.finita && m.verificata && (p || a.tipo === 'risultato')) : a ? testo(a.categoria === 'approfondimenti' ? TEMI.oro : TEMI.carta, a.titolo, CAT[a.categoria].nome) : testo(TEMI.notte, 'Notizie, risultati e classifica della Maxima Roma', 'Basket, Serie A ed EuroCup');
  const svg = await satori(albero, { width: 1200, height: 675, fonts });
  return new Response(new Resvg(svg).render().asPng(), { headers: { 'content-type': 'image/png' } });
}
