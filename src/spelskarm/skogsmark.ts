import * as THREE from 'three';
import type { Bana } from '../regler/bana';
import { kant } from '../regler/kusten';
import { mjukt } from '../regler/skogen';
import { bokskogen, SKOGEN, SLUT } from '../varldar/bokskogen';
import { BRUS, dimma, farga, glsl, hud, ihop, kantad, malatMaterial, markkontur, pa, ror, sak, slump, stra, tiden, utanSkugga, boll, vattenmaterial } from './former';
import { sten } from './klippor';
import { flyttblock } from './rotter';
import { barkoga, boklov, braken, krona, LOV, lovruska, MOSSA, nattstam, stamtopp, ormbunke, rotform, tjocktlov, tvasidig, type G, type P3 } from './skogsform';
import { ihopLys, Klunga, lys, vaket, type Plats } from './skogsljus';
import { LAB } from '../varldar/labyrinten';
import { hurMorkt, LJUSVAG, medLjus, morkgrad, vagor } from './skogsmorkret';
import type { Pensel, Varldsvy } from './varldsvy';

/** Marken i bokskogen: mossan med stigen av nertrampade löv, månljuset som letar sig ner, mossarna mellan öarna och allt som växer. */
type P2 = [x: number, z: number];
const P = Math.PI, BRETT = 46;
/** Kartan över marken: halva bredden, var den börjar och hur lång den är. */
const KARTA = { halv: 24, fran: 14, langd: 546, nx: 160, nz: 1824 } as const;

// ---------- Öarna ----------
/** En ö uppifrån: hela kanten, och de delar av den som är strand. Vattnet ligger alltid till vänster när man följer stranden. */
interface O { kanten: P2[]; strander: P2[][] }
/** Längs x med en halv meter mellan punkterna där hundarna går, och glesare utanför. */
const langs = (fran: number, till: number, z: (x: number) => number): P2[] => {
  const ut: P2[] = [], s = Math.sign(till - fran);
  for (let x = fran; s * (till - x) > 0; x += s * (Math.abs(x) < 16 ? 0.5 : 1.6)) ut.push([x, z(x)]);
  return [...ut, [till, z(till)]];
};
/** Utanför banan går stranden i vikar. */
const vik = (x: number, z: number) => { const u = Math.max(0, Math.abs(x) - 14); return Math.sin(x * 0.31 + z) * Math.min(1.7, u * 0.22) + Math.sin(x * 0.13 + z * 2) * Math.min(2.4, u * 0.16); };
const fram = (z: number): P2[] => langs(-BRETT, BRETT, (x) => z + kant(bokskogen, z, x) + vik(x, z)), bak = (z: number): P2[] => langs(BRETT, -BRETT, (x) => z - kant(bokskogen, z, x) - vik(x, z));
const rak = (z: number, x: number) => z + 0.15 * Math.sin(x * 0.85 + z) + 0.08 * Math.sin(x * 2.1) + (Math.abs(x) > 14 ? vik(x, z) : 0);
const ov = (z0: number, z1: number): O => { const a = fram(z0), b = bak(z1); return { kanten: [...a, ...b], strander: [a, b] }; };
/** Ön med dammen, som skär in från höger. */
function dammon(z0: number): O {
  const { x0, z0: a, z1: b, z2 } = SKOGEN.DAMM, R = 2.6, horn = (z: number, s: number): P2[] => Array.from({ length: 9 }, (_, i) => { const v = ((i + 0.5) / 9) * (P / 2); return s > 0 ? [x0 + R - Math.sin(v) * R, z - R + Math.cos(v) * R] : [x0 + R - Math.cos(v) * R, z + R - Math.sin(v) * R]; });
  const damm: P2[] = [...langs(BRETT, x0 + R, (x) => rak(a, x)), ...horn(a, 1), ...Array.from({ length: 21 }, (_, i): P2 => [x0 + 0.3 * Math.sin((i / 20) * P) * (0.6 + 0.4 * Math.sin(i * 0.75 + 1)), a - R - 0.2 - (i / 20) * (a - b - 2 * R - 0.4)]), ...horn(b, -1), ...langs(x0 + R, BRETT, (x) => rak(b, x))];
  const f = fram(z0), k = langs(BRETT, -BRETT, (x) => rak(z2, x));
  return { kanten: [...f, ...damm, ...k], strander: [f, damm, k] };
}
const { STRAND, ROTEN, BACK, DAMM } = SKOGEN;
const OAR: O[] = [
  { kanten: [[-BRETT, 40], [BRETT, 40], ...bak(STRAND.kant)], strander: [bak(STRAND.kant)] },
  ov(STRAND.over, ROTEN.kant), ov(ROTEN.over, -120), dammon(-129), ov(-175, BACK.fran),
];
/** Ön med ugglan och den vid havet har branta kanter mot ravinen. De ritas av `ravinen.ts`. */
export const UGGLEON: O = { kanten: [...fram(BACK.till), ...bak(-331)], strander: [fram(BACK.till), bak(-331)] };
export const HAVSON: O = { kanten: [...fram(-405), ...bak(SLUT)], strander: [fram(-405), bak(SLUT)] };

// ---------- Kartan ----------
/** Stigarna av nertrampade löv: halva bredden och punkterna. En ensam punkt är en liten glänta. */
const STIGAR: [halv: number, ...p: P2[]][] = [
  [1.25, [0, 40], [0, 10], [-0.3, 4], [-0.6, 0], [-1.4, -5], [-1.9, -10], [-1, -15.5], [0, -20.6], [-0.4, -24], [-0.2, -28], [1.9, -35.5]], [1.9, [-3.2, -11.6]], [0.75, [-1.2, -14], [4.6, -15.4]], [0.8, [-0.5, -25], [-6, -26.4]], [1.7, [-6, -26.4]], [1.9, [-1.6, -28.6]],
  [1.2, [1.2, -56], [0.8, -62], [0.6, -68.5]], [1.25, [0, -88], [0.8, -95], [0, -103], [1.5, -110], [3, -116.4], [3.2, -121]], [0.75, [0.2, -98.6], [-5, -99.4], [-10.6, -100.3]], [0.7, [1.4, -107], [7, -109.2]], [1.5, [4.6, -116]],
  [1.2, [0.7, -128], [0.2, -134], [-1.5, -139], [-5.5, -144.5], [-8, -149], [-8.4, -156.5], [-6.2, -160], [0, -160.3], [8.6, -160.4], [10.3, -163]], [0.8, [0, -134.2], [5.8, -134.4], [9.6, -134.8]], [1.3, [6.4, -134.6]],
  [1.25, [5.2, -174], [2.6, -177.4], [0.5, -181], [0, -185], [0, -192], [0, -206], [0, -216], [0, -224], [0, -241], [-0.4, -243.6], [1.4, -245.8], [4.6, -246.9], [5.2, -248.9], [4.4, -250.8], [1, -251.9], [-4, -251.5], [-7.9, -252], [-8.5, -254.5], [-7.4, -256.7], [-3.4, -257.7], [0.4, -258.4], [1.5, -260], [1.5, -262.5]], [1.2, [-2.2, -244.4]], [0.7, [0, -194.5], [-5, -198], [-9.4, -199.2]], [0.7, [0, -194.5], [5, -198.6], [9.2, -200.4]], [1.4, [-9.5, -199.4]], [1.4, [9.3, -200.6]],
  [0.65, [0, -211], [-6, -214.6]], [1.9, [-8.6, -216]], [2.6, [8.5, -214.6]], [0.65, [0, -226.6], [-5, -228.4], [-9.2, -228.2]], [0.7, [0, -227.4], [6.2, -231.4]],
  [1.6, [1.5, -266], [0.6, -270], [0, -276], [0, -284], [0, -300], [0, -312]], [3.4, [0, -312.6]],
  // Labyrinten: gångarna, skivan, de två sidorna och gläntan runt trädet.
  [1.3, [0, -404], [0, -411], [0.5, -417], [0, -422], [0, -441.5]], [1.15, [-8.8, -425.2], [8.8, -425.2]], [1.15, [-8.8, -429.6], [8.8, -429.6]], [1.15, [-8.8, -434], [8.8, -434]], [1.1, [-8.8, -425.2], [-8.8, -429.6]], [1.1, [4.4, -425.2], [4.4, -429.6]], [1.1, [-4.4, -429.6], [-4.4, -434]], [1.1, [8.8, -429.6], [8.8, -434]],
  [1.2, [3.8, -445.2], [7.4, -445.2]], [1.2, [0, -448.6], [0, -451], [-2.6, -453.2], [-2.6, -468], [-1.4, -472]], [1.2, [0, -451], [2.6, -453.2], [2.6, -468], [1.4, -472]],
  [5, [0, -476.5]], [1.7, [-4.4, -479], [-7.4, -483], [-7.6, -488], [-5, -492.6], [0, -495]], [1.7, [4.4, -479], [7.4, -483], [7.6, -488], [5, -492.6], [0, -495]], [1.4, [0, -495], [-1.8, -500], [-4.4, -506]], [2.4, [-4.4, -506.4]],
];
const tillStracka = (x: number, z: number, [ax, az]: P2, [bx, bz]: P2) => { const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - ax - dx * t, z - az - dz * t); };
/** Hur långt det är till närmaste stig, från dess kant. Mindre än 0 är på stigen. */
export function tillStigen(x: number, z: number) {
  let d = 6;
  for (const [halv, ...p] of STIGAR) for (let i = 0; i < Math.max(1, p.length - 1); i++) {
    const a = p[i], b = p[i + 1] ?? a;
    if (z < Math.min(a[1], b[1]) - 8 || z > Math.max(a[1], b[1]) + 8) continue;
    d = Math.min(d, tillStracka(x, z, a, b) - halv);
  }
  return d;
}
/** Röd: avståndet till stigen. Grön: avståndet till stranden. */
function kartan() {
  const { halv, fran, langd, nx, nz } = KARTA, a = new Uint8Array(nx * nz * 4), stranden = [...OAR, UGGLEON, HAVSON].flatMap((o) => o.strander.flat()).filter(([x]) => Math.abs(x) < halv + 4).sort((p, q) => q[1] - p[1]);
  let forst = 0;
  for (let k = 0; k < nz; k++) {
    const z = fran - ((k + 0.5) / nz) * langd;
    while (forst < stranden.length && stranden[forst][1] > z + 6) forst++;
    const nara: P2[] = [];
    for (let i = forst; i < stranden.length && stranden[i][1] > z - 6; i++) nara.push(stranden[i]);
    for (let i = 0; i < nx; i++) {
      const x = ((i + 0.5) / nx - 0.5) * 2 * halv, q = (k * nx + i) * 4;
      let s = 5;
      for (const [sx, sz] of nara) s = Math.min(s, Math.hypot(sx - x, sz - z));
      a[q] = Math.max(0, Math.min(255, ((tillStigen(x, z) + 2) / 8) * 255));
      a[q + 1] = (s / 5) * 255;
      a[q + 3] = 255;
    }
  }
  const t = new THREE.DataTexture(a, nx, nz);
  t.magFilter = t.minFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  return t;
}
const bilden = { value: null as THREE.Texture | null };
/** Gryningen på andra sidan ravinen: 0 är natt och 1 är morgon. */
export const gryning = { value: 0 };

/** Skogens golv: mossa i breda penseldrag, stigen, fallna löv och månljus i fläckar som sakta rör sig. Stupar det neråt blir det jord med mossa som hänger över. */
export const skogsfarg = medLjus(malatMaterial('skogsgolv', `
vec4 karta=texture2D(markkarta,vec2((vQ.x+${KARTA.halv}.)/${KARTA.halv * 2}.,(${KARTA.fran}.-vQ.z)/${KARTA.langd}.));
float ax=abs(vQ.x),utanfor=smoothstep(${KARTA.halv - 1}.,${KARTA.halv}.,ax),gang=mix(karta.r*8.-2.,6.,utanfor),str=mix(karta.g*5.,5.,utanfor);
float drag=n3(vec3(vQ.x*.35+vQ.z*.12,3.,vQ.z*1.5))*.6+n3(vec3(vQ.x*1.1,7.,vQ.z*3.6))*.4,stor=smoothstep(.22,.78,n3(vec3(vQ.xz*.15,5.).xzy)*.62+drag*.38),dutt=n3(vec3(vQ.x*3.1+vQ.z*.5,2.,vQ.z*1.5));
vec3 m=mix(${glsl('#2c5d63')},${glsl('#478880')},stor);
m=mix(m,${glsl('#263f5e')},smoothstep(.64,.75,dutt)*.5);
m=mix(m,${glsl('#79bfb4')},(1.-smoothstep(.2,.29,dutt))*.42);
// Kuddar av mossa i grupper, ljusa mot månen och mörka nertill, så att den tomma marken får form.
vec2 kp=vQ.xz*vec2(.58,.76),kc=floor(kp);float kr=.15+.24*h3(vec3(kc,27.));
vec2 kf=(fract(kp)-.5-(vec2(h3(vec3(kc,23.)),h3(vec3(kc,25.)))-.5)*(.62-1.5*kr))/kr;
float kd=length(kf)+(dutt-.5)*.3,kudde=step(.18,h3(vec3(kc,21.)))*step(.54,n3(vec3(kc.x*.31,29.,kc.y*.27)))*smoothstep(.55,1.2,gang)*smoothstep(1.,1.8,str);
if(kudde>.01&&kd<1.3){float mot=smoothstep(.8,-.85,kf.y-kf.x*.35),korn=n3(vec3(vQ.x*8.,4.,vQ.z*6.));
vec3 kk=mix(${glsl('#1f5550')},${glsl('#4f9f78')},mot);kk=mix(kk,${glsl('#8fd19a')},smoothstep(.56,.68,korn)*mot*.6);kk*=1.-.34*smoothstep(.78,.96,kd);
m*=1.-.38*kudde*(1.-smoothstep(1.,1.28,kd))*smoothstep(-.3,.8,kf.y);
m=mix(m,kk,(1.-smoothstep(.96,1.,kd))*kudde);}
// På morgonen är mossan gräsgrön och varm.
float morgon=gry*(1.-smoothstep(-404.,-400.,vQ.z));
m=mix(m,m*vec3(1.34,1.16,.68)+vec3(.035,.04,0.),morgon);
// Stigen, ljus av torra löv, med en mörkare kant som ritar upp den.
float slinga=gang-(n3(vec3(vQ.xz*.85,1.).xzy)-.5)*1.5,stig=1.-smoothstep(-.35,.4,slinga);
vec3 tramp=mix(${glsl('#8a7f94')},${glsl('#bdb0ba')},drag);
m=mix(m,tramp,stig);
m*=1.-.95*stig*(1.-stig);
// Fallna boklöv, tätast bredvid stigen.
float gles=n3(vec3(vQ.xz*.42,9.).xzy),lv=0.;
vec3 l1=lovet(vQ.xz*2.1,1.),l2=lovet(mat2(.8,-.6,.6,.8)*vQ.xz*1.62,4.);
float tatt=mix(.3,.85,smoothstep(2.6,.2,abs(slinga-.5)))*smoothstep(.3,.62,gles+.12);
vec3 lt=l1.x>.5?l1:l2;
if(max(l1.x,l2.x)>.5&&lt.y<tatt){vec3 lf=mix(${glsl('#a37f8c')},${glsl('#cfaaa6')},fract(lt.y*13.));lf=mix(lf,${glsl('#6f5a7a')},step(.68,fract(lt.y*29.)));m=mix(m,lf*(1.+.25*lt.z),.9);}
// Fuktigt och mörkt närmast vattnet.
m=mix(m,${glsl('#27405a')},(1.-smoothstep(.0,1.1,str+(drag-.5)*1.3))*.62);
// Kanten är brant: mossan hänger över jorden.
float brant=1.-smoothstep(.5,.86,abs(normalize(cross(dFdx(vQ),dFdy(vQ))).y));
if(brant>.01){float rand=n3(vec3((vQ.x+vQ.z)*2.3,1.,(vQ.x-vQ.z)*2.3)),lodrat=n3(vec3(vQ.x*3.+vQ.z*3.,vQ.y*.7,1.));
vec3 jord=mix(${glsl('#453f4c')},${glsl('#6d6468')},smoothstep(.3,.7,lodrat));jord=mix(jord,${glsl('#9a9296')},smoothstep(.71,.77,n3(vQ*3.4))*.7);
jord=mix(jord,${glsl('#2a3a4c')},smoothstep(-.6,-1.12,vQ.y));
m=mix(m,mix(jord,mix(${glsl('#2f6b5c')},${glsl('#5aa287')},drag),smoothstep(-.52,-.3,vQ.y+(rand-.5)*.55)),brant);}
m*=1.-.3*smoothstep(14.5,23.,ax);
// Månljuset genom kronorna.
float fl=n3(vec3(vQ.x*.17+sin(tid*.045)*.7,8.,vQ.z*.19+tid*.013))*.68+n3(vec3(vQ.x*.52-tid*.02,3.,vQ.z*.56))*.32,mane=smoothstep(.55,.585,fl)*(1.-brant);
m*=mix(mix(vec3(.74,.8,.98),vec3(1.34,1.42,1.5),mane),mix(vec3(1.12,1.,.94),vec3(1.62,1.32,1.12),mane),morgon);
diffuseColor.rgb=m;`, {
  huvud: `uniform sampler2D markkarta;uniform float gry;
${LJUSVAG}vec3 lovet(vec2 p,float fro){vec2 c=floor(p),f=fract(p)-.5;float a=h3(vec3(c,fro))*6.283,s=h3(vec3(c,fro+3.));f-=(vec2(h3(vec3(c,fro+5.)),h3(vec3(c,fro+7.)))-.5)*.36;f=mat2(cos(a),-sin(a),sin(a),cos(a))*f;float y=f.y/.32,b=.155*(1.-y*y)*(1.-.25*y);return vec3(step(abs(y),1.)*step(abs(f.x),b),s,1.-smoothstep(.008,.024,abs(f.x)));}
`, uniformer: { markkarta: bilden, gry: gryning, vagor },
}), `
// Daggdroppar som glimmar till, var och en i sin egen takt.
float nara=1.-smoothstep(13.,27.,length(vViewPosition));
vec2 dc=vQ.xz*2.1,di=floor(dc);float dh=h3(vec3(di,2.));
float dagg=step(.83,dh)*(1.-smoothstep(.02,.06,length(fract(dc)-.5-(vec2(h3(vec3(di,4.)),h3(vec3(di,6.)))-.5)*.6)))*(.25+.75*pow(.5+.5*sin(tid*(.7+dh)+dh*40.),4.))*(1.-stig)*(1.-brant)*nara;
outgoingLight+=vec3(.5,.78,1.)*dagg*.62*(1.-gry);
// Skallets våg: fronten rullar ut, och efter den lyser mossan i prickar och stigens kanter som två band.
vec2 sv=skallsken(vQ.xz);
if(sv.x+sv.y>.004){float kanten=1.-smoothstep(0.,.34,abs(slinga-.18)),prick=1.-smoothstep(.2,.31,dutt),tradar=smoothstep(.63,.7,n3(vec3(vQ.x*1.9,6.,vQ.z*1.9)));
// Där lyktan redan lyser behövs inte skallets ljus, annars blir marken vit.
sv*=1.-.8*smoothstep(.16,.5,dot(outgoingLight,vec3(.35,.55,.1)));
outgoingLight+=sv.x*(vec3(.008,.085,.1)*(1.-stig*.7)+vec3(.05,.42,.38)*prick*(1.-stig)+vec3(.02,.2,.24)*tradar*(1.-stig)+vec3(.26,.66,.5)*kanten*(.5+.6*drag))*(1.-brant*.5)+vec3(.3,.8,.72)*sv.y*.5;}`);

/** Mossen: mörkt stilla vatten med gungflyn av vitmossa, och månen i smala strimmor. I bäckarna rinner det. */
const mosse = vattenmaterial('mosse', `
float rinner=max(smoothstep(-119.,-121.,vQ.z)*smoothstep(-130.,-128.,vQ.z),max(smoothstep(-161.,-163.,vQ.z)*smoothstep(-177.,-175.,vQ.z),smoothstep(-259.,-261.,vQ.z)*smoothstep(-269.,-267.,vQ.z)));
float v1=n3(vec3(vQ.x*.13+tid*.02,1.,vQ.z*.3)),v2=n3(vec3(vQ.x*.5+v1*2.+tid*mix(.04,.9,rinner),4.,vQ.z*1.7)),v3=n3(vec3(vQ.x*2.4+tid*mix(.05,1.6,rinner),2.,vQ.z*6.));
vec3 vt=mix(${glsl('#163b50')},${glsl('#245f74')},smoothstep(.25,.75,v1));
vt=mix(vt,${glsl('#3f8b9c')},smoothstep(.58,.68,v2+v3*.1)*.55);
vt=mix(vt,${glsl('#b9f1f4')},smoothstep(.72,.76,v2*.75+v3*.32)*mix(.55,.8,rinner));
float g1=n3(vec3(vQ.x*.34,6.,vQ.z*.42)),g2=n3(vec3(vQ.x*1.7,3.,vQ.z*1.9)),fly=(g1*.72+g2*.28)-.09*smoothstep(6.,13.,abs(vQ.x));
float om=(1.-smoothstep(.36,.38,fly))*(1.-rinner);
// Vitmossan skiftar från grönt till rosa, är mörkast ut mot vattnet och har ängsull i små prickar.
float inat=1.-smoothstep(.24,.37,fly),ros=smoothstep(.5,.66,n3(vec3(vQ.x*.23,8.,vQ.z*.31)+2.));
vec3 vm=mix(mix(${glsl('#275d58')},${glsl('#4a9079')},smoothstep(.2,.8,g2*.6+inat*.4)),mix(${glsl('#5a4a6c')},${glsl('#96738c')},smoothstep(.2,.8,g2*.6+inat*.4)),ros*.75);
vm=mix(vm,mix(${glsl('#86c9a8')},${glsl('#cfa3b4')},ros),smoothstep(.68,.78,n3(vec3(vQ.xz*3.4,1.).xzy))*(.15+.45*inat));
vec2 ull=vQ.xz*2.3,uc=floor(ull);float ut=length((fract(ull)-.5-(vec2(h3(vec3(uc,41.)),h3(vec3(uc,43.)))-.5)*.6)*vec2(1.,.8));
vm=mix(vm,${glsl('#e6f3f1')},(1.-smoothstep(.07,.11,ut))*step(.86,h3(vec3(uc,45.)))*inat);
// Runt gungflyna är vattnet grunt och ljusare.
vt=mix(vt,${glsl('#3a8794')},smoothstep(.5,.42,fly)*(1.-rinner)*.6);
// Ringar som sakta breder ut sig, som när någon liten tittar upp.
for(float k=0.;k<2.;k++){vec2 rp=vQ.xz/6.5+k*vec2(.5,.37),rc=floor(rp);float rt=tid*.11+h3(vec3(rc,51.+k))*7.,ro=floor(rt),ru=fract(rt),rd=length((fract(rp)-.5-(vec2(h3(vec3(rc,ro+53.)),h3(vec3(rc,ro+57.)))-.5)*.4)*6.5);
float rr=ru*1.7,rv=smoothstep(.0,.12,ru)*pow(1.-ru,1.5)*step(.45,h3(vec3(rc,ro+61.+k)))*(1.-rinner);
vt=mix(vt,${glsl('#a5e6ea')},rv*.8*max(smoothstep(.09,.04,abs(rd-rr)),.6*smoothstep(.07,.03,abs(rd-rr*.6))));}
vt=mix(vt,${glsl('#0f2c3e')},(1.-smoothstep(.38,.415,fly))*(1.-rinner));
diffuseColor.rgb=mix(vt,vm*.78,om);`);

const PROFIL: [ut: number, y: number][] = [[0.62, -1.42], [0.34, -1.14], [0.16, -0.86], [0.1, -0.58], [0.17, -0.36], [0.15, -0.17], [0.05, -0.045], [-0.14, 0.012], [-0.55, 0]];
/** Strandkanten: en rundad vall ner i vattnet, längs hela stranden. */
export function vall(strand: P2[], profil = PROFIL, olik = 0.09): G {
  return hud(strand.map(([x, z], i): P3[] => {
    const a = strand[Math.max(0, i - 1)], b = strand[Math.min(strand.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l, nz = (b[0] - a[0]) / l;
    return profil.map(([ut, y], k): P3 => { const u = ut + (k < 5 ? (slump(Math.round(x * 2), k + Math.round(z)) - 0.5) * olik * 2 + Math.sin(x * 1.7 + z * 1.3 + k) * olik : 0); return [x + nx * u, y, z + nz * u]; });
  }), false, false);
}
/** Ön som ett stycke: ovansidan och vallen runt om, med en mörk linje längs kanten. */
export function onsMark(vy: Varldsvy, o: O, profil = PROFIL, olik?: number) {
  const yta = farga(new THREE.ShapeGeometry(new THREE.Shape(o.kanten.map(([x, z]) => new THREE.Vector2(x, -z)))).rotateX(-P / 2).translate(0, -0.006, 0), '#fff'), vallar = o.strander.map((s) => farga(vall(s, profil, olik), '#fff')), g = new THREE.Group(), zs = o.kanten.map((p) => p[1]);
  const mark = utanSkugga(sak(ihop([yta, ...vallar]), 0, skogsfarg)), linjer = vallar.map((v) => markkontur(v, 0.06));
  g.add(mark, ...linjer);
  // Stränderna är breda och hamnar lätt i bild fast de ligger bakom kameran eller långt borta i diset. Där syns ingen linje.
  const spann = o.strander.map((s) => { const z = s.map((p) => p[1]); return [Math.min(...z), Math.max(...z)]; });
  vy.uppdatera.push(() => { const [a, b] = vy.v.hundar; linjer.forEach((l, i) => (l.visible = spann[i][1] > Math.min(a.z, b.z) - 75 && spann[i][0] < Math.max(a.z, b.z) + 35)); });
  vy.rot.add(g);
  vy.bitar.push({ g, z: (Math.min(...zs) + Math.max(...zs)) / 2, d: Math.max(...zs) - Math.min(...zs) });
}

// ---------- Det som växer ----------
/** Upptagna platser: runda ytor där inget får växa, för att de behövs i spelet. */
export type Upptaget = [x: number, z: number, r: number][];
/** En liten mossig kudde med strån. */
const mosskudde = (r: number, n: number) => pa(boll(r, (_x, y) => (y > r * 0.35 ? MOSSA[1] : y > 0 ? MOSSA[0] : MOSSA[2]), 10), 0, 0, 0, [0, n, 0], [1.3, 0.55, 1]);
const strat = (h: number, b: number, n: number) => stra(h, b, ['#3c8a70', '#4fa586', '#2f7560'][n % 3], 0.05 + h * 0.03, new THREE.Color('#a8ecca'), [4, 3]);

/** Stammarna vid sidan av banan: plats och tjocklek. Runt ugglan och ravinen ser man dem uppifrån, och där har de en riktig krona. Den ritas i `ravinen.ts`. */
export const STAMMARNA: { x: number; z: number; r: number; /** Kronans mitt och storlek. */ krona?: { x: number; y: number; r: number } }[] = [];
/** Rader av stammar, ormbunkar, stenar och löv längs hela banan. */
export function vaxtlighet(b: Bana, { stort, smatt }: Pensel, upptaget: Upptaget) {
  const ormbunkar: Plats[] = [], liljor: Plats[] = [], TON = ['#ffffff', '#d6f2e4', '#eafff0', '#bfe3dc'].map((f) => new THREE.Color(f));
  const ledigt = (x: number, z: number, r: number) => upptaget.every(([ux, uz, ur]) => Math.hypot(ux - x, uz - z) > ur + r);
  const land: P2[] = [[14, STRAND.kant], [STRAND.over, ROTEN.kant], [ROTEN.over, -120], [-129, DAMM.z2], [-175, BACK.fran], [BACK.till, -331], [-405, SLUT]];
  const lagg = (vart: typeof stort, x: number, z: number, y: number, ...g: G[]) => vart(z, ...g.map((q) => q.translate(x, y, z)));
  // Stammarna på banan har en kropp i reglerna. Den synliga stammen är lite smalare, för rötterna breder ut sig.
  b.runda.filter((q) => q.typ === 'bok').forEach((q, i) => {
    if (q.x === SKOGEN.ROTSTAM.x && q.z === SKOGEN.ROTSTAM.z) return;
    // Bredvid ugglan ligger två flyttblock i stället, så att vingarna får plats när hon lyfter.
    if (Math.abs(q.z - SKOGEN.uggla.z) < 3 && Math.abs(q.x) < 10) return lagg(stort, q.x, q.z, 0, flyttblock(q.r * 2, q.r * 1.9, 3.1 + (i % 2) * 0.5, i + 4));
    lagg(stort, q.x, q.z, 0, ...nattstam(q.r > 2 ? 15 : 12.5, q.r * 0.76, i * 3 + 5, { ljus: 0.8, fin: q.r > 2 ? 1.4 : 1, rot: 0.6 }), ...(q.z > -272 ? [stamtopp(12.5, q.r * 0.76, i * 3 + 5)] : []), ...(i % 2 ? barkoga(0.1, 2.6 + slump(i) * 1.4, q.r * 0.72, 0.2) : []));
  });
  let nr = 0, hoga = 0;
  STAMMARNA.length = 0;
  for (const [z0, z1] of land) for (let z = z0 - 0.9; z > z1 + 0.6; z -= 3.3) for (const s of [-1, 1]) for (const rad of [0, 1, 2]) {
    const n = nr++, r = 0.55 + slump(n, 1) * 0.6 + (rad ? 0.15 : 0), x = s * ([15.6, 19.4, 24.6][rad] + slump(n, 2) * [1.5, 3, 5][rad]), pz = Math.min(z0 - 0.7, z - slump(n, 3) * 2.2 - rad * 1.1);
    if (pz < z1 + 0.7 || (z1 === DAMM.z2 && s > 0 && pz < DAMM.z0 + 0.8 && pz > DAMM.z1 - 0.8) || slump(n, 4) < 0.12) continue;
    // Framför ugglan och havet är det öppet, så att de syns.
    if (pz < SLUT + 5) continue;
    const i = hoga, topp = pz < -272 ? { x: x + s * 0.6, y: 12.6 + slump(i, 2) * 1.6 - (pz < SLUT + 18 ? 1.2 : 0), r: 2.5 + r * 0.9 + slump(i, 4) * 1.1 } : undefined;
    if (topp) hoga++;
    STAMMARNA.push({ x, z: pz, r, krona: topp });
    // Utan riktig krona är de så höga att toppen aldrig syns, inte ens när kameran lyfter för att hundarna är långt isär.
    lagg(rad ? smatt : stort, x, pz, 0, ...nattstam(13, r, n, { fin: [0.85, 0.55, 0.45][rad], ljus: rad ? 0.35 : 0.7, rotter: rad ? 0 : 5 }));
    if (!topp) lagg(smatt, x, pz, 0, stamtopp(13, r, n, { fin: rad ? 0.5 : 0.85 }));
    // Bladen till vänster skuggar gläntan. Där skuggan av stammen slutar blir den till fläckar. De är platta, så i en riktig krona ligger de gömda inuti.
    if (!rad && s < 0 && slump(n, 10) < 0.7) stort(pz, topp ? krona(3.4, n, 0).scale(topp.r * 0.115, 0.5, topp.r * 0.115).translate(topp.x, topp.y, pz) : krona(3.4, n, 21).translate(x + 0.4, 0, pz));
    if (!rad && slump(n, 5) < 0.5) lagg(smatt, x, pz, 0, ...barkoga(0, 2.2 + slump(n, 6) * 2.6, r * 0.96, 0.16));
    // Lövruskor som hänger in i bilden.
    if (!rad && slump(n, 7) < 0.45) smatt(pz, lovruska(2.6 + slump(n, 8), n).rotateY(s > 0 ? P + 0.4 : -0.4).translate(x - s * r * 0.45, 4.7 + slump(n, 9) * 1.3, pz));
  }
  for (const [z0, z1] of land) {
    const L = z0 - z1;
    // Ormbunkar i kanterna, och lägre närmare stigen. De växer i små grupper: en stor med ungar runt om. Liljekonvaljerna är fler och tätare.
    for (let i = 0; i < L * 1.15; i++) {
      const n = nr++, ut = slump(n, 1), s = slump(n, 2) < 0.5 ? -1 : 1, x = s * (ut < 0.62 ? 12.4 + slump(n, 3) * 8 : 6 + slump(n, 3) * 6.5), z = z1 + 0.9 + slump(n, 4) * (L - 1.8), h = (ut < 0.62 ? 0.95 : 0.55) + slump(n, 5) * 0.55;
      if (tillStigen(x, z) < 1.1 || !ledigt(x, z, h * 0.8)) continue;
      const lilja = i % 5 > 2, antal = lilja ? 4 : 3;
      for (let k = 0; k < antal; k++) {
        const a = slump(n, 20 + k) * 2 + (k * 2 * P) / (antal - 1), d = k ? h * (lilja ? 0.55 : 0.95) * (0.8 + slump(n, 30 + k) * 0.5) : 0, px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d, stor = k ? (lilja ? 0.72 : 0.5) + slump(n, 40 + k) * 0.25 : 1;
        if (k && (tillStigen(px, pz) < 0.9 || !ledigt(px, pz, 0.4) || pz > z0 - 0.7 || pz < z1 + 0.7)) continue;
        (lilja ? liljor : ormbunkar).push({ x: px, y: -0.04, z: pz, s: h * (lilja ? 0.85 : 1.15) * stor, vrid: n * 2.4 + k * 1.9, luta: (slump(n, 6 + k) - 0.5) * 0.2, farg: TON[(n + k) % 4], vaken: 0 });
      }
    }
    // Små strån.
    nr += Math.ceil(L * 0.32);
    for (let i = 0; i < L * 1.6; i++) {
      const n = nr++, x = (slump(n, 1) < 0.5 ? -1 : 1) * (2.4 + slump(n, 2) * 12), z = z1 + 0.5 + slump(n, 3) * (L - 1);
      if (tillStigen(x, z) < 0.35 || !ledigt(x, z, 0.5)) continue;
      smatt(z, ...[-1, 0, 1].map((k) => strat(0.3 + slump(n, k + 7) * 0.38, k * 0.13, n + k + 1).rotateY(slump(n, 9) * 6).translate(x + k * 0.09, -0.02, z + slump(k, n) * 0.12)));
    }
    // Harsyra: tre hjärtformade blad och en vit blomma.
    for (let i = 0; i < L * 0.42; i++) {
      const n = nr++, x = (slump(n, 1) < 0.5 ? -1 : 1) * (2.8 + slump(n, 2) * 10), z = z1 + 0.8 + slump(n, 3) * (L - 1.6);
      if (tillStigen(x, z) < 0.5 || !ledigt(x, z, 0.9)) continue;
      for (let k = 0; k < 5; k++) {
        const a = slump(n, k + 20) * 6.3, d = slump(n, k + 30) * 0.75, h = 0.12 + slump(n, k + 40) * 0.12, px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d;
        smatt(pz, ...[0, 1, 2].map((q) => pa(farga(new THREE.CircleGeometry(0.1, 6).rotateX(-P / 2), q ? '#69bd8c' : '#83d3a0'), px + Math.sin(q * 2.09 + n) * 0.09, h, pz + Math.cos(q * 2.09 + n) * 0.09)));
        if (k % 2) smatt(pz, pa(boll(0.055, '#f4fbff', 6), px + 0.05, h + 0.13, pz, [0, 0, 0], [1.2, 0.7, 1.2]));
      }
    }
    // Upphöjda löv som ligger ovanpå mossan.
    for (let i = 0; i < L * 0.8; i++) {
      const n = nr++, x = (slump(n, 1) - 0.5) * 24, z = z1 + 0.5 + slump(n, 2) * (L - 1);
      if (ledigt(x, z, 0.2)) smatt(z, boklov(0.34 + slump(n, 3) * 0.14, ['#c99a86', '#e6bf9f', '#a87d80'][n % 3], 0.22).rotateY(slump(n, 4) * 6.3).translate(x, 0.035, z));
    }
  }
  // Stenar med mossa på. De har en kropp i reglerna, så de står i banan.
  SKOGEN.STENAR.forEach(([x, z, r], n) => { stort(z, pa(sten(r, n, n % 3 ? '#8d9aa6' : '#7f8d9b'), x, r * 0.3, z, [0, n, 0], [1.3, 0.82, 1])); smatt(z, pa(mosskudde(r * 0.8, n), x - r * 0.2, r * 0.72, z)); });
  mossarna(stort, smatt);
  return { ormbunkar, liljor };
}

/** Tuvorna i mossarna: gungflyn med starr, och holmar med egna träd långt ut åt sidorna. */
function mossarna(stort: Pensel['stort'], smatt: Pensel['smatt']) {
  const vatten: [number, number, number][] = [[STRAND.kant, STRAND.over, 0], [ROTEN.kant, ROTEN.over, 1]], fri = (x: number, z: number) => [...SKOGEN.stigar.flatMap((q) => q.hattar.map((h): P2 => [h.x, h.z]))].every(([hx, hz]) => Math.hypot(hx - x, hz - z) > 2.5);
  const starr = (x: number, z: number, r: number, n: number) => {
    stort(z, pa(boll(r, (_x, y) => (y > r * 0.62 ? '#8fd0ae' : y > r * 0.3 ? '#57a184' : '#2f6c60'), 14), x, -1.2, z, [0, n, 0], [1.25, 0.34, 1]));
    for (let k = 0; k < 7; k++) smatt(z, strat(0.7 + slump(n, k) * 0.9, (slump(n, k + 8) - 0.5) * 0.8, k).rotateY(slump(n, k + 3) * 6).translate(x + (slump(n, k + 5) - 0.5) * r * 1.3, -1.1, z + (slump(n, k + 6) - 0.5) * r));
  };
  // Runt dammen växer de längs kanten, så att den ser ut som en liten vik.
  for (const [i, [x, z, r]] of ([[-1.6, -147.5, 0.8], [-2.5, -149.6, 0.55], [-2.3, -155.2, 0.7], [-1.2, -157, 0.95], [1.6, -147, 0.55], [4.9, -147.2, 0.75], [9.4, -146.9, 0.6], [12.6, -147.6, 0.9], [3.6, -157.3, 0.6], [9.6, -157.2, 0.8], [6.9, -152.6, 0.7], [13.4, -154.4, 0.9]] as const).entries()) starr(x, z, r, i + 140);
  for (const [z0, z1, nr] of vatten) {
    for (let i = 0; i < 34; i++) {
      const n = i + nr * 60, x = (slump(n, 71) - 0.5) * 42, z = z1 + 2 + slump(n, 72) * (z0 - z1 - 4), r = 0.4 + slump(n, 73) * 0.8;
      if (!fri(x, z) || (nr && Math.abs(z - ROTEN.z) < 2)) continue;
      starr(x, z, r, n);
    }
    // Holmarna.
    for (let z = z0 - 5, i = 0; z > z1 + 3; z -= 6.2, i++) for (const s of [-1, 1]) {
      const n = i * 2 + (s > 0 ? 1 : 0) + nr * 40, x = s * (17.5 + slump(n, 81) * 6), r = 1.7 + slump(n, 82) * 1.2;
      stort(z, pa(boll(r, (_x, y) => (y > r * 0.5 ? '#6fb593' : '#357a68'), 18), x, -1.3, z, [0, n, 0], [1.3, 0.48, 1]), ...[...nattstam(12, 0.5 + slump(n, 83) * 0.4, n + 7, { fin: 0.75, ljus: 0.7, rotter: 4 }), stamtopp(12, 0.5 + slump(n, 83) * 0.4, n + 7, { fin: 0.75 })].map((g) => g.translate(x, -0.62, z)));
      smatt(z, tvasidig(ormbunke(0.8, n, 6)).translate(x - s * r * 0.8, -0.8, z + 0.5));
    }
  }
}

// ---------- Luften ----------
/** Slöjor av dimma som driver mellan stammarna och över mossarna, och strålar av månljus ner genom kronorna. */
function luften(vy: Varldsvy) {
  const u = { tid: tiden, df: dimma.farg, dn: dimma.nara, dl: dimma.langt, gry: gryning, styrka: { value: 1 }, mork: morkgrad }, LANGT = 60, N = 22, d = new THREE.Object3D();
  const slojor = new THREE.InstancedMesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: u,
    vertexShader: 'varying vec2 vP;varying vec3 vW;varying float vD,vG;void main(){vP=position.xy;vG=instanceMatrix[3][1]>0.?0.:-1.1;vec4 w=modelMatrix*instanceMatrix*vec4(position,1.);vW=w.xyz;vec4 mv=viewMatrix*w;vD=-mv.z;gl_Position=projectionMatrix*mv;}',
    fragmentShader: `${BRUS}uniform float tid,dn,dl,gry;uniform vec3 df,mork;varying vec2 vP;varying vec3 vW;varying float vD,vG;
void main(){float n=n3(vec3(vW.x*.32-tid*.09,vW.y*.9,vW.z*.5))*.65+n3(vec3(vW.x*.9-tid*.16,vW.y*2.,tid*.05))*.35;
float a=smoothstep(1.,.35,abs(vP.x))*smoothstep(-1.,-.45,vP.y)*smoothstep(1.,-.1,vP.y)*smoothstep(.34,.68,n);
// Tunn mot marken, så att det aldrig syns var skivan skär den.
a*=smoothstep(0.,.85,vW.y-vG);
a*=.34*smoothstep(8.,13.,vD)*(1.-.5*smoothstep(dn,dl,vD))*(1.-.86*mork.z*smoothstep(mork.x+4.,mork.x,vW.z)*smoothstep(mork.y-1.,mork.y+2.,vW.z));
gl_FragColor=vec4(mix(mix(${glsl('#8fdbe4')},df,.35),${glsl('#ffd9c4')},gry),a);
#include <colorspace_fragment>
}`,
  }), N);
  const stralar = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1, 1, 1).translate(0, 0.5, 0), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: u,
    vertexShader: 'varying vec2 vU;varying float vI,vD;void main(){vU=uv;vI=instanceMatrix[3][0]+instanceMatrix[3][2]*.37;vec4 mv=modelViewMatrix*instanceMatrix*vec4(position,1.);vD=-mv.z;gl_Position=projectionMatrix*mv;}',
    fragmentShader: `${BRUS}uniform float tid,dn,dl,gry,styrka;varying vec2 vU;varying float vI,vD;
void main(){float strimma=n3(vec3(vU.x*5.+vI,tid*.12,vI)),a=smoothstep(0.,.5,vU.x)*smoothstep(1.,.5,vU.x)*smoothstep(0.,.4,vU.y)*(.35+.9*strimma);
a*=styrka*smoothstep(1.,.55,vU.y)*(1.-.7*gry)*.095*(.7+.3*sin(tid*.35+vI))*(1.-smoothstep(dn,dl,vD))*smoothstep(6.,10.,vD);
gl_FragColor=vec4(mix(${glsl('#a9dcff')},${glsl('#ffc79a')},gry)*a,1.);
#include <colorspace_fragment>
}`,
  }), 9);
  for (const m of [slojor, stralar]) (m.frustumCulled = false), vy.rot.add(m);
  slojor.renderOrder = 2;
  stralar.renderOrder = 3;
  const plats = (z0: number, fram: number, L: number) => fram - ((((fram - z0) % L) + L) % L);
  vy.uppdatera.push((t) => {
    const z = (vy.hundpa[0].z + vy.hundpa[1].z) / 2;
    for (let i = 0; i < N; i++) {
      const s = i % 2 ? 1 : -1, pz = plats(i * (LANGT / N) + slump(i, 1) * 2, z + 6, LANGT);
      // På land håller den sig i kanterna, och över mossarna ligger den lågt på vattnet.
      // Längst fram växer de fram, och över ravinen ligger dess egen dimma.
      const hel = pz < -331 && pz > -405 ? 0 : Math.max(0, Math.min(1, (pz - z - 6 + LANGT) / 12)), vatt = (pz < STRAND.kant && pz > STRAND.over) || (pz < ROTEN.kant && pz > ROTEN.over) || (pz < -120 && pz > -129) || (pz < DAMM.z2 && pz > -175);
      d.position.set(s * (vatt ? 7 + slump(i, 2) * 9 : 13.5 + slump(i, 2) * 5) + Math.sin(t * 0.06 + i) * 1.6, vatt ? -0.35 : 0.85, pz);
      d.scale.set(6.5 + slump(i, 3) * 3, hel * (vatt ? 0.95 : 1.15 + slump(i, 4) * 0.7), 1);
      d.updateMatrix();
      slojor.setMatrixAt(i, d.matrix);
    }
    // Uppe i luften finns inga stammar som strålarna kan falla mellan.
    u.styrka.value = z > -300 || z < LAB.fran + 8 ? 1 - 0.92 * hurMorkt(z - 2) : 1 - mjukt(Math.max(0, Math.min(1, (Math.min(vy.v.hundar[0].y, vy.v.hundar[1].y) - 0.6) / 4)));
    stralar.visible = u.styrka.value > 0.01;
    for (let i = 0; i < 9; i++) {
      const pz = plats(i * 7.1, z + 4, 64), hel = Math.max(0, Math.min(1, (z + 4 - pz) / 5, (pz - z + 60) / 12));
      d.position.set((slump(i, 5) - 0.5) * 22, -0.2, pz);
      d.rotation.set(0, 0, 0.42);
      d.scale.set(hel * (1.6 + slump(i, 6) * 2), 17, 1);
      d.updateMatrix();
      stralar.setMatrixAt(i, d.matrix);
    }
    d.rotation.set(0, 0, 0);
    slojor.instanceMatrix.needsUpdate = stralar.instanceMatrix.needsUpdate = true;
  });
}

/** Hela marken: öarna, vattnet, luften och det som växer. */
export function skogsmarken(vy: Varldsvy, b: Bana, pensel: Pensel, upptaget: Upptaget) {
  bilden.value ??= kartan();
  OAR.forEach((o) => onsMark(vy, o));
  const vatten = new THREE.Mesh(new THREE.PlaneGeometry(2 * BRETT, 250).rotateX(-P / 2), mosse);
  vatten.position.set(0, -1.15, -30 - 122);
  vy.rot.add(vatten);
  vy.bitar.push({ g: vatten, z: -152, d: 250 });
  // Ormbunkar och liljekonvaljer. Alla av samma sort är likadana och ritas ihop. Ljuset går igenom de tunna bladen, och ormbunkarna har ingen kontur: på håll blev de bara streck.
  const { ormbunkar, liljor } = vaxtlighet(b, pensel, upptaget), n5 = [0, 1, 2, 3, 4];
  const ormbunken = ihop(n5.map((k) => braken(1.15 + (k % 2) * 0.2, k * 3, { par: 5, boj: 1.45, start: 0.36, bred: 0.5, flik: 0.1, enkel: true, farg: ['#37907a', '#58ba95', '#a2e2b4'] }).rotateY(k * 1.257 + (k % 2) * 0.3)));
  // Breda blad och små vita klockor som lyser svagt i mörkret.
  const klockan = ror([[0, 0, 0], [0.03, 0.42, 0.04], [0.02, 0.74, 0.16], [0, 0.84, 0.36]], 0.018, '#8fd6a0', 5, 4).toNonIndexed() as G;
  const linje = (g: G, hur: number) => kantad(g, hur).toNonIndexed() as G;
  const liljan = ihopLys([...[0.2, 2.3, 4.3].map((v, k) => lys(linje(tjocktlov(0.92 - k * 0.12, ['#5cc096', '#78d3a4', '#4bab88'][k], 0.3, 0.3, 4).rotateX(-1.12 + k * 0.1).translate(0, 0.02, 0.05).rotateY(v), 0), 0.12)), lys(linje(klockan, 0), 0.1), ...n5.map((k) => { const t = 0.42 + k * 0.13; return lys(linje(boll(0.08 - k * 0.007, '#ffffff', 4).scale(1, 1.05, 1), 0.9), 0.85).translate(0.01 + (k % 2 ? 0.03 : -0.03), 0.36 + t * 0.5 - (t > 0.8 ? (t - 0.8) * 0.3 : 0), 0.06 + t ** 2.2 * 0.34); })]);
  const klungor = [new Klunga(vy, lys(ormbunken, 0.3), ormbunkar, 0), new Klunga(vy, liljan, liljor, 0.012)];
  // De är vakna så snart svamparna runt dem har tänts.
  vy.uppdatera.push(() => klungor.forEach((k) => { for (const q of k.alla) q.vaken = vaket(q.x, q.z); k.rita((vy.hundpa[0].z + vy.hundpa[1].z) / 2, {}, 44, 14); }));
  luften(vy);
}
export { LOV, rotform };
