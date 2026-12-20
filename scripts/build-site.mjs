import { cp, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const output = path.join(root, '_site');
await mkdir(output, { recursive: true });
for (const relative of ['index.html', '.nojekyll', 'css/site.css', 'js/main.js', 'js/instagram.js', 'assets', 'data/instagram.json']) {
    const destination = path.join(output, relative);
    await mkdir(path.dirname(destination), { recursive: true });
    await cp(path.join(root, relative), destination, { recursive: true });
}
console.log('Static website built in _site.');
