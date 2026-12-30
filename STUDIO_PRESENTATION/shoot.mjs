// Browser check with headless Edge/Chrome (no npm packages):   node shoot.mjs [outDir]
// For each level it opens the live studio and the presentation studio, walks every tab and step, moves the same
// sliders in both, and fails if any output or step value differs. Screenshots are taken at projector size.
// NIGHT=1 runs it with the device in the dark theme (the night sky), NO3D=1 with 3D switched off.
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync, existsSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, join } from 'node:path';
import { tmpdir } from 'node:os';
import { outFile } from './build.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const outDir = process.argv[2] ?? join(tmpdir(), 'mpob-presentation-shots');
mkdirSync(outDir, { recursive: true });
const browser = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Google/Chrome/Application/chrome.exe', '/usr/bin/google-chrome', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find(existsSync);
const port = 9333 + Math.floor(Math.random() * 400);
const proc = spawn(browser, ['--headless=new', `--remote-debugging-port=${port}`, '--no-first-run', ...(process.env.NO3D ? ['--disable-3d-apis'] : ['--use-angle=d3d11', '--ignore-gpu-blocklist']), `--user-data-dir=${join(tmpdir(), `mpob-cdp-${port}`)}`, 'about:blank'], { stdio: 'ignore' });
const sleep = ms => new Promise(r => setTimeout(r, ms));
let targets;
for (let i = 0; i < 60 && !targets?.some(t => t.type === 'page'); i++) { try { targets = await (await fetch(`http://127.0.0.1:${port}/json`)).json(); } catch {} await sleep(200); }
const ws = new WebSocket(targets.find(t => t.type === 'page').webSocketDebuggerUrl);
await new Promise(r => ws.addEventListener('open', r));
let id = 0; const pending = new Map(); const problems = []; let where = '';
ws.addEventListener('message', ({ data }) => {
  const msg = JSON.parse(data);
  if (msg.id && pending.has(msg.id)) { pending.get(msg.id)(msg); pending.delete(msg.id); }
  if (msg.method === 'Runtime.exceptionThrown') problems.push(`${where}: ${msg.params.exceptionDetails.exception?.description ?? msg.params.exceptionDetails.text}`);
  if (msg.method === 'Runtime.consoleAPICalled' && msg.params.type === 'error') problems.push(`${where}: ${msg.params.args.map(a => a.value ?? a.description).join(' ')}`);
});
const send = (method, params = {}) => new Promise(r => { const n = ++id; pending.set(n, r); ws.send(JSON.stringify({ id: n, method, params })); });
const run = async expr => { const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); if (r.result?.exceptionDetails) problems.push(`${where}: ${r.result.exceptionDetails.exception?.description ?? expr}`); return r.result?.result?.value; };
const size = (width, height) => send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: width < 600 });
async function shot(name, full = true) {
  const [w, h] = await run('[innerWidth, document.documentElement.scrollHeight]');
  if (full && h > 768) await size(w, Math.min(h, 4000));
  await sleep(120);
  const { result } = await send('Page.captureScreenshot', { format: 'png' });
  writeFileSync(join(outDir, `${name}.png`), Buffer.from(result.data, 'base64'));
  if (full && h > 768) await size(w, 768);
}
await send('Runtime.enable'); await send('Page.enable');
await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: process.env.NIGHT ? 'dark' : 'light' }] });

// Everything a reader can see as a result on the current step, and every control. Detail cards exist only in the
// live studio, so they are neither read nor touched.
const SHOWN = `((sel) => [...document.querySelectorAll(sel)].filter(e => !e.closest('.dstack')))`;
const READ = `(() => { const q = ${SHOWN}; const t = e => e.textContent.replace(/\\s+/g, ' ').trim();
  return q('.stage:not(.is-leaving) [data-out], #page [data-chip]').map(t).join(' | ') + ' # ' + q('.stage:not(.is-leaving) .stage-body table, .stage:not(.is-leaving) .stage-body svg text').map(t).join(' | '); })()`;
// Moves every slider on the step to a fixed point of its range and picks the second option of each choice.
const MOVE = `(() => { const q = ${SHOWN}; const live = sel => q('.stage:not(.is-leaving) ' + sel);
  for (let k = 0; live('[data-range]')[k]; k++) { const el = live('[data-range]')[k]; el.value = String(Number(el.min) + (Number(el.max) - Number(el.min)) * 0.37); el.dispatchEvent(new Event('input', { bubbles: true })); }
  for (const key of [...new Set(live('[data-set]').map(b => b.dataset.set))]) live('[data-set="' + key + '"]')[1]?.click();
  return true; })()`;

async function walk(file, label, pictures) {
  where = label;
  await size(1366, 768);
  await send('Page.navigate', { url: pathToFileURL(file).href });
  await sleep(600);
  await run(`localStorage.clear(); history.replaceState(null, '', location.pathname); true`);
  await send('Page.reload');
  for (let i = 0; i < 100 && !(await run("typeof S !== 'undefined' && document.readyState === 'complete'")); i++) await sleep(100);
  await sleep(500);
  if (pictures) await shot(`${label}-home`);
  const tabs = await run(`TABS.filter(t => !t.home).map(t => [t.id, t.steps.length])`);
  const seen = {};
  for (const [tab, n] of tabs) {
    console.error(`${label} ${tab}`); // progress: the whole run takes several minutes
    await run(`goTab('${tab}', { instant: true, step: 0 }); true`); await sleep(450);
    for (let i = 0; i < n; i++) {
      where = `${label} ${tab} step ${i + 1}`;
      await run(`goStep(${i}, { instant: true }); true`); await sleep(500);
      seen[`${tab}-${i + 1}`] = await run(READ);
      if (pictures) {
        await shot(`${label}-${tab}-${i + 1}`);
        // The labels on the 3D plant must be there, and must read the same as the panel.
        const labels = await run(`(() => { const q = [...document.querySelectorAll('#hud .tag3d')]; const off = q.flatMap(t => [...t.querySelectorAll('[data-out]')]).filter(b => { const p = document.querySelector('#page .stage:not(.is-leaving) [data-out="' + b.dataset.out + '"]'); return p && p.textContent !== b.textContent; }).map(b => b.dataset.out + ': ' + b.textContent);
          return { n: q.length, off, bad: q.map(t => t.textContent).filter(t => /NaN|undefined|null/.test(t)), no3d: document.documentElement.classList.contains('no3d') }; })()`);
        if (!labels.no3d && (!labels.n || labels.off.length || labels.bad.length)) problems.push(`${where}: 3D labels wrong: ${JSON.stringify(labels)}`);
        const wide = await run(`document.documentElement.scrollWidth - innerWidth`);
        if (wide > 2) problems.push(`${where}: page is ${wide}px wider than the screen`);
      }
    }
  }
  for (const [tab, n] of tabs) {
    await run(`goTab('${tab}', { instant: true, step: 0 }); true`); await sleep(450);
    for (let i = 0; i < n; i++) {
      where = `${label} ${tab} step ${i + 1} (moved)`;
      await run(`goStep(${i}, { instant: true }); true`); await sleep(350);
      await run(MOVE); await sleep(350);
      seen[`${tab}-${i + 1}-moved`] = await run(READ);
    }
  }
  return seen;
}

let compared = 0;
try {
  for (const level of ['user', 'developer']) {
    const live = await walk(join(here, `../MPOB_Mandate_Decision_Studio_${level}_level.html`), `live-${level}`, false);
    const show = await walk(outFile(level), level, true);
    for (const key of Object.keys(live)) {
      compared++;
      if (live[key] !== show[key]) problems.push(`${level} ${key}: values differ\n   live:         ${live[key]?.slice(0, 300)}\n   presentation: ${show[key]?.slice(0, 300)}`);
    }
  }
} finally { ws.close(); proc.kill(); }
console.log(problems.length ? `FAIL\n${problems.join('\n')}` : `PASS: ${compared} screens read the same in the live and presentation studios, no errors. Shots: ${outDir}`);
process.exitCode = problems.length ? 1 : 0;
