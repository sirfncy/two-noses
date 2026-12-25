import { expect, test } from 'vitest';
import { Lugnet } from '../src/regler/samspel';

/** Det som bara händer när människor spelar i Öknen: sena tryck, och en som missar gång på gång. */
test('den som missar varannan gång får också hjälp till slut', () => {
  const l = new Lugnet();
  for (let n = 0; n < 5; n++) l.miss(), l.traff();
  expect(l.hjalper).toBe(true);
  // Men den som träffar några gånger i rad klarar sig själv igen.
  for (let n = 0; n < 8; n++) l.traff();
  expect(l.hjalper).toBe(false);
});
