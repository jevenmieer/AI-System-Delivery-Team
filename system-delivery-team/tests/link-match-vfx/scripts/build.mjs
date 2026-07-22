import {build} from 'esbuild';
import {cp, mkdir, rm, writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const dist = `${root}/dist`;
await rm(dist, {recursive: true, force: true});
await mkdir(dist, {recursive: true});
await build({entryPoints: [`${root}/src/app.js`], outfile: `${dist}/app.js`, bundle: true, minify: true, format: 'iife', target: ['es2020'], sourcemap: false, legalComments: 'none'});
await cp(`${root}/index.html`, `${dist}/index.html`);
await cp(`${root}/src/styles.css`, `${dist}/styles.css`);
await cp(`${root}/assets`, `${dist}/assets`, {recursive: true});
await cp(`${root}/THIRD_PARTY_NOTICES.md`, `${dist}/THIRD_PARTY_NOTICES.md`);
await writeFile(`${dist}/BUILD.txt`, `BUILD_ID: LINK-MATCH-VFX-1.2.0\nBuilt: ${new Date().toISOString()}\n`, 'utf8');
