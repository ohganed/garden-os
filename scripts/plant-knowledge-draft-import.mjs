// Generate SQL for reviewed public research records. Never automatically execute it.
import fs from 'node:fs';
import { createHash } from 'node:crypto';
const doc=JSON.parse(fs.readFileSync(process.argv[2],'utf8'));
if(doc.schemaVersion!==1||!Array.isArray(doc.records)||doc.records.length>1000)throw Error('Invalid draft file');
if(process.argv[3]!=='--reviewed-public')throw Error('Review all records and source URLs for private content before using --reviewed-public');
const q=v=>"'"+String(v).replaceAll("'","''")+"'";
const key=s=>s.normalize('NFKC').toLowerCase().replace(/[‘’]/g,"'").replace(/\s+/g,' ').trim();
const allow=['name','latin','height','spread','sun','moisture','winter','roles','colors','form','spreadType','icon','tone','reason','sources','researchNotes','researchedAt'];
const seen=new Set();let sql='-- Public research intake; identical scientific names require manual reconciliation.\n';
for(const r of doc.records){
 if(typeof r.name!=='string'||typeof r.latin!=='string'||!r.name.trim()||!r.latin.trim()||r.latin.length>300||r.name.length>300)throw Error('Name/Latin required');
 if(!Array.isArray(r.sources)||!r.sources.length||r.sources.some(s=>!s||typeof s.url!=='string'||!/^https?:\/\//.test(s.url)))throw Error('At least one valid source URL required');
 const k=key(r.latin);if(seen.has(k))throw Error('Duplicate draft: '+r.latin);seen.add(k);
 const id='research-'+createHash('sha256').update(k).digest('hex').slice(0,24);
 const payload=Object.fromEntries(allow.filter(k=>Object.hasOwn(r,k)).map(k=>[k,r[k]]));
 Object.assign(payload,{id,origin:'research',databaseTier:'RESEARCHED',provisional:true});
 const json=JSON.stringify(payload);if(Buffer.byteLength(json)>100000)throw Error('Record too large');
 const vals=[id,r.name.trim(),r.latin.trim(),k,'RESEARCHED',json,'Reviewed public draft; scientific verification pending'].map(q).join(',');
 sql+='INSERT INTO plant_records(id,name,latin,identity_key,tier,payload,source_ref) SELECT '+vals+' WHERE NOT EXISTS (SELECT 1 FROM plant_records WHERE identity_key='+q(k)+');\n';
 sql+='INSERT OR IGNORE INTO plant_revisions(plant_id,revision,payload,source_ref) SELECT id,revision,payload,source_ref FROM plant_records WHERE id='+q(id)+';\n';
}
process.stdout.write(sql);
