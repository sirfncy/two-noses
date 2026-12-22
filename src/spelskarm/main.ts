import qrcode from 'qrcode-generator';
import { ansikte, benBild, formagaBild, kopplad, saknasBild, tappadBild } from '../bilder';
import { INST } from '../installningar';
import { HUNDAR } from '../karaktarer';
import { arRumskod, kontrollAdress, slumpkod } from '../natverk/rum';
import { Vard, type Status as TelefonStatus } from '../natverk/vard';
import { lostaFore } from '../regler/bana';
import { Kompis } from '../regler/kompis';
import { Platser, type HundNr } from '../regler/platser';
import { slaIhop, STILLA, type Styrning } from '../regler/styrning';
import { Varld, type HundLage, type Sparat } from '../regler/varld';
import { tradgarden } from '../varldar/tradgarden';
import { yta } from '../varldar/yta';
import { ljud, spelaHandelse } from './ljud';
import { loggahundar } from './logga';
import { Oppning } from './oppning';
import { hamta, spara } from './sparning';
import { Tangentbord } from './tangentbord';
import { Vy } from './vy';

const el = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const HUND: HundNr[] = [0, 1];
const logga = loggahundar(el('start').querySelector<HTMLElement>('.tva')!, HUNDAR);
type Status = TelefonStatus | 'dator';

// Rummet och platserna överlever en omladdning, så att telefonerna hittar tillbaka till sina hundar.
const RUM = 'tva-nosar-rum', PLATSER = 'tva-nosar-platser';
let kod = sessionStorage.getItem(RUM) ?? '';
if (!arRumskod(kod)) sessionStorage.setItem(RUM, (kod = slumpkod()));
const platser = new Platser();
platser.franText(sessionStorage.getItem(PLATSER));

const vard = new Vard(kod, platser, () => sessionStorage.setItem(PLATSER, platser.tillText()));
const tangenter = new Tangentbord();
const vy = new Vy(el<HTMLCanvasElement>('duk'), HUNDAR);

// ---------- Datorn som medspelare: tar den hund som saknar spelare, så snart det finns minst en ----------
/** Den som styr med tangenterna räknas som en spelare, precis som en telefon. */
const medTangenter = (i: HundNr) => tangenter.anvands[i];
const harSpelare = (i: HundNr) => !!platser.platser[i] || medTangenter(i);
let dator: HundNr | null = null;
let kompis = new Kompis();
function fordela() {
  for (const i of HUND) {
    const andra: HundNr = i ? 0 : 1;
    // Råkade någon nudda den andra hundens tangenter? Då tar datorn över igen efter en stund.
    if (tangenter.anvands[i] && !platser.platser[i] && tangenter.vila(i) > INST.kompis.taTillbaka && (platser.platser[andra] || (medTangenter(andra) && tangenter.vila(andra) < INST.kompis.taTillbaka))) tangenter.anvands[i] = false;
  }
  const [a, b] = HUND.map(harSpelare), ny: HundNr | null = a === b ? null : a ? 1 : 0;
  if (ny !== dator) kompis = new Kompis();
  dator = ny;
}

// ---------- Panelen med QR-koden ----------
const adress = kontrollAdress(kod);
const qr = qrcode(0, 'M');
qr.addData(adress);
qr.make();
document.querySelectorAll('.qr').forEach((q) => (q.innerHTML = qr.createSvgTag({ scalable: true, margin: 2 })));

addEventListener('keydown', (e) => {
  if (e.code !== 'Digit0') return;
  el('info').hidden = !el('info').hidden;
  el('scener').hidden = el('info').hidden || bana === yta;
});

// ---------- Skärmen före spelet: QR-koden i mitten, och vid varje hund om den har en telefon ----------
const rutor = [...el('koppla').querySelectorAll<HTMLElement>('.en')], kopplade = [false, false];
rutor.forEach((r, i) => (r.innerHTML = `<div class="tra"><h2>${HUNDAR[i].namn}</h2><div class="bricka"></div><p aria-live="polite"></p></div>`));
function visaKopplade(status: Status[]) {
  for (const i of HUND) {
    const ja = status[i] === 'ansluten', tappad = avbrott && status[i] === 'borta', r = rutor[i], k = HUNDAR[i];
    r.querySelector('.bricka')!.innerHTML = ja ? kopplad(k) : tappad ? tappadBild : saknasBild;
    r.querySelector('p')!.textContent = ja ? 'Telefon kopplad' : tappad ? 'Tappade kontakten' : 'Ingen telefon';
    r.classList.toggle('ja', ja);
    r.classList.toggle('tappad', tappad);
    // Hunden svarar när dess telefon kommer.
    if (ja && !kopplade[i] && !el('koppla').hidden) {
      logga.skall(i);
      ljud.skall(k.storlek === 'liten');
    }
    kopplade[i] = ja;
  }
}

// ---------- En telefon tappar kontakten: samma skärm igen, tills den är tillbaka eller någon går vidare utan ----------
let avbrott = false, tillbakaTid = 0;
function vaktaKontakten(status: Status[], dt: number) {
  const borta = status.includes('borta');
  // Skärmen ligger kvar i startskärmen tills den har tonat bort.
  if (!avbrott && borta && framme && el('avbrott').contains(el('koppla'))) {
    avbrott = true;
    HUND.forEach((i) => (kopplade[i] = status[i] === 'ansluten'));
    el('avbrott').hidden = false;
    el('kodtext').textContent = 'Skanna igen';
    logga.flytta(el('koppla').querySelector<HTMLElement>('.tre')!, rutor);
    const vidare = el<HTMLButtonElement>('vidare');
    vidare.textContent = 'Fortsätt utan telefon';
    // Datorn tar hand om hunden så länge. Telefonen kan skanna igen när som helst.
    vidare.onclick = () => (HUND.forEach((i) => vard.status(i) === 'borta' && vard.slapp(i)), stangAvbrott());
  }
  // Den gröna skylten hinner synas innan spelet går vidare.
  tillbakaTid = avbrott && !borta ? tillbakaTid + dt : 0;
  if (tillbakaTid > 1.1) stangAvbrott();
}
function stangAvbrott() {
  avbrott = false;
  tillbakaTid = 0;
  el('avbrott').hidden = true;
  logga.vila();
  tangenter.glom();
}

let visat = '', tomTid = 0;
function uppdatera(status: Status[]) {
  // Ingen spelar: då kan någon behöva QR-koden ändå.
  const ensamt = tomTid > INST.nat.visaKodEfter, nyckel = [status, lage, framme, ensamt, avbrott].join();
  if (nyckel === visat) return;
  visat = nyckel;
  if (!framme || avbrott) visaKopplade(status);
  // I spelet visas QR-koden bara när en telefon behövs.
  el('panel').hidden = !ensamt;
  vy.panel = ensamt ? (el('panel').offsetWidth + Math.min(innerHeight, innerWidth * 0.5625) * 0.03) / innerWidth : 0;
}
addEventListener('resize', () => (visat = ''));

// ---------- Världen och berättelsens gång ----------
const bana = new URLSearchParams(location.search).get('bana') === 'yta' ? yta : tradgarden;
/** Först kopplas telefonerna, den som vill. Starta nytt spelar sedan öppningen, Fortsätt går direkt till spelet. */
type Lage = 'start' | 'oppning' | 'spel';
let lage: Lage = bana === yta ? 'spel' : 'start';
let sparat: Sparat | null = bana === yta ? null : hamta(bana.id);
let varld: Varld, fore: HundLage[] = [], rest = 0, oppning: Oppning | null = null, rubrikTid = 0, laddar = false, framme = false;
const kopia = () => varld.hundar.map((h): HundLage => ({ ...h }));

async function bytVarld(s: Sparat | null) {
  laddar = true;
  const gammal = varld as Varld | undefined;
  varld = await Varld.skapa(HUNDAR, bana, s);
  gammal?.frigor();
  vy.visa(varld);
  fore = kopia();
  rest = 0;
  skattVisad = '';
  el('slut').hidden = true;
  laddar = false;
}
/** En klarad värld börjar om från början, men bara godiset som saknas ligger kvar. */
const borjan = (s: Sparat | null): Sparat | null => (s?.klar ? { ...s, skal: 0, losta: [], klar: false } : s);

function visaRubrik(sekunder: number) {
  const r = el('rubrik');
  r.querySelector('p')!.textContent = bana.nr;
  r.querySelector('h1')!.textContent = bana.namn;
  r.hidden = false;
  r.classList.remove('bort');
  rubrikTid = sekunder;
  setTimeout(() => ljud.duns(), 250);
}
/** Bilden tonas till solljus och tillbaka, när spelet börjar utan kameraåkningen. */
async function tonaLjus(till: 0 | 1, sekunder: number) {
  const l = el('ljus'), fran = Number(l.style.opacity || 0);
  l.style.opacity = String(till);
  if (fran !== till) await l.animate([{ opacity: fran }, { opacity: till }], { duration: sekunder * 1000, easing: 'ease-in-out' }).finished;
}
function slappOppning() {
  oppning?.stang();
  oppning = null;
}
/** Efter kameraåkningen är spelet redan på plats. Den som hoppar över öppningen får en kort toning i stället. */
function oppningenKlar() {
  slappOppning();
  lage = 'spel';
  if (rubrikTid <= 0) rubriken();
}
async function hoppaOver() {
  laddar = true;
  await tonaLjus(1, 0.3);
  tangenter.glom();
  oppningenKlar();
  vy.glidIn();
  laddar = false;
  void tonaLjus(0, 1.1);
}
async function spelaIgen() {
  laddar = true;
  await tonaLjus(1, 0.3);
  await bytVarld(borjan(sparat));
  rubriken();
  vy.glidIn();
  void tonaLjus(0, 1.1);
}
/** Skylten lyfter precis innan tiden är slut. */
function rubrikensGang(dt: number) {
  if (rubrikTid <= 0) return;
  rubrikTid -= dt;
  el('rubrik').classList.toggle('bort', rubrikTid < 0.28);
  if (rubrikTid <= 0) el('rubrik').hidden = true;
}
const rubriken = () => visaRubrik(sparat && sparat.skal > 0 ? 3.5 : 5);
/** Trädgården ska vara ny redan nu: den syns genom luckan i slutet av öppningen. */
async function startaOppning() {
  lage = 'oppning';
  if (sparat) await bytVarld((sparat = null));
  oppning = new Oppning(HUNDAR);
}
bana.scener.forEach((namn, n) => {
  const b = document.createElement('button');
  b.textContent = namn;
  b.onclick = async () => {
    b.blur();
    const skal = bana.skalar.findIndex((s) => s.scen === n);
    const s: Sparat = { ...varld.sparning(), skal, losta: lostaFore(bana, skal), klar: false };
    lage = 'spel';
    slappOppning();
    await bytVarld(s);
  };
  el('scener').append(b);
});

let skattVisad = '';
function visaSkatt() {
  const nyckel = lage === 'spel' && bana !== yta ? `${varld.godis.size}` : '';
  el('skatt').hidden = !nyckel || !el('panel').hidden;
  if (nyckel === skattVisad) return;
  skattVisad = nyckel;
  el('skatt').innerHTML = `${varld.godis.size}<div class="nytt">${benBild}</div>`;
}
function visaSlut() {
  const iScen = (n: number) => bana.godis.filter((g) => g.scen === n).length, hittat = (n: number) => [...varld.godis].filter((g) => bana.godis[g].scen === n).length;
  el('slut').innerHTML = `<div class="tra"><h2>Handsken är hittad!</h2><div class="tal">${varld.godis.size} <small>av ${bana.godis.length}</small></div>
    <div class="guld">${bana.ben.map((_, i) => `<div class="${varld.ben.has(i) ? '' : 'tom'}">${benBild}</div>`).join('')}</div>
    <div class="rutor">${bana.scener.map((s, n) => `<div class="bricka"><b>${hittat(n)} av ${iScen(n)}</b>${s}</div>`).join('')}</div><button>${varld.godis.size < bana.godis.length ? 'Leta vidare' : 'Spela igen'}</button></div>`;
  el('slut').querySelector('button')!.onclick = () => void spelaIgen();
  el('slut').hidden = false;
}

/** Allt som hände i reglerna blir ljud, ett litet moln och ibland en sparning. */
const MOLN: Partial<Record<string, [string, number, number]>> = {
  blomma: ['#ffd257', 8, 3], plums: ['#d6f7ff', 16, 5], bubbla: ['#ffffff', 10, 3], knuffklar: ['#d6f7ff', 14, 4], morot: ['#8a5f30', 12, 4], godis: ['#ffd257', 5, 2.5], ben: ['#ffd257', 24, 6],
  skal: ['#9fdcf5', 12, 4], studs: ['#ffffff', 8, 3], pol: ['#7a5230', 4, 3], grav: ['#80522e', 10, 5], fynd: ['#ffd257', 14, 5], rulla: ['#6f4728', 14, 5], landat: ['#ffffff', 16, 4], sak: ['#f08a24', 20, 5], yl: ['#ffd257', 40, 7], duns: ['#6fc045', 8, 3],
};
function handelser() {
  let ska = false;
  for (const h of varld.handelser.splice(0)) {
    spelaHandelse(h, h.hund !== undefined && HUNDAR[h.hund].storlek === 'liten');
    const m = MOLN[h.typ];
    if (m) vy.varld?.puff(h.x, h.y + 0.4, h.z, ...m);
    if (h.typ === 'skal') {
      vy.varld?.strale(h.x, h.y, h.z);
      vy.varld?.puff(h.x, h.y + 0.6, h.z, '#ffd257', 24, 7);
    }
    if (h.typ === 'studs' || h.typ === 'groda') vy.varld?.gunga(h.x, h.z);
    if (h.typ === 'godis' || h.typ === 'ben' || h.typ === 'skal' || h.typ === 'yl') ska = true;
    if (h.typ === 'yl') setTimeout(visaSlut, 4500);
  }
  if (ska && lage === 'spel' && bana !== yta) spara((sparat = varld.sparning()));
}

/** Doftspår efter 45 sekunder utan framsteg, och efter 90 en stor bild på rätt telefon. */
function hjalpen(t: number) {
  const m = lage === 'spel' && !varld.klar ? varld.moment() : null, H = INST.hjalp;
  const linjer = HUND.map((i) => {
    const mal = m && varld.utanFramsteg > H.sparEfter ? (HUNDAR[i].formaga === 'skall' ? m.skall : m.klibb)(varld, i) : null;
    vard.sattHjalp(i, !!mal?.gor && varld.utanFramsteg > H.bildEfter);
    const h = varld.hundar[i];
    return mal && Math.hypot(mal.x - h.x, mal.z - h.z) > 1.2 ? { fran: [h.x, Math.max(0, h.y), h.z] as [number, number, number], till: [mal.x, mal.z] as [number, number], farg: HUNDAR[i].farg } : null;
  });
  vy.varld?.visaSpar(linjer, t);
  const yla = lage === 'spel' && varld.sakHittad && !varld.klar;
  if (yla === el('uppdrag').hidden) {
    el('uppdrag').hidden = !yla;
    if (yla) el('uppdrag').innerHTML = `${HUNDAR.map((k) => `<div class="bricka">${ansikte(k)}</div><div class="bricka" style="background:${k.ljusFarg}">${formagaBild(k)}</div>`).join('')}Yla ihop!`;
  }
}

// ---------- Spelets slinga: fysiken i fasta steg, bilden så ofta skärmen vill ----------
await bytVarld(borjan(sparat));
const lugnt = matchMedia('(prefers-reduced-motion: reduce)');
let sist = performance.now(), bilder = 0, fps = 0, fpsTid = sist;

function varv(t: number) {
  requestAnimationFrame(varv);
  if (laddar) return;
  const dt = Math.min(0.1, Math.max(0, (t - sist) / 1000));
  sist = t;
  fordela();
  const status = HUND.map((i): Status => (i === dator ? 'dator' : vard.status(i)));
  vaktaKontakten(status, dt);
  const paus = avbrott || status.includes('borta');
  tomTid = framme && lage === 'spel' && !HUND.some(harSpelare) ? tomTid + dt : 0;
  uppdatera(status);
  vard.sattPausad(framme && paus);
  const las = () => HUND.map((i): Styrning => slaIhop(platser.platser[i] ? vard.mottagare[i].las(performance.now() / 1000) : STILLA, tangenter.las(i)));

  ljud.musik(framme && (lage !== 'oppning' || oppning?.flyger) && bana !== yta ? (paus ? 0.3 : 1) : 0);

  if (!framme) las(); // tryck före start ska inte ligga kvar och vänta
  if (oppning) {
    // Vem som helst kan hoppa över med vilken knapp som helst.
    const tryck = las().some((s) => s.hopp + s.formaga > 0);
    if (!paus) oppning.steg(dt, innerWidth, innerHeight);
    // Kameraåkningen hoppas över för den som har bett datorn om mindre rörelse.
    if ((tryck && oppning.t > 0.8) || (oppning.flyger && lugnt.matches)) return void hoppaOver();
    if (oppning.flyger) vy.rita(varld, fore, 1, t / 1000, dt, oppning);
    else vy.ritaOppning(oppning);
    // Skylten landar medan kameran glider fram till sin plats.
    if (oppning.kvar < 0.9 && rubrikTid <= 0) rubriken();
    else if (!paus) rubrikensGang(dt);
    if (oppning.slut) oppningenKlar();
    return;
  }

  if (!paus) rubrikensGang(dt);
  if (framme && !paus) {
    HUND.forEach((i) => {
      const liten = platser.platser[i]?.niva === 'liten';
      varld.vaxla[i] = liten;
      varld.auto[i] = liten || i === dator;
    });
    rest += dt;
    while (rest >= INST.steg) {
      rest -= INST.steg;
      fore = kopia();
      let s = las();
      if (dator !== null) s[dator] = slaIhop(kompis.las(varld, dator), s[dator]);
      // Hundarna väntar tills kapitlets skylt är borta.
      if (rubrikTid > 0) s = [STILLA, STILLA];
      varld.steg([s[0], s[1]]);
    }
  }
  handelser();
  hjalpen(t / 1000);
  visaSkatt();
  vy.rita(varld, fore, Math.min(1, rest / INST.steg), t / 1000, dt);

  bilder++;
  if (t - fpsTid > 500) {
    fps = Math.round((bilder * 1000) / (t - fpsTid));
    bilder = 0;
    fpsTid = t;
    if (!el('info').hidden) {
      const i = vy.info();
      el('info').textContent = [`${fps} bilder/s  ${i.calls} ritanrop  ${i.triangles} trianglar`, ...HUND.map((h) => { const q = vard.info(h); return `${HUNDAR[h].namn}: ${q.tjanst}  ${q.svarstid} ms fram och tillbaka  ${q.tappade} tappade paket`; })].join('\n');
    }
  }
}
requestAnimationFrame(varv);
// Skylten, hundarna och sedan tassarna, som till sist byts mot knappar. Trycket släpper också igång ljudet, det är webbläsarens regel.
void logga.framme.then(async () => {
  const start = el('start'), tassar = start.querySelector<HTMLElement>('.tassar')!;
  tassar.classList.add('gar');
  await new Promise((ja) => setTimeout(ja, INST.laddtid * 1000));
  const fortsatt = el<HTMLButtonElement>('fortsatt'), nytt = el<HTMLButtonElement>('nytt');
  tassar.hidden = true;
  start.querySelector<HTMLElement>('.val')!.hidden = false;
  // En klar trädgård har inget kvar att fortsätta med.
  fortsatt.hidden = !sparat || sparat.klar;
  (fortsatt.hidden ? nytt : fortsatt).focus();
  const borja = (nyttSpel: boolean) => {
    framme = true;
    tangenter.glom();
    // Med eller utan telefon: den som inte har hittat tillbaka efter en omladdning ska inte hålla kvar sin hund.
    if (performance.now() > INST.nat.hinnaTillbaka * 1000) HUND.forEach((i) => vard.status(i) === 'borta' && vard.slapp(i));
    // Den gamla sparningen skrivs över först när det finns något nytt att spara.
    if (bana !== yta && nyttSpel) void startaOppning();
    else if (bana !== yta) {
      lage = 'spel';
      rubriken();
      vy.glidIn();
    }
    (document.activeElement as HTMLElement | null)?.blur();
    start.classList.add('klar');
    setTimeout(() => {
      logga.vila();
      el('avbrott').append(el('koppla'));
      start.remove();
    }, 600);
  };
  const koppla = (nyttSpel: boolean) => {
    start.querySelectorAll<HTMLElement>('.logga, .under').forEach((e) => (e.hidden = true));
    el('koppla').hidden = false;
    logga.flytta(el('koppla').querySelector<HTMLElement>('.tre')!, rutor);
    const vidare = el<HTMLButtonElement>('vidare');
    vidare.onclick = () => ((vidare.onclick = null), borja(nyttSpel));
    vidare.focus();
  };
  fortsatt.onclick = () => koppla(false);
  nytt.onclick = () => koppla(true);
});

// För automatiska tester och felsökning.
Object.defineProperty(window, 'tvaNosar', { value: { get varld() { return varld; }, get lage() { return lage; }, get dator() { return dator; }, get oppning() { return oppning; }, info: () => ({ fps, ...vy.info() }), vard, platser, adress, Kompis } });
