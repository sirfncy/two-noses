import { INST } from '../../installningar';
import type { Styrning } from '../styrning';
import type { HundLage } from '../varld';
import { avst, DT, HUND, vrid, type Del, type I, type P2, type Rum, type Glid } from './grund';

const Y = INST.kontor.hyss;
/** Ringklockan på receptionsdisken nås från golvet framför. Kopiatorn har en glasskiva att ligga på och en knapp bredvid. Robotdammsugaren går att åka på. */
export const RINGKLOCKA = { x: 6.4, z: -21.4 } as const, KOPIATOR = { x: 9.8, z: -342.4, glas: [9.8, 1.15, -342.4] as [number, number, number], upp: [8.1, -339.6] as P2, knapp: [6.9, -343.4] as P2 } as const;
export const DAMMSUGARE = { x: -4, z: -346.5, r: 1.05, topp: 0.42, x0: -6, x1: 4.4, z0: -339.5, z1: -349.6 } as const;

/** Sådant som bara är för skojs skull. Kopiatorn och ringklockan går bara att använda ihop. */
export class Hyssen implements Del {
  /** Sekunder sedan klockan ringde, och sedan var och en tryckte på den. Den ringer på riktigt först när båda har tryckt. */
  pling = 99;
  readonly tryckt: [number, number] = [99, 99];
  /** Vem som ligger på glaset, eller −1, sekunder sedan den kopierade, och bilderna som har kommit ut. */
  pagglas: -1 | I = -1;
  /** Vem som är i luften på väg upp. Glaset är upptaget redan från trycket, annars kan båda hamna där och den ena bli kvar för gott. */
  private paVag: -1 | I = -1;
  /** Så länge den har legat där, i sekunder. */
  private legat = 0;
  /** Så länge spaken har hållits åt sidan där uppe. Lite vrider bara hunden, men den som drar vill ner. */
  private drar = 0;
  /** Sekunder sedan den tryckte senast. */
  private tyst = 0;
  kopierar = 99;
  readonly kopior: I[] = [];
  readonly damm: { x: number; z: number; vinkel: number; snurr: number; pa: [boolean, boolean]; vander: number } = { x: DAMMSUGARE.x, z: DAMMSUGARE.z, vinkel: 0.7, snurr: 0, pa: [false, false], vander: 0 };
  private form;
  constructor(private r: Rum) {
    this.form = r.bygg.rund(DAMMSUGARE.x, DAMMSUGARE.topp, DAMMSUGARE.z, DAMMSUGARE.r, 0.5, true);
  }
  handling(h: HundLage, i: I) {
    if (h.y > 0.7) return null;
    if (avst(h, RINGKLOCKA.x, RINGKLOCKA.z + 1.2) < 1.2) return { typ: 'egen' as const, id: 'klockan' };
    if (this.pagglas !== i && avst(h, ...KOPIATOR.knapp) < 1.1) return { typ: 'egen' as const, id: 'kopiera' };
    return this.pagglas < 0 && this.paVag < 0 && avst(h, ...KOPIATOR.upp) < 1.2 ? { typ: 'egen' as const, id: 'glaset' } : null;
  }
  gor(h: HundLage, i: I, id: string) {
    const { bygg, bagar } = this.r;
    if (id === 'klockan') {
      this.tryckt[i] = 0;
      if (this.tryckt[i ? 0 : 1] > Y.klocka) return bygg.hand('kontor:plinga', RINGKLOCKA.x, 2.4, RINGKLOCKA.z, i);
      this.tryckt.fill(99);
      this.pling = 0;
      bygg.hand('kontor:pling', RINGKLOCKA.x, 2.4, RINGKLOCKA.z, i);
    }
    if (id === 'glaset') {
      bygg.hand('kontor:upp', h.x, 1, h.z, i);
      this.paVag = i;
      bagar.starta(i, KOPIATOR.glas, 0.36, 0.7, { vinkel: 0.6, klart: () => { this.pagglas = i; this.drar = 0; this.tyst = 0; this.r.v.hundar[i].ombord = 'kopiatorn'; } });
    }
    if (id === 'kopiera') {
      const vem = this.pagglas;
      if (vem < 0 || this.kopierar < 1.8) return bygg.hand('kontor:nix', h.x, 1, h.z, i);
      this.kopierar = 0;
      if (this.kopior.length > 5) this.kopior.shift();
      this.kopior.push(vem as I);
      bygg.hand('kontor:kopierar', KOPIATOR.x, 1.4, KOPIATOR.z, vem);
    }
  }
  styr(h: HundLage, i: I, s: Styrning): boolean {
    if (this.pagglas !== i) return false;
    const [x, y, z] = KOPIATOR.glas, sida = Math.abs(s.x) > 0.5;
    Object.assign(h, { x, y, z, vx: 0, vy: 0, vz: 0, paMarken: true, ombord: 'kopiatorn', knuffar: false, fast: '' });
    h.vinkel += s.x * Y.vrid * DT;
    this.drar = sida ? this.drar + DT : 0;
    // Trycken som bar upp den kan fortsätta komma en stund. Därför räknas bara ett nytt tryck, efter en paus, och medan ljuset sveper ligger den kvar.
    const nytt = s.formaga > 0 && this.tyst > Y.nyss;
    this.tyst = s.formaga > 0 ? 0 : this.tyst + DT;
    const lyser = this.kopierar < this.legat && this.kopierar < INST.kontor.kopian.efter + 0.1, ner = s.hopp > 0 || nytt || Math.abs(s.z) > 0.6 || this.drar > Y.drar;
    if (ner && !lyser) (this.pagglas = -1), (h.ombord = ''), this.r.bagar.starta(i, [KOPIATOR.upp[0], 0, KOPIATOR.upp[1] + 0.4], 0.3, 0.4);
    return true;
  }
  /** Går dit, och runt det som står i vägen. */
  private mot(i: I, x: number, z: number, s: Styrning): Styrning {
    const { v } = this.r, h = v.hundar[i], till = v.egna.vag?.(i, { x, z }) ?? { x, z }, d = avst(h, till.x, till.z) || 1;
    return { ...s, x: (till.x - h.x) / d, z: (till.z - h.z) / d };
  }
  /** Har spelaren tryckt på klockan gör datorns hund det också. Ligger spelaren på glaset trycker den på knappen. Ligger den själv där kliver den ner när vännen har gått eller när den har tröttnat. */
  kompis(i: I, s: Styrning, ledare: boolean): Styrning | null {
    if (!ledare && this.tryckt[i ? 0 : 1] < Y.klocka && this.tryckt[i] > Y.klocka) {
      const h = this.r.v.hundar[i], x = RINGKLOCKA.x - 0.5, z = RINGKLOCKA.z + 1.5, d = avst(h, x, z);
      if (d < 9 && h.y < 0.7) return d > 0.6 ? this.mot(i, x, z, s) : { ...s, formaga: 1 };
    }
    if (this.pagglas < 0) return null;
    const h = this.r.v.hundar[i], van = this.r.v.hundar[i ? 0 : 1], [x, z] = KOPIATOR.knapp, d = avst(h, x, z);
    if (this.pagglas === i) return ledare || this.legat > (avst(van, x, z) < 4 ? 8 : 1.5) ? { ...s, hopp: 1 } : s;
    // Även uppifrån kopiatorns kant, för där hamnar den lätt när den följer efter vännen upp.
    if (ledare || d > 14 || h.y > 1.6) return null;
    if (d > 0.8) return this.mot(i, x, z, s);
    return this.kopierar > 2.4 ? { ...s, formaga: 1 } : s;
  }
  glider(): Glid[] { return [[this.damm, ['x', 'z', 'vinkel', 'snurr']]]; }
  steg() {
    this.pling += DT;
    this.tryckt[0] += DT;
    this.tryckt[1] += DT;
    this.kopierar += DT;
    this.legat = this.pagglas < 0 ? 0 : this.legat + DT;
    if (this.paVag >= 0 && !this.r.bagar.pa[this.paVag as I]) this.paVag = -1;
    this.dammsug();
  }
  /** Den kör rakt fram tills den stöter i något, vänder på stället och kör vidare. Hundarna kan stå på den och åka med. */
  private dammsug() {
    const { v, bygg } = this.r, d = this.damm;
    if (!v.hundar.some((h) => h.z < -329 && h.z > -376)) return;
    if (d.vander > 0) {
      d.vander -= DT;
      d.vinkel += d.snurr * DT;
    } else {
      const fart = Y.damm * (d.pa[0] || d.pa[1] ? 1.5 : 1), dx = Math.sin(d.vinkel) * fart * DT, dz = Math.cos(d.vinkel) * fart * DT, x = d.x + dx, z = d.z + dz;
      const krock = x < DAMMSUGARE.x0 || x > DAMMSUGARE.x1 || z > DAMMSUGARE.z0 || z < DAMMSUGARE.z1 || HUND.some((i) => !d.pa[i] && v.hundar[i].y < 0.3 && avst(v.hundar[i], x, z) < DAMMSUGARE.r + v.typer[i].kropp.radie && (v.hundar[i].x - d.x) * dx + (v.hundar[i].z - d.z) * dz > 0);
      if (krock) {
        d.vander = 0.9;
        // Den vänder inåt, så att den aldrig fastnar i ett hörn.
        const mal = Math.atan2(-d.x * 0.6 + Math.sin(v.stegNr) * 3, (DAMMSUGARE.z0 + DAMMSUGARE.z1) / 2 - d.z + Math.cos(v.stegNr * 1.7) * 4);
        d.snurr = vrid(d.vinkel, mal) / 0.9;
        bygg.hand('kontor:dammduns', d.x, 0.3, d.z);
      } else {
        for (const i of HUND) if (d.pa[i]) bygg.skjuts(i, dx / DT, dz / DT);
        (d.x = x), (d.z = z);
      }
    }
    for (const i of HUND) {
      const h = v.hundar[i], forr = d.pa[i];
      d.pa[i] = h.paMarken && Math.abs(h.y - DAMMSUGARE.topp) < 0.12 && avst(h, d.x, d.z) < DAMMSUGARE.r + 0.2;
      if (d.pa[i] && !forr) bygg.hand('kontor:dammpa', d.x, 0.5, d.z, i);
      if (d.pa[i] && d.vander > 0) h.vinkel += d.snurr * DT;
    }
    this.form.form.setTranslation({ x: d.x, y: DAMMSUGARE.topp - 0.25, z: d.z });
  }
}
