// Grafiche verticali 1080x1350 per Instagram, fatte solo con i dati ufficiali.
import satori from 'satori'; import { Resvg } from '@resvg/resvg-js'; import { fonts, h, svg, C, parquet } from '../../lib/grafica.mjs';
import { grafiche } from '../../lib/social'; import { logo } from '../../lib/logo.mjs'; import { COMP, vinta, giornoLungo, ora } from '../../lib/dati';
const marchio = logo();
export const getStaticPaths = () => grafiche.map((g) => ({ params: { id: g.id }, props: { g } }));
export async function GET({ props: { g } }) {
  const p = g.p, dopo = g.tipo === 'dopo', { f: bg, t, a, asse } = C[dopo ? (vinta(p) ? 'porpora' : 'notte') : 'legno'];
  const largo = dopo ? 760 : 1080, z = Math.min(dopo ? 92 : 150, ...[p.casa, p.ospite].map((x) => Math.floor(largo / x.breve.length)));
  const riga = (x, k) => h({ width: 960, justifyContent: 'space-between', alignItems: 'baseline', fontFamily: dopo ? 'Stretto' : 'Largo', letterSpacing: '-0.02em', lineHeight: 1.12 }, [h({ fontSize: z, whiteSpace: 'nowrap' }, x.breve), ...(dopo ? [h({ fontFamily: 'Largo', fontSize: 176, lineHeight: 1.08, color: p.punti[k] > p.punti[1 - k] ? a : t }, String(p.punti[k]))] : [])]);
  const x = h({ width: 1080, height: 1350, boxSizing: 'border-box', background: bg, color: t, fontFamily: 'Hanken', position: 'relative', flexDirection: 'column', justifyContent: 'space-between', padding: 60 }, [
    ...(asse ? [svg(1080, 1350, parquet(1080, 1350, 54), { left: 0, top: 0 })] : []),
    h({ fontSize: 36 }, `${dopo ? 'Risultato finale, ' : ''}${COMP[p.comp]}, ${p.giornata}ª giornata`),
    h({ flexDirection: 'column' }, [riga(p.casa, 0), riga(p.ospite, 1), h({ fontSize: 40, marginTop: 34 }, dopo ? giornoLungo(p.data) : `${giornoLungo(p.data)}, ore ${ora(p.data)}`), ...(!dopo && p.tv.length ? [h({ fontSize: 34, marginTop: 8 }, `In TV su ${p.tv.join(' e ')}`)] : [])]),
    g.dato ? h({ flexDirection: 'column', borderTop: '9px solid #fff', paddingTop: 30, width: 960 }, [h({ fontFamily: 'Largo', letterSpacing: '-0.03em', fontSize: Math.min(150, Math.floor(1250 / g.dato.grande.length)), lineHeight: 1.05, color: a }, g.dato.grande), h({ fontSize: 40, lineHeight: 1.3, marginTop: 12 }, g.dato.piccolo)]) : h({}, ''),
    h({ alignItems: 'center', fontSize: 36 }, [{ type: 'img', props: { src: marchio, width: 116, height: 116, style: { marginRight: 22 } } }, h({}, 'parquetcapitale.it')]),
  ]);
  return new Response(new Resvg(await satori(x, { width: 1080, height: 1350, fonts })).render().asPng(), { headers: { 'content-type': 'image/png' } });
}
