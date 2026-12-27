// Logo di Parquet Capitale: un pallone da basket con la sciarpa del tifoso. Disegno originale.
export function logo({ id = 'l', titolo = '' } = {}) {
  const lembo = (tr, h) => `<g transform="${tr}"><path d="M-37 0h74v${h}h-74z" fill="url(#${id}n)" stroke="#fff3d6" stroke-width="7" stroke-linejoin="round"/><path d="M-34 ${h - 50}h68v13h-68zM-34 ${h - 27}h68v13h-68z" fill="url(#${id}o)"/><path d="${[-29, -15, 0, 15, 29].map((x) => `M${x} ${h + 5}v20`).join('')}" stroke="#e9b23c" stroke-width="8" stroke-linecap="round"/></g>`;
  const fascia = 'M50 214C128 296 384 296 462 214L478 312C392 408 120 408 34 312z';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" ${titolo ? `role="img" aria-label="${titolo}"` : 'aria-hidden="true"'}><defs>
<radialGradient id="${id}b" cx=".36" cy=".24" r=".88"><stop offset="0" stop-color="#ffc682"/><stop offset=".36" stop-color="#f58d2d"/><stop offset=".76" stop-color="#cd590d"/><stop offset="1" stop-color="#7d2f04"/></radialGradient>
<linearGradient id="${id}n" x1="0" x2="1"><stop offset="0" stop-color="#0c0c0d"/><stop offset=".4" stop-color="#34343a"/><stop offset="1" stop-color="#0c0c0d"/></linearGradient>
<linearGradient id="${id}o" x1="0" x2="1"><stop offset="0" stop-color="#b57a12"/><stop offset=".42" stop-color="#ffd467"/><stop offset="1" stop-color="#b0740c"/></linearGradient>
<clipPath id="${id}c"><circle cx="256" cy="224" r="208"/></clipPath><clipPath id="${id}f"><path d="${fascia}"/></clipPath></defs>
<circle cx="256" cy="224" r="208" fill="url(#${id}b)"/>
<g clip-path="url(#${id}c)" fill="none" stroke="#2a1204" stroke-width="12"><path d="M256 0v450M40 170c130-46 302-46 432 0M104 40c96 90 96 290 0 380M408 40c-96 90-96 290 0 380"/><path d="${fascia}" fill="#1a0b02" stroke="none" opacity=".35" transform="translate(0 14)"/></g>
${lembo('translate(420 318) rotate(-13)', 128)}${lembo('translate(376 340) rotate(9)', 118)}
<path d="${fascia}" fill="url(#${id}n)" stroke="#fff3d6" stroke-width="7" stroke-linejoin="round"/>
<g clip-path="url(#${id}f)" fill="none" stroke="url(#${id}o)" stroke-width="13"><path d="M44 236C126 318 386 318 468 236M34 290C120 386 392 386 478 290"/></g>
<rect x="352" y="238" width="86" height="122" rx="24" transform="rotate(-14 395 299)" fill="url(#${id}n)" stroke="#fff3d6" stroke-width="7"/>
<path d="M154 352V289h27a21 21 0 0 1 0 42h-27M293 299a32 32 0 1 0 0 43" fill="none" stroke="#fff" stroke-width="19" stroke-linejoin="round" stroke-linecap="round"/>
</svg>`;
}
