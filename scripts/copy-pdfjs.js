// Copies the parts of PDF.js that Pane's PDF viewer needs into src/renderer/vendor/pdfjs.
// Runs before start and before every build, so the vendor folder never has to be committed.
const fs = require('fs');
const path = require('path');

const from = path.dirname(require.resolve('pdfjs-dist/package.json'));
const to = path.join(__dirname, '..', 'src', 'renderer', 'vendor', 'pdfjs');

fs.rmSync(to, { recursive: true, force: true });
fs.mkdirSync(to, { recursive: true });
for (const f of ['pdf.min.mjs', 'pdf.worker.min.mjs']) fs.copyFileSync(path.join(from, 'build', f), path.join(to, f));
fs.copyFileSync(path.join(from, 'LICENSE'), path.join(to, 'PDFJS-LICENSE.txt'));
for (const d of ['cmaps', 'standard_fonts', 'wasm']) fs.cpSync(path.join(from, d), path.join(to, d), { recursive: true });
console.log('PDF.js copied to', path.relative(process.cwd(), to));
