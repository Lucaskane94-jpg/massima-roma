// Segnala gli articoli nuovi ai motori che usano IndexNow (Bing, Yandex, Seznam). La chiave è pubblica per natura.
import fs from 'node:fs';
const KEY = 'e268078e1327b5eb511c34850b2cd3b5', { url } = JSON.parse(fs.readFileSync(new URL('../src/site.json', import.meta.url)));
const lista = process.argv.slice(2).map((a) => `${url}/articoli/${a}/`);
// Se la pagina esiste già (la diretta che diventa risultato), aspetto che vada online la versione nuova.
if ((await fetch(lista[0])).ok) await new Promise((r) => setTimeout(r, 25000));
for (let i = 0; i < 40; i++) { if ((await fetch(lista[0])).ok) break; await new Promise((r) => setTimeout(r, 3000)); }
const r = await fetch('https://api.indexnow.org/indexnow', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ host: new URL(url).host, key: KEY, keyLocation: `${url}/${KEY}.txt`, urlList: [...lista, `${url}/`, `${url}/classifica/`] }) });
console.log('IndexNow', r.status, lista.length, 'articoli');
// Google legge gli avvisi del feed RSS da questo hub: è il modo consentito per segnalare notizie fresche.
const h = await fetch('https://pubsubhubbub.appspot.com/', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ 'hub.mode': 'publish', 'hub.url': `${url}/rss.xml` }) });
console.log('Hub del feed', h.status);
