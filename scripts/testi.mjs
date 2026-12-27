// Scrive gli articoli partendo soltanto dai dati ufficiali: ogni frase nasce da un numero verificato.
const TZ = 'Europe/Rome';
const f = (d, o) => new Intl.DateTimeFormat('it-IT', { timeZone: TZ, ...o }).format(new Date(d));
export const giornoLungo = (d) => f(d, { weekday: 'long', day: 'numeric', month: 'long' });
export const giornoCorto = (d) => f(d, { day: 'numeric', month: 'long' });
export const giornoAnno = (d) => f(d, { day: 'numeric', month: 'long', year: 'numeric' });
export const ora = (d) => f(d, { hour: '2-digit', minute: '2-digit' });
export const giornoISO = (d) => new Intl.DateTimeFormat('sv-SE', { timeZone: TZ }).format(new Date(d));
const COMP = { 'serie-a': 'Serie A', eurocup: 'EuroCup' };
const ORD = ['', 'prima', 'seconda', 'terza', 'quarta', 'quinta', 'sesta', 'settima', 'ottava', 'nona', 'decima'];
const num = (n) => ['zero', 'una', 'due', 'tre', 'quattro', 'cinque', 'sei', 'sette', 'otto', 'nove', 'dieci'][n] ?? String(n);
const dec = (n) => n.toFixed(1).replace('.', ',');
const art = (n) => (vocale(n) ? 'gli' : 'i');
const perc = ([a, b]) => (b ? `${Math.round((100 * a) / b)}%` : '0%');
const elenco = (a) => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} e ${a.at(-1)}`);
const vocale = (n) => [8, 11].includes(n) || (n >= 80 && n < 90);
const artN = (n) => (vocale(n) ? "l'" : 'il ');                    // l'89-76, il 97-75
const conN = (n) => (vocale(n) ? "sull'" : 'sul ');
const punti = (n) => (n === 1 ? '1 punto' : `${n} punti`);

// ---- letture ----
export const nome = (p) => `${p.casa.breve}-${p.ospite.breve}`;
const noi = (p) => (p.inCasa ? 0 : 1);
export const nostri = (p) => p.punti[noi(p)];
export const loro = (p) => p.punti[1 - noi(p)];
export const vinta = (p) => nostri(p) > loro(p);
export const avv = (p) => (p.inCasa ? p.ospite : p.casa);
const box = (p) => p.box[p.inCasa ? 'casa' : 'ospite'];
const boxAvv = (p) => p.box[p.inCasa ? 'ospite' : 'casa'];
const giocate = (d, comp) => d.partite.filter((p) => p.finita && p.verificata && (!comp || p.comp === comp));
const migliori = (b, n, k = 'pt') => [...b.righe].filter((r) => r.min > 0).sort((a, z) => z[k] - a[k] || z.val - a.val).slice(0, n);
const linkP = (p, testo) => `[${testo}](/partite/${p.slug}/)`;
export const linkG = (n) => `[${n}](/squadra/${n.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}/)`;
const vinteperse = (x) => { const [v, k] = x.split('-').map(Number); return `${v === 0 ? 'nessuna' : num(v)} ${v === 1 || v === 0 ? 'vittoria' : 'vittorie'} e ${k === 0 ? 'nessuna' : num(k)} ${k === 1 || k === 0 ? 'sconfitta' : 'sconfitte'}`; };
const el = (n) => [1, 8, 11].includes(n) && n !== 1;               // l'8ª, l'11ª
const perLa = (p) => `per ${el(p.giornata) ? "l'" : 'la '}${turno(p)}`, nella = (p) => `${el(p.giornata) ? "Nell'" : 'Nella '}${turno(p)}`;
const turno = (p) => (p.comp === 'serie-a' ? `${p.giornata}ª giornata di Serie A` : `${p.giornata}ª giornata di EuroCup`);
const dove = (p) => {
  const s = p.palazzo; if (!s) return '';
  if (/^(PalaEur|PalaDozza|PalaBigi|Pala MAGIS)/.test(s)) return `al ${s}`;
  if (/^(Palazzetto|Palasport|Pabellón|Forum)/.test(s)) return `al ${s}`;
  return /^[AEIOU]/i.test(s) ? `all'${s}` : `alla ${s}`;
};
const citta = (p) => (/^Palazzetto dello Sport/.test(p.palazzo) && (p.inCasa || p.casa.breve === 'BC Roma') ? ' (il PalaTiziano, in viale Tiziano)' : '');
const riga = (d, comp, breve) => (comp === 'serie-a' ? d.classifiche.serieA : d.classifiche.eurocup.righe).find((r) => r.breve === breve);
const posto = (n) => (n <= 10 ? { m: ORD[n].replace(/a$/, 'o') }.m : `${n}°`);

export function medie(d, comp) {
  const m = new Map();
  for (const p of giocate(d, comp)) for (const r of box(p).righe) {
    if (!r.min) continue;
    const x = m.get(r.nome) || { nome: r.nome, numero: r.numero, g: 0, pt: 0, rimb: 0, ass: 0, val: 0, min: 0, t3: [0, 0], rec: 0, max: 0 };
    x.g++; for (const k of ['pt', 'rimb', 'ass', 'val', 'min', 'rec']) x[k] += r[k];
    x.t3[0] += r.t3[0]; x.t3[1] += r.t3[1]; x.max = Math.max(x.max, r.pt); m.set(r.nome, x);
  }
  return [...m.values()].map((x) => ({ ...x, mpt: x.pt / x.g, mrimb: x.rimb / x.g, mass: x.ass / x.g, mval: x.val / x.g, mmin: x.min / x.g })).sort((a, b) => b.mpt - a.mpt);
}
const striscia = (ps) => { let n = 0; for (const p of [...ps].reverse()) { if (vinta(p) !== vinta(ps.at(-1))) break; n++; } return ps.length ? { n, v: vinta(ps.at(-1)) } : { n: 0 }; };

// ================= COSA DECIDE LE PARTITE =================
/** Che cosa cambia tra vittorie e sconfitte, nella stessa competizione. Serve almeno a due vittorie e due sconfitte. */
export function decide(d, p) {
  const G = giocate(d, p.comp).filter((q) => q.data < p.data), V = G.filter(vinta), L = G.filter((q) => !vinta(q));
  if (V.length < 2 || L.length < 2) return null;
  const med = (a, k) => a.reduce((t, q) => t + k(q), 0) / a.length, tre = (a) => { const s = a.reduce((t, q) => [t[0] + boxAvv(q).tot.t3[0], t[1] + boxAvv(q).tot.t3[1]], [0, 0]); return (100 * s[0]) / s[1]; };
  const rimb = (q) => box(q).tot.rimb - boxAvv(q).tot.rimb, piu = G.filter((q) => rimb(q) > 0), meno = G.filter((q) => rimb(q) < 0);
  const tq = (q) => q.quarti.slice(0, 3).reduce((t, x) => t + x[noi(q)] - x[1 - noi(q)], 0), av = G.filter((q) => tq(q) > 0);
  const x = { v: V.length, p: L.length, comp: COMP[p.comp], tre: [tre(V), tre(L)], perse: [med(V, (q) => box(q).tot.perse), med(L, (q) => box(q).tot.perse)], pt: [med(V, nostri), med(L, nostri)], sub: [med(V, loro), med(L, loro)],
    piu: [piu.filter(vinta).length, piu.length], meno: [meno.filter(vinta).length, meno.length], av: [av.filter(vinta).length, av.length] };
  x.dato = x.piu[1] >= 3 && x.piu[0] / x.piu[1] >= 0.75 ? { grande: `${x.piu[0]} su ${x.piu[1]}`, piccolo: `le vittorie della Maxima in ${x.comp} quando prende più rimbalzi dell'avversario` }
    : x.tre[1] - x.tre[0] >= 5 ? { grande: `${Math.round(x.tre[0])}% o ${Math.round(x.tre[1])}%`, piccolo: `il tiro da tre concesso dalla Maxima in ${x.comp}: nelle vittorie e nelle sconfitte` }
    : { grande: `${dec(x.pt[0])}`, piccolo: `i punti di media della Maxima nelle vittorie in ${x.comp}. Nelle sconfitte sono ${dec(x.pt[1])}` };
  return x;
}
function sezioneDecide(d, p) {
  const x = decide(d, p); if (!x) return '';
  const r = [];
  if (x.piu[1] >= 3) r.push(`Quando prende più rimbalzi dell'avversario Roma ha vinto ${x.piu[0]} partite su ${x.piu[1]}${x.meno[1] >= 2 ? `; quando ne prende meno, ${x.meno[0]} su ${x.meno[1]}` : ''}.`);
  if (x.av[1] >= 3) r.push(`Le volte in cui era avanti dopo tre quarti ne ha vinte ${x.av[0]} su ${x.av[1]}.`);
  return `## Cosa decide le partite della Maxima\n\nNelle ${x.v + x.p} partite di ${x.comp} giocate finora, ecco cosa cambia tra le ${x.v} vittorie e le ${x.p} sconfitte.\n\n| Maxima Roma in ${x.comp} | Vittorie | Sconfitte |\n|---|---|---|\n| Punti segnati | ${dec(x.pt[0])} | ${dec(x.pt[1])} |\n| Punti subiti | ${dec(x.sub[0])} | ${dec(x.sub[1])} |\n| Tiro da tre concesso | ${Math.round(x.tre[0])}% | ${Math.round(x.tre[1])}% |\n| Palle perse | ${dec(x.perse[0])} | ${dec(x.perse[1])} |${r.length ? `\n\n${r.join(' ')}` : ''}`;
}

// ================= PRESENTAZIONE =================
export function presentazione(d, p, tvPrecisa) {
  const A = avv(p), comp = COMP[p.comp], N = nome(p), oggi = giocate(d), stessa = giocate(d, p.comp);
  const io = riga(d, p.comp, 'Maxima Roma'), lui = riga(d, p.comp, A.breve);
  const tv = tvPrecisa?.length ? tvPrecisa : p.tv;
  const prec = oggi.filter((q) => avv(q).breve === A.breve && q.data < p.data);
  const ult = oggi.filter((q) => q.data < p.data).slice(-5), ultima = ult.at(-1), s = striscia(oggi);
  const top = medie(d, p.comp).filter((x) => x.g >= Math.max(2, stessa.length / 3)).slice(0, 3);
  const out = [];
  out.push(`**${p.casa.nome} e ${p.ospite.nome} si affrontano ${giornoLungo(p.data)} alle ${ora(p.data)}** ${dove(p)}${citta(p)}, ${perLa(p)}. ${
    io && lui ? (io.pos < lui.pos ? `La Maxima parte davanti in classifica: ${posto(io.pos)} posto contro ${posto(lui.pos)}, con ${num(io.v)} vittorie a ${num(lui.v)}.` : `In classifica è davanti ${A.breve}, ${lui.v === io.v ? 'a parità di vittorie' : `${posto(lui.pos)} posto contro ${posto(io.pos)}`}: per Roma è l'occasione per ${lui.v === io.v ? 'il sorpasso' : 'accorciare'}.`) : ''}`);
  out.push(`## Dove vedere ${N} in TV e streaming\n\n${tv.length
    ? `La partita va in diretta su **${elenco(tv)}**. La palla a due è alle **${ora(p.data)} italiane** di ${giornoLungo(p.data)}.`
    : `La programmazione TV non è ancora stata comunicata: questa pagina si aggiorna appena esce. La palla a due è alle **${ora(p.data)} italiane** di ${giornoLungo(p.data)}.`}\n\n| | |\n|---|---|\n| Partita | ${p.casa.nome} - ${p.ospite.nome} |\n| Competizione | ${turno(p)} |\n| Data e ora | ${giornoAnno(p.data)}, ore ${ora(p.data)} |\n| Palazzetto | ${(p.palazzo || 'da definire')} |\n| Diretta | ${tv.length ? elenco(tv) : 'da comunicare'} |`);
  if (ult.length) {
    const v = ult.filter(vinta).length;
    let t = `La squadra di Matteo Cotelli ha vinto ${num(v)} delle ultime ${num(ult.length)} partite tra campionato e coppa. `;
    t += `L'ultima è ${vinta(ultima) ? 'la vittoria' : 'la sconfitta'} ${linkP(ultima, `per ${ultima.punti.join('-')}`)} ${ultima.inCasa ? 'in casa' : 'in trasferta'} contro ${avv(ultima).breve} del ${giornoCorto(ultima.data)}.`;
    if (s.n >= 2) t += ` La striscia aperta è di ${num(s.n)} ${s.v ? 'vittorie' : 'sconfitte'} consecutive.`;
    if (io) t += ` ${p.inCasa ? 'In casa' : 'In trasferta'}, in ${comp}, il bilancio è di ${vinteperse(p.inCasa ? io.casa : io.fuori)}.`;
    out.push(`## Come arriva la Maxima Roma\n\n${t}\n\n${ult.slice().reverse().map((q) => `- **${vinta(q) ? 'V' : 'P'}** ${linkP(q, `${nome(q)} ${q.punti.join('-')}`)} (${COMP[q.comp]}, ${giornoCorto(q.data)})`).join('\n')}`);
  }
  if (top.length >= 2) out.push(`## I giocatori da seguire\n\nIn ${comp} il miglior marcatore è ${linkG(top[0].nome)} con ${dec(top[0].mpt)} punti di media in ${top[0].g} partite. ${top[1] ? `Dietro di lui ${top[2] ? 'ci sono' : "c'è"} ${linkG(top[1].nome)} (${dec(top[1].mpt)})${top[2] ? ` e ${linkG(top[2].nome)} (${dec(top[2].mpt)})` : ''}.` : ''} ${(() => { const b = [...medie(d, p.comp)].filter((x) => x.g >= stessa.length / 3); const r = [...b].sort((a, z) => z.mrimb - a.mrimb)[0], a = [...b].sort((x, z) => z.mass - x.mass)[0]; return `A rimbalzo guida ${linkG(r.nome)} (${dec(r.mrimb)}), negli assist ${linkG(a.nome)} (${dec(a.mass)}).`; })()}`);
  if (lui) {
    const a = lui.pf / lui.g, b = lui.ps / lui.g, c = io.pf / io.g, e = io.ps / io.g;
    out.push(`## ${A.breve}: numeri e classifica\n\n${A.nome} ha vinto ${num(lui.v)} partite su ${lui.g} in ${comp}${p.comp === 'eurocup' ? ` ed è al ${posto(lui.pos)} posto del girone ${d.classifiche.eurocup.gruppo}` : ` ed è al ${posto(lui.pos)} posto con ${lui.pt} punti`}. ${p.inCasa ? 'Lontano da casa' : 'Sul proprio campo'} ha un bilancio di ${vinteperse(p.inCasa ? lui.fuori : lui.casa)}.\n\n| Media a partita (${comp}) | Maxima Roma | ${A.breve} |\n|---|---|---|\n| Punti segnati | ${dec(c)} | ${dec(a)} |\n| Punti subiti | ${dec(e)} | ${dec(b)} |\n| Differenza | ${c - e >= 0 ? '+' : ''}${dec(c - e)} | ${a - b >= 0 ? '+' : ''}${dec(a - b)} |\n\n${Math.abs(a - c) < 1.5 ? 'I due attacchi segnano quasi lo stesso: a fare la differenza sarà la difesa.' : a > c ? `L'attacco di ${A.breve} segna ${dec(a - c)} punti in più a partita: il ritmo sarà la prima cosa da controllare.` : `Roma segna ${dec(c - a)} punti in più a partita: una gara a punteggio alto le conviene.`}`);
  }
  try { const x = sezioneDecide(d, p); if (x) out.push(x); } catch (e) { console.log('Sezione numeri saltata:', e.message); }
  if (p.inCasa) out.push(`## Biglietti per ${N}\n\nDove comprarli, riduzioni e come arrivare al palazzetto sono nella [guida ai biglietti della Maxima Roma](/biglietti-maxima-roma/).`);
  if (prec.length) out.push(`## ${prec.length > 1 ? 'I precedenti' : 'Il precedente'} di questa stagione\n\n${prec.map((q) => { const m = migliori(box(q), 1)[0]; return `- ${linkP(q, `${nome(q)} ${q.punti.join('-')}`)}, ${giornoCorto(q.data)}, ${COMP[q.comp]}. ${vinta(q) ? 'Vittoria' : 'Sconfitta'} della Maxima, miglior marcatore ${m.nome} con ${punti(m.pt)}.`; }).join('\n')}`);
  if (io && lui) out.push(`## Cosa c'è in palio\n\n${posta(d, p, io)}`);
  const quando = giornoCorto(p.data);
  return {
    titolo: `${N}: dove vederla in TV, orario e numeri`,
    titoloSeo: `${N} oggi in TV: orario e dove vederla`.replace(' oggi', ` ${quando}`),
    sommario: `${N} di ${comp} si gioca ${giornoLungo(p.data)} alle ${ora(p.data)}${tv.length ? `, in diretta su ${elenco(tv)}` : ''}. Stato di forma, classifica e numeri delle due squadre.`,
    categoria: p.comp, tipo: 'presentazione', partita: p.slug, corpo: out.join('\n\n'),
  };
}
function posta(d, p, io) {
  if (p.comp === 'eurocup') {
    const R = d.classifiche.eurocup.righe, quinta = R[4], quarta = R[3];
    let t = `Le prime quattro del girone ${d.classifiche.eurocup.gruppo} vanno agli ottavi di EuroCup, al meglio delle tre partite. La Maxima è al ${posto(io.pos)} posto con ${num(io.v)} vittorie e ${num(io.p)} sconfitte`;
    if (io.pos <= 4) t += `: la prima inseguitrice è ${quinta.breve}, a quota ${num(quinta.v)}.`; else t += `: il quarto posto è di ${quarta.breve}, a quota ${num(quarta.v)}.`;
    const mancano = 14 - io.g; if (mancano > 0) t += ` Prima di questa partita ne ${mancano === 1 ? 'manca una' : `mancano ${num(mancano)}`} alla fine della prima fase.`;
    return t + ' La situazione completa è nella [classifica di EuroCup](/classifica/#eurocup).';
  }
  const R = d.classifiche.serieA, pari = R.filter((r) => r.pt === io.pt && r.breve !== 'Maxima Roma').map((r) => r.breve), prima = R[0], nona = R[8];
  let t = `La Maxima è al ${posto(io.pos)} posto con ${io.pt} punti${pari.length ? `, gli stessi di ${elenco(pari)}` : ''}. La capolista è ${prima.breve} a ${prima.pt}.`;
  if (io.pos <= 8) t += ` Il vantaggio sulla nona, ${nona.breve}, è di ${punti(io.pt - nona.pt)}.`; else t += ` L'ottavo posto è a ${punti(R[7].pt - io.pt)}.`;
  return t + ' Tutti i dettagli nella [classifica di Serie A](/classifica/#serie-a).';
}

// ================= DIRETTA =================
const periodo = (n) => (n <= 4 ? `${n}° quarto` : n === 5 ? 'supplementare' : `${n - 4}° supplementare`);
const mani = (v) => elenco(v.map((x) => `${x.n} con ${punti(x.pt)}`));
/** Una riga di cronaca per ogni quarto chiuso. */
export function capitoli(p, s) {
  return (s?.periodi || []).filter((x) => x.finito).map((x) => {
    const [a, b] = x.punti, d = Math.abs(a - b), k = a > b ? p.casa.breve : p.ospite.breve;
    const mig = [[p.casa.breve, x.casa], [p.ospite.breve, x.ospite]].filter(([, v]) => v.length).map(([n, v]) => `per ${n === 'Maxima Roma' ? 'la Maxima' : n} ${mani(v)}`);
    return { titolo: x.n === 2 ? `Intervallo: ${a}-${b}` : `Fine ${periodo(x.n)}: ${a}-${b}`, testo: `${d ? `${k} avanti di ${punti(d)}` : 'Squadre in parità'}. Il parziale del ${periodo(x.n)} è ${x.parziale.join('-')}.${mig.length ? ` I più prolifici del periodo: ${mig.join('; ')}.` : ''}` };
  });
}
/** Pagina della diretta: nasce prima della palla a due e, alla sirena, lo stesso indirizzo diventa l'articolo del risultato. */
export function inDiretta(p, s) {
  const N = nome(p), comp = COMP[p.comp], c = capitoli(p, s), u = c.at(-1), quando = `${giornoLungo(p.data)} alle ${ora(p.data)}`;
  return {
    titolo: `${N} in diretta: punteggio e cronaca live`, titoloSeo: `${N} in diretta: risultato live, ${comp}`,
    sommario: u ? `${u.titolo}. Segui ${N} di ${comp}: punteggio in tempo reale, parziali, marcatori e ultime azioni.` : `Segui ${N} di ${comp}, ${quando}: punteggio in tempo reale, parziali, marcatori e ultime azioni.`,
    categoria: p.comp, tipo: 'diretta', partita: p.slug,
    corpo: `**${N} si gioca ${quando}${p.palazzo ? ` ${dove(p)}` : ''}${citta(p)}.** È ${el(p.giornata) ? "l'" : 'la '}${turno(p)}. Alla sirena questa pagina diventa l'articolo con risultato, tabellino e pagelle.\n\n${c.length ? `## La partita, quarto per quarto\n\n${[...c].reverse().map((x) => `### ${x.titolo}\n\n${x.testo}`).join('\n\n')}\n\n` : ''}## Prima della partita\n\nTV, orario, forma e numeri sono nella [presentazione di ${N}](/articoli/${p.slug}-dove-vederla/).`,
  };
}

// ================= PRIMO LANCIO =================
/** Esce alla sirena se il finale è ufficiale ma il tabellino non è ancora completo. Poi lo stesso indirizzo diventa l'articolo intero. */
export function lancio(p) {
  const A = avv(p), N = nome(p), P = p.punti.join('-'), W = vinta(p), comp = COMP[p.comp], ts = p.quarti.length > 4;
  return {
    titolo: `${N} ${P}: risultato finale e parziali`, titoloSeo: `${N} ${P}: risultato finale`,
    sommario: `${N} finisce ${P} in ${comp}. ${W ? 'Vittoria' : 'Sconfitta'} della Maxima: i parziali, poi tabellino e pagelle.`,
    categoria: p.comp, tipo: 'risultato', partita: p.slug,
    corpo: `**La Maxima Roma ${W ? 'vince' : 'perde'} ${p.inCasa ? 'in casa' : 'in trasferta'} contro ${A.breve}: ${ts ? 'dopo i supplementari ' : ''}finisce ${P}.** ${nella(p)}, ${dove(p)}.\n\n## I parziali\n\n| | ${p.quarti.map((_, k) => (k < 4 ? `${k + 1}°` : 'TS')).join(' | ')} | Finale |\n|---|${p.quarti.map(() => '---').join('|')}|---|\n| ${p.casa.breve} | ${p.quarti.map((q) => q[0]).join(' | ')} | **${p.punti[0]}** |\n| ${p.ospite.breve} | ${p.quarti.map((q) => q[1]).join(' | ')} | **${p.punti[1]}** |\n\nTabellino, pagelle e cronaca arrivano in questa pagina appena le statistiche ufficiali sono complete.`,
  };
}

// ================= RISULTATO =================
/** Voto statistico: parte da 5 e si muove con la valutazione ufficiale, corretta per i minuti giocati. */
export const voto = (r) => { const v = 5 + r.val / 7 + (r.min >= 25 && r.val < 5 ? -0.5 : 0); return Math.min(9, Math.max(4, Math.round(v * 2) / 2)); };
const vt = (v) => (v % 1 ? `${Math.floor(v)},5` : String(v));

export function risultato(d, p) {
  const A = avv(p), comp = COMP[p.comp], N = nome(p), i = noi(p), W = vinta(p), sc = Math.abs(p.punti[0] - p.punti[1]), P = p.punti.join('-');
  const nostro = `${Math.max(...p.punti)}-${Math.min(...p.punti)}`, ts = p.quarti.length > 4, alto = Math.max(...p.punti);
  const B = box(p), C = boxAvv(p), top = migliori(B, 3), mvp = migliori(B, 1, 'val')[0], loroTop = migliori(C, 2);
  // vantaggio della Maxima alla fine di ogni periodo
  let a = 0, b = 0; const prog = p.quarti.map((q) => { a += q[i]; b += q[1 - i]; return { n: a, l: b, v: a - b, q: q[i] - q[1 - i], qs: [q[i], q[1 - i]] }; });
  const h = prog[1], tq = prog[2], out = [];
  const rimonta = W && Math.min(...prog.slice(0, 3).map((x) => x.v)) <= -5, persa = !W && Math.max(...prog.slice(0, 3).map((x) => x.v)) >= 5;
  const apertura = W
    ? (rimonta ? 'La Maxima Roma rimonta e vince' : sc >= 20 ? 'La Maxima Roma domina' : sc <= 5 ? 'La Maxima Roma vince in volata' : 'La Maxima Roma vince')
    : (persa ? 'La Maxima Roma si fa rimontare e perde' : sc >= 20 ? 'Pesante sconfitta per la Maxima Roma' : sc <= 5 ? 'La Maxima Roma perde in volata' : 'La Maxima Roma perde');
  out.push(`**${apertura} ${p.inCasa ? 'in casa' : 'in trasferta'} contro ${A.breve}: ${ts ? 'dopo i supplementari ' : ''}finisce ${P}.** ${nella(p)}, ${dove(p)}, ${W ? `il miglior marcatore di Roma è ${linkG(top[0].nome)} con ${punti(top[0].pt)}${top[1].pt >= 10 ? (top[1].pt === top[0].pt ? `, gli stessi di ${linkG(top[1].nome)}` : `, seguito da ${linkG(top[1].nome)} con ${top[1].pt}`) : ''}` : `a Roma non bastano ${art(top[0].pt)} ${top[0].pt} punti di ${linkG(top[0].nome)}${top[1].pt >= 10 ? ` e ${art(top[1].pt)} ${top[1].pt} di ${linkG(top[1].nome)}` : ''}`}.`);

  // cronaca per quarti
  const stato = (x) => (x.v === 0 ? 'in parità' : x.v > 0 ? `avanti di ${x.v}` : `sotto di ${-x.v}`);
  const cr = [];
  cr.push(`Il primo quarto si chiude ${prog[0].qs.join('-')} ${prog[0].v > 0 ? 'per Roma' : prog[0].v < 0 ? `per ${A.breve}` : ''}`.replace(/(\d+)-(\d+) per (?!Roma)/, '$2-$1 per ').trim() + `, e all'intervallo la Maxima è ${stato(h)}${h.v === 0 ? '' : ` (${h.v > 0 ? `${h.n}-${h.l}` : `${h.l}-${h.n}`})`}.`);
  cr.push(tq.q === 0 ? `Il terzo periodo non sposta l'equilibrio, ${tq.qs.join('-')}.` : `Nel terzo periodo ${tq.q > 0 ? `Roma ${tq.q >= 8 ? 'allunga con forza' : 'fa meglio'}` : `${A.breve} ${tq.q <= -8 ? 'cambia ritmo' : 'fa meglio'}`}, ${Math.max(...tq.qs)}-${Math.min(...tq.qs)}, e si va all'ultimo riposo con la squadra di Cotelli ${stato(tq)}.`);
  const q4 = prog[3];
  cr.push(ts ? `Il quarto periodo non basta: si va ai supplementari in parità a quota ${q4.n}, e lì ${W ? 'la spunta Roma' : `la spunta ${A.breve}`} per ${nostro}.`
    : `L'ultimo quarto dice ${Math.max(...q4.qs)}-${Math.min(...q4.qs)}${q4.q === 0 ? '' : ` per ${q4.q > 0 ? 'Roma' : A.breve}`}, e fissa il finale ${conN(alto)}${nostro}.`);
  out.push(`## La partita, quarto per quarto\n\n${cr.join(' ')}\n\n| | ${p.quarti.map((_, k) => (k < 4 ? `${k + 1}°` : 'TS')).join(' | ')} | Finale |\n|---|${p.quarti.map(() => '---').join('|')}|---|\n| ${p.casa.breve} | ${p.quarti.map((q) => q[0]).join(' | ')} | **${p.punti[0]}** |\n| ${p.ospite.breve} | ${p.quarti.map((q) => q[1]).join(' | ')} | **${p.punti[1]}** |`);

  // la chiave
  const D = [
    ['rimbalzi', B.tot.rimb - C.tot.rimb, 5, () => `il dominio a rimbalzo, ${B.tot.rimb} a ${C.tot.rimb}`, () => `i rimbalzi, ${C.tot.rimb} a ${B.tot.rimb} per ${A.breve}`],
    ['triple', 3 * (B.tot.t3[0] - C.tot.t3[0]), 9, () => `il tiro da tre, ${B.tot.t3[0]} triple a ${C.tot.t3[0]}`, () => `il tiro da tre, con ${C.tot.t3[0]} triple di ${A.breve} contro le ${B.tot.t3[0]} di Roma`],
    ['due', 2 * (B.tot.t2[0] - C.tot.t2[0]), 10, () => `il tiro da due, ${B.tot.t2.join('/')} contro ${C.tot.t2.join('/')}`, () => `il tiro da due, ${C.tot.t2.join('/')} per ${A.breve} contro ${B.tot.t2.join('/')} di Roma`],
    ['perse', 1.5 * (C.tot.perse - B.tot.perse), 6, () => `la cura del pallone, ${B.tot.perse} perse contro ${C.tot.perse}`, () => `le palle perse, ${B.tot.perse} contro le ${C.tot.perse} di ${A.breve}`],
    ['liberi', B.tot.tl[0] - C.tot.tl[0], 7, () => `i tiri liberi, ${B.tot.tl[0]} a segno contro ${C.tot.tl[0]}`, () => `i tiri liberi, ${C.tot.tl[0]} a segno per ${A.breve} contro ${art(B.tot.tl[0])} ${B.tot.tl[0]} di Roma`],
    ['assist', B.tot.ass - C.tot.ass, 6, () => `la circolazione di palla, ${B.tot.ass} assist a ${C.tot.ass}`, () => `gli assist, ${C.tot.ass} a ${B.tot.ass} per ${A.breve}`],
  ];
  const segno = W ? 1 : -1, chiavi = D.filter((x) => x[1] * segno >= x[2]).sort((x, y) => (y[1] * segno) / y[2] - (x[1] * segno) / x[2]);
  out.push(`## La chiave: ${chiavi.length ? { rimbalzi: 'i rimbalzi', triple: 'il tiro da tre', due: 'il tiro da due', perse: 'le palle perse', liberi: 'i tiri liberi', assist: 'il gioco di squadra' }[chiavi[0][0]] : 'una gara equilibrata nei numeri'}\n\n${chiavi.length ? (() => { const x = chiavi.slice(0, 2).map((y) => (W ? y[3]() : y[4]())); return `${x.length > 1 || /^(i|gli|le) /.test(x[0]) ? 'Pesano' : 'Pesa'} soprattutto ${x.join(', e ')}.`; })() : 'Nelle statistiche di squadra nessuna voce spiega da sola il risultato.'}\n\n| Squadra | Maxima Roma | ${A.breve} |\n|---|---|---|\n| Da due | ${B.tot.t2.join('/')} (${perc(B.tot.t2)}) | ${C.tot.t2.join('/')} (${perc(C.tot.t2)}) |\n| Da tre | ${B.tot.t3.join('/')} (${perc(B.tot.t3)}) | ${C.tot.t3.join('/')} (${perc(C.tot.t3)}) |\n| Liberi | ${B.tot.tl.join('/')} (${perc(B.tot.tl)}) | ${C.tot.tl.join('/')} (${perc(C.tot.tl)}) |\n| Rimbalzi | ${B.tot.rimb} | ${C.tot.rimb} |\n| Assist | ${B.tot.ass} | ${C.tot.ass} |\n| Palle perse | ${B.tot.perse} | ${C.tot.perse} |`);

  // pagelle
  const ruota = B.righe.filter((r) => r.min >= 8).sort((x, y) => voto(y) - voto(x) || y.val - x.val);
  const frase = (r) => { const x = [punti(r.pt)]; if (r.rimb >= 4) x.push(`${r.rimb} rimbalzi`); if (r.ass >= 3) x.push(`${r.ass} assist`); if (r.t3[1] >= 3) x.push(`${r.t3.join('/')} da tre`); if (r.rec >= 2) x.push(`${r.rec} recuperi`); if (r.perse >= 3) x.push(`${r.perse} palle perse`); return `${elenco(x)} in ${r.min} minuti`; };
  out.push(`## Le pagelle della Maxima Roma\n\nIl migliore in campo per Roma secondo le statistiche ufficiali è ${linkG(mvp.nome)}, valutazione ${mvp.val}. I voti sono calcolati sulla valutazione ufficiale, non sono un giudizio personale: [ecco come](/come-lavoriamo/#pagelle).\n\n${ruota.map((r) => `- **${r.nome} ${vt(voto(r))}**: ${frase(r)}.`).join('\n')}\n\nPer ${A.breve} i migliori marcatori sono ${loroTop.map((r) => `${r.nome} (${r.pt})`).join(' e ')}.`);

  // tabellino
  const tab = (b) => `${b.righe.filter((r) => r.min > 0).map((r) => `${r.nome} ${r.pt}`).join(', ')}.`;
  out.push(`## Il tabellino di ${N}\n\n**${p.casa.nome} - ${p.ospite.nome} ${P}**\n\n**${p.casa.breve}:** ${tab(p.box.casa)}\n\n**${p.ospite.breve}:** ${tab(p.box.ospite)}\n\nMinuti, tiri, rimbalzi e assist di ogni giocatore sono nella ${linkP(p, 'scheda completa della partita')}.`);

  // classifica solo se già aggiornata con questa partita
  const io = riga(d, p.comp, 'Maxima Roma'), fatte = giocate(d, p.comp).length, dopo = d.partite.filter((q) => q.data > p.data && !q.finita)[0];
  const aggiornata = io && io.g === fatte && giocate(d, p.comp).at(-1).id === p.id; const fine = [];
  if (aggiornata) fine.push(p.comp === 'serie-a' ? `Con questo risultato la Maxima è al ${posto(io.pos)} posto in Serie A con ${io.pt} punti, frutto di ${num(io.v)} vittorie e ${num(io.p)} sconfitte ([classifica](/classifica/#serie-a)).` : `Nel girone ${d.classifiche.eurocup.gruppo} di EuroCup la Maxima è al ${posto(io.pos)} posto, con ${num(io.v)} vittorie e ${num(io.p)} sconfitte: passano le prime quattro ([classifica](/classifica/#eurocup)).`);
  if (dopo) fine.push(`Si torna in campo ${giornoLungo(dopo.data)}${dopo.confermata ? ` alle ${ora(dopo.data)}` : ''}: ${linkP(dopo, nome(dopo))}, ${turno(dopo)}.`);
  if (fine.length) out.push(`## Classifica e prossima partita\n\n${fine.join(' ')}`);

  const verbo = W ? (rimonta ? 'rimonta e vittoria' : sc <= 5 ? 'vittoria in volata' : sc >= 20 ? 'vittoria netta' : `vittoria con ${top[0].pt} punti di ${top[0].nome.split(' ').at(-1)}`) : (persa ? 'Roma rimontata' : sc <= 5 ? 'sconfitta in volata' : sc >= 20 ? 'Roma travolta' : 'Roma si ferma');
  return {
    titolo: `${N} ${P}: ${verbo}. Tabellino e pagelle`,
    titoloSeo: `${N} ${P}: tabellino, pagelle e cronaca`,
    sommario: `${N} finisce ${P} in ${comp}. ${top[0].nome} ${W ? 'guida' : 'è il miglior marcatore di'} Roma con ${punti(top[0].pt)}. Cronaca per quarti, tabellino completo, pagelle e classifica.`,
    categoria: p.comp, tipo: 'risultato', partita: p.slug, corpo: out.join('\n\n'),
  };
}

// ================= IL PUNTO DELLA SETTIMANA =================
export function punto(d, ora_) {
  const t = +new Date(ora_), G = 864e5, tutte = giocate(d), sett = tutte.filter((p) => t - new Date(p.data) < 7 * G && new Date(p.data) < t);
  const poi = d.partite.filter((p) => new Date(p.data) > t && !p.finita && p.confermata).slice(0, 3);
  if (!sett.length || !poi.length) return null;
  const v = sett.filter(vinta).length, sa = riga(d, 'serie-a', 'Maxima Roma'), ec = riga(d, 'eurocup', 'Maxima Roma'), out = [];
  const vt2 = tutte.filter(vinta).length, M = medie(d).filter((x) => x.g >= tutte.length / 3);
  out.push(`**La Maxima Roma ha giocato ${tutte.length} partite ufficiali tra Serie A ed EuroCup e ne ha vinte ${vt2}.** Nell'ultima settimana ${sett.length === 1 ? `c'è stata una partita, ${v ? 'vinta' : 'persa'}` : `il bilancio è di ${num(v)} ${v === 1 ? 'vittoria' : 'vittorie'} in ${num(sett.length)} partite`}. Qui trovi risultati, classifiche, i giocatori più in forma e i prossimi impegni.`);
  out.push(`## I risultati della settimana\n\n${sett.map((p) => { const m = migliori(box(p), 1)[0]; return `- ${linkP(p, `**${nome(p)} ${p.punti.join('-')}**`)} (${turno(p)}). Miglior marcatore di Roma: ${linkG(m.nome)}, ${punti(m.pt)}.`; }).join('\n')}`);
  const testa = (p, R) => { const x = R.slice(Math.max(0, p.pos - 3), p.pos + 2); return x; };
  if (sa) { const R = d.classifiche.serieA; out.push(`## La classifica di Serie A\n\n${posta(d, { comp: 'serie-a' }, sa)}\n\n| Pos. | Squadra | Punti | V-P |\n|---|---|---|---|\n${testa(sa, R).map((r) => `| ${r.pos} | ${r.breve === 'Maxima Roma' ? '**Maxima Roma**' : r.breve} | ${r.pt} | ${r.v}-${r.p} |`).join('\n')}`); }
  if (ec && ec.g < 14) { const R = d.classifiche.eurocup.righe; out.push(`## La corsa in EuroCup\n\n${posta(d, { comp: 'eurocup' }, ec).replace(/ Prima di questa partita ne/, ' Ne').replace('Ne manca una', 'Manca una partita').replace(/Ne mancano (\S+)/, 'Mancano $1 partite')}\n\n| Pos. | Squadra | V-P |\n|---|---|---|\n${R.slice(0, 6).map((r) => `| ${r.pos} | ${r.breve === 'Maxima Roma' ? '**Maxima Roma**' : r.breve} | ${r.v}-${r.p} |`).join('\n')}`); }
  const R3 = [...M].sort((a, b) => b.mrimb - a.mrimb)[0], A3 = [...M].sort((a, b) => b.mass - a.mass)[0], V3 = [...M].sort((a, b) => b.mval - a.mval)[0];
  out.push(`## Chi sta trascinando la squadra\n\nCon ${dec(M[0].mpt)} punti di media il miglior marcatore stagionale è ${linkG(M[0].nome)}, davanti a ${linkG(M[1].nome)} (${dec(M[1].mpt)}) e ${linkG(M[2].nome)} (${dec(M[2].mpt)}). ${linkG(R3.nome)} è il primo rimbalzista (${dec(R3.mrimb)}), ${linkG(A3.nome)} il primo assistman (${dec(A3.mass)}). La valutazione media più alta è di ${linkG(V3.nome)}, ${dec(V3.mval)}.`);
  out.push(`## I prossimi impegni\n\n${poi.map((p) => `- ${giornoLungo(p.data)}, ore ${ora(p.data)}: ${linkP(p, nome(p))} (${turno(p)}), ${dove(p)}.`).join('\n')}\n\nIl programma completo è nel [calendario della Maxima Roma](/partite/).`);
  return { titolo: `Maxima Roma, il punto al ${giornoCorto(ora_)}: classifica, numeri e prossime partite`, titoloSeo: `Maxima Roma: classifica e prossime partite al ${giornoCorto(ora_)}`,
    sommario: `Il punto sulla Maxima Roma al ${giornoCorto(ora_)}: risultati, classifica di Serie A ed EuroCup, migliori giocatori e prossime partite.`,
    categoria: 'analisi', tipo: 'punto', partita: '', corpo: out.join('\n\n') };
}
