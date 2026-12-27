// Le partite che meritano una grafica: le ultime due giocate e le prossime due.
import { giocate, future, nome, vinta, avv, decide, giornoLungo, ora, COMP, D } from './dati';
const tag = '#MaximaRoma #basket #Roma';
export const grafiche = [
  ...future.filter((p) => p.confermata).slice(0, 2).map((p) => { const x: any = decide(D, p)?.dato; return { id: `prima-${p.slug}`, p, tipo: 'prima', dato: x, testo: `${nome(p)}, ${COMP[p.comp]}.\n${giornoLungo(p.data)}, ore ${ora(p.data)}${p.tv.length ? `, in diretta su ${p.tv.join(' e ')}` : ''}.\n${x ? `\nIl numero: ${x.grande}, ${x.piccolo}.\n` : ''}\nNumeri, orario e TV su parquetcapitale.it\n\n${tag} #${p.comp === 'eurocup' ? 'EuroCup' : 'LBA'}` }; }),
  ...giocate.slice(-2).reverse().map((p) => { const b = [...p.box[p.inCasa ? 'casa' : 'ospite'].righe].sort((a: any, z: any) => z.pt - a.pt || z.val - a.val)[0]; return { id: `dopo-${p.slug}`, p, tipo: 'dopo', dato: { grande: `${b.pt} punti`, piccolo: `${b.nome}, il miglior marcatore di Roma` }, testo: `${nome(p)} ${p.punti.join('-')}.\n${vinta(p) ? 'Vittoria' : 'Sconfitta'} della Maxima contro ${avv(p).breve} in ${COMP[p.comp]}. ${b.nome} chiude con ${b.pt} punti.\n\nChi è stato il migliore per te?\n\nTabellino e pagelle su parquetcapitale.it\n\n${tag} #${p.comp === 'eurocup' ? 'EuroCup' : 'LBA'}` }; }),
];
