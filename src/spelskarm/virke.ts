import type * as THREE from 'three';
import { brus } from '../karaktarer/pals';
import { ror } from './former';

type G = THREE.BufferGeometry;
/** Skeppsvirke som har legat länge i havet: ådrigt, blekt upptill och grönt nedtill. */
export const TRA = (x: number, y: number, z: number) => { const v = brus(x * 6, y * 1.2, z * 6), a = brus(x * 14, y * 2.2, z * 14); return a > 0.68 ? '#5f3d26' : v > 0.58 ? '#b57a48' : v < 0.34 ? '#7a5236' : '#94613c'; };
export const MASSING = '#ffc933', MORKMASSING = '#e0901f';
/** En rund bjälke mellan två punkter. */
export const bjalke = (a: [number, number, number], b: [number, number, number], r: number, farg: typeof TRA | string = TRA): G => ror([a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], b], r, farg, 6, 9);
