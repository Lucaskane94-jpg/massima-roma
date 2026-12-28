// Mostra le risposte dell'AI come testo (mai come HTML): paragrafi, elenchi e grassetti.
export const nodo = (t: string, c = '', x = '') => { const n = document.createElement(t); if (c) n.className = c; n.textContent = x; return n; };
const PUNTO = /^([-*•]|\d+[.)])\s+/;
const righe = (el: HTMLElement, x: string) => x.split('**').forEach((p, i) => el.append(i % 2 ? nodo('strong', '', p) : p));
export const mostra = (el: HTMLElement, x: string) => {
  el.textContent = ''; let ul: HTMLElement | null = null;
  x.split('\n').map((r) => r.trim()).filter(Boolean).forEach((r) => {
    if (PUNTO.test(r)) { if (!ul) el.append((ul = nodo('ul'))); const li = nodo('li'); righe(li, r.replace(PUNTO, '')); ul.append(li); } else { ul = null; const p = nodo('p'); righe(p, r); el.append(p); }
  });
};
export const ERRORE = (e: unknown) => (e === 429 ? 'Hai fatto molte domande: riprova tra un\'ora.' : 'In questo momento non riesco a rispondere. Riprova più tardi.');
