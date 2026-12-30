// Pezzi comuni alle immagini generate (copertine /og/ e grafiche /social/): caratteri, colori, parquet, campo.
import fs from 'node:fs'; import path from 'node:path';
const leggi = (f) => fs.readFileSync(path.resolve(`src/font/${f}.ttf`));
export const fonts = [['Largo', 'anybody-largo', 800], ['Stretto', 'anybody-stretto', 800], ['Hanken', 'hanken-600', 600]].map(([name, f, weight]) => ({ name, weight, style: 'normal', data: leggi(f) }));
export const h = (style, children) => ({ type: 'div', props: { style: { display: 'flex', ...style }, children } });
export const svg = (w, hh, dentro, style = {}) => ({ type: 'img', props: { width: w, height: hh, src: `data:image/svg+xml;base64,${Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${hh}" viewBox="0 0 ${w} ${hh}">${dentro}</svg>`).toString('base64')}`, style: { position: 'absolute', ...style } } });
// f = fondo, t = testo, a = accento, g = barre in secondo piano, v = vernice delle aree
export const C = {
  legno: { f: '#e9bf85', t: '#1b1113', a: '#8a1c2c', g: '#c08d54', v: '#8a1c2c', asse: 1 },
  porpora: { f: '#8a1c2c', t: '#fff', a: '#f0b429', g: '#d99aa0', v: '#6d1321' },
  notte: { f: '#1b1113', t: '#fff', a: '#f0b429', g: '#8d787b', v: '#8a1c2c' },
};
/** Listelli di parquet, sempre uguali a parita' di misura. */
export const parquet = (w, hh, passo = 45) => { let n = 7, d = '', giunti = ''; const caso = () => (n = (n * 1103515245 + 12345) % 2147483648) / 2147483648;
  for (let y = 0; y < hh; y += passo) { let x = -caso() * 300; while (x < w) { const l = 260 + caso() * 380; d += `<path d="M${x.toFixed(0)} ${y}h${l.toFixed(0)}v${passo}h-${l.toFixed(0)}z" fill-opacity="${(caso() * 0.08).toFixed(3)}"/>`; x += l; giunti += `M${x.toFixed(0)} ${y}v${passo}`; } giunti += `M0 ${y}h${w}`; }
  return `${d}<path d="${giunti}" stroke="#000" stroke-opacity=".16" stroke-width="2" fill="none"/>`; };
/** Area con la lunetta: la stessa forma dei campi e delle figurine del sito. verso = 1 da sinistra, -1 da destra. */
export const area = (x, y, l, alto, verso, colore, riga = '#fff', tratto = 9) => { const r = alto / 2, d = (l - r) * verso; return `<path d="M${x} ${y}h${d}a${r} ${r} 0 0 ${verso > 0 ? 1 : 0} 0 ${alto}h${-d}" fill="${colore}" stroke="${riga}" stroke-width="${tratto}"/>`; };
