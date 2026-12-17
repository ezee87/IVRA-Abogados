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
const denied = new RegExp(Buffer.from('Z3VhdGl8XGJyb2pvXGJ8YWxmb25zb3xhbGZyZWRvfG1pY2hlbHxuYWRlcnxtYW56dXJ8aGFyZnVjaHxvcm96Y298ZFthw6FddmlsYXxzW2HDoV1uY2hlenxcYnNpZXJyYVxifGJzaWVycmF8aWJlcm9hbWVyaWNhbmF8cGFuYW1lcmljYW5hfGFuW2HDoV1odWFjfGluYWNpcGV8d3AtanNvbnx4bWxycGN8XC5sb2NhbFxifC9hdXRob3IvfHBhZ2UtaWQtfHBvc3RpZC18YnVyZ3VuZHl8YWRtaW4tYWpheFwucGhwfHdwLWFkbWluLw==', 'base64').toString('utf8'), 'iu');
const extensions = new Set(['.html','.css','.js','.json','.mjs','.ps1','.md','.svg']);
const entities = {amp:'&',lt:'<',gt:'>',quot:'"',apos:"'",nbsp:' ',aacute:'\u00e1',Aacute:'\u00c1',eacute:'\u00e9',iacute:'\u00ed',oacute:'\u00f3',uacute:'\u00fa',ntilde:'\u00f1'};
function decoded(value) {
  for (let i=0;i<4;i++) value=value.replace(/\\+u([0-9a-f]{4})/gi,(_,h)=>String.fromCharCode(parseInt(h,16))).replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi,(all,key)=>key[0]==='#'?String.fromCodePoint(parseInt(key.slice(key[1].toLowerCase()==='x'?2:1),key[1].toLowerCase()==='x'?16:10)):(entities[key]??all));
  return value;
}
const files=[], failures=[];
function walk(dir) {
  for (const entry of fs.readdirSync(dir,{withFileTypes:true})) {
    if (['.git','validation','templates'].includes(entry.name) || (entry.name==='dist' && path.resolve(dir)===root)) continue;
    const full=path.join(dir,entry.name), rel=path.relative(root,full);
    if (denied.test(decoded(rel))) failures.push('Forbidden path: '+rel);
    if (entry.isDirectory()) walk(full); else files.push(full);
  }
}
walk(root);

const spellingFiles=files.filter(f=>['.html','.mjs','.js','.md','.sql'].includes(path.extname(f).toLowerCase()) && !/^main-.*\.js$/.test(path.basename(f)));
for(const file of spellingFiles){
 const match=fs.readFileSync(file,'utf8').match(/\p{L}\?\p{L}/u);
 if(match)failures.push('Corrupted spelling: '+path.relative(root,file)+' ['+match[0]+']');
}
console.log('Spelling audit: '+spellingFiles.length+' files checked.');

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

try {
 const deployment=JSON.parse(fs.readFileSync(path.join(root,'vercel.json'),'utf8'));
 if(Object.hasOwn(deployment,'routes')) failures.push('vercel.json must not use legacy routes.');
 else console.log('Vercel: valid JSON; no legacy routes.');
} catch { failures.push('vercel.json is not valid JSON.'); }
if(fs.existsSync(path.join(root,'api','whatsapp.js'))) failures.push('Removed messaging API must not exist.');
const checkedModules=new Set();
async function checkModule(url){
 if(checkedModules.has(url))return;
 checkedModules.add(url);
 try {
  const response=await fetch(url);
  const mime=(response.headers.get('content-type')||'').split(';')[0].trim().toLowerCase();
  console.log('Module '+new URL(url).pathname+': '+response.status+'; '+response.headers.get('content-type'));
  if(response.status!==200||mime!=='text/javascript') failures.push('Invalid module response: '+url);
  const source=await response.text();
  // Follow literal static imports, re-exports and dynamic imports recursively.
  const imports=[...source.matchAll(/\b(?:import|export)\s+(?:[^;'"\n]*?\s+from\s*)?['"]([^'"]+)['"]|\bimport\s*\(\s*['"]([^'"]+)['"]\s*\)/g)];
  for(const match of imports){
   const specifier=match[1]||match[2];
   if(!/^(?:\/|\.\/|\.\.\/)/.test(specifier)){failures.push('Unsupported browser import: '+specifier);continue;}
   const imported=new URL(specifier,url);
   if(imported.origin!==new URL(base).origin){failures.push('Unexpected external module: '+imported.href);continue;}
   await checkModule(imported.href);
  }
 }catch(error){failures.push('Module request failed: '+url+' '+error.message);}
}
for(const url of refs)if(/\.(?:js|mjs)$/.test(new URL(url).pathname))await checkModule(url);
console.log('JavaScript MIME and recursive imports audited: '+checkedModules.size+' resources.');

const alias=await fetch(new URL('areas-practica/',base),{redirect:'manual'});
if(alias.status!==308 || alias.headers.get('location')!=='/areas-de-practica/') failures.push('Area alias must be 308 with the expected destination.');
for(const [source,destination] of [['cursos/','/equipo/'],['oportunidades/','/sectores/']]){
 const response=await fetch(new URL(source,base),{redirect:'manual'});
 if(response.status!==308||response.headers.get('location')!==destination)failures.push('Invalid section redirect: '+source);
}
let count=0;
await Promise.all([...refs].map(async url=>{
  try { const response=await fetch(url);if(response.status!==200) failures.push('HTTP '+response.status+': '+url);await response.arrayBuffer();count++; }
  catch(error) { failures.push('Request failed: '+url+' '+error.message); }
}));
const missing=await fetch(new URL('ruta-que-no-existe/',base));
if(missing.status!==404) failures.push('Unknown route must return 404.');

const configFiles=files.filter(f=>/ivra-config-[a-f0-9]+\.js$/.test(f));
if(configFiles.length!==1) failures.push('Expected one assistant configuration.');
const {pathToFileURL}=await import('node:url');
const config=configFiles.length===1?(await import(pathToFileURL(configFiles[0]).href)).default:null;
if(config){
 const hits=files.filter(f=>fs.readFileSync(f).includes(Buffer.from(config.whatsapp)));
 if(hits.length!==1||hits[0]!==configFiles[0]) failures.push('Messaging number must appear only in configuration.');
}
const dataFile=files.find(f=>/ivra-consultas-data-[a-f0-9]+\.mjs$/.test(f));
const {areas,plazos,preferencias,mensaje}=await import(pathToFileURL(dataFile).href);

const example={area:areas['recuperacion-de-cartera'][0],tipo:areas['recuperacion-de-cartera'][4],plazo:plazos[1],preferencia:preferencias[2]};
const generatedMessage=mensaje(example);
if(!generatedMessage.includes('orientaci\u00f3n')||!generatedMessage.includes('\u00c1rea:'))failures.push('Message must contain accented words.');
const expectedMessage='Hola, IVRA Abogados. Quisiera orientaci\u00f3n.\n\u00c1rea: Recuperaci\u00f3n de Cartera\nTipo de asunto: Propuestas de convenio\nPlazo: En las pr\u00f3ximas semanas\nPrefiero contacto por: Correo electr\u00f3nico';
const generatedUrl='https://wa.me/'+config.whatsapp+'?text='+encodeURIComponent(generatedMessage);
const expectedUrl='https://wa.me/'+config.whatsapp+'?text='+encodeURIComponent(expectedMessage);
if(generatedUrl!==expectedUrl||new URL(generatedUrl).searchParams.get('text')!==expectedMessage)failures.push('Example URL or decoded message does not match.');
console.log('Accented message and example URL: '+(generatedUrl===expectedUrl?'OK':'FAIL'));
console.log('Example WhatsApp URL: '+generatedUrl);

const contentPages=pages.filter(f=>!['404.html',path.join('areas-practica','index.html'),path.join('cursos','index.html'),path.join('oportunidades','index.html')].includes(path.relative(root,f)));
if(contentPages.length!==13)failures.push('Expected thirteen content pages (fifteen HTML files minus redirect and 404).');
for(const file of contentPages){const html=fs.readFileSync(file,'utf8');if(!/<script\b(?=[^>]*type="module")(?=[^>]*src="\/assets\/js\/ivra-assistant-[a-f0-9]+\.js")/.test(html))failures.push('Missing assistant: '+path.relative(root,file));}
for(const slug of Object.keys(areas)){
 const html=fs.readFileSync(path.join(root,'areas-practica',slug,'index.html'),'utf8');
 if(!html.includes('/contacto/?area='+slug))failures.push('Missing area link: '+slug);
}
const sample={area:areas.familiar[0],tipo:areas.familiar[1],plazo:plazos[0],preferencia:preferencias[0],origen:'/contacto/'};
for(const [method,body,expected] of [['POST',sample,204],['POST',{...sample,area:'Inventada'},400],['GET',null,405]]){
 const response=await fetch(new URL('api/consultas',base),{method,...(body?{headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{})});
 console.log('API '+method+(body?' ('+(expected===204?'valid':'invalid')+')':'')+': '+response.status);
 if(response.status!==expected)failures.push('Unexpected API status: '+response.status);
}
console.log('Assistant: configuration, thirteen content pages and six area links audited.');

if(failures.length) { console.error(failures.join('\n'));process.exit(1); }
console.log('Pages: '+pages.length+'; successful local requests: '+count+'; unexpected HTTP errors: 0.');
console.log('Alias: 308; unknown route: 404; profile JSON: OK.');
console.log('Validacion estructural y HTTP superada.');
'@
$validator | & node --input-type=module - $Root $BaseUrl
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
