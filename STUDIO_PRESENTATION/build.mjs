// Builds the two presentation studios into 09_REPORT WRITING:   node build.mjs
// Same app.js, model.js, saved results and (Developer level) number card as the live studios, with a new look: the study
// drawn as a 3D biodiesel plant (world.js), a Home show (hero.js) and the hooks that join them to the app (present.js).
// Build the live studios first (they write data/*.json). Libraries: node make-libs.mjs.
import { readFileSync, writeFileSync, copyFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { dirname, join, relative } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const read = path => readFileSync(join(here, path), 'utf8');
export const OUT_DIR = join(here, '../../../09_REPORT WRITING');
export const outFile = level => join(OUT_DIR, `MPOB_Mandate_Decision_Studio_${level}_level_presentation.html`);

// Every replacement must hit exactly once, so a change in a studio template stops the build instead of passing silently.
function swap(text, find, put) {
  const hits = typeof find === 'string' ? text.split(find).length - 1 : (text.match(new RegExp(find.source, `${find.flags.replace('g', '')}g`)) ?? []).length;
  if (hits !== 1) throw new Error(`Expected one "${find}" in the studio template, found ${hits}.`);
  return text.replace(find, () => put);
}

const inlineJson = value => JSON.stringify(value).replace(/</g, '\\u003c');
const stripExports = source => source.replace(/^export\s+/gm, '');

export function build(level) {
  const studio = `../STUDIO_${level.toUpperCase()}_LEVEL`;
  const src = name => read(`${studio}/src/${name}`);
  const src_data = name => read(`${studio}/data/${name}.json`).replace(/</g, '\\u003c');
  const snapshotText = read('../../data/V3_DASHBOARD_SNAPSHOT.json');
  const snapshot = JSON.parse(snapshotText);
  const month = snapshot.queries.decision_snapshot.rows[0].period;
  const data = JSON.parse(read(`${studio}/data/${level === 'user' ? 'ingredients' : 'master-trace'}.json`));
  if ((level === 'user' ? data.period : data.rows.at(-1).period) !== month) throw new Error(`${level}: studio data does not match the snapshot month. Build the live studio first.`);

  const logos = {};
  for (const [key, ext, mime] of [['mpob', 'svg', 'image/svg+xml'], ['ukm', 'png', 'image/png']]) logos[key] = `data:${mime};base64,${readFileSync(join(here, `../brand/${key}.${ext}`)).toString('base64')}`;

  const app = src('app.js');
  let page = src('index.html');
  page = swap(page, '<html lang="en">', '<html lang="en" data-theme="present">');
  page = swap(page, /<title>[^<]*<\/title>/, `<title>Biodiesel Mandate Studio · ${level === 'user' ? 'User' : 'Developer'} level · presentation</title>`);
  page = swap(page, /<small>[^<]*<\/small><\/span>\s*<\/div>/, `<small>${level === 'user' ? 'User' : 'Developer'} level · presentation</small></span>\n    </div>\n    <span class="draft">Preliminary · simulated data</span>`);
  if (level === 'developer') {
    // Everything the Developer studio does stays: Detail cards, the number card with its voice, Explain and provenance.
    page = swap(page, '__ORIGINS__', src_data('number-origins'));
    page = swap(page, '/*__NUMTRACE__*/', src('numtrace.js').replace(/const SCOPE = '#page, #prov';/, () => "const SCOPE = '#page, #prov, #hud';"));
    page = swap(page, '__TRACE__', inlineJson(data));
  } else page = swap(page, '__INGREDIENTS__', inlineJson(data));
  page = swap(page, '\nTHEME.mount(document.getElementById(\'theme\'));', '');
  page = swap(page, '/*__LOTTIE__*/', read('vendor/libs.min.js'));

  page = swap(page, '/*__CSS__*/', [src('styles.css'), src('shared.css'), ...(level === 'developer' ? [src('numtrace.css')] : []), read('present.css')].join('\n'));
  page = swap(page, '__SNAPSHOT__', inlineJson({ generatedAt: snapshot.generatedAt, status: snapshot.status, releaseFingerprint: snapshot.releaseFingerprint,
    snapshotSha256: createHash('sha256').update(snapshotText).digest('hex'), builtAt: new Date().toISOString(), queries: snapshot.queries, evidence: snapshot.evidence }));
  page = swap(page, '__LOTTIE_ICONS__', '{}');
  page = swap(page, '__LOTTIE_FLOW__', '{}');
  page = swap(page, '__BRAND__', inlineJson(logos));
  page = swap(page, '/*__MODEL__*/', stripExports(src('model.js')));
  page = swap(page, '/*__MOTION__*/', src('motion.js'));
  page = swap(page, '/*__HOME__*/', [read('world.js'), read('hero.js'), read('sky.js'), read('arbor.js'), read('present.js')].join('\n'));
  for (const token of ['/*__THEME__*/', '/*__HALL__*/', '/*__MORPH__*/', '/*__ART__*/', '/*__SOUND__*/', '/*__GUIDE__*/']) page = swap(page, `\n${token}`, '');
  page = swap(page, '/*__APP__*/', app);

  const file = outFile(level);
  writeFileSync(file, page);
  console.log(`Built ${relative(process.cwd(), file)} (${(page.length / 1024).toFixed(0)} KB) from snapshot ${snapshot.generatedAt}`);
  return file;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  for (const level of ['user', 'developer']) {
    build(level);
    const name = `MPOB_Mandate_Decision_Studio_${level}_level.html`;
    const source = join(here, '..', name), destination = join(OUT_DIR, name);
    if (source !== destination) {
      copyFileSync(source, destination);
      console.log(`Copied the matching original-motion ${level} dashboard to ${OUT_DIR}`);
    }
  }
}
