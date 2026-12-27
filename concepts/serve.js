// bun concepts/serve.js NAME PORT  builds again each time the page is opened. LIVE=1 serves the last build as it is.
import { existsSync } from 'node:fs';
import { join, normalize } from 'node:path';

const [name, port] = process.argv.slice(2);
const out = join(import.meta.dir, 'out', name);

const rebuild = async () => {
  const made = Bun.spawn(['bun', join(import.meta.dir, 'build.js'), name], {
    stdout: 'ignore',
    stderr: 'pipe',
  });
  return (await made.exited) ? new Response(made.stderr).text() : '';
};

Bun.serve({
  port: Number(port),
  hostname: process.env.HOST ?? '127.0.0.1',
  async fetch(request) {
    const path = normalize(decodeURIComponent(new URL(request.url).pathname));
    if (path === '/') {
      const wrong = process.env.LIVE ? '' : await rebuild();
      if (wrong) return new Response(wrong, { status: 500 });
      const page = await Bun.file(join(out, 'index.html')).text();
      return new Response(page, { headers: { 'content-type': 'text/html; charset=utf-8' } });
    }
    const file = join(out, path);
    if (file.startsWith(out) && existsSync(file)) return new Response(Bun.file(file));
    return Response.redirect(`https://oakar.dev${path}`, 302);
  },
});
console.log(`${name}: http://localhost:${port}/`);
