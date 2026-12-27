// Grafiche verticali 1080x1350 per Instagram, fatte solo con i dati ufficiali.
import satori from 'satori'; import { Resvg } from '@resvg/resvg-js'; import fs from 'node:fs'; import path from 'node:path';
import { grafiche } from '../../lib/social'; import { logo } from '../../lib/logo.mjs'; import { COMP, vinta, giornoLungo, ora } from '../../lib/dati';
const file = (fam, w) => ['latin', 'latin-ext'].map((s) => fs.readFileSync(path.resolve(`node_modules/@fontsource/${fam}/files/${fam}-${s}-${w}-normal.woff`)));
const fonts = [['Caslon', 'libre-caslon-condensed', 600], ['Franklin', 'libre-franklin', 500]].flatMap(([n, fam, w]) => file(fam, w).map((data, k) => ({ name: k ? `${n}Est` : n, weight: w, style: 'normal', data })));  // il secondo file ha le lettere come Š
const h = (style, children) => ({ type: 'div', props: { style: { display: 'flex', ...style }, children } });
const marchio = `data:image/svg+xml;base64,${Buffer.from(logo({ id: 's' })).toString('base64')}`;
const C = { porpora: ['#8a1c2c', '#fff', '#f0b429'], oro: ['#f0b429', '#121212', '#8a1c2c'], nero: ['#1d1d1d', '#fff', '#f0b429'], legno: ['#d8702a', '#121212', '#fff'] };
export const getStaticPaths = () => grafiche.map((g) => ({ params: { id: g.id }, props: { g } }));
export async function GET({ props: { g } }) {
  const p = g.p, dopo = g.tipo === 'dopo', [bg, t, a] = C[dopo ? (vinta(p) ? 'porpora' : 'nero') : p.comp === 'eurocup' ? 'oro' : 'legno'];
  const largo = dopo ? 1250 : 1700, z = Math.min(dopo ? 118 : 168, ...[p.casa, p.ospite].map((x) => Math.floor(largo / x.breve.length)));
  const riga = (x, k) => h({ width: 960, justifyContent: 'space-between', alignItems: 'baseline', fontFamily: 'Caslon, CaslonEst', lineHeight: 1.12 }, [h({ fontSize: z, whiteSpace: 'nowrap' }, x.breve), ...(dopo ? [h({ fontSize: 190, lineHeight: 1.08, color: p.punti[k] > p.punti[1 - k] ? a : t }, String(p.punti[k]))] : [])]);
  const x = h({ width: 1080, height: 1350, boxSizing: 'border-box', background: bg, color: t, fontFamily: 'Franklin, FranklinEst', flexDirection: 'column', justifyContent: 'space-between', padding: 60 }, [
    h({ fontSize: 36 }, `${dopo ? 'Risultato finale, ' : ''}${COMP[p.comp]}, ${p.giornata}ª giornata`),
    h({ flexDirection: 'column' }, [riga(p.casa, 0), riga(p.ospite, 1), h({ fontSize: 40, marginTop: 34 }, dopo ? giornoLungo(p.data) : `${giornoLungo(p.data)}, ore ${ora(p.data)}`), ...(!dopo && p.tv.length ? [h({ fontSize: 34, marginTop: 8 }, `In TV su ${p.tv.join(' e ')}`)] : [])]),
    g.dato ? h({ flexDirection: 'column', borderTop: `4px solid ${t}`, paddingTop: 30, width: 960 }, [h({ fontFamily: 'Caslon, CaslonEst', fontSize: 170, lineHeight: 1.05, color: a }, g.dato.grande), h({ fontSize: 40, lineHeight: 1.3, marginTop: 12 }, g.dato.piccolo)]) : h({}, ''),
    h({ alignItems: 'center', fontSize: 36 }, [{ type: 'img', props: { src: marchio, width: 84, height: 84, style: { marginRight: 22 } } }, h({}, 'parquetcapitale.it')]),
  ]);
  return new Response(new Resvg(await satori(x, { width: 1080, height: 1350, fonts })).render().asPng(), { headers: { 'content-type': 'image/png' } });
}
