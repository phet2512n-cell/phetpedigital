/* Lesson 3: preserve answers until a server receipt confirms the save. */
async function vb3Submit(endpoint,payload,kind) {
 const key='vb3:'+kind+':'+payload.class+':'+payload.studentId;
 const savedKey=key+':confirmed', pendingKey=key+':pending';
 if(localStorage.getItem(savedKey)==='1') return {success:true,alreadySubmitted:true};
 let pending; try{pending=JSON.parse(localStorage.getItem(pendingKey)||'null');}catch(e){}
 if(!pending){
  const token=Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,'0')).join('');
  pending={token,payload:{...payload,receiptToken:token},created:Date.now()};
  localStorage.setItem(pendingKey,JSON.stringify(pending));
  try{await fetch(endpoint,{method:'POST',mode:'no-cors',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify(pending.payload)});}catch(e){}
 }
 const isWorksheet=kind==='mindmap'||kind==='worksheet';
 const prefix=isWorksheet?'vbWorksheetReceipt_':'vbQuizReceipt_', param=isWorksheet?'receipt':'quizReceipt';
 function poll(){return new Promise(resolve=>{
  const name=prefix+pending.token, tag=document.createElement('script');let done=false;
  const finish=v=>{if(done)return;done=true;clearTimeout(timer);delete window[name];tag.remove();resolve(v);};
  const timer=setTimeout(()=>finish(null),6000);window[name]=finish;tag.onerror=()=>finish(null);
  tag.src=endpoint+'?'+param+'='+pending.token+'&check='+Date.now();document.head.appendChild(tag);
 });}
 let result=null;for(let n=0;n<3&&!result;n++)result=await poll();
 if(!result)return {success:false,pending:true,message:'ยังไม่ได้รับหลักฐานยืนยัน คำตอบยังเก็บในเครื่องนี้ กดตรวจสถานะเดิมได้โดยไม่ส่งคำตอบซ้ำ'};
 if(result.success){localStorage.setItem(savedKey,'1');localStorage.removeItem(pendingKey);}
 else localStorage.removeItem(pendingKey);
 return result;
}
function vb3Student(){
 const value=id=>document.getElementById(id).value.trim();
 const p={name:value('name'),class:value('class'),no:value('no'),studentId:value('studentId')};
 if(!p.name||!p.class||!p.no||!/^\d+$/.test(p.studentId))throw Error('กรุณากรอกชื่อ ห้อง เลขที่ และเลขประจำตัวนักเรียนให้ครบ');
 return p;
}
function vb3SaveDraft(){
 const fields=Array.from(document.querySelectorAll('input:not([type=radio]),select,textarea')).filter(x=>x.id);
 const p=Object.fromEntries(fields.map(x=>[x.id,x.value]));
 localStorage.setItem('vb3:draft:'+location.pathname,JSON.stringify(p));
}
function vb3RestoreDraft(){
 try{const p=JSON.parse(localStorage.getItem('vb3:draft:'+location.pathname)||'{}');for(const [id,v] of Object.entries(p)){const e=document.getElementById(id);if(e)e.value=v;}}catch(e){}
 document.querySelectorAll('input,select,textarea').forEach(e=>e.addEventListener('input',vb3SaveDraft));
}
