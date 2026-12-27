// Kör delarna sida vid sida, några åt gången så att datorn hinner med, och mätningen av svarstid ensam efteråt.
import { spawn } from 'node:child_process';

const DELAR = ['styrning', 'avbrott', 'reserv', 'tidig', 'dator', 'oppning', 'varld1', 'varld2', 'varld3', 'varld4', 'varld5', 'varld6', 'varld7', 'varld8', 'varld9', 'varld10', 'pek', 'platta'], SAMTIDIGT = 4;
const adress = process.argv.slice(2);
const kor = (del) => new Promise((ok) => {
  const p = spawn(process.execPath, [new URL('telefoner.mjs', import.meta.url).pathname, del, ...adress]);
  let ut = '';
  p.stdout.on('data', (d) => (ut += d));
  p.stderr.on('data', (d) => (ut += d));
  p.on('close', (kod) => (console.log(`--- ${del}\n${ut.trimEnd()}`), ok(kod)));
});
const ko = [...DELAR], koder = [];
await Promise.all(Array.from({ length: SAMTIDIGT }, async () => { for (let del; (del = ko.shift()); ) koder.push(await kor(del)); }));
koder.push(await kor('matning'));
process.exit(koder.some(Boolean) ? 1 : 0);
