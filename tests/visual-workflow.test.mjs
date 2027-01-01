import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const elements=new Map(),stored=new Map(),written=[];
const get=id=>{if(!elements.has(id))elements.set(id,{value:'',textContent:'',addEventListener(){},querySelector(){return {prepend(){}}}});return elements.get(id);};
get('gw-target').value='comparison';
let opened='',clipboard='',saved=[],confirmAnswer=true;
const context={document:{getElementById:get,createElement:()=>({})},el:get,
 localStorage:{getItem:k=>stored.get(k)||null,setItem:(k,v)=>stored.set(k,v),removeItem:k=>stored.delete(k)},growthStages:[['1M','1か月後'],['2M','2か月後'],['3M','3か月後'],['6M','6か月後'],['1Y','1年後']],
 buildVisualPrompt:()=> 'comparison prompt',buildGrowthPrompt:()=> 'growth '+get('growthStageSelect').value,loadPhoto:async()=>null,
 navigator:{clipboard:{writeText:async v=>clipboard=v,read:async()=>[{types:['image/png'],getType:async()=>new Blob(['x'],{type:'image/png'})}]}},window:{open:u=>opened=u},
 confirm:()=>confirmAnswer,comparisonImage:null,growthImages:Array(5).fill(null),File,URL:{createObjectURL:()=> 'blob:test',revokeObjectURL(){}},
 Image:class{set src(v){queueMicrotask(()=>this.onload())}},compressConceptImage:async f=>f,
 storeComparisonImage:async b=>saved.push('comparison'),storeGrowthImage:async (i,b)=>saved.push(i),
 renderVisualUploadGrid(){},renderConceptBoard(){},renderGrowthUploadGrid(){},renderGrowthBoard(){} };
vm.runInNewContext(readFileSync('plant-engine/visual-workflow.js','utf8'),context);
get('gw-target').value='2';await get('gw-chat').onclick();
assert.equal(opened,'https://chatgpt.com/');assert.equal(clipboard,'growth 2');assert.equal(get('gw-prompt').value,'growth 2');
assert.equal(JSON.parse(stored.get('plant-engine-visual-job-v1')).target,'2');
get('gw-target').value='1';await get('gw-paste').onclick();assert.equal(saved.length,0);
get('gw-target').value='2';await get('gw-paste').onclick();assert.deepEqual(saved,[2]);assert.equal(stored.has('plant-engine-visual-job-v1'),false);
get('gw-target').value='2';confirmAnswer=false;await get('gw-paste').onclick();assert.deepEqual(saved,[2]);
assert.match(get('gw-status').textContent,/保存しました/);
get('gw-target').value='4';context.navigator.clipboard.writeText=async()=>{throw Error('denied')};
await get('gw-chat').onclick();assert.equal(get('gw-prompt').value,'growth 4');
assert.match(get('gw-status').textContent,/手動コピー/);assert.equal(opened,'https://chatgpt.com/');
console.log('PASS: target persistence, mismatched destination blocked, import, overwrite cancellation');
