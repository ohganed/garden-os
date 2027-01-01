import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const args=process.argv.slice(2);
const app=fs.readFileSync(args[0]||'plant-engine/app.js','utf8');
const candidates=fs.readFileSync(args[1]||'plant-engine/plant-candidates.js','utf8');
const boundary=app.indexOf('const candidatePlants=');
const code=boundary<0?app:app.slice(0,boundary);
const core=vm.runInNewContext(code+'\n;builtInPlants;',Object.create(null),{timeout:1000});
const start=candidates.indexOf('window.PLANT_CANDIDATES=');
assert(start>=0);
const pool=JSON.parse(candidates.slice(start+'window.PLANT_CANDIDATES='.length).trim().replace(/;$/,''));
const records=[...core,...pool];
assert.equal(core.length,16);assert.equal(pool.length,180);
assert.equal(new Set(records.map(r=>r.id)).size,196);
const quote=x=>"'"+String(x).replaceAll("'","''")+"'";
const key=x=>x.normalize('NFKC').toLowerCase().replace(/[‘’]/g,"'").replace(/\s+/g,' ').trim();
const source='garden-os main 6860afa: legacy Plant Engine; tier retained, not independently reverified';
let sql='-- Generated from original 196 records. Re-running is non-destructive.\n';
for(const r of records){
 const tier=r.origin==='core'?'CORE':'CANDIDATE';
 const values=[r.id,r.name,r.latin,key(r.latin),tier,JSON.stringify(r),source].map(quote).join(',');
 sql+='INSERT OR IGNORE INTO plant_records(id,name,latin,identity_key,tier,payload,source_ref) VALUES('+values+');\n';
 sql+='INSERT OR IGNORE INTO plant_revisions(plant_id,revision,payload,source_ref) SELECT id,revision,payload,source_ref FROM plant_records WHERE id='+quote(r.id)+';\n';
}
process.stdout.write(sql);
