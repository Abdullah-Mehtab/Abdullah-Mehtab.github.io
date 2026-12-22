// ABOUTME: Serves the repository root as static files so the site can be opened locally.
// ABOUTME: The published site has no build step, so this only mirrors what GitHub Pages does.
import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { createServer } from 'node:http';
import { dirname, extname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const port = Number(process.env.PORT || 4173);

const mimeTypes = new Map([
  ['.css', 'text/css; charset=utf-8'],
  ['.glb', 'model/gltf-binary'],
  ['.html', 'text/html; charset=utf-8'],
  ['.jpeg', 'image/jpeg'],
  ['.jpg', 'image/jpeg'],
  ['.js', 'text/javascript; charset=utf-8'],
  ['.json', 'application/json; charset=utf-8'],
  ['.pdf', 'application/pdf'],
  ['.png', 'image/png'],
  ['.svg', 'image/svg+xml'],
  ['.txt', 'text/plain; charset=utf-8'],
  ['.webp', 'image/webp'],
  ['.xml', 'application/xml; charset=utf-8']
]);

createServer(async (request, response) => {
  let url;
  let filePath;
  try {
    url = new URL(request.url || '/', `http://127.0.0.1:${port}`);
    const pathname = url.pathname.endsWith('/') ? `${url.pathname}index.html` : url.pathname;
    filePath = resolve(root, `.${decodeURIComponent(pathname)}`);
  } catch {
    // new URL throws on // and decodeURIComponent on /%E0. Thrown out of this handler, either ends the server.
    response.writeHead(400, { 'content-type': 'text/plain; charset=utf-8' });
    response.end('Bad request');
    return;
  }

  // Refuse anything that escapes the repository, so a crafted path cannot read the wider disk.
  if (filePath !== root && !filePath.startsWith(root)) {
    response.writeHead(403, { 'content-type': 'text/plain; charset=utf-8' });
    response.end('Forbidden');
    return;
  }

  try {
    const info = await stat(filePath);
    // A folder asked for without its slash (/kali) is sent to /kali/, as GitHub Pages does, so the page's
    // relative links resolve inside the folder.
    if (info.isDirectory() && !url.pathname.endsWith('/')) {
      response.writeHead(301, { location: `${url.pathname}/${url.search}` });
      response.end();
      return;
    }
    if (!info.isFile()) throw new Error('not a file');
    response.writeHead(200, {
      'content-length': info.size,
      'content-type': mimeTypes.get(extname(filePath).toLowerCase()) || 'application/octet-stream'
    });
    createReadStream(filePath).pipe(response);
  } catch {
    response.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' });
    response.end('Not found');
  }
}).listen(port, '127.0.0.1', () => {
  console.log(`Serving ${root} at http://127.0.0.1:${port}`);
});
