// Pezzi comuni alle immagini generate (copertine /og/ e grafiche /social/): caratteri, colori, campo.
import fs from 'node:fs'; import path from 'node:path';
const leggi = (f) => fs.readFileSync(path.resolve(`src/font/${f}.ttf`));
// Inter in due pezzi (latino ed esteso, per nomi come Šiauliai): satori passa al secondo quando manca un segno.
export const fonts = [['Forte', 'inter-750', 700], ['ForteEst', 'inter-est-750', 700], ['Testo', 'inter-600', 600], ['TestoEst', 'inter-est-600', 600]].map(([name, f, weight]) => ({ name, weight, style: 'normal', data: leggi(f) }));
export const h = (style, children) => ({ type: 'div', props: { style: { display: 'flex', ...style }, children } });
export const svg = (w, hh, dentro, style = {}) => ({ type: 'img', props: { width: w, height: hh, src: `data:image/svg+xml;base64,${Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${hh}" viewBox="0 0 ${w} ${hh}">${dentro}</svg>`).toString('base64')}`, style: { position: 'absolute', ...style } } });
// Colori neutri: legno chiaro e grafite, mai i colori delle squadre.
// f = fondo, t = testo, a = accento, g = barre in secondo piano, v = vernice delle aree, p = punteggio di chi perde
export const C = {
  legno: { f: '#edca98', t: '#1d1d1f', a: '#1d1d1f', g: '#b48f60', v: '#1d1d1f', p: '#76562c' },
  grafite: { f: '#1d1d1f', t: '#fff', a: '#eac692', g: '#77777c', v: '#3a3a3c', p: '#fff' },
};
/** Area con la lunetta: la stessa forma dei campi e delle figurine del sito. verso = 1 da sinistra, -1 da destra. */
export const area = (x, y, l, alto, verso, colore, riga = '#fff', tratto = 9) => { const r = alto / 2, d = (l - r) * verso; return `<path d="M${x} ${y}h${d}a${r} ${r} 0 0 ${verso > 0 ? 1 : 0} 0 ${alto}h${-d}" fill="${colore}" stroke="${riga}" stroke-width="${tratto}"/>`; };
