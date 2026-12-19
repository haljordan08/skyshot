// Builds dist/skyshot.html: the whole game in one file, for booth laptops
// that should run offline by double-clicking (no local server needed).
//
//   node scripts/build-single.mjs
//
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(join(root, p), 'utf8');

// Dependency order matters: each module only uses names defined above it.
const modules = ['src/config.js', 'src/audio.js', 'src/leaderboard.js', 'src/settings.js', 'src/main.js'];

const js = modules
  .map((file) => {
    const body = read(file)
      .split('\n')
      .filter((line) => !/^\s*import\s.+from\s+['"].+['"];?\s*$/.test(line))
      .join('\n')
      .replace(/^export\s+(const|function|let|class)\s/gm, '$1 ');
    return `// ---- ${file} ----\n${body}`;
  })
  .join('\n\n');

const css = read('src/style.css');
const html = read('index.html')
  .replace(/<link rel="stylesheet" href="src\/style.css" \/>/, `<style>\n${css}</style>`)
  .replace(/<script type="module" src="src\/main.js"><\/script>/, () => `<script>\n(() => {\n'use strict';\n${js}\n})();\n</script>`);

mkdirSync(join(root, 'dist'), { recursive: true });
writeFileSync(join(root, 'dist', 'skyshot.html'), html);
console.log(`Built dist/skyshot.html (${(html.length / 1024).toFixed(1)} KB)`);
