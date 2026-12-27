// bun concepts/build.js NAME...  writes concepts/out/NAME, a folder of plain files that any host can serve.
// A concept is concepts/NAME with page.ts (default export: Page), style.css, and main.ts if it moves.
// TODO(techdebt): These pages aren't part of the main site's checks
import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { text } from './shared/page';

const here = import.meta.dir;
const photos = join(here, '../public');

export async function build(name, out = join(here, 'out', name)) {
  const from = join(here, name);
  const page = (await import(join(from, 'page.ts'))).default;
  rmSync(out, { recursive: true, force: true });
  mkdirSync(out, { recursive: true });

  const css = await Bun.build({
    entrypoints: [join(from, 'style.css')],
    minify: true,
    external: ['/*'],
  });
  if (!css.success) throw new AggregateError(css.logs, `${name}: style.css`);
  const style = await css.outputs[0].text();

  let script = '';
  let code = '';
  if (existsSync(join(from, 'main.ts'))) {
    const js = await Bun.build({
      entrypoints: [join(from, 'main.ts')],
      outdir: out,
      minify: true,
      splitting: true,
      target: 'browser',
      naming: { entry: 'main-[hash].js', chunk: 'part-[hash].js' },
    });
    if (!js.success) throw new AggregateError(js.logs, `${name}: main.ts`);
    for (const file of js.outputs) code += await file.text();
    const entry = js.outputs.find((o) => o.kind === 'entry-point');
    script = `<script type="module" src="/${entry.path.split('/').pop()}"></script>`;
  }

  for (const own of ['img', 'fonts', 'sound'])
    if (existsSync(join(from, own))) cpSync(join(from, own), join(out, own), { recursive: true });
  cpSync(join(here, '../src/app/icon.svg'), join(out, 'icon.svg'));

  const used = new Set(
    (page.body + style + code).match(
      /\/(?:projects|certificates|community|experience)\/[\w./-]+\.(?:webp|png|jpg|svg)/g,
    ),
  );
  for (const file of used) {
    if (!existsSync(join(photos, file))) throw new Error(`${name}: ${file} doesn't exist`);
    cpSync(join(photos, file), join(out, file), { recursive: true });
  }

  const { share, touch } = page;
  const sharing = share
    ? `<link rel="canonical" href="${text(share.url)}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Oakar Oo">
<meta property="og:url" content="${text(share.url)}">
<meta property="og:image" content="${text(new URL(share.picture, share.url).href)}">
<meta property="og:image:type" content="image/jpeg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${text(share.alt)}">
<meta name="twitter:card" content="summary_large_image">
`
    : '';
  const html = `<!doctype html>
<html lang="en"${page.html ? ` ${page.html}` : ''}>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${text(page.title)}</title>
<meta name="description" content="${text(page.description)}">
<meta name="theme-color" content="${page.bar}">
<meta property="og:title" content="${text(page.title)}">
<meta property="og:description" content="${text(page.description)}">
${sharing}<link rel="icon" href="/icon.svg" type="image/svg+xml">
${touch ? `<link rel="apple-touch-icon" href="${touch}">\n` : ''}${(page.fonts ?? []).map((f) => `<link rel="preload" href="/fonts/${f}" as="font" type="font/woff2" crossorigin>`).join('\n')}
<style>${style}</style>
${script}
</head>
<body>
${page.body}
</body>
</html>
`;
  writeFileSync(join(out, 'index.html'), html);
  return out;
}

if (import.meta.main) {
  const all = readdirSync(here).filter((n) => existsSync(join(here, n, 'page.ts')));
  for (const name of process.argv.length > 2 ? process.argv.slice(2) : all) {
    const out = await build(name);
    const size = [...new Bun.Glob('**/*').scanSync(out)].reduce(
      (a, f) => a + Bun.file(join(out, f)).size,
      0,
    );
    console.log(
      `${name}: ${(size / 1024).toFixed(0)} KB, page ${(Bun.file(join(out, 'index.html')).size / 1024).toFixed(0)} KB`,
    );
  }
}
