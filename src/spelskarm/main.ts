import qrcode from 'qrcode-generator';
import { ansikte, benBild, formagaBild, saknasBild } from '../bilder';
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
const stangLogga = loggahundar(el('start').querySelector<HTMLElement>('.tva')!, HUNDAR);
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
const LOKALT = ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);
/** I demon räknas tangenterna som en spelare. Annars behövs en telefon. */
const DEMO = import.meta.env.DEV || LOKALT;
const iDemo = (i: HundNr) => DEMO && tangenter.anvands[i];
const harSpelare = (i: HundNr) => !!platser.platser[i] || iDemo(i);
let dator: HundNr | null = null;
let kompis = new Kompis();
function fordela() {
  for (const i of HUND) {
    const andra: HundNr = i ? 0 : 1;
    // Råkade någon nudda den andra hundens tangenter? Då tar datorn över igen efter en stund.
    if (tangenter.anvands[i] && !platser.platser[i] && tangenter.vila(i) > INST.kompis.taTillbaka && (platser.platser[andra] || (iDemo(andra) && tangenter.vila(andra) < INST.kompis.taTillbaka))) tangenter.anvands[i] = false;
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
el('qr').innerHTML = qr.createSvgTag({ scalable: true, margin: 2 });
el('lokalt').hidden = !LOKALT;

addEventListener('keydown', (e) => {
  if (e.code !== 'Digit0') return;
  el('info').hidden = !el('info').hidden;
  el('scener').hidden = el('info').hidden || bana === yta;
});

let visat = '';
function uppdatera(status: Status[]) {
  // Den första telefonen väntar en stund på en andra. Tangenterna väntar inte.
  const vantar = lage === 'vantar' && dator !== null && !iDemo(dator ? 0 : 1), kvar = Math.ceil(Math.max(0, INST.nat.vantaPaAndra - vantat));
  const nyckel = [status, HUND.map((i) => !!platser.platser[i]), tangenter.anvands, vantar, vantar && kvar].join();
  if (nyckel === visat) return;
  visat = nyckel;
  const borta = HUND.filter((i) => status[i] === 'borta');
  const tomt = !HUND.some(harSpelare);
  el('uppmaning').textContent = borta.length ? 'Skanna igen om det behövs' : vantar ? `En telefon till? Börjar om ${kvar}` : 'Skanna med din telefon';
  // QR-koden visas bara när en telefon behövs: i början och när någon har försvunnit.
  const panel = tomt || vantar || borta.length > 0;
  el('panel').hidden = !panel;
  vy.panel = panel ? (el('panel').offsetWidth + Math.min(innerHeight, innerWidth * 0.5625) * 0.03) / innerWidth : 0;

  const p = el('paus');
  p.hidden = !borta.length;
  p.style.paddingRight = `${vy.panel * 100}vw`;
  p.innerHTML = `<div class="par tra">${borta.map((i) => `<div class="en"><div><div class="bricka">${ansikte(HUNDAR[i])}</div><div class="bricka">${saknasBild}</div></div><h2>Väntar på ${HUNDAR[i].namn}s telefon</h2><button data-slapp="${i}">Byt telefon</button></div>`).join('')}</div>`;
  p.querySelectorAll<HTMLElement>('[data-slapp]').forEach((b) => (b.onclick = () => vard.slapp(Number(b.dataset.slapp) as HundNr)));
}
addEventListener('resize', () => (visat = ''));

// ---------- Världen och berättelsens gång ----------
const bana = new URLSearchParams(location.search).get('bana') === 'yta' ? yta : tradgarden;
/** vantar: hundarna leker medan spelarna ansluter. Sedan öppningen, rubriken och spelet. */
type Lage = 'vantar' | 'oppning' | 'spel';
let lage: Lage = bana === yta ? 'spel' : 'vantar';
let sparat: Sparat | null = bana === yta ? null : hamta(bana.id);
let varld: Varld, fore: HundLage[] = [], rest = 0, oppning: Oppning | null = null, rubrikTid = 0, laddar = false, vantat = 0, framme = false;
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
  rubrikTid = sekunder;
  setTimeout(() => ljud.duns(), 380);
}
async function startaSpelet() {
  lage = 'spel';
  oppning?.stang();
  oppning = null;
  await bytVarld(borjan(sparat));
  visaRubrik(sparat && sparat.skal > 0 ? 3.5 : 5);
}
function startaOppning() {
  lage = 'oppning';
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
    oppning = null;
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
  el('slut').querySelector('button')!.onclick = () => void startaSpelet();
  el('slut').hidden = false;
}

/** Allt som hände i reglerna blir ljud, ett litet moln och ibland en sparning. */
const MOLN: Partial<Record<string, [string, number, number]>> = {
  blomma: ['#ffd257', 8, 3], plums: ['#d6f7ff', 16, 5], bubbla: ['#ffffff', 10, 3], knuffklar: ['#d6f7ff', 14, 4], morot: ['#8a5f30', 12, 4], godis: ['#ffd257', 5, 2.5], ben: ['#ffd257', 24, 6],
  skal: ['#9fdcf5', 12, 4], studs: ['#ffffff', 8, 3], pol: ['#7a5230', 4, 3], landat: ['#ffffff', 16, 4], sak: ['#f08a24', 20, 5], yl: ['#ffd257', 40, 7], duns: ['#6fc045', 8, 3],
};
function handelser() {
  let ska = false;
  for (const h of varld.handelser.splice(0)) {
    spelaHandelse(h, h.hund !== undefined && HUNDAR[h.hund].storlek === 'liten');
    const m = MOLN[h.typ];
    if (m) vy.varld?.puff(h.x, h.y + 0.4, h.z, ...m);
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
let sist = performance.now(), bilder = 0, fps = 0, fpsTid = sist;

function varv(t: number) {
  requestAnimationFrame(varv);
  if (laddar) return;
  const dt = Math.min(0.1, Math.max(0, (t - sist) / 1000));
  sist = t;
  fordela();
  const status = HUND.map((i): Status => (i === dator ? 'dator' : vard.status(i)));
  const paus = status.includes('borta');
  vantat = dator === null || paus || !framme ? 0 : vantat + dt;
  uppdatera(status);
  vard.sattPausad(paus);
  if (framme && lage === 'vantar' && !paus && HUND.some(harSpelare) && (dator === null || iDemo(dator ? 0 : 1) || vantat > INST.nat.vantaPaAndra)) {
    if (sparat && !sparat.klar) void startaSpelet();
    else startaOppning();
    if (laddar) return;
  }
  const las = () => HUND.map((i): Styrning => slaIhop(platser.platser[i] ? vard.mottagare[i].las(performance.now() / 1000) : STILLA, DEMO ? tangenter.las(i) : STILLA));

  ljud.musik(lage === 'spel' && bana !== yta ? (paus ? 0.3 : 1) : 0);

  if (oppning) {
    // Vem som helst kan hoppa över med vilken knapp som helst.
    const tryck = las().some((s) => s.hopp + s.formaga > 0);
    if (!paus) oppning.steg(dt, innerWidth, innerHeight);
    vy.ritaScen(oppning.scen, oppning.kam);
    if (oppning.slut || (tryck && oppning.t > 0.8)) void startaSpelet();
    return;
  }

  if (rubrikTid > 0 && (rubrikTid -= dt) <= 0) el('rubrik').hidden = true;
  if (!paus) {
    HUND.forEach((i) => {
      const liten = platser.platser[i]?.niva === 'liten';
      varld.vaxla[i] = liten;
      varld.auto[i] = liten || i === dator;
    });
    rest += dt;
    while (rest >= INST.steg) {
      rest -= INST.steg;
      fore = kopia();
      const s = las();
      if (dator !== null) s[dator] = slaIhop(kompis.las(varld, dator), s[dator]);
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
// När världen är ritad byts tassarna mot en knapp. Trycket släpper också igång ljudet, det är webbläsarens regel.
setTimeout(() => {
  const start = el('start'), knapp = start.querySelector('button')!;
  start.querySelector<HTMLElement>('.tassar')!.hidden = true;
  knapp.hidden = false;
  knapp.focus();
  knapp.onclick = () => {
    framme = true;
    knapp.blur();
    knapp.onclick = null;
    start.classList.add('klar');
    setTimeout(() => (stangLogga(), start.remove()), 600);
  };
}, Math.max(300, INST.laddtid * 1000 - performance.now()));

// För automatiska tester och felsökning.
Object.defineProperty(window, 'tvaNosar', { value: { get varld() { return varld; }, get lage() { return lage; }, get dator() { return dator; }, get oppning() { return oppning; }, info: () => ({ fps, ...vy.info() }), vard, platser, adress, Kompis } });
