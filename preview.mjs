// Local, read-only preview. The site also works directly from site/index.html.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname } from 'node:path';

const types = { '.css': 'text/css', '.html': 'text/html', '.js': 'text/javascript', '.svg': 'image/svg+xml' };
const port = Number(process.argv[2] || 4173);
const server = createServer(async (request, response) => {
  const pathname = request.url.split('?')[0];
  const file = pathname === '/' ? '/index.html' : pathname;
  if (!['GET','HEAD'].includes(request.method) ||
      !/^\/(?:components\/)?[a-z0-9-]+\.(?:html|css|js|svg)$/.test(file)) {
    response.writeHead(404).end();
    return;
  }
  try {
    const bytes = await readFile(new URL('./site' + file, import.meta.url));
    response.writeHead(200, {
      'Content-Type': types[extname(file)] + '; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
    });
    response.end(bytes);
  } catch {
    response.writeHead(404).end();
  }
});
server.listen(port, '127.0.0.1', () => console.log('Motion Kit  http://127.0.0.1:' + port + '/'));
