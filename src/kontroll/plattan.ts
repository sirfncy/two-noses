import { ansikte, formagaBild, hoppBild, monster, pausBild, tass } from '../bilder';
import { INST } from '../installningar';
import type { Karaktar } from '../karaktarer';
import type { Klient } from '../natverk/klient';
import type { Niva } from '../regler/platser';
import { blipp, hallVaken, vackLjud } from './ljud';

/** Själva kontrollen: spak till vänster, en eller två knappar till höger. Ska gå att använda utan att titta. */
export function byggPlatta(vy: HTMLElement, k: Karaktar, niva: Niva, klient: Klient, onMeny: () => void) {
  const s = klient.styr;
  Object.assign(s, { x: 0, z: 0, haller: false });
  const falt = (typ: 'hopp' | 'formaga', bild: string, namn: string) => `<div class="falt ${typ}" data-typ="${typ}" role="button" aria-label="${namn}"><div class="yta">${bild}</div></div>`;
  vy.innerHTML = `<div class="kontroll" style="--farg:${k.farg};--ljus:${k.ljusFarg};background-image:${monster(k).replaceAll('"', '&quot;')}">
    <div class="halva vanster"><div class="ansikte">${ansikte(k)}</div><div class="spak" hidden><i></i></div></div>
    <div class="halva hoger">${falt('formaga', formagaBild(k), k.formaga === 'skall' ? 'Skall' : 'Klibb')}${niva === 'stor' ? falt('hopp', hoppBild, 'Hopp') : ''}</div>
    <button class="meny" aria-label="Byt nivå. Håll in.">${tass}</button><div class="paus" hidden>${pausBild}</div></div>`;
  const hitta = <T extends HTMLElement>(q: string) => vy.querySelector<T>(q)!;
  const spak = hitta('.spak'), knopp = hitta('.spak i'), bild = hitta('.ansikte');

  const ner = () => {
    vackLjud();
    void hallVaken();
  };

  // Spaken dyker upp där tummen landar och följer fingret tills det lyfts, även utanför halvan.
  let finger: number | null = null, x0 = 0, y0 = 0;
  const styr = (e: PointerEvent) => {
    const { radie, dodzon } = INST.spak;
    let x = (e.clientX - x0) / radie, y = (e.clientY - y0) / radie;
    const l = Math.hypot(x, y);
    if (l > 1) {
      x /= l;
      y /= l;
    }
    knopp.style.transform = `translate(${x * 34}px,${y * 34}px)`;
    const m = Math.min(1, l);
    const styrka = m < dodzon ? 0 : (m - dodzon) / (1 - dodzon) / m;
    s.x = x * styrka;
    s.z = y * styrka;
    klient.skicka();
  };
  const vanster = hitta('.vanster');
  vanster.onpointerdown = (e) => {
    if (finger !== null) return;
    finger = e.pointerId;
    vanster.setPointerCapture(e.pointerId);
    [x0, y0] = [e.clientX, e.clientY];
    spak.style.left = `${x0}px`;
    spak.style.top = `${y0}px`;
    spak.hidden = false;
    bild.style.opacity = '.35';
    ner();
    styr(e);
  };
  vanster.onpointermove = (e) => e.pointerId === finger && styr(e);
  vanster.onpointerup = vanster.onpointercancel = (e) => {
    if (e.pointerId !== finger) return;
    finger = null;
    s.x = s.z = 0;
    spak.hidden = true;
    bild.style.opacity = '';
    klient.skicka();
  };

  vy.querySelectorAll<HTMLElement>('.falt').forEach((f) => {
    const hopp = f.dataset.typ === 'hopp';
    const nere = new Set<number>();
    f.onpointerdown = (e) => {
      f.setPointerCapture(e.pointerId);
      nere.add(e.pointerId);
      if (hopp) s.hopp++;
      else {
        s.formaga++;
        s.haller = true;
      }
      klient.skicka();
      f.classList.add('nere');
      ner();
      blipp(hopp ? k.ton * 1.5 : k.ton, hopp);
    };
    f.onpointerup = f.onpointercancel = (e) => {
      nere.delete(e.pointerId);
      if (nere.size) return;
      if (!hopp) s.haller = false;
      f.classList.remove('nere');
      klient.skicka();
    };
  });

  // Håll in en sekund, så att ingen byter nivå av misstag.
  const meny = hitta('.meny');
  let timer = 0;
  meny.onpointerdown = () => (timer = window.setTimeout(onMeny, 1000));
  meny.onpointerup = meny.onpointercancel = meny.onpointerleave = () => clearTimeout(timer);

  return { ikon: (i: 'spel' | 'paus') => (hitta('.paus').hidden = i !== 'paus') };
}
