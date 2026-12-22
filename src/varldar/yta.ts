import { INST } from '../installningar';
import { tomBana } from '../regler/bana';

/** Den platta ytan från etapp 1. Används av tester och för att prova telefonerna: lägg till ?bana=yta. */
const { bredd, djup } = INST.yta;
export const yta = tomBana({
  id: 'yta', namn: 'Ytan', nr: '', bredd, zMin: -djup / 2, zMax: djup / 2,
  block: [{ x: 0, topp: 0, z: 0, b: bredd + 2, h: 1, d: djup + 2, typ: 'osynlig' }],
});
