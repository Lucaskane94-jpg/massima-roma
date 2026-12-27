import { getCollection } from 'astro:content';
import stagione from '../data/stagione.json';
import foto from '../data/foto.json';
import tv from '../data/tv.json';
import sito from '../site.json';
import { giornoLungo, giornoCorto, giornoAnno, ora, giornoISO, medie, vinta, avv, nome, voto, decide } from '../../scripts/testi.mjs';
export { giornoLungo, giornoCorto, giornoAnno, ora, giornoISO, medie, vinta, avv, nome, voto, decide };

export const SITO = sito;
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
export const org = (site: URL) => ({ '@type': 'NewsMediaOrganization', '@id': ID(site), name: SITO.nome, url: site.href, logo: { '@type': 'ImageObject', url: new URL('/icona-512.png', site).href, width: 512, height: 512 }, description: SITO.descrizione, publishingPrinciples: new URL('/come-lavoriamo/', site).href });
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
