import * as THREE from 'three';
import { BRUS, glsl, malatMaterial, tiden, vattenmaterial } from '../former';
import { HYLLOR } from '../../varldar/djungeln';

/** Djungelns färger: solgult och mossgrönt, varm jord, blålila skuggor under löven och starka blommor. */
export const GRON = { ljus: '#c6e26a', gras: '#8fc84f', mellan: '#5cab49', mork: '#2f7d4a', djup: '#1f5b52', sol: '#e6ef8c' } as const;
export const JORD = { ljus: '#e2b276', mellan: '#c98e58', mork: '#935c40', lera: '#b87552', leraljus: '#d99a6c' } as const;
export const BERG = { ljus: '#e0c49c', mellan: '#bf9a7a', mork: '#8a6a68', mossa: '#86b24e' } as const;
export const VULKAN = { ljus: '#8d7585', mellan: '#67526a', mork: '#43344f', glod: '#ff7a2c', het: '#ffd24a' } as const;
export const F = { rosa: '#ff7fae', korall: '#ff6f52', gul: '#ffd23f', lila: '#a56be0', turkos: '#37c9bd', bla: '#4aa3ee', vit: '#fff8e8', rod: '#e4453f', bark: '#9a6a48', barkljus: '#c1905f', barkmork: '#6b4536', lian: '#6fae4c', orange: '#ff9d3a', ben: '#fff3d6' } as const;

/**
 * Marken. I varje hörn ligger `slag`: upptrampad stig, blöt gyttja, svart aska från vulkanen och hur djupt i skugga den ligger.
 * Det som lutar brant blir sten av sig självt.
 */
export const markfarg = malatMaterial('djungelmark', `
float vd=n3(vec3(vQ.x*.21,2.,vQ.z*.21)),st=n3(vec3(vQ.x*.07+3.,9.,vQ.z*.07)),fi=n3(vec3(vQ.x*1.7,5.,vQ.z*2.1)),fin=n3(vec3(vQ.x*5.3,3.,vQ.z*6.1));
vec3 gr=mix(${glsl(GRON.mellan)},${glsl(GRON.gras)},smoothstep(.25,.75,vd*.65+fi*.35));
gr=mix(gr,${glsl(GRON.ljus)},smoothstep(.55,.85,st*.6+fi*.4)*.75);
gr=mix(gr,${glsl(GRON.mork)},smoothstep(.62,.8,n3(vec3(vQ.x*.33+8.,1.,vQ.z*.4)))*.42);
// Korta penseldrag av gräs.
gr*=.92+.17*smoothstep(.45,.75,n3(vec3(vQ.x*7.,4.,vQ.z*2.4)));
// Stigen: varm jord med platta stenar och nedfallna blad.
float ka=vS.x+(fi-.5)*.42+(vd-.5)*.3,stig=smoothstep(.42,.58,ka);
vec3 jo=mix(${glsl(JORD.mellan)},${glsl(JORD.ljus)},smoothstep(.3,.75,vd*.5+fin*.5));
jo=mix(jo,${glsl(JORD.mork)},smoothstep(.6,.42,ka)*.35);
vec2 cg=vQ.xz*.92,ci=floor(cg);float hs=h3(vec3(ci,4.)),cd=length((fract(cg)-vec2(.35+.3*h3(vec3(ci,1.)),.35+.3*h3(vec3(ci,2.))))*vec2(1.,1.25))+(fin-.5)*.09;
float ste=step(.62,hs);
jo=mix(jo,${glsl(JORD.mork)},ste*(1.-smoothstep(.27,.33,cd))*.5);
jo=mix(jo,mix(${glsl(BERG.mellan)},${glsl(BERG.ljus)},hs),ste*(1.-smoothstep(.22,.26,cd)));
vec3 mk=mix(gr,jo,stig);
// Fallna blad.
vec2 bg=vQ.xz*1.45+4.,bi=floor(bg);float bh=h3(vec3(bi,7.)),bv=bh*40.;vec2 bp=fract(bg)-vec2(.3+.4*h3(vec3(bi,8.)),.3+.4*h3(vec3(bi,9.)));bp=mat2(cos(bv),sin(bv),-sin(bv),cos(bv))*bp;
float bl=step(.8,bh)*(1.-smoothstep(.0,.03,length(bp*vec2(1.,2.3))-.17));
mk=mix(mk,mix(${glsl('#e9b94c')},${glsl('#d8703f')},h3(vec3(bi,3.))),bl*.8*(1.-vS.y));
// Gyttjan är blank och mörk, med ljusa ringar.
float ly=smoothstep(.4,.62,vS.y+(fi-.5)*.3);
vec3 le=mix(${glsl(JORD.lera)},${glsl(JORD.leraljus)},smoothstep(.4,.7,n3(vec3(vQ.x*.6,tid*.12,vQ.z*1.4))));
mk=mix(mk,le,ly);
// Askan: mörklila med sprickor som glöder.
float as=smoothstep(.35,.65,vS.z+(vd-.5)*.5+(fi-.5)*.3);
if(as>.001){vec3 ak=mix(${glsl(VULKAN.mork)},${glsl(VULKAN.mellan)},smoothstep(.3,.7,vd*.5+fi*.5));ak=mix(ak,${glsl(VULKAN.ljus)},smoothstep(.62,.8,fin)*.5);mk=mix(mk,ak,as);}
// Branten är sten i lager.
float br=1.-smoothstep(.5,.78,vN2);
vec3 bg2=mix(${glsl(BERG.mork)},${glsl(BERG.mellan)},smoothstep(.3,.6,n3(vec3(vQ.x*.4,vQ.y*2.2,vQ.z*.4))));bg2=mix(bg2,${glsl(BERG.ljus)},smoothstep(.6,.75,n3(vec3(vQ.x*.9,vQ.y*3.6,vQ.z*.9)))*.6);
bg2=mix(bg2,mix(${glsl(VULKAN.mork)},${glsl(VULKAN.mellan)},fi),as);
mk=mix(mk,bg2,br);
// Solfläckar som silar genom lövverket och rör sig sakta med vinden.
mk*=1.+.2*smoothstep(.55,.66,n3(vec3(vQ.x*.3+sin(tid*.23)*.18,11.,vQ.z*.3+cos(tid*.19)*.14)))*(1.-as);
mk*=mix(vec3(1.),vec3(.5,.62,.78),vS.w);
diffuseColor.rgb=mk;`, { huvud: 'varying vec4 vS;varying float vN2;\n', horn: ['attribute vec4 slag;varying vec4 vS;varying float vN2;\n', 'vS=slag;vN2=normal.y;'] });

/** Vattnet: grönt i djungelns skugga och turkost i solen, med näckrosblad och ljusa ringar. */
export const vattenfarg = vattenmaterial('djungelvatten', `
float dj=n3(vec3(vQ.x*.11,1.,vQ.z*.13));
diffuseColor.rgb=mix(diffuseColor.rgb*vec3(.55,.92,.62),diffuseColor.rgb*vec3(.95,1.04,.74),smoothstep(.3,.7,dj));`);

/** Gyttjan i ravinen: tjock och varm, med bubblor som sväller och spricker. */
export const gyttjefarg = (() => {
  const m = new THREE.MeshBasicMaterial();
  m.onBeforeCompile = (s) => {
    s.uniforms.tid = tiden;
    s.vertexShader = 'varying vec3 vQ;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvQ=(modelMatrix*vec4(transformed,1.)).xyz;');
    s.fragmentShader = BRUS + 'uniform float tid;varying vec3 vQ;\n' + s.fragmentShader.replace('#include <color_fragment>', `
float a=n3(vec3(vQ.x*.22+n3(vec3(vQ.x*.3,tid*.05,vQ.z*.3))*1.6,tid*.06,vQ.z*.5)),b=n3(vec3(vQ.x*1.3,3.,vQ.z*3.2));
vec3 c=mix(${glsl('#8d5644')},${glsl('#bf7f58')},smoothstep(.3,.7,a+b*.12));
c=mix(c,${glsl('#e3a878')},smoothstep(.66,.74,a+b*.1)*.7);
for(int k=0;k<2;k++){vec2 g=vQ.xz*(k==0?.42:.8)+float(k)*9.3,i=floor(g);float h=h3(vec3(i,float(k)+2.)),t=fract(tid*(.18+.16*h)+h*7.),r=length(fract(g)-vec2(.3+.4*h3(vec3(i,5.)),.3+.4*h3(vec3(i,6.)))),R=.05+.2*smoothstep(0.,.72,t);
if(h>.4){float kupa=(1.-smoothstep(R-.02,R,r))*(1.-smoothstep(.72,.76,t));c=mix(c,mix(${glsl('#a8684c')},${glsl('#f0bd8c')},smoothstep(R,.0,length(vec2(r,0.)-vec2(R*.4,0.)))),kupa*.85);
c=mix(c,${glsl('#f3c79a')},(1.-smoothstep(.0,.03,abs(r-R-(t-.74)*.9)))*step(.74,t)*(1.-t)*3.);}}
diffuseColor.rgb=c;`);
  };
  m.customProgramCacheKey = () => 'djungelgyttja';
  return m;
})();

/**
 * Lavan: en mörk skorpa med glödande sprickor som sakta driver. `stel` är platserna som har stelnat till sten: x, z, radie och hur hårda de är.
 * Bortom vulkanen tonar den ut i diset, annars slutar den med en rak kant mot himlen när kameran är där uppe.
 */
export const LAVASLUT = HYLLOR.at(-1)!.z1 - 80;
export const stelnat = { value: Array.from({ length: 5 }, () => new THREE.Vector4(0, 0, 1, 0)) };
export const lavafarg = (() => {
  const m = new THREE.MeshBasicMaterial();
  m.onBeforeCompile = (s) => {
    s.uniforms.tid = tiden;
    s.uniforms.stel = stelnat;
    s.vertexShader = 'varying vec3 vQ;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvQ=(modelMatrix*vec4(transformed,1.)).xyz;');
    s.fragmentShader = BRUS + 'uniform float tid;uniform vec4 stel[5];varying vec3 vQ;\n' + s.fragmentShader.replace('#include <color_fragment>', `
vec2 p=vQ.xz+vec2(n3(vec3(vQ.x*.35,tid*.07,vQ.z*.35)),n3(vec3(vQ.x*.35+7.,tid*.07,vQ.z*.35)))*1.9+vec2(tid*.12,tid*.22);
float a=n3(vec3(p.x*.42,2.,p.y*.55)),b=n3(vec3(p.x*1.25,5.,p.y*1.6)),sp=abs(a-.5)*2.+abs(b-.5)*.55;
vec3 c=mix(${glsl('#ffe36a')},${glsl('#ff8a2a')},smoothstep(.04,.2,sp));
c=mix(c,${glsl('#ef4a22')},smoothstep(.18,.42,sp));
c=mix(c,${glsl('#a8283a')},smoothstep(.42,.66,sp)*.85);
c=mix(c,${glsl('#6b2440')},smoothstep(.66,.82,sp)*.8);
c*=1.+.1*sin(tid*1.4+a*9.);
for(int i=0;i<5;i++){float d=length((vQ.xz-stel[i].xy)*vec2(1.45,1.))+(b-.5)*.7,h=stel[i].w;if(h>.001){float inne=1.-smoothstep(stel[i].z*h-.12,stel[i].z*h+.12,d);
vec3 st=mix(${glsl('#5b4a5e')},${glsl('#8e7a86')},smoothstep(.3,.7,b));st=mix(st,${glsl('#ff9a3c')},(1.-smoothstep(.0,.05,abs(a-.5)))*(1.-smoothstep(.55,1.,h)));
c=mix(c,st,inne);c=mix(c,${glsl('#fff0b0')},(1.-smoothstep(.0,.2,abs(d-stel[i].z*h)))*.7*h);}}
diffuseColor.rgb=c;`).replace('#include <fog_fragment>', `#include <fog_fragment>
#ifdef USE_FOG
gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,smoothstep(${(-LAVASLUT - 72).toFixed(1)},${(-LAVASLUT - 6).toFixed(1)},-vQ.z));
#endif`);
  };
  m.customProgramCacheKey = () => 'djungellava';
  return m;
})();
