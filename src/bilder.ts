import type { Karaktar } from './karaktarer';

const BLACK = '#3a220d'; // samma mörkbruna kontur som i gränssnittet
/** Lika tjock linje som ramarna runt knapparna, hur stor bilden än ritas. */
const K = `stroke="${BLACK}" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke" style="stroke-width:var(--k)"`;
const L = `stroke="${BLACK}" stroke-width="3.2" stroke-linejoin="round" stroke-linecap="round"`;

/** Hundens ansikte ritat ur karaktärens data. */
export function ansikte(k: Karaktar): string {
  const { pals: p, ansikte: a } = k;
  const oron =
    a.oron === 'hangande'
      ? `<path d="M27 34C13 30 7 45 10 62c1 8 9 9 12 2 3-8 4-14 9-20z" fill="${p.mork}" ${L}/><path d="M73 34c14-4 20 11 17 28-1 8-9 9-12 2-3-8-4-14-9-20z" fill="${p.mork}" ${L}/>`
      : `<path d="M30 32C24 20 17 12 10 17c-6 5-3 17 4 24 4 3 8 2 10-1z" fill="${p.mork}" ${L}/><path d="M70 32c6-12 13-20 20-15 6 5 3 17-4 24-4 3-8 2-10-1z" fill="${p.mork}" ${L}/>`;
  const blas = a.blas === 'smal' ? 'M48 21c2 0 4 0 5 1 1 10 2 18 4 26H45c2-9 3-18 3-27z' : 'M46 20h8c1 12 5 22 13 32 6 8 4 22-6 27-7 3-15 3-22 0-10-5-12-19-6-27 8-10 12-20 13-32z';
  const kinder = a.blas === 'smal' ? `<ellipse cx="50" cy="65" rx="20" ry="16" fill="${p.brun}"/>` : `<ellipse cx="27" cy="59" rx="9" ry="11" fill="${p.brun}"/><ellipse cx="73" cy="59" rx="9" ry="11" fill="${p.brun}"/>`;
  const oga = (x: number) => `<ellipse cx="${x}" cy="48" rx="6.4" ry="7.4" fill="#17151a"/><ellipse cx="${x}" cy="48.5" rx="4.3" ry="5.2" fill="${p.oga}"/><circle cx="${x}" cy="49" r="2.7" fill="#17151a"/><circle cx="${x + 1.8}" cy="45.6" r="1.9" fill="#fff"/>`;
  return `<svg viewBox="0 0 100 100" role="img" aria-label="${k.namn}">${oron}
<clipPath id="h-${k.id}"><path d="M50 19c20 0 32 13 32 31 0 21-14 35-32 35S18 71 18 50c0-18 12-31 32-31z"/></clipPath>
<g clip-path="url(#h-${k.id})"><rect width="100" height="100" fill="${p.bas}"/>${kinder}<path d="${blas}" fill="${p.ljus}"/>
${a.ogonflack ? `<ellipse cx="31" cy="46" rx="13" ry="14" fill="${p.mork}"/>` : ''}<ellipse cx="32" cy="36" rx="4.6" ry="3" fill="${p.brun}"/><ellipse cx="68" cy="36" rx="4.6" ry="3" fill="${p.brun}"/></g>
<path d="M50 19c20 0 32 13 32 31 0 21-14 35-32 35S18 71 18 50c0-18 12-31 32-31z" fill="none" ${L}/>
${oga(33)}${oga(67)}<path d="M50 66v5c-3 5-9 5-12 2m12-2c3 5 9 5 12 2" fill="none" ${L}/><path d="M43 59c0-4 14-4 14 0 0 4-5 8-7 8s-7-4-7-8z" fill="${p.nos}" ${L}/>
${a.nosprick ? '<circle cx="46.5" cy="60" r="1.6" fill="#e59a94"/>' : ''}
<path d="M27 80q23 14 46 0" fill="none" class="halsband" stroke="${BLACK}" stroke-width="12.4" stroke-linecap="round"/><path d="M27 80q23 14 46 0" class="halsband" fill="none" stroke="${k.farg}" stroke-width="6" stroke-linecap="round"/></svg>`;
}

/** Spelarens form: våg eller droppe. Färg bär aldrig ensam betydelsen. */
export const form = (k: Karaktar) =>
  k.form === 'vag'
    ? `<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M4 16c5-8 11-8 16 0s11 8 16 0M4 29c5-8 11-8 16 0s11 8 16 0" fill="none" stroke="${BLACK}" stroke-width="9" stroke-linecap="round"/><path d="M4 16c5-8 11-8 16 0s11 8 16 0M4 29c5-8 11-8 16 0s11 8 16 0" fill="none" stroke="${k.farg}" stroke-width="4.5" stroke-linecap="round"/></svg>`
    : `<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M20 4c7 10 12 15 12 21a12 12 0 0 1-24 0c0-6 5-11 12-21z" fill="${k.farg}" ${L}/><path d="M14 26c0 4 3 6 6 6" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/></svg>`;

const svg = (vb: string, inre: string) => `<svg viewBox="${vb}" aria-hidden="true">${inre}</svg>`;

/** Hopp: en pil upp från marken. */
export const hoppBild = svg('0 0 100 100', `<path d="M50 12 24 40h14v26h24V40h14z" fill="#fffaf0" ${K}/><path d="M22 84q28-7 56 0" fill="none" ${K}/>`);
/** Handlingsknappen: en tass som gör något. Samma för båda hundarna, för den skäller, klibbar, gräver och rullar. */
export const handlingBild = svg('0 0 100 100', `<path d="M27 72c0-13 11-22 23-22s23 9 23 22c0 11-9 14-23 14S27 83 27 72z" fill="#fffaf0" ${K}/>${[[23, 47, -20], [40, 32, -6], [60, 32, 6], [77, 47, 20]].map(([x, y, v]) => `<ellipse cx="${x}" cy="${y}" rx="8" ry="10.5" transform="rotate(${v} ${x} ${y})" fill="#fffaf0" ${K}/>`).join('')}<path d="M50 14V5M27 19l-5-8M73 19l5-8" fill="none" ${K}/>`);

export const tass = svg('0 0 100 100', `<path d="M24 68c0-14 12-24 26-24s26 10 26 24c0 12-10 16-26 16S24 80 24 68z" fill="${BLACK}"/>${[[20, 40], [39, 24], [61, 24], [80, 40]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="9" ry="12" fill="${BLACK}"/>`).join('')}`);


/** Styrspakens fyra pilar. Träplattan under är ritad i CSS, som allt annat trä. */
export const spakBild = svg('0 0 200 200', [0, 90, 180, 270].map((v) => `<path transform="rotate(${v} 100 100)" d="M100 13 84 31q16-5 32 0z" fill="#cfa673" ${K}/>`).join(''));

/** En stående telefon. Sidan vrider den, så att det syns vad man ska göra. */
export const vridBild = svg('0 0 200 200', `<g class="vrids"><rect x="62" y="28" width="76" height="144" rx="16" fill="#5f3a16" ${L} stroke-width="6"/><rect x="71" y="42" width="58" height="116" rx="6" fill="#ffe08f"/><circle cx="100" cy="66" r="13" fill="#cfa673" ${L} stroke-width="4"/><circle cx="100" cy="134" r="13" fill="#f7b52a" ${L} stroke-width="4"/></g><path d="M150 22c18 10 30 27 33 47m0 0-14-9m14 9 9-14" fill="none" ${L} stroke-width="8"/><path d="M50 178c-18-10-30-27-33-47m0 0 14 9m-14-9-9 14" fill="none" ${L} stroke-width="8"/>`);

/** Telefon med hundens form på skärmen: den är kopplad. */
export const kopplad = (k: Karaktar) =>
  svg('0 0 100 100', `<rect x="27" y="10" width="46" height="80" rx="10" fill="#fffaf0" ${L} stroke-width="5"/><rect x="34" y="20" width="32" height="56" rx="3" fill="${k.ljusFarg}"/><svg x="36" y="33" width="28" height="28" ${form(k).slice(5)}`);
/** Telefon med streckad kontakt: den här telefonen saknas. */
export const saknasBild = svg('0 0 100 100', `<rect x="30" y="16" width="40" height="70" rx="9" fill="#fffaf0" ${L} stroke-width="5"/><path d="M42 44a8 8 0 1 1 11 8c-3 1-3 3-3 6m0 9v.5" fill="none" ${L} stroke-width="6"/><path d="M14 34q-8 16 0 34M86 34q8 16 0 34" fill="none" stroke="${BLACK}" stroke-width="5" stroke-linecap="round" stroke-dasharray="2 9"/>`);
/** Telefonen har tappat kontakten: kryss på skärmen och avbrutna vågor. */
export const tappadBild = svg('0 0 100 100', `<g transform="rotate(-10 50 50)"><rect x="29" y="13" width="42" height="74" rx="9" fill="#fffaf0" ${L} stroke-width="5"/><path d="M40 38l20 22M60 38 40 60" fill="none" stroke="#c23b22" stroke-width="8" stroke-linecap="round"/></g><path d="M13 40l8 6-10 6 8 6M87 40l-8 6 10 6-8 6" fill="none" ${L} stroke-width="5"/>`);
export const pausBild = svg('0 0 100 100', `<rect x="26" y="20" width="17" height="60" rx="7" fill="${BLACK}"/><rect x="57" y="20" width="17" height="60" rx="7" fill="${BLACK}"/>`);

/** Play-knappen på ett kapitel, och hänglåset på ett som inte går att spela än. */
export const spelaBild = svg('0 0 100 100', `<path d="M36 24v52l42-26z" fill="${BLACK}" stroke="${BLACK}" stroke-width="10" stroke-linejoin="round"/>`);
export const lasBild = svg('0 0 100 100', `<path d="M32 48V34a18 18 0 0 1 36 0v14" fill="none" stroke="${BLACK}" stroke-width="17"/><path d="M32 48V34a18 18 0 0 1 36 0v14" fill="none" stroke="#e6c796" stroke-width="7"/><rect x="20" y="46" width="60" height="44" rx="10" fill="#cfa673" ${L} stroke-width="5"/><path d="M50 62v12" fill="none" ${L} stroke-width="10"/>`);

/** Ett hundben i guld: godis och guldben. */
export const benBild = svg('0 0 100 100', `<g transform="rotate(-28 50 50)"><path d="M28 42a11 11 0 1 0-12 8 11 11 0 1 0 12 8h44a11 11 0 1 0 12-8 11 11 0 1 0-12-8z" fill="#ffc933" ${L} stroke-width="5"/><path d="M34 47h30" stroke="#fff2c4" stroke-width="4" stroke-linecap="round"/></g>`);
