import * as THREE from 'three';
import type { Bana, Block } from '../regler/bana';
import { fabrik, type Pryl } from '../regler/fabriken';
import { jamntKanten, langden, langsKanten, omkrets, type Kantpunkt } from '../regler/strand';
import { data } from '../varldar/godisfabriken';
import { fjarran } from './fabriksfjarran';
import { boll, cyl, farga, glsl, hud, ihop, kantad, lada, malatMaterial, pa, ring, ror, slump, svarv } from './former';
import { fonster, gele, geleform, glaset, karamell, kexform, klam, klubba, kragror, P, polkapinne, polkaror, Skara, skumform, TON, virvel, type G, type P3 } from './fabriksform';
import type { Pensel, Varldsvy } from './varldsvy';

/** Fabrikens hall: golven som ser ut som tårtbitar med glasyr, havet av skumgodis under dem och maskinerna som står runt om. */

// ---------- Havet av skumgodis, choklad och deg ----------
/** Puffar tätt intill varandra som smälter ihop i skarvarna. xy är lutningen och z höjden, 0 till ungefär 1. */
const KUDDAR = `vec2 h22(vec2 p){return fract(sin(vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3))))*43758.5453);}
vec3 kuddar(vec2 p,float fart){vec2 i=floor(p),f=fract(p),g=vec2(0.);float v=0.;
for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 n=vec2(x,y),h=h22(i+n),o=.5+.3*sin(tid*fart+6.2831*h),r=n+o-f;float q=exp(-6.5*dot(r,r)*(.8+.5*h.x));v+=q;g+=q*r;}
return vec3(g/v,log(v)/6.5+.62);}
`;
export const YTA = -1.08;
export function skumhav(zoner: { vad: string; fran: number; till: number }[], kall: number) {
  // Gränsen mellan två sorter är vågig och marmorerad. Samma sort kan finnas på flera ställen.
  const inne = (vad: string) => zoner.filter((q) => q.vad === vad).map((q) => `smoothstep(${(q.till - 1.2).toFixed(1)},${(q.till + 1.2).toFixed(1)},zv)*(1.-smoothstep(${(q.fran - 1.2).toFixed(1)},${(q.fran + 1.2).toFixed(1)},zv))`).join('+') || '0.';
  return malatMaterial('skumhav', `
vec2 p=vQ.xz;
float zv=vQ.z+3.4*(n3(vec3(p.x*.22,2.,p.y*.16))-.5)+1.6*sin(p.x*.55+sin(p.y*.7));
float chok=${inne('choklad')},degen=${inne('deg')};
vec3 k=kuddar(p*.4,.3),s=kuddar(p*1.05+7.,.5);
// Varje puff är rund: ljus upptill till vänster, rosa på andra sidan och mörkast i skarven mot nästa.
float v=dot(normalize(vec3(-k.x*2.3-s.x*.55,1.,-k.y*2.3-s.y*.55)),normalize(vec3(-.52,.72,.3)))*.75+k.z*.42+s.z*.08;
float djup=k.z+s.z*.2;
vec3 skum=mix(${glsl('#fbc0cd')},${glsl('#ffdbe2')},smoothstep(.6,.76,v));
skum=mix(skum,${glsl('#ffeeee')},smoothstep(.76,.9,v)*.85);
skum=mix(skum,${glsl('#fffaf6')},smoothstep(.93,1.06,v)*.8);
skum=mix(${glsl('#f7b0c1')},skum,smoothstep(.49,.61,djup));
// Utanför lastporten är det snö i stället.
float kyla=1.-smoothstep(${(kall - 9).toFixed(1)},${(kall + 5).toFixed(1)},zv);
if(kyla>.001)skum=mix(skum,mix(${glsl('#a9c9e8')},mix(${glsl('#d3e6f7')},${glsl('#ffffff')},smoothstep(.74,.95,v)),smoothstep(.35,.7,djup)),kyla);
if(chok+degen>.001){
vec2 q=vec2(p.x*.32+tid*.1+1.3*n3(vec3(p*.24,tid*.05)),p.y*.62+.9*n3(vec3(p*.33+4.,1.)));
float a=n3(vec3(q,3.)),b=n3(vec3(q.x*1.2,q.y*3.2,tid*.08));
// Chokladen är marmorerad: breda mjuka band, tunna slingor av grädde och en blänkande våg här och där.
vec3 choklad=mix(${glsl('#5a321e')},${glsl('#7d4a2c')},smoothstep(.32,.62,a));
float slinga=abs(b+a*.3-.66),vag=smoothstep(.56,.8,b);
choklad=mix(choklad,${glsl('#a0633c')},vag*.75);
// Långt bort blir slingorna smalare än en bildpunkt. Där tonas de ut, annars skimrar de.
float fin=fwidth(b+a*.3);
choklad=mix(choklad,${glsl('#f3d9b8')},(1.-smoothstep(.012,.05+fin,slinga))*smoothstep(.36,.6,a)*.72*min(1.,.05/(.02+fin)));
choklad=mix(choklad,${glsl('#d9a877')},smoothstep(.84,.9,b+a*.1)*.8);
vec3 deg=mix(${glsl('#e9c78c')},${glsl('#fbe6bd')},smoothstep(.25,.6,v));
deg=mix(deg,${glsl('#fff6dd')},smoothstep(.6,.75,v));
skum=mix(mix(skum,deg,step(.5,degen)),choklad,step(.5,chok));
}
diffuseColor.rgb=skum;`, { huvud: KUDDAR });
}

// ---------- Golven ----------
/** Lastporten. Kajen och allt utanför räknas därifrån. */
const PORT = data.port.z;
/** Var scenerna börjar, så att golvet kan byta mönster i skarven där det ändå är ett hopp. Mellan degmaskinen och kajen går chokladkanan. */
const SKARV = { kontroll: -100.5, deg: -246, maskin: (data.deg.fran + data.deg.till) / 2, kaj: PORT + 60 };
/** Här slutar lastkajen, i en karamellröd kant ut mot snön. */
export const KAJKANT = PORT - 15;
/** Det som gör att golven ser ut som bakverk i stället för mönster: rundade plattor med ljus och skugga i kanterna, och strössel som någon har tappat. */
const RELIEF = `
vec3 kudde(vec3 f,vec2 m,float fog,vec2 nr,vec2 p){
float ut=max(abs(m.x),abs(m.y)),kant=smoothstep(.62,.9,ut)*(1.-fog),sida=dot(m/max(ut,.01),vec2(-.62,-.78));
f*=1.+kant*(sida>0.?.05:.1)*sida;
return f*(.975+.05*fract(sin(dot(nr,vec2(12.7,78.2)))*437.5));}
vec3 strossel(vec3 f,vec2 o,vec2 nr,float b){
float h=fract(sin(dot(nr,vec2(27.1,61.7)))*4375.5);
if(h<.8)return f;
for(int i=0;i<5;i++){float k=float(i),v=k*2.4+h*40.;vec2 q=o-vec2(cos(v)*.42,.42+sin(v*1.7)*.2);float a=v*3.;q=vec2(cos(a)*q.x-sin(a)*q.y,sin(a)*q.x+cos(a)*q.y);
float d=length(vec2(max(abs(q.x)-.06,0.),q.y));vec3 c=i==0?${glsl('#f7a3b8')}:i==1?${glsl('#ffd98a')}:i==2?${glsl('#c4a8ef')}:i==3?${glsl('#8fcdf0')}:${glsl('#f7a3b8')};
f=mix(f,f*.86,1.-smoothstep(.03,.06,length(vec2(max(abs(q.x)-.06,0.),q.y-.015))));f=mix(f,c,1.-smoothstep(.022,.034,d));}
return f;}
`;
export const golvfarg = malatMaterial('fabriksgolv', `
vec2 p=vQ.xz;vec3 f;
float fint=n3(vec3(p*.5,3.));
if(vQ.z>${SKARV.kontroll.toFixed(1)}){
// Rutigt med runda hörn och ljus fog.
vec2 r=p/1.75,c=floor(r),q=abs(fract(r)-.5);
float fog=smoothstep(.43,.465,length(max(q-.33,0.))+.33);
f=mix(${glsl('#fdf4e4')},${glsl('#f9cbd4')},mod(c.x+c.y,2.));
f=mix(f,${glsl('#fffdf6')},fog*.75);
f=kudde(f,(fract(r)-.5)*2.,fog,c,p);
}else if(vQ.z>${SKARV.deg.toFixed(1)}){
// Fjäll, som glasyr spritsad i rader.
vec2 r=vec2(p.x/1.9,p.y/.95),o=vec2(0.),nr=o;float rad=floor(r.y),b=9.;float ton=0.;
for(int k=0;k<2;k++){float n=rad+float(k),x=r.x+.5*mod(n,2.);vec2 m=vec2((fract(x)-.5)*1.9,(r.y-n)*.95);float d=length(m);if(d<.95&&b>8.){b=d;o=m;nr=vec2(floor(x),n);ton=mod(floor(x)+n,3.);}}
f=ton<.5?${glsl('#d3f2e4')}:ton<1.5?${glsl('#fdf6ea')}:${glsl('#bfe9d8')};
// Varje fjäll är en spritsad klick: mörkast där raden framför ligger ovanpå, räfflad utåt och ljus i kanten.
float under=o.y/.95,raffla=sin(atan(o.x,max(o.y,-.2)+.35)*11.);
f*=1.-.13*smoothstep(.42,.0,under)*(1.-smoothstep(.7,.8,b));
f*=1.+.028*raffla*smoothstep(.25,.6,b)*(1.-smoothstep(.74,.8,b));
f=mix(f,${glsl('#ffffff')},smoothstep(.8,.86,b)*.8);
f*=1.-.09*smoothstep(.76,.8,b)*(1.-smoothstep(.8,.835,b));
f=strossel(f,o,nr,b);
}else if(vQ.z>${SKARV.maskin.toFixed(1)}){
// Våffla, med mjöl utspillt här och där.
vec2 r=mat2(.7071,-.7071,.7071,.7071)*p/1.15,q=abs(fract(r)-.5);
float kant=smoothstep(.36,.42,max(q.x,q.y));
f=mix(${glsl('#f0cb8e')},${glsl('#fbe3b4')},kant);
f=mix(f,${glsl('#e3b673')},(1.-smoothstep(.0,.09,abs(max(q.x,q.y)-.35)))*.5);
// Rutorna är gropar. Ljuset kommer snett uppifrån, så två av väggarna ligger i skugga och de andra två lyser.
vec2 g=fract(r)-.5;float inne=1.-smoothstep(.35,.38,max(q.x,q.y)),vagg=smoothstep(.2,.36,max(q.x,q.y))*inne,sida=q.x>q.y?sign(g.x):sign(g.y);
f=mix(f,sida<0.?${glsl('#d59f58')}:${glsl('#fff0cc')},vagg*(sida<0.?.6:.55));
float mjol=n3(vec3(p*.42,8.))*.7+n3(vec3(p*1.9,2.))*.3;
f=mix(f,${glsl('#fffaf0')},smoothstep(.6,.68,mjol)*.8);
}else if(vQ.z>${SKARV.kaj.toFixed(1)}){
// Ringar runt degmaskinen.
vec2 d=p-vec2(${data.maskin.x.toFixed(1)},${data.maskin.z.toFixed(1)});float r=length(d)/1.9,n=floor(r),a=atan(d.y,d.x)/6.2831853*floor(6.2831*(n+.5)*.62+.5)*2.;
vec2 q=abs(vec2(fract(r),fract(a))-.5);
f=mix(${glsl('#fdf4e4')},${glsl('#f7bfca')},mod(n+floor(a),2.));
float fog=max(smoothstep(.455,.485,q.x),smoothstep(.465,.49,q.y));
f=mix(f,${glsl('#fffdf6')},fog*.75);
f=kudde(f,(vec2(fract(a),fract(r))-.5)*2.,fog,vec2(floor(a),n),p);
}else{
// Lastkajen: stora mintgröna plattor med runda hörn, och en karamellröd kant ut mot snön.
vec2 r=vec2(p.x/3.2,p.y/2.1);r.x+=.5*mod(floor(r.y),2.);
vec2 c=floor(r),q=abs(fract(r)-.5)*vec2(3.2,2.1);
float fog=smoothstep(.33,.39,length(max(q-vec2(1.2,.65),0.)));
f=mix(${glsl('#a9e3cf')},${glsl('#c0ecdd')},step(mod(c.x+2.*c.y,3.),.5));
f=mix(f,${glsl('#f1fff8')},fog*.8);
float ut=min(14.-abs(p.x),p.y+${(-KAJKANT).toFixed(1)});
f=mix(f,${glsl('#fff3ea')},1.-smoothstep(1.12,1.18,ut));
f=mix(f,${glsl('#e23b4e')},1.-smoothstep(.96,1.02,ut));
// Snön har blåst in genom porten och lagt sig i fläckar, tätare ju längre ut man kommer.
float kyla=1.-smoothstep(${(PORT - 3).toFixed(1)},${(PORT + 17).toFixed(1)},vQ.z+(fint-.5)*9.),lagg=mix(.8,.49,kyla)-.06*smoothstep(5.,1.5,ut)+.12*(1.-smoothstep(.6,1.3,ut));
float sno=n3(vec3(p*.42,4.))*.68+n3(vec3(p*1.7,6.))*.32;
f=mix(f,${glsl('#dcecfb')},kyla*.18);
f=mix(f,mix(${glsl('#bcd6f5')},${glsl('#ffffff')},smoothstep(lagg+.005,lagg+.05,sno)),smoothstep(lagg-.012,lagg+.012,sno));
}
diffuseColor.rgb=f*(.95+.1*fint);`, { huvud: RELIEF });
/** Glasyrens färg på golven i varje scen, och kakan under. */
const GLASYR = [['#ef6d84', '#ffb1bf'], ['#63cba6', '#b8ecd8'], ['#6b3f28', '#a8714c'], ['#ef6d84', '#ffb1bf'], ['#e23b4e', '#ff7f8c']] as const;
const scenen = (z: number) => (z > -101 ? 0 : z > -246 ? 1 : z > SKARV.maskin ? 2 : z > SKARV.kaj ? 3 : 4);

/** Så långt ner når glasyren mellan dropparna. */
const RAND = 0.22;
/** Dropparna längs en kant: raka sidor, runda nertill och mjukt upp i kanten igen. Ger platsen längs kanten och hur långt ner den når. */
function dropparna(langd: number, nr: number, lang: number): [number, number][] {
  const n = Math.max(1, Math.round(langd / 0.86)), bit = langd / n;
  return Array.from({ length: n }, (_, k): [number, number][] => {
    const a = slump(k, nr), r = 0.13 + slump(k + 31, nr) * 0.12, ner = 0.1 + a * a * lang, mitt = (k + 0.5 + (slump(k + 9, nr) - 0.5) * 0.2) * bit, rak = Math.max(0, ner - r), rund = Math.min(r, ner);
    return [[k * bit, RAND - 0.05], ...[-1.42, -1.13, -0.99, -0.86, -0.5, 0, 0.5, 0.86, 0.99, 1.13, 1.42].map((u): [number, number] => [mitt + u * r, RAND + (Math.abs(u) > 1.2 ? 0 : Math.abs(u) > 1 ? ner * 0.18 : rak + rund * Math.sqrt(1 - u * u))])];
  }).flat();
}
/** Punkterna runt ett golv med egen form. Glasyren droppar bara där kanten syns när man kommer springande mitt på banan, för varje droppe är många trianglar. */
function formen(q: Block, tat: number, dropp: number): (Kantpunkt & { l: number })[] {
  if (!dropp) return jamntKanten(q, tat).map((k) => ({ ...k, l: RAND }));
  const tata = omkrets(q), framat = tata.map((k) => k.nz * 20 - k.nx * k.x > -2), hela = langden(q), platser: [number, number][] = [];
  for (let i = 0; i < tata.length; ) {
    let j = i;
    while (j < tata.length && framat[j] === framat[i]) j++;
    const s0 = tata[i].s, l = (j < tata.length ? tata[j].s : hela) - s0;
    if (framat[i] && l > 0.5) for (const [vid, ner] of dropparna(l, q.z + i, dropp)) platser.push([s0 + vid, ner]);
    else for (let k = 0, n = Math.max(1, Math.round(l / 0.6)); k < n; k++) platser.push([s0 + (l * k) / n, RAND]);
    i = j;
  }
  const kant = langsKanten(q, platser.map(([s]) => s));
  return kant.map((k, i) => ({ ...k, l: platser[i][1] }));
}
/** Punkterna runt ett golv med runda hörn, medsols sett uppifrån. s är hur långt man har gått och (nx, nz) pekar ut. */
function kanten(q: Block, tat: number, hornet = 0.7, dropp = 0) {
  if (q.strand) return formen(q, tat, dropp);
  const { x, z, b, d } = q;
  const r = Math.min(hornet, b / 4, d / 4), hx = b / 2, hz = d / 2, ut: { x: number; z: number; nx: number; nz: number; s: number; /** Så långt ner glasyren når. */ l: number }[] = [];
  let s = 0;
  const rak = (x0: number, z0: number, x1: number, z1: number, nx: number, nz: number, steg: number) => {
    const l = Math.hypot(x1 - x0, z1 - z0), punkt = (f: number, ner = RAND) => ut.push({ x: x + x0 + (x1 - x0) * f, z: z + z0 + (z1 - z0) * f, nx, nz, s: s + l * f, l: ner });
    if (dropp && nz >= 0) for (const [vid, ner] of dropparna(l, z + nx * 7, dropp)) punkt(vid / l, ner);
    else for (let i = 0, n = Math.max(1, Math.round(l / steg)); i < n; i++) punkt(i / n);
    s += l;
  };
  const horn = (cx: number, cz: number, a0: number) => { for (let i = 0; i < 5; i++) { const a = a0 - (i / 5) * (P / 2); ut.push({ x: x + cx + Math.sin(a) * r, z: z + cz + Math.cos(a) * r, nx: Math.sin(a), nz: Math.cos(a), s: s + (i / 5) * r * 1.57, l: RAND }); } s += r * 1.57; };
  rak(hx - r, hz, -hx + r, hz, 0, 1, tat);
  horn(-hx + r, hz - r, 0);
  rak(-hx, hz - r, -hx, -hz + r, -1, 0, tat * 1.6);
  horn(-hx + r, -hz + r, -P / 2);
  rak(-hx + r, -hz, hx - r, -hz, 0, -1, 1.2);
  horn(hx - r, -hz + r, -P);
  rak(hx, -hz + r, hx, hz - r, 1, 0, tat * 1.6);
  horn(hx - r, hz - r, -P * 1.5);
  return ut;
}
const TARTA = ['#f7d296', '#fff3dc', '#f3c787', '#ffc9d3'];
/** Ett golv: ovansidan, glasyren som rinner över kanten och tårtbottnarna under. `platt` är där något ansluter till kanten, så att glasyren inte sticker upp. `skarv` är där nästa golv tar vid i samma höjd: där ligger glasyren under golvet. */
export function golvbit(q: Block, platt: (x: number, z: number) => boolean, skarv: (x: number, z: number) => boolean = () => false) {
  const { topp } = q, runt = kanten(q, 0.19, 0.7, topp > 1 ? 1.05 : 0.62), [glas, blank] = GLASYR[scenen(q.z)];
  const glasyr = hud(runt.map((k): P3[] => {
    const { l } = k, inat = 0.34 + 0.13 * Math.sin(k.s * 1.7 + q.z) + 0.07 * Math.sin(k.s * 4.1), slat = platt(k.x, k.z), u = slat ? -0.02 : 1, ner = skarv(k.x, k.z) ? 0.3 : 0, p = (ut: number, y: number): P3 => [k.x + k.nx * ut, topp + y - ner, k.z + k.nz * ut];
    return [p(-inat, 0.012 * u), p(-inat + 0.07, 0.05 * u), p(-0.02, 0.055 * u), p(0.09, -0.02), p(0.14, -0.14), p(0.14, -l + 0.1), p(0.09, -l), p(-0.05, -l + 0.02)];
  }));
  const c = new THREE.Color(), ljus = new THREE.Color(blank), bas = new THREE.Color(glas), glasyren = farga(glasyr, (_x, y) => c.copy(bas).lerp(ljus, klam((y - topp + 0.06) * 9) * 0.75));
  const grovt = kanten(q, 1.1), botten = topp > 1 ? topp + 1.75 : 1.75, rader: number[] = [-0.05];
  for (let y = 0.05; y < botten; y += 0.82) rader.push(-(y + 0.58), -(y + 0.6), -(y + 0.8), -(y + 0.82));
  const kaka = farga(hud(grovt.map((k): P3[] => rader.map((y, i): P3 => { const ut = 0.02 + (i % 4 === 2 || i % 4 === 3 ? 0.05 : 0); return [k.x + k.nx * ut, topp + Math.max(-botten, y), k.z + k.nz * ut]; }))), (x, y, z) => {
    const f = (((topp - y - 0.05) % 0.82) + 0.82) % 0.82, n = Math.floor((topp - y - 0.05) / 0.82);
    return f > 0.59 && f < 0.815 ? (n % 2 ? TARTA[3] : TARTA[1]) : slump(Math.round(x * 3), Math.round(z * 3 + y * 5)) > 0.8 ? '#e2ae69' : n % 2 ? TARTA[2] : TARTA[0];
  });
  const yta = new THREE.ShapeGeometry(new THREE.Shape(kanten(q, q.strand ? 0.5 : 2, 0.7).map((k) => new THREE.Vector2(k.x, -k.z)).reverse())).rotateX(-P / 2).translate(0, topp, 0);
  return { stort: [glasyren, kaka], yta: farga(yta, '#fff') };
}

// ---------- Det som står på golvet och runt om ----------
/** Prylarna på golvet: burkar, säckar, geléberg och staplar. Kroppen till dem står i banan. */
const GELE = ['#ff8fab', '#7fd257', '#ffd257', '#b48cf2', '#6fc7dd'];
const burkform = (r: number, h: number, nr: number): { stort: G[]; smatt: G[] } => ({
  stort: [svarv([[0, 0], [r * 0.86, 0], [r, 0.12], [r, h * 0.16], [r * 0.98, h * 0.2]], TON.gradde, 22), pa(cyl(r * 0.74, r * 0.78, h * 0.16, TON.rod, 22), 0, h * 0.94, 0), pa(boll(r * 0.2, TON.gradde, 12), 0, h * 1.07, 0),
    ...Array.from({ length: 22 }, (_, i) => { const a = i * 2.4, rad = Math.floor(i / 8), ro = r * (0.62 - rad * 0.02); return pa(boll(r * 0.3, GELE[(i + nr) % 5], 9), Math.cos(a) * ro, h * (0.27 + rad * 0.21) + slump(i, nr) * 0.05, Math.sin(a) * ro); })],
  smatt: [],
});
const sackform = (r: number, h: number): G[] => [
  farga(new THREE.LatheGeometry([[0, 0], [r * 0.92, 0], [r * 1.05, h * 0.16], [r, h * 0.45], [r * 0.7, h * 0.72], [r * 0.34, h * 0.8], [r * 0.5, h * 0.92], [r * 0.62, h], [r * 0.3, h * 0.95]].map(([x, y]) => new THREE.Vector2(x, y)), 18), (_x, y) => (y > h * 0.78 ? '#fff6e6' : '#f6ead6')),
  pa(ring(r * 0.36, 0.06, TON.rod), 0, h * 0.8, 0, [P / 2, 0, 0]), pa(virvel(r * 0.42, 0.08, { rander: 3 }), 0, h * 0.42, r * 0.92, [-0.22, 0, 0]),
];
export function pryl(sort: Pryl['sort'], r: number, h: number, nr: number): { stort: G[]; smatt: G[] } {
  if (sort === 'burk') return burkform(r, h, nr);
  if (sort === 'sack') return { stort: sackform(r, h), smatt: [] };
  if (sort === 'gele') return { stort: [gele(r, h, GELE[nr % 5], r < 0.8 ? 16 : 22)], smatt: Array.from({ length: r < 0.8 ? 5 : 12 }, (_, i) => { const a = i * 2.4, y = 0.2 + slump(i, nr) * 0.6; return pa(boll(0.035, '#ffffff', 4), Math.cos(a) * r * (1.01 - y * 0.32), h * y, Math.sin(a) * r * (1.01 - y * 0.32)); }) };
  if (sort === 'kexstapel') return { stort: Array.from({ length: Math.max(2, Math.round(h / 0.3)) }, (_, i) => pa(kexform(r * (1 - (i % 2) * 0.05), 0.28, nr + i, i * 0.3 > h - 0.4 ? 9 : 0, 22), (slump(i, nr) - 0.5) * 0.16, i * 0.29, (slump(i, nr + 3) - 0.5) * 0.16, [0, i, 0])), smatt: [] };
  if (sort === 'klubbor') return { stort: [pa(gele(r * 0.8, 0.4, TON.mint), 0, 0, 0), ...[-0.42, 0.06, 0.5].map((v, i) => pa(klubba(0.44 + slump(i, nr) * 0.14, h * (0.62 + i * 0.1), [[TON.rod, TON.gradde], ['#b48cf2', '#fff3c4'], ['#5fc7a2', TON.gradde]][(i + nr) % 3]), v * 0.4, 0.1, i % 2 ? 0.1 : -0.08, [0.06, v * 0.5, -v * 0.5]))], smatt: [] };
  if (sort === 'tunna') return { stort: [svarv([[0, 0], [r * 0.82, 0], [r, h * 0.3], [r * 1.03, h * 0.5], [r, h * 0.7], [r * 0.82, h], [r * 0.7, h], [r * 0.68, h * 0.93], [0, h * 0.92]], (_x, y) => (y > h * 0.915 && y < h * 0.95 ? '#7d4a2c' : '#e58ba0'), 20), ...[0.2, 0.8].map((f) => pa(ring(r * 0.96, 0.05, TON.gradde), 0, h * f, 0, [P / 2, 0, 0]))], smatt: [pa(boll(r * 0.4, '#8a5636', 10), r * 0.1, h * 0.92, 0, [0, 0, 0], [1, 0.3, 0.8])] };
  if (sort === 'lada') return { stort: Array.from({ length: Math.round(h / 1.1) }, (_, i) => [pa(lada(r * 1.5, 1.04, r * 1.25, i % 2 ? '#e8ba78' : '#dba765', 0.12), 0, 0.53 + i * 1.08, 0, [0, i * 0.34 - 0.1, 0]), ...[-1, 1].map((s) => pa(lada(r * 1.56, 0.17, r * 1.31, '#b9793f', 0.07), 0, 0.53 + i * 1.08 + s * 0.36, 0, [0, i * 0.34 - 0.1, 0])), pa(geleform((['hjarta', 'stjarna', 'blomma'] as const)[(nr + i) % 3], 0.32, 0.12), Math.sin(i * 0.34 - 0.1) * r * 0.66, 0.53 + i * 1.08, Math.cos(i * 0.34 - 0.1) * r * 0.66, [0, i * 0.34 - 0.1, 0])]).flat(), smatt: [] };
  return { stort: Array.from({ length: 5 }, (_, i) => { const a = i * 2.5 + nr; return i === 4 ? pa(karamell(r * 0.44, ['#7fd257', '#e4f7c8']), 0, r * 0.98, 0, [0, nr, 0.15]) : pa(karamell(r * 0.42, [[TON.rosamork, '#ffd3df'], [TON.rod, TON.gradde], ['#b48cf2', '#efe3ff'], ['#ffb02e', '#fff0b8']][(i + nr) % 4]), Math.cos(a) * r * 0.54, r * 0.4, Math.sin(a) * r * 0.54, [0, -a - P / 2, 0]); }), smatt: [] };
}

/** En lykta vid golvets kant: en polkagriskäpp med en rund lampa. Käppen böjer sig in mot vägen. */
export const lykta = (sida: number, H = 3.7): G[] => [svarv([[0, 0], [0.42, 0], [0.44, 0.1], [0.28, 0.24], [0, 0.26]], TON.gradde, 16), polkaror([[0, 0.1, 0], [0, H * 0.5, 0], [0, H - 0.5, 0], [-sida * 0.18, H - 0.06, 0], [-sida * 0.62, H + 0.12, 0], [-sida * 1.02, H - 0.1, 0], [-sida * 1.14, H - 0.46, 0]], 0.13, { sidor: 10, steg: 0.26 }), pa(cyl(0.12, 0.2, 0.14, TON.rod, 12), -sida * 1.14, H - 0.62, 0), pa(boll(0.3, '#fff3c0', 14), -sida * 1.14, H - 0.92, 0)];

/** Stora maskiner som står i skumgodiset utanför golvet. Bara för ögat. */
export const silo = (r: number, h: number, f: string, ljus: string, nr: number): G[] => [
  svarv([[0, -1.6], [r * 1.12, -1.6], [r * 1.12, 0.3], [r, 0.5], ...Array.from({ length: 9 }, (_, i): [number, number][] => [[r, 0.5 + (h - 1.4) * ((i + 0.02) / 9)], [r, 0.5 + (h - 1.4) * ((i + 0.98) / 9)]]).flat(), [r * 0.96, h - 0.5], [r * 0.72, h + 0.25], [r * 0.3, h + 0.66], [0, h + 0.72]], (_x, y) => (y < 0.42 ? TON.rosamork : y > h - 0.75 ? TON.rod : Math.floor(((y - 0.5) / (h - 1.4)) * 9 + 0.001) % 2 ? ljus : f), 28),
  pa(fonster(r * 0.36), 0, h * 0.46, r * 0.98), pa(boll(r * 0.17, TON.gradde, 10), 0, h + 0.8, 0), ...[0.3, 0.72].map((y) => pa(ring(r * 1.02, 0.09, TON.gradde), 0, h * y, 0, [P / 2, 0, 0])),
  kragror([[r * 0.8, h * 0.8, 0.2], [r * 1.5, h * 0.84, 0.3], [r * 1.75, h * 0.5, 0.4], [r * 1.7, -1.5, 0.4]], r * 0.17, nr % 2 ? '#ffd257' : TON.gron, nr % 2 ? '#e8a91c' : TON.gronmork, { sidor: 9, var_: 2 }),
];
/** En kopparkittel där det kokar karamell. */
export const kittel = (r: number, f: string, nr: number): G[] => [
  svarv([[0, -1.6], [r * 0.5, -1.6], [r * 0.56, -0.2], [r * 0.92, 0.5], [r * 1.04, 1.5], [r, 2.5], [r * 1.12, 2.62], [r * 1.12, 2.86], [r * 0.98, 2.9], [r * 0.93, 2.6], [0, 2.58]], (x, y, z) => (y > 2.5 && Math.hypot(x, z) < r * 0.95 ? f : y > 2.58 ? TON.gradde : y < 0 ? TON.plommonljus : '#e8956b'), 30),
  ...Array.from({ length: 7 }, (_, i) => { const a = i * 2.3 + nr, q = r * (0.25 + slump(i, nr) * 0.5); return pa(boll(r * (0.1 + slump(i, nr + 2) * 0.09), f, 10), Math.cos(a) * q, 2.6, Math.sin(a) * q, [0, 0, 0], [1, 0.55, 1]); }),
  ...[0, 1, 2, 3, 4, 5, 6, 7].map((i) => pa(boll(0.09, TON.gradde, 6), Math.sin(i * 0.785) * r * 1.03, 1.95, Math.cos(i * 0.785) * r * 1.03)),
  pa(polkapinne(4.2, 0.13, { sidor: 9, steg: 0.4 }), r * 0.1, 2.2, -r * 0.1, [0.25, 0, nr % 2 ? 0.42 : -0.42]),
];
/** Ett berg av jättelika klubbor. */
const klubbskog = (nr: number): G[] => [[0, 0, 1.5, 3.4], [-1.9, 0.7, 1.05, 2], [1.8, 0.9, 1.15, 2.5]].flatMap(([x, z, r, h], i) => [pa(klubba(r, h + 1.6, [[TON.rod, TON.gradde], ['#5fc7a2', TON.gradde], ['#b48cf2', '#fff3c4'], ['#ff8fab', '#ffe27a']][(i + nr) % 4], 5), x, -1.6, z, [0.03, (i - 1) * -0.3, (i - 1) * 0.07])]);
/** Rör som dyker ner i skummet och kommer upp igen. */
const rorknippe = (nr: number): G[] => {
  const f = nr % 2 ? [TON.gron, TON.gronmork, '#ff9bb0', '#e2647f'] : ['#ffcf4d', '#eda92a', TON.mint, TON.mintmork];
  return [kragror([[-2.2, -1.5, 0], [-2.2, 1.6, 0], [-1.6, 2.9, 0], [0, 3.3, 0], [1.6, 2.9, 0], [2.2, 1.6, 0], [2.2, -1.5, 0]], 0.42, f[0], f[1], { var_: 1.9 }), kragror([[-0.9, -1.5, 1.1], [-0.9, 0.9, 1.1], [-0.4, 1.9, 1.1], [0.9, 2.1, 1], [2.6, 1.9, 0.9], [3.4, 1, 0.8], [3.5, -1.5, 0.8]], 0.3, f[2], f[3], { var_: 1.7, sidor: 10 }), pa(fonster(0.52), -2.2, 0.9, 0.36)];
};
/** Tuggummiglobens fot och kulor. Glaset ritas för sig. */
const globfot = (r: number): G[] => [svarv([[0, -1.6], [r * 0.95, -1.6], [r * 0.95, 0.2], [r * 0.7, 0.6], [r * 0.6, 1.3], [r * 0.86, 1.62], [r * 0.7, 1.7], [0, 1.72]], TON.rod, 26), pa(fonster(r * 0.2), 0, 0.55, r * 0.74), pa(cyl(r * 0.4, r * 0.55, 0.3, TON.rod, 20), 0, 1.6 + r * 1.92, 0), pa(boll(0.22, TON.gradde, 10), 0, 1.85 + r * 1.92, 0),
  ...Array.from({ length: 30 }, (_, i) => { const y = -0.78 + Math.floor(i / 9) * 0.32, a = i * 2.4, q = Math.sqrt(Math.max(0.05, 1 - y * y)) * 0.76; return pa(boll(r * 0.2, GELE[i % 5], 9), Math.cos(a) * q * r, 1.6 + r + y * r, Math.sin(a) * q * r); })];

/** Bygger hallen: allt som står still och skummet runt om. */
export function hallen(vy: Varldsvy, b: Bana, pensel: Pensel) {
  const f = fabrik(vy.v), ytor: G[] = [], golv = b.block.filter((q) => q.typ === 'mark');
  // Där ett band eller en bro ansluter ligger glasyren platt.
  const ansluter = [...f.data.band.flatMap((q) => [[q.x, q.fran[0], q.b], [q.x, q.till[0], q.b]]), [0, f.data.klibb.flod.fran, 30], [0, f.data.klibb.flod.till, 30], [0, f.data.deg.fran, f.data.deg.b], [0, f.data.deg.till, f.data.deg.b], [0, f.data.snodd.matta.till, 4], [0, f.data.snodd.matta.fran, 4], [f.data.skopor.x, f.data.skopor.z, 2.6], [0, f.data.port.z, 30]];
  const { matta } = f.data.snodd, platt = (x: number, z: number) => ansluter.some(([ax, az, bred]) => Math.abs(z - az) < 0.8 && Math.abs(x - ax) < bred / 2 + 0.25) || (Math.abs(x) < matta.b / 2 + 0.25 && z > matta.fran && z < matta.till);
  // Två golv i samma höjd som möts är ett enda golv. Ytterst på sidorna är glasyren kvar.
  const skarvar = golv.flatMap((q) => golv.filter((r) => r.topp === q.topp && Math.abs(r.z + r.d / 2 - (q.z - q.d / 2)) < 0.01).map((r) => ({ z: r.z + r.d / 2, halv: Math.min(q.b, r.b) / 2 - 0.9 })));
  const skarv = (x: number, z: number) => skarvar.some((q) => Math.abs(z - q.z) < 0.5 && Math.abs(x) < q.halv);
  for (const q of golv) {
    const { stort, yta } = golvbit(q, platt, skarv);
    pensel.stort(q.z, ...stort);
    ytor.push(yta);
  }
  const golvet = new THREE.Mesh(ihop(ytor), golvfarg);
  golvet.receiveShadow = true;
  golvet.frustumCulled = false;
  // Havet runt om är en enda stor yta.
  const L = b.zMax - b.zMin + 170, hav = new THREE.Mesh(farga(new THREE.PlaneGeometry(260, L).rotateX(-P / 2).translate(0, YTA, (b.zMax + b.zMin) / 2 - 20), '#fff'), skumhav(f.data.bad, f.data.port.z));
  hav.receiveShadow = true;
  hav.frustumCulled = false;
  vy.rot.add(golvet, hav);
  guppar(vy, f.data.bad, f.data.port.z);
  sidorna(vy, pensel);
  fjarran(vy, b, YTA, SLUT);
  // Lyktorna längs kanterna, och prylarna som har egna kroppar i reglerna.
  for (const q of f.data.prylar) {
    const { stort, smatt } = q.sort === 'lykta' ? { stort: lykta(Math.sign(q.x)), smatt: [] } : pryl(q.sort, q.r, q.h, q.nr ?? 0), flytta = (g: G) => g.rotateY(q.vrid ?? 0).translate(q.x, q.y, q.z);
    pensel.stort(q.z, ...stort.map(flytta));
    if (smatt.length) pensel.smatt(q.z, ...smatt.map(flytta));
  }
}

/** Lösa bitar som guppar i skummet, och kex i chokladen. */
function guppar(vy: Varldsvy, bad: { vad: string; fran: number; till: number }[], kall: number) {
  const N = 46, bitar = new Skara(vy, skumform(0.62, 0.8, TON.rosa, 14), N, { skugga: false, farger: true }), LANGT = 62, d = { t: 0 };
  vy.uppdatera.push((t) => {
    bitar.borja();
    const mitt = (vy.v.hundar[0].z + vy.v.hundar[1].z) / 2 + 9;
    d.t = t;
    for (let i = 0; i < N; i++) {
      // Var och en har sin plats i hallen och dyker upp längre fram när hundarna har passerat.
      const z = mitt - ((((mitt - i * (LANGT / N) * 1.0 - slump(i, 5) * 3) % LANGT) + LANGT) % LANGT), varv = Math.round((mitt - z) / LANGT), s = i % 2 ? 1 : -1, x = s * (15.2 + slump(i, 1 + varv) * 13), i_bad = bad.find((q) => z < q.fran && z > q.till), stor = 0.55 + slump(i, 7) * 0.75;
      bitar.satt(x, YTA - 0.3 * stor + Math.sin(t * 1.1 + i * 2) * 0.07, z, [Math.sin(t * 0.8 + i) * 0.12 + (slump(i, 3) - 0.5) * 0.9, i * 1.7, Math.cos(t * 0.7 + i) * 0.12 + (slump(i, 4) - 0.5) * 0.9], stor, i_bad ? (i_bad.vad === 'choklad' ? '#ffe9dc' : '#fff4d6') : z < kall - 3 ? '#eaf4fd' : i % 3 ? '#ffffff' : '#ffd5df');
    }
    bitar.klar();
  });
}

/** Efter lastporten är det ute och snö. Där tar maskinerna slut. */
const SLUT = PORT + 5;
/** Maskinerna på båda sidor om golvet, en ny sort varje gång. */
function sidorna(vy: Varldsvy, pensel: Pensel) {
  const glas: G[] = [];
  for (let i = 0, z = 4; z > SLUT; i++, z -= 7.6) {
    const s = i % 2 ? 1 : -1, x = s * (22.6 + slump(i, 2) * 2.6), sort = [0, 1, 2, 3, 4, 1, 0, 2, 4, 3][i % 10];
    const delar = sort === 0 ? silo(1.9 + slump(i, 4) * 0.7, 5.2 + slump(i, 5) * 2.4, i % 3 ? TON.mintljus : '#ffd9e2', i % 3 ? TON.gradde : '#fff3ea', i) : sort === 1 ? kittel(2.3 + slump(i, 4) * 0.6, ['#ff8fab', '#ffcf4d', '#b06a3e'][i % 3], i) : sort === 2 ? klubbskog(i) : sort === 3 ? rorknippe(i) : globfot(2.1);
    if (sort === 4) glas.push(boll(2.1, '#dff6ff', 26).translate(x, 3.7, z));
    pensel.stort(z, ...delar.map((g) => g.rotateY(-s * 0.35).translate(x, 0, z)));
  }
  // Alla globers glas i ett ritanrop.
  const m = new THREE.Mesh(ihop(glas), glaset);
  m.renderOrder = 2;
  m.frustumCulled = false;
  vy.rot.add(m);
}

/** Spritsen på framsidan av en mur: en girland av grädde från skarv till skarv, en kula i varje skarv och en godisknapp mitt på varannan bit. */
function murpynt(x0: number, br: number, n: number, z: number, h: number, nr: number): G[] {
  const KNAPP = [TON.rosamork, '#7fd257', TON.rod, '#b48cf2'], ut = (i: number) => (slump(i, nr + 4) - 0.5) * 0.1, y = (i: number) => h * (0.94 + slump(i, nr) * 0.1);
  // Så långt fram är muren vid vinkeln a på en bit.
  const p = (i: number, a: number, hojd: number, fram = 0): P3 => [x0 + (i + 0.5) * br + Math.sin(a) * br * 0.52, hojd, z + ut(i) + Math.cos(a) * 0.46 + fram], bitar: G[] = [];
  for (let i = 0; i < n; i++) {
    const topp = y(i) - 0.42;
    bitar.push(kantad(ror([-1.22, -0.75, 0, 0.75, 1.22].map((a) => p(i, a, topp - 0.2 * Math.cos(a) * h * 0.5, 0.01)), 0.045, '#fff6e6', 9, 5), 0.45));
    if (i) bitar.push(kantad(pa(boll(0.09, '#ffffff', 8), x0 + i * br, topp - 0.02, z + 0.3), 0.45));
    if ((i + nr) % 2) bitar.push(kantad(pa(boll(0.19, KNAPP[(i + nr) % 4 >> 1 | (nr % 2) << 1], 10), ...p(i, 0, h * 0.36, 0), [0, 0, 0], [1, 1, 0.55]), 0.6));
  }
  return bitar;
}
/** En mur av kexbitar, från x0 till x1. Ovansidan är vågig av glasyr. `pynt` är spritsen på framsidan, som inte tål att muren vrids efteråt. */
export function kexmur(x0: number, x1: number, z: number, h: number, nr: number, glasyr: readonly [string, string] = GLASYR[0], pynt = true): G[] {
  const n = Math.max(1, Math.round((x1 - x0) / 1.7)), br = (x1 - x0) / n;
  return [...(pynt ? murpynt(x0, br, n, z, h, nr) : []), ...Array.from({ length: n }, (_, i): G[] => {
    const x = x0 + (i + 0.5) * br, hojd = h * (0.94 + slump(i, nr) * 0.1), ut = (slump(i, nr + 4) - 0.5) * 0.1;
    return [
      pa(svarv([[0, 0], [0.96, 0], [1, 0.03], [1, 0.97], [0.96, 1], [0, 1]], (_x, y) => (y > 0.5 ? '#f0c98c' : '#e8ba78'), 18), x, 0, z + ut, [0, 0, 0], [br * 0.52, hojd, 0.46]),
      pa(svarv([[0, 0], [1, 0], [1.08, 0.4], [0.9, 0.86], [0, 1]], (_x, y) => (y > 0.7 ? glasyr[1] : glasyr[0]), 18), x, hojd - 0.16, z + ut, [0, 0, 0], [br * 0.54, 0.34, 0.5]),
    ];
  }).flat()];
}
/** Ett staket av polkagrisar med lakritsrep emellan. */
export function polkastaket(x0: number, x1: number, z: number, h: number, y0 = 0): G[] {
  const n = Math.max(1, Math.round((x1 - x0) / 2.1)), br = (x1 - x0) / n;
  return [
    ...Array.from({ length: n + 1 }, (_, i) => [polkapinne(h, 0.15, { sidor: 10, steg: 0.3 }).translate(x0 + i * br, y0, z), pa(boll(0.24, i % 2 ? '#ffd257' : '#ff8fab', 12), x0 + i * br, y0 + h + 0.12, z), pa(gele(0.34, 0.24, TON.mint), x0 + i * br, y0, z)]).flat(),
    ...Array.from({ length: n }, (_, i) => [0.36, 0.62, 0.88].map((f) => ror([[x0 + i * br, y0 + h * f, z], [x0 + (i + 0.5) * br, y0 + h * f - 0.1, z + 0.03], [x0 + (i + 1) * br, y0 + h * f, z]], 0.055, TON.lakrits, 8, 6))).flat(),
  ];
}
