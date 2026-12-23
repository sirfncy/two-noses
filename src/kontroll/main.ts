import { ansikte, saknasBild, tass, vridBild } from '../bilder';
import { HUNDAR } from '../karaktarer';
import { Klient, type KlientLage } from '../natverk/klient';
import type { Ikon } from '../natverk/protokoll';
import { arRumskod, slumpkod } from '../natverk/rum';
import type { HundNr, Niva } from '../regler/platser';
import { hallVaken } from '../vaken';
import { vackLjud } from './ljud';
import { byggPlatta } from './plattan';

const vy = document.getElementById('vy')!;
const kod = location.hash.slice(1);

// Nyckeln ligger kvar i telefonen så att den får tillbaka samma hund, även i en ny flik.
const NYCKEL = 'tva-nosar-telefon';
function hamtaNyckel() {
  try {
    const n = localStorage.getItem(NYCKEL) ?? slumpkod();
    localStorage.setItem(NYCKEL, n);
    return n;
  } catch {
    return slumpkod();
  }
}

// iPhone: ingen zoom, markering, rullning eller förstoringsglas.
document.addEventListener('touchstart', (e) => !(e.target as Element).closest('button') && e.preventDefault(), { passive: false });
document.addEventListener('touchmove', (e) => e.preventDefault(), { passive: false });
for (const h of ['gesturestart', 'contextmenu', 'dblclick', 'selectstart']) document.addEventListener(h, (e) => e.preventDefault());
addEventListener('hashchange', () => location.reload());

const sida = (html: string) => (vy.innerHTML = `<section class="sida">${html}</section>`);
/** Alla val ser likadana ut: bilden till vänster och texten vänsterställd bredvid. */
const kort = (attribut: string, bild: string, namn: string, text = '') => `<button class="kort" ${attribut}><span class="bild">${bild}</span><span class="text">${namn}${text && `<small>${text}</small>`}</span></button>`;
const tryck = (q: string, f: (b: HTMLElement) => void) =>
  vy.querySelectorAll<HTMLElement>(q).forEach(
    (b) =>
      (b.onclick = () => {
        vackLjud();
        void hallVaken();
        f(b);
      }),
  );

if (!arRumskod(kod)) sida(`<div class="stor-bild bricka">${saknasBild}</div><h1>Skanna koden på tv:n</h1>`);
else borja();

function borja() {
  let lage: KlientLage = { typ: 'soker', rad: false };
  const staende = matchMedia('(orientation: portrait)');
  let hund: HundNr | null = null; // vald hund, väntar på nivå
  let platta: ReturnType<typeof byggPlatta> | null = null;
  let plattaFor = '';
  let ikon: Ikon = 'spel', klar = false;

  // Klienten hör av sig redan medan den skapas. Då är det för tidigt att rita, för sidan behöver klienten.
  const klient = new Klient(kod, hamtaNyckel(), (l) => {
    lage = l;
    if (klar) rita();
  }, (i) => {
    ikon = i;
    platta?.ikon(i);
  });

  function rita() {
    // Kontrollen är gjord för en liggande telefon. Står den upp visas bara hur man vrider den.
    if (staende.matches) {
      if (vy.querySelector('.vrid')) return;
      slapp();
      sida(`<h1>Vrid telefonen</h1><div class="vrid">${vridBild}</div><p>Händer inget? Slå av rotationslåset.</p>`);
      return;
    }
    if (lage.typ === 'spel') {
      const n = `${lage.hund}${lage.niva}`;
      hund = null;
      if (platta && plattaFor === n) return;
      plattaFor = n;
      const l = lage;
      platta = byggPlatta(vy, HUNDAR[l.hund], l.niva, klient);
      platta.ikon(ikon);
      return;
    }
    platta = null;
    if (lage.typ === 'valj') {
      if (hund !== null && lage.lediga[hund]) return nivaval((n) => klient.valj(hund!, n));
      hund = null;
      const lediga = lage.lediga;
      sida(`<h1>Vem är du?</h1><div class="val">${HUNDAR.map((k, i) => kort(`data-hund="${i}" ${lediga[i] ? '' : 'disabled'}`, ansikte(k), k.namn, lediga[i] ? '' : 'Upptagen')).join('')}</div>`);
      tryck('[data-hund]', (b) => {
        hund = Number(b.dataset.hund) as HundNr;
        rita();
      });
    } else if (lage.typ === 'fullt') sida(`<div class="par">${HUNDAR.map((k) => `<div class="bild">${ansikte(k)}</div>`).join('')}</div><h1>Båda hundarna är tagna</h1><p>Tappar någon kontakten kan den här telefonen ta över.</p>`);
    else if (lage.typ === 'slappt') {
      sida(`<div class="stor-bild bricka">${saknasBild}</div><h1>Hunden är ledig</h1><button class="ja">Var med igen</button>`);
      tryck('.ja', () => klient.hej());
    } else
      sida(`<div class="letar bricka">${ansikte(HUNDAR[0])}</div><h1>Letar efter spelet</h1>${lage.rad ? '<p class="rad tra">Är telefonen på samma wifi som tv:n? Byt från gästnät och stäng av VPN.</p>' : ''}`);
  }

  /** Släpper spak och knappar, så att hunden inte springer vidare när kontrollen försvinner. */
  function slapp() {
    platta = null;
    Object.assign(klient.styr, { x: 0, z: 0, haller: false, hallerHopp: false });
    klient.skicka();
  }
  function nivaval(valt: (n: Niva) => void) {
    slapp();
    sida(`<h1>Liten eller stor tass?</h1><div class="val">${kort('data-niva="liten"', tass, 'Liten tass', 'En knapp')}${kort('data-niva="stor"', tass, 'Stor tass', 'Två knappar')}</div>`);
    tryck('[data-niva]', (b) => valt(b.dataset.niva as Niva));
  }
  staende.addEventListener('change', rita);
  klar = true;
  rita();
}
