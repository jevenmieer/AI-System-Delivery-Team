import {copyFile, mkdir, readFile, writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const icons = ['gem','star','moon','sun','cloud-lightning','snowflake','flame','leaf','flower-2','shell','fish','bird','cat','rabbit','crown','rocket','telescope','orbit','atom','sparkles'];
const uiIcons = ['lightbulb','shuffle','pause','play','rotate-ccw','sparkles','volume-2','volume-x'];
await mkdir(join(root, 'assets', 'tiles'), {recursive: true});
await mkdir(join(root, 'assets', 'ui'), {recursive: true});
for (const name of icons) {
  const source = join(root, 'node_modules', 'lucide-static', 'icons', `${name}.svg`);
  let svg = await readFile(source, 'utf8');
  svg = svg.replace(/stroke="currentColor"/g, 'stroke="#dffbff"').replace('<svg ', '<svg aria-hidden="true" focusable="false" ');
  await writeFile(join(root, 'assets', 'tiles', `${name}.svg`), svg, 'utf8');
}
for (const name of uiIcons) {
  const source = join(root, 'node_modules', 'lucide-static', 'icons', `${name}.svg`);
  let svg = await readFile(source, 'utf8');
  svg = svg.replace(/stroke="currentColor"/g, 'stroke="#37e8ff"').replace('<svg ', '<svg aria-hidden="true" focusable="false" ');
  await writeFile(join(root, 'assets', 'ui', `${name}.svg`), svg, 'utf8');
}
await copyFile(join(root, 'node_modules', 'lucide-static', 'LICENSE'), join(root, 'assets', 'LUCIDE-LICENSE.txt'));
