import { type Medalj } from './medaljer';

const BLACK = '#3a220d', K = `stroke="${BLACK}" stroke-linejoin="round" stroke-linecap="round" stroke-width="3.6"`;
const KORT = import.meta.glob<string>('./kapitel/*.jpg', { eager: true, query: '?url', import: 'default' });

/** Ett ben. */
const ben = (x: number, y: number, s: number, v: number, f = '#ffc933') => `<g transform="translate(${x} ${y}) rotate(${v}) scale(${s})"><path d="M-16-7a9 9 0 1 0-10 7 9 9 0 1 0 10 7h32a9 9 0 1 0 10-7 9 9 0 1 0-10-7z" fill="${f}" ${K} stroke-width="${3.6 / s}"/></g>`;
/** En tass. */
const tass = (x: number, y: number, s: number, f: string, v = 0) => `<g transform="translate(${x} ${y}) rotate(${v}) scale(${s})" ${K} stroke-width="${3.6 / s}" fill="${f}"><path d="M-16 11c0-9 8-15 16-15s16 6 16 15c0 8-6 10-16 10s-16-2-16-10z"/>${[[-20, -5, -20], [-7.5, -16, -6], [7.5, -16, 6], [20, -5, 20]].map(([a, b, r]) => `<ellipse cx="${a}" cy="${b}" rx="5.8" ry="7.6" transform="rotate(${r} ${a} ${b})"/>`).join('')}</g>`;
const stjarna = (x: number, y: number, r: number, f: string) => `<path d="M${Array.from({ length: 10 }, (_, n) => { const a = (n * Math.PI) / 5 - Math.PI / 2, q = n % 2 ? r * 0.48 : r; return `${(x + Math.cos(a) * q).toFixed(1)} ${(y + Math.sin(a) * q).toFixed(1)}`; }).join('L')}z" fill="${f}" ${K}/>`;
const krona = (y: number, s = 1) => `<g transform="translate(0 ${y}) scale(${s})"><path d="M-17 8-21-12-9-3 0-17 9-3 21-12 17 8z" fill="#ffc933" ${K} stroke-width="${3.6 / s}"/><circle cy="1" r="3" fill="#ec6a55"/></g>`;
const not = (x: number, y: number, f: string) => `<g ${K}><path d="M${x + 6} ${y}v-27q9 1 11 10" fill="none" stroke-width="5"/><ellipse cx="${x}" cy="${y}" rx="8.5" ry="6.6" transform="rotate(-18 ${x} ${y})" fill="${f}"/></g>`;
const upp = (x: number, y: number, f: string) => `<path d="M${x} ${y}l-14 15h7v15h14v-15h7z" fill="${f}" ${K}/>`;
const nos = (x: number, y: number, f: string) => `<g transform="translate(${x} ${y}) scale(0.44) translate(-50 -40)"><path d="M50 0c29 0 50 13 50 32 0 23-29 50-50 50S0 55 0 32C0 13 21 0 50 0z" fill="${f}" stroke="${BLACK}" stroke-width="8.2"/><path d="M29 43q-4-15 10-10 7 5 2 15zm42 0q4-15-10-10-7 5-2 15z" fill="${BLACK}"/><path d="M27 14q22-8 44-1" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="7" stroke-linecap="round"/></g>`;
const BLATT = '#2f8fe0', GULT = '#f2a91e';

/** Bakgrunden och bilden mitt i medaljen, ritade runt (0, 0) i en cirkel med radien 33. */
const BILDER: Record<string, [bak: string, bild: string]> = {
  myrstopp: ['#bfe08a', `${ben(0, -13, 0.72, -10)}<g ${K}><path d="M-13 13l-6 11M-1 15v11M11 13l6 11M20 3l7-7M17 1l2-9" fill="none"/><ellipse cx="-14" cy="9" rx="10" ry="8" fill="#a3522d"/><circle cy="9" r="6" fill="#a3522d"/><circle cx="14" cy="6" r="8" fill="#a3522d"/></g><circle cx="17" cy="5" r="1.8" fill="#fff"/>`],
  appelsaker: ['#ffe3a0', `<path d="M-1-9C-12-17-25-8-22 6c2 13 13 20 22 15 9 5 20-2 22-15C25-8 12-17-1-9z" fill="#e4503a" ${K}/><path d="M0-9q-1-8 4-14" fill="none" ${K}/><path d="M4-16q10-9 17-3-6 9-17 3z" fill="#7cc04b" ${K}/><path d="M-14-1q1-6 6-7" fill="none" stroke="#fff" stroke-opacity=".75" stroke-width="3.6" stroke-linecap="round"/>`],
  tyst: ['#31406e', `<path d="M0-22c16 0 24 11 24 25S14 28 0 28-24 17-24 3-16-22 0-22z" fill="#9a6a45" ${K}/><path d="M-22-12-20-27-7-20M22-12 20-27 7-20" fill="#9a6a45" ${K}/><g fill="#f0d9b0" ${K}><circle cx="-10" cy="-3" r="9.5"/><circle cx="10" cy="-3" r="9.5"/></g><path d="M-15-2q5 5 10 0M5-2q5 5 10 0" fill="none" ${K}/><path d="M-4 7h8l-4 7z" fill="#f2a91e" ${K}/>`],
  hajfritt: ['#8fd3f2', `<path d="M-19 17C-13-3 0-18 17-21 10-9 13 6 19 17z" fill="#6f8ba6" ${K}/><path d="M-36 17q9-8 18 0t18 0 18 0 18 0v20h-72z" fill="#2f7fc0" ${K}/><path d="M-2-2q-6 5-9 13" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="3.4" stroke-linecap="round"/>`],
  bubbelkung: ['#fff0c2', `<circle cy="-3" r="22" fill="#ff8fc0" ${K}/><path d="M-12-9q3-9 12-10" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/><circle cx="12" cy="7" r="2.6" fill="#fff" fill-opacity=".8"/><path d="M-6 19q6 5 12 0l-3 9h-6z" fill="#ff6fae" ${K}/>`],
  snobollskung: ['#9cc9ef', `<circle cy="9" r="18" fill="#fff" ${K}/><path d="M-10 15q4 6 11 6" fill="none" stroke="#b7d2ea" stroke-width="4" stroke-linecap="round"/>${krona(-14, 0.82)}`],
  stjarnfangare: ['#3a3763', `<ellipse rx="29" ry="29" fill="none" stroke="${BLACK}" stroke-width="10"/><ellipse rx="29" ry="29" fill="none" stroke="#ffd95e" stroke-width="4.5" stroke-dasharray="9 6"/>${stjarna(0, 1, 20, '#fff2a8')}`],
  lysandevag: ['#5a3b2c', `<path d="M-6 6h12l-3 24h-6z" fill="#b57f49" ${K}/><path d="M-9 1h18l-2 8H-7z" fill="#7a4a24" ${K}/><path d="M0-27c12 10 13 17 11 23-2 5-6 6-11 6s-9-1-11-6c-2-7 5-9 4-16 5 2 7 0 7-7z" fill="#ff9a2e" ${K}/><path d="M0-12c5 5 5 8 4 11-1 2-7 2-8 0-1-4 3-5 4-11z" fill="#ffe27a"/>`],
  snabbast: ['#a9d977', `<path d="M0 26C-9 26-14 18-9 9l-12-16c-4-6 2-11 7-6L-6-5-7-23c0-8 14-8 14 0L6-5l8-8c5-5 11 0 7 6L9 9c5 9 0 17-9 17z" fill="#8a5a36" ${K}/>`],
  stolsmastare: ['#f4c7a1', `<g transform="translate(5 0)"><rect x="-13" y="-25" width="24" height="23" rx="7" fill="#2f8fe0" ${K}/><rect x="-16" y="2" width="30" height="9" rx="4.5" fill="#2f8fe0" ${K}/><path d="M-1 11v8M-13 24l12-6 12 6" fill="none" ${K}/><circle cx="-13" cy="25" r="3.4" fill="${BLACK}"/><circle cx="11" cy="25" r="3.4" fill="${BLACK}"/></g><path d="M-27-14h7M-30-3h9M-27 8h6" fill="none" ${K}/>`],
  skal: ['#ffd9a0', `<path d="M-27 3h54l-5 18q-1 4-6 4h-32q-5 0-6-4z" fill="#ec6a55" ${K}/><ellipse cy="3" rx="27" ry="7.5" fill="#8fd3f2" ${K}/><path d="M-11-25q8 10 0 14-8-4 0-14z" fill="${BLATT}" ${K}/><path d="M11-25q8 10 0 14-8-4 0-14z" fill="${GULT}" ${K}/>`],
  takt: ['#fff0c2', `${upp(-15, -18, BLATT)}${upp(15, -18, GULT)}<path d="M-27 20q27 7 54 0" fill="none" ${K}/>`],
  duett: ['#f7b9b0', `${not(-17, 16, BLATT)}${not(7, 12, GULT)}`],
  lerbad: ['#ffe08f', `<path d="M-27 10c-6-9 5-13 6-19 2-9 13-5 18-11 7-8 15 0 14 7 0 6 13 5 14 14 1 7-6 8-8 13-3 8-12 3-19 7-9 5-19 2-25-11z" fill="#7a4d2b" ${K}/>${tass(0, 4, 0.62, '#b98558', 8)}`],
  torra: ['#fff0c2', `<g ${K} stroke-width="4.4" stroke="#f2a91e">${Array.from({ length: 10 }, (_, n) => { const a = (n * Math.PI) / 5; return `<path d="M${(Math.sin(a) * 26).toFixed(1)} ${(Math.cos(a) * 26).toFixed(1)}L${(Math.sin(a) * 30).toFixed(1)} ${(Math.cos(a) * 30).toFixed(1)}"/>`; }).join('')}</g>${tass(0, 1, 0.78, '#cfa673')}`],
  tvanosar: ['#ffe08f', `${nos(-9, -10, '#4d4148')}${nos(9, 12, '#b0605a')}`],
  guldnosar: ['#8fc7e8', `${ben(-2, -14, 0.62, -14)}${ben(2, 1, 0.62, 10)}${ben(-1, 16, 0.62, -8)}`],
  allahundra: ['#ffe9a8', `<text y="7" text-anchor="middle" font-family="Fredoka, sans-serif" font-weight="700" font-size="32" letter-spacing="-1" fill="#f7b52a" stroke="${BLACK}" stroke-width="7" paint-order="stroke" stroke-linejoin="round">100</text>${ben(0, 20, 0.5, -4)}`],
  benrika: ['#c9e6a5', `${[[-19, 5], [0, -7], [19, 5]].map(([x, y], n) => `<g transform="translate(${x} ${y})">${ben(0, 0, 0.62, 90 + (n - 1) * 12)}</g>`).join('')}`],
  vartenda: ['#c05b86', `<path d="M-23-12q23 40 46 0" fill="none" stroke="${BLACK}" stroke-width="16" stroke-linecap="round"/><path d="M-23-12q23 40 46 0" fill="none" stroke="#ffc933" stroke-width="8.6" stroke-linecap="round"/><path d="M-15-2l-3 5M-5 5l-1 6M5 5l1 6M15-2l3 5" stroke="#fff2c4" stroke-width="3" stroke-linecap="round"/><circle cy="19" r="9" fill="#ffc933" ${K}/>${ben(0, 19, 0.24, -20, '#fff2c4')}`],
};

let nr = 0;
/** En medalj i sitt band, till vänster blått och till höger gult: båda har vunnit den. */
export function medaljbild({ id, bana }: Medalj): string {
  const [bak, bild] = BILDER[id] ?? ['#ffe08f', ''], klipp = `m${nr++}`;
  const inne = bild || !bana ? bild : `<image href="${KORT[`./kapitel/${bana}.jpg`]}" x="-52" y="-34" width="104" height="68" preserveAspectRatio="xMidYMid slice"/>`;
  return `<svg viewBox="0 0 100 126" aria-hidden="true"><g ${K}><path d="M18 3h22l16 34-17 12z" fill="${BLATT}"/><path d="M82 3H60L44 37l17 12z" fill="${GULT}"/></g>
<circle cx="50" cy="80" r="43" fill="#f7b52a" ${K}/><circle cx="50" cy="80" r="39" fill="none" stroke="#fff2c4" stroke-width="3"/><clipPath id="${klipp}"><circle r="33"/></clipPath>
<g transform="translate(50 80)"><circle r="33" fill="${bak}"/><g clip-path="url(#${klipp})">${inne}</g><circle r="33" fill="none" ${K}/></g></svg>`;
}
/** Bilder som ingen medalj har, eller medaljer utan bild. Till testet. */
export const BILDNAMN = Object.keys(BILDER);
