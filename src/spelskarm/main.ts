import qrcode from 'qrcode-generator';
import { benBild, kopplad, saknasBild, tappadBild } from '../bilder';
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
import { Resan } from './resan';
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
/** Vad spelarna valde på startskärmen. Slutet finns bara under bygget. */
type Val = 'fortsatt' | 'nytt' | 'slutet';
type Lage = 'start' | 'oppning' | 'spel' | 'resa';
let lage: Lage = bana === yta ? 'spel' : 'start';
let sparat: Sparat | null = bana === yta ? null : hamta(bana.id);
/** Den som hoppar till slutet under bygget ska inte skriva över den riktiga sparningen. */
let prov = false;
let varld: Varld, fore: HundLage[] = [], rest = 0, oppning: Oppning | null = null, resa: Resan | null = null, resaOm = 0, rubrikTid = 0, slutTid = 0, laddar = false, framme = false;
let sist = performance.now();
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

function visaRubrik(sekunder: number, { nr, namn } = bana as { nr: string; namn: string }) {
  const r = el('rubrik');
  r.querySelector('p')!.textContent = nr;
  r.querySelector('h1')!.textContent = namn;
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
// ---------- Resan till nästa kapitel, när hundarna har ylat vid handsken och slutskärmen har visats ----------
let skyltVisad = false;
async function startaResa() {
  laddar = true;
  await tonaLjus(1, 0.5);
  resa = new Resan(HUNDAR);
  lage = 'resa';
  el('slut').hidden = true;
  skyltVisad = false;
  tangenter.glom();
  resa.steg(0, innerWidth, innerHeight);
  vy.ritaScen(resa);
  laddar = false;
  void tonaLjus(0, 0.7);
}
/** Vem som helst kan hoppa över, men inte av misstag direkt efter ylet. Då syns bara slutet, där de kör iväg. */
async function hoppaOverResan() {
  laddar = true;
  await tonaLjus(1, 0.25);
  resa?.hoppa();
  laddar = false;
  void tonaLjus(0, 0.5);
}
function resansGang(r: Resan, dt: number, paus: boolean, tryck: boolean) {
  if (tryck && r.t > 3 && !r.skylt) void hoppaOverResan();
  if (paus) ljud.motor(0, 0);
  else r.steg(dt, innerWidth, innerHeight);
  vy.ritaScen(r);
  if (r.skylt && !skyltVisad) {
    skyltVisad = true;
    if (bana.nasta) visaRubrik(Resan.langd - r.t - 0.4, bana.nasta);
  }
  if (!paus) rubrikensGang(dt);
  // Nästa kapitel är inte byggt än. Tills dess leder resan tillbaka till startskärmen, och telefonerna är kvar.
  if (r.slut) {
    laddar = true;
    void tonaLjus(1, 0.8).then(() => location.reload());
  }
}
function slappResa() {
  resa?.stang();
  resa = null;
}
/** Skylten lyfter precis innan tiden är slut. */
function rubrikensGang(dt: number) {
  if (rubrikTid <= 0) return;
  rubrikTid -= dt;
  el('rubrik').classList.toggle('bort', rubrikTid < 0.28);
  if (rubrikTid <= 0) el('rubrik').hidden = true;
}
const rubriken = () => visaRubrik(sparat && sparat.skal > 0 ? 2.6 : 3.2);
/** Trädgården ska vara ny redan nu: den syns genom luckan i slutet av öppningen. */
async function startaOppning() {
  lage = 'oppning';
  laddar = true;
  // Startskärmen tonar först till ljus. Under tiden byggs hallen, så att inget hackar när bilden kommer fram.
  el('ljus').style.opacity = '1';
  await new Promise((ja) => setTimeout(ja, 650));
  if (sparat) await bytVarld((sparat = null));
  oppning = new Oppning(HUNDAR);
  oppning.steg(0, innerWidth, innerHeight);
  vy.ritaScen(oppning);
  await new Promise((ja) => requestAnimationFrame(ja));
  laddar = false;
  sist = performance.now();
  void tonaLjus(0, 2.4);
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
    slappResa();
    slutTid = resaOm = 0;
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
/** Kapitlet är klart: godiset räknas upp, benen tänds ett i taget och mätaren rullar tills nästa kapitel börjar. */
function visaSlut() {
  el('slut').innerHTML = `<div class="tra"><h2>${bana.nr} är klart!</h2>
    <div class="tal"><span>0</span> <small>av ${bana.godis.length}</small></div>
    <div class="guld">${INST.benEfter.map(() => `<div class="tom">${benBild}</div>`).join('')}</div><div class="matare" role="progressbar" aria-label="Nästa kapitel börjar snart"><i></i></div></div>`;
  el('slut').hidden = false;
  slutTid = INST.slutTid;
}
function slutetsGang(dt: number) {
  if (slutTid <= 0) return;
  slutTid -= dt;
  const gatt = INST.slutTid - slutTid, f = Math.min(1, Math.max(0, (gatt - 0.6) / 2.2)), antal = Math.round(varld.godis.size * (1 - (1 - f) ** 2));
  el('slut').querySelector('.tal span')!.textContent = String(antal);
  el('slut').querySelectorAll('.guld > div').forEach((ben, n) => {
    if (antal < INST.benEfter[n] || !ben.classList.contains('tom')) return;
    ben.classList.replace('tom', 'fick');
    ljud.ben(n);
  });
  el('slut').querySelector<HTMLElement>('.matare i')!.style.width = `${Math.min(100, (gatt / INST.slutTid) * 100)}%`;
  if (slutTid <= 0) void startaResa();
}

/** Allt som hände i reglerna blir ljud, ett litet moln och ibland en sparning. */
const MOLN: Partial<Record<string, [string, number, number]>> = {
  blomma: ['#ffd257', 8, 3], plums: ['#d6f7ff', 16, 5], bubbla: ['#ffffff', 10, 3], knuffklar: ['#d6f7ff', 14, 4], morot: ['#8a5f30', 12, 4], godis: ['#ffd257', 5, 2.5], ben: ['#ffd257', 24, 6],
  skal: ['#cfeefa', 8, 3.5], studs: ['#ffffff', 8, 3], pol: ['#7a5230', 4, 3], grav: ['#80522e', 10, 5], fynd: ['#ffd257', 14, 5], rulla: ['#6f4728', 14, 5], landat: ['#ffffff', 16, 4], avfard: ['#d6f7ff', 14, 4], valter: ['#8fd257', 14, 4], sak: ['#4d8fd6', 20, 5], yl: ['#ffd257', 40, 7], duns: ['#6fc045', 8, 3],
};
function handelser() {
  let ska = false;
  for (const h of varld.handelser.splice(0)) {
    spelaHandelse(h, h.hund !== undefined && HUNDAR[h.hund].storlek === 'liten');
    const m = MOLN[h.typ];
    if (m) vy.varld?.puff(h.x, h.y + 0.4, h.z, ...m);
    if (h.typ === 'skal') {
      vy.varld?.strale(h.x, h.y, h.z);
      vy.varld?.puff(h.x, h.y + 0.6, h.z, '#fff6da', 10, 5);
    }
    if (h.typ === 'studs' || h.typ === 'groda') vy.varld?.gunga(h.x, h.z);
    if (h.typ === 'godis' || h.typ === 'ben' || h.typ === 'skal' || h.typ === 'yl') ska = true;
    // När hunden har rullat klart skakar den av sig leran.
    if (h.typ === 'rulla') setTimeout(() => vy.varld?.puff(h.x, h.y + 0.6, h.z, '#7d5230', 16, 6), INST.handling.rullTid * 860);
    if (h.typ === 'yl') {
      vy.yla();
      resaOm = 2.4;
    }
  }
  if (ska && lage === 'spel' && bana !== yta) {
    sparat = varld.sparning();
    if (!prov) spara(sparat);
  }
}

/** Doftspår efter 45 sekunder utan framsteg, och efter 90 en stor bild på rätt telefon. */
function hjalpen(t: number) {
  const m = lage === 'spel' && !varld.klar ? varld.moment() : null, H = INST.hjalp;
  const linjer = HUND.map((i) => {
    const mal = m && varld.utanFramsteg > H.sparEfter ? (HUNDAR[i].formaga === 'skall' ? m.skall : m.klibb)(varld, i) : null;
    vard.sattHjalp(i, !!mal?.gor && varld.utanFramsteg > H.bildEfter);
    const h = varld.hundar[i];
    return mal && Math.hypot(mal.x - h.x, mal.z - h.z) > 1.2 ? { fran: [h.x, Math.max(0, h.y), h.z] as [number, number, number], till: [mal.x, mal.z] as [number, number] } : null;
  });
  vy.spar.rita(linjer, t);
}

// ---------- Spelets slinga: fysiken i fasta steg, bilden så ofta skärmen vill ----------
await bytVarld(borjan(sparat));
const lugnt = matchMedia('(prefers-reduced-motion: reduce)');
let bilder = 0, fps = 0, fpsTid = sist;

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

  // Musiken sänks när resan börjar och tar fart igen när traktorn gör det.
  ljud.musik(framme && (lage !== 'oppning' || oppning?.flyger) && bana !== yta ? (paus || (resa && !resa.kor) ? 0.3 : 1) : 0);

  if (!framme) las(); // tryck före start ska inte ligga kvar och vänta
  if (oppning) {
    // Vem som helst kan hoppa över med vilken knapp som helst.
    const tryck = las().some((s) => s.hopp + s.formaga > 0);
    if (!paus) oppning.steg(dt, innerWidth, innerHeight);
    // Kameraåkningen hoppas över för den som har bett datorn om mindre rörelse.
    if ((tryck && oppning.t > 0.8) || (oppning.flyger && lugnt.matches)) return void hoppaOver();
    if (oppning.flyger) vy.rita(varld, fore, 1, t / 1000, dt, oppning);
    else vy.ritaScen(oppning);
    // Skylten landar medan kameran glider fram till sin plats.
    if (oppning.kvar < 0.9 && rubrikTid <= 0) rubriken();
    else if (!paus) rubrikensGang(dt);
    if (oppning.slut) oppningenKlar();
    return;
  }

  if (resa) {
    resansGang(resa, dt, paus, las().some((s) => s.hopp + s.formaga > 0));
    visaSkatt();
    return;
  }
  if (resaOm > 0 && !paus && (resaOm -= dt) <= 0) visaSlut();
  if (!paus) slutetsGang(dt);
  if (laddar) return;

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
  const borja = (val: Val) => {
    framme = true;
    tangenter.glom();
    // Med eller utan telefon: den som inte har hittat tillbaka efter en omladdning ska inte hålla kvar sin hund.
    if (performance.now() > INST.nat.hinnaTillbaka * 1000) HUND.forEach((i) => vard.status(i) === 'borta' && vard.slapp(i));
    // Den gamla sparningen skrivs över först när det finns något nytt att spara.
    if (bana !== yta && val === 'nytt') void startaOppning();
    else if (bana !== yta) {
      lage = 'spel';
      if (val === 'slutet') varld.tillSlutet();
      else rubriken();
      vy.glidIn();
    }
    (document.activeElement as HTMLElement | null)?.blur();
    start.classList.add('klar');
    // Lite längre än toningen i stil.css.
    setTimeout(() => {
      logga.vila();
      el('avbrott').append(el('koppla'));
      start.remove();
    }, 750);
  };
  const koppla = (val: Val) => {
    el('admin').hidden = true;
    start.querySelectorAll<HTMLElement>('.logga, .under').forEach((e) => (e.hidden = true));
    el('koppla').hidden = false;
    logga.flytta(el('koppla').querySelector<HTMLElement>('.tre')!, rutor);
    const vidare = el<HTMLButtonElement>('vidare');
    vidare.onclick = () => ((vidare.onclick = null), borja(val));
    vidare.focus();
  };
  fortsatt.onclick = () => koppla('fortsatt');
  nytt.onclick = () => koppla('nytt');
  // Bara under bygget, se INST.adminknapp: rakt till kapitlets sista moment.
  if (INST.adminknapp && bana !== yta) {
    const b = document.createElement('button');
    b.textContent = `Slutet av ${bana.nr.toLowerCase()}`;
    b.onclick = async () => {
      prov = true;
      const skal = bana.skalar.length - 2;
      await bytVarld((sparat = { ...varld.sparning(), skal, losta: lostaFore(bana, skal), klar: false }));
      koppla('slutet');
    };
    el('admin').append(b);
    el('admin').hidden = false;
  }
});

// För automatiska tester och felsökning.
Object.defineProperty(window, 'tvaNosar', { value: { get varld() { return varld; }, get lage() { return lage; }, get dator() { return dator; }, get oppning() { return oppning; }, get resa() { return resa; }, info: () => ({ fps, ...vy.info() }), vard, platser, adress, Kompis, get vyScen() { return vy.allt; } } });
