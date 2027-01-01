import qrcode from 'qrcode-generator';
import { benBild, bytBild, kopplad, lasBild, saknasBild, spelaBild, tappadBild, vridBild } from '../bilder';
import { INST } from '../installningar';
import { HUNDAR } from '../karaktarer';
import { arRumskod, kontrollAdress, slumpkod } from '../natverk/rum';
import { Vard, type Status as TelefonStatus } from '../natverk/vard';
import { fullt, lostaFore, type Bana } from '../regler/bana';
import { Kompis } from '../regler/kompis';
import { Platser, type HundNr } from '../regler/platser';
import { slaIhop, STILLA, type Styrning } from '../regler/styrning';
import { hamtaMotorn, Varld, type HundLage, type Sparat } from '../regler/varld';
import { hallVaken } from '../vaken';
import { KAPITEL, kapitel, nastaKapitel, TITLAR } from '../varldar';
import { yta } from '../varldar/yta';
import { Dyket } from './dyket';
import { Fabriksresan } from './fabriksresan';
import { KAPITELVYER } from './kapitelvy';
import { spelaHandelse } from './handelseljud';
import { Linbaneresan } from './linbaneresan';
import { ljud } from './ljud';
import { loggahundar } from './logga';
import { medaljbild } from './medaljbilder';
import { MEDALJER, Medaljvakt } from './medaljer';
import { Raketresan } from './manresa';
import { Oppning } from './oppning';
import { Resan } from './resan';
import { Skogsresan } from './skogsresan';
import { Svartahalet } from './kontor/svartahalet';
import { Tidsresan } from './djungel/tidsresan';
import { Stjarnfallet } from './oken/stjarnfallet';
import { Mellanlagen } from './mellanlagen';
import { hamta, hamtaSkatten, spara } from './sparning';
import { Tangentbord, TANGENTHUND } from './tangentbord';
import { arSurfplatta, arTelefon, Pekstyrning } from './pekstyrning';
import type { Linje } from './spar';
import { Vy, type Resa } from './vy';
import { tryggt } from './tryggt';
import { Gladjen } from './gladjen';
import { Vinken } from './vinken';
import { kapitelbild } from './kapitelbild';

const el = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const HUND: HundNr[] = [0, 1];
const vakt = new Medaljvakt(KAPITEL);
void hamtaMotorn();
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
if (arTelefon()) vy.narbild.mest = INST.telefonspel.nara;
/** Öppnas spelet på en telefon eller en surfplatta ligger spaken och knapparna på själva spelskärmen. Den som spelar så väljer sin hund, och en vän kan ta den andra med sin telefon. */
const liten = arTelefon(), platta = arSurfplatta(), pek = liten || platta ? new Pekstyrning(platta, () => tillbaka()) : null, staende = matchMedia('(orientation: portrait)');
if (pek) document.documentElement.classList.add('pekskarm', platta ? 'surfplatta' : 'telefon');
if (liten) {
  vy.minst = INST.telefonspel.minst;
  el('vrid').querySelector('div')!.innerHTML = vridBild;
}
/** En stående telefon visar bara hur man vrider den, och då väntar spelet. */
const vriden = () => liten && staende.matches;

// ---------- Datorn som medspelare: tar den hund som saknar spelare, så snart det finns minst en ----------
/** Den som styr med tangenterna räknas som en spelare, precis som en telefon. Utan telefon hör den stora hunden alltid till tangenterna. */
const medTangenter = (i: HundNr) => i === TANGENTHUND && (tangenter.anvands || !platser.platser.some(Boolean));
/** På en telefon räknas den som spelar på skärmen på samma sätt. På en surfplatta gäller det bara om ingen annan spelar, eller om någon har rört skärmen. Där kan det också sitta ett tangentbord. */
const annanSpelar = () => !!pek && (platser.platser.some(Boolean) || (platta && tangenter.anvands && pek.hund !== TANGENTHUND));
const paSkarmen = (i: HundNr) => !!pek && i === pek.hund && !platser.platser[i] && (pek.vald || !annanSpelar());
const harSkarmen = (i: HundNr) => (pek ? paSkarmen(i) || (platta && i === TANGENTHUND && tangenter.anvands) : medTangenter(i));
const harSpelare = (i: HundNr) => !!platser.platser[i] || harSkarmen(i);
platser.upptagen = (i) => framme && (paSkarmen(i) || ((!pek || platta) && medTangenter(i) && tangenter.anvands && tangenter.vila() < INST.kompis.taTillbaka));
let dator: HundNr | null = null;
let kompis = new Kompis();
/** Datorns hund visar vad han vill, när han väntar på spelaren. */
const vinken = new Vinken(), gladjen = new Gladjen();
function fordela() {
  // Tar vännens telefon hunden som du hade får du den andra.
  if (pek && platser.platser[pek.hund] && !platser.platser[pek.hund ? 0 : 1]) pek.hund = pek.hund ? 0 : 1;
  // En telefon har den andra hunden och ingen rör tangenterna: då tar datorn över igen efter en stund.
  if (tangenter.anvands && (platser.platser[TANGENTHUND ? 0 : 1] || (platta && pek!.vald)) && !platser.platser[TANGENTHUND] && tangenter.vila() > INST.kompis.taTillbaka) tangenter.anvands = false;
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
  el('scener').hidden = el('info').hidden || provyta;
});

// ---------- Skärmen före spelet: QR-koden i mitten, och vid varje hund om den har en telefon ----------
const rutor = [...el('koppla').querySelectorAll<HTMLElement>('.en')], kopplade = [false, false];
rutor.forEach((r, i) => (r.innerHTML = `<div class="tra"><h2>${HUNDAR[i].namn}</h2><div class="bricka"></div><p aria-live="polite"></p></div>`));
if (pek) {
  if (liten) el('kodtext').textContent = 'Är ni två? Skanna!';
  // Den som spelar på skärmen väljer hund genom att trycka på den.
  rutor.forEach((r, i) => {
    r.role = 'button';
    r.onclick = () => {
      if (framme || platser.platser[i] || paSkarmen(i as HundNr)) return;
      pek.hund = i as HundNr;
      pek.rord();
      logga.skall(i);
      ljud.skall(HUNDAR[i].storlek === 'liten');
    };
  });
}
function visaKopplade(status: Status[]) {
  for (const i of HUND) {
    const ja = status[i] === 'ansluten', tappad = avbrott && status[i] === 'borta', du = paSkarmen(i), byta = !!pek && !framme, r = rutor[i], k = HUNDAR[i];
    r.querySelector('.bricka')!.innerHTML = ja || du ? kopplad(k) : tappad ? tappadBild : byta ? bytBild : saknasBild;
    r.querySelector('p')!.textContent = ja ? 'Telefon kopplad' : tappad ? 'Tappade kontakten' : du ? 'Du spelar' : byta ? (HUND.some(paSkarmen) ? `Byt till ${k.namn}` : 'Spela på skärmen') : 'Ingen telefon';
    r.classList.toggle('ja', ja || du);
    r.classList.toggle('tappad', tappad);
    // Hunden svarar när dess telefon kommer.
    if (ja && !kopplade[i] && !el('koppla').hidden) {
      logga.skall(i);
      ljud.skall(k.storlek === 'liten');
    }
    kopplade[i] = ja;
  }
}

// ---------- En telefon tappar kontakten: samma skärm igen, tills den är tillbaka eller någon går vidare utan. Aldrig i en scen, där ingen styr ----------
const iScen = () => !!(oppning || resa);
let avbrott = false, tillbakaTid = 0;
function vaktaKontakten(status: Status[], dt: number) {
  const borta = status.includes('borta');
  // Skärmen ligger kvar i startskärmen tills den har tonat bort.
  if (!avbrott && borta && framme && !iScen() && el('avbrott').contains(el('koppla'))) {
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
  if (tillbakaTid > INST.nat.badaTid) stangAvbrott();
}
/** Har båda hundarna en telefon börjar spelet av sig självt. Knappen är till för den som vill spela med en telefon eller ingen. */
let badaTid = 0;
function borjaSjalv(status: Status[], dt: number) {
  if (framme) return;
  badaTid = !el('koppla').hidden && status.every((s) => s === 'ansluten') ? badaTid + dt : 0;
  el('koppla').classList.toggle('bada', badaTid > 0);
  if (badaTid > INST.nat.badaTid) el('vidare').click();
}
function stangAvbrott() {
  avbrott = false;
  tillbakaTid = 0;
  el('avbrott').hidden = true;
  logga.vila();
  tangenter.glom();
}

/** Så länge datorn styr en av hundarna sitter QR-koden uppe till vänster, så att en till kan hoppa in mitt i spelet. Ramen har den lediga hundens färg. */
let visat = '', tomTid = 0, nyssMed = 0, forr: Status[] = [];
function uppdatera(status: Status[], dt: number) {
  // Någon hoppade in: hunden svarar och rutan blir grön en stund, precis som på skärmen före spelet.
  if (framme && !avbrott) for (const i of HUND) if (status[i] === 'ansluten' && (forr[i] === 'dator' || forr[i] === 'ledig')) (nyssMed = INST.nat.nyssMed), ljud.skall(HUNDAR[i].storlek === 'liten');
  forr = status;
  nyssMed = Math.max(0, nyssMed - dt);
  const spelar = framme && !oppning && !resa && !avbrott && rubrikTid <= 0 && el('slut').hidden,
    ruta = !spelar || (dator === null && !nyssMed) ? '' : nyssMed ? 'fram ja' : tomTid > INST.nat.visaKodEfter ? 'fram stor' : 'fram', nyckel = [status, lage, framme, avbrott, ruta, pek?.hund, pek?.vald].join();
  if (nyckel === visat) return;
  visat = nyckel;
  if (!framme || avbrott) visaKopplade(status);
  el('panel').className = `tra ${ruta}`;
  if (dator !== null) el('panel').style.setProperty('--vem', HUNDAR[dator].farg);
}

// ---------- Kapitlen och berättelsens gång ----------
/** Den tomma ytan från etapp 1, som flera webbläsartester använder. */
const provyta = new URLSearchParams(location.search).get('bana') === 'yta';
/** Musiken spelar redan på startskärmen, lite svagare än i spelet. */
const STARTMUSIK = 0.8;
if (!provyta) ljud.musik(STARTMUSIK), ljud.prova();
type Namn = Pick<Bana, 'nr' | 'namn'>;
/** Scenen före varje kapitel. Det första har öppningen i stället. */
const RESOR: Record<string, new (k: typeof HUNDAR, varld: Varld, vy: Vy) => Resa> = {
  'Kapitel 2': Resan,
  'Kapitel 3': Skogsresan,
  'Kapitel 4': Dyket,
  'Kapitel 5': Fabriksresan,
  'Kapitel 6': Linbaneresan,
  'Kapitel 7': Raketresan,
  'Kapitel 8': Stjarnfallet,
  'Kapitel 9': Tidsresan,
  'Kapitel 10': Svartahalet,
};
type Lage = 'start' | 'oppning' | 'spel' | 'resa';
let lage: Lage = provyta ? 'spel' : 'start';
/** Fortsätt leder mitt in i ett kapitel, eller till nästa när det förra är klart. */
const forra = provyta ? null : hamta(), mittI = forra && !forra.klar ? kapitel(forra.bana) : undefined, efter = forra?.klar ? nastaKapitel(forra.bana) : undefined;
let svav: { hem: boolean; t: number; y: number[] } | null = null, vilar = 0;
let bana: Bana = provyta ? yta : mittI ?? KAPITEL[0], sparat: Sparat | null = mittI ? forra : null;
const mellan = new Mellanlagen();
let varld: Varld, fore: HundLage[] = [], rest = 0, oppning: Oppning | null = null, resa: Resa | null = null, resaOm = 0, rubrikTid = 0, slutTid = 0, rekord = 0, laddar = false, framme = false, avslutat = false;
let sist = performance.now();
const kopia = () => varld.hundar.map((h): HundLage => ({ ...h }));

/** Det mesta ni har samlat i kapitlet i ett tidigare spel. Det som redan är med i sparningen är inget att slå. */
const rekordet = (b: Bana, s: Sparat | null) => {
  const mest = hamtaSkatten()[b.id] ?? 0;
  return s && mest <= s.godis.length + s.ben.length * INST.guldben ? 0 : mest;
};
async function bytVarld(b: Bana, s: Sparat | null) {
  const forut = laddar, gammal = varld as Varld | undefined;
  if (!s || gammal?.bana !== b) rekord = rekordet(b, s);
  laddar = true;
  bana = b;
  sparat = s;
  // Passar en gammal sparning inte ihop med kapitlet längre börjar det från början, i stället för att spelet stannar.
  varld = await Varld.skapa(HUNDAR, bana, s).catch((fel) => {
    if (!s) throw fel;
    console.error(fel);
    sparat = null;
    return Varld.skapa(HUNDAR, bana, null);
  });
  gammal?.frigor();
  if (!provyta) vakt.borja(bana, !sparat);
  vy.visa(varld);
  fore = kopia();
  rest = 0;
  skattVisad = '';
  iLuften = 0;
  raknat = varld.samlat;
  slutTid = resaOm = 0;
  avslutat = varld.klar;
  el('slut').hidden = true;
  byggScener();
  laddar = forut;
}

function visaRubrik(sekunder: number, { nr, namn } = bana) {
  const r = el('rubrik');
  r.querySelector('p')!.textContent = nr;
  r.querySelector('h1')!.textContent = namn;
  r.hidden = false;
  r.classList.remove('bort');
  rubrikTid = sekunder;
  setTimeout(() => ljud.duns(0.7, 'tra-duns'), 250);
}
/** Bilden tonas till solljus och tillbaka, när spelet börjar utan kameraåkningen. */
async function tonaLjus(till: 0 | 1, sekunder: number) {
  const l = el('ljus'), fran = Number(l.style.opacity || 0);
  if (!till) l.classList.remove('bygger');
  l.style.opacity = String(till);
  if (fran !== till) await l.animate([{ opacity: fran }, { opacity: till }], { duration: sekunder * 1000, easing: 'ease-in-out' }).finished;
}
/** Ljuset täcker bilden medan något byggs, så att inget hackar när den kommer fram. Startskärmen tonar bort av sig själv under tiden. */
async function tackMedLjus(nasta: Lage) {
  const fran = lage;
  lage = nasta;
  laddar = true;
  vard.sattBygger(true);
  el('ljus').classList.add('bygger');
  if (fran !== 'start') return tonaLjus(1, 0.5);
  el('ljus').style.opacity = '1';
  await new Promise((ja) => setTimeout(ja, 650));
}
/** Bygget är klart och den första bilden är ritad. Nu hinner spelskärmen svara telefonerna igen. */
function byggt() {
  laddar = false;
  sist = performance.now();
  vard.sattBygger(false);
}
/** Tillbaka till startskärmen. Rummet och platserna finns kvar, så telefonerna hittar tillbaka själva. */
async function tillStart(sekunder = 0.8) {
  laddar = true;
  el('panel').className = 'tra';
  await tonaLjus(1, sekunder);
  location.reload();
}
function slappOppning() {
  oppning?.stang();
  oppning = null;
}
/** Efter kameraåkningen är spelet redan på plats. Den som har bett datorn om mindre rörelse får en kort toning i stället. */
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
// ---------- Resan till ett kapitel: efter slutskärmen i det förra, eller direkt från startskärmen ----------
let skyltVisad = false;
async function startaResa(till: Namn) {
  await tackMedLjus('resa');
  // Scenen slutar i kapitlet. Därför byggs det redan nu och ritas en gång, så att inget hackar när kameran åker in i det.
  await bytVarld(KAPITEL.find((b) => b.nr === till.nr)!, null);
  resa = new RESOR[till.nr](HUNDAR, varld, vy);
  vy.rita(varld, fore, 1, sist / 1000, 0);
  skyltVisad = false;
  tangenter.glom();
  resa.steg(0, innerWidth, innerHeight);
  vy.ritaScen(resa);
  await new Promise((ja) => requestAnimationFrame(ja));
  byggt();
  void tonaLjus(0, 0.7);
}
/** Direkt till slutet av scenen. Ingen knapp gör det, bara den som har bett datorn om mindre rörelse kommer hit, och testerna. */
async function hoppaOverResan() {
  laddar = true;
  await tonaLjus(1, 0.25);
  resa?.hoppa(lugnt.matches);
  laddar = false;
  void tonaLjus(0, 0.5);
}
function resansGang(r: Resa, dt: number, t: number, paus: boolean, tryck: boolean) {
  if (tryck) r.knapp?.();
  // Kameraåkningen in i kapitlet hoppas över för den som har bett datorn om mindre rörelse.
  if (r.ankomst && lugnt.matches && !r.skylt && !r.lugn) return void hoppaOverResan();
  if (paus) ljud.motor(0, 0);
  else r.steg(dt, innerWidth, innerHeight);
  if (r.ankomst) vy.rita(varld, r.ankomst.fore, 1, t / 1000, paus ? 0 : dt, r.ankomst);
  else vy.ritaScen(r);
  if (r.skylt && !skyltVisad) {
    skyltVisad = true;
    rubriken();
  }
  if (!paus) rubrikensGang(dt);
  // Efter det sista kapitlet leder scenen till startskärmen. Alla andra slutar där spelet börjar.
  if (r.slut) varld.klar ? void tillStart(1.4) : resanKlar();
}
/** Scenen slutar i kapitlet, med kameran bakom hundarna. Då är det bara att spela vidare. */
function resanKlar() {
  slappResa();
  fore = kopia();
  rest = 0;
  lage = 'spel';
  tangenter.glom();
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
async function startaOppning() {
  await tackMedLjus('oppning');
  // Trädgården ska vara ny redan nu: den syns genom luckan i slutet av öppningen.
  if (sparat || bana !== KAPITEL[0]) await bytVarld(KAPITEL[0], null);
  vy.rita(varld, fore, 1, sist / 1000, 0);
  oppning = new Oppning(HUNDAR);
  oppning.steg(0, innerWidth, innerHeight);
  vy.ritaScen(oppning);
  await new Promise((ja) => requestAnimationFrame(ja));
  byggt();
  void tonaLjus(0, 2.4);
}
/** Varje kapitel börjar med sin egen scen. */
const startaKapitel = (b: Namn) => (b.nr in RESOR ? startaResa(b) : startaOppning());
/** Tangenten 0 visar en knapp för varje scen i kapitlet. */
function byggScener() {
  el('scener').replaceChildren(...bana.scener.map((namn, n) => {
    const b = document.createElement('button');
    b.textContent = namn;
    b.onclick = async () => {
      const skal = bana.skalar.findIndex((s) => s.scen === n);
      lage = 'spel';
      slappOppning();
      slappResa();
      await bytVarld(bana, { ...varld.sparning(), skal, losta: lostaFore(bana, skal), klar: false });
    };
    return b;
  }));
}

// ---------- Knappen på telefonen när någon har kört fast: båda hundarna tillbaka till den senaste vattenskålen ----------
/** Hundarna svävar upp i var sin bubbla, världen byggs om som den var vid skålen, och så landar de där. Då spelar det ingen roll hur de satt fast. Godiset och guldbenen har de kvar. */
function tillbaka() {
  if (lage !== 'spel' || !framme || laddar || svav || avbrott || fraga.open || rubrikTid > 0 || varld.klar || varld.sakHittad || performance.now() < vilar) return;
  svav = { hem: false, t: 0, y: varld.hundar.map((h) => h.y) };
  varld.hundar.forEach((h, i) => (Object.assign(h, { ombord: '', fast: '', knuffar: false, hallerFormaga: false }), varld.handelser.push({ typ: 'bubbla', x: h.x, y: h.y, z: h.z, hund: i })));
  void tonaLjus(1, INST.tillbaka.upp);
}
async function flyttaHem() {
  laddar = true;
  vard.sattBygger(true);
  el('ljus').classList.add('bygger');
  await tonaLjus(1, 0);
  await bytVarld(bana, varld.sparning());
  kompis = new Kompis();
  svav = { hem: true, t: 0, y: varld.hundar.map((h) => h.y) };
  svavar(0, sist);
  await new Promise((ja) => requestAnimationFrame(ja));
  byggt();
  void tonaLjus(0, INST.tillbaka.ner);
}
/** Reglerna står still så länge hundarna är i bubblorna. */
function svavar(dt: number, t: number) {
  const s = svav!, f = Math.min(1, (s.t += dt) / INST.tillbaka[s.hem ? 'ner' : 'upp']), hojd = s.hem ? 2.8 * (1 - f) ** 2 : 3.4 * f * f;
  varld.hundar.forEach((h, i) => Object.assign(h, { y: s.y[i] + hojd, bubbla: 1, paMarken: false, vx: 0, vy: 0, vz: 0 }));
  if (f >= 1 && s.hem) {
    varld.hundar.forEach((h, i) => (Object.assign(h, { y: s.y[i], bubbla: 0, paMarken: true }), varld.handelser.push({ typ: 'bubbla', x: h.x, y: h.y, z: h.z, hund: i })));
    svav = null;
    vilar = performance.now() + INST.tillbaka.paus * 1000;
  }
  fore = kopia();
  handelser();
  visaSkatt();
  vy.rita(varld, fore, 1, t / 1000, dt);
  if (f >= 1 && !s.hem) void flyttaHem();
}
vard.onTillbaka = tillbaka;
addEventListener('keydown', (e) => { if (e.code === 'Backspace' && !e.repeat) tillbaka(); });

// ---------- Esc eller bakåtknappen: spelet pausar och frågar om ni vill avsluta ----------
const fraga = el<HTMLDialogElement>('avsluta');
function vagenUt() {
  // När kapitlet är klart finns ingen skål att fortsätta från.
  fraga.querySelector('p')!.hidden = !sparat || lage !== 'spel' || varld.klar;
  fraga.showModal();
}
addEventListener('keydown', (e) => {
  if (e.code !== 'Escape' || e.repeat || fraga.open) return;
  // Annars stänger samma tryck rutan direkt igen.
  e.preventDefault();
  // Innan spelet har börjat finns inget att förlora.
  if (framme) vagenUt();
  else if (!el('tillbaka').hidden) el('tillbaka').click();
});
// En surfplatta har ingen Esc. Den som rör skärmen eller musen får fram bakåtknappen en stund, och sedan är bilden ren igen.
let rordes = 0;
function rorSkarmen() {
  rort = performance.now();
  clearTimeout(rordes);
  document.body.classList.remove('stilla');
  el('ut').classList.toggle('fram', framme);
  if (framme) rordes = window.setTimeout(() => (el('ut').classList.remove('fram'), document.body.classList.add('stilla')), INST.skarm.knappTid * 1000);
}
addEventListener('pointerdown', rorSkarmen);
// Den som rör en surfplatta vill spela på den. Då kommer spaken fram, och datorn lämnar över hunden om den är ledig.
addEventListener('pointerdown', (e) => {
  if (!platta || e.pointerType !== 'touch' || !framme || avbrott || iScen() || (e.target as Element).closest?.('button, dialog, nav')) return;
  pek!.rord();
  if (pek!.hund === TANGENTHUND) tangenter.anvands = false;
});
addEventListener('keydown', () => (rort = performance.now(), platta && tangenter.anvands && pek!.hund === TANGENTHUND && (pek!.vald = false)));
addEventListener('pointermove', (e) => { if (e.movementX || e.movementY) rorSkarmen(); });
// Utan blur skulle mellanslag trycka på knappen igen.
el('ut').onclick = () => (el('ut').blur(), vagenUt());
// Rutan tar hand om sina egna tangenter, så att ingen hund rör sig under tiden. Esc en gång till stänger den.
fraga.onkeydown = (e) => {
  e.stopPropagation();
  if (e.code.startsWith('Arrow')) [...fraga.querySelectorAll('button')].find((b) => b !== document.activeElement)?.focus();
};
el('stanna').onclick = () => fraga.close();
el('lamna').onclick = () => (fraga.close(), void tillStart(0.4));

let skattVisad = '';
/** Ben som är på väg genom luften till räknaren. De räknas när de är framme. */
let iLuften = 0, raknat = 0;
/** Ett stort guldben spricker upp i flera små. De flyger till räknaren, och siffran växer med ett för vart och ett som kommer fram. */
function benregn(x: number, y: number, z: number, antal: number) {
  if (lugnt.matches || antal < 2) return;
  const v = varld, [fx, fy] = vy.iBild(x, y + 0.8, z), m = el('skatt').getBoundingClientRect(), e = Math.min(innerHeight, innerWidth * 0.5625) / 100;
  iLuften += antal;
  for (let i = 0; i < antal; i++) {
    const d = document.createElement('div'), a = (i / antal) * Math.PI * 2, r = (11 + (i % 3) * 4) * e, plats = (x: number, y: number, s: number, v: number) => `translate(${x}px, ${y}px) scale(${s}) rotate(${v}deg)`;
    d.className = 'flyger';
    d.innerHTML = benBild;
    document.body.append(d);
    const klar = () => {
      d.remove();
      if (v !== varld) return;
      iLuften--;
      ljud.rakna(i);
    };
    d.animate([
      { transform: plats(fx, fy, 0.2, 0), easing: 'cubic-bezier(0.1, 0.8, 0.4, 1)' },
      { transform: plats(fx + Math.cos(a) * r, fy + Math.sin(a) * r, 1.05, 200), offset: 0.38, easing: 'cubic-bezier(0.6, 0, 0.8, 0.6)' },
      { transform: plats(m.right - 6 * e, m.top + m.height / 2, 0.8, 360) },
    ], { duration: 850 + i * 75, fill: 'both' }).finished.then(klar, klar);
  }
}
function visaSkatt() {
  const antal = varld.samlat - iLuften, nyckel = lage === 'spel' && !provyta ? `${antal}` : '';
  el('skatt').hidden = !nyckel;
  if (nyckel === skattVisad) return;
  skattVisad = nyckel;
  el('skatt').innerHTML = `${antal}<div class="nytt">${benBild}</div>`;
}
/** Kapitlet är klart: benen räknas upp och guldbenen tänds ett i taget. Sedan växer rutan nedåt och mätaren rullar tills nästa kapitel börjar. */
function visaSlut() {
  const vidare = bana.nasta && bana.nasta.nr in RESOR ? 'Nästa kapitel...' : 'Till startsidan...';
  el('slut').innerHTML = `<div class="tra hela"><h2>${bana.nr} är klart!</h2>
    <div class="tal"><span style="min-width:${String(varld.samlat).length}ch">0</span> <small>av ${fullt(bana)}</small></div>
    <div class="guld">${INST.benEfter.map(() => `<div class="tom">${benBild}</div>`).join('')}</div>${rekord > 0 && varld.samlat > rekord ? '<div class="rekord">Nytt rekord!</div>' : ''}<div class="vidare"><div class="matare" role="progressbar" aria-label="${vidare}"><span>${vidare}</span><i>${vidare}</i></div></div></div>`;
  el('slut').hidden = false;
  // Skylten mäts när den är som störst, så att hundarna syns under den hela tiden.
  const skylt = el('slut').firstElementChild as HTMLElement;
  vy.skylt = (skylt.offsetTop + skylt.offsetHeight) / innerHeight;
  skylt.classList.remove('hela');
  slutTid = INST.slut.klar;
}
function slutetsGang(dt: number) {
  if (slutTid <= 0) return;
  slutTid -= dt;
  const { rakna: [a, b], matare, klar } = INST.slut, gatt = klar - slutTid, f = Math.min(1, Math.max(0, (gatt - a) / (b - a))), antal = Math.round(varld.samlat * (1 - (1 - f) ** 2));
  el('slut').querySelector('.tal span')!.textContent = String(antal);
  el('slut').querySelectorAll('.guld > div').forEach((ben, n) => {
    if (antal < INST.benEfter[n] || !ben.classList.contains('tom')) return;
    ben.classList.replace('tom', 'fick');
    ljud.ben(n);
  });
  el('slut').querySelector('.rekord')?.classList.toggle('fram', gatt >= b);
  el('slut').firstElementChild!.classList.toggle('hela', gatt >= matare);
  el('slut').querySelector<HTMLElement>('.matare')!.style.setProperty('--f', `${Math.min(100, Math.max(0, ((gatt - matare) / (klar - matare)) * 100))}%`);
  if (slutTid <= 0) void (bana.nasta && bana.nasta.nr in RESOR ? startaResa(bana.nasta) : tillStart());
}

// ---------- Medaljerna ----------
/** Sekunder kvar som en ny medalj hänger överst i bilden. */
let hanger = 0;
/** En ny medalj faller ner och hänger överst en stund, en i taget. De som vinns när kapitlet är klart sitter på slutskärmens skylt i stället. */
function medaljerna(dt: number) {
  const ruta = el('medalj'), skylt = el('slut').hidden ? null : el('slut').querySelector<HTMLElement>('.tra');
  if (hanger > 0 && ((hanger -= dt) <= 0 || skylt)) (hanger = 0), (ruta.hidden = true);
  if (skylt && vakt.nya.length) {
    const nya = vakt.nya.splice(0);
    skylt.querySelector('.vunna')?.remove();
    skylt.insertAdjacentHTML('beforeend', `<div class="vunna" aria-label="Nya medaljer: ${nya.map((m) => m.namn).join(', ')}">${nya.map((m, n) => `<i style="--i:${n}">${medaljbild(m)}</i>`).join('')}</div>`);
    ljud.medalj();
  } else if (hanger <= 0 && lage === 'spel' && rubrikTid <= 0 && !varld.klar && vakt.nya.length) {
    const m = vakt.nya.shift()!;
    ruta.innerHTML = `<i>${medaljbild(m)}</i><b>${m.namn}</b>`;
    ruta.hidden = false;
    ruta.style.setProperty('--visas', `${INST.medalj.visas}s`);
    hanger = INST.medalj.visas;
    ljud.medalj();
  }
}

/** Allt som hände i reglerna blir ljud, ett litet moln och ibland en sparning. */
const MOLN: Partial<Record<string, [string, number, number]>> = {
  blomma: ['#ffd257', 8, 3], plums: ['#d6f7ff', 16, 5], torrt: ['#d8b27a', 18, 4], bubbla: ['#ffffff', 10, 3], knuffklar: ['#d6f7ff', 14, 4], morot: ['#8a5f30', 12, 4], godis: ['#ffd257', 5, 2.5], ben: ['#ffd257', 24, 6],
  skal: ['#cfeefa', 8, 3.5], studs: ['#ffffff', 8, 3], pol: ['#7a5230', 4, 3], grav: ['#80522e', 10, 5], fynd: ['#ffd257', 14, 5], rulla: ['#6f4728', 14, 5], landat: ['#ffffff', 16, 4], avfard: ['#d6f7ff', 14, 4], valter: ['#8fd257', 14, 4], sak: ['#4d8fd6', 20, 5], kastas: ['#fff6dc', 14, 6], kullerbytta: ['#e6cf9c', 14, 4], yl: ['#ffd257', 40, 7], duns: ['#6fc045', 8, 3],
  bro: ['#d6f7ff', 18, 5], paplats: ['#c9a06a', 14, 4], vipp: ['#d8c08e', 10, 3.5], vippkast: ['#fff6dc', 10, 4],
  motor: ['#8f8a94', 14, 3.5], byt: ['#fff6dc', 8, 3], skop: ['#80522e', 16, 5], lass: ['#b8ac98', 16, 4.5], tipp: ['#b8ac98', 34, 6], rortag: ['#80522e', 12, 5], rorlagt: ['#c08a55', 18, 5], ryck: ['#6b4226', 22, 5], jordtipp: ['#7a4c2b', 26, 5], maskinklar: ['#ffd257', 26, 6],
  farinne: ['#a6d85f', 12, 4], vagoppen: ['#ffd257', 26, 6],
  brister: ['#7a4c2b', 30, 6], flotte: ['#d6f7ff', 26, 5], kross: ['#f0c868', 26, 7], avstigning: ['#d9b57c', 20, 5], spricker: ['#ffb53e', 34, 8], small: ['#ffe27a', 24, 8], rullar: ['#d8c08e', 4, 2], kantar: ['#8a5f30', 9, 2.6], stenplask: ['#eafaff', 26, 7],
  skalduns: ['#d8c08e', 14, 3.5], snigelut: ['#fff6dc', 6, 2.5], skalnere: ['#7a4c2b', 26, 5], undan: ['#cfe6a0', 12, 4], skott: ['#8a5f30', 24, 6], vaknar: ['#fff2b8', 18, 4], storstuds: ['#fff6dc', 16, 5],
};
function handelser() {
  let ska = false;
  for (const h of varld.handelser.splice(0)) {
    if (lage === 'spel' && !provyta) vakt.handelse(h);
    const liten = h.hund !== undefined && HUNDAR[h.hund].storlek === 'liten';
    // Den som skäller hörs också ur sin egen telefon. Har den stora fått tag i något skäller den inte.
    if (h.hund !== undefined && (h.typ === 'skall' || h.typ === 'oken:hojtar' || (h.typ === 'klibb' && !h.nr))) vard.skall(h.hund as 0 | 1);
    const kapitel = KAPITELVYER[varld.bana.miljo];
    if (!(kapitel?.handelse && tryggt(kapitel, () => kapitel.handelse!(vy, h, liten)))) spelaHandelse(h, liten, (h.x - (varld.hundar[0].x + varld.hundar[1].x) / 2) / 12);
    const m = KAPITELVYER[varld.bana.miljo]?.moln?.[h.typ] ?? MOLN[h.typ];
    if (m) vy.varld?.puff(h.x, h.y + 0.4, h.z, ...m);
    if (h.typ === 'skal') {
      vy.varld?.strale(h.x, h.y, h.z);
      vy.varld?.puff(h.x, h.y + 0.6, h.z, '#fff6da', 10, 5);
    }
    if (h.typ === 'ben') benregn(h.x, h.y, h.z, varld.samlat - raknat);
    if (h.typ === 'glimt') vy.glimt(h.x, h.y, h.z);
    if (h.typ === 'dubbel') (vy.dubbelt(h.x, h.y, h.z), vy.varld?.puff(h.x, h.y, h.z, '#ffd257', 14, 6), vy.stot(0.8));
    if (h.typ === 'klunk') vy.varld?.klunk(h.x, h.y, h.z);
    if (h.typ === 'plums') vy.varld?.plask(h.x, h.z, 0.75);
    if (h.typ === 'stenplask') (vy.varld?.plask(h.x, h.z, 1.5), vy.stot(1));
    if (h.typ === 'small' || h.typ === 'spricker') vy.stot(1.6);
    if (h.typ === 'brister') vy.stot(0.8);
    if (h.typ === 'skalduns' || h.typ === 'skalnere') vy.stot(h.typ === 'skalduns' ? 0.4 : 0.7);
    if (h.typ === 'lyfter') vy.varld?.lyft();
    if (h.typ === 'studs' || h.typ === 'groda') vy.varld?.gunga(h.x, h.z);
    if (h.typ === 'godis' || h.typ === 'ben' || h.typ === 'skal' || h.typ === 'yl') ska = true;
    // När hunden har rullat klart skakar den av sig leran.
    if (h.typ === 'rulla') setTimeout(() => vy.varld?.puff(h.x, h.y + 0.6, h.z, '#7d5230', 16, 6), INST.handling.rullTid * 860);
    if (h.typ === 'yl') {
      vy.yla();
      if (varld.bana.vissling) ljud.vissling(1.6, varld.bana.vissling);
      resaOm = KAPITELVYER[varld.bana.miljo]?.slutEfter ?? (varld.bana.vissling ? 3.4 : 2.4);
    }
  }
  raknat = varld.samlat;
  const klart = varld.klar && !avslutat;
  if ((ska || klart) && lage === 'spel' && !provyta) spara((sparat = varld.sparning()));
  if (klart) {
    avslutat = true;
    if (lage === 'spel' && !provyta) vakt.klart(varld, HUND.filter((i) => vard.status(i) === 'ansluten' || (pek && harSkarmen(i))).length);
    // Sista kapitlet slutar med en egen scen, utan klipp, i stället för slutskärmen.
    const slutscen = KAPITELVYER[varld.bana.miljo]?.slut?.(vy);
    if (slutscen && lage === 'spel') (resa = slutscen), (lage = 'resa'), tangenter.glom();
  }
}

/** Efter 45 sekunder utan framsteg syns ett doftspår en kort stund då och då, och efter 90 en stor bild på rätt telefon. */
function hjalpen(t: number) {
  const m = lage === 'spel' && !varld.klar ? varld.moment() : null, H = INST.hjalp, utan = varld.utanFramsteg - H.sparEfter;
  const spar = utan > 0 && utan % (H.sparTid + H.sparPaus) < H.sparTid;
  const linjer = HUND.map((i) => {
    const hit = m && utan > 0 ? (HUNDAR[i].formaga === 'skall' ? m.skall : m.klibb)(varld, i) : null, mal = hit && (varld.egna.vag?.(i, hit) ?? hit);
    const tryck = !!mal?.gor && varld.utanFramsteg > H.bildEfter;
    vard.sattHjalp(i, tryck);
    if (i === pek?.hund) pek.hjalp(tryck);
    const h = varld.hundar[i], langt = (q: { x: number; z: number }) => Math.hypot(q.x - h.x, q.z - h.z) > 1.2;
    if (!spar || !hit || !mal || !langt(hit)) return null;
    // Vägen går runt allt som står i vägen. Ligger nästa hörn precis intill hunden visar tassarna vägen förbi det.
    return (): Linje => {
      const dit = langt(mal) ? mal : hit;
      return { fran: [h.x, h.y, h.z], vag: varld.omvag(i, dit, true) ?? [[dit.x, dit.z, h.y]] };
    };
  });
  vy.spar.rita(linjer, t, (i, x, z, y) => varld.golvet(i as HundNr, x, z, y));
}

// ---------- Spelets slinga: fysiken i fasta steg, bilden så ofta skärmen vill ----------
// Skylten och hundarna får komma in i lugn och ro. Bygget låser bilden en stund, så det väntar tills tassarna går.
await logga.framme;
el('start').querySelector('.tassar')!.classList.add('gar');
const gick = performance.now();
vard.sattBygger(true);
await new Promise((ja) => setTimeout(ja, 120));
await bytVarld(bana, sparat);
requestAnimationFrame(() => vard.sattBygger(false));
const lugnt = matchMedia('(prefers-reduced-motion: reduce)');
let bilder = 0, fps = 0, fpsTid = sist, bildTid = sist, rort = 0, vaken = false;

function varv(t: number) {
  requestAnimationFrame(varv);
  if (laddar) return;
  const dt = Math.min(0.1, Math.max(0, (t - sist) / 1000));
  sist = t;
  if (framme) vy.skarpa.bild(performance.now() - bildTid);
  bildTid = performance.now();
  fordela();
  const status = HUND.map((i): Status => (i === dator ? 'dator' : vard.status(i)));
  vaktaKontakten(status, dt);
  const paus = avbrott || fraga.open || vriden() || (status.includes('borta') && !iScen());
  tomTid = framme && lage === 'spel' && !tangenter.anvands && !(platta && pek!.vald) && !platser.platser.some(Boolean) ? tomTid + dt : 0;
  borjaSjalv(status, dt);
  uppdatera(status, dt);
  vard.sattPausad(framme && paus);
  // Spaken och knapparna syns bara när de gör något: inte i scener, i paus eller när kapitlet är klart.
  pek?.visa(framme && lage === 'spel' && !oppning && !resa && !paus && !varld.klar && el('slut').hidden && paSkarmen(pek.hund) && !(platta && pek.hund === TANGENTHUND && tangenter.anvands && !pek.vald));
  pek?.vila(dt, annanSpelar());
  const las = () => {
    const s = HUND.map((i): Styrning => slaIhop(platser.platser[i] ? vard.mottagare[i].las(performance.now() / 1000) : pek?.las(i) ?? STILLA, tangenter.las(i)));
    if (s.some((q) => q.x || q.z || q.hopp || q.formaga || q.hallerFormaga)) rort = t;
    return s;
  };
  // Den som styr med telefonen rör aldrig spelskärmen. Utan det här släcks en surfplatta, eller så går skärmsläckaren igång, mitt i spelet.
  if (vaken !== (t - rort < INST.skarm.slackEfter * 1000)) void hallVaken((vaken = !vaken));

  if (!provyta) {
    // Inne i hallen hörs musiken dovt, och den slår ut i full styrka när kameran flyger genom luckan. Den sänks när resan börjar och tar fart igen när traktorn gör det.
    const inne = lage === 'oppning' && !oppning?.flyger;
    ljud.musik(!framme ? STARTMUSIK : inne ? 0.6 : paus ? 0.3 : resa && !resa.kor ? resa.musik ?? 0.3 : KAPITELVYER[varld.bana.miljo]?.musik?.(varld) ?? 1, framme && (inne || (KAPITELVYER[varld.bana.miljo]?.musikton?.(vy) ?? 0)));
    ljud.miljo(bana.miljo, framme && !inne && !paus && !laddar, resa?.plats);
  }

  // Så länge telefonen är stående syns bara bilden som visar hur man vrider den. Ritades spelet ändå skulle kameran backa för den smala bilden och sedan komma åkande tillbaka.
  if (vriden()) return void las();
  if (!framme || paus) las(); // tryck före start och i pausen ska inte ligga kvar och vänta
  if (oppning || resa) (bilder = 0), (fpsTid = t); // mätvärdena gäller bara spelet
  if (oppning) {
    las(); // ingen hoppar över en scen med en knapp, och trycken ska inte ligga kvar när spelet börjar
    if (!paus) oppning.steg(dt, innerWidth, innerHeight);
    // Kameraåkningen hoppas över för den som har bett datorn om mindre rörelse.
    if (oppning.flyger && lugnt.matches) return void hoppaOver();
    if (oppning.flyger) vy.rita(varld, fore, 1, t / 1000, dt, oppning);
    else vy.ritaScen(oppning);
    // Skylten landar medan kameran glider fram till sin plats.
    if (oppning.kvar < 0.9 && rubrikTid <= 0) rubriken();
    else if (!paus) rubrikensGang(dt);
    if (oppning.slut) oppningenKlar();
    return;
  }

  if (resa) {
    resansGang(resa, dt, t, paus, las().some((s) => s.hopp + s.formaga > 0) && !paus);
    // Den allra sista skylten hör till en scen. Medaljerna sitter på den också.
    medaljerna(dt);
    visaSkatt();
    return;
  }
  if (svav) return las(), void (paus || laddar || svavar(dt, t));
  if (resaOm > 0 && !paus && (resaOm -= dt) <= 0) visaSlut();
  if (!paus) slutetsGang(dt);
  if (laddar) return;

  if (!paus) rubrikensGang(dt);
  if (framme && !paus) {
    HUND.forEach((i) => (varld.auto[i] = i === dator));
    varld.ensam = dator === null ? null : dator ? 0 : 1;
    rest += dt;
    let sagt: Styrning = STILLA;
    while (rest >= INST.steg) {
      rest -= INST.steg;
      fore = kopia();
      mellan.minns(varld);
      let s = las();
      if (dator !== null) sagt = s[dator] = slaIhop(kompis.las(varld, dator), s[dator]);
      // Hundarna väntar tills kapitlets skylt är borta.
      if (rubrikTid > 0) s = [STILLA, STILLA];
      varld.steg([s[0], s[1]]);
      if (!provyta) vakt.steg(varld, INST.steg);
    }
    vy.vink = lage === 'spel' && rubrikTid <= 0 && !provyta ? vinken.steg(varld, dator, sagt, dt) : null;
    if (vy.vink && vinken.skall) (vy.vinkar(vy.vink.hund), ljud.skall(HUNDAR[vy.vink.hund].storlek === 'liten', 0, INST.hjalp.vink.styrka));
    if (lage === 'spel' && rubrikTid <= 0 && !provyta) {
      gladjen.steg(varld, dt, (i) => vy.ledig(i));
      vy.glada(gladjen);
      HUND.forEach((i) => gladjen.skall[i] && (vy.skaller(i), ljud.skall(HUNDAR[i].storlek === 'liten', 0, INST.gladje.styrka)));
    } else vy.glada(null);
  }
  handelser();
  medaljerna(dt);
  hjalpen(t / 1000);
  visaSkatt();
  const andel = Math.min(1, rest / INST.steg);
  mellan.rita(varld, andel, () => vy.rita(varld, fore, andel, t / 1000, dt));
  pek?.vaja(t, () => varld.hundar.map((h) => vy.iBild(h.x, h.y + 0.3, h.z)));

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
// Till sist byts tassarna mot knappar. Trycket släpper också igång ljudet, det är webbläsarens regel.
void (async () => {
  const start = el('start'), tassar = start.querySelector<HTMLElement>('.tassar')!;
  await new Promise((ja) => setTimeout(ja, Math.max(300, INST.laddtid * 1000 - (performance.now() - gick))));
  const fortsatt = el<HTMLButtonElement>('fortsatt'), nytt = el<HTMLButtonElement>('nytt');
  tassar.hidden = true;
  start.querySelector<HTMLElement>('.val')!.hidden = false;
  // När det sista kapitlet är klart finns inget att fortsätta med.
  fortsatt.hidden = !mittI && !efter;
  if (fortsatt.hidden) nytt.textContent = 'Start';
  (fortsatt.hidden ? nytt : fortsatt).focus();
  /** Ett kapitel börjar med sin scen. Utan kapitel tar spelet vid där det sparades. */
  const borja = (b?: Namn) => {
    framme = true;
    rort = performance.now();
    void hallVaken((vaken = true));
    tangenter.glom();
    // Med eller utan telefon: den som inte har hittat tillbaka håller inte kvar sin hund. Kommer den senare får den samma hund igen, om den är ledig.
    HUND.forEach((i) => vard.status(i) === 'borta' && vard.slapp(i));
    // Den gamla sparningen skrivs över först när det finns något nytt att spara.
    if (b && !provyta) void startaKapitel(b);
    else if (!provyta) {
      lage = 'spel';
      rubriken();
      vy.glidIn();
    }
    (document.activeElement as HTMLElement | null)?.blur();
    start.classList.add('klar');
    // Lite längre än toningen i stil.css.
    setTimeout(() => {
      logga.vila();
      el('koppla').classList.remove('bada');
      el('avbrott').append(el('koppla'));
      start.remove();
    }, 750);
  };
  // Menyns skärmar, och hur man kom till den man är på. Tillbaka och Esc går ett steg åt gången.
  type Skarm = 'start' | 'kapitel' | 'koppla' | 'medaljer';
  const gatt: Skarm[] = ['start'];
  const byt = (till: Skarm) => {
    start.querySelectorAll<HTMLElement>('.logga, .under').forEach((e) => (e.hidden = till !== 'start'));
    for (const s of ['kapitel', 'koppla', 'medaljer']) el(s).hidden = till !== s;
    el('medaljknapp').hidden = till !== 'start' && till !== 'kapitel';
    el('version').hidden = till !== 'start';
    el('tillbaka').hidden = till === 'start';
    if (till !== gatt.at(-1)) gatt.push(till);
    logga.igen();
  };
  el('tillbaka').onclick = () => {
    const fran = gatt.pop();
    if (fran === 'koppla') logga.hem();
    byt(gatt.at(-1)!);
    (fran === 'medaljer' ? el('medaljknapp') : gatt.at(-1) === 'kapitel' ? senast : fortsatt.hidden ? nytt : fortsatt)?.focus();
  };
  /** Först kopplas telefonerna, den som vill. */
  const koppla = (b?: Namn) => {
    // Har båda redan sin telefon med sig finns det inget att koppla.
    if (!provyta && HUND.every((i) => vard.status(i) === 'ansluten')) return borja(b);
    byt('koppla');
    logga.flytta(el('koppla').querySelector<HTMLElement>('.tre')!, rutor);
    const vidare = el<HTMLButtonElement>('vidare');
    vidare.onclick = () => ((vidare.onclick = null), borja(b));
    vidare.focus();
  };
  fortsatt.onclick = () => koppla(efter);
  // Ett kort med titel för varje kapitel. De som inte är byggda än har ett hänglås. Senare ska ett kapitel vara låst tills man har klarat det en gång.
  const skatt = hamtaSkatten(), kort = TITLAR.map((titel, i) => {
    const k = KAPITEL.find((b) => b.nr === `Kapitel ${i + 1}`), q: HTMLElement = document.createElement(k ? 'button' : 'div');
    q.className = k ? 'tra' : 'tra last';
    q.style.setProperty('--i', String(i));
    q.innerHTML = `${k ? `<img src="${kapitelbild(k.id).url}" style="object-position: ${kapitelbild(k.id).x * 100}%" alt="">` : lasBild}<span class="nr bricka">Kapitel ${i + 1}</span><b${titel.length > 16 ? ' class="lang"' : ''}>${titel}</b>${k ? `<i class="spela">${spelaBild}</i>` : ''}`;
    // Bästa resultatet: benen man får vid 30, 60 och 90, och hur många av kapitlets godis ni har tagit som mest på en gång.
    const bast = k ? Math.min(fullt(k), skatt[k.id] ?? 0) : 0;
    if (k && bast) q.insertAdjacentHTML('beforeend', `<span class="bast bricka${bast === fullt(k) ? ' allt' : ''}">${INST.benEfter.map((n) => `<i${bast < n ? ' class="tom"' : ''}>${benBild}</i>`).join('')}${bast}</span>`);
    q.ariaLabel = `${k ? 'Spela ' : ''}Kapitel ${i + 1}: ${titel}${k ? (bast ? `, rekord ${bast} av ${fullt(k)}` : '') : ', låst'}`;
    if (k) q.onclick = () => ((senast = q), koppla(k));
    else q.role = 'group';
    return q;
  });
  const oppna = kort.filter((q) => q.matches('button')), rutnat = el('kapitel').querySelector<HTMLElement>('.kort')!;
  let senast: HTMLElement = oppna[0];
  rutnat.append(...kort);
  // Pilarna går mellan korten, fem i varje rad.
  rutnat.onkeydown = (e) => {
    const steg = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: 5, ArrowUp: -5 }[e.code], nu = oppna.findIndex((q) => q === document.activeElement);
    if (steg) oppna[nu + steg]?.focus();
  };
  // Alla medaljer hänger på en hylla: kapitlen i de två första raderna och resten i den tredje. De som inte är vunna är urblekta, men det står hur man får dem.
  const hylla = el('medaljer').querySelector<HTMLElement>('.hyllan')!, om = el('medaljer').querySelector<HTMLElement>('.om')!, visa = (n: number) => {
    const m = MEDALJER[n], vunnen = vakt.vunna.has(m.id);
    om.querySelector('b')!.textContent = m.namn;
    om.querySelector('span')!.textContent = m.hur;
    om.classList.toggle('vunnen', vunnen);
    medaljer.forEach((q, i) => q.classList.toggle('vald', i === n));
  }, medaljer = MEDALJER.map((m, n) => {
    const q = document.createElement('button');
    q.className = vakt.vunna.has(m.id) ? 'vunnen' : '';
    q.style.setProperty('--i', String(n));
    q.innerHTML = medaljbild(m);
    q.ariaLabel = `${m.namn}: ${m.hur}${vakt.vunna.has(m.id) ? ', vunnen' : ''}`;
    q.onfocus = q.onpointerenter = q.onclick = () => visa(n);
    return q;
  });
  hylla.append(...medaljer);
  hylla.onkeydown = (e) => {
    const steg = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: 10, ArrowUp: -10 }[e.code], nu = medaljer.findIndex((q) => q === document.activeElement);
    if (steg) medaljer[nu + steg]?.focus();
  };
  el('medaljknapp').innerHTML = `<i>${medaljbild(MEDALJER.at(-1)!)}</i>${vakt.vunna.size}<small>av ${MEDALJER.length}</small>`;
  el('medaljknapp').ariaLabel = `Medaljer: ${vakt.vunna.size} av ${MEDALJER.length}`;
  el('medaljknapp').onclick = () => (byt('medaljer'), medaljer[Math.max(0, MEDALJER.findIndex((m) => !vakt.vunna.has(m.id)))].focus());
  el('medaljknapp').hidden = provyta;
  el('version').hidden = false;
  nytt.onclick = () => (provyta ? koppla() : (byt('kapitel'), oppna[0].focus()));
})();

// För automatiska tester och felsökning.
Object.defineProperty(window, 'tvaNosar', { value: { get varld() { return varld; }, get lage() { return lage; }, vy, pek, get bana() { return bana; }, get dator() { return dator; }, get oppning() { return oppning; }, get resa() { return resa; }, /** Till slutet av scenen. */ hoppaOver: () => void (oppning ? hoppaOver() : resa && hoppaOverResan()), tillbaka, info: () => ({ fps, ...vy.info() }), vard, platser, adress, Kompis, get vyScen() { return vy.allt; } } });
