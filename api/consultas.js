const load = () => import('../assets/js/ivra-consultas-data-22212ef6ae34.mjs');
module.exports = async function handler(req,res,local=false) {
 res.setHeader('Cache-Control','no-store');
 if(req.method !== 'POST'){res.setHeader('Allow','POST');return res.status(405).end();}
 try {
  if (!/^application\/json(?:;|$)/i.test(req.headers['content-type']||'')) return res.status(400).end();
  if(Number(req.headers['content-length'])>2048)return res.status(400).end();
  let body=req.body;
  if(body===undefined){let size=0;const chunks=[];for await(const chunk of req){size+=Buffer.byteLength(chunk);if(size>2048)return res.status(400).end();chunks.push(Buffer.from(chunk));}body=Buffer.concat(chunks).toString('utf8');}
  if(Buffer.byteLength(typeof body==='string'?body:JSON.stringify(body))>2048)return res.status(400).end();
  if(typeof body==='string')body=JSON.parse(body);
  if(!(await load()).valid(body))return res.status(400).end();
  if(local === true){console.log('Consulta local: categoría validada; sin almacenamiento.');return res.status(204).end();}
  const url=process.env.SUPABASE_URL,key=process.env.SUPABASE_SERVICE_ROLE_KEY;
  if(!url||!key)return res.status(503).end();
  const response=await fetch(url.replace(/\/$/,'')+'/rest/v1/consultas',{method:'POST',headers:{apikey:key,Authorization:'Bearer '+key,'Content-Type':'application/json',Prefer:'return=minimal'},body:JSON.stringify(body),signal:AbortSignal.timeout(8000)});
  return res.status(response.ok?204:503).end();
 }catch{return res.status(400).end();}
};
