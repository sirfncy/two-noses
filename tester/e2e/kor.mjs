// Kör delarna sida vid sida och mätningen av svarstid ensam efteråt.
import { spawn } from 'node:child_process';

const adress = process.argv.slice(2);
const kor = (del) => new Promise((ok) => {
  const p = spawn(process.execPath, [new URL('telefoner.mjs', import.meta.url).pathname, del, ...adress]);
  let ut = '';
  p.stdout.on('data', (d) => (ut += d));
  p.stderr.on('data', (d) => (ut += d));
  p.on('close', (kod) => (console.log(`--- ${del}\n${ut.trimEnd()}`), ok(kod)));
});
const koder = [...(await Promise.all(['styrning', 'avbrott', 'reserv', 'tidig', 'dator'].map(kor))), ...(await Promise.all(['oppning', 'varld1', 'varld2', 'varld6'].map(kor))), await kor('matning')];
process.exit(koder.some(Boolean) ? 1 : 0);
