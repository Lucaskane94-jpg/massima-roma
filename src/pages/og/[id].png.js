// Immagini 1200x675 per Google Discover e i social, disegnate al momento della pubblicazione.
import satori from 'satori'; import { Resvg } from '@resvg/resvg-js'; import fs from 'node:fs'; import path from 'node:path';
import { articoli, partite, COMP, CAT, giornoLungo, ora } from '../../lib/dati';
const font = (w) => { const d = path.resolve('node_modules/@fontsource/inter/files'); return ['latin', 'latin-ext'].map((s) => ({ name: 'Inter', weight: w, style: 'normal', data: fs.readFileSync(`${d}/inter-${s}-${w}-normal.woff`) })); };
const fonts = [...font(400), ...font(700)];
const h = (style, children) => ({ type: 'div', props: { style: { display: 'flex', ...style }, children } });
const arco = { type: 'svg', props: { width: 1200, height: 675, viewBox: '0 0 1200 675', style: { position: 'absolute', left: 0, top: 0 }, children: { type: 'path', props: { d: 'M90 675V560a510 440 0 0 1 1020 0v115M430 675V400h340v275M480 400a120 120 0 0 1 240 0', fill: 'none', stroke: '#3d2b07', 'stroke-width': 3 } } } };
const tela = (figli) => h({ width: 1200, height: 675, background: '#000', color: '#f5f5f7', fontFamily: 'Inter', flexDirection: 'column', padding: 64, justifyContent: 'space-between', position: 'relative' }, [arco, ...figli]);
const alto = (t) => h({ fontSize: 30, color: '#f0b840', fontWeight: 700 }, t);
const piede = (t) => h({ justifyContent: 'space-between', fontSize: 28, color: '#a1a1a6' }, [h({}, t), h({ color: '#f5f5f7', fontWeight: 700 }, 'Massima Roma')]);
const nomi = (p, f) => { const s = (n) => Math.min(112, Math.floor(1500 / n.length)); const z = Math.min(s(p.casa.breve), s(p.ospite.breve)); const r = (x, k) => h({ justifyContent: 'space-between', fontSize: z, fontWeight: 700, letterSpacing: '-0.05em', lineHeight: 1.12, width: '100%' }, [h({}, x.breve), h({ color: f ? '#f0b840' : '#000' }, f ? String(p.punti[k]) : ' ')]); return h({ flexDirection: 'column', width: '100%' }, [r(p.casa, 0), r(p.ospite, 1)]); };
const gara = (p, f) => tela([alto(f ? `Finale, ${COMP[p.comp]}` : `${COMP[p.comp]}, ${p.giornata}ª giornata`), nomi(p, f), piede(p.confermata ? `${giornoLungo(p.data)}, ore ${ora(p.data)}` : giornoLungo(p.data))]);
const testo = (t, k) => tela([alto(k), h({ fontSize: t.length > 70 ? 62 : 80, fontWeight: 700, letterSpacing: '-0.045em', lineHeight: 1.1, width: 1040 }, t), piede('Il sito dei tifosi della Maxima Roma')]);
export async function getStaticPaths() {
  const a = (await articoli()).filter((x) => !x.data.immagine).map((x) => ({ params: { id: x.id }, props: { a: x.data } }));
  return [{ params: { id: 'sito' }, props: {} }, ...a, ...partite.map((p) => ({ params: { id: `partita-${p.slug}` }, props: { p } }))];
}
export async function GET({ props: { a, p } }) {
  const m = p || (a?.partita && partite.find((x) => x.slug === a.partita));
  const albero = m ? gara(m, m.finita && m.verificata && (p || a.tipo === 'risultato')) : a ? testo(a.titolo, CAT[a.categoria].nome) : testo('Notizie, risultati e classifica della Maxima Roma', 'Basket, Serie A ed EuroCup');
  const svg = await satori(albero, { width: 1200, height: 675, fonts });
  return new Response(new Resvg(svg).render().asPng(), { headers: { 'content-type': 'image/png' } });
}
