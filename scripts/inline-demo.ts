// Folds dist-demo/ into one self-contained page, dist-demo/liquid-glass.html: the stylesheet and the script inlined,
// nothing loaded from the network. A "</script" inside the bundle would end the inline script early, so it's split.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const dir = new URL('../dist-demo/', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
let html = readFileSync(join(dir, 'demo.html'), 'utf8');
const assets = join(dir, 'assets');
const files = readdirSync(assets);

for (const file of files.filter((f) => f.endsWith('.css'))) {
  const css = readFileSync(join(assets, file), 'utf8');
  html = html.replace(new RegExp(`<link rel="stylesheet"[^>]*href="[^"]*${file}"[^>]*>`), () => `<style>\n${css}\n</style>`);
}
for (const file of files.filter((f) => f.endsWith('.js'))) {
  const js = readFileSync(join(assets, file), 'utf8').replace(/<\/script/gi, '<\\/script');
  html = html.replace(
    new RegExp(`<script type="module"[^>]*src="[^"]*${file}"[^>]*></script>`),
    () => `<script type="module">\n${js}\n</script>`,
  );
}

if (/\b(src|href)="(\/|\.\/)?assets\//.test(html)) throw new Error('an asset is still linked, not inlined');
const closers = html.match(/<\/script/gi)?.length ?? 0;
if (closers !== 1) throw new Error(`expected the one inline script to close once, found ${closers}`);
writeFileSync(join(dir, 'liquid-glass.html'), html);
console.log(`dist-demo/liquid-glass.html: ${(html.length / 1024).toFixed(0)} KB`);
