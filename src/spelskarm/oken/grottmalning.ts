import * as THREE from 'three';
import { slump } from '../former';

/**
 * Grottmålningarna: tre bilder i två lägen var, ritade som en enda liten karta. Rött är rödockra, grönt är sot och blått är krita, och färgerna läggs på i skuggaren.
 * Den första är hundarnas tidigare äventyr. De andra berättar vad som väntar: karavanen, och pyramiden med ormen och mattan som flyger.
 */
type C = CanvasRenderingContext2D;
type P2 = [number, number];
const B = 640, H = 280, OCKRA = '#f00', SOT = '#0f0', KRITA = '#00f';
/** En sluten mjuk form genom punkterna. */
function klump(c: C, p: P2[], f: string) {
  c.fillStyle = f;
  c.beginPath();
  const m = (a: P2, b: P2): P2 => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], n = p.length;
  c.moveTo(...m(p[n - 1], p[0]));
  p.forEach((q, i) => c.quadraticCurveTo(...q, ...m(q, p[(i + 1) % n])));
  c.fill();
}
/** Ett drag med fingret: tjockast i början. */
function drag(c: C, p: P2[], f: string, b0: number, b1 = b0) {
  c.fillStyle = f;
  for (let i = 0; i < p.length - 1; i++) for (let k = 0; k <= 12; k++) {
    const u = k / 12, a = (i + u) / (p.length - 1), r = (b0 + (b1 - b0) * a) / 2;
    c.beginPath();
    c.arc(p[i][0] + (p[i + 1][0] - p[i][0]) * u, p[i][1] + (p[i + 1][1] - p[i][1]) * u, r, 0, 7);
    c.fill();
  }
}
const prick = (c: C, x: number, y: number, r: number, f: string) => { c.fillStyle = f; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); };
/** En hund på språng, åt höger. `u` är vart benen är på väg: -1 eller 1. */
function hund(c: C, x: number, y: number, s: number, stor: boolean, u: number, f = OCKRA) {
  c.save();
  c.translate(x, y - (u > 0 ? 3 : 0));
  c.scale(s, s);
  const l = stor ? 40 : 24, k = u * (stor ? 15 : 12);
  klump(c, stor ? [[-52, -44], [-40, -62], [0, -60], [30, -64], [44, -56], [40, -38], [10, -34], [-30, -36]] : [[-42, -30], [-34, -46], [0, -46], [26, -48], [36, -40], [30, -26], [4, -22], [-28, -24]], f);
  klump(c, stor ? [[28, -58], [36, -88], [54, -94], [66, -84], [88, -78], [86, -68], [62, -66], [48, -46]] : [[20, -40], [28, -66], [46, -72], [58, -62], [76, -56], [74, -48], [54, -46], [40, -30]], f);
  for (const [bx, r] of [[stor ? 32 : 24, 1], [stor ? 20 : 14, -1], [stor ? -34 : -26, -1], [stor ? -46 : -36, 1]] as const) drag(c, [[bx, stor ? -42 : -28], [bx + r * k * 0.5, -l * 0.5], [bx + r * k, 0]], f, 11, 6);
  drag(c, [[stor ? -50 : -40, stor ? -54 : -40], [stor ? -70 : -56, (stor ? -66 : -50) - u * 5], [stor ? -80 : -64, (stor ? -90 : -70) + u * 4]], f, 8, 4);
  if (stor) drag(c, [[46, -90], [38, -106], [52, -100 + u * 2]], f, 9, 4);
  else klump(c, [[34, -70], [24, -62], [22, -44 + u * 4], [32, -42 + u * 4], [40, -58]], SOT);
  prick(c, stor ? 60 : 50, stor ? -82 : -60, 3.4, KRITA);
  c.restore();
}
function kamel(c: C, x: number, y: number, s: number, u: number, f = OCKRA) {
  c.save(); c.translate(x, y - (u > 0 ? 2 : 0)); c.scale(s, s);
  klump(c, [[-46, -56], [-30, -70], [-10, -76], [4, -104], [20, -76], [36, -64], [42, -50], [20, -42], [-24, -42]], f);
  drag(c, [[34, -56], [54, -52], [62, -76], [60, -100]], f, 17, 10);
  klump(c, [[52, -108], [64, -112], [86, -100], [84, -92], [62, -94]], f);
  for (const [bx, r] of [[30, 1], [18, -1], [-28, -1], [-40, 1]] as const) drag(c, [[bx, -46], [bx + r * u * 6, -22], [bx + r * u * 11, 0]], f, 10, 6);
  drag(c, [[-46, -56], [-54, -40], [-50 + u * 4, -28]], f, 5, 4);
  c.restore();
}
/** Solen: en ring med korta strålar. */
function sol(c: C, x: number, y: number, r: number, u: number) {
  prick(c, x, y, r, KRITA);
  for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.283 + u * 0.12; drag(c, [[x + Math.cos(a) * r * 1.35, y + Math.sin(a) * r * 1.35], [x + Math.cos(a) * r * (i % 2 ? 1.75 : 2), y + Math.sin(a) * r * (i % 2 ? 1.75 : 2)]], KRITA, 6, 4); }
}
/** Ett tassavtryck, som när någon har doppat tassen i krita. */
function tass(c: C, x: number, y: number, s: number, v: number, f = KRITA) {
  c.save(); c.translate(x, y); c.rotate(v); c.scale(s, s);
  klump(c, [[-11, 8], [-10, -3], [0, -8], [10, -3], [11, 8], [0, 11]], f);
  for (const [a, b] of [[-14, -11], [-5, -19], [5, -19], [14, -11]]) prick(c, a, b, 5, f);
  c.restore();
}
function bilden(c: C, n: number, u: number) {
  const mark = (y: number) => drag(c, Array.from({ length: 13 }, (_, i): P2 => [18 + i * 50, y + Math.sin(i * 1.3) * 3]), SOT, 4, 4);
  if (n === 0) {
    // Deras tidigare äventyr på rad: snigeln, traktorn, ugglan, ubåten, kexgubben, släden och raketen.
    const y = 214;
    klump(c, [[18, y], [30, y - 14], [84, y - 12], [100, y - 34], [112, y - 34], [110, y - 6], [94, y]], KRITA);
    prick(c, 60, y - 34, 29, OCKRA); drag(c, Array.from({ length: 16 }, (_, i): P2 => [60 + Math.cos(i * 0.72) * (23 - i * 1.4), y - 34 + Math.sin(i * 0.72) * (23 - i * 1.4)]), SOT, 4, 3); hund(c, 58, y - 60, 0.4, false, u);
    klump(c, [[128, y - 14], [128, y - 36], [150, y - 40], [152, y - 64], [184, y - 64], [188, y - 14]], OCKRA); prick(c, 176, y - 18, 20, SOT); prick(c, 176, y - 18, 8, KRITA); prick(c, 138, y - 11, 11, SOT); drag(c, [[140, y - 38], [140, y - 58]], SOT, 5, 5); prick(c, 138 - u * 4, y - 72, 7, KRITA); prick(c, 130 + u * 3, y - 88, 9, KRITA);
    klump(c, [[214, y - 70], [222, y - 96], [230, y - 88], [246, y - 88], [254, y - 96], [262, y - 70], [258, y - 24], [238, y - 12], [218, y - 24]], SOT); for (const k of [-1, 1]) { prick(c, 238 + k * 11, y - 72, 11, KRITA); prick(c, 238 + k * 11 + u * 2, y - 72, 5, OCKRA); klump(c, [[238 + k * 22, y - 62], [238 + k * (40 + u * 5), y - 46 - u * 10], [238 + k * 24, y - 24]], SOT); } klump(c, [[234, y - 62], [242, y - 62], [238, y - 52]], OCKRA); drag(c, [[208, y - 8], [268, y - 8]], OCKRA, 6, 6);
    klump(c, [[284, y - 30], [298, y - 52], [340, y - 54], [362, y - 34], [348, y - 14], [298, y - 12]], OCKRA); prick(c, 336, y - 34, 10, KRITA); prick(c, 312, y - 33, 7, KRITA); drag(c, [[318, y - 52], [318, y - 72], [332, y - 72]], OCKRA, 7, 7); drag(c, [[284, y - 32], [272, y - 32 - u * 14]], SOT, 9, 7); drag(c, Array.from({ length: 9 }, (_, i): P2 => [276 + i * 12, y - 78 + Math.sin(i * 1.5 + u) * 4]), KRITA, 4, 4); for (const [x, h] of [[366, 62], [372, 84], [362, 100]]) prick(c, x, y - h + u * 3, 5, KRITA);
    prick(c, 414, y - 74, 15, OCKRA); klump(c, [[402, y - 58], [426, y - 58], [430, y - 24], [398, y - 24]], OCKRA); drag(c, [[404, y - 50], [384, y - 58 - u * 9]], OCKRA, 11, 10); drag(c, [[424, y - 50], [444, y - 58 + u * 9]], OCKRA, 11, 10); drag(c, [[406, y - 28], [402 - u * 3, y - 4]], OCKRA, 12, 11); drag(c, [[422, y - 28], [426 + u * 3, y - 4]], OCKRA, 12, 11); for (const h of [48, 36]) prick(c, 414, y - h, 4, KRITA); prick(c, 409, y - 77, 2.6, KRITA); prick(c, 419, y - 77, 2.6, KRITA); drag(c, [[408, y - 68], [414, y - 65], [420, y - 68]], KRITA, 3, 3);
    klump(c, [[456, y - 6], [496, y - 82], [536, y - 6]], KRITA); klump(c, [[482, y - 56], [496, y - 82], [511, y - 54], [498, y - 48]], SOT); drag(c, [[466, y - 2], [520, y + 8]], OCKRA, 7, 7); hund(c, 492, y + 2, 0.36, true, u); hund(c, 512, y + 6, 0.34, false, -u);
    klump(c, [[566, y - 16], [562, y - 58], [580, y - 98], [598, y - 58], [594, y - 16]], OCKRA); prick(c, 580, y - 58, 9, KRITA); klump(c, [[564, y - 36], [548, y - 8], [566, y - 16]], SOT); klump(c, [[596, y - 36], [612, y - 8], [594, y - 16]], SOT); klump(c, [[570, y - 14], [576, y + 10 + u * 6], [580, y + 2], [586, y + 12 - u * 5], [592, y - 14]], KRITA);
    prick(c, 604, y - 150, 24, KRITA); prick(c, 598, y - 156, 5, SOT); prick(c, 611, y - 144, 4, SOT); for (const [x, h] of [[548, 140], [572, 170], [520, 116], [440, 150], [330, 140], [180, 150], [90, 140]]) prick(c, x, y - h, 3.4, KRITA);
    tass(c, 30, y - 120, 1.05, -0.3); tass(c, 130, y - 128, 0.75, 0.2); tass(c, 250, y - 134, 1.05, 0.1); tass(c, 392, y - 128, 0.75, -0.2);
    mark(y + 14);
  } else if (n === 1) {
    for (const [i, [x, s]] of ([[500, 1.24], [350, 1.04], [222, 0.86], [116, 0.62]] as const).entries()) kamel(c, x, 236, s, i % 2 ? u : -u);
    hund(c, 356, 134, 0.62, false, u); sol(c, 96, 74, 25, u);
    mark(246);
    for (const x of [30, 58]) tass(c, x, 214, 0.8, 0.1);
  } else {
    // Pyramiden, med ormen runt foten och mattan på väg ut ur toppen.
    c.fillStyle = OCKRA; c.beginPath(); c.moveTo(150, 240); c.lineTo(330, 58); c.lineTo(510, 240); c.fill();
    for (let i = 1; i < 5; i++) drag(c, [[330 - i * 36 + 6, 58 + i * 36], [330 + i * 36 - 6, 58 + i * 36]], SOT, 4, 4);
    klump(c, [[304, 240], [308, 206], [330, 194], [352, 206], [356, 240]], SOT);
    drag(c, Array.from({ length: 25 }, (_, i): P2 => [28 + i * 13, 232 - Math.abs(Math.sin(i * 0.52 + u * 0.3)) * 40 - i * 0.6]), KRITA, 15, 9);
    prick(c, 24, 226, 13, KRITA); prick(c, 20, 222, 3, SOT);
    drag(c, Array.from({ length: 9 }, (_, i): P2 => [452 + i * 14, 74 + Math.sin(i * 0.9 + u) * 6 - i * 2]), KRITA, 8, 8);
    hund(c, 486, 70, 0.42, true, u); hund(c, 538, 62, 0.42, false, -u);
    drag(c, [[346, 48], [382, 40], [420, 64]], KRITA, 3, 3);
    for (const [x, y] of [[90, 60], [150, 34], [210, 70], [588, 40], [606, 110], [560, 150]]) for (let k = 0; k < 4; k++) { const a = (k / 4) * 3.1416; drag(c, [[x - Math.cos(a) * 9, y - Math.sin(a) * 9], [x + Math.cos(a) * 9, y + Math.sin(a) * 9]], KRITA, 3.4, 3.4); }
    mark(246);
  }
}
let klar: THREE.Texture | null = null;
/** Kartan med alla bilder: raderna är bilderna, och de två kolumnerna är de två lägena. */
export function grottmalning(): THREE.Texture {
  if (klar) return klar;
  // I testerna finns ingen skärm att måla på.
  if (typeof document === 'undefined') return (klar = new THREE.Texture());
  const d = document.createElement('canvas'), c = d.getContext('2d')!;
  [d.width, d.height] = [B * 2, H * 3];
  c.fillStyle = '#000';
  c.fillRect(0, 0, d.width, d.height);
  c.globalCompositeOperation = 'lighter';
  for (let n = 0; n < 3; n++) for (const u of [-1, 1]) {
    c.save();
    c.beginPath();
    c.translate(u > 0 ? B : 0, (2 - n) * H);
    c.rect(2, 2, B - 4, H - 4);
    c.clip();
    bilden(c, n, u);
    // Stänk av färg.
    for (let i = 0; i < 26; i++) prick(c, slump(i, n * 7) * B, slump(i, n * 7 + 3) * H, 1 + slump(i, 5) * 2.4, i % 3 ? OCKRA : KRITA);
    c.restore();
  }
  // Hela bilden suddas på en gång. Ett sudd för varje drag tog flera sekunder.
  const mjuk = document.createElement('canvas'), m = mjuk.getContext('2d')!;
  [mjuk.width, mjuk.height] = [d.width, d.height];
  m.filter = 'blur(1.6px)';
  m.drawImage(d, 0, 0);
  klar = new THREE.CanvasTexture(mjuk);
  klar.colorSpace = THREE.NoColorSpace;
  klar.generateMipmaps = false;
  klar.minFilter = klar.magFilter = THREE.LinearFilter;
  // Bilden finns kvar när en värld är slut, så att den inte behöver ritas om. Då lämnas bara kopian på grafikkortet tillbaka.
  return klar;
}
