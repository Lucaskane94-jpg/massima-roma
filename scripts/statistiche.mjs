// Confronto tra la Maxima e il prossimo avversario, calcolato sui tabellini ufficiali della stessa competizione.
// Serve a chi scrive il pezzo tattico: stampa e basta, non tocca il sito.
// Uso: node scripts/statistiche.mjs            la prossima partita
//      node scripts/statistiche.mjs <slug>     una partita precisa
import fs from 'node:fs'; import { json, breve } from './fonti.mjs';
const D = JSON.parse(fs.readFileSync(new URL('../src/data/stagione.json', import.meta.url)));
const slug = process.argv.slice(2).find((x) => !x.startsWith('--'));
const p = slug ? D.partite.find((x) => x.slug === slug) : D.partite.find((x) => !x.finita && new Date(x.data) > Date.now() - 36e5);
if (!p) { console.log('Nessuna partita in programma.'); process.exit(0); }
const giorno = (d) => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Rome' }).format(new Date(d)), ora = new Intl.DateTimeFormat('it-IT', { timeZone: 'Europe/Rome', hour: '2-digit', minute: '2-digit' }).format(new Date(p.data));
console.log(`PARTITA ${p.casa.breve}-${p.ospite.breve} | slug ${p.slug} | ${p.comp}, giornata ${p.giornata} | ${giorno(p.data)} ore ${ora} | ${p.palazzo} | TV ${p.tv.join(', ')}`);
console.log(`OGGI ${giorno(Date.now())} | SI GIOCA OGGI: ${giorno(p.data) === giorno(Date.now()) ? 'SI' : 'NO'}`);
if (process.argv.includes('--solo-data')) process.exit(0);
const avv = p.inCasa ? p.ospite.breve : p.casa.breve, LBA = 'https://www.legabasket.it/api/championships', EUR = 'https://api-live.euroleague.net/v2/competitions/U/seasons/U2026';
const g = (n, s, sec, st, pt, a2, b2, a3, b3, al, bl, r, ro, a, pp) => ({ n, s, sec, st: !!st, pt, t2: [a2, b2], t3: [a3, b3], tl: [al, bl], r, ro, a, pp });
async function tabellini(squadra) {
  const out = [];
  if (p.comp === 'serie-a') {
    const t = (await json(`${LBA}/get-championship-ranking?id=602`)).standings.find((x) => breve(x.team_name) === squadra);
    const c = await json(`${LBA}/get-championships-calendar-by-id?id=602&t_id=${t.team_id}`);
    for (const m of c.matches.filter((x) => String(x.game_status) === '2')) {
      const x = await json(`${LBA}/get-championships-matches-by-id?id=${m.id}`), casa = breve(m.h_team_name) === squadra, S = x.scores;
      const tot = (z) => { const y = z.totals; return g('', '', y.sec, 0, y.pun, y.t2_r, y.t2_t, y.t3_r, y.t3_t, y.tl_r, y.tl_t, y.rimbalzi_t, y.rimbalzi_o, y.ass, y.palle_p); };
      const rig = (z) => z.rows.filter((y) => y.sec).map((y) => g(`${y.player_name} ${y.player_surname}`, '', y.sec, Number(y.sf), y.pun, y.t2_r, y.t2_t, y.t3_r, y.t3_t, y.tl_r, y.tl_t, y.rimbalzi_t, y.rimbalzi_o, y.ass, y.palle_p));
      out.push({ data: m.match_datetime, casa, contro: breve(casa ? m.v_team_name : m.h_team_name), noi: tot(casa ? S.ht : S.vt), loro: tot(casa ? S.vt : S.ht), righe: rig(casa ? S.ht : S.vt), q: [1, 2, 3, 4].map((i) => (casa ? 1 : -1) * (x.match[`q${i}_hs`] - x.match[`q${i}_vs`])) });
    }
  } else {
    const d = await json(`${EUR}/games?limit=600`);
    for (const m of d.data.filter((x) => x.played && [x.local?.club?.name, x.road?.club?.name].some((n) => n && breve(n) === squadra))) {
      const casa = breve(m.local.club.name) === squadra, s = await json(`${EUR}/games/${m.gameCode}/stats`), a = casa ? s.local : s.road, b = casa ? s.road : s.local;
      const r = (z, n = '', st = 0) => g(n, '', z.timePlayed, st, z.points, z.fieldGoalsMade2, z.fieldGoalsAttempted2, z.fieldGoalsMade3, z.fieldGoalsAttempted3, z.freeThrowsMade, z.freeThrowsAttempted, z.totalRebounds, z.offensiveRebounds, z.assistances, z.turnovers);
      const L = m.local.partials || {}, R = m.road.partials || {};
      out.push({ data: m.utcDate, casa, contro: breve(casa ? m.road.club.name : m.local.club.name), noi: r(a.total), loro: r(b.total), righe: a.players.filter((y) => y.stats.timePlayed).map((y) => r(y.stats, y.player.person.name.split(', ').reverse().join(' '), y.stats.startFive || y.stats.startFive2)), q: [1, 2, 3, 4].map((i) => (casa ? 1 : -1) * ((L[`partials${i}`] ?? 0) - (R[`partials${i}`] ?? 0))) });
    }
  }
  return out.sort((x, y) => new Date(x.data) - new Date(y.data));
}
const f = (n) => n.toFixed(1), som = (a, k) => a.reduce((t, x) => t + k(x), 0), pc = (a, l, k) => `${som(a, (x) => x[l][k][0])}/${som(a, (x) => x[l][k][1])} (${f((100 * som(a, (x) => x[l][k][0])) / (som(a, (x) => x[l][k][1]) || 1))}%)`;
for (const sq of ['Maxima Roma', avv]) {
  const T = await tabellini(sq), N = T.length, V = T.filter((x) => x.noi.pt > x.loro.pt), P = T.filter((x) => x.noi.pt < x.loro.pt);
  console.log(`\n===== ${sq.toUpperCase()} in ${p.comp}: ${N} partite, ${V.length} vinte e ${P.length} perse =====`); if (!N) continue;
  const blocco = (nome, a) => { if (!a.length) return; const m = (l, k) => f(som(a, (x) => x[l][k]) / a.length); console.log(`${nome} (${a.length}): segnati ${m('noi', 'pt')} subiti ${m('loro', 'pt')} | da due ${pc(a, 'noi', 't2')} concesso ${pc(a, 'loro', 't2')} | da tre ${pc(a, 'noi', 't3')} concesso ${pc(a, 'loro', 't3')} | liberi tirati ${f(som(a, (x) => x.noi.tl[1]) / a.length)} concessi ${f(som(a, (x) => x.loro.tl[1]) / a.length)} | rimbalzi ${m('noi', 'r')} loro ${m('loro', 'r')} | in attacco ${m('noi', 'ro')} loro ${m('loro', 'ro')} | assist ${m('noi', 'a')} | palle perse ${m('noi', 'pp')} provocate ${m('loro', 'pp')}`); };
  blocco('TUTTE', T); blocco('VITTORIE', V); blocco('SCONFITTE', P); blocco('IN CASA', T.filter((x) => x.casa)); blocco('IN TRASFERTA', T.filter((x) => !x.casa));
  const w = (a) => `${a.filter((x) => x.noi.pt > x.loro.pt).length} vinte su ${a.length}`;
  console.log(`PIU RIMBALZI: ${w(T.filter((x) => x.noi.r > x.loro.r))} | MENO RIMBALZI: ${w(T.filter((x) => x.noi.r < x.loro.r))} | AVANTI AL 30': ${w(T.filter((x) => x.q[0] + x.q[1] + x.q[2] > 0))}`);
  console.log(`SALDO MEDIO PER QUARTO: ${[0, 1, 2, 3].map((i) => f(som(T, (x) => x.q[i]) / N)).join(' | ')}`);
  console.log('ULTIME 5:', T.slice(-5).map((x) => `${giorno(x.data)} ${x.casa ? 'casa' : 'fuori'} ${x.contro} ${x.noi.pt}-${x.loro.pt}`).join('; '));
  const Q = T.map((x) => x.righe.filter((y) => y.st).map((y) => y.n).sort().join(', ')); console.log(`QUINTETTI DIVERSI: ${new Set(Q).size} su ${N}. Ultimi 5:`); Q.slice(-5).forEach((x) => console.log('  ', x || 'non disponibile')); let k = 0; while (k < N && Q[N - 1 - k] === Q[N - 1]) k++; console.log(`   Ultimo quintetto confermato da ${k} partite di fila`);
  const G = new Map(); for (const x of T) for (const y of x.righe) { const z = G.get(y.n) || { g: 0, sec: 0, pt: 0, r: 0, ro: 0, a: 0, a3: 0, b3: 0, u: '' }; z.g++; for (const c of ['sec', 'pt', 'r', 'ro', 'a']) z[c] += y[c]; z.a3 += y.t3[0]; z.b3 += y.t3[1]; z.u = giorno(x.data); G.set(y.n, z); }
  for (const [n, z] of [...G].sort((a, b) => b[1].sec / b[1].g - a[1].sec / a[1].g)) console.log(`   ${n}: ${z.g} gare, ${f(z.sec / 60 / z.g)} min, ${f(z.pt / z.g)} punti, ${f(z.r / z.g)} rimbalzi (${f(z.ro / z.g)} in attacco), ${f(z.a / z.g)} assist, da tre ${z.a3}/${z.b3}, ultima ${z.u}`);
}
