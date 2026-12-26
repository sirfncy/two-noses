import * as THREE from 'three';
import { DRIVA } from '../../varldar/oknen';
import { glsl, malatMaterial } from '../former';
import { titthal } from '../kontor/snitt';

/** Öknens färger: sanden i aprikos och rosa, skuggorna i djupt blått, vattnet i turkos och guldet i pyramiden. */
export const SAND = { ljus: '#fbd59a', mellan: '#f3b87c', rosa: '#ee9f7b', mork: '#d67d5c' } as const;
export const STEN = { ljus: '#ffedcd', mellan: '#f2d2a4', mork: '#cf9f70', fog: '#9a6450', sval: '#a9b8dc', svalmork: '#7f8fc0' } as const;
export const F = { guld: '#ffc53d', guldmork: '#d98a1f', guldljus: '#ffe58a', lapis: '#2f56b5', lapisljus: '#5f8ae0', turkos: '#33c5bd', turkosljus: '#8fe6dc', korall: '#f0704f', rod: '#d8404a', vit: '#fff8e8', blad: '#5fae4a', bladljus: '#a6d865', bladmork: '#3d8542', stam: '#b9814f', mork: '#3b2233', tyg: '#fff1d8', rosa: '#ff9fb0', lila: '#8d6bc4' } as const;
/** Skuggans färg: det som inte får sol dras hit. */
export const SKUGGA = 'vec3(.5,.6,1.02)';

/** Var solen står, hur mörk förmörkelsen är och hur varmt det flimrar: samma värden till himlen, sanden och vattnet. */
export const sol = { dir: { value: new THREE.Vector3(0, 1, 0) }, mork: { value: 0 }, /** Hur mycket den heta sanden glöder. */ glod: { value: 1 } };

/** Mjuk övergång mellan sol och skugga på runda dyner. Annat i spelet har tre hårda steg. */
const mjukramp = (() => {
  const n = 64, d = new Uint8Array(n);
  for (let i = 0; i < n; i++) { const t = Math.max(0, Math.min(1, ((i / (n - 1)) * 2 - 1 + 0.02) / 0.42)); d[i] = Math.round(255 * t * t * (3 - 2 * t)); }
  const r = new THREE.DataTexture(d, n, 1, THREE.RedFormat);
  r.minFilter = r.magFilter = THREE.LinearFilter;
  r.needsUpdate = true;
  return r;
})();
type Extra = NonNullable<Parameters<typeof malatMaterial>[2]>;
const MORKT = 'outgoingLight*=mix(vec3(1.),vec3(.5,.47,.7),morkt';
/**
 * Målat som resten av spelet, men skuggorna är blå och delar av ytan kan lysa av sig själva: sätt `glod` i `extra`.
 * `efter` körs när ljuset är uträknat. Där är `solig` 1 i solen och 0 i skuggan, och `outgoingLight` är färgen.
 */
export function varmt(namn: string, extra: string, { huvud = '', uniformer = {}, horn = ['', ''] }: Extra = {}, efter = '', mjuk = false) {
  const m = malatMaterial(namn, `vec3 glod=vec3(0.);${extra}`, { huvud: `uniform float eld,mork;${huvud}\n`, uniformer: { eld: sol.glod, mork: sol.mork, ...uniformer }, horn }), fore = m.onBeforeCompile;
  if (mjuk) m.gradientMap = mjukramp;
  m.onBeforeCompile = (s, r) => {
    fore.call(m, s, r);
    s.fragmentShader = s.fragmentShader.replace('outgoingLight=mix(outgoingLight,outgoingLight*vec3(.62,.6,.8),(1.-smoothstep(.3,.42,lit))*smoothstep(.1,.6,streck));', `float solig=smoothstep(.1,.42,lit);
outgoingLight=mix(outgoingLight,outgoingLight*${SKUGGA},(1.-solig)*(.72+.28*smoothstep(.1,.6,streck)));`)
      .replace(MORKT, `${efter}\n${MORKT}`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=glod;');
  };
  return m;
}
/** Guld: blankt, med ett varmt sken inifrån, så att det aldrig blir brunt i pyramidens mörker. */
export const guldfarg = varmt('okenguld', `
float gv=n3(vQ*vec3(2.1,3.4,2.1));
diffuseColor.rgb*=.9+.24*gv;
glod=diffuseColor.rgb*vec3(.34,.27,.12);`, {}, `
vec3 hv=normalize(normalize(vViewPosition)+normalize(vec3(-.35,.8,.5)));
outgoingLight+=vec3(1.,.86,.5)*pow(max(dot(normal,hv),0.),26.)*.55;`);
/** Det som lyser helt av sig själv: lampor, tecken och solens boll. Färgen i hörnen är ljuset. */
export const ljusfarg = new THREE.MeshBasicMaterial({ vertexColors: true });

/** Den vanliga sandens färg, `sand`. Den lösa sanden läser samma, så att den kan gå över i marken utan en skarp kant. */
export const SANDGRUND = `float vd=n3(vec3(vQ.x*.15+vQ.z*.05,2.,vQ.z*.27)),st=n3(vec3(vQ.x*.055+3.,9.,vQ.z*.07)),fi=n3(vec3(vQ.x*1.4+vQ.z*.3,5.,vQ.z*3.1));
float ri=sin((vQ.z*1.55+vQ.x*.5+n3(vec3(vQ.x*.22,4.,vQ.z*.22))*5.2)*3.1416),kr=smoothstep(.25,.95,ri)*smoothstep(.36,.62,n3(vec3(vQ.x*.09+7.,6.,vQ.z*.1)));
vec3 sand=mix(${glsl(SAND.mellan)},${glsl(SAND.ljus)},smoothstep(.2,.8,vd*.7+fi*.3));
sand=mix(sand,${glsl(SAND.rosa)},smoothstep(.5,.82,st)*.62);
sand*=mix(vec3(1.),vec3(.95,.86,.83),kr*(1.-stenlagt)*.8);`;
/**
 * Sanden. I varje hörn ligger `slag`: het i solen, stenlagd, hur grönt det är och hur djupt i en sänka det ligger.
 * Het sand i solen är orange och darrar. I skuggan är samma sand blå och alldeles lugn, så att det syns var man kan gå.
 */
const sanden = (namn: string, forst = '', huvud = '', uniformer = {}) => varmt(namn, `${forst}
float stenlagt=vS.y;
${SANDGRUND}
sand=mix(sand,${glsl(SAND.mork)},vS.w*.55);
// Stenläggningen: plattor i ojämna rader, var och en med sin egen ton.
float plan=smoothstep(.42,.58,vS.y+(fi-.5)*.3);
if(plan>.001){
vec2 rr=vec2(vQ.x/1.86,vQ.z/1.32);float rad=floor(rr.y);rr.x+=rad*.5+h3(vec3(rad,3.,1.))*.45;
vec2 id=floor(rr),fr=fract(rr);float kant=min(min(fr.x,1.-fr.x)*1.86,min(fr.y,1.-fr.y)*1.32)+(fi-.5)*.07,to=h3(vec3(id,7.));
vec3 plat=mix(${glsl('#cfc6cf')},${glsl('#efe2cd')},to*.75+vd*.25);
plat=mix(plat,${glsl('#b9bcd6')},step(.8,h3(vec3(id,2.)))*.6);
plat*=.93+.12*fi;
plat=mix(${glsl('#a9826f')},plat,smoothstep(.02,.075,kant));
plat=mix(plat,plat*1.09,smoothstep(.16,.09,kant)*smoothstep(.075,.1,kant)*step(fr.y,.5));
// Sand har blåst in över kanterna.
sand=mix(sand,plat,plan*(1.-.85*smoothstep(.6,.72,n3(vec3(vQ.x*.23,1.,vQ.z*.3))+.12*fi)));}
// Gräset vid vattnet.
vec3 gras=mix(${glsl('#8fc65a')},${glsl('#c3e07c')},smoothstep(.25,.75,vd*.5+fi*.5));
sand=mix(sand,gras,smoothstep(.42,.62,vS.z+(fi-.5)*.5+(st-.5)*.3));
diffuseColor.rgb=sand;
// Små korn som glittrar till.
vec3 gc=vec3(vQ.x*5.2,1.,vQ.z*5.2),gi=floor(gc);float gh=h3(gi),gd=length(fract(gc).xz-vec2(.3+.4*h3(gi+7.),.3+.4*h3(gi+13.)));
float korn=step(.972,gh)*(1.-smoothstep(.05,.14,gd))*smoothstep(.3,1.,sin(tid*(.7+gh)+gh*900.))*(1.-plan);`, {
  huvud: `varying vec4 vS;\n${huvud}`, uniformer, horn: ['attribute vec4 slag;varying vec4 vS;\n', 'vS=slag;'],
}, `
outgoingLight+=vec3(1.,.9,.7)*korn*.5*(.25+.75*solig);
float kn=n3(vec3(vQ.x*.8,3.,vQ.z*.8))-.5,het=smoothstep(.34,.6,vS.x+(kn*.8+(fi-.5)*.3)*step(.01,vS.x)*step(vS.x,.99))*eld*(1.-mork);
if(het>.001){
// Brännhet: orange i vågornas dalar, ljusgul på kammarna, och ett sken som sakta går genom sanden.
float va=n3(vec3(vQ.x*.34,4.,vQ.z*.3)),rip=sin((vQ.z*2.3+vQ.x*.42+va*4.6)*3.1416),kam=smoothstep(-.35,.95,rip),sk=.5+.5*sin(vQ.z*.75+vQ.x*.3+va*5.-tid*1.5);
vec3 glo=mix(${glsl('#ee7a2c')},${glsl('#ff9c38')},kam*.75+fi*.25);
glo=mix(glo,${glsl('#ffc658')},smoothstep(.72,1.,kam)*(.45+.55*sk));
glo*=1.+.09*sk-.05*st;
outgoingLight=mix(outgoingLight,glo*1.04,het*solig*.9);
// I skuggan är den sval: blå, med samma vågor.
outgoingLight=mix(outgoingLight,mix(${glsl('#566fca')},${glsl('#8a9fe6')},smoothstep(.1,.9,kam*.6+vd*.4)),het*(1.-solig)*.66);
}
// Bakom solporten är sanden lika het när solen är borta. Då glöder den.
float gld=smoothstep(.34,.6,vS.x+(kn*.8+(fi-.5)*.3)*step(.01,vS.x)*step(vS.x,.99))*eld*mork*step(vQ.z,-55.);
if(gld>.001){float va=n3(vec3(vQ.x*.34,4.,vQ.z*.3)),kam=smoothstep(-.6,.95,sin((vQ.z*2.3+vQ.x*.42+va*4.6)*3.1416)),sk=.5+.5*sin(vQ.z*.75+vQ.x*.3+va*5.-tid*1.5);
outgoingLight=mix(outgoingLight,mix(vec3(.4,.06,.09),vec3(1.2,.27,.07),kam*(.35+.5*sk)),gld*.9);}`, true);
export const sandfarg = sanden('okensand');
/** Dynen med muren på. Den som har hoppat ner bakom krönet syns genom ett titthål i sanden, precis som bakom en vägg. */
const KRON = DRIVA.kron - 0.8;
export const dynfarg = sanden('okendyn', `if(vQ.z>${(KRON - 0.02).toFixed(2)}&&vQ.y>.4&&min(krona(s0,1.45),krona(s1,1.75))<.72+.36*(kpr(gl_FragCoord.xy*.25)*.0625+kpr(gl_FragCoord.xy*.5)*.25+kpr(gl_FragCoord.xy)))discard;
`, `uniform vec3 s0,s1;float kpr(vec2 a){a=floor(a);return fract(a.x*.5+a.y*a.y*.75);}
float krona(vec3 D,float R){if(D.z>${KRON.toFixed(2)}||D.y>vQ.y+.4)return 9.;vec3 a=D-cameraPosition,q=vQ-cameraPosition;float t=dot(q,a)/dot(a,a);if(t>.965)return 9.;
// Hålet slutar där siktlinjen når marken bakom krönet. Närmare kameran ligger den mörka marken under själva dynen.
float mz=cameraPosition.z+q.z*(.05-cameraPosition.y)/min(q.y,-.01);return length(q-a*t)/(R*(.5+.5*t))+1.-smoothstep(.1,.9,${KRON.toFixed(2)}-D.z)+smoothstep(${(KRON - 0.75).toFixed(2)},${(KRON - 0.1).toFixed(2)},mz);}
`, (({ s0, s1 }) => ({ s0, s1 }))(titthal.uniformer()));

/** Sten som alltid är sval: blågrå, med ljusa drag. */
export const svalfarg = varmt('okensval', `
float sv=n3(vQ*vec3(1.3,2.6,1.3)),sf=n3(vQ*5.3);
diffuseColor.rgb*=.86+.26*sv;
diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.9,.95,1.),smoothstep(.62,.72,sv*.6+sf*.4)*.35);`);
