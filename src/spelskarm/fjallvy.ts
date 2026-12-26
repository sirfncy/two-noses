import { Group, Mesh } from 'three';
import type { Fjallet } from '../regler/fjallet';
import { Bjornungvy } from './bjornungvy';
import { Bjornvy } from './bjornvy';
import { Gondolvy } from './gondolvy';
import { Bendrivor } from './bendrivor';
import { Termosvy } from './termosvy';
import { Blastvy } from './blastvy';
import { bygg, varmtsken } from './fjall';
import { Fjallbyn } from './fjallbyn';
import { isfargen, kallt, skallsken } from './fjallfarg';
import { Klumpar, Narflock } from './fjallflock';
import { Fjallhundar } from './fjallhund';
import { Isflackvy } from './isflackvy';
import { Isvy } from './isvy';
import { Kulvy, vallyta } from './kulvy';
import { Lavinvy } from './lavinvy';
import { Liftvy } from './liftvy';
import { Blankisvy } from './blankisvy';
import { Snokanonvy } from './snokanonvy';
import { Fjalldjur } from './fjalldjur';
import { blankrum, Fjallkamera } from './fjallkamera';
import { Barmoln } from './fjallmoln';
import { ljuset } from './fjalljus';
import { Kronan } from './kronan';
import { fjallljud, Fjallslingor } from './fjallljud';
import { dimma, malat } from './former';
import type { Kapitelvy } from './kapitelvy';
import type { Marken } from './fjallmark';
import { Norrskensvy } from './norrskensvy';
import { Repvy } from './repvy';
import { Sladvy } from './sladvy';
import { Snodrivvy } from './snodrivvy';
import { Snofall } from './snofall';
import { Toppvy } from './halsduk';
import { Toppdriva } from './toppdriva';
import { Vinschvy } from './vinschvy';
import { Snokrigvy } from './snokrigvy';
import { Snorullevy } from './snorullevy';
import { Snovy } from './snovy';
import type { Varldsvy } from './varldsvy';

/** Norrskensfjället i bild. */
export const reglerna = (vy: Varldsvy) => vy.v.egna as Fjallet;
export let marken: Marken;
let byn: Fjallbyn;
let ungen: Bjornungvy, kanonen: Snokanonvy, blanka: Blankisvy, liften: Liftvy, lavinen: Lavinvy, rullen: Snorullevy, chokladen: Termosvy, kriget: Snokrigvy, rep: Repvy, hundarna: Fjallhundar, klumpar: Klumpar, sno: Snovy, isar: Isvy, skenet: Norrskensvy, kameran: Fjallkamera, kronan: Kronan, molnen: Barmoln, slade: Sladvy, molnhavet: Mesh, toppen: Toppvy, snofall: Snofall, slingor: Fjallslingor, drivan: Toppdriva, bjornen: Bjornvy, djuren: Fjalldjur, gondolen: Gondolvy, snodrivan: Snodrivvy, blasten: Blastvy, flackarna: Isflackvy, vinschen: Vinschvy, kulan: Kulvy, benen: Bendrivor, doljMarken: (kamera: number) => void;
/** Första bilden i ett nytt bygge. */
let forsta = true;
/** Guldbenen lyser lite av sig själva. Annars blir de bruna på natten, när ljuset kommer bakifrån. */
const guldfarg = kallt('fjallguld', 'diffuseColor.rgb*=vec3(1.,.86,.45);glod=vec3(.6,.36,.03);');
/** Hunden får snö över sig, även i scenen dit. */
export const snoa = (i: number) => hundarna?.snoa(i);
export const fjallvy: Kapitelvy = {
  egenLuft: true,
  titthal: true,
  bygg(vy, b) {
    const { m, kall, toppmoln, dolj, stammar } = bygg(vy, b);
    vy.tillDimman = true;
    molnhavet = toppmoln;
    doljMarken = dolj;
    marken = m;
    hundarna = new Fjallhundar(vy, (x, z) => m.yta(x, z));
    klumpar = new Klumpar(vy, isfargen);
    vinschen = new Vinschvy(vy, kall, klumpar, hundarna);
    rep = new Repvy(vy, kall, vinschen);
    kulan = new Kulvy(vy, kall, klumpar, hundarna.rok);
    sno = new Snovy(vy, kall, klumpar, hundarna.rok);
    snodrivan = new Snodrivvy(vy, klumpar, hundarna);
    isar = new Isvy(vy, kall, klumpar, hundarna.rok);
    flackarna = new Isflackvy(vy, (x, z) => m.yta(x, z), kall, hundarna.rok);
    skenet = new Norrskensvy(vy, kall);
    bjornen = new Bjornvy(vy, kall, klumpar, hundarna);
    ungen = new Bjornungvy(vy, kall, klumpar, hundarna.rok);
    gondolen = new Gondolvy(vy, kall, klumpar, hundarna);
    rullen = new Snorullevy(vy, (x, z) => m.yta(x, z), klumpar, hundarna.rok);
    lavinen = new Lavinvy(vy, (x, z) => m.yta(x, z), kall, klumpar, hundarna.rok);
    kanonen = new Snokanonvy(vy, kall, klumpar, hundarna.rok);
    blanka = new Blankisvy(vy, kall, klumpar, hundarna.rok);
    liften = new Liftvy(vy, (x, z) => m.yta(x, z), kall, hundarna.rok);
    byn = new Fjallbyn(vy, kall, hundarna.rok, varmtsken);
    chokladen = new Termosvy(vy, kall, klumpar, hundarna);
    kriget = new Snokrigvy(vy, kall, klumpar, hundarna.rok);
    kameran = new Fjallkamera();
    kronan = new Kronan();
    molnen = new Barmoln(vy);
    slade = new Sladvy(vy, (x, z) => m.yta(x, z), klumpar, hundarna);
    toppen = new Toppvy(vy, klumpar, hundarna);
    drivan = new Toppdriva(vy, (x, z) => m.yta(x, z), klumpar, hundarna);
    blasten = new Blastvy(vy, (x, z) => m.yta(x, z), klumpar, hundarna);
    djuren = new Fjalldjur(vy, (x, z) => Math.max(m.yta(x, z), vallyta(reglerna(vy).kulan.d, x, z)), stammar, klumpar, hundarna);
    benen = new Bendrivor(vy, (x, z) => m.yta(x, z), klumpar, hundarna.rok);
    snofall = new Snofall(vy);
    slingor = new Fjallslingor();
    kall.klar(vy);
    forsta = true;
  },
  handelse(vy, h) {
    if (h.typ === 'skall') skallsken.value.set(h.x, h.z, 0, h.y);
    if (h.typ === 'fjall:snohund' && h.hund !== undefined) hundarna.snoa(h.hund);
    if (h.typ === 'fjall:mjukt' && h.hund !== undefined) hundarna.mjukt(h.hund);
    if (vy.varld) fjallljud(vy.varld, h);
    if (vy.varld) for (const q of [kulan, vinschen, snodrivan, sno, isar, flackarna, skenet, bjornen, ungen, gondolen, rullen, lavinen, liften, kanonen, blanka, chokladen, kriget, slade, toppen, drivan, blasten, djuren, benen]) q.handelse(h);
    if (h.typ === 'fjall:flammar' || h.typ === 'yl') kameran.sla(kronan, h.typ === 'yl');
    if (h.typ === 'fjall:propp') vy.stot(1.5);
    if (h.typ === 'fjall:traff') vy.stot(0.6);
    if (h.typ === 'fjall:kulvander') vy.stot(0.12);
    if (h.typ === 'fjall:hemma') vy.stot(0.5);
    if (h.typ === 'fjall:slag' || h.typ === 'fjall:rasar') vy.stot(0.6);
    if (h.typ === 'fjall:kil' || h.typ === 'fjall:krock') vy.stot(0.7);
    if (h.typ === 'fjall:snobro') vy.stot(1.1);
    if (h.typ === 'fjall:spricker' || h.typ === 'fjall:snoduns' || h.typ === 'fjall:poff' || h.typ === 'fjall:lavin' || h.typ === 'fjall:loss') vy.stot(0.4);
    if (h.typ === 'fjall:duns' || h.typ === 'fjall:dopp') vy.stot(0.8);
    if (h.typ === 'fjall:toppen') vy.stot(1.6);
    if (h.typ === 'fjall:ryter') vy.stot(h.nr === 1 ? 1.2 : 0.9);
    if (h.typ === 'fjall:genom') vy.stot(1.4);
    if (h.typ === 'fjall:forliten' || h.typ === 'fjall:slappt') vy.stot(0.4);
    if (h.typ === 'fjall:prickad') vy.stot(0.2);
    if (h.typ === 'fjall:vaxer') vy.stot(0.15);
    if (h.typ === 'fjall:gren' || h.typ === 'fjall:hjulet') vy.stot(0.35);
    if (h.typ === 'fjall:ombord') vy.stot(h.nr ? 0.5 : 0.15);
    if (h.typ === 'fjall:trad') vy.stot(0.25);
    if (h.typ === 'fjall:dunsar' || h.typ === 'fjall:tippar') vy.stot(1.1);
    if (h.typ === 'fjall:galopp') vy.stot(0.12);
    if (h.typ === 'fjall:slapper' || h.typ === 'fjall:begravd') vy.stot(0.9);
    if (h.typ === 'fjall:muren' || h.typ === 'fjall:murfaller') vy.stot(1.5);
    if (h.typ === 'fjall:slarmur') vy.stot(1);
    if (h.typ === 'fjall:stampar' || h.typ === 'fjall:stocken') vy.stot(0.5);
    if (h.typ === 'fjall:vaggen' || h.typ === 'fjall:porten') vy.stot(0.5);
  },
  // Blank is knäpper mot klorna, annars är det snö överallt.
  underlag: (v, i) => ((v.egna as Fjallet).hal(v.hundar[i]) || (v.egna as Fjallet).blank.ute(i) ? 'sten' : 'sno'),
  // Den som glider på en isfläck springer inte.
  tass: (v, i) => ({ styrka: (v.egna as Fjallet).flackar.nu[i] || (v.egna as Fjallet).blank.ute(i) ? 0 : 1 }),
  // I lavinen springer kameran före hundarna och tittar bakåt.
  vand: () => kameran?.vand ?? 0,
  // På den blanka isen handlar bilden om hela rummet, så att snön framför det ritas även när båda är längst bort.
  // Likadant vid snökanonen, annars försvinner stranden med pumparna så fort båda är på väg över.
  kamera(v) {
    const rum = blankrum(v), { kanon } = v.egna as Fjallet, [k0, k1] = kanon.d.kant, zz = v.hundar.map((h) => h.z);
    if (!rum && !kanon.klar && Math.max(...zz) < k0 + 7.5 && (zz[0] + zz[1]) / 2 > k1 - 5) return { z: (k0 + k1) / 2 + 4 };
    return rum && { z: (rum.d.z + rum.b.slut) / 2 };
  },
  // Halsduken ligger inte löst på marken: den dras upp ur snön, och `Toppvy` ritar den hela vägen.
  sak: () => ({ form: new Group(), vrid: 0 }),
  rita(vy, bild, t, dt) {
    const { kam, hundar } = bild, [a, o] = vy.v.hundar;
    for (const h of hundar) h.hallning = {};
    ljuset(bild, (a.z + o.z) / 2, dt);
    kronan.rita(dt);
    kameran.rita(vy, kam, slade.plats, kronan, dt);
    kameran.ljuset(bild.sol, bild.luft, bild.scen);
    const { vand } = kameran;
    doljMarken(kam.position.z + vand * 50);
    // Fram till blåsten är det trångt med saker: det som dimman redan har svalt ritas inte. Nerifrån isväggen syns inte heller det som ligger bakom kanten på tunneln.
    const trangt = a.z > -186 && !vy.film, skymt = kam.position.y < 14 && kam.position.z > -75, grans = Math.max(kam.position.z - dimma.langt.value + 4, skymt ? -97 : -9999);
    if (trangt) for (const b of vy.bitar) if ((b.d ?? 0) < 12 && b.z + (b.d ?? 0) / 2 < grans) b.g.visible = false;
    // Nerifrån dalen syns bara molnväggen, inte havets kant.
    if (kam.position.y < 12.5) molnhavet.visible = false;
    vy.fjarran.position.copy(kam.position);
    if (forsta) for (const b of vy.v.bana.ben) for (const g of vy.rot.children) if (g.position.x === b.x && g.position.z === b.z) g.traverse((q) => { if (q instanceof Mesh && q.material === malat) q.material = guldfarg; });
    forsta = false;
    Narflock.fram = kam.position.z + 3 + vand * 46;
    Narflock.bak = trangt ? grans : kam.position.z - 64;
    skallsken.value.z += dt;
    kulan.rita(t, dt);
    vinschen.rita(t, dt);
    hundarna.rita(hundar, t, dt);
    rep.rita(hundar, t, dt);
    kriget.rita(t, dt);
    sno.rita(t, dt);
    snodrivan.rita(t, dt);
    isar.rita(t, dt);
    flackarna.rita(dt);
    skenet.rita(t, dt);
    bjornen.rita(t, dt);
    ungen.rita(hundar, t, dt);
    gondolen.rita(t, dt);
    rullen.rita(t, dt);
    lavinen.rita(t, dt, vand);
    liften.rita(t, dt);
    byn.rita(dt);
    kanonen.rita(hundar, t, dt);
    blanka.rita(t, dt);
    chokladen.rita(hundar, t, dt);
    djuren.rita(t, dt);
    molnen.rita(hundar, t, dt);
    slade.rita(t, dt);
    toppen.rita(hundar, t, dt);
    drivan.rita(dt);
    benen.rita(dt);
    blasten.rita(hundar, t, dt);
    snofall.rita(kam, (a.z + o.z) / 2, t, dt);
    klumpar.rita(dt);
    slingor.rita(vy, dt);
  },
};
