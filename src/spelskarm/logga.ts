import * as THREE from 'three';
import type { Karaktar } from '../karaktarer';
import { figur, Rorelse } from './hund';
import { utanSlingor } from './utskrivet';

const P = Math.PI;
const mjuk = (f: number) => { const q = Math.max(0, Math.min(1, f)) - 1; return 1 + q * q * (2.4 * q + 1.4); };

/** Skylten faller ner och slår i (se stil.css), sedan hoppar hundarna upp bakom den. Tider i sekunder. */
const SKYLT = 0.8, HOPP = 0.55, EMELLAN = 0.2;

/** Molnets bollar: hur långt in under skylten, storlek, hur långt den yr ut och upp, och hur sent. Mått i skärmens enhet (--e). */
const DAMM = [[2, 9, 7, -1, 0], [3, 7, 13, -3.5, 0.01], [1, 6, 11, 1.4, 0.02], [4, 5, 18, -1.5, 0.03], [6, 6.6, 3, 1, 0.02], [10, 4.8, 2, 1.2, 0.04]] as const;
/**
 * Delar upp namnet i en bit per bokstav, så att de kan hoppa var för sig när skylten slår i. De mörka kanterna ligger i ett eget lager under,
 * annars skulle en bokstav måla över sin granne. Originalet ligger kvar osynligt och håller skyltens storlek.
 */
function delaUpp(h1: HTMLElement) {
  const em = parseFloat(getComputedStyle(h1).fontSize), ram = h1.getBoundingClientRect(), x0 = ram.left + h1.clientLeft, y0 = ram.top + h1.clientTop, topp = parseFloat(getComputedStyle(h1).paddingTop);
  const bitar: { vad: Node; x: number; y: number }[] = [], matt = document.createElement('span'), mal = document.createRange(), noder = [...h1.childNodes];
  matt.className = 'matt';
  for (const nod of noder) {
    if (nod instanceof Text) [...nod.data].forEach((tecken, i) => {
      mal.setStart(nod, i);
      mal.setEnd(nod, i + 1);
      if (tecken.trim()) bitar.push({ vad: document.createTextNode(tecken), x: mal.getBoundingClientRect().left - x0, y: topp });
    });
    else {
      const q = (nod as Element).getBoundingClientRect();
      bitar.push({ vad: nod.cloneNode(true), x: q.left - x0, y: q.top - y0 });
    }
  }
  matt.append(...noder);
  h1.ariaLabel = matt.textContent!.replace(/^(.*N)/, '$1o');
  const mitt = bitar.findIndex((b) => !(b.vad instanceof Text));
  h1.append(matt, ...['kant', 'yta'].map((namn) => {
    const lager = document.createElement('span');
    lager.className = namn;
    lager.ariaHidden = 'true';
    lager.append(...bitar.map(({ vad, x, y }, i) => {
      const b = document.createElement('i');
      b.append(vad.cloneNode(true));
      b.style.cssText = `left:${x / em}em;top:${y / em}em;--ut:${Math.abs(i - mitt)};--lut:${(i - mitt) * 2.2}deg`;
      return b;
    }));
    return lager;
  }));
  // Dammet som yr ut åt sidorna: ett moln på var sida, också det med alla kanter underst.
  h1.before(...['kant', 'yta'].map((namn) => {
    const damm = document.createElement('div');
    damm.className = `damm ${namn}`;
    damm.append(...[-1, 1].flatMap((sida) => DAMM.map(([in_, s, dx, dy, sen]) => {
      const b = document.createElement('i');
      b.style.cssText = `left:${50 + sida * (50 - in_)}%;--s:${s};--dx:${sida * dx};--dy:${dy};--sen:${sen}s`;
      return b;
    })));
    return damm;
  }));
}

/** Hundarna i logotypen är de riktiga figurerna: de tittar fram bakom skylten, blinkar och följer muspekaren. På nästa skärm sitter de bakom var sin skylt. */
export function loggahundar(ruta: HTMLElement, karaktarer: readonly Karaktar[]) {
  const r = new THREE.WebGLRenderer({ antialias: true, alpha: true }), scen = new THREE.Scene(), kam = new THREE.PerspectiveCamera(9.6, 1, 1, 30);
  utanSlingor(r.getContext());
  ruta.append(r.domElement);
  const sol = new THREE.DirectionalLight('#fff0d6', 2.1);
  sol.position.set(2.5, 5, 6);
  scen.add(new THREE.HemisphereLight('#ffffff', '#d9b58c', 1.8), sol);
  const hundar = karaktarer.map((k, i) => {
    const f = figur(k), liten = k.storlek === 'liten', skala = liten ? 1.14 : 1.12;
    f.g.scale.setScalar(skala);
    f.g.rotation.y = i ? -0.2 : 0.2;
    f.svans.visible = false; // den sticker annars upp bakom huvudet
    scen.add(f.g);
    return { f, ror: new Rorelse(f, k.ansikte.oron === 'hangande', i), x: i ? 0.52 : -0.52, y: liten ? 0.23 : -0.07 };
  });
  kam.position.set(0, 1.2, 9);
  kam.lookAt(0, 1.03, 0);
  const mus = { x: 0, y: 0, tid: -9 };
  const pekar = (e: PointerEvent) => Object.assign(mus, { x: e.clientX / innerWidth - 0.5, y: 0.35 - e.clientY / innerHeight, tid: t });
  addEventListener('pointermove', pekar);
  let bakom: HTMLElement[] = [];
  let t = 0, sist = performance.now(), storlek = '', id = 0, start = SKYLT, uppe = () => {};
  const framme = new Promise<void>((ja) => (uppe = ja));
  const skylt = ruta.parentElement!;
  let typsnitt = false, borjat = false;
  void Promise.race([document.fonts.ready, new Promise((ja) => setTimeout(ja, 1500))]).then(() => (typsnitt = true));
  const rita = (nu: number) => {
    id = requestAnimationFrame(rita);
    const gick = Math.max(0, (nu - sist) / 1000), dt = Math.min(0.05, gick), b = ruta.clientWidth, h = ruta.clientHeight;
    sist = nu;
    // Skylten väntar på sitt typsnitt, så att den inte ändrar storlek mitt i. Hundarna ritas en gång i förväg, så att inget hackar när de hoppar upp.
    if (!typsnitt) return;
    if (!borjat) {
      borjat = true;
      r.compile(scen, kam);
      delaUpp(skylt.querySelector('h1')!);
      skylt.classList.add('fram');
      sist = performance.now(); // klockan går från att skylten börjar falla
      return;
    }
    // De första bilderna är långsamma medan världen ritas upp. Klockan följer med, så att hundarna inte dröjer.
    t += Math.min(0.25, gick);
    if (t > start + EMELLAN + HOPP) uppe();
    if (`${b} ${h}` !== storlek && b && h) {
      storlek = `${b} ${h}`;
      r.setPixelRatio(Math.min(2, devicePixelRatio));
      r.setSize(b, h, false);
      kam.aspect = b / h;
      kam.updateProjectionMatrix();
      // Var sin skylt: räkna om skyltens mitt i bilden till scenens mått.
      const mitt = r.domElement.getBoundingClientRect(), enhet = h / (2 * 9 * Math.tan((kam.fov * P) / 360));
      bakom.forEach((e, i) => {
        const q = e.getBoundingClientRect(), x = (q.left + q.width / 2 - mitt.left - mitt.width / 2) / enhet;
        hundar[i].x = x;
        hundar[i].f.g.rotation.y = Math.atan2(x, 9) + (i ? -0.2 : 0.2);
      });
    }
    hundar.forEach(({ f, ror, x, y }, i) => {
      const f0 = (t - start - i * EMELLAN) / HOPP;
      f.g.visible = f0 > 0;
      f.g.position.set(x, y - 1.3 * (1 - mjuk(f0)), 0);
      ror.steg({ fart: 0, titta: t - mus.tid < 3 ? { sida: mus.x * 1.3 - f.g.rotation.y - x * 0.3, upp: mus.y * 0.7 } : { sida: Math.sin(t * 0.7 + i * 2) * 0.28 - f.g.rotation.y * 0.8, upp: Math.sin(t * 0.9 + i) * 0.08 } }, dt);
    });
    r.render(scen, kam);
  };
  id = requestAnimationFrame(rita);
  /** Ritar inget förrän hundarna flyttas nästa gång. */
  const vila = () => {
    cancelAnimationFrame(id);
    id = 0;
  };
  /** Flyttar hundarna till en annan ruta, med en skylt var att titta fram bakom. */
  const flytta = (till: HTMLElement, skyltar: HTMLElement[]) => {
    till.prepend(ruta);
    bakom = skyltar;
    storlek = '';
    t = 0;
    start = 0.1;
    mus.tid = -9;
    if (id) return;
    sist = performance.now();
    id = requestAnimationFrame(rita);
  };
  /** Tillbaka till sin plats bakom namnet. */
  const hem = () => {
    flytta(skylt, []);
    hundar.forEach((h, i) => { h.x = i ? 0.52 : -0.52; h.f.g.rotation.y = i ? -0.2 : 0.2; });
  };
  /** Skylten faller bara första gången. Kommer man tillbaka hit är den redan på plats, och hela logotypen kommer fram som en bild. */
  const igen = () => skylt.classList.replace('fram', 'igen');
  return { framme, vila, flytta, hem, igen, skall: (i: number) => hundar[i].ror.skall() };
}
