// Legge i dati ufficiali di Lega Basket Serie A ed EuroCup e li riduce a un formato unico.
const UA = 'Mozilla/5.0 (compatible; ParquetCapitaleBot/1.0)';
const LBA = 'https://www.legabasket.it/api/championships';
const EUR = 'https://api-live.euroleague.net';
const LBA_COMP = 602, LBA_TEAM = 1762, EUR_STAGIONE = 'U2026', EUR_TEAM = 'MRO';

const pausa = (ms) => new Promise((r) => setTimeout(r, ms));
export async function json(url, tentativi = 5) {
  for (let i = 1; ; i++) {
    try {
      const r = await fetch(url, { headers: { 'user-agent': UA, accept: 'application/json' }, signal: AbortSignal.timeout(20000) });
      if (!r.ok) throw new Error(`${r.status} ${url}`);
      return await r.json();
    } catch (e) {
      if (i >= tentativi) throw e;
      await pausa(1500 * i);
    }
  }
}

// ---------- nomi ----------
const BREVI = [
  [/maxima/i, 'Maxima Roma'], [/bc roma|^roma basketball/i, 'BC Roma'], [/napoli/i, 'Napoli'], [/virtus/i, 'Virtus Bologna'],
  [/tortona/i, 'Tortona'], [/udine/i, 'Udine'], [/trentin|trento/i, 'Trento'], [/cant/i, 'Cantù'], [/reyer|venezia|venice/i, 'Venezia'],
  [/treviso/i, 'Treviso'], [/reggio/i, 'Reggio Emilia'], [/varese/i, 'Varese'], [/trieste/i, 'Trieste'], [/milano/i, 'Milano'],
  [/scafati/i, 'Scafati'], [/verona/i, 'Verona'], [/cluj/i, 'Cluj'], [/turk telekom/i, 'Türk Telekom'], [/tenerife/i, 'Tenerife'],
  [/siauliai|šiauliai/i, 'Šiauliai'], [/london/i, 'London Lions'], [/frankfurt/i, 'Francoforte'],
];
export const breve = (n) => (BREVI.find(([re]) => re.test(n)) || [0, n.trim()])[1];
const pulito = (n) => ({ 'Umana Reyer Venice': 'Umana Reyer Venezia', 'Siauliai Basketball': 'Šiauliai Basketball', 'Roma Basketball': 'BC Roma' }[n.trim()] || n.trim());
const PALAZZI = {
  'PALAZZETTO DELLO SPORT': 'Palazzetto dello Sport', PALAEUR: 'PalaEur', 'PALASPORT TALIERCIO': 'Palasport Taliercio',
  'COPPER BOX ARENA': 'Copper Box Arena', 'ANKARA SPOR SALONU': 'Ankara Spor Salonu', 'PABELLON SANTIAGO MARTIN': 'Pabellón Santiago Martín',
  'SIAULIAI ARENA': 'Šiauliai Arena', 'SUWAG ENERGIE ARENA': 'Süwag Energie Arena', 'BT ARENA': 'BTarena',
};
const maiuscole = (s) => s.toLowerCase().replace(/(^|[\s'’-])(\p{L})/gu, (_, a, b) => a + b.toUpperCase())
  .replace(/\b(Tj|Jd|Cj|Aj|Dj|Rj|Pj|Kj|Jp)\b/g, (x) => x.toUpperCase()).replace(/\b(\p{L})\.(\p{L})\./gu, (x) => x.toUpperCase()).replace(/\bMc(\p{L})/gu, (_, a) => 'Mc' + a.toUpperCase());
const SOPRANNOMI = { 'Daron Russell': 'Fatts Russell', 'John Brown Iii': 'John Brown', 'John Brown III': 'John Brown' };
export const persona = (nome, cognome) => {
  const n = `${maiuscole(nome)} ${maiuscole(cognome)}`.trim().replace(/\bJr\.?$/i, 'Jr.');
  return SOPRANNOMI[n] || n;
};
export const slug = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

// ---------- tabellini ----------
const rigaLBA = (r) => ({
  nome: persona(r.player_name, r.player_surname), numero: r.player_num === 100 ? '00' : String(r.player_num ?? ''),
  min: Math.round(r.sec / 60), pt: r.pun, t2: [r.t2_r, r.t2_t], t3: [r.t3_r, r.t3_t], tl: [r.tl_r, r.tl_t],
  rimb: r.rimbalzi_t, ass: r.ass, rec: r.palle_r, perse: r.palle_p, val: r.val_lega,
});
const totLBA = (t) => ({ pt: t.pun, t2: [t.t2_r, t.t2_t], t3: [t.t3_r, t.t3_t], tl: [t.tl_r, t.tl_t], rimb: t.rimbalzi_t, rimbO: t.rimbalzi_o, ass: t.ass, rec: t.palle_r, perse: t.palle_p, val: t.val_lega, sec: t.sec });
const rigaEUR = (x) => {
  const [cognome, nome = ''] = x.player.person.name.split(',').map((s) => s.trim()); const s = x.stats;
  return { nome: persona(nome, cognome), numero: String(x.player.dorsal ?? ''), min: Math.round(s.timePlayed / 60), pt: s.points,
    t2: [s.fieldGoalsMade2, s.fieldGoalsAttempted2], t3: [s.fieldGoalsMade3, s.fieldGoalsAttempted3], tl: [s.freeThrowsMade, s.freeThrowsAttempted],
    rimb: s.totalRebounds, ass: s.assistances, rec: s.steals, perse: s.turnovers, val: s.valuation };
};
const totEUR = (s) => ({ pt: s.points, t2: [s.fieldGoalsMade2, s.fieldGoalsAttempted2], t3: [s.fieldGoalsMade3, s.fieldGoalsAttempted3], tl: [s.freeThrowsMade, s.freeThrowsAttempted], rimb: s.totalRebounds, rimbO: s.offensiveRebounds, ass: s.assistances, rec: s.steals, perse: s.turnovers, val: s.valuation, sec: s.timePlayed * 5 });

/** Un tabellino esce solo se tutti i conti tornano: quarti = finale, punti dei giocatori = finale, tempo completo. */
export function verifica(p) {
  const [c, o] = p.punti; const errori = [];
  if (c === o) errori.push('punteggio in parità');
  const somma = (i) => p.quarti.reduce((a, q) => a + q[i], 0);
  if (somma(0) !== c || somma(1) !== o) errori.push('i quarti non danno il finale');
  if (!p.box) errori.push('tabellino assente');
  else for (const [k, tot] of [['casa', c], ['ospite', o]]) {
    if (p.box[k].righe.reduce((a, r) => a + r.pt, 0) !== tot) errori.push(`punti dei giocatori (${k}) diversi dal finale`);
    if (p.box[k].tot.pt !== tot) errori.push(`totale squadra (${k}) diverso dal finale`);
    if (p.box[k].tot.sec < 11900) errori.push(`minuti incompleti (${k})`);
  }
  return errori;
}

const CANALI = { LBATV: 'LBATV', SkySportBasket: 'Sky Sport Basket' };
const canale = (n) => CANALI[n] || n.replace(/([a-z])([A-Z])/g, '$1 $2');

function componi(b) {
  const casa = pulito(b.casa), ospite = pulito(b.ospite), inCasa = /maxima/i.test(casa);
  const p = { ...b, casa: { nome: casa, breve: breve(casa) }, ospite: { nome: ospite, breve: breve(ospite) }, inCasa };
  p.slug = slug(`${p.casa.breve} ${p.ospite.breve} ${b.comp} ${b.giornata}-giornata`);
  return p;
}

async function partiteLBA() {
  const d = await json(`${LBA}/get-championships-calendar-by-id?id=${LBA_COMP}&t_id=${LBA_TEAM}`);
  return d.matches.map((m) => componi({
    id: `lba-${m.id}`, comp: 'serie-a', giornata: m.day_serial ?? m.number, data: new Date(m.match_datetime).toISOString(),
    confermata: !m.match_datetime.includes('T00:00'), casa: m.h_team_name, ospite: m.v_team_name,
    palazzo: m.plant_name || '', finita: String(m.game_status) === '2', punti: [m.home_final_score, m.visitor_final_score],
    tv: (d.broadcasters?.[m.id] || []).map((x) => canale(x.name)), fonte: `https://www.legabasket.it/game/${m.id}`,
  }));
}
export async function dettaglioLBA(p, tentativi = 5) {
  const d = await json(`${LBA}/get-championships-matches-by-id?id=${p.id.slice(4)}`, tentativi); const m = d.match, s = d.scores;
  const q = [1, 2, 3, 4].map((i) => [m[`q${i}_hs`], m[`q${i}_vs`]]);
  if (m.ot_hs || m.ot_vs) q.push([m.ot_hs, m.ot_vs]);
  return { finita: String(m.game_status) === '2', punti: [m.home_final_score, m.visitor_final_score], quarti: q,
    box: { casa: { righe: s.ht.rows.map(rigaLBA), tot: totLBA(s.ht.totals) }, ospite: { righe: s.vt.rows.map(rigaLBA), tot: totLBA(s.vt.totals) } } };
}
async function classificaLBA() {
  const d = await json(`${LBA}/get-championship-ranking?id=${LBA_COMP}`);
  return d.standings.map((t) => ({ pos: t.position, nome: t.team_name, breve: breve(t.team_name), pt: t.points, g: t.game_played, v: t.wins, p: t.defeats,
    casa: `${t.home_wins}-${t.home_defeats}`, fuori: `${t.away_wins}-${t.away_defeats}`, pf: t.points_made, ps: t.points_suffered })).sort((a, b) => a.pos - b.pos);
}

async function partiteEUR() {
  const d = await json(`${EUR}/v2/competitions/U/seasons/${EUR_STAGIONE}/games?limit=600`);
  return d.data.filter((g) => [g.local?.club?.code, g.road?.club?.code].includes(EUR_TEAM)).map((g) => ({ ...componi({
    id: `eur-${g.gameCode}`, comp: 'eurocup', giornata: g.round, fase: g.phaseType?.code || 'RS', data: new Date(g.utcDate).toISOString(), confermata: g.confirmedHour !== false,
    casa: g.local.club.name, ospite: g.road.club.name, palazzo: PALAZZI[g.venue?.name] || maiuscole(g.venue?.name || ''), finita: !!g.played,
    punti: [g.local.score, g.road.score], tv: ['Sky Sport', 'NOW'], fonte: 'https://www.euroleaguebasketball.net/eurocup/game-center/',
  }), _q: g }));
}
export async function dettaglioEUR(p) {
  const base = `${EUR}/v2/competitions/U/seasons/${EUR_STAGIONE}/games/${p.id.slice(4)}`;
  const [g, s] = await Promise.all([json(base), json(`${base}/stats`)]);
  const q = [1, 2, 3, 4].map((i) => [g.local.partials[`partials${i}`], g.road.partials[`partials${i}`]]);
  const ex = g.local.partials.extraPeriods || {}, ey = g.road.partials.extraPeriods || {};
  for (const k of Object.keys(ex)) q.push([ex[k], ey[k] ?? 0]);
  const lato = (x) => ({ righe: x.players.map(rigaEUR), tot: totEUR(x.total) });
  return { punti: [g.local.score, g.road.score], quarti: q, box: { casa: lato(s.local), ospite: lato(s.road) }, ...(g.audience ? { spettatori: g.audience } : {}) };
}
// Alla sirena i dati "definitivi" di EuroCup arrivano dopo circa dieci minuti: nel frattempo leggo il tabellino in diretta.
const VIVO = 'https://live.euroleague.net/api';
const secondi = (m) => { const [a, b] = String(m).split(':').map(Number); return a * 60 + (b || 0); };
export async function dettaglioVivo(p) {
  const q = `gamecode=${p.id.slice(4)}&seasoncode=${EUR_STAGIONE}`, t = await json(`${VIVO}/Header?${q}`, 1);
  if (secondi(t.GameTime) < 2400 || t.RemainingPartialTime !== '00:00' || +t.ScoreA === +t.ScoreB) return null;
  const b = await json(`${VIVO}/Boxscore?${q}`, 1), [c, o] = b.ByQuarter, chiavi = Object.keys(c).filter((k) => k !== 'Team' && (c[k] || o[k]));
  const st = (x) => ({ points: x.Points, fieldGoalsMade2: x.FieldGoalsMade2, fieldGoalsAttempted2: x.FieldGoalsAttempted2, fieldGoalsMade3: x.FieldGoalsMade3, fieldGoalsAttempted3: x.FieldGoalsAttempted3, freeThrowsMade: x.FreeThrowsMade, freeThrowsAttempted: x.FreeThrowsAttempted, totalRebounds: x.TotalRebounds, offensiveRebounds: x.OffensiveRebounds, assistances: x.Assistances, steals: x.Steals, turnovers: x.Turnovers, valuation: x.Valuation, timePlayed: /:/.test(x.Minutes) ? secondi(x.Minutes) : 0 });
  const lato = (s) => ({ righe: s.PlayersStats.map((x) => rigaEUR({ player: { person: { name: x.Player }, dorsal: x.Dorsal }, stats: st(x) })), tot: { ...totEUR(st(s.totr)), sec: secondi(s.totr.Minutes) * 1 } });
  return { finita: true, punti: [+t.ScoreA, +t.ScoreB], quarti: chiavi.map((k) => [c[k], o[k]]), box: { casa: lato(b.Stats[0]), ospite: lato(b.Stats[1]) } };
}
/** Seconda lettura per la Serie A: la cronaca azione per azione segna "Fine Tempo" con il punteggio, anche se lo stato della partita tarda. */
export async function cronacaLBA(p) {
  const d = await json(`${LBA}/get-championships-matches-play-by-play?id=${p.id.slice(4)}`, 1);
  const fini = (d.pbp?.actions || []).filter((a) => a.description === 'Fine Tempo' && a.print_time === '00:00').sort((a, b) => a.period - b.period);
  const n = fini.length; if (n < 4 || fini.some((a, i) => a.period !== i + 1) || (d.pbp.actions || []).some((a) => a.period > n)) return null;
  const pt = fini.map((a) => a.score.split('-').map(Number)); if (pt.flat().some(Number.isNaN)) return null;
  const q = pt.map((x, i) => (i ? [x[0] - pt[i - 1][0], x[1] - pt[i - 1][1]] : x)), t = q.slice(4);
  // I supplementari stanno in un'unica colonna, come nel tabellino ufficiale.
  return { finita: true, punti: pt.at(-1), quarti: t.length ? [...q.slice(0, 4), t.reduce((a, x) => [a[0] + x[0], a[1] + x[1]])] : q };
}
/** Lettura leggera di una sola partita, per accorgersi della sirena. Risponde solo a gara chiusa e con i quarti che danno il finale. */
export async function sirena(p) {
  let x;
  if (p.comp === 'serie-a') {
    const [a, b] = await Promise.allSettled([dettaglioLBA(p, 1), cronacaLBA(p)]);
    if (a.status === 'rejected' && b.status === 'rejected') throw a.reason;
    x = a.value?.finita ? a.value : b.value;
  } else x = await dettaglioVivo(p);
  if (!x?.finita || x.punti[0] === x.punti[1] || !Math.max(...x.punti)) return null;
  if ([0, 1].some((i) => x.quarti.reduce((a, q) => a + q[i], 0) !== x.punti[i])) return null;
  return { ...p, ...x, verificata: verifica(x).length === 0 };
}
async function classificaEUR(turno) {
  const d = await json(`${EUR}/v3/competitions/U/seasons/${EUR_STAGIONE}/rounds/${turno}/basicstandings`);
  const mio = d.teams.find((t) => t.club.code === EUR_TEAM)?.groupName;
  return { gruppo: mio, righe: d.teams.filter((t) => t.groupName === mio).map((t) => ({ pos: t.position, nome: pulito(t.club.name), breve: breve(t.club.name), g: t.gamesPlayed, v: t.gamesWon, p: t.gamesLost,
    casa: t.homeRecord, fuori: t.awayRecord, pf: t.pointsFor, ps: t.pointsAgainst, qualificata: !!t.qualified })).sort((a, b) => a.pos - b.pos) };
}
const NAZIONI = { USA: 'Stati Uniti', ITA: 'Italia', CRO: 'Croazia', ROU: 'Romania', MNE: 'Montenegro', SEN: 'Senegal', GBR: 'Regno Unito', BUL: 'Bulgaria', BIH: 'Bosnia ed Erzegovina', NGR: 'Nigeria', FRA: 'Francia' };
async function rosaEUR() {
  const d = await json(`${EUR}/v2/competitions/U/seasons/${EUR_STAGIONE}/clubs/${EUR_TEAM}/people`);
  return d.filter((x) => x.typeName === 'Player' && x.active).map((x) => {
    const [c, n = ''] = x.person.name.split(',').map((s) => s.trim());
    return { nome: persona(n, c), numero: x.dorsal || '', ruolo: { Guard: 'Guardia', Forward: 'Ala', Center: 'Centro' }[x.positionName] || '',
      altezza: x.person.height || null, nato: x.person.birthDate?.slice(0, 10) || null, nazione: NAZIONI[x.person.country?.code] || '' };
  });
}

export async function leggi(prima = { partite: [] }) {
  const vecchie = new Map(prima.partite.map((p) => [p.id, p])); const avvisi = [];
  const prova = async (nome, f, riserva) => { try { return await f(); } catch (e) { avvisi.push(`${nome}: ${e.message}`); return riserva; } };
  const lba = await prova('Calendario Serie A', partiteLBA, prima.partite.filter((p) => p.comp === 'serie-a'));
  const eur = await prova('Calendario EuroCup', partiteEUR, prima.partite.filter((p) => p.comp === 'eurocup'));
  const partite = [];
  for (const grezza of [...lba, ...eur]) {
    const { _q, ...p } = grezza; const v = vecchie.get(p.id);
    // Partita appena finita: rileggo il tabellino per tre giorni, perché le statistiche ufficiali vengono corrette.
    const recente = Date.now() - new Date(p.data) < 3 * 864e5;
    const min = (Date.now() - new Date(p.data)) / 6e4;
    if (!p.finita && p.comp === 'eurocup' && min > 80 && min < 300) {
      const vivo = await prova(`Diretta ${p.slug}`, () => dettaglioVivo(p), null);
      if (vivo && !verifica(vivo).length) { partite.push({ ...p, ...vivo, verificata: true }); continue; }
      if (v?.verificata) { partite.push(v); continue; }
    }
    // Il calendario può restare indietro rispetto al tabellino: un finale già letto non si perde.
    if (!p.finita && v?.finita) { partite.push(v); continue; }
    if (p.finita) {
      if (v?.verificata && !recente) Object.assign(p, { punti: v.punti, quarti: v.quarti, box: v.box, verificata: true, spettatori: v.spettatori });
      else {
        const det = await prova(`Tabellino ${p.slug}`, () => (p.comp === 'serie-a' ? dettaglioLBA(p) : dettaglioEUR(p)), null);
        if (det) Object.assign(p, det); else if (v?.verificata) Object.assign(p, v);
        const err = p.quarti ? verifica(p) : ['tabellino non disponibile'];
        p.verificata = err.length === 0;
        if (err.length) avvisi.push(`${p.slug}: ${err.join('; ')}`);
        await pausa(400);
      }
    }
    partite.push(p);
  }
  partite.sort((a, b) => a.data.localeCompare(b.data));
  const turno = Math.max(1, ...partite.filter((p) => p.comp === 'eurocup' && p.finita && (p.fase || 'RS') === 'RS').map((p) => p.giornata));
  const c = prima.classifiche || {};
  return { avvisi, dati: { partite,
    classifiche: { serieA: await prova('Classifica Serie A', classificaLBA, c.serieA || []), eurocup: await prova('Classifica EuroCup', () => classificaEUR(turno), c.eurocup || { righe: [] }) },
    rosa: await prova('Rosa', rosaEUR, prima.rosa || []) } };
}
