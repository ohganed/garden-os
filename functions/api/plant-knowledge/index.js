// Public, read-only catalog. Private records and photos must never enter this database.
const reply=(body,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
export async function onRequest({request,env}){
 if(request.method!=='GET')return reply({error:'Read-only catalog'},405);
 if(!env.PLANT_KNOWLEDGE_DB)return reply({error:'Database not configured'},503);
 const u=new URL(request.url);
 const q=(u.searchParams.get('q')||'').trim().slice(0,100);
 const tier=u.searchParams.get('tier')||'';
 if(tier&&!['CORE','CANDIDATE','RESEARCHED'].includes(tier))return reply({error:'Invalid tier'},400);
 const limit=Math.min(100,Math.max(1,Number.parseInt(u.searchParams.get('limit')||'30',10)||30));
 const offset=Math.min(100000,Math.max(0,Number.parseInt(u.searchParams.get('offset')||'0',10)||0));
 try{
  const db=env.PLANT_KNOWLEDGE_DB;
  const clauses=[],params=[];
  if(q){clauses.push('(instr(lower(name),lower(?))>0 OR instr(lower(latin),lower(?))>0)');params.push(q,q);}
  if(tier){clauses.push('tier=?');params.push(tier);}
  const where=clauses.length?' WHERE '+clauses.join(' AND '):'';
  const total=await db.prepare('SELECT count(*) AS n FROM plant_records'+where).bind(...params).first('n');
  const {results}=await db.prepare('SELECT id,name,latin,tier,payload,revision,source_ref FROM plant_records'+where+' ORDER BY name,id LIMIT ? OFFSET ?').bind(...params,limit,offset).all();
  return reply({total,limit,offset,records:results.map(r=>({...r,payload:JSON.parse(r.payload)}))});
 }catch{return reply({error:'Catalog unavailable'},503);}
}
