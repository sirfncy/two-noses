import { afterEach, expect, test, vi } from 'vitest';
import { tryggt } from '../src/spelskarm/tryggt';

afterEach(() => void vi.restoreAllMocks());

test('i det färdiga spelet ritas resten även om en del går sönder, och felet sägs en enda gång', () => {
  const sagt = vi.spyOn(console, 'error').mockImplementation(() => {}), trasig = {}, ritat: number[] = [];
  for (let n = 0; n < 3; n++) {
    tryggt(trasig, () => { throw new Error('trasig'); }, true);
    ritat.push(tryggt({}, () => n, true)!);
  }
  expect(ritat).toEqual([0, 1, 2]);
  expect(sagt).toHaveBeenCalledTimes(1);
});

test('i proven stoppar felet som vanligt', () => {
  expect(() => tryggt({}, () => { throw new Error('trasig'); })).toThrow('trasig');
});
