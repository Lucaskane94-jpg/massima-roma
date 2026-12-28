// Aggiorna i dati, scrive gli articoli automatici e prepara il radar degli spunti.
// Uso: node scripts/aggiorna.mjs            un giro solo
//      node scripts/aggiorna.mjs --attendi  se una partita sta per finire, resta in ascolto fino al risultato
import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto';
import { execFileSync, spawnSync } from 'node:child_process';
import { leggi, sirena } from './fonti.mjs';
import { diretta } from './diretta.mjs';
import * as T from './testi.mjs';

const RAD = path.resolve(import.meta.dirname, '..'), DATI = `${RAD}/src/data/stagione.json`, ART = `${RAD}/src/content/articoli`, SPUNTI = `${RAD}/src/data/spunti.json`;
const leggiJson = (f, r) => (fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : r);
const scrivi = (f, o) => { const t = JSON.stringify(o, null, 1) + '\n'; if (fs.existsSync(f) && fs.readFileSync(f, 'utf8') === t) return false; fs.writeFileSync(f, t); return true; };
const impronta = (s) => crypto.createHash('sha1').update(s.replace(/\s+/g, ' ').trim()).digest('hex').slice(0, 12);
const ORA = 36e5, GIORNO = 24 * ORA, pausa = (ms) => new Promise((r) => setTimeout(r, ms));
const y = (s) => JSON.stringify(s);

/** Scrive o aggiorna un articolo. Se una persona lo ha modificato in Pages CMS non lo tocca più. */
export function salva(file, a, adesso = new Date()) {
  const f = `${ART}/${file}.md`, segno = impronta(a.titolo + a.sommario + a.corpo); let data = adesso.toISOString(), bozza = false;
  if (fs.existsSync(f)) {
    const [, testa, corpo] = fs.readFileSync(f, 'utf8').match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
    const campo = (k) => { const v = testa.match(new RegExp(`^${k}: *(.*)$`, 'm'))?.[1].trim(); if (v === undefined) return v; try { return JSON.parse(v); } catch { return v.replace(/^'|'$/g, ''); } };
    const vecchia = campo('impronta');
    if (vecchia === segno) return false;
    if (vecchia !== impronta(campo('titolo') + campo('sommario') + corpo.trim())) return false; // modificato a mano
    data = campo('data'); bozza = campo('bozza') === true;
  }
  fs.mkdirSync(ART, { recursive: true });
  fs.writeFileSync(f, `---\ntitolo: ${y(a.titolo)}\ntitoloSeo: ${y(a.titoloSeo)}\nsommario: ${y(a.sommario)}\ncategoria: ${y(a.categoria)}\ntipo: ${y(a.tipo)}\ndata: ${y(data)}\naggiornato: ${y(adesso.toISOString())}\npartita: ${y(a.partita)}\nbozza: ${bozza}\nautomatico: true\nimpronta: ${y(segno)}\n---\n\n${a.corpo}\n`);
  return true;
}

const giornoSett = (d) => new Intl.DateTimeFormat('en-US', { timeZone: 'Europe/Rome', weekday: 'short' }).format(d);
export function articoli(d, adesso = new Date()) {
  const tv = leggiJson(`${RAD}/src/data/tv.json`, {}), nuovi = [], t = +adesso;
  for (const p of d.partite) {
    const dt = +new Date(p.data) - t;
    // Presentazione: da cinque giorni prima fino alla palla a due.
    if (!p.finita && p.confermata && dt > 0 && dt < 5 * GIORNO) { const n = `${p.slug}-dove-vederla`; if (salva(n, T.presentazione(d, p, tv[p.slug]), adesso)) nuovi.push(n); }
    // Risultato: appena i conti del tabellino tornano; per tre giorni segue le correzioni ufficiali.
    if (p.finita && p.verificata && -dt < 3 * GIORNO) { const n = `${p.slug}-risultato-tabellino`; if (new Date(p.data) >= new Date(leggiJson(`${RAD}/src/site.json`).avvio) || fs.existsSync(`${ART}/${n}.md`)) if (salva(n, T.risultato(d, p), adesso)) nuovi.push(n); }
  }
  // Il punto: ogni lunedì. Resta fermo una volta uscito, perché è una fotografia di quel giorno.
  const n = `maxima-roma-il-punto-${T.giornoISO(adesso)}`;
  if ((giornoSett(adesso) === 'Mon' || process.argv.includes('--punto')) && !fs.existsSync(`${ART}/${n}.md`)) { const a = T.punto(d, adesso); if (a && salva(n, a, adesso)) nuovi.push(n); }
  return nuovi;
}

// ---------- radar: titoli degli altri come spunto privato, mai pubblicati ----------
const CALDE = /ufficiale|firma|ingaggi|mercato|infortun|stop|rientr|biglietti|abbonament|licenza|nba europe|totti|matiasic|cotelli|palaeur|rinnov|esonero|taglia|addio|arriva/i;
const NO = /quote|pronostic|scommess|bet|bonus|hill|snai|sisal|sofascore|highlights/i;
async function radar() {
  try {
    const x = await (await fetch('https://news.google.com/rss/search?q=%22Maxima+Roma%22+when:2d&hl=it&gl=IT&ceid=IT:it', { signal: AbortSignal.timeout(15000) })).text();
    const dec = (s) => s.replace(/<!\[CDATA\[|\]\]>/g, '').replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
    const v = [...x.matchAll(/<item>([\s\S]*?)<\/item>/g)].map(([, i]) => { const g = (k) => dec(i.match(new RegExp(`<${k}[^>]*>([\\s\\S]*?)</${k}>`))?.[1] || ''); return { titolo: g('title').replace(/ - [^-]*$/, ''), fonte: g('source'), data: new Date(g('pubDate')).toISOString(), link: g('link') }; })
      .filter((s) => CALDE.test(s.titolo) && !NO.test(s.titolo + s.fonte));
    const prima = leggiJson(SPUNTI, { spunti: [] }).spunti, visti = new Set(), tutti = [];
    for (const s of [...v, ...prima].sort((a, b) => b.data.localeCompare(a.data))) { const k = s.titolo.toLowerCase().slice(0, 60); if (!visti.has(k)) { visti.add(k); tutti.push(s); } }
    scrivi(SPUNTI, { spunti: tutti.slice(0, 40) });
  } catch (e) { console.log('Radar non disponibile:', e.message); }
}

// ---------- pubblicazione immediata, senza aspettare la fine del processo ----------
const git = (...a) => execFileSync('git', a, { cwd: RAD, encoding: 'utf8' });
function pubblica(nuovi, messaggio) {
  if (!process.env.GITHUB_ACTIONS) return;
  git('config', 'user.name', 'Lucaskane94-jpg'); git('config', 'user.email', '270940623+Lucaskane94-jpg@users.noreply.github.com');
  git('add', 'src/data', 'src/content');
  if (git('diff', '--cached', '--name-only').trim()) git('commit', '-m', messaggio);
  for (let i = 1; ; i++) { try { git('pull', '--rebase', '-X', 'theirs'); git('push'); break; } catch (e) { spawnSync('git', ['rebase', '--abort'], { cwd: RAD }); if (i >= 4) throw e; spawnSync('sleep', ['2']); } }
  console.log(new Date().toISOString(), 'Inviato:', messaggio);
  if (nuovi.length) spawnSync('node', ['scripts/indexnow.mjs', ...nuovi], { cwd: RAD, stdio: 'inherit', timeout: 180000 });
}
/** Alla sirena scrive subito l'articolo della partita, senza rileggere calendari e classifiche. */
export async function lampo(dati, p, leggiSirena = sirena) {
  const x = await leggiSirena(p); if (!x) return null;
  const nuovi = { ...dati, partite: dati.partite.map((q) => (q.id === p.id ? x : q)) }, n = `${p.slug}-risultato-tabellino`;
  const cambiato = salva(n, x.verificata ? T.risultato(nuovi, x) : T.lancio(x)); scrivi(DATI, nuovi);
  return { dati: nuovi, partita: x, nuovi: cambiato ? [n] : [] };
}

/** Pagina della diretta: la riscrivo solo all'inizio e a ogni quarto chiuso. Il punteggio vivo lo legge il browser da /api/diretta. */
let quartiScritti = -1;
export async function live(p) {
  const n = `${p.slug}-risultato-tabellino`, f = `${ART}/${n}.md`; if (fs.existsSync(f) && !/^tipo: "?diretta/m.test(fs.readFileSync(f, 'utf8'))) return [];
  let s = null; try { s = await diretta(p.id); } catch (e) { console.log('Diretta:', e.message); }
  if (s?.finita) return []; // alla sirena ci pensa lampo
  const fatti = T.capitoli(p, s).length; if (fatti <= quartiScritti) return [];
  quartiScritti = fatti; const c = s && { aggiornamenti: T.capitoli(p, s) }, FD = `${RAD}/src/data/dirette.json`, vecchi = leggiJson(FD, {})[p.slug]?.aggiornamenti || [];
  if (c) c.aggiornamenti.forEach((x, i) => { x.ora = vecchi[i]?.ora || new Date().toISOString(); });
  scrivi(FD, { [p.slug]: c || { aggiornamenti: [] } });
  return salva(n, T.inDiretta(p, s)) ? [n] : [];
}

async function giro() {
  const prima = leggiJson(DATI, { partite: [] }), { dati, avvisi } = await leggi(prima);
  if (!dati.partite.length) throw new Error('Nessuna partita letta: non tocco nulla.');
  avvisi.forEach((a) => console.log('ATTENZIONE', a));
  scrivi(DATI, dati); const nuovi = articoli(dati);
  console.log(nuovi.length ? `Articoli scritti o aggiornati: ${nuovi.join(', ')}` : 'Nessun articolo da aggiornare.');
  return { dati, nuovi };
}

if (process.argv[1] === import.meta.filename) {
  let { dati, nuovi } = await giro(); const tutti = new Set(nuovi);
  if (process.argv.includes('--attendi')) {
    // Gli orari di GitHub saltano anche per ore: se si gioca entro 15 ore resto acceso, aspetto e a fine turno passo il testimone a un nuovo avvio.
    // Prima della fine dormo. Da 75 minuti dopo la palla a due guardo solo quella partita: ogni 30 secondi, poi ogni 10.
    const min = (p) => (Date.now() - new Date(p.data)) / 6e4, limite = Date.now() + 300 * 6e4;
    const attesa = () => dati.partite.find((p) => p.confermata && !p.verificata && min(p) > -900 && min(p) < 200);
    if (nuovi.length) try { pubblica(nuovi, 'Aggiornamento automatico'); tutti.clear(); } catch (e) { console.log(e.message); }
    let p, uscita = false, completo = Date.now();
    while ((p = attesa()) && Date.now() < limite) {
      // Dalla mezz'ora prima fino al finale tengo viva la pagina della diretta.
      if (min(p) >= -30) try { const v = await live(p); if (v.length) pubblica(v, `Diretta ${T.nome(p)}`); } catch (e) { console.log(e.message); }
      if (min(p) >= -30 && min(p) < 75) { await pausa(20000); continue; }
      if (min(p) < 75) { const m = Math.min(-30 - min(p), 30, (limite - Date.now()) / 6e4 + 0.1); console.log(`${p.slug}: ricontrollo tra ${Math.ceil(m)} minuti`); await pausa(m * 6e4); continue; }
      await pausa(min(p) < 92 ? 30000 : 10000);
      try {
        const x = await lampo(dati, p);
        if (x) { dati = x.dati; if (x.nuovi.length) { uscita = true; console.log(new Date().toISOString(), 'Sirena:', p.slug); pubblica(x.nuovi, `${T.nome(x.partita)} ${x.partita.punti.join('-')}`); } }
        // Rete di sicurezza: ogni cinque minuti un giro completo, se la lettura veloce non basta.
        else if (Date.now() - completo > 3e5) { completo = Date.now(); ({ dati, nuovi } = await giro()); if (nuovi.length) { uscita = true; pubblica(nuovi, 'Aggiornamento automatico'); } }
      } catch (e) { console.log(e.message); }
    }
    // Dopo la partita: classifica e correzioni ufficiali, dopo 3, 10 e 25 minuti.
    if (uscita && !p) for (const m of [3, 7, 15]) { await pausa(m * 6e4); try { ({ dati, nuovi } = await giro()); pubblica(nuovi, 'Classifica e correzioni'); } catch (e) { console.log(e.message); } }
    if (p && process.env.GITHUB_OUTPUT) fs.appendFileSync(process.env.GITHUB_OUTPUT, 'ancora=si\n');
  }
  await radar();
  if (process.env.GITHUB_OUTPUT) fs.appendFileSync(process.env.GITHUB_OUTPUT, `articoli=${[...tutti].join(' ')}\n`);
}
