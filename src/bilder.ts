import type { Karaktar } from './karaktarer';

const BLACK = '#3a220d'; // samma mörkbruna kontur som i gränssnittet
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
<path d="M27 80q23 14 46 0" fill="none" stroke="${BLACK}" stroke-width="10.5" stroke-linecap="round"/><path d="M27 80q23 14 46 0" fill="none" stroke="${k.farg}" stroke-width="6" stroke-linecap="round"/></svg>`;
}

/** Spelarens form: våg eller droppe. Färg bär aldrig ensam betydelsen. */
export const form = (k: Karaktar) =>
  k.form === 'vag'
    ? `<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M4 16c5-8 11-8 16 0s11 8 16 0M4 29c5-8 11-8 16 0s11 8 16 0" fill="none" stroke="${BLACK}" stroke-width="9" stroke-linecap="round"/><path d="M4 16c5-8 11-8 16 0s11 8 16 0M4 29c5-8 11-8 16 0s11 8 16 0" fill="none" stroke="${k.farg}" stroke-width="4.5" stroke-linecap="round"/></svg>`
    : `<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M20 4c7 10 12 15 12 21a12 12 0 0 1-24 0c0-6 5-11 12-21z" fill="${k.farg}" ${L}/><path d="M14 26c0 4 3 6 6 6" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/></svg>`;

const svg = (vb: string, inre: string) => `<svg viewBox="${vb}" aria-hidden="true">${inre}</svg>`;

/** En hund i ett högt hopp. */
export const hoppBild = svg('0 0 100 100', `<path d="M14 84q36-6 72 0" fill="none" ${L} stroke-width="6"/><path d="M22 72C26 34 74 34 78 72" fill="none" stroke="${BLACK}" stroke-width="5" stroke-dasharray="1 11" stroke-linecap="round"/><path d="M50 8 30 32h12v18h16V32h12z" fill="#fffaf0" ${L} stroke-width="5"/>`);
/** Hundmun med ljudringar, eller en klibbig tass. */
export const formagaBild = (k: Karaktar) =>
  k.formaga === 'skall'
    ? svg('0 0 100 100', `<path d="M10 38c0-10 10-18 22-18l20 8c4 2 4 8-2 9l-14 3 14 12c5 4 1 11-5 9L24 58C14 56 10 48 10 38z" fill="#fffaf0" ${L} stroke-width="5"/><circle cx="26" cy="33" r="3.5" fill="${BLACK}"/><path d="M62 30q8 14 0 30M73 22q13 23 0 46M84 14q18 31 0 62" fill="none" stroke="${BLACK}" stroke-width="6" stroke-linecap="round"/>`)
    : svg('0 0 100 100', `<path d="M22 60c0-14 12-22 28-22s28 8 28 22c0 9-6 12-12 12v12c0 6-8 6-8 0V74c0-5-5-5-5 0v17c0 6-8 6-8 0V74c0-5-5-4-5 0v6c0 6-8 6-8 0v-8c-6 0-10-4-10-12z" fill="#fffaf0" ${L} stroke-width="5"/>${[[24, 28], [41, 18], [59, 18], [76, 28]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="7.5" ry="10" fill="#fffaf0" ${L} stroke-width="5"/>`).join('')}`);

export const tass = svg('0 0 100 100', `<path d="M24 68c0-14 12-24 26-24s26 10 26 24c0 12-10 16-26 16S24 80 24 68z" fill="${BLACK}"/>${[[20, 40], [39, 24], [61, 24], [80, 40]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="9" ry="12" fill="${BLACK}"/>`).join('')}`);


/** Styrspakens träplatta med en pil åt varje håll. */
export const spakBild = svg('0 0 200 200', `<circle cx="100" cy="104" r="82" fill="${BLACK}" opacity=".3"/><circle cx="100" cy="100" r="80" fill="#5f3a16" stroke="${BLACK}" stroke-width="6"/><circle cx="100" cy="100" r="74" fill="none" stroke="#f5d79c" stroke-width="3"/>${[0, 90, 180, 270].map((v) => `<path transform="rotate(${v} 100 100)" d="M100 5 78 31q22-8 44 0z" fill="#cfa673" stroke="${BLACK}" stroke-width="6" stroke-linejoin="round"/>`).join('')}`);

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

/** Ett hundben i guld: godis och guldben. */
export const benBild = svg('0 0 100 100', `<g transform="rotate(-28 50 50)"><path d="M28 42a11 11 0 1 0-12 8 11 11 0 1 0 12 8h44a11 11 0 1 0 12-8 11 11 0 1 0-12-8z" fill="#ffc933" ${L} stroke-width="5"/><path d="M34 47h30" stroke="#fff2c4" stroke-width="4" stroke-linecap="round"/></g>`);
