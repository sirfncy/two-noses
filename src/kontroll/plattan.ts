import { ansikte, handlingBild, hoppBild, pausBild, spakBild, tillbakaBild } from '../bilder';
import { INST } from '../installningar';
import type { Karaktar } from '../karaktarer';
import type { Klient } from '../natverk/klient';
import type { Ikon } from '../natverk/protokoll';
import { hallVaken } from '../vaken';
import { blipp, vackLjud } from './ljud';

/** Lyssnarna på hela sidan, som slutar gälla när en ny kontroll byggs. */
let forra: AbortController | null = null;

/** Själva kontrollen: spak till vänster, två lika stora knappar till höger. Uppe i mitten, dit ingen tumme når av misstag, sitter en liten knapp för den som har kört fast: då hoppar båda hundarna tillbaka till den senaste vattenskålen. */
export function byggPlatta(vy: HTMLElement, k: Karaktar, klient: Klient) {
  const s = klient.styr;
  Object.assign(s, { x: 0, z: 0, haller: false, hallerHopp: false });
  const falt = (typ: 'hopp' | 'formaga', bild: string, namn: string) => `<div class="falt bricka ${typ}" data-typ="${typ}" role="button" aria-label="${namn}">${bild}</div>`;
  vy.innerHTML = `<div class="kontroll" style="--farg:${k.farg};--ljus:${k.ljusFarg}">
    <div class="halva vanster"><div class="spak"><div class="platta tra">${spakBild}</div><div class="kula bricka">${ansikte(k)}</div></div></div>
    <div class="halva hoger"><div class="knappar"><div class="platta tra"></div>${falt('formaga', handlingBild, 'Handling')}${falt('hopp', hoppBild, 'Hopp')}</div></div>
    <button class="hem bricka" aria-label="Tillbaka till vattenskålen">${tillbakaBild}</button><div class="paus bricka" hidden>${pausBild}</div></div>`;
  const hitta = <T extends HTMLElement>(q: string) => vy.querySelector<T>(q)!;
  const spak = hitta('.spak'), knopp = hitta('.kula');

  const ner = () => {
    vackLjud();
    void hallVaken();
  };

  // Spaken dyker upp där tummen landar och följer fingret tills det lyfts, även utanför halvan.
  // Glider tummen längre bort än spaken räcker följer spaken med. Annars måste man dra hela vägen tillbaka innan hunden vänder.
  let finger: number | null = null, x0 = 0, y0 = 0;
  const flytta = () => {
    spak.style.left = `${x0}px`;
    spak.style.top = `${y0}px`;
  };
  const styr = (e: PointerEvent) => {
    const { radie, dodzon } = INST.spak;
    let x = (e.clientX - x0) / radie, y = (e.clientY - y0) / radie;
    const l = Math.hypot(x, y);
    if (l > 1) {
      x /= l;
      y /= l;
      [x0, y0] = [e.clientX - x * radie, e.clientY - y * radie];
      flytta();
    }
    const ut = spak.offsetWidth * 0.17;
    knopp.style.transform = `translate(${x * ut}px,${y * ut}px)`;
    const m = Math.min(1, l);
    const styrka = m < dodzon ? 0 : (m - dodzon) / (1 - dodzon) / m;
    s.x = x * styrka;
    s.z = y * styrka;
    klient.skicka();
  };
  const vanster = hitta('.vanster');
  const slappSpak = () => {
    if (finger === null) return;
    finger = null;
    s.x = s.z = 0;
    spak.style.left = spak.style.top = knopp.style.transform = '';
    klient.skicka();
  };
  // Den senaste tummen gäller. Telefonen glömmer ibland att säga till när en tumme lyfts, och då får den gamla inte hålla spaken kvar.
  vanster.onpointerdown = (e) => {
    finger = e.pointerId;
    vanster.setPointerCapture(e.pointerId);
    [x0, y0] = [e.clientX, e.clientY];
    flytta();
    ner();
    styr(e);
  };
  vanster.onpointermove = (e) => e.pointerId === finger && styr(e);
  vanster.onpointerup = vanster.onpointercancel = vanster.onlostpointercapture = (e) => e.pointerId === finger && slappSpak();

  // Hela högra halvan tar emot tryck. Den knapp som ligger närmast tummen gäller, så det går att träffa utan att titta.
  const hoger = hitta('.hoger'), knappar = [...vy.querySelectorAll<HTMLElement>('.falt')];
  const nere = new Map<number, HTMLElement>();
  hoger.onpointerdown = (e) => {
    const langt = (f: HTMLElement) => {
      const q = f.getBoundingClientRect();
      return Math.hypot(e.clientX - q.x - q.width / 2, e.clientY - q.y - q.height / 2);
    };
    const f = knappar.reduce((a, b) => (langt(b) < langt(a) ? b : a)), hopp = f.dataset.typ === 'hopp';
    hoger.setPointerCapture(e.pointerId);
    nere.set(e.pointerId, f);
    if (hopp) {
      s.hopp++;
      s.hallerHopp = true;
    } else {
      s.formaga++;
      s.haller = true;
    }
    klient.skicka();
    f.classList.add('nere');
    ner();
    // Handlingsknappen svarar svagare, för strax därefter hörs hundens skall.
    blipp(hopp ? k.ton * 1.5 : k.ton, hopp, hopp ? 0.25 : 0.12);
  };
  const slappKnapp = (id: number) => {
    const f = nere.get(id);
    if (!f) return;
    nere.delete(id);
    if ([...nere.values()].includes(f)) return;
    s[f.dataset.typ === 'hopp' ? 'hallerHopp' : 'haller'] = false;
    f.classList.remove('nere');
    klient.skicka();
  };
  hoger.onpointerup = hoger.onpointercancel = hoger.onlostpointercapture = (e) => slappKnapp(e.pointerId);

  // Telefonen vet alltid vilka fingrar som ligger på skärmen. Finns det inget på en halva släpps allt där, även om beskedet om att det lyftes aldrig kom.
  const slappAllt = () => {
    slappSpak();
    [...nere.keys()].forEach(slappKnapp);
  };
  const stam = (e: TouchEvent) => {
    const kvar = (halva: HTMLElement) => [...e.touches].some((t) => halva.contains(t.target as Node));
    if (!kvar(vanster)) slappSpak();
    if (!kvar(hoger)) [...nere.keys()].forEach(slappKnapp);
  };
  const dold = () => document.visibilityState === 'hidden' && slappAllt();
  forra?.abort();
  forra = new AbortController();
  const { signal } = forra;
  for (const h of ['touchstart', 'touchend', 'touchcancel'] as const) document.addEventListener(h, stam, { passive: true, signal });
  document.addEventListener('visibilitychange', dold, { signal });
  addEventListener('pagehide', slappAllt, { signal });

  const hem = hitta<HTMLButtonElement>('.hem');
  hem.onclick = () => {
    ner();
    blipp(k.ton * 0.75, false);
    klient.tillbaka();
    // Ett tryck räcker. Knappen vilar medan hundarna är på väg.
    hem.disabled = true;
    setTimeout(() => (hem.disabled = false), (INST.tillbaka.upp + INST.tillbaka.ner + INST.tillbaka.paus) * 1000);
  };

  return {
    ikon(i: Ikon) {
      hem.hidden = i === 'paus';
      const p = hitta('.paus');
      p.hidden = i === 'spel';
      p.classList.toggle('hjalp', i === 'hjalp');
      p.innerHTML = i === 'hjalp' ? handlingBild : pausBild;
    },
  };
}
