import * as THREE from 'three';
import { havfarg, kallt, NORR, styrka } from './fjallfarg';
import { BRUS, dimma, glsl, tiden } from './former';
import type { Varldsvy } from './varldsvy';

/** Himlens färger just nu. `ljuset` i fjalljus.ts ställer in dem för varje scen. */
export const himmel = {
  topp: { value: new THREE.Color('#1f3f73') },
  /** Strimman av kvällsljus vid horisonten, och hur stark den är. */
  glod: { value: new THREE.Color('#ffc9a0') },
  kvall: { value: 0 },
  berg: { value: new THREE.Color('#3c61a4') },
  snon: { value: new THREE.Color('#bcd9f3') },
  /** Så långt ner har topparna sjunkit, i radianer. Ju högre hundarna kommer, desto mer. */
  sjunk: { value: 0 },
  /** Hur mycket molnhav som syns vid horisonten, och färgen långt bort. */
  hav: { value: 0 },
  havfarg,
  /** Månen: riktningen och storleken i radianer. */
  mane: { value: new THREE.Vector4(0, 0.2, -1, 0) },
  /** Inne i molnen syns ingen himmel. */
  dolj: { value: 0 },
  /** När norrskenet slår ut: åt vilket håll det börjar, och hur långt det har kommit. Långt över 2 är hela himlen. */
  utslag: { value: new THREE.Vector2(0, 9) },
  /** Kronan, när norrskenet flammar upp runt en punkt: riktningen dit (åt sidan och uppåt), hur starkt den lyser och hur långt den har slagit ut. */
  krona: { value: new THREE.Vector4(0, 0.2, 0, 0) },
};
/**
 * Norrskenet som målade band över himlen. `d` är riktningen man tittar åt. Varje band har en ljus nederkant som böljar, strålar som drar uppåt och tonar från grönt till blått eller violett.
 */
export const NORRSKEN = `
vec3 banden_(float az,float el){
  vec3 s=vec3(0.);float kvar=utslag.y-abs(az-utslag.x)*.36-max(0.,el)*.5;
  if(kvar<=0.||skenstyrka<=0.)return s;
  for(int i=0;i<3;i++){
    float f=float(i),v=az*(1.2+f*.3)+f*2.3+tid*.014*(f-1.);
    float kant=.105+f*.12+.07*sin(v*1.9+tid*.13+f*1.7)+.032*sin(v*5.3-tid*.2+f*3.)+.03*(n3(vec3(v*3.,tid*.1,f*5.))-.5),u=el-kant;
    if(u<-.004)continue;
    float r1=n3(vec3((az+el*.1*(f-1.))*21.+f*9.+sin(v*3.)*1.6,tid*.22+f,1.5)),r2=n3(vec3(az*64.+f*3.,tid*.42,f*3.));
    float stral=.2+.95*r1*r1+.3*r2*r1,lang=.3+.7*smoothstep(.25,.6,n3(vec3(v*1.1+tid*.04,f*7.,tid*.05))),hojd=.1+.26*n3(vec3(az*9.+f*4.,tid*.16,2.));
    float band=smoothstep(-.004,.016,u)*(exp(-max(0.,u)/hojd)*stral+exp(-max(0.,u)*42.)*.3)*lang;
    vec3 nere=i==0?${glsl(NORR[0][0])}:i==1?${glsl(NORR[1][0])}:${glsl(NORR[3][0])},uppe=i==0?${glsl(NORR[0][1])}:i==1?${glsl(NORR[1][1])}:${glsl(NORR[2][1])};
    s+=mix(nere,uppe,smoothstep(.0,1.1,u/hojd))*band*(1.1-f*.16);
  }
  return s*skenstyrka*smoothstep(0.,.3,kvar)*(1.+1.4*smoothstep(.3,.08,kvar));
}
vec3 sken_(vec3 d){
  float az=atan(d.x,-d.z),el=asin(clamp(d.y,-1.,1.)),v=abs(az);
  if(v<2.5)return banden_(az,el);
  // Rakt bakåt möts himlens båda ändar. Där tonar den ena in i den andra, så att ingen söm syns.
  return mix(banden_(az,el),banden_(az-sign(az)*6.2831853,el),smoothstep(2.5,3.1416,v)*.5);
}\n`;
/** Kronan: samma ridåer som annars hänger över himlen, men här står de runt en punkt, och strålarna går rakt ut från den. */
const KRONA = `
float kronvid_(float az){float d=az-krona.x;return d-6.2831853*floor(d/6.2831853+.5);}
vec3 krona_(float az,float el){
  if(krona.z<.003)return vec3(0.);
  vec2 p=vec2(kronvid_(az)*cos(el),el-krona.y);float r=length(p),kvar=krona.w*1.7-r;
  if(kvar<=0.)return vec3(0.);
  vec2 v=p/max(r,1e-4);
  float s1=n3(vec3(v*5.5,tid*.2)),s2=n3(vec3(v*17.,tid*.45+3.)),stral=.24+.9*s1*s1+.5*s1*s2;
  // Mitten har ingen kant: ljuset når olika långt åt varje håll.
  vec3 s=mix(${glsl('#58f7a6')},${glsl('#bdffe0')},exp(-r*r*60.))*exp(-pow(r/(.15+.2*s1+.06*s2),2.))*1.2;
  // Skenet fyller hela rummet innanför den första ridån, med strålar ända in till hjärtat.
  s+=mix(${glsl('#4df0a4')},${glsl('#ffe9b8')},exp(-r*r*34.))*exp(-r*r*13.)*(.2+.62*s2*smoothstep(.0,.12,r)+.12*exp(-r*r*90.));
  for(int i=0;i<3;i++){
    float f=float(i),k1=n3(vec3(v*1.7+f*2.7,tid*.12+f)),k2=n3(vec3(v*4.8+f,tid*.2+f*5.));
    float kant=.13+f*.19+(.13+f*.07)*(k1-.5)*2.+.07*(k2-.5),u=r-kant,mjuk_=i==0?.1:i==1?.02:.012;
    if(u<-mjuk_)continue;
    float hojd=(.13+.34*n3(vec3(v*3.6+f*4.,tid*.16+f*2.)))*(1.+.45*v.y),band=smoothstep(-mjuk_,mjuk_*1.6,u)*(exp(-max(0.,u)/hojd)*stral+exp(-max(0.,u)*34.)*.32);
    vec3 nere=i==0?${glsl(NORR[0][0])}:i==1?${glsl(NORR[1][0])}:${glsl(NORR[3][0])},uppe=i==0?${glsl(NORR[0][1])}:i==1?${glsl(NORR[1][1])}:${glsl(NORR[3][1])};
    s+=mix(nere,uppe,smoothstep(0.,1.1,u/hojd))*band*(1.15-f*.12);
  }
  // Längst ut går det gröna över i rosa och violett, olika långt ut i varje stråle.
  s*=mix(vec3(1.),vec3(1.7,.5,1.3),smoothstep(.2,.68,r+(s1-.5)*.5));
  // Fronten är ljusast medan den slår ut. Det allra ljusaste blir aldrig vitt, utan behåller sin färg.
  s*=krona.z*1.25*smoothstep(0.,.24,kvar)*(1.+1.2*smoothstep(.34,.08,kvar));
  return s/(1.+.3*max(s.g,max(s.r,s.b)));
}\n`;
/** Ett lager toppar: varje fjäll har en ljus och en mörk sida och snö som rinner ner i flikar. Alfa är hur mycket av fjället som täcker punkten. */
const TOPPAR = `
vec4 berg_(float az,float el,float bredd,float hojd,float fro,float dis_){
  if(el>hojd*1.12)return vec4(0.);
  // Bergen räcker precis ett varv runt, så att de möts bakåt.
  float varv=2.*floor(3.1415927/bredd+.5);vec2 r_=vec2(sin(az),cos(az))*varv/6.2831853;
  float x=az*varv/6.2831853+fro*3.7,c0=floor(x),ojamn=(n3(vec3(r_*3.1,fro+1.))-.5)*.16+(n3(vec3(r_*9.,fro+4.))-.5)*.06;
  vec3 ut=vec3(0.);float tat=0.,kvar=1.;
  // Vartannat berg står framför de andra, så att sluttningarna löper ner bakom varandra. Det främsta räknas först, för bakom det syns inget.
  for(int p=1;p>=0;p--)for(int i=2;i>=-2;i--){
    float c=c0+float(i);if(kvar<=0.||mod(c,2.)!=float(p))continue;
    float c_=mod(c,varv),h=.5+.5*h3(vec3(c_,fro,1.)),m=c+.5+(h3(vec3(c_,fro,2.))-.5)*.5,b=.82+.34*h3(vec3(c_,fro,3.)),t=(x-m)/b;
    float y=hojd*h*(1.-pow(abs(t),.86)*1.05+ojamn*smoothstep(0.,.3,abs(t))),a=smoothstep(-.0012,.0012,y-el);
    if(a<=0.)continue;
    float ner=(y-el)/hojd,sida=t+(n3(vec3(ner*5.,c_,fro))-.5)*.34*smoothstep(0.,.3,ner);
    float ljus=1.-smoothstep(-.05,.05,sida),flik=.34+.3*n3(vec3(r_*7.5,fro+2.))+.12*n3(vec3(r_*19.,fro+5.)),sno=1.-smoothstep(-.03,.05,ner-flik*(.7+.5*ljus));
    vec3 klippa=mix(berg*.8,berg*1.16,ljus)*(.92+.16*n3(vec3(r_*12.,el*70.+fro*7.)));
    vec3 vit=mix(mix(berg,snon,.42),snon,ljus);
    vec3 f=mix(klippa,vit,sno);
    f=mix(f,df,clamp(dis_+smoothstep(.25,1.1,ner)*.75,0.,1.));
    ut+=f*a*kvar;tat=max(tat,a);kvar*=1.-a;
  }
  return vec4(ut/max(1.-kvar,1e-4),tat);
}\n`;
/** Månen: stor och krämvit, med mjuka kratrar och ett dis av ljus runt sig. */
const MANE = `
vec3 mane_(vec3 c,vec3 d){
  if(mane.w<.001)return c;
  vec3 m=normalize(mane.xyz),h=normalize(cross(vec3(0.,1.,0.),m)),u=cross(m,h);
  vec2 p=vec2(dot(d,h),dot(d,u))/sin(mane.w);if(dot(d,m)<0.)return c;
  float r=length(p);if(r>5.)return c;
  c+=vec3(.62,.6,.42)*exp(-max(0.,r-1.)*2.6)*.5*smoothstep(0.,.12,mane.w);
  if(r>1.006)return c;
  vec3 yta=mix(${glsl('#fff6d8')},${glsl('#f1dfae')},smoothstep(-.6,.9,p.x*.5-p.y*.6+(n3(vec3(p*2.2,3.))-.5)*.9));
  for(int i=0;i<9;i++){
    float f=float(i);vec2 k=vec2(h3(vec3(f,1.,4.)),h3(vec3(f,2.,9.)))*1.5-.75;float kr=.07+.17*h3(vec3(f,5.,2.)),q=length(p-k)/kr;
    yta=mix(yta,${glsl('#e2c98d')},(1.-smoothstep(.86,1.,q))*.55);yta=mix(yta,${glsl('#fffbe8')},smoothstep(.12,.0,abs(q-1.04+dot(p-k,vec2(.3,.4))/kr*.16))*.5);
  }
  return mix(c,yta,smoothstep(1.006,.994,r));
}\n`;

/**
 * Molnhavet långt bort: rygg bakom rygg av runda moln, små vid horisonten och större närmare. Topparna är ljusa, och under kronan lyser de grönt.
 * `sida` är riktningen åt sidan, så många moln får plats på ett varv, och `fro` skiljer ryggarna åt.
 */
const RYGGAR = `
float kulle_(float az,float antal,float driv,float fro){
  float x=az/6.2831853*antal+driv,i=floor(x),h=0.;
  for(int k=-1;k<=1;k++){float c=i+float(k),n=mod(c,antal),r=.6+.32*h3(vec3(n,fro,1.)),u=(x-c-.5-(h3(vec3(n,fro,2.))-.5)*.6)/r;h=max(h,sqrt(max(0.,1.-u*u))*(.5+.5*h3(vec3(n,fro,3.))));}
  return h;
}
vec3 rygg_(vec3 c,float t,float f,float az,float el,float penna){
  vec3 m=normalize(mane.xyz);float nara=az-atan(m.x,-m.z),man=smoothstep(0.,.12,mane.w)*exp(-nara*nara*5.),kant=1.-smoothstep(0.,.5,t);
  c=mix(c*1.26+vec3(.03,.035,.045),c*.76,smoothstep(0.,1.25,t+penna*.45));
  // Kronan lyser på molnens toppar, mest rakt under sig.
  float kv=kronvid_(az),kr=krona.z*smoothstep(.1,.6,krona.w)*exp(-kv*kv*1.6);
  c+=vec3(.02,.13,.1)*skenstyrka*kant*(.35+penna)+vec3(.5,.44,.27)*man*kant*(.55+.45*smoothstep(-.3,.2,penna))+vec3(.1,.09,.05)*man+vec3(.1,.66,.46)*kr*kant*(.55+.45*smoothstep(-.3,.2,penna))+vec3(.01,.13,.1)*kr;
  // Långt bort flyter de ihop i diset. När inget starkt ljus står över dem är de lugna, så att det som är framför syns bäst.
  return mix(c,havfarg*1.06,max(.62*exp(-f*.75),.72*(1.-max(smoothstep(0.,.12,mane.w),min(1.,kr*1.4)))));
}\n`;

/** Himlen bakom allt, i en enda målning: kvällsljuset, stjärnorna, norrskenet, topparna och molnhavet långt bort. Den räknas framifrån och bakåt, för där ett berg står i vägen syns inget annat. */
export function himlen(vy: Pick<Varldsvy, 'fjarran'>) {
  const m = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, uniforms: { tid: tiden, skenstyrka: styrka, df: dimma.farg, ...himmel },
    vertexShader: 'varying vec3 vD;void main(){vD=(modelMatrix*vec4(position,1.)).xyz-cameraPosition;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position.z=gl_Position.w*.99999;}',
    fragmentShader: `${BRUS}uniform float tid,skenstyrka,kvall,sjunk,hav,dolj;uniform vec2 utslag;uniform vec3 df,topp,glod,berg,snon,havfarg;uniform vec4 mane,krona;varying vec3 vD;${NORRSKEN}${KRONA}${TOPPAR}${MANE}${RYGGAR}
vec3 fram;float kvar;
void lagg(vec3 f,float a){fram+=f*a*kvar;kvar*=1.-a;}
vec3 luften_(vec3 d,float az,float el){
  float pensel=n3(d*vec3(5.,17.,5.))-.5,natt=1.-kvall;
  vec3 c=mix(df,topp,smoothstep(-.02,.5,el+pensel*.08));
  c=mix(c,glod,kvall*smoothstep(.34,.02,abs(el-.03)+pensel*.05)*smoothstep(1.5,.1,abs(az+.5)));
  vec3 q=d*62.,i=floor(q);float h=h3(i);
  if(el>.02&&h>=.92-.05*natt)c+=vec3(.86,.94,1.)*(1.-smoothstep(.04,.17*h3(i+2.)+.05,length(fract(q)-vec3(.3+.4*h3(i+3.),.3+.4*h3(i+5.),.3+.4*h3(i+9.)))))*(.75+.25*sin(tid*(.5+h3(i+1.))+h*60.))*smoothstep(.02,.24,el)*(.5+.5*natt);
  vec3 sk=sken_(d)+krona_(az,el);
  return mane_(c*(1.-min(.55,max(sk.g,sk.b)*.4))+sk,d);
}
void main(){
  vec3 d=normalize(vD);float az=atan(d.x,-d.z),el=asin(clamp(d.y,-1.,1.)),e=el+sjunk;
  fram=vec3(0.);kvar=1.;
  // Inne i ett moln syns ingenting. Bergens fötter försvinner i diset när det inte finns något molnhav framför dem.
  lagg(df,smoothstep(0.,.8,dolj));
  lagg(df,(1.-hav)*smoothstep(-.02,-.12,el));
  // Molnhavet: den främsta ryggen räknas först, för bakom den syns inget.
  if(hav>.001&&el<.035)for(int k=7;k>=0;k--){
    float f=float(k),fot=.002-.019*f-.0056*f*f,luft_=.0246+.0112*f,hog=luft_*.62;
    if(kvar<=.002||el>fot+hog*3.3)continue;
    // Varje rygg böljar långsamt, så att de skär varandra och inte ligger i rader. Här och där tornar ett moln upp sig.
    float antal=floor(6.2831853/(hog*(2.3+.5*h3(vec3(f,2.,6.))))),vag=2.3*(n3(vec3(sin(az)*(5.5-f*.45),cos(az)*(5.5-f*.45)+f*3.,tid*.012+f))-.5)+1.25*smoothstep(.56,.82,n3(vec3(sin(az)*(9.-f*.7)+f*5.,cos(az)*(9.-f*.7),f*2.+tid*.008))),b=fot+hog*(vag+kulle_(az,antal,tid*.012+f*.37,f)+.34*kulle_(az,floor(antal*2.7),tid*.02+f*.7,f+9.));
    lagg(rygg_(havfarg,(b-el)/luft_,f,az,el,n3(vec3(az*26.,el*70.,f+tid*.02))-.5),hav*smoothstep(-.0016,.0022,b-el));
  }
  if(el>-.2&&el<.5){
    if(kvar>.002){vec4 b=berg_(az,e+.03,.2,.12,3.,.0);lagg(b.rgb,b.a);}
    if(kvar>.002){vec4 b=berg_(az,e+.012,.27,.19,2.,.2);lagg(b.rgb,b.a);}
    if(kvar>.002){vec4 b=berg_(az,e,.36,.27,1.,.42);lagg(b.rgb,b.a);}
  }
  if(kvar>.002)lagg(luften_(d,az,el),1.);
  gl_FragColor=vec4(fram,1.);
  #include <colorspace_fragment>
}`,
  });
  const g = new THREE.Mesh(new THREE.SphereGeometry(160, 40, 24), m);
  g.frustumCulled = false;
  g.renderOrder = 5; // Efter allt som är tätt, så att bara det som syns målas.
  vy.fjarran.add(g);
}

/** Ett hav av moln: mjuka bullar som sakta häver sig, med norrskenets ljus uppifrån. */
const BULLAR = `
float bulle_(vec2 p){
  float h=0.;
  for(int k=0;k<2;k++){
    float s=k==0?.13:.36,a=k==0?2.7:.8;vec2 q=p*s+vec2(tid*.018,-tid*.011)*(k==0?1.:2.),i=floor(q),f=fract(q);float d=1.;
    for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 o=vec2(float(x),float(y));vec2 r=o+.2+.6*vec2(h3(vec3(i+o,1.)),h3(vec3(i+o,7.)))-f;d=min(d,dot(r,r));}
    h+=a*sqrt(max(0.,1.-d*.95));
  }
  return h;
}\n`;
/** Inne i ett moln syns inga andra moln heller. */
export const INNE = 'gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,smoothstep(0.,.8,dolj)*smoothstep(fogNear,fogFar,vFogDepth));';
const molnfarg = kallt('fjallmoln', `
float h_=clamp((vP_.y-vB)/3.2,0.,1.);
diffuseColor.rgb=mix(${glsl('#6f8fdc')},${glsl('#d9e5ff')},smoothstep(.12,.95,h_+(n3(vP_*.7)-.5)*.22));
float dr=n3(vec3(vP_.x*.05+tid*.06,tid*.04,vP_.z*.04));
diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.72,1.08,.95),smoothstep(.4,.7,dr)*.7);
glod=vec3(.03,.15,.11)*smoothstep(.4,.7,dr)*(.4+h_)+vec3(.05,.07,.14)*h_+vec3(.05,.34,.24)*krona.z*(.2+h_);`, {
  huvud: 'varying vec3 vP_;varying float vB;uniform vec3 havfarg;\n',
  horn: [`varying vec3 vP_;varying float vB;${BRUS}${BULLAR}`, `
vec2 w=(modelMatrix*vec4(position,1.)).xz;float b0=bulle_(w)*color.r;transformed.y+=b0;vB=(modelMatrix*vec4(position,1.)).y;vP_=(modelMatrix*vec4(transformed,1.)).xyz;`],
});
// Riktningen räknas om efter att bullarna har höjt ytan.
{
  const fore = molnfarg.onBeforeCompile;
  molnfarg.onBeforeCompile = (s, r) => {
    fore.call(molnfarg, s, r);
    s.uniforms.havfarg = himmel.havfarg;
    s.uniforms.dolj = himmel.dolj;
    s.uniforms.krona = himmel.krona;
    s.fragmentShader = `uniform float dolj;uniform vec4 krona;\n${s.fragmentShader}`.replace('#include <fog_fragment>', INNE).replace('#include <tonemapping_fragment>', 'gl_FragColor.rgb=mix(gl_FragColor.rgb,havfarg,smoothstep(34.,125.,length(vP_-cameraPosition))*.9);');
    s.vertexShader = s.vertexShader.replace('#include <beginnormal_vertex>', `vec2 w0=(modelMatrix*vec4(position,1.)).xz;float e0=.35;vec3 objectNormal=normalize(vec3(bulle_(w0-vec2(e0,0.))-bulle_(w0+vec2(e0,0.)),e0*2.,bulle_(w0-vec2(0.,e0))-bulle_(w0+vec2(0.,e0)))*vec3(color.r,1.,color.r));`);
  };
}
/** Molnen mellan z0 och z1 på höjden y. `hal` är bredden på en öppning i mitten vid varje z, där det syns ner. */
export function molnhav(vy: Pick<Varldsvy, 'rot' | 'bitar'>, z0: number, z1: number, y: number, hal: (z: number) => number = () => 0) {
  const X: number[] = [], Z: number[] = [], P: number[] = [], C: number[] = [], I: number[] = [];
  for (let x = 0, s = 0.8; x < 75; x += s, s = Math.min(5, s * 1.045)) X.push(x);
  const alla = [...X.slice(1).reverse().map((x) => -x), ...X];
  for (let z = z0; z > z1 - 0.01; z -= 0.8) Z.push(z);
  Z.forEach((z, j) => alla.forEach((x, i) => {
    const h = hal(z), djup = h ? Math.max(0, 1 - Math.max(0, Math.abs(x) - h) / 4) : 0;
    P.push(x, y - djup * 6 - Math.max(0, Math.abs(x) - 40) * 0.02, z);
    C.push(1 - djup, 1, 1);
    if (i && j) { const a = j * alla.length + i, b = a - 1, c = a - alla.length, d = c - 1; if (djup < 0.98) I.push(d, b, c, c, b, a); }
  }));
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)).setAttribute('normal', new THREE.Float32BufferAttribute(new Float32Array(P.length).fill(0).map((_, i) => +(i % 3 === 1)), 3)).setAttribute('color', new THREE.Float32BufferAttribute(C, 3)).setIndex(I);
  const f = new THREE.Mesh(g, molnfarg);
  f.receiveShadow = true;
  f.frustumCulled = false;
  vy.rot.add(f);
  vy.bitar.push({ g: f, z: (z0 + z1) / 2, d: z0 - z1 });
  return f;
}
