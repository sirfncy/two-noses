import { INST } from '../../installningar';
import type { Mal } from '../bana';
import type { Styrning } from '../styrning';
import type { HundLage } from '../varld';
import { avst, blanda, DT, Hall, HUND, mjuk, PI, vrid, type Del, type I, type Rum } from './grund';

const B = INST.kontor.bubbla;
/** Arkivlådorna är en hög mur tvärs över. Munstycket blåser bubblor framför den, och det finns en spak på var sida. */
export const MUR = { z: -151.2, d: 2.4, h: 3.5 } as const;
export const MUNSTYCKE = { x: -2.6, z: -147.2, r: 1.15 } as const, SPAKAR = { nara: { x: 5.2, z: -147.4 }, bortom: { x: 4.6, z: -154.8 } } as const;
const LANDAR = { x: -2.6, z: -155.6 } as const;

/** Revets minne: vattenautomaten blåser bubblor så länge någon trycker. Den ena blåser över den andra, och sedan tvärtom från andra sidan. */
export class Bubblorna implements Del {
  /** Hur stor bubblan vid munstycket är, från 0 till 1. */
  fyllt = 0;
  blaser = false;
  /** Den som sitter i en bubbla, och hur långt den har kommit. */
  readonly farden: [number, number] = [-1, -1];
  readonly over: [boolean, boolean] = [false, false];
  /** Vems spak som är nertryckt. */
  readonly spak: [boolean, boolean] = [false, false];
  klar: boolean;
  private hall;
  constructor(private r: Rum) {
    this.hall = new Hall(r.v);
    this.klar = r.bygg.lost('bubblorna');
    if (this.klar) this.over[0] = this.over[1] = true;
  }
  /** Den stora drar i spaken på den här sidan med svansen. Den lilla trycker på den bortom muren. */
  grepp() { return this.klar ? [] : [{ id: 'spaken', x: SPAKAR.nara.x, z: SPAKAR.nara.z, r: 0.2 }]; }
  private vidBortre = (h: HundLage, i: I) => !this.klar && i === this.r.liten && avst(h, SPAKAR.bortom.x, SPAKAR.bortom.z) < 1.4;
  handling(h: HundLage, i: I) { return this.vidBortre(h, i) ? { typ: 'egen' as const, id: 'spaken' } : null; }
  styr(h: HundLage, i: I): boolean {
    const f = this.farden[i];
    if (f < 0) return false;
    const t = (this.farden[i] = Math.min(1, f + DT / B.fard)), g = mjuk(t), upp = Math.sin(PI * Math.min(1, t * 1.02));
    const gz = h.z;
    h.x = blanda(MUNSTYCKE.x, LANDAR.x, g);
    h.z = blanda(MUNSTYCKE.z, LANDAR.z, g);
    h.y = 0.35 * (1 - t) + upp * (MUR.h + 1.5) + Math.sin(t * 19) * 0.08;
    Object.assign(h, { vx: 0, vy: 0, vz: (h.z - gz) / DT, paMarken: false, knuffar: false, fast: '', ombord: 'bubblan' });
    h.vinkel += (vrid(h.vinkel, PI) + Math.sin(t * 9) * 0.6) * Math.min(1, DT * 4);
    if (t < 1) return true;
    this.farden[i] = -1;
    this.over[i] = true;
    h.ombord = '';
    this.r.bygg.hand('kontor:plopp', h.x, h.y + 0.6, h.z, i);
    this.r.bygg.framsteg();
    this.r.bagar.starta(i, [h.x, 0, h.z - 0.3], 0.16, 0.02);
    return true;
  }
  steg(styr: readonly [Styrning, Styrning]) {
    const { v, bygg, liten, stor } = this.r, forr = this.blaser;
    this.spak[stor] = v.hundar[stor].fast === 'spaken';
    this.spak[liten] = this.hall.las(liten, this.vidBortre(v.hundar[liten], liten) ? 'spaken' : '', styr[liten]);
    this.blaser = this.spak[0] || this.spak[1];
    if (this.blaser && !forr) bygg.hand('kontor:blaser', MUNSTYCKE.x, 0.5, MUNSTYCKE.z);
    for (const i of HUND) if (v.hundar[i].z < MUR.z - MUR.d / 2 && !v.hundar[i].ombord) this.over[i] = true;
    if (this.over[0] && this.over[1] && !this.klar) (this.klar = true), bygg.framsteg();
    const vem = HUND.find((i) => this.farden[i] < 0 && !v.hundar[i].ombord && v.hundar[i].y < 0.4 && avst(v.hundar[i], MUNSTYCKE.x, MUNSTYCKE.z) < MUNSTYCKE.r && !this.spak[i]);
    const upptagen = this.farden.some((f) => f >= 0 && f < 0.35);
    // Bubblan växer runt den som står på munstycket. Slutar det blåsa sjunker den ihop igen, så sakta att även den som släpper och trycker om får iväg vännen.
    this.fyllt = Math.max(0, Math.min(1, this.fyllt + (this.blaser && !upptagen ? DT / (vem === undefined ? 0.9 : B.fyll) : -DT / B.sjunker)));
    if (vem === undefined || !this.blaser) return void (this.fyllt = Math.min(this.fyllt, 0.62));
    if (this.fyllt < 1) return;
    this.fyllt = 0;
    this.farden[vem] = 0;
    v.hundar[vem].ombord = 'bubblan';
    bygg.hand('kontor:lyfter', MUNSTYCKE.x, 0.6, MUNSTYCKE.z, vem);
  }
  losta() { return this.klar ? ['bubblorna'] : []; }

  mal(i: I): Mal | null {
    const h = this.r.v.hundar[i], { liten, stor } = this.r;
    if (this.farden[i] >= 0) return null;
    if (this.over[i]) return i === liten && !this.over[stor] ? { x: SPAKAR.bortom.x - 0.7, z: SPAKAR.bortom.z - 0.5, nara: 0.45, gor: 'hall' } : { x: h.x, z: h.z };
    if (i === stor && !this.over[liten]) return this.farden[liten] >= 0 ? { x: MUNSTYCKE.x + 2.6, z: MUNSTYCKE.z + 0.6, nara: 0.5 } : { x: SPAKAR.nara.x - 0.9, z: SPAKAR.nara.z + 0.6, nara: 0.5, gor: 'hall' };
    return { x: MUNSTYCKE.x, z: MUNSTYCKE.z, nara: 0.35 };
  }
}
