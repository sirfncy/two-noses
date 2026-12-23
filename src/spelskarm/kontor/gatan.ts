import { glsl } from '../former';

/**
 * Marken i staden, som en funktion av x och z: trottoarernas plattor, gatorna i ett rutnät om 66 gånger 64 meter, övergångsstället mitt för entrén och gräset mellan husen.
 * Både trottoaren i spelet och hela staden från ovan läser den, så att ingen skarv syns.
 */
export const GATA = { x: 1.2, z: 17.7, halv: 6.8, tvar: 4.2, dx: 66, dz: 64 } as const;
const { x, z, halv, tvar, dx, dz } = GATA, f = (v: number) => v.toFixed(2);
export const STADSMARK = `
vec3 plattor(vec2 p){
  // Stora mjuka plattor i förband.
  vec2 q=p*vec2(.42,.42);q.x+=.5*mod(floor(q.y),2.);vec2 c=floor(q),e=abs(fract(q)-.5);float n=h3(vec3(c,1.));
  vec3 f=mix(${glsl('#d3d2d6')},${glsl('#ebe5da')},n);f=mix(f,${glsl('#c3cbd8')},step(.82,h3(vec3(c,7.)))*.8);
  float e2=length(max(e-.40,0.))-.045;return mix(f,${glsl('#a7a3b2')},smoothstep(-.012,.02,e2+.02*(n3(vec3(p*2.2,1.))-.5)));
}
vec3 stadsmark(vec2 p){
  float X=p.x-${f(x)},cx=abs(mod(X+${f(dx / 2)},${f(dx)})-${f(dx / 2)}),cz=abs(mod(p.y-${f(z)}+${f(dz / 2)},${f(dz)})-${f(dz / 2)});
  // Trädgårdarna mellan husen, med en grusgång här och där.
  vec3 g=mix(${glsl('#a5cf7f')},${glsl('#8dbd6c')},smoothstep(.44,.58,n3(vec3(p*.12,5.))));g=mix(g,${glsl('#bfdd93')},smoothstep(.62,.7,n3(vec3(p*.33,1.)))*.7);
  g=mix(g,${glsl('#e9dcb8')},1.-smoothstep(.9,1.1,abs(p.x-sin(p.y*.2)*2.-floor(p.x/22.)*22.-11.)));
  // Hörnen i korsningarna är runda.
  float a=cx-${f(tvar)},b=cz-${f(halv)},k=3.4,h=max(k-abs(a-b),0.)/k,gata=min(a,b)-h*h*k*.25,gang=min(a-2.6,b-6.4),kant=.12*(n3(vec3(p*1.3,3.))-.5);
  vec3 f=mix(plattor(p),g,smoothstep(-.06,.06,gang+kant));
  float ton=n3(vec3(p*.22,8.))*.6+n3(vec3(p*1.7,2.))*.4;
  vec3 asf=mix(${glsl('#8b90ab')},${glsl('#9ca1b9')},smoothstep(.3,.7,ton));
  // Mittlinjen, streckad, och övergångsstället.
  float korsar=step(${f(tvar + 5.5)},cx),korsar2=step(${f(halv + 5.5)},cz);
  float vit=(1.-smoothstep(.11,.17,cz))*smoothstep(.42,.45,abs(fract(p.x/6.)-.5)*2.)*korsar+(1.-smoothstep(.11,.17,cx))*smoothstep(.42,.45,abs(fract(p.y/6.)-.5)*2.)*korsar2;
  vit+=(1.-smoothstep(3.05,3.15,cx))*(1.-smoothstep(5.75,5.85,cz))*smoothstep(-.02,.02,.24-abs(fract((p.y-${f(z)})/1.62)-.5));
  asf=mix(asf,${glsl('#fbf7ee')},clamp(vit,0.,1.)*(.86+.2*ton));
  f=mix(asf,f,smoothstep(-.04,.04,gata+kant*.5));
  return mix(f,${glsl('#f3efe9')},(1.-smoothstep(.16,.24,abs(gata-.2)))*.9);
}
`;
