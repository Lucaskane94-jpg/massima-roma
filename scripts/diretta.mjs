// Legge la partita mentre si gioca e la riduce a un formato unico. Lo usano il motore degli articoli e /api/diretta.
import { json, persona } from './fonti.mjs';
const LBA = 'https://www.legabasket.it/api/championships', VIVO = 'https://live.euroleague.net/api', STAGIONE = 'U2026';
const TIPI_LBA = { '2 punti segnato': ['canestro da due', 2], '3 punti segnato': ['tripla', 3], 'Tiro libero segnato': ['tiro libero', 1], 'Palla recuperata': ['palla recuperata', 0], Stoppata: ['stoppata', 0], 'Time Out': ['time out', 0] };
const TIPI_EUR = { '2FGM': ['canestro da due', 2], '3FGM': ['tripla', 3], FTM: ['tiro libero', 1], ST: ['palla recuperata', 0], FV: ['stoppata', 0], TOUT: ['time out', 0] };

async function azioniLBA(id) {
  const d = await json(`${LBA}/get-championships-matches-play-by-play?id=${id}`, 2);
  const v = [...(d.pbp?.actions || [])].sort((a, b) => a.period - b.period || a.order - b.order || a.action_id - b.action_id);
  const az = v.map((a) => { const t = TIPI_LBA[a.description]; return { q: a.period, t: a.print_time, pt: String(a.score || '0 - 0').split('-').map(Number), lato: a.home_club === 1 ? 'casa' : a.home_club === 0 ? 'ospite' : null, g: a.player_surname ? persona(a.player_name || '', a.player_surname) : null, testo: t?.[0], v: t?.[1] || 0, fine: a.description === 'Fine Tempo' }; });
  return { az, chiusa: false };
}
async function azioniEUR(id) {
  const d = await json(`${VIVO}/PlaybyPlay?gamecode=${id}&seasoncode=${STAGIONE}`, 2), az = []; let pt = [0, 0], chiusa = false, ts = 0;
  ['FirstQuarter', 'SecondQuarter', 'ThirdQuarter', 'ForthQuarter', 'ExtraTime'].forEach((k, i) => (d[k] || []).forEach((a) => {
    const tipo = String(a.PLAYTYPE).trim(), t = TIPI_EUR[tipo]; if (k === 'ExtraTime' && tipo === 'BP') ts++;
    pt = [a.POINTS_A ?? pt[0], a.POINTS_B ?? pt[1]].map(Number); // chi non ha ancora segnato arriva vuoto
    if (tipo === 'EG') chiusa = true;
    const [c, n = ''] = String(a.PLAYER || '').split(',').map((s) => s.trim()), squadra = String(a.CODETEAM || '').trim();
    az.push({ q: k === 'ExtraTime' ? 4 + Math.max(ts, 1) : i + 1, t: a.MARKERTIME || (tipo === 'EP' || tipo === 'EG' ? '00:00' : ''), pt, lato: !squadra ? null : squadra === String(d.CodeTeamA).trim() ? 'casa' : 'ospite', g: c ? persona(n, c) : null, testo: t?.[0], v: t?.[1] || 0, fine: tipo === 'EP' || tipo === 'EG' });
  }));
  return { az, chiusa };
}
const marcatori = (az, lato) => { const m = new Map(); for (const a of az) if (a.v && a.g && a.lato === lato) m.set(a.g, (m.get(a.g) || 0) + a.v); return [...m].map(([n, pt]) => ({ n, pt })).sort((a, b) => b.pt - a.pt || a.n.localeCompare(b.n)); };

/** Stato della partita, o null se non è ancora cominciata. */
export async function diretta(idPartita) {
  const [f, id] = idPartita.split('-'), { az, chiusa } = await (f === 'lba' ? azioniLBA(id) : azioniEUR(id));
  if (!az.length) return null;
  const u = az.at(-1), n = u.q, cum = [];
  for (const a of az) cum[a.q - 1] = a.pt;
  const quarti = cum.map((x, i) => (i ? [x[0] - cum[i - 1][0], x[1] - cum[i - 1][1]] : x));
  const finiti = new Set(az.filter((a) => a.fine).map((a) => a.q)), pari = u.pt[0] === u.pt[1];
  const finita = chiusa || (n >= 4 && u.fine && !pari);
  const periodi = quarti.map((q, i) => { const suoi = az.filter((a) => a.q === i + 1); return { n: i + 1, parziale: q, punti: cum[i], finito: finiti.has(i + 1), casa: marcatori(suoi, 'casa').slice(0, 2), ospite: marcatori(suoi, 'ospite').slice(0, 2) }; });
  return { punti: u.pt, periodo: n, tempo: u.t || '', pausa: u.fine && !finita, finita, periodi,
    marcatori: { casa: marcatori(az, 'casa').slice(0, 5), ospite: marcatori(az, 'ospite').slice(0, 5) },
    azioni: az.filter((a) => a.testo).slice(-14).reverse().map(({ q, t, pt, lato, g, testo }) => ({ q, t, pt, lato, g, testo })) };
}
