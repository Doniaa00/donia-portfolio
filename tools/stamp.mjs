// Adds a content hash to the CSS and JS addresses in index.html, so browsers never mix an old
// cached file with a new page. Runs after every build; run `npm run stamp` after editing CSS or data.
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
const files = ['css/site.css', 'data/credly.js', 'js/site.js', 'js/scenes.js'];
const hash = createHash('sha256');
for (const f of files) hash.update(readFileSync(f, 'utf8').replace(/\r\n/g, '\n'));
const v = hash.digest('hex').slice(0, 8);
let html = readFileSync('index.html', 'utf8');
for (const f of files.slice(0, 3)) html = html.replace(new RegExp(`${f.replace('.', '\\.')}(\\?v=\\w+)?"`), `${f}?v=${v}"`);
writeFileSync('index.html', html);
console.log('stamped', v);
