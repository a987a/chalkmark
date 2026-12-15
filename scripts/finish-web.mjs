// After `expo export --platform web`: write the offline service worker and the GitHub Pages fallback page.
import { createHash } from 'node:crypto';
import { copyFileSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';

const dist = 'dist';
const walk = d => readdirSync(d).flatMap(n => (statSync(join(d, n)).isDirectory() ? walk(join(d, n)) : [join(d, n)]));
const files = walk(dist).map(f => relative(dist, f).replaceAll('\\', '/')).filter(f => f !== 'sw.js' && f !== '404.html' && !f.endsWith('.map')).sort();
const hash = createHash('sha256');
for (const f of files) hash.update(f).update(readFileSync(join(dist, f)));
const version = hash.digest('hex').slice(0, 12);
// '' is the start page itself (BASE), cached under the same URL the navigation fallback looks up.
const list = ['', ...files.filter(f => f !== 'index.html')];
writeFileSync(join(dist, 'sw.js'), readFileSync('scripts/sw.js', 'utf8').replace('__VERSION__', version).replace('__FILES__', JSON.stringify(list)));
copyFileSync(join(dist, 'index.html'), join(dist, '404.html')); // GitHub Pages serves this for /chalkmark/progress etc.
writeFileSync(join(dist, '.nojekyll'), ''); // keep GitHub Pages from hiding the _expo folder
console.log(`Offline copy: ${list.length} files, version ${version}`);
