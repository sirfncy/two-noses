import { Blacket } from './kontor/blacket';
import { Dominon } from './kontor/dominon';
import { Svangdorr } from './kontor/dorren';
import { Flakten } from './kontor/flakten';
import { Flygturen } from './kontor/flygning';
import { Gomstallena } from './kontor/gomt';
import { Bagar, samman, type Del, type I, type Rum } from './kontor/grund';
import { Halslagaren } from './kontor/halslag';
import { Glashissen } from './kontor/hissen';
import { Hyssen } from './kontor/hyss';
import { Jalusin } from './kontor/jalusin';
import { Kaffet } from './kontor/kaffet';
import { KungKatt } from './kontor/katten';
import { Passerkortet } from './kontor/kortet';
import { Kopian } from './kontor/kopian';
import { Krafterna } from './kontor/krafterna';
import { Lamporna } from './kontor/lampor';
import { Laset } from './kontor/laset';
import { Musen } from './kontor/musen';
import { Papegojan } from './kontor/papegojan';
import { Pappret } from './kontor/papper';
import { Rorposten } from './kontor/rorpost';
import { Stadroboten } from './kontor/roboten';
import { Stolar } from './kontor/stolar';
import { Stolsracet } from './kontor/stolsracet';
import { Finalen } from './kontor/trappan';
import { Vagvisaren } from './kontor/vagen';
import { Vikningen } from './kontor/vikning';
import type { Byggare, Tillagg } from './tillagg';
import { Tangenterna } from './kontor/tangenterna';
import type { Varld } from './varld';

/** Kontorets egna regler. Varje sak har en egen fil i `kontor/`, och bilden läser samma lägen. */
export function kontoretsRegler(v: Varld, bygg: Byggare) {
  const bagar = new Bagar(v), r: Rum = { v, bygg, bagar, liten: v.med('skall'), stor: v.med('klibb') };
  const krafter = new Krafterna(r), hyss = new Hyssen(r), blacket = new Blacket(r, krafter), mus = new Musen(r), flakt = new Flakten(r), vikning = new Vikningen(r, flakt), final = new Finalen(r);
  const delar = {
    bagar, dorr: new Svangdorr(r), mus, kort: new Passerkortet(r, mus), stolar: new Stolar(r), fagel: new Papegojan(r), gomt: new Gomstallena(r), halslag: new Halslagaren(r), lampor: new Lamporna(r), krafter, kaffe: new Kaffet(r, krafter), rorpost: new Rorposten(r),
    papper: new Pappret(r), flakt, vikning, flyg: new Flygturen(r, vikning, flakt), hiss: new Glashissen(r), kopian: new Kopian(r, krafter, hyss), blacket, jalusin: new Jalusin(r, krafter, blacket), tangent: new Tangenterna(r), hyss, domino: new Dominon(r), final, race: new Stolsracet(r, krafter), robot: new Stadroboten(r, final), las: new Laset(r, final), katt: new KungKatt(r),
  };
  const lista: Del[] = [bagar, delar.dorr, mus, delar.kort, delar.fagel, delar.stolar, delar.halslag, delar.lampor, krafter, delar.kaffe, delar.rorpost, delar.papper, delar.flakt, delar.vikning, delar.flyg, delar.kopian, delar.hiss, delar.domino, blacket, delar.jalusin, delar.tangent, delar.race, delar.las, delar.final, delar.katt, delar.robot, delar.hyss, delar.gomt];
  const vagen = new Vagvisaren(r, () => lista.flatMap((d) => d.hinder?.() ?? []), () => [...delar.kaffe.bro(), ...delar.papper.bro(), ...delar.tangent.bro()]);
  // På kontorsstolen är knappen bromsen, och den som hamrar skulle bromsa hela vägen.
  return { ...samman(lista), egnaTummar: () => delar.race.fas !== 'star' && delar.race.fas !== 'klar', vag: (i: I, mal: { x: number; z: number }) => vagen.vag(i, mal), utanfor: (i: I, p: { x: number; y: number; z: number }) => delar.fagel.utanfor(i, p) ?? delar.las.utanfor(i, p), ...delar };
}
export type Kontorsregler = Tillagg & Omit<ReturnType<typeof kontoretsRegler>, keyof Tillagg>;
/** Kontorets lägen i en värld, för banan, bilden och testerna. */
export const kontoret = (v: Varld) => v.egna as unknown as Kontorsregler;
