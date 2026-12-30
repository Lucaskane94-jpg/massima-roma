import copertine from '../data/copertine.json';
import { getCollection } from 'astro:content';
import stagione from '../data/stagione.json';
import foto from '../data/foto.json';
import immagini from '../data/immagini.json';
import tv from '../data/tv.json';
import dirette from '../data/dirette.json';
import sito from '../site.json';
import { giornoLungo, giornoCorto, giornoAnno, ora, giornoISO, medie, vinta, avv, nome, voto, decide } from '../../scripts/testi.mjs';
export { giornoLungo, giornoCorto, giornoAnno, ora, giornoISO, medie, vinta, avv, nome, voto, decide };

export const SITO = sito;
export const DIRETTE: Record<string, any> = dirette;
export const D: any = stagione;
// Il canale preciso, quando è scritto in tv.json, vince su quello generico.
export const partite: any[] = D.partite.map((p: any) => ({ ...p, tv: (tv as any)[p.slug] || p.tv }));
export const giocate = partite.filter((p) => p.finita && p.verificata);
export const future = partite.filter((p) => !p.finita);
export const COMP: Record<string, string> = { 'serie-a': 'Serie A', eurocup: 'EuroCup' };
export const CAT: Record<string, { nome: string; descr: string }> = {
  'serie-a': { nome: 'Serie A', descr: 'Presentazioni, risultati, tabellini e pagelle della Maxima Roma in Serie A di basket.' },
  eurocup: { nome: 'EuroCup', descr: 'La Maxima Roma in EuroCup: partite, risultati, tabellini e corsa agli ottavi.' },
  approfondimenti: { nome: 'Approfondimenti', descr: 'Le storie lunghe sulla Maxima Roma: numeri, tattica, personaggi e retroscena.' },
  analisi: { nome: 'Analisi', descr: 'Numeri, classifiche e approfondimenti sulla Maxima Roma.' },
  mercato: { nome: 'Mercato', descr: 'Il mercato della Maxima Roma: arrivi, partenze e trattative.' },
  club: { nome: 'Club', descr: 'La società Maxima Roma: progetto, palazzetto, iniziative.' },
  tifosi: { nome: 'Tifosi', descr: 'La voce dei tifosi della Maxima Roma.' },
};
export const slugGiocatore = (n: string) => n.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
export const dec = (n: number) => n.toFixed(1).replace('.', ',');
export async function articoli() {
  const a = await getCollection('articoli', ({ data }) => !data.bozza && data.data.getTime() <= Date.now() + 6e4);
  return a.sort((x, z) => z.data.data.getTime() - x.data.data.getTime() || x.id.localeCompare(z.id));
}
export const FOTO: Record<string, any> = immagini;
const alterna = (v: string[], n: number) => v[n % v.length];
const luogo = (p: any, n: number) => (!p.inCasa ? alterna(['canestro', 'pallone'], n + 1) : /Palazzetto/.test(p.palazzo) ? alterna(['palazzetto-alto', 'palazzetto-interno', 'palazzetto-sera'], n) : p.palazzo === 'PalaEur' ? alterna(['palaeur-pieno', 'palaeur-fuori'], n) : 'pallone');
/** Copertina: la foto caricata a mano, poi una foto libera adatta alla partita, altrimenti la grafica con i dati. */
export function copertina(a: any): { src: string; foto?: string; scheda?: any } {
  const scheda = (copertine as any)[a.id]; if (scheda) return { src: scheda.src, scheda };
  const d = a.data, grafica = `/og/${a.id}.png`, con = (k: string) => ({ src: `/immagini/libere/${k}.jpg`, foto: k });
  if (d.immagine) { const k = d.immagine.match(/libere\/(.+)\.jpg$/)?.[1]; return k && FOTO[k] ? con(k) : { src: d.immagine }; }
  const p = partite.find((x) => x.slug === d.partita) || (/-probabili-formazioni/.test(a.id) && partite.find((x) => !x.finita && x.slug.startsWith(`${a.id.split('-probabili-formazioni')[0]}-`)));
  if (p && ['presentazione', 'diretta'].includes(d.tipo)) return con(luogo(p, p.giornata));
  if (p && /-probabili-formazioni/.test(a.id)) return con(luogo(p, p.giornata + 1));
  return { src: grafica };
}
/** Nei risultati la copertina resta il punteggio: la foto del palazzetto sta nel testo. */
export const fotoTesto = (a: any) => { const p = partite.find((x) => x.slug === a.data.partita); return a.data.tipo === 'risultato' && p?.inCasa ? luogo(p, p.giornata) : a.data.tipo === 'punto' ? 'palazzetto-interno' : analisi(a)?.inCasa && /^\/og\//.test(copertina(a).src) ? luogo(analisi(a), analisi(a).giornata + (/-analisi/.test(a.id) ? 2 : 1)) : ''; };
const analisi = (a: any) => /-(analisi|probabili-formazioni)/.test(a.id) ? [...partite].reverse().find((p) => p.finita && p.slug.startsWith(`${a.id.split(/-(?:analisi|probabili-formazioni)/)[0]}-`)) : undefined;
/** Negli elenchi vanno solo foto: un grafico rimpicciolito non si legge. Vuoto = solo testo. */
export const fotoElenco = (a: any) => { const c = copertina(a).src, k = fotoTesto(a); return !/^\/og\//.test(c) ? c : k ? `/immagini/libere/${k}.jpg` : ''; };
export const squadra = (() => {
  const st = medie(D), sa = medie(D, 'serie-a'), ec = medie(D, 'eurocup'), r = new Map(D.rosa.map((x: any) => [x.nome, x]));
  const tutti = new Set([...D.rosa.map((x: any) => x.nome), ...st.map((x: any) => x.nome)]);
  return [...tutti].map((n: any) => ({ nome: n, ...(r.get(n) as any || {}), stat: st.find((x: any) => x.nome === n), sa: sa.find((x: any) => x.nome === n), ec: ec.find((x: any) => x.nome === n) }))
    .filter((x: any) => x.stat || x.ruolo).map((x: any) => ({ ...x, numero: x.numero ?? x.stat?.numero ?? '', slug: slugGiocatore(x.nome), foto: (foto as any).giocatori.find((f: any) => f.nome === x.nome && f.foto) || null }))
    .sort((a: any, b: any) => (b.stat?.mpt ?? -1) - (a.stat?.mpt ?? -1));
})();
/** Solo chi ha giocato almeno un terzo delle partite, come negli articoli. */
export const marcatori = squadra.filter((g: any) => g.stat && g.stat.g >= giocate.length / 3);
/** Minuti di lettura, a 200 parole al minuto. */
export const lettura = (t = '') => Math.max(1, Math.round(t.replace(/[|*#-]/g, ' ').split(/\s+/).length / 200));
export const linkCat = (c: string) => (c === 'approfondimenti' ? '/approfondimenti/' : `/notizie/${c}/`);
const ID = (site: URL) => new URL('/#organizzazione', site).href;
export const org = (site: URL) => ({ '@type': 'NewsMediaOrganization', '@id': ID(site), name: SITO.nome, url: site.href, logo: { '@type': 'ImageObject', url: new URL('/icona-512.png', site).href, width: 512, height: 512 }, description: SITO.descrizione, sameAs: [`https://www.instagram.com/${SITO.instagram}/`], publishingPrinciples: new URL('/come-lavoriamo/', site).href });
export const TEAM = { '@type': 'SportsTeam', name: 'Maxima Roma', sport: 'Basketball', url: 'https://maximaroma.it/', coach: { '@type': 'Person', name: 'Matteo Cotelli' } };
const LUOGHI: Record<string, any> = {
  PalaEur: { streetAddress: 'Piazzale Pier Luigi Nervi 1', postalCode: '00144', addressLocality: 'Roma', addressCountry: 'IT' },
  'Palazzetto dello Sport': { streetAddress: 'Piazza Apollodoro 10', postalCode: '00196', addressLocality: 'Roma', addressCountry: 'IT' },
};
export const evento = (p: any, site: URL) => ({
  '@type': 'SportsEvent', name: `${p.casa.nome} - ${p.ospite.nome}`, description: `${p.giornata}ª giornata di ${COMP[p.comp]} 2026/27`, sport: 'Basketball',
  startDate: p.confermata ? p.data : giornoISO(p.data), url: new URL(`/partite/${p.slug}/`, site).href, eventStatus: 'https://schema.org/EventScheduled', eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
  image: [new URL(`/og/partita-${p.slug}.png`, site).href],
  ...(p.inCasa && !p.finita ? { offers: { '@type': 'Offer', url: 'https://maximaroma.it/biglietti' } } : {}),
  homeTeam: { '@type': 'SportsTeam', name: p.casa.nome }, awayTeam: { '@type': 'SportsTeam', name: p.ospite.nome },
  ...(p.palazzo ? { location: { '@type': 'Place', name: p.palazzo, address: LUOGHI[p.palazzo] ? { '@type': 'PostalAddress', ...LUOGHI[p.palazzo] } : p.palazzo } } : {}),
});
/** Leggi anche: prima gli articoli della stessa partita, poi la vigilia della prossima, la stessa categoria, gli approfondimenti. Mai le vigilie di partite già finite. */
export function correlati(a: any, t: any[]): any[] {
  const partita = (b: any) => b.data.partita || partite.find((p) => /-(probabili-formazioni|pronostico|analisi)/.test(b.id) && p.slug.startsWith(`${b.id.split(/-(?:probabili-formazioni|pronostico|analisi)/)[0]}-`))?.slug || '';
  const vigilia = (b: any) => b.data.tipo === 'presentazione' || /-(probabili-formazioni|pronostico)/.test(b.id), chiusa = (b: any) => partite.find((p) => p.slug === partita(b))?.finita;
  const l = t.filter((b) => b.id !== a.id && !(vigilia(b) && chiusa(b))), qui = partita(a);
  const giri = [(b: any) => qui && partita(b) === qui, vigilia, (b: any) => b.data.categoria === a.data.categoria, (b: any) => b.data.categoria === 'approfondimenti', () => true];
  return [...new Set(giri.flatMap((g, i) => (i === 1 ? l.filter(g).slice(-1) : l.filter(g))))].slice(0, 3);
}
