import { createReadStream, existsSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, normalize, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import consultas from '../api/consultas.js';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const port = Number(process.env.PORT || 4173);
const types = { '.css': 'text/css; charset=utf-8', '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8' };

createServer((request, response) => {
  const pathname = decodeURIComponent(new URL(request.url, `http://${request.headers.host}`).pathname);
  response.status = code => { response.statusCode=code; return response; };
  if (pathname === '/api/consultas' || pathname === '/api/consultas/') { consultas(request,response,true); return; }
  const redirects = { '/areas-practica/': '/areas-de-practica/', '/cursos/': '/equipo/', '/oportunidades/': '/sectores/' };
  const normalizedPath = pathname.replace(/\/?$/, '/');
  if (redirects[normalizedPath]) {
    const query = new URL(request.url, `http://${request.headers.host}`).search;
    response.writeHead(308, { Location: redirects[normalizedPath] + query });
    response.end();
    return;
  }
  const candidate = normalize(join(root, pathname));
  if (candidate !== root && !candidate.startsWith(root + (process.platform === 'win32' ? '\\' : '/'))) {
    response.writeHead(403);
    response.end('Forbidden');
    return;
  }
  let file = candidate;
  if (existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html');
  if (!existsSync(file) && !extname(file) && existsSync(`${file}.html`)) file = `${file}.html`;
  let status = 200;
  if (!existsSync(file) || !statSync(file).isFile()) {
    file = join(root, '404.html');
    status = 404;
  }
  const mediaTypes = { '.mp4': 'video/mp4', '.webm': 'video/webm' };
  const headers = { 'Content-Type': mediaTypes[extname(file).toLowerCase()] || types[extname(file).toLowerCase()] || 'application/octet-stream', 'Accept-Ranges': 'bytes' };
  const size = statSync(file).size;
  const range = request.headers.range?.match(/^bytes=(\d*)-(\d*)$/);
  if (status === 200 && range && (range[1] || range[2])) {
    const start = range[1] ? Number(range[1]) : Math.max(0, size - Number(range[2]));
    const end = range[1] && range[2] ? Math.min(Number(range[2]), size - 1) : size - 1;
    if (start > end || start >= size) {
      response.writeHead(416, { ...headers, 'Content-Range': `bytes */${size}` });
      response.end();
      return;
    }
    response.writeHead(206, { ...headers, 'Content-Length': end - start + 1, 'Content-Range': `bytes ${start}-${end}/${size}` });
    if (request.method === 'HEAD') response.end(); else createReadStream(file, { start, end }).pipe(response);
    return;
  }
  response.writeHead(status, { ...headers, 'Content-Length': size });
  if (request.method === 'HEAD') { response.end(); return; }
  createReadStream(file).pipe(response);
}).listen(port, '127.0.0.1', () => console.log(`IVRA static demo: http://127.0.0.1:${port}`));
