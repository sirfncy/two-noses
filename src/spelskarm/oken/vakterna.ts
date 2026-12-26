import { PYRAMID, STATYER, VAKTPLATTOR } from '../../varldar/oknen';
import { INST } from '../../installningar';
import { boll, brada, cyl, farga, kantad, pa } from '../former';
import { Samling } from '../kontor/samling';
import { darr, klam, mjuk, mot, nara, Tassplats, type Del, type Scen } from './del';
import { F, STEN } from './farg';
import { P, sten, type G } from './form';
import { hundstaty } from './statyer';
import { vingsol } from './tempel';

const { sin, max } = Math, G0 = PYRAMID.golv, N = INST.oken.vakt, H = 5.5;

/** Stenporten: fyra stora stenar med guldlister emellan, och en sol med vingar mitt på. */
function portform(): G[] {
  const b = PYRAMID.portb + 0.1, h = H / 4, ut: G[] = [];
  for (let k = 0; k < 4; k++) ut.push(kantad(pa(sten(b, h, 0.62, 30 + k, [STEN.ljus, STEN.mellan], 0.1), 0, k * h, 0)));
  for (const k of [1, 2, 3]) ut.push(kantad(pa(farga(brada(b - 0.1, 0.16, 0.12, '#fff'), F.guld), 0, k * h, 0.32), 0.6));
  ut.push(...vingsol(0.95).map((g) => pa(g, 0, H * 0.5, 0.42)));
  return ut;
}

/**
 * Vakterna i bild. Varje stenhund härmar hunden på plattan framför sig: hoppar den lilla hoppar den lilla av sten.
 * Landar de på en gång dammar det, och porten sjunker ett hack. Står båda där utan att hoppa visar stenhundarna själva hur man gör.
 */
export function vakterna({ vy, o, liten, stor }: Scen): Del {
  const q = o.vakt, S = STATYER, k = ((S.h - S.sockel) / 2.42) * 0.94, sam = new Samling(0.05), vem = [liten, stor];
  const hund = [-1, 1].map((s) => {
    const g = hundstaty(s < 0 ? 'liten' : 'stor', { mark: s < 0 ? F.lapis : F.korall, steg: 0.1 }), led = sam.sak(g.scale(k, k, k));
    led.position.set(s * S.x, G0 + S.sockel, S.z + 0.25);
    led.rotation.y = -s * 0.06;
    vy.rot.add(led);
    return led;
  });
  const port = sam.lagg(vy, portform(), 0, G0, PYRAMID.port);
  // Plattorna: en rund sten med färgen på den som ska stå där.
  const platta = VAKTPLATTOR.map(([x, z], i) => sam.lagg(vy, [
    kantad(pa(cyl(N.r + 0.12, N.r + 0.2, 0.08, STEN.mellan, 28), 0, 0.03, 0), 0.6), kantad(pa(cyl(N.r - 0.06, N.r - 0.06, 0.05, i ? F.korall : F.lapis, 28), 0, 0.07, 0), 0.3), kantad(pa(cyl(N.r - 0.2, N.r - 0.2, 0.05, STEN.ljus, 28), 0, 0.085, 0), 0.2),
    ...[0, 1, 2, 3].map((n) => kantad(pa(boll(0.07, F.guld, 8), sin((n + 0.5) * P / 2) * N.r, 0.08, sin((n + 1.5) * P / 2) * N.r), 0.4)),
  ], x, G0, z));
  sam.bygg(vy, S.z, 14);
  const tass = VAKTPLATTOR.map(([x, z], i) => new Tassplats(vy, i ? 'klibb' : 'skall', x, G0 + 0.1, z));
  const hojd = [0, 0], duns = [9, 9], vantat = { t: 0 };
  let sjunkit = q.oppen ? H + 0.3 : 0, hack = 9;

  return {
    rita(_b, t, dt) {
      if (!nara(vy, S.z, S.z, 40, 16)) return;
      const bada = q.pa(liten) && q.pa(stor), still = bada && !q.oppen && vem.every((i) => vy.v.hundar[i].paMarken);
      vantat.t = still ? vantat.t + dt : 0;
      // Efter tre sekunder visar stenhundarna: ett litet hopp tillsammans, om och om igen.
      const f = vantat.t > 3 ? (vantat.t - 3) % 1.9 : 9, visar = f < 0.6 ? sin((f / 0.6) * P) * 0.7 : 0, snart = f > 1.5 && f < 1.9 ? sin(((f - 1.5) / 0.4) * P) * 0.12 : 0;
      vem.forEach((i, n) => {
        const h = vy.hundpa[i], uppe = q.pa(i) && !q.oppen && !vy.v.hundar[i].paMarken ? max(0, h.y - G0) * 1.15 : 0;
        hojd[n] = mot(hojd[n], max(uppe, visar), 26, dt);
        duns[n] += dt;
        const tryckt = snart + 0.16 * Math.exp(-duns[n] * 7) * Math.cos(duns[n] * 22), g = hund[n];
        g.position.y = G0 + S.sockel + hojd[n];
        g.scale.set(1 + tryckt * 0.6, 1 - tryckt, 1 + tryckt * 0.6);
        platta[n].position.y = G0 - 0.05 * klam(+q.pa(i));
        tass[n].rita(t, dt, !q.oppen, q.pa(i));
      });
      // Porten: ett hack för varje gemensam duns, och till sist hela vägen ner i golvet.
      hack += dt;
      sjunkit = mot(sjunkit, q.oppen ? max(q.slag * 0.85, (H + 0.3) * mjuk(q.oppen, 0, N.ner)) : q.slag * 0.85, q.oppen ? 30 : 14, dt);
      port.position.y = G0 - sjunkit + 0.1 * darr(hack, 26, 6);
      port.visible = sjunkit < H + 0.2;
    },
    handelse(_v, h) {
      const nr = h.nr ?? 0;
      if (h.typ === 'oken:vakt') (duns[nr] = 0), vy.puff(nr ? S.x : -S.x, G0 + S.sockel, S.z + 1.4, '#f0d6a4', 5, 2);
      else if (h.typ === 'oken:vakthopp') { hack = 0; for (const x of [-S.x, -4.3, -1.6, 1.6, 4.3, S.x]) vy.puff(x, G0 + 0.2, S.z + (Math.abs(x) > 5 ? 2.6 : -2), '#f0d6a4', 6, 2.8); }
      else if (h.typ === 'oken:stenport') for (const x of [-2, -0.7, 0.7, 2]) vy.puff(x, G0 + 0.2, PYRAMID.port + 0.5, '#f0d6a4', 8, 3);
    },
  };
}
