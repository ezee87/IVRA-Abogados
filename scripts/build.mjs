import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const root = fileURLToPath(new URL('..', import.meta.url));
const ignored = new Set(['.git', 'dist', 'validation', 'node_modules', 'hero-video']);
const walk = dir => fs.readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
  if (ignored.has(entry.name) && (entry.name !== 'dist' || path.resolve(dir) === path.resolve(root))) return [];
  const full = path.join(dir, entry.name);
  return entry.isDirectory() ? walk(full) : [full];
});
const escape = value => String(value).replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]));
let files = walk(root);
const pages = files.filter(f => f.endsWith('.html') && !f.includes(path.sep + 'templates' + path.sep));
const header = fs.readFileSync(path.join(root, 'templates/header.html'), 'utf8');
// Retire only the floating launcher; section triggers and the assistant remain intact.
const withoutFloatingCTA = html => html.replace(/<a\b(?=[^>]*\bclass=["'][^"']*\bivra-launch\b)[^>]*>[\s\S]*?<\/a>\r?\n?/g, '');
const footerPath = path.join(root, 'templates/footer.html');
const footer = withoutFloatingCTA(fs.readFileSync(footerPath, 'utf8'));
fs.writeFileSync(footerPath, footer);
const institution = JSON.parse(fs.readFileSync(path.join(root, 'assets/data/institution.json'), 'utf8'));
let catalog = '';
for (const category of new Set(institution.clients.map(client => client.category || 'Clientes'))) {
  const clients = institution.clients.filter(client => (client.category || 'Clientes') === category);
  for (const client of clients) {
    if (!client.name || !client.logo?.startsWith('/wp-content/') || !fs.existsSync(path.join(root, client.logo))) throw new Error('Client catalog requires a name and a local, reviewed logo.');
  }
  const sector = category === 'Sector público' ? 'public' : 'private';
  catalog += `<div class="clients__group clients__group--${sector}"><p class="clients__label">${escape(category)}</p><ul class="logo-list">` + clients.map(client => `<li data-ivra-card=""><img src="${escape(client.logo)}" alt="${escape(client.name)}" loading="lazy"></li>`).join('') + '</ul></div>';
}
for (const file of pages) {
  let html = fs.readFileSync(file, 'utf8');
  if (html.includes('site-header')) {
    html = html.replace(/<header\b[^>]*>[\s\S]*?<\/header>/, header).replace(/<footer\b[^>]*>[\s\S]*?<\/footer>/, footer);
  }
  if (!html.includes('<!-- client-catalog:start -->')) html = html.replace(/<div data-client-catalog[^>]*>[\s\S]*?<\/div>/, '<!-- client-catalog:start --><div data-client-catalog></div><!-- client-catalog:end -->');
  html = html.replace(/<!-- client-catalog:start -->[\s\S]*?<!-- client-catalog:end -->/, `<!-- client-catalog:start -->${catalog}<!-- client-catalog:end -->`);
  const history = institution.history;
  if (history !== null && typeof history !== 'string') throw new Error('Institutional history must be reviewed text or null.');
  html = html.replace(/<div class="firm-history"[^>]*>[\s\S]*?<\/div>/, history ? `<div class="firm-history" data-history><h3>Historia y trayectoria</h3><p>${escape(history)}</p></div>` : '<div class="firm-history" data-history hidden></div>');
  if (html.includes('trajectory__metrics') && !html.includes('<!-- institutional-metrics:start -->')) html = html.replace(/(<dl class="trajectory__metrics">[\s\S]*?)(<\/dl>)/, '$1<!-- institutional-metrics:start --><!-- institutional-metrics:end -->$2');
  const labels = { experience:'Años de experiencia', clients:'Clientes', cases:'Asuntos' };
  let metrics = '';
  for (const [key, label] of Object.entries(labels)) {
    const value = institution.metrics[key];
    if (value === null) continue;
    if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) throw new Error('Institutional metrics require a verified nonnegative number or null.');
    metrics += `<div><dt>${label}</dt><dd>${value}</dd></div>`;
  }
  html = html.replace(/<!-- institutional-metrics:start -->[\s\S]*?<!-- institutional-metrics:end -->/, `<!-- institutional-metrics:start -->${metrics}<!-- institutional-metrics:end -->`);
  fs.writeFileSync(file, withoutFloatingCTA(html));
}

// Content-addressed URLs retain the project's immutable asset cache contract.
for (let pass = 0; pass < 5; pass++) {
  files = walk(root);
  const changes = [];
  for (const file of files.filter(f => /\.(?:css|js|mjs)$/.test(f) && /(?:assets|dist)[\\/]/.test(f) && !f.includes(path.sep + 'scripts' + path.sep))) {
    const content = fs.readFileSync(file);
    const hash = crypto.createHash('sha256').update(content).digest('hex').slice(0, 12);
    const parsed = path.parse(file);
    const stem = parsed.name.replace(/-[a-f0-9]{12}$/, '');
    const next = path.join(parsed.dir, `${stem}-${hash}${parsed.ext}`);
    if (next !== file) changes.push({ file, next, old: path.basename(file), name: path.basename(next) });
  }
  if (!changes.length) break;
  for (const change of changes) fs.renameSync(change.file, change.next);
  for (const file of walk(root).filter(f => /\.(?:html|css|js|mjs|md|ps1)$/.test(f))) {
    let content = fs.readFileSync(file, 'utf8');
    for (const change of changes) content = content.replaceAll(change.old, change.name);
    fs.writeFileSync(file, content);
  }
  if (pass === 4) throw new Error('Asset hashes did not settle.');
}
files = walk(root);
for (const file of files.filter(f => /\.(?:mjs|js)$/.test(f))) {
  const result = spawnSync(process.execPath, ['--check', file], { encoding: 'utf8' });
  if (result.status) throw new Error(`Invalid JavaScript: ${path.relative(root, file)}\n${result.stderr}`);
}
// The output folder is generated; source files remain in the static architecture.
const out = path.join(root, 'dist');
if (path.resolve(out) !== path.join(path.resolve(root), 'dist')) throw new Error('Unexpected build output directory.');
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });
for (const file of files) {
  const rel = path.relative(root, file);
  // Preserve supplied video masters locally; serve only optimized hero derivatives.
  if (['ivra-hero-loop.mp4', 'hero-bg.png'].includes(rel)) continue;
  if (['templates','scripts','docs'].includes(rel.split(path.sep)[0]) || rel.startsWith('.') || rel === 'README.md') continue;
  const target = path.join(out, rel);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.copyFileSync(file, target);
}
console.log(`Static build OK: ${pages.length} pages, JavaScript syntax checked, assets fingerprinted. Output: dist/`);
