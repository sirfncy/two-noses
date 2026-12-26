import * as THREE from 'three';
import { FJALL } from '../varldar/norrskensfjallet';
import { glsl, malatMaterial, recepten } from './former';
import { dessutom } from './sikten';

/** Där den högsta toppen börjar, bortom hoppbacken, som ett tal i målningskoden. */
/** Öarna på norrskensvägen börjar och slutar mjukt, och bortom gondolen tar molnen vid. */
const Z = (n: number) => `(${n.toFixed(1)})`, O = FJALL.bagar[0].knut[2], K = FJALL.lavin.start, OAR = [Z(O - 12.5), Z(O - 14)], KRON = [Z(K + 19), Z(K + 23)], BORT = [Z(K - 6), Z(K - 3)];
const TOPPEN = `(${(FJALL.slade.hopp.fran[2] - 4).toFixed(1)})`;

/** Fjällets färger. Den vita snön är blåare i skuggan, och isen lyser inifrån. */
export const SNO = { ljus: '#f6fbff', mellan: '#d9e8fa', skugga: '#a9c4ec', djup: '#6f97d6' } as const;
export const IS = { ljus: '#dff5ff', mellan: '#8fd3f2', mork: '#4b9bd8', djup: '#2c63ad' } as const;
/** Norrskenets färger, två och två: nederkanten och toppen av varje band. */
export const NORR: [string, string][] = [['#5dffa8', '#4fd6ff'], ['#8dffcf', '#b48cff'], ['#5dffa8', '#7f8bff'], ['#6effc0', '#ff9be0']];
export const KONTUR = '#3f5f9c';
/** Och kring det som växer och ligger i snön: granar, stenar och drivor. Mörkare, men lika blå. */
export const KANT = '#2c3f78';
/** Hur starkt norrskenet lyser på himlen, snön och isen: 0 är nästan ingenting och 1 är hela himlen. */
export const styrka = { value: 0.55 };
/** Molnhavets färg långt bort. */
export const havfarg = { value: new THREE.Color('#8fb0ea') };
/** Isen lyser upp i en våg där någon skäller: x, z, sekunder sedan skallet och höjden. */
export const skallsken = { value: new THREE.Vector4(0, 0, 9, 0) };

/** Snö har inga hårda steg mellan ljus och skugga, som annat i spelet har. */
const mjukramp = (() => {
  const n = 64, d = new Uint8Array(n);
  for (let i = 0; i < n; i++) { const t = Math.max(0, Math.min(1, (i / (n - 1) - 0.42) / 0.5)); d[i] = Math.round(255 * (0.4 + 0.6 * t * t * (3 - 2 * t))); }
  const r = new THREE.DataTexture(d, n, 1, THREE.RedFormat);
  r.minFilter = r.magFilter = THREE.LinearFilter;
  r.needsUpdate = true;
  return r;
})();
type Extra = NonNullable<Parameters<typeof malatMaterial>[2]>;
/** Vågen av ljus som går genom isen när någon skäller. `p` är platsen i världen. */
const VAG = `float vag_(vec3 p){float d=length(p.xz-skallsken.xy),r=skallsken.z*11.;return exp(-pow((d-r)*.42,2.))*max(0.,1.-skallsken.z*.8);}\n`;
/** Skenet från norrskenet som sakta drar över snön. */
const DRAG = `float drag_(vec3 p){return smoothstep(.42,.72,n3(vec3(p.x*.07+p.z*.05+tid*.05,tid*.03,p.z*.035-tid*.045)));}\n`;

/** De vanliga målade materialen drar allt ljust mot gult, som sol på papper. Här drar de mot blått, och delar av ytan kan lysa av sig själva: sätt `glod` i koden. */
export function kallt(namn: string, extra: string, { huvud = '', uniformer = {}, horn = ['', ''] }: Extra = {}, hjalp = '', titthal = false) {
  const m = malatMaterial(namn, `vec3 glod=vec3(0.);${extra}`, { huvud: `uniform vec4 skallsken;${huvud}\n`, uniformer: { skallsken, ...uniformer }, horn }), kyl = (q: THREE.MeshToonMaterial) => nedkylt(q, hjalp);
  kyl(m);
  // Bara det som kan gömma en hund får en kopia med titthål. Molnen, vattnet och himlen är alltid hela.
  if (titthal) dessutom.set(m, kyl);
  else recepten.delete(m);
  return m;
}
function nedkylt(m: THREE.MeshToonMaterial, hjalp: string) {
  const fore = m.onBeforeCompile;
  m.gradientMap = mjukramp;
  m.onBeforeCompile = (s, r) => {
    fore.call(m, s, r);
    s.fragmentShader = s.fragmentShader.replace('(1.-smoothstep(.3,.42,lit))*smoothstep(.1,.6,streck)', '(1.-smoothstep(.16,.44,lit))*(.3+.3*smoothstep(.1,.6,streck))').replace('vec3(1.,.93,.78)', 'vec3(.9,.96,1.)').replace('vec3(.62,.6,.8)', 'vec3(.7,.76,.95)').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=glod;').replace('void main()', `${VAG}${DRAG}${hjalp}void main()`);
  };
}
/** Is: lodräta räfflor som i ett fruset vattenfall, tunna skikt på längden, vita penseldrag och ljus inifrån. */
const isfarg = (p: string) => `
float ra=n3(vec3(${p}.x*2.6,${p}.y*.3,${p}.z*2.6)),rb=n3(vec3(${p}.x*3.9,${p}.y*.42+3.,${p}.z*3.9)),dj=n3(vec3(${p}.x*.42+3.,${p}.y*.36,${p}.z*.42)),hb=n3(vec3(${p}.x*.7,${p}.y*3.1+n3(${p}*.6)*1.6,${p}.z*.7));
vec3 is_=mix(${glsl(IS.mork)},${glsl(IS.mellan)},smoothstep(.22,.72,ra*.72+rb*.28));
is_=mix(is_,${glsl(IS.djup)},smoothstep(.5,.82,dj)*.5);
is_=mix(is_,${glsl('#6fe0e0')},smoothstep(.52,.2,dj)*.38);
is_=mix(is_,${glsl(IS.ljus)},smoothstep(.6,.76,rb*.62+ra*.38)*.6);
is_=mix(is_,vec3(.92,.98,1.),smoothstep(.7,.8,hb)*.2);
float ljusinne=smoothstep(.62,.25,dj);`;

/**
 * Marken på fjället. I varje hörn ligger `slag`: hur isig ytan är (minus är berg), hur långt under stigen den ligger, hur mycket varmt ljus som faller på den och hur upptrampad den är.
 */
export const marksno = kallt('fjallmark', `
vec3 Nv=normalize(vNv);
float br=n3(vQ*vec3(.8,1.1,.8))-.5,fi=n3(vQ*2.7)-.5;
float brant=1.-smoothstep(.36,.6,Nv.y+br*.3+fi*.16);
float is=brant*smoothstep(.3,.62,vS.x+fi*.35+br*.2),berg=brant*smoothstep(.3,.62,-vS.x+fi*.35+br*.2);
// Snön: breda penseldrag, blåare i sänkorna.
float sv=n3(vec3(vQ.x*.32+vQ.z*.1,3.,vQ.z*.75))*.6+n3(vec3(vQ.x*1.2,7.,vQ.z*2.6))*.4;
vec3 sno=mix(${glsl(SNO.mellan)},${glsl(SNO.ljus)},smoothstep(.28,.62,sv));
sno=mix(sno,${glsl(SNO.skugga)},smoothstep(.0,1.,vS.y)*.75);
sno=mix(sno,${glsl(SNO.djup)},smoothstep(.9,2.,vS.y)*.6);
sno=mix(sno,${glsl(SNO.skugga)},(1.-smoothstep(.55,.93,Nv.y))*.42);
// Stigen är upptrampad i mitten.
float stig=smoothstep(.35,.7,vS.w+fi*.5+br*.35);
sno=mix(sno,mix(${glsl('#bdd5f3')},${glsl('#cfe2f8')},sv),stig*.8);
sno*=1.-.18*stig*(1.-stig)*2.;
// Öarna på norrskensvägen: vit snö och mörkare berg, så att de syns mot molnen.
float oar=smoothstep(${OAR[0]},${OAR[1]},vQ.z)*smoothstep(${KRON[0]},${KRON[1]},vQ.z);
sno=mix(sno,vec3(1.,.975,.94),oar*.6*(1.-stig*.5)*(1.-.8*smoothstep(0.,1.,vS.y)));
// Norrskenet drar över snön.
float dr=drag_(vQ)*(1.-.62*oar);
sno=mix(sno,sno*vec3(.72,1.06,.93),dr*.55);
sno=mix(sno,sno*vec3(.95,.86,1.1),drag_(vQ.zyx+40.)*.4);
// Enstaka korn glittrar till, runda och små, och varje korn i sin egen takt.
vec3 gc=vQ*4.6,gi=floor(gc);float gh=h3(gi),gd=length(fract(gc).xz-vec2(.3+.4*h3(gi+7.),.3+.4*h3(gi+13.)));
float glitt=step(.955,gh)*(1.-smoothstep(.05,.13,gd))*smoothstep(.75,.95,Nv.y)*smoothstep(.1,1.,sin(tid*(.6+gh)+gh*900.)*.5+.5);
sno+=glitt*.55;
// Is och berg finns bara där det är brant. Annars behöver de inte räknas ut, och det är nästan hela bilden.
vec3 isen=vec3(0.),sten=vec3(0.);float inne=0.;
if(brant>0.){
${isfarg('vQ')}
isen=is_;inne=ljusinne;
// Berget: lodräta drag, mörka skrevor och snö som har fastnat på hyllorna.
float hy=n3(vec3(vQ.x*.55,vQ.y*2.1+n3(vQ*.7)*2.4,vQ.z*.55)),dr1=n3(vec3(vQ.x*1.5,vQ.y*.34,vQ.z*1.5));
sten=mix(${glsl('#4c66a8')},${glsl('#8ea9dd')},smoothstep(.25,.75,dr1*.75+ra*.25));
sten=mix(sten,${glsl('#34498a')},smoothstep(.6,.74,dj)*.55);
sten=mix(sten,sten*vec3(.8,.74,.86),oar);
sten=mix(sten,${glsl('#e4effd')},smoothstep(.6,.68,hy)*smoothstep(-.35,.2,Nv.y+fi*.4)*.9);
}
diffuseColor.rgb=mix(mix(sno,isen,is),sten,berg);
// Ner mot molnen försvinner allt i ett ljust dis.
float mo=smoothstep(3.6,.4,vQ.y-10.9)*max(smoothstep(${OAR[0]},${OAR[1]},vQ.z)*smoothstep(${BORT[0]},${BORT[1]},vQ.z),smoothstep(${TOPPEN},${TOPPEN}-2.,vQ.z));
diffuseColor.rgb=mix(diffuseColor.rgb,havfarg*1.12,mo*.85);
diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.12,.86,.6)+vec3(.12,.05,0.),clamp(vS.z,0.,1.)*.8);
float v_=vag_(vQ);
glod=is*(isen*.26+vec3(.04,.22,.28)*inne*.6+vec3(.3,.75,.8)*v_)+(vec3(.02,.09,.06)*dr*(1.-is)+vec3(.03,.13,.1)*dr*berg)*(.6+skenstyrka*.7)+havfarg*mo*.12+vec3(.35,.17,.05)*clamp(vS.z,0.,1.)*.5+vec3(.05,.14,.16)*v_*(1.-is);`, {
  huvud: `varying vec4 vS;varying vec3 vNv;uniform vec3 havfarg;uniform float skenstyrka;\n`,
  uniformer: { havfarg, skenstyrka: styrka },
  horn: ['attribute vec4 slag;varying vec4 vS;varying vec3 vNv;\n', 'vS=slag;vNv=normal;'],
}, '', true);
// Dimman på norrskensvägen: öarna är mörkblå upptill och bleknar ner mot molnen.
function dis(m: THREE.MeshToonMaterial) {
  const fore = m.onBeforeCompile;
  m.onBeforeCompile = (s, r) => {
    fore.call(m, s, r);
    s.fragmentShader = s.fragmentShader.replace('#include <fog_fragment>', `
#ifdef USE_FOG
float hogt_=smoothstep(${TOPPEN},${TOPPEN}-2.,vQ.z),disig=smoothstep(8.5+hogt_*5.,.2,vQ.y-10.9)*max(smoothstep(${OAR[0]},${OAR[1]},vQ.z)*smoothstep(${BORT[0]},${BORT[1]},vQ.z),hogt_);
gl_FragColor.rgb=mix(gl_FragColor.rgb,mix(fogColor,pow(havfarg,vec3(.4545)),disig*.85),smoothstep(fogNear,fogFar*(1.+hogt_*.9),vFogDepth)*(1.-.1*disig)*(1.-.34*smoothstep(${OAR[0]},${OAR[1]},vQ.z)*smoothstep(${KRON[0]},${KRON[1]},vQ.z)*smoothstep(.55,.85,normalize(vNv).y)));
#endif`);
  };
}
dis(marksno);
// Marken öppnas bara för klippan på norrskensvägen, som är så hög att en hund kan stå bakom den.
dessutom.set(marksno, (m) => (nedkylt(m, ''), dis(m)));
/** Is i block, istappar och valv. Färgen i hörnen är grunden, och ljuset inifrån syns mest där den är tunn. */
const iskod: [string, Extra] = [`
vec3 Nv=normalize(vNv);
float fl=n3(vP_*vec3(1.7,.6,1.7)),fi=n3(vP_*4.3),dj=n3(vP_*.8+7.);
vec3 b_=diffuseColor.rgb;
diffuseColor.rgb=mix(b_*.82,min(vec3(1.),b_*1.16+.03),smoothstep(.3,.7,fl*.6+fi*.4));
diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.95,.99,1.),smoothstep(.03,.0,abs(n3(vP_*1.25+3.)-.5))*.6);
diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.96,.99,1.),smoothstep(.55,.95,Nv.y)*.35);
glod=diffuseColor.rgb*(.2+.22*smoothstep(.4,.75,1.-dj))+vec3(.25,.6,.65)*vag_(vP_);`, {
  huvud: 'varying vec3 vNv;varying vec3 vP_;\n',
  horn: ['varying vec3 vNv;varying vec3 vP_;\n', `
#ifdef USE_INSTANCING
vP_=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;vNv=normalize(mat3(instanceMatrix)*normal);
#else
vP_=(modelMatrix*vec4(position,1.)).xyz;vNv=normalize(mat3(modelMatrix)*normal);
#endif
`],
}];
export const isfargen = kallt('fjallis', ...iskod, '', true);
/** Klar is som det syns in i. */
export const isgenom = Object.assign(kallt('fjallis', ...iskod), { transparent: true, opacity: 0.55, depthWrite: false });
/** Snö på granar, stenar och allt annat som inte är mark. Färgen i hörnen är grunden. */
export const snofarg = kallt('fjallsno', `
float sv=n3(vQ*1.7);
diffuseColor.rgb*=.95+.1*sv;`, {}, '', true);
/** Snö som far genom luften. Den lyser lite inifrån, annars ser klumparna ut som stenar i skuggan. */
export const klumpfarg = kallt('fjallklump', 'diffuseColor.rgb*=.97+.06*n3(vQ*1.7);glod=diffuseColor.rgb*vec3(.19,.22,.26);');
