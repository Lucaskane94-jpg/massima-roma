// Fa girare il logo: 25 fotogrammi in una griglia 5x5, 0 = P, 12 = tre quarti, 24 = C.
// Parte a pagina caricata. Fermo con "riduci movimento", risparmio dati o rete lenta: in quei casi lo sprite non si scarica nemmeno.
const N = 24, conn = (navigator as any).connection;
const fermo = () => matchMedia('(prefers-reduced-motion: reduce)').matches || conn?.saveData || /2g/.test(conn?.effectiveType || '');
const dolce = (x: number) => (x < 0.5 ? 2 * x * x : 1 - (2 - 2 * x) ** 2 / 2);
// tre quarti, C, P, tre quarti: [durata, da, a]
const GIRO = [[620, 12, 24], [240, 24, 24], [1050, 24, 0], [240, 0, 0], [620, 0, 12]];

function prepara(el: HTMLElement) {
  let foglio: HTMLElement | null = null, carica: Promise<void> | null = null, gira = false, ultimo = 12;
  const mostra = (n: number) => { const f = Math.max(0, Math.min(N, Math.round(n))); if (f === ultimo || !foglio) return; ultimo = f; foglio.style.backgroundPosition = `${(f % 5) * 25}% ${Math.floor(f / 5) * 25}%`; };
  const pronto = () => (carica ||= new Promise((ok) => { const im = new Image(); im.onload = () => { foglio = document.createElement('i'); foglio.style.backgroundImage = `url(${im.src})`; el.append(foglio); el.classList.add('vivo'); ok(); }; im.src = el.dataset.foto!; }));
  const posa = () => (el.dataset.gira === 'scorri' ? 12 + 12 * Math.sin(scrollY / 420) : 12);
  const giro = async () => {
    if (gira || fermo()) return; gira = true; await pronto(); let i = 0, t0 = performance.now();
    const passo = (t: number) => { const [d, a, b] = GIRO[i], x = Math.min(1, Math.max(0, (t - t0) / d)); mostra(a + (b - a) * dolce(x)); if (x === 1) { i++; t0 = t; } if (i < GIRO.length) requestAnimationFrame(passo); else { gira = false; mostra(posa()); } };
    requestAnimationFrame(passo);
  };
  const a = el.closest('a') || el;
  a.addEventListener('pointerenter', (e) => { if ((e as PointerEvent).pointerType === 'mouse') giro(); });
  a.addEventListener('focus', () => { if (a.matches(':focus-visible')) giro(); });
  if (el.dataset.gira === 'scorri') { let chiesto = false; addEventListener('scroll', () => { if (chiesto || gira || fermo()) return; chiesto = true; pronto().then(() => requestAnimationFrame(() => { chiesto = false; if (!gira) mostra(posa()); })); }, { passive: true }); }
  if (el.dataset.gira === 'piede') { new IntersectionObserver((v, o) => { if (v[0].isIntersecting) { o.disconnect(); giro(); } }, { threshold: 0.6 }).observe(el); return; }
  try { if (sessionStorage.getItem('giro')) return; sessionStorage.setItem('giro', '1'); } catch {}
  giro();
}
const via = () => (window.requestIdleCallback || ((f: any) => setTimeout(f, 300)))(() => { if (!fermo()) document.querySelectorAll<HTMLElement>('.pc').forEach(prepara); });
if (document.readyState === 'complete') via(); else addEventListener('load', via);
