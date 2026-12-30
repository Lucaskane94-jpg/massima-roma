// Copertine 1200x675: ogni immagine mostra i dati dell'articolo. Servono nel sito, su Google Discover e sui social.
import satori from 'satori'; import { Resvg } from '@resvg/resvg-js'; import { fonts, h, svg, C, area } from '../../lib/grafica.mjs';
import { logo } from '../../lib/logo.mjs'; import { articoli, partite, giocate, COMP, SITO, vinta, avv, giornoLungo, ora } from '../../lib/dati';
const tela = (T, dentro, x) => h({ width: 1200, height: 675, background: T.f, color: T.t, fontFamily: 'Testo, TestoEst', position: 'relative' }, [svg(1200, 675, dentro, { left: 0, top: 0 }), ...x]);
const testo = (t, s) => h({ position: 'absolute', ...s }, t);
const largo = { fontFamily: 'Forte, ForteEst', letterSpacing: '-0.045em' }, piccolo = { fontSize: 32, left: 60 };
const su = (t) => t.charAt(0).toUpperCase() + t.slice(1);
/** Barre intorno allo zero. Se sono tutte dalla stessa parte lo zero va al bordo, cosi' il grafico riempie lo spazio. */
const barre = (T, v, x, y, w, hh, gap) => {
  const alto = Math.max(...v, 0), basso = Math.max(...v.map((n) => -n), 0), tot = alto + basso || 1, z = y + (alto / tot) * hh, b = (w - gap * (v.length - 1)) / v.length;
  const r = v.map((n, i) => { const a = Math.max(5, (Math.abs(n) / tot) * hh); return { n, x: x + i * (b + gap), y: n >= 0 ? z - a : z, a, b }; });
  return { z, r, disegno: r.map((q) => `<rect x="${q.x.toFixed(1)}" y="${q.y.toFixed(1)}" width="${q.b.toFixed(1)}" height="${q.a.toFixed(1)}" rx="14" fill="${q.n >= 0 ? T.a : T.g}"/>`).join('') + `<rect x="${x - 60}" y="${z - 4}" width="${w + 120}" height="3" fill="#fff"/>` };
};
const presentazione = (p) => { const T = C.legno, z = Math.min(150, ...[p.casa, p.ospite].map((s) => Math.floor(985 / s.breve.length)));
  return tela(T, `<path d="M0 338h1200" stroke="#fff" stroke-width="9"/><circle cx="1020" cy="338" r="112" fill="${T.v}" stroke="#fff" stroke-width="9"/>`, [
    testo(`${COMP[p.comp]}, ${p.giornata}ª giornata`, { ...piccolo, top: 44 }), testo(p.casa.breve, { ...largo, left: 56, bottom: 675 - 318, fontSize: z, lineHeight: 1 }), testo(p.ospite.breve, { ...largo, left: 56, top: 366, fontSize: z, lineHeight: 1 }),
    testo(p.confermata ? ora(p.data) : '?', { ...largo, left: 908, width: 224, top: 303, justifyContent: 'center', fontSize: 60, lineHeight: 1.15, color: '#fff' }), testo(p.confermata ? su(giornoLungo(p.data)) : `${su(giornoLungo(p.data))}, orario da definire`, { ...piccolo, fontSize: 40, bottom: 44 })]); };
const risultato = (p) => { const T = vinta(p) ? C.legno : C.grafite, i = p.inCasa ? 0 : 1, v = p.quarti.map((q) => q[i] - q[1 - i]), z = Math.min(64, ...[p.casa, p.ospite].map((s) => Math.floor(560 / s.breve.length))), g = barre(T, v, 790, 150, 330, 380, 12);
  const riga = (s, k, y) => [testo(s.breve, { left: 60, top: y, fontFamily: 'Forte, ForteEst', fontSize: z, lineHeight: 1 }), testo(String(p.punti[k]), { ...largo, left: 54, top: y + 62, fontSize: 158, lineHeight: 1, color: p.punti[k] > p.punti[1 - k] ? T.a : T.p })];
  return tela(T, g.disegno, [testo(`Risultato finale, ${COMP[p.comp]}`, { ...piccolo, top: 44 }), ...riga(p.casa, 0, 118), ...riga(p.ospite, 1, 356), testo(su(giornoLungo(p.data)), { ...piccolo, bottom: 40 }),
    ...g.r.map((q) => testo(`${q.n > 0 ? '+' : ''}${q.n}`, { left: q.x - 20, width: q.b + 40, justifyContent: 'center', fontFamily: 'Forte, ForteEst', fontSize: 40, lineHeight: 1, top: q.n >= 0 ? q.y - 48 : q.y + q.a + 10 })), testo('Scarto per quarto', { fontSize: 26, left: 730, width: 450, justifyContent: 'center', bottom: 43 })]); };
const stagione = () => { const T = C.grafite, v = giocate.map((p) => (p.inCasa ? 1 : -1) * (p.punti[0] - p.punti[1])), w = giocate.filter(vinta).length; return tela(T, barre(T, v, 60, 210, 1080, 420, 9).disegno, [testo(`${w} vinte, ${v.length - w} perse`, { ...largo, left: 56, top: 44, fontSize: 88, lineHeight: 1 })]); };
const grafico = (g) => { const T = C.grafite, b = barre(T, g.map((x) => x.valore), 80, g.some((x) => x.valore >= 0) ? 140 : 70, 1040, g.every((x) => x.valore >= 0) || g.every((x) => x.valore <= 0) ? 430 : 380, 36);
  return tela(T, b.disegno, b.r.flatMap((q, i) => [testo(`${q.n > 0 ? '+' : ''}${String(q.n).replace('.', ',')}`, { ...largo, left: q.x - 40, width: q.b + 80, justifyContent: 'center', fontSize: 72, lineHeight: 1, top: q.n >= 0 ? q.y - 84 : q.y + q.a + 14 }), testo(g[i].voce, { left: q.x - 16, width: q.b + 32, justifyContent: 'center', textAlign: 'center', fontSize: g.length > 6 ? 24 : 31, lineHeight: 1.1, ...(q.n >= 0 ? { top: b.z + 20 } : { bottom: 675 - b.z + 18 }) })])); };
const sito = () => tela({ f: '#f5f5f7', t: '#1d1d1f' }, '', [testo(SITO.nome, { ...largo, left: 56, top: 70, width: 620, fontSize: 98, lineHeight: 0.98 }), testo(SITO.sottotitolo, { left: 60, bottom: 60, width: 520, fontSize: 40, lineHeight: 1.25 }), { type: 'img', props: { src: logo(), width: 520, height: 520, style: { position: 'absolute', right: 24, top: 110 } } }]);
const titolo = (t) => tela(C.legno, area(1200, 170, 250, 335, -1, C.legno.v), [testo(t, { left: 60, top: 60, width: 850, fontFamily: 'Forte, ForteEst', fontSize: t.length > 90 ? 62 : t.length > 60 ? 72 : 86, lineHeight: 1.06, letterSpacing: '-0.035em' }), testo(SITO.nome, { ...piccolo, bottom: 44, color: C.legno.a })]);
export async function getStaticPaths() {
  const a = (await articoli()).map((x) => ({ params: { id: x.id }, props: { a: x.data } }));
  return [{ params: { id: 'sito' }, props: {} }, ...a, ...partite.map((p) => ({ params: { id: `partita-${p.slug}` }, props: { p } }))];
}
export async function GET({ props: { a, p } }) {
  const m = p || (a?.partita && partite.find((x) => x.slug === a.partita));
  const x = m ? (m.finita && m.quarti && (m.verificata || !p) && (p || a.tipo === 'risultato') ? risultato(m) : presentazione(m)) : a?.grafico?.length ? grafico(a.grafico) : a?.tipo === 'punto' ? stagione() : a ? titolo(a.titolo) : sito();
  return new Response(new Resvg(await satori(x, { width: 1200, height: 675, fonts })).render().asPng(), { headers: { 'content-type': 'image/png' } });
}
