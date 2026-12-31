import * as THREE from 'three';
import { INST } from '../installningar';
import type { Varld } from '../regler/varld';
import { marken } from './undan';

/** Momenten där hela bilden behövs: något kommer farande, det viktiga är långt från hundarna, eller så är kameran redan gjord för just det stället. */
export const HELA: Record<string, string[]> = {
  tradgarden: ['flygningen'],
  storbygget: ['rullen'],
  bokskogen: ['smyga', 'flyget', 'stammen', 'kronan'],
  korallrevet: ['krabban', 'strommen', 'rockan', 'jakten', 'springan', 'ubaten'],
  godisfabriken: ['ballongen', 'degen', 'armen som slår', 'armen som lindar sig', 'armen som är blyg', 'armen som lyfter', 'kanan'],
  norrskensfjallet: ['kulan', 'blasten', 'bjornen', 'gondolen', 'lavinen', 'liften', 'sladen'],
  manen: ['landningen', 'landaren', 'bilen', 'meteorerna', 'hoppbanan', 'planeten', 'farden'],
  oken: ['solporten', 'karavanen', 'oasritten', 'lossanden', 'salen', 'timglaset', 'mattan'],
  djungeln: ['ritten', 'flygodlorna', 'lianerna', 'rexen', 'jakten', 'plattan'],
  kontoret: ['halslagaren', 'kaffet', 'flakten', 'flygturen', 'hissen', 'stolsracet', 'katten'],
};
export const helaBilden = (v: Varld) => !!HELA[v.bana.id]?.includes(v.moment()?.id ?? '');

/** Så högt upp når spaken och knapparna i de nedre hörnen, vid platsen `x` i bilden. Längre in är det fritt. */
const overHornet = (x: number) => { const [bred, hog] = INST.telefonspel.horn[x < 0 ? 0 : 1], q = (1 - Math.abs(x)) / bred; return -1 + hog * Math.sqrt(Math.max(0, 1 - q * q)); };

/**
 * Närmare bild på en telefon. Kameran står rätt för en tv eller en dator, men på en telefon blir hundarna bara några millimeter höga.
 * Därför visas bara mitten av bilden, förstorad. Båda hundarna, knapparna och pilarna ska alltid synas: går de isär vidgas bilden igen, ända till hela bilden om det behövs.
 * Alla mått räknas i hela bilden, från -1 till 1 åt båda hållen.
 */
export class Narbild {
  /** Så mycket förstoras bilden som mest. 1 är hela bilden, som på en dator. */
  mest = 1;
  /** Förstoringen just nu, och mitten av det som syns. */
  z = 1;
  private x = 0;
  private y = 0;
  private fart = 0;
  /** Så länge har det funnits plats att gå närmare. */
  private lugnt = 0;
  private readonly m = new THREE.Vector3();

  borjaOm() {
    this.z = 1;
    this.x = this.y = this.fart = 0;
  }
  /** Talar om för kameran vilken del av bilden som syns. `lutar` är hur långt bilden är flyttad ner under slutets skylt. */
  visa(kam: THREE.PerspectiveCamera, b: number, h: number, lutar: number) {
    const { z } = this, vidd = b * z, hojd = h * z, ner = (hojd - h - this.y * hojd) / 2;
    kam.setViewOffset(vidd, hojd, (vidd - b + this.x * vidd) / 2, ner - hojd * lutar, b, h);
    // Så ligger bilden om den inte lutar, för den kamera som redan är gjord för skylten.
    kam.userData.rak = ner;
  }
  /** Räknar ut nästa bild när allt står på sin plats. Med `hela` går den mjukt tillbaka till hela bilden. */
  steg(kam: THREE.PerspectiveCamera, hundar: { g: THREE.Object3D; hojd: number }[], hela: boolean, dt: number) {
    if (this.mest <= 1 && this.z === 1) return;
    const { kant, ovan, under, upp, in: in_, ut, vantar } = INST.telefonspel, halv = Math.tan((kam.fov * Math.PI) / 360), bred = halv * kam.aspect;
    let x0 = 1, x1 = -1, y0 = 1, y1 = -1, bradska = 0;
    const w0 = 1 / this.z, platser: [number, number][] = [];
    const med = (x: number, y: number, rx: number, ryNer: number, ryUpp: number) => {
      (x0 = Math.min(x0, x - rx)), (x1 = Math.max(x1, x + rx)), (y0 = Math.min(y0, y - ryNer)), (y1 = Math.max(y1, y + ryUpp));
    };
    kam.updateWorldMatrix(true, false);
    kam.matrixWorldInverse.copy(kam.matrixWorld).invert();
    for (const { g, hojd } of hundar) {
      const p = g.getWorldPosition(this.m).applyMatrix4(kam.matrixWorldInverse), d = -p.z;
      if (d < 0.5) continue;
      const x = p.x / d / bred, y = p.y / d / halv;
      platser.push([x, y + (hojd * 0.5) / d / halv]);
      med(x, y, kant, under, ovan + hojd / d / halv);
      // Är hunden på väg ut ur det som syns är det bråttom.
      if (Math.abs(x) < 1 && Math.abs(y) < 1) bradska = Math.max(bradska, Math.min(1, Math.max(Math.abs(x - this.x) - w0 + kant * 0.6, this.y - w0 + under * 0.6 - y, y + hojd / d / halv - this.y - w0 + 0.04) / 0.08));
    }
    for (const [x, y, r] of marken) if (Math.abs(x / bred) < 1 && Math.abs(y / halv) < 1) med(x / bred, y / halv, r / bred + 0.03, r / halv + 0.03, r / halv + 0.03);
    const inom = (q: number) => Math.max(-1, Math.min(1, q)), mellan = (q: number, a: number, b: number) => Math.max(Math.min(a, b), Math.min(Math.max(a, b), q));
    (x0 = inom(x0)), (x1 = inom(x1)), (y0 = inom(y0)), (y1 = inom(y1));
    const ryms = hela || x1 < x0 ? 1 : Math.max(1, Math.min(this.mest, 2 / Math.max(0.01, x1 - x0), 2 / Math.max(0.01, y1 - y0)));
    // Var mitten ska ligga när bilden är förstorad `z` gånger, och hur långt in under spaken eller knapparna någon av hundarna då hamnar.
    const mitten = (z: number) => {
      const w = 1 / z, plats = (q: number, a: number, b: number) => mellan(mellan(q, b - w, a + w), -(1 - w), 1 - w), x = plats(0, x0, x1), topp = platser.map(([hx]) => overHornet((hx - x) / w));
      const y = plats(Math.min(upp, ...platser.map(([, hy], i) => hy - topp[i] * w)), y0, y1);
      return { x, y, skymd: Math.max(0, ...platser.map(([, hy], i) => topp[i] - (hy - y) / w)) };
    };
    let mal = ryms, dar = mitten(mal);
    if (dar.skymd > 0.02) {
      const helt = mitten(1).skymd + 0.02;
      for (let i = 1; i <= 4 && dar.skymd > helt; i++) dar = mitten((mal = ryms + ((1 - ryms) * i) / 4));
    }
    // Den går inte närmare förrän det har funnits plats en stund. Annars skulle bilden gå in och ut hela tiden.
    this.lugnt = mal > this.z + 0.01 ? this.lugnt + dt : 0;
    if (mal > this.z && this.lugnt < vantar) mal = this.z;
    // Inåt går den sakta och tar fart mjukt, utåt fort, så att ingen hinner försvinna ur bild.
    const vill = (Math.log(mal) - Math.log(this.z)) * (mal < this.z ? ut + bradska * 6 : in_);
    this.fart = vill < this.fart ? Math.max(vill, this.fart - (2.5 + bradska * 12) * dt) : Math.min(vill, this.fart + 0.5 * dt);
    this.z = Math.max(1, this.z * Math.exp(this.fart * dt));
    const w = 1 / this.z, fram = 1 - Math.exp(-dt * (3.5 + bradska * 12)), nu = mitten(this.z);
    this.x += (nu.x - this.x) * fram;
    this.y += (nu.y - this.y) * fram;
    (this.x = mellan(this.x, -(1 - w), 1 - w)), (this.y = mellan(this.y, -(1 - w), 1 - w));
  }
}
