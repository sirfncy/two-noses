import { echo } from './echo';
import { kada } from './kada';
import type { Karaktar } from './typ';

export type { Karaktar } from './typ';
/** De två valda karaktärerna, i platsordning. */
export const HUNDAR: [Karaktar, Karaktar] = [echo, kada];
