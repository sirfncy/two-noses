import { describe, expect, it } from 'vitest';
import { utskrivet } from '../src/spelskarm/utskrivet';

/** Kör enkel målningskod som vanlig kod, så att svaret går att jämföra. */
const kor = (kod: string) => new Function('floor', `${kod.replace(/\bconst (int|float)\b/g, 'const').replace(/\b(float|int)\s+(?=\w+\s*[=,;])/g, 'let ').replace(/\bfloat\(/g, '(')};return s;`)(Math.floor) as number;
const SLINGOR: Record<string, string> = {
  enkel: 'float s=0.;for(int i=0;i<4;i++){s+=float(i)*2.;}',
  'utan klamrar': 'float s=1.;for(int i=0;i<3;i++)s=s*2.+float(i);',
  'till och med': 'float s=0.;for(int i=-1;i<=1;i++){s+=float(i)*float(i)+1.;}',
  nedåt: 'float s=1.;for(int k=2;k>=0;k--){s=s*3.+float(k);}',
  'i varandra': 'float s=1.;for(int y=-1;y<=1;y++)for(int x=0;x<3;x++){float q=float(x)+float(y)*2.;s=s*1.1+q;}',
  'två efter varandra': 'float s=0.;for(int i=0;i<2;i++){float a=float(i);s+=a;}for(int i=0;i<2;i++){float a=float(i)+5.;s+=a;}',
  'hoppar över': 'float s=0.;for(int i=0;i<6;i++){float a=float(i);if(a>1.5&&(a<3.5))continue;float b=a*2.;if(b>9.)continue;s=s*2.+b;}',
  'hoppar i varandra': 'float s=0.;for(int p=1;p>=0;p--)for(int i=2;i>=-2;i--){float c=float(i);if(c==float(p))continue;s=s*1.5+c+float(p);}',
  'med decimaltal': 'float s=0.;for(float k=-1.;k<=1.;k++)for(int i=0;i<2;i++){s=s*2.+k+float(i);}',
  'ett ensamt om': 'float s=0.;if(s<1.)for(int k=2;k>=0;k--)if(s<5.){s=s*2.+1.;}if(s>0.){s+=100.;}s*=2.;',
  'ett ensamt om med annars': 'float s=0.;for(int k=0;k<4;k++)if(s<2.)s+=1.;else if(s<3.){s+=10.;}else s-=3.;if(s>0.)s+=100.;',
  'med klamrar inuti': 'float s=0.;for(int i=0;i<3;i++){if(s>=0.){s+=1.;}else{s-=1.;}s+=float(i);}',
};
describe('slingorna i målningskoden skrivs ut', () => {
  for (const [namn, kod] of Object.entries(SLINGOR)) it(namn, () => {
    const ut = utskrivet(kod);
    expect(ut).not.toMatch(/\bfor\b/);
    expect(kor(ut)).toBeCloseTo(kor(kod), 10);
  });
  it('kommentarer med parenteser stör inte', () => {
    const ut = utskrivet('float s=0.;// en ) lös\nfor(int i=0;i<2;i++){ /* och en } till */ s+=1.;// slut }\n}');
    expect(kor(ut)).toBe(2);
  });
  it('det som inte går att skriva ut lämnas som det är', () => {
    for (const kod of ['for(int i=0;i<MANGA;i++){s+=1.;}', 'for(int i=0;i<4;i++){if(s>2.)break;s+=1.;}', 'for(int i=0;i<900;i++){s+=1.;}', 'while(s<4.){s+=1.;}']) expect(utskrivet(kod)).toBe(kod);
  });
  it('rader som börjar med # står kvar på egna rader', () => {
    expect(utskrivet('for(int i=0;i<2;i++){\n#ifdef A\ns+=1.;\n#endif\n}')).toMatch(/\n#ifdef A\ns\+=1\.;\n#endif\n/);
  });
});
