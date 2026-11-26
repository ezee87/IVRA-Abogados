param(
    [string]$Root = (Split-Path -Parent $PSScriptRoot),
    [string]$BaseUrl = 'http://127.0.0.1:4173'
)
$ErrorActionPreference = 'Stop'
$validator = @'
import fs from 'node:fs';
import path from 'node:path';
const root = path.resolve(process.argv[2]);
const base = process.argv[3].replace(/\/$/, '') + '/';
// Encoded policy avoids matching the validator's own source during the audit.
const denied = new RegExp(Buffer.from('Z3VhdGl8XGJyb2pvXGJ8Z3Jzc3xhbGZvbnNvfGFsZnJlZG98bWljaGVsfG5hZGVyfG1hbnp1cnxoYXJmdWNofG9yb3pjb3xkW2HDoV12aWxhfHNbYcOhXW5jaGV6fFxic2llcnJhXGJ8YnNpZXJyYXxpYmVyb2FtZXJpY2FuYXxwYW5hbWVyaWNhbmF8YW5bYcOhXWh1YWN8aW5hY2lwZXx3cC1qc29ufHhtbHJwY3xcLmxvY2FsXGJ8L2F1dGhvci98cGFnZS1pZC18cG9zdGlkLXxidXJndW5keXxiYW5vcnRlfGhzYmN8c2FiYWRlbGx8Ym9zY2h8ZGFpbWxlcnxcYmtpYVxifGhlcmRlenxtY2RvbmFsZHxwZW1leHxpbXNzfGJhbm9icmFzfGJhbmNvbWV4dHxhZG1pbi1hamF4XC5waHB8d3AtYWRtaW4v', 'base64').toString('utf8'), 'iu');
const extensions = new Set(['.html','.css','.js','.json','.mjs','.ps1','.md','.svg']);
const entities = {amp:'&',lt:'<',gt:'>',quot:'"',apos:"'",nbsp:' ',aacute:'\u00e1',Aacute:'\u00c1',eacute:'\u00e9',iacute:'\u00ed',oacute:'\u00f3',uacute:'\u00fa',ntilde:'\u00f1'};
function decoded(value) {
  for (let i=0;i<4;i++) value=value.replace(/\\+u([0-9a-f]{4})/gi,(_,h)=>String.fromCharCode(parseInt(h,16))).replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi,(all,key)=>key[0]==='#'?String.fromCodePoint(parseInt(key.slice(key[1].toLowerCase()==='x'?2:1),key[1].toLowerCase()==='x'?16:10)):(entities[key]??all));
  return value;
}
const files=[], failures=[];
function walk(dir) {
  for (const entry of fs.readdirSync(dir,{withFileTypes:true})) {
    if (entry.name==='.git') continue;
    const full=path.join(dir,entry.name), rel=path.relative(root,full);
    if (denied.test(decoded(rel))) failures.push('Forbidden path: '+rel);
    if (entry.isDirectory()) walk(full); else files.push(full);
  }
}
walk(root);
for (const file of files.filter(f=>extensions.has(path.extname(f).toLowerCase()))) {
  const match=decoded(fs.readFileSync(file,'utf8')).match(denied);
  if(match) failures.push('Forbidden content: '+path.relative(root,file)+' ['+match[0]+']');
}
if (failures.length) { console.error(failures.join('\n')); process.exit(1); }
console.log('Decoded text and path audit: 0 matches.');
const refs=new Set(), pages=files.filter(f=>f.endsWith('.html'));
function add(ref, origin=base) {
  ref=decoded(ref).replace(/\\\//g,'/');
  if (!ref || ref.startsWith('#') || /^(?:data|mailto|tel):/i.test(ref)) return;
  const url=new URL(ref,origin);url.hash='';
  if (url.origin===new URL(base).origin) refs.add(url.href);
}
for (const file of pages) {
  const rel=path.relative(root,file).split(path.sep).join('/'), origin=new URL(rel,base).href;
  add(rel.endsWith('index.html')?rel.slice(0,-10):rel);
  const html=fs.readFileSync(file,'utf8');
  for (const m of html.matchAll(/\b(?:href|src)\s*=\s*(["'])(.*?)\1/gs)) add(m[2],origin);
  for (const m of html.matchAll(/\bsrcset\s*=\s*(["'])(.*?)\1/gs)) for(const item of m[2].split(',')) add(item.trim().split(/\s+/)[0],origin);
  for (const m of html.matchAll(/url\(&quot;([^<]*?)&quot;\)/g)) add(m[1],origin);
  const profiles=html.match(/<script[^>]*data-team-profile-data[^>]*>([\s\S]*?)<\/script>/);
  if(profiles) {
    const data=JSON.parse(profiles[1]);
    if(data.length!==4) failures.push('Expected four profiles.');
    data.forEach((profile,i)=>{
      add(profile.image,origin);
      const indices=[...html.matchAll(/data-profile-index="(\d+)"/g)].map(m=>m[1]);
      if(indices.filter(x=>x===String(i)).length!==2) failures.push('Profile trigger mismatch: '+i);
    });
  }
}
for(const file of files.filter(f=>f.endsWith('.css'))) {
  const origin=new URL(path.relative(root,file).split(path.sep).join('/'),base).href;
  for(const m of fs.readFileSync(file,'utf8').matchAll(/url\(\s*["']?([^\s)"']+)["']?\s*\)/g)) add(m[1],origin);
}
const alias=await fetch(new URL('areas-practica/',base),{redirect:'manual'});
if(alias.status!==308 || alias.headers.get('location')!=='/areas-de-practica/') failures.push('Area alias must be 308 with the expected destination.');
let count=0;
await Promise.all([...refs].map(async url=>{
  try { const response=await fetch(url);if(response.status!==200) failures.push('HTTP '+response.status+': '+url);await response.arrayBuffer();count++; }
  catch(error) { failures.push('Request failed: '+url+' '+error.message); }
}));
const missing=await fetch(new URL('ruta-que-no-existe/',base));
if(missing.status!==404) failures.push('Unknown route must return 404.');
if(failures.length) { console.error(failures.join('\n'));process.exit(1); }
console.log('Pages: '+pages.length+'; successful local requests: '+count+'; unexpected HTTP errors: 0.');
console.log('Alias: 308; unknown route: 404; profile JSON: OK.');
console.log('Validacion estructural y HTTP superada.');
'@
$validator | & node --input-type=module - $Root $BaseUrl
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
