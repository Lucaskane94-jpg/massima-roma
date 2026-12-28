// Punteggio in diretta per la pagina della partita. La copia di 10 secondi protegge i siti ufficiali: una lettura vale per tutti i lettori.
import { diretta } from '../scripts/diretta.mjs';
import stagione from '../src/data/stagione.json' with { type: 'json' };
export default async function handler(req, res) {
  const id = new URL(req.url, 'http://x').searchParams.get('id'), p = stagione.partite.find((x) => x.id === id);
  const ore = p ? (Date.now() - new Date(p.data)) / 36e5 : 99;
  if (!p || ore < -1 || ore > 5) { res.setHeader('Cache-Control', 'public, max-age=60, s-maxage=300'); return res.status(404).json({ errore: 'Nessuna diretta' }); }
  try { const s = await diretta(id); res.setHeader('Cache-Control', 'public, max-age=5, s-maxage=10, stale-while-revalidate=20'); return res.status(200).json(s || { attesa: true }); }
  // Prima della palla a due EuroCup risponde vuoto: non è un errore, si aspetta.
  catch { res.setHeader('Cache-Control', 'public, max-age=5, s-maxage=10'); if (ore < 0.2) return res.status(200).json({ attesa: true }); return res.status(502).json({ errore: 'Fonte non disponibile' }); }
}
