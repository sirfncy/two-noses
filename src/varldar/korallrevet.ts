import { tomBana, type Bana } from '../regler/bana';
import { HAVET } from '../regler/havet';
import { fynd, hylla, mark } from './delar';

export const korallrevet: Bana = tomBana({
  id: 'korallrevet', nr: 'Kapitel 4', namn: 'Korallrevet', bredd: 28, zMin: -80, zMax: 6, start: [0, 0, 0], miljo: 'hav',
  scener: ['Dyket'], nasta: { nr: 'Kapitel 5', namn: 'Godisfabriken' }, vissling: 2.5, sak: { x: 0, z: -74, typ: 'paraply' },
  block: [mark(6, -80), hylla(0, -16, 2.2, 28, 3), hylla(-4, -28, 4.2, 6, 5), hylla(7, -40, 7.5, 14, 2)],
  skalar: [{ x: 0, y: 0, z: 0, scen: 0 }],
  moment: fynd('paraply', 0, -74),
  egna: HAVET,
});
