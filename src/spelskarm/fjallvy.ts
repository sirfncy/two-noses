import { BoxGeometry, Group, InstancedMesh, Mesh } from 'three';
import type { Fjallet } from '../regler/fjallet';
import { Blastvy } from './blastvy';
import { bygg } from './fjall';
import { isfargen, kallt, KONTUR, skallsken, snofarg } from './fjallfarg';
import { Klumpar, Narflock } from './fjallflock';
import { Fjallhundar, snopalsen } from './fjallhund';
import { Isvy } from './isvy';
import { Fjallkamera } from './fjallkamera';
import { Barmoln } from './fjallmoln';
import { ljuset } from './fjalljus';
import { fjallljud, Fjallslingor } from './fjallljud';
import { kontur, malat } from './former';
import type { Kapitelvy } from './kapitelvy';
import type { Marken } from './fjallmark';
import { Norrskensvy } from './norrskensvy';
import { Repvy } from './repvy';
import { Sladvy, tvasidig } from './sladvy';
import { Snofall } from './snofall';
import { Toppvy } from './halsduk';
import { Toppdriva } from './toppdriva';
import { Snovy } from './snovy';
import type { Varldsvy } from './varldsvy';

/** Norrskensfjället i bild. */
export const reglerna = (vy: Varldsvy) => vy.v.egna as Fjallet;
export let marken: Marken;
let rep: Repvy, hundarna: Fjallhundar, klumpar: Klumpar, sno: Snovy, isar: Isvy, skenet: Norrskensvy, kameran: Fjallkamera, molnen: Barmoln, slade: Sladvy, molnhavet: Mesh, toppen: Toppvy, snofall: Snofall, slingor: Fjallslingor, drivan: Toppdriva, blasten: Blastvy;
/** Korn som är för små för att synas. Med dem blir också det klart i de första bilderna som annars får sitt material först när det behövs: skuggan av det som finns i många exemplar och av det som syns från båda hållen, och den snöiga pälsen. */
const korn = new Group();
let bilder = 0;
/** Guldbenen lyser lite av sig själva. Annars blir de bruna i månskenet, som kommer bakifrån. */
const guldfarg = kallt('fjallguld', 'diffuseColor.rgb*=vec3(1.,.86,.45);glod=vec3(.6,.36,.03);');
/** Hunden får snö över sig, även i scenen dit. */
export const snoa = (i: number) => hundarna?.snoa(i);
export const fjallvy: Kapitelvy = {
  egenLuft: true,
  forbered: true,
  bygg(vy, b) {
    const { m, kall, toppmoln } = bygg(vy, b);
    molnhavet = toppmoln;
    marken = m;
    hundarna = new Fjallhundar(vy, (x, z) => m.yta(x, z));
    klumpar = new Klumpar(vy, isfargen);
    rep = new Repvy(vy, kall);
    sno = new Snovy(vy, kall, klumpar, hundarna.rok);
    isar = new Isvy(vy, kall, klumpar, hundarna.rok);
    skenet = new Norrskensvy(vy, kall);
    kameran = new Fjallkamera();
    molnen = new Barmoln(vy);
    slade = new Sladvy(vy, (x, z) => m.yta(x, z), klumpar, hundarna);
    toppen = new Toppvy(vy, klumpar, hundarna);
    drivan = new Toppdriva(vy, (x, z) => m.yta(x, z), klumpar, hundarna);
    blasten = new Blastvy(vy, (x, z) => m.yta(x, z), klumpar, hundarna);
    snofall = new Snofall(vy);
    slingor = new Fjallslingor();
    kall.klar(vy);
    const form = new BoxGeometry(0.001, 0.001, 0.001);
    korn.clear().add(new InstancedMesh(form, snofarg, 1), new Mesh(form, tvasidig), new Mesh(form, snopalsen()), ...[0.03, 0.036].map((k) => new Mesh(form, kontur(k, KONTUR))));
    for (const k of korn.children) k.castShadow = true;
    vy.rot.add(korn);
    bilder = 0;
  },
  handelse(vy, h) {
    if (h.typ === 'skall') skallsken.value.set(h.x, h.z, 0, h.y);
    if (h.typ === 'fjall:snohund' && h.hund !== undefined) hundarna.snoa(h.hund);
    if (h.typ === 'fjall:mjukt' && h.hund !== undefined) hundarna.mjukt(h.hund);
    if (vy.varld) fjallljud(vy.varld, h);
    if (vy.varld) for (const q of [sno, isar, skenet, slade, toppen, drivan, blasten]) q.handelse(h);
    if (h.typ === 'fjall:propp') vy.stot(1.5);
    if (h.typ === 'fjall:kil' || h.typ === 'fjall:krock' || h.typ === 'fjall:snobro') vy.stot(0.7);
    if (h.typ === 'fjall:spricker' || h.typ === 'fjall:snoduns' || h.typ === 'fjall:poff' || h.typ === 'fjall:lavin' || h.typ === 'fjall:loss') vy.stot(0.4);
    if (h.typ === 'fjall:duns' || h.typ === 'fjall:dopp') vy.stot(0.8);
    if (h.typ === 'fjall:toppen') vy.stot(1.6);
  },
  // Blank is knäpper mot klorna, annars är det snö överallt.
  underlag: (v, i) => ((v.egna as Fjallet).hal(v.hundar[i]) ? 'sten' : 'sno'),
  // Halsduken ligger inte löst på marken: den dras upp ur snön, och `Toppvy` ritar den hela vägen.
  sak: () => ({ form: new Group(), vrid: 0 }),
  rita(vy, bild, t, dt) {
    const { kam, hundar } = bild, [a, o] = vy.v.hundar;
    ljuset(bild, (a.z + o.z) / 2, dt);
    kameran.rita(vy, kam, slade.plats, dt);
    kameran.ljuset(bild.sol, bild.luft, bild.scen);
    // Nerifrån dalen syns bara molnväggen, inte havets kant.
    if (kam.position.y < 12.5) molnhavet.visible = false;
    vy.fjarran.position.copy(kam.position);
    if (!bilder) for (const b of vy.v.bana.ben) for (const g of vy.rot.children) if (g.position.x === b.x && g.position.z === b.z) g.traverse((q) => { if (q instanceof Mesh && q.material === malat) q.material = guldfarg; });
    korn.visible = bilder++ < 20;
    korn.position.set(a.x, a.y, a.z);
    Narflock.fram = kam.position.z + 3;
    Narflock.bak = kam.position.z - 64;
    skallsken.value.z += dt;
    hundarna.rita(hundar, t, dt);
    rep.rita(hundar, t, dt);
    sno.rita(t, dt);
    isar.rita(t, dt);
    skenet.rita(t, dt);
    molnen.rita(hundar, t, dt);
    slade.rita(t, dt);
    toppen.rita(hundar, t, dt);
    drivan.rita(dt);
    blasten.rita(hundar, t, dt);
    snofall.rita(kam, (a.z + o.z) / 2, t, dt);
    klumpar.rita(dt);
    slingor.rita(vy, dt);
  },
};
