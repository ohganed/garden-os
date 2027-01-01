/* Garden OS visual workflow: user-driven sharing, no network image upload. */
(() => {
  'use strict';
  const dialog=document.getElementById('visualDialog');
  const host=document.createElement('section');
  host.className='visual-step';
  host.innerHTML=`<div style="grid-column:1/-1"><h3>AI画像ワークフロー</h3>
  <p>作成する時点を指定し、AIに依頼。戻ったら画像を取り込むだけです。</p>
  <label for="gw-target">保存する時点</label><select id="gw-target"><option value="comparison">植え付け直後・5案比較</option><option value="0">1か月後</option><option value="1">2か月後</option><option value="2">3か月後</option><option value="3">6か月後</option><option value="4">1年後</option></select>
  <div style="display:flex;flex-wrap:wrap;gap:8px;margin:12px 0">
  <button type="button" class="primary" id="gw-chat">依頼文をコピーしてChatGPTを開く</button>
  <button type="button" class="ghost" id="gw-share">依頼文・参照写真を共有</button></div>
  <p id="gw-status" role="status" aria-live="polite"></p>
  <details style="margin:10px 0"><summary>AIへの依頼文を確認・手動コピー</summary>
  <label for="gw-prompt">選択した時点の依頼文</label><textarea id="gw-prompt" readonly rows="5" style="width:100%;box-sizing:border-box"></textarea>
  <button type="button" class="ghost" id="gw-select-prompt">依頼文を全選択</button></details>
  <div id="gw-drop" tabindex="0" style="border:2px dashed #739681;border-radius:12px;padding:12px"><b>生成画像を取り込む</b><p>コピーした画像を貼り付けるか、写真／ファイルを選択。Mac・iPadではドラッグもできます。</p>
  <div style="display:flex;flex-wrap:wrap;gap:8px"><button type="button" class="primary" id="gw-paste">クリップボードから貼り付け</button><label class="ghost" style="padding:10px;cursor:pointer">写真・ファイルを選択<input id="gw-file" type="file" accept="image/*" style="display:block;max-width:100%"></label></div>
  <button type="button" class="ghost" id="gw-clear" style="margin-top:10px">依頼の記録を解除</button></div>
  <small>AI生成は外部ChatGPTで行います。自動送信・有料API・写真のクラウド保存はありません。参照写真の共有は選択した相手に送る操作です。</small></div>`;
  dialog.querySelector('.visual-flow').prepend(host);
  const $=id=>document.getElementById(id), target=$('gw-target'), status=$('gw-status');
  const storageKey='plant-engine-visual-job-v1';
  let job=null,busy=false,referencePhoto=null;
  try{job=JSON.parse(localStorage.getItem(storageKey)||'null');}catch{}
  const validTarget=t=>t==='comparison'||/^[0-4]$/.test(t);
  if(!job||!validTarget(job.target)||typeof job.prompt!=='string')job=null;
  const label=t=>t==='comparison'?'植え付け直後・5案比較':growthStages[Number(t)]?.[1]||'未指定';
  function persist(value){try{if(value)localStorage.setItem(storageKey,JSON.stringify(value));else localStorage.removeItem(storageKey);}catch{}job=value;}
  function show(message){status.textContent=message|| (job?'未完了の依頼：'+label(job.target):'保存先を選択してAIへ依頼してください。');}
  function promptFor(t){if(t==='comparison')return buildVisualPrompt();el('growthStageSelect').value=t;return buildGrowthPrompt();}
  function preview(){try{$('gw-prompt').value=job&&job.target===target.value?job.prompt:(validTarget(target.value)?promptFor(target.value):'');}catch{$('gw-prompt').value='';}}
  function prepare(){if(busy||!validTarget(target.value))return null;const t=target.value,prompt=promptFor(t);if(!prompt){show('先に採用する植物を選択してください。');return null;}
    if(job&&job.target!==t&&!confirm('前の未完了依頼を、新しい依頼に切り替えますか？'))return null;
    const next={target:t,prompt,createdAt:new Date().toISOString()};persist(next);preview();show('依頼中：'+label(t)+'。生成画像をこの枠へ取り込みます。');return next;}
  function disable(value){busy=value;for(const id of ['gw-target','gw-chat','gw-share','gw-paste','gw-file','gw-clear'])$(id).disabled=value;}
  async function refreshPhoto(){try{referencePhoto=await loadPhoto();}catch{referencePhoto=null;}}
  function resetOnOpen(){if(job)target.value=job.target;show();preview();refreshPhoto();}
  el('openVisualPlanner').addEventListener('click',resetOnOpen);
  el('openGrowthPlanner').addEventListener('click',resetOnOpen);
  el('makePlan').addEventListener('click',resetOnOpen);
  if(job)target.value=job.target;show();
  target.addEventListener('change',preview);
  el('visualStyle').addEventListener('change',preview);
  $('gw-select-prompt').onclick=()=>{preview();$('gw-prompt').focus();$('gw-prompt').select();};
  $('gw-chat').onclick=async()=>{const next=prepare();if(!next)return;try{
    const copy=navigator.clipboard?.writeText?navigator.clipboard.writeText(next.prompt):Promise.reject(Error('Clipboard unavailable'));
    window.open('https://chatgpt.com/','_blank','noopener,noreferrer');await copy;show('依頼文をコピーしました。ChatGPTに貼り付け、参照写真を添付してください。');
  }catch{show('コピーできませんでした。「AIへの依頼文を確認・手動コピー」から、この時点の依頼文をコピーしてください。');}};
  $('gw-share').onclick=async()=>{const next=prepare();if(!next)return;const refs=[];
    if(referencePhoto)refs.push(referencePhoto);
    if(next.target!=='comparison'&&comparisonImage)refs.push(comparisonImage);
    const files=refs.map((b,i)=>new File([b],i===0?'garden-reference.jpg':'garden-comparison.jpg',{type:b.type||'image/jpeg'}));
    const payload={title:'Garden OS '+label(next.target),text:next.prompt,files};
    try{if(!navigator.share||!navigator.canShare?.(payload)){show('この端末は文と画像の一括共有に対応していません。コピー・写真添付を使用してください。');return;}
      if(!files.length){show('現地写真が未登録です。写真を追加してから共有してください。');return;}
      if(next.target!=='comparison'&&files.length!==2){show('成長予測には現地写真と初期比較図が必要です。');return;}
      await navigator.share(payload);show('共有操作が終了しました。AIで生成後、画像を取り込んでください。');
    }catch(e){show(e.name==='AbortError'?'共有をキャンセルしました。':'共有できませんでした。コピー・写真添付を使用してください。');}};
  function verifyImage(file){return new Promise((resolve,reject)=>{if(!file||!file.type.startsWith('image/')||file.size===0||file.size>40*1024*1024)return reject(Error('画像形式またはサイズを確認してください'));const img=new Image(),url=URL.createObjectURL(file);img.onload=()=>{URL.revokeObjectURL(url);resolve()};img.onerror=()=>{URL.revokeObjectURL(url);reject(Error('この画像形式を読み込めません'))};img.src=url;});}
  async function importImage(file){
    if(busy||!file)return;const t=job?.target||target.value;
    if(!validTarget(t))return;
    if(job&&target.value!==t){show('保存先と未完了依頼が異なります。依頼を切り替えるか元の保存先を選択してください。');return;}
    if(job&&promptFor(t)!==job.prompt&&!confirm('依頼後に植栽条件が変わりました。この画像を現在の案件へ保存しますか？'))return;
    const existing=t==='comparison'?comparisonImage:growthImages[Number(t)];
    if(existing&&!confirm(label(t)+'の保存済み画像を置き換えますか？'))return;
    disable(true);
    try{await verifyImage(file);const blob=await compressConceptImage(file);
      if(t==='comparison'){await storeComparisonImage(blob);comparisonImage=blob;renderVisualUploadGrid();renderConceptBoard();}
      else{const slot=Number(t);await storeGrowthImage(slot,blob);growthImages[slot]=blob;renderGrowthUploadGrid();renderGrowthBoard();}
      persist(null);preview();show(label(t)+'の画像を端末に保存しました。');
    }catch(e){show('保存できません：'+(e.message||'画像を確認してください'));}finally{disable(false);}
  }
  $('gw-file').onchange=e=>{const file=e.target.files?.[0];e.target.value='';importImage(file);};
  $('gw-paste').onclick=async()=>{if(busy)return;try{
    if(!navigator.clipboard?.read)throw Error('clipboard unavailable');const items=await navigator.clipboard.read();
    for(const item of items){const type=item.types.find(t=>t.startsWith('image/'));if(type){await importImage(await item.getType(type));return;}}
    show('クリップボードに画像がありません。写真・ファイルを選択してください。');
  }catch{show('画像の読み取りが許可されない場合は、写真・ファイルを選択してください。');}};
  $('gw-drop').addEventListener('paste',e=>{const file=Array.from(e.clipboardData?.files||[]).find(f=>f.type.startsWith('image/'));if(file){e.preventDefault();importImage(file);}});
  $('gw-drop').addEventListener('dragover',e=>e.preventDefault());
  $('gw-drop').addEventListener('drop',e=>{e.preventDefault();importImage(e.dataTransfer.files?.[0]);});
  $('gw-clear').onclick=()=>{persist(null);preview();show('依頼記録を解除しました。保存済み画像は変更されていません。');};
})();
