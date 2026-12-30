// Packs three.js, GSAP, Matter.js and Flubber into vendor/libs.min.js, so the studios work with no internet.
// Needed only when a library changes. The packages live outside Google Drive:
//   npm i three gsap matter-js flubber esbuild   in %LOCALAPPDATA%\MPOB_V3_Runtime\presentation-toolchain
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { readFileSync } from 'node:fs';

const here = dirname(fileURLToPath(import.meta.url));
const tools = join(process.env.LOCALAPPDATA, 'MPOB_V3_Runtime', 'presentation-toolchain');
const { build } = createRequire(join(tools, 'package.json'))('esbuild');
const versions = ['three', 'gsap', 'matter-js', 'flubber'].map(n => `${n} ${JSON.parse(readFileSync(join(tools, 'node_modules', n, 'package.json'), 'utf8')).version}`).join(', ');
await build({
  entryPoints: [join(here, 'vendor/entry.js')], bundle: true, minify: true, format: 'iife', globalName: 'LIBS',
  nodePaths: [join(tools, 'node_modules')], legalComments: 'inline', outfile: join(here, 'vendor/libs.min.js'),
  banner: { js: `/*! ${versions}. three.js, Matter.js and Flubber: MIT. GSAP: gsap.com/standard-license. */` },
});
console.log('vendor/libs.min.js built:', versions);
