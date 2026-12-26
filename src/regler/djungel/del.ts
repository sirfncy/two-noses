import type { Skuttare } from '../fjallvagar';
import type { Styrning } from '../styrning';
import type { Byggare, Kraft } from '../tillagg';
import type { HundLage, Varld } from '../varld';

export type H = 0 | 1;
/** En del av djungeln: ett samarbete med egen fil. `djungeln.ts` frågar delarna i ordning, och allt är frivilligt utom att gå ett steg. */
export abstract class Del {
  constructor(protected readonly v: Varld, protected readonly bygg: Byggare, protected readonly skutt: Skuttare) {}
  get liten(): H {
    return this.v.med('skall') as H;
  }
  get stor(): H {
    return this.v.med('klibb') as H;
  }
  ar(i: H, vem: 'liten' | 'stor') {
    return this.v.typer[i].formaga === (vem === 'liten' ? 'skall' : 'klibb');
  }
  /** Går hunden fritt, utan bubbla och utan att åka på något? */
  fri(h: HundLage) {
    return !h.ombord && !h.bubbla;
  }
  styr(_h: HundLage, _i: H, _s: Styrning): boolean {
    return false;
  }
  spaken(_h: HundLage, _i: H, _s: Styrning): Styrning | null {
    return null;
  }
  skall(_h: HundLage, _i: H): void {}
  klibb(_h: HundLage, _i: H): void {}
  /** Vad knappen gör här, eller null. */
  handling(_h: HundLage, _i: H): string | null {
    return null;
  }
  gor(_h: HundLage, _i: H, _id: string): void {}
  /** Platsen den biter i när den gör det, eller null när den bara trycker. */
  bett(_id: string): { x: number; z: number; y?: number } | null {
    return null;
  }
  grepp(): { id: string; x: number; z: number; r?: number }[] {
    return [];
  }
  runt(): [number, number, number][] {
    return [];
  }
  losta(): string[] {
    return [];
  }
  kraft(_i: H): Kraft | null {
    return null;
  }
  utanfor(_i: H, _p: { x: number; y: number; z: number }): [number, number, number] | null {
    return null;
  }
  kompis(_i: H, _s: Styrning, _ledare: boolean, _tarExtra: boolean): Styrning | null {
    return null;
  }
  abstract steg(styr: readonly [Styrning, Styrning]): void;
}
