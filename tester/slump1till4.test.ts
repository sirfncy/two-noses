import { KAPITEL } from '../src/varldar';
import { egnaHopp, kaos } from './slump';

for (const b of KAPITEL.slice(0, 4)) kaos(b.id, [1]), egnaHopp(b.id, [null]);
