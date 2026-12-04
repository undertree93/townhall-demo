// Build a single self-contained index.html (three.js + avatars inlined) that opens by double-click.
import { build } from 'esbuild';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const root = path.dirname(fileURLToPath(import.meta.url));
const assetsDir = path.join(root, '..', 'assets');
const ids = ['bot','po','ba','sa','ux','dev','qa','ops'];

await build({
  entryPoints: [path.join(root, 'flow.js')],
  bundle: true, format: 'iife',
  outfile: path.join(root, '.bundle.js'), logLevel: 'error',
});
const bundle = fs.readFileSync(path.join(root, '.bundle.js'), 'utf8');

const assets = 'window.ASSETS={' + ids.map(k =>
  `"${k}":"data:image/png;base64,${fs.readFileSync(path.join(assetsDir, k + '.png')).toString('base64')}"`
).join(',') + '};';

const page = fs.readFileSync(path.join(root, 'page.html'), 'utf8');
const out = page + '<script>' + assets + '</script>\n<script>\n' + bundle + '\n</script>\n</body>\n</html>\n';

fs.mkdirSync(path.join(root, 'dist'), { recursive: true });
fs.writeFileSync(path.join(root, 'dist', 'index.html'), out);
fs.rmSync(path.join(root, '.bundle.js'), { force: true });
console.log('wrote', path.join('dist', 'index.html'), (out.length/1e6).toFixed(2) + ' MB — open it in any browser (double-click).');
