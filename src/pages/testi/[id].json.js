// Testo pulito di ogni articolo: lo legge /api/chiedi per rispondere solo su contenuti nostri.
import { articoli } from '../../lib/dati';
export async function getStaticPaths() { return (await articoli()).filter((a) => a.data.tipo !== 'diretta').map((a) => ({ params: { id: a.id }, props: { a } })); }
const pulito = (t) => t.replace(/<[^>]+>/g, ' ').replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/^\|[\s|:-]+\|$/gm, '').replace(/[#*]/g, '').replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim();
export const GET = ({ props: { a } }) => new Response(JSON.stringify({ titolo: a.data.titolo, testo: `${a.data.sommario}\n\n${pulito(a.body || '')}`.slice(0, 8600) }), { headers: { 'Content-Type': 'application/json; charset=utf-8' } });
