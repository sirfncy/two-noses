import { ansikte, form, greppBild, hoppBild, formagaBild, saknasBild, tass } from '../bilder';
import { HUNDAR } from '../karaktarer';
import { Klient, type KlientLage } from '../natverk/klient';
import { arRumskod, slumpkod } from '../natverk/rum';
import type { HundNr, Niva } from '../regler/platser';
import { hallVaken, vackLjud } from './ljud';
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
const tryck = (q: string, f: (b: HTMLElement) => void) =>
  vy.querySelectorAll<HTMLElement>(q).forEach(
    (b) =>
      (b.onclick = () => {
        vackLjud();
        void hallVaken();
        f(b);
      }),
  );

if (!arRumskod(kod)) sida(`<div class="stor-bild">${saknasBild}</div><h1>Skanna koden på tv:n</h1>`);
else borja();

function borja() {
  let lage: KlientLage = { typ: 'soker', rad: false };
  let sett = false; // första skärmen: så håller du telefonen
  let hund: HundNr | null = null; // vald hund, väntar på nivå
  let platta: ReturnType<typeof byggPlatta> | null = null;
  let plattaFor = '';
  let ikon: 'spel' | 'paus' = 'spel';

  const klient = new Klient(kod, hamtaNyckel(), (l) => {
    lage = l;
    rita();
  }, (i) => {
    ikon = i;
    platta?.ikon(i);
  });

  function rita() {
    if (lage.typ === 'spel') {
      const n = `${lage.hund}${lage.niva}`;
      sett = true;
      hund = null;
      if (platta && plattaFor === n) return;
      plattaFor = n;
      const l = lage;
      platta = byggPlatta(vy, HUNDAR[l.hund], l.niva, klient, () => nivaval(l.hund, (v) => {
        plattaFor = '';
        klient.bytNiva(v);
      }));
      platta.ikon(ikon);
      return;
    }
    platta = null;
    if (!sett) {
      if (!vy.querySelector('.grepp')) {
        sida(`<h1>Tummarna på varsin sida</h1><div class="stor-bild grepp">${greppBild}</div><p>Titta på tv:n. Ett skal med bra grepp hjälper små händer.</p><button class="ja">Nu kör vi!</button>`);
        tryck('.ja', () => {
          sett = true;
          rita();
        });
      }
      return;
    }
    if (lage.typ === 'valj') {
      if (hund !== null && lage.lediga[hund]) return nivaval(hund, (n) => klient.valj(hund!, n));
      hund = null;
      const lediga = lage.lediga;
      sida(`<h1>Vem är du?</h1><div class="val">${HUNDAR.map((k, i) => `<button data-hund="${i}" style="background:${k.ljusFarg}" ${lediga[i] ? '' : 'disabled'}><div class="bild">${ansikte(k)}</div><span class="namn">${form(k)}${k.namn}</span></button>`).join('')}</div>`);
      tryck('[data-hund]', (b) => {
        hund = Number(b.dataset.hund) as HundNr;
        rita();
      });
    } else if (lage.typ === 'fullt') sida(`<div class="val" style="flex:0 1 160px">${HUNDAR.map((k) => ansikte(k)).join('')}</div><h1>Båda hundarna är tagna</h1><p>Tryck Byt telefon på tv:n för att släppa in den här.</p>`);
    else if (lage.typ === 'slappt') {
      sida(`<div class="stor-bild">${saknasBild}</div><h1>Hunden är ledig</h1><button class="ja">Var med igen</button>`);
      tryck('.ja', () => klient.hej());
    } else
      sida(`<div class="letar">${ansikte(HUNDAR[0])}</div><h1>Letar efter spelet</h1>${lage.rad ? '<p class="rad">Är telefonen på samma wifi som tv:n? Byt från gästnät och stäng av VPN. Se också Hjälp på tv:n.</p>' : ''}`);
  }

  function nivaval(h: HundNr, valt: (n: Niva) => void) {
    platta = null;
    Object.assign(klient.styr, { x: 0, z: 0, haller: false });
    const k = HUNDAR[h], bild = formagaBild(k);
    const tassar = (st: number) => `<div class="bild" style="display:grid;place-items:center"><div style="width:${st}%">${tass}</div></div>`;
    sida(`<h1>Liten eller stor tass?</h1><div class="val"><button data-niva="liten" style="background:${k.ljusFarg}">${tassar(38)}Liten tass<small>En knapp, från 3 år</small></button><button data-niva="stor" style="background:${k.ljusFarg}">${tassar(80)}Stor tass<small>Två knappar</small></button></div>
      <div style="display:flex;gap:60px;height:44px"><div style="width:44px">${bild}</div><div style="width:44px">${hoppBild}</div></div>`);
    tryck('[data-niva]', (b) => valt(b.dataset.niva as Niva));
  }
  rita();
}
