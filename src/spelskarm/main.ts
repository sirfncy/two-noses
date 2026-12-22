import qrcode from 'qrcode-generator';
import { ansikte, form, saknasBild } from '../bilder';
import { INST } from '../installningar';
import { HUNDAR } from '../karaktarer';
import { arRumskod, kontrollAdress, slumpkod } from '../natverk/rum';
import { Vard, type Status } from '../natverk/vard';
import { Platser, type HundNr } from '../regler/platser';
import { slaIhop, STILLA } from '../regler/styrning';
import { Varld, type HundLage } from '../regler/varld';
import { Tangentbord } from './tangentbord';
import { Vy } from './vy';

const el = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const HUND: HundNr[] = [0, 1];

// Rummet och platserna överlever en omladdning, så att telefonerna hittar tillbaka till sina hundar.
const RUM = 'tva-nosar-rum', PLATSER = 'tva-nosar-platser';
let kod = sessionStorage.getItem(RUM) ?? '';
if (!arRumskod(kod)) sessionStorage.setItem(RUM, (kod = slumpkod()));
const platser = new Platser();
platser.franText(sessionStorage.getItem(PLATSER));

const vard = new Vard(kod, platser, () => sessionStorage.setItem(PLATSER, platser.tillText()));
const tangenter = new Tangentbord();
const vy = new Vy(el<HTMLCanvasElement>('duk'), HUNDAR);

// ---------- Panel och hundkort ----------
const adress = kontrollAdress(kod);
const qr = qrcode(0, 'M');
qr.addData(adress);
qr.make();
el('qr').innerHTML = qr.createSvgTag({ scalable: true, margin: 2 });
el('lokalt').hidden = !['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);
const mac = /Mac/.test(navigator.userAgent) && navigator.maxTouchPoints < 2;
document.querySelectorAll<HTMLElement>('.mac').forEach((e) => (e.hidden = !mac));
if (mac && el('lokalt').hidden) {
  el('tillat').hidden = false;
  el('tillat').innerHTML = 'Frågar Macen om nätverket?<span class="tillat-bild" aria-label="Välj Tillåt"><span>Tillåt inte</span><b>Tillåt</b></span>';
}

const kort = HUND.map((i) => {
  const k = HUNDAR[i];
  const d = document.createElement('div');
  d.className = 'hund';
  d.innerHTML = `<div class="bild" style="background:${k.ljusFarg}">${ansikte(k)}</div><div><div class="namn">${form(k)}${k.namn}</div><button>Byt telefon</button></div>`;
  d.querySelector('button')!.onclick = (e) => {
    (e.currentTarget as HTMLElement).blur();
    vard.slapp(i);
  };
  el('hundar').append(d);
  return d;
});

let visaPanel = false;
const knapp = (id: string, f: () => void) =>
  (el(id).onclick = () => {
    el(id).blur();
    f();
  });
knapp('visaqr', () => (visaPanel = !visaPanel));
knapp('hjalp', () => el<HTMLDialogElement>('hjalpruta').showModal());
knapp('helskarm', () => void (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.()));
addEventListener('keydown', (e) => {
  if (e.code === 'Digit0') el('info').hidden = !el('info').hidden;
});

let visat = '';
function uppdatera(status: Status[]) {
  const nyckel = status.join() + visaPanel;
  if (nyckel === visat) return;
  visat = nyckel;
  status.forEach((s, i) => {
    kort[i].dataset.status = s;
    kort[i].querySelector('button')!.hidden = s === 'ledig';
  });
  const borta = HUND.filter((i) => status[i] === 'borta');
  const antal = status.filter((s) => s === 'ledig').length;
  el('uppmaning').textContent = borta.length ? 'Skanna igen om det behövs' : antal === 1 ? 'En telefon till' : 'Skanna med två telefoner';
  const panel = antal > 0 || borta.length > 0 || visaPanel;
  el('panel').hidden = !panel;
  el('visaqr').hidden = antal > 0 || borta.length > 0;
  vy.panel = panel ? (el('panel').offsetWidth + innerHeight * 0.03) / innerWidth : 0;

  const p = el('paus');
  p.hidden = !borta.length;
  p.style.paddingRight = `${vy.panel * 100}vw`;
  p.innerHTML = `<div class="par">${borta.map((i) => `<div class="en"><div>${ansikte(HUNDAR[i])}${saknasBild}</div><p>Väntar på ${HUNDAR[i].namn}s telefon</p><button data-slapp="${i}">Byt telefon</button></div>`).join('')}</div>`;
  p.querySelectorAll<HTMLElement>('[data-slapp]').forEach((b) => (b.onclick = () => vard.slapp(Number(b.dataset.slapp) as HundNr)));
}
addEventListener('resize', () => (visat = ''));

// ---------- Spelets slinga: fysiken i fasta steg, bilden så ofta skärmen vill ----------
const varld = await Varld.skapa([HUNDAR[0].kropp, HUNDAR[1].kropp]);
const kopia = () => varld.hundar.map((h): HundLage => ({ ...h }));
let fore = kopia(), sist = performance.now(), rest = 0, bilder = 0, fps = 0, fpsTid = sist;

function varv(t: number) {
  requestAnimationFrame(varv);
  const dt = Math.min(0.1, Math.max(0, (t - sist) / 1000));
  sist = t;
  const status = HUND.map((i) => vard.status(i));
  uppdatera(status);
  const paus = status.includes('borta');
  vard.sattPausad(paus);
  if (!paus) {
    rest += dt;
    while (rest >= INST.steg) {
      rest -= INST.steg;
      fore = kopia();
      const s = HUND.map((i) => slaIhop(platser.platser[i] ? vard.mottagare[i].las(performance.now() / 1000) : STILLA, tangenter.las(i)));
      varld.steg([s[0], s[1]]);
    }
  }
  vy.rita(fore, varld.hundar, Math.min(1, rest / INST.steg), t / 1000, dt);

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

// För automatiska tester och felsökning.
Object.assign(window, { tvaNosar: { varld, vard, platser, adress } });
