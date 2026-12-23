/** Där texten som börjar vid `fran` tar slut: hela blocket, hela slingan eller satsen fram till sitt semikolon. */
function slutet(kod: string, fran: number): number {
  let i = fran;
  while (/\s/.test(kod[i])) i++;
  if (kod[i] === '{') return parat(kod, i) + 1;
  const ord = /^(for|if|while)\s*\(/.exec(kod.slice(i, i + 12))?.[1];
  if (ord) {
    const efter = slutet(kod, parat(kod, kod.indexOf('(', i)) + 1), annars = ord === 'if' ? /^\s*else\b/.exec(kod.slice(efter)) : null;
    return annars ? slutet(kod, efter + annars[0].length) : efter;
  }
  for (let djup = 0; i < kod.length; i++) {
    if ('({['.includes(kod[i])) djup++;
    else if (')}]'.includes(kod[i])) djup--;
    else if (kod[i] === ';' && !djup) return i + 1;
  }
  return -1;
}
/** Parentesen som stänger den på plats `i`. */
function parat(kod: string, i: number): number {
  for (let djup = 0; i < kod.length; i++) {
    if ('({['.includes(kod[i])) djup++;
    else if (')}]'.includes(kod[i]) && !--djup) return i;
  }
  return -1;
}
/** `if(a)continue; resten` blir `if(!(a)){ resten }`, för utan slinga finns inget nästa varv att gå till. Svaret är null när det inte går. */
function utanHopp(kropp: string): string | null {
  let ut = kropp, slut = '';
  for (let i = 0, djup = 0; i < ut.length; i++) {
    if (ut[i] === '{') djup++;
    else if (ut[i] === '}') djup--;
    else if (!djup && /^\bif\s*\(/.test(ut.slice(i, i + 8)) && !/\w/.test(ut[i - 1] ?? ' ')) {
      const a = ut.indexOf('(', i), b = parat(ut, a), hopp = /^\s*continue\s*;/.exec(ut.slice(b + 1));
      if (!hopp) continue;
      ut = `${ut.slice(0, i)}if(!${ut.slice(a, b + 1)}){${ut.slice(b + 1 + hopp[0].length)}`;
      slut += '}';
      i = ut.indexOf('{', a);
    }
  }
  return /\b(continue|break)\b/.test(ut) ? null : ut + slut;
}

/** Så många varv får en slinga ha för att skrivas ut. Annars blir koden för lång. */
const MEST = 32;
/**
 * Skriver ut slingorna i målningskoden varv för varv: `for(int i=0;i<3;i++){…}` blir tre block efter varandra. Bilden blir exakt densamma, men i en slinga
 * lägger webbläsaren ett minnesskriv i varje varv på Apples grafikkort, och då kan en enda yta kosta mer än allt annat i bilden tillsammans.
 */
export function utskrivet(kod: string): string {
  let ut = kod.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/\/\/[^\n]*/g, ''), sok = 0;
  const slinga = /\bfor\s*\(\s*(int|float)\s+(\w+)\s*=\s*(-?\d+)\.?0*\s*;\s*\2\s*(<=|>=|<|>)\s*(-?\d+)\.?0*\s*;\s*(?:\2\s*(\+\+|--)|(\+\+|--)\s*\2)\s*\)/g;
  for (let m; (slinga.lastIndex = sok), (m = slinga.exec(ut)); ) {
    const [hel, sort, namn, a, jamfor, b, efter, fore] = m, steg = (efter ?? fore) === '++' ? 1 : -1, till = +b + (jamfor === '<=' ? 1 : jamfor === '>=' ? -1 : 0), antal = (till - +a) * steg, borjar = m.index + hel.length, slut = slutet(ut, borjar);
    // Slingorna inuti skrivs ut först.
    const inre = slut < 0 ? '' : ut.slice(borjar, slut).trim(), kropp = antal > 0 && antal <= MEST && inre ? utanHopp(utskrivet(inre[0] === '{' ? inre.slice(1, -1) : inre)) : null;
    if (kropp === null) { sok = borjar; continue; }
    const varv = Array.from({ length: antal }, (_, i) => `{const ${sort} ${namn}=${+a + i * steg}${sort === 'float' ? '.' : ''};${kropp}\n}`).join('\n');
    if (varv.length > 60000) { sok = borjar; continue; }
    ut = `${ut.slice(0, m.index)}{${varv}}${ut.slice(slut)}`;
    sok = m.index + varv.length + 2;
  }
  return ut;
}

/** Låter all målningskod gå genom `utskrivet` på vägen till grafikkortet. */
export function utanSlingor(gl: WebGLRenderingContext | WebGL2RenderingContext) {
  const lagg = gl.shaderSource.bind(gl);
  gl.shaderSource = (skuggare, kod) => lagg(skuggare, utskrivet(kod));
}
