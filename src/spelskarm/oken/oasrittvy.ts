import * as THREE from 'three';
import { ryggen } from '../../regler/oken/rygg';
import { SITTER } from '../../regler/oken/oasritten';
import { OKEN } from '../../varldar/oknen';
import { boll, cyl, farga, kantad, pa, ror } from '../former';
import { Samling } from '../kontor/samling';
import { Repen } from '../slang';
import { VEMFARG } from '../ringar';
import { darr, klam, knappover, mot, nara, Tassplats, type Del, type Scen } from './del';
import { F } from './farg';
import { P, type G } from './form';
import { kamelen, Ridkamel } from './kameler';

const { sin } = Math, TOPP = 2.6;

/** Den vita kamelen som bär båda genom oasen, tygeln i den storas mun och linorna med vimplar som den hoppar över. */
export function oasrittvyn({ vy, o, liten, stor, fast }: Scen): Del {
  const q = o.oasritt, H = vy.v.hundar, djur = new Samling(0.05), K = new Ridkamel(kamelen(djur, 8, q.d.k), q.kropp);
  vy.rot.add(K.b.g);
  djur.bygg(vy, -286, 44);
  // Vimplarna har båda hundarnas färger, för där behövs båda.
  for (const l of OKEN.oasritt.linor) {
    const [[x0, z0], [x1, z1]] = l.stolpar, hang = TOPP - 0.15 - l.h, langd = Math.hypot(x1 - x0, z1 - z0), y = (f: number) => TOPP - 0.15 - 4 * hang * f * (1 - f), del: G[] = [], n = Math.round(langd / 0.62), vrid = -Math.atan2(z1 - z0, x1 - x0);
    for (const x of [0, langd]) del.push(kantad(pa(cyl(0.07, 0.1, TOPP, '#b9814f', 9), x, TOPP / 2, 0)), kantad(pa(boll(0.13, F.guld, 10), x, TOPP + 0.06, 0)), kantad(pa(cyl(0.3, 0.38, 0.16, '#e2ab72', 12), x, 0.05, 0)));
    del.push(kantad(ror(Array.from({ length: 13 }, (_, k): [number, number, number] => [(k / 12) * langd, y(k / 12), 0]), 0.03, '#fff3d6', 26, 6), 0.6));
    for (let k = 0; k < n; k++) { const f = (k + 0.5) / n; del.push(kantad(pa(farga(new THREE.ConeGeometry(0.21, 0.36, 3, 1).rotateX(P).scale(1, 1, 0.14), VEMFARG[k % 2 ? 'klibb' : 'skall']), f * langd, y(f) - 0.18, 0), 0.6)); }
    for (const d of del) fast.pynt.lagg(d, x0, 0, z0, vrid);
  }
  const vem = ['skall', 'klibb'] as const, hund = [liten, stor] as const, upp = vem.map((v) => new Tassplats(vy, v, 0, 0.03, OKEN.oasritt.vag[0][1], 'klick', 0.92)), knapp = vem.map((v) => knappover(vy, v, 0, 0, OKEN.oasritt.vag[0][1], 0.78));
  const rep = new Repen(20, 0.035), mun = new THREE.Vector3(), grimma = new THREE.Vector3(), sadel = new THREE.Vector3();
  vy.rot.add(rep.g);
  let fart = 0, stannat = 9, landat = 9, sagt = [9, 9], nekar = 0;

  return {
    rita(bild, t, dt) {
      if (!(rep.g.visible = nara(vy, -246, -322, 34, 16))) return;
      K.b.g.visible = !q.borta;
      const rider = q.lage === 'rider', hopp = q.f >= 0 ? sin(q.f * P) : 0, sno = klam(1 - stannat / 0.9);
      stannat += dt;
      landat += dt;
      sagt = sagt.map((s) => s + dt);
      fart = mot(fart, rider && q.f < 0 ? klam(q.fart / 7.4) : 0, 9, dt);
      nekar = mot(nekar, q.star > 0.5 ? 1 : 0, 6, dt);
      const tog = klam(1 - sagt[1] / 0.35);
      K.rita(vy, {
        galopp: q.takt, fart, luft: hopp, tugg: t * 0.9, lock: q.lage === 'vilar' ? 0.72 : 0.2 + sno * 0.5, nick: -tog * 0.22 - sno * 0.3 + klam(1 - landat / 0.4) * 0.25,
        rap: sno * 0.8, ...(sno ? { lutar: -0.2 * darr(stannat, 9, 3) } : null),
      });
      K.b.g.position.y = q.hojd;
      // Framför linan skakar den på huvudet och tittar bakåt på dem.
      K.b.huvud.rotation.y = nekar * (sin(t * 2.6) * 0.45 + 0.2);
      K.b.g.updateMatrixWorld(true);

      // Ryttarna sitter fast i sadeln, hur den än gungar.
      hund.forEach((i, n) => {
        if (H[i].ombord !== 'oasritt') return;
        K.b.kropp.localToWorld(sadel.set(0, ryggen(SITTER[n]), SITTER[n]));
        bild.hundar[i].f.g.position.copy(sadel);
        bild.hundar[i].f.g.updateMatrixWorld(true);
      });
      // Tygeln går från hennes mun till grimman, på var sin sida om halsen.
      rep.borja();
      if (H[stor].ombord === 'oasritt') {
        const f = bild.hundar[stor].f;
        bild.hundar[stor].hallning = { ...bild.hundar[stor].hallning, mun: 1 };
        f.huvud.localToWorld(mun.set(0, f.gap.position.y + 0.02, f.gap.position.z + 0.08));
        for (const x of [-0.16, 0.16]) rep.lagg(mun, K.b.huvud.localToWorld(grimma.set(x, 0, 0.32)), 0.3 * (1 - tog));
      }
      rep.klar();

      hund.forEach((i, n) => {
        const h = H[i], ombord = h.ombord === 'oasritt', [x, z] = q.uppstig(i), vilar = q.lage === 'vilar' && !q.borta && !ombord, langt = Math.hypot(h.x - x, h.z - z);
        upp[n].g.position.set(x, 0.03, z);
        upp[n].rita(t, dt, vilar && langt < 12, q.vid(h));
        // Knappen: över kamelen när det är dags att hoppa upp, och över var och en när linan är nära.
        const nu = q.dags && q.ihop.vantar !== i;
        if (vilar) knapp[n].g.position.set(x, 2.3, z);
        else if (ombord) knapp[n].g.position.set(sadel.x + (n ? 0.75 : -0.75), h.y + (n ? 2.1 : 1.6), h.z);
        knapp[n].rita(t, dt, vilar ? langt < 9 : nu, vilar ? q.vid(h) : nu);
      });
    },
    handelse(_v, h) {
      if (h.typ === 'oken:vagrar') { stannat = 0; vy.puff(h.x, 0.15, h.z - 1.4, '#ffe0b0', 16, 4); }
      else if (h.typ === 'oken:hojtar') sagt[0] = 0;
      else if (h.typ === 'oken:rycker') sagt[1] = 0;
      else if (h.typ === 'oken:sjohov') vy.puff(h.x, 0.05, h.z, '#d6f4ff', 14, 3.6);
      else if (h.typ === 'oken:hov' && h.nr === 1) { landat = 0; vy.puff(h.x, 0.1, h.z, '#ffe0b0', 14, 4); }
    },
  };
}
