/* Animazione Manager — motore locale, nessuna dipendenza. Importi in centesimi. */
(function(root,factory){const api=factory();if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.AM=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const TYPES=['Animazione','Evento','Mascotte','Hulk','Realtà virtuale','Accompagnamento','Commissioni','Montaggio','Smontaggio','Consegne','Disturbo','Cerimonia','Altro'];
const QUICK=[['Distanza',500,'pay'],['Cerimonia',500,'pay'],['Ora aggiuntiva',500,'pay'],['Montaggio',700,'pay'],['Smontaggio',700,'pay'],['Benzina',null,'refund'],['Parcheggio',null,'refund'],['Autostrada',null,'refund'],['AdBlue',null,'refund'],['Utilizzo della macchina',null,'refund'],['Altro supplemento',null,'pay']];
const defaultTariffs=()=>({'Animazione':{mode:'duration',rates:{60:1000,120:2000,180:2500}},'Mascotte':{mode:'duration',rates:{60:1000,120:2000,180:2500}},'Hulk':{mode:'duration',rates:{60:3000}},'Accompagnamento':{mode:'fixed',cents:1000},'Commissioni':{mode:'hourly',cents:500},'Montaggio':{mode:'hourly',cents:700},'Smontaggio':{mode:'hourly',cents:700}});
const animationType=t=>t==='Animazione'||t==='Evento';
const splitType=t=>animationType(t)||t==='Hulk'||t==='Mascotte';
const overtimeRate=(state,t)=>t==='Hulk'?1000:state.profile?.extraHour??500;
const LEVELS=['Base','Silver','Gold'];
const defaultProfile=()=>({name:'',level:'Silver',baseAnimation:2500,extraHour:500,tariffRevision:2,preventZoom:true,receiptMode:'correct'});
const fresh=()=>({version:1,profile:defaultProfile(),records:[],favorites:[],types:[...TYPES],tariffs:defaultTariffs(),lastBackup:null,revision:0});
const id=()=>globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);
const norm=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim().replace(/\s+/g,' ');
const fmt=new Intl.NumberFormat('it-IT',{style:'currency',currency:'EUR'});
const euro=c=>fmt.format((c||0)/100);
const moneyInput=c=>c==null?'':(c/100).toFixed(2).replace('.',',');
function cents(v){if(v===null||v===undefined||String(v).trim()==='')return null;let s=String(v).trim().replace(/[€\s]/g,'');if(s.includes(',')&&s.includes('.')){if(!/^-?\d{1,3}(\.\d{3})+,\d{1,2}$/.test(s))return null;s=s.replace(/\./g,'');}s=s.replace(',','.');if(!/^-?\d+(?:\.\d{1,2})?$/.test(s))return null;const negative=s.startsWith('-');const [a,b='']=s.replace('-','').split('.');const n=Number(a)*100+Number(b.padEnd(2,'0'));return Number.isSafeInteger(n)&&n<=10000000000?(negative?-n:n):null;}
function minutes(v){if(v==null||String(v).trim()==='')return null;const s=String(v).replace(',','.').trim();if(/^\d{1,3}:\d{2}$/.test(s)){const [h,m]=s.split(':').map(Number);return m<60&&h<=168?h*60+m:null;}if(!/^\d+(?:\.\d{1,3})?$/.test(s))return null;const n=Number(s);return n>=0&&n<=168?Math.round(n*60):null;}
const hours=m=>m==null?'—':(Math.round(m/60*100)/100).toLocaleString('it-IT',{maximumFractionDigits:2})+' h';
function dateISO(y,m,d){let year=String(y).length===2?2000+Number(y):Number(y),mo=Number(m),day=Number(d);if(year<1900||year>2199||!Number.isInteger(mo)||!Number.isInteger(day))return null;let a=new Date(Date.UTC(year,mo-1,day));return a.getUTCFullYear()===year&&a.getUTCMonth()===mo-1&&a.getUTCDate()===day?String(year).padStart(4,'0')+'-'+String(mo).padStart(2,'0')+'-'+String(day).padStart(2,'0'):null;}
function parseDate(s){if(!s)return null;let m=String(s).match(/^(\d{4})-(\d{2})-(\d{2})$/);if(m)return dateISO(m[1],m[2],m[3]);m=String(s).match(/^(\d{1,2})[\/.](\d{1,2})[\/.](\d{2}|\d{4})$/);return m?dateISO(m[3],m[2],m[1]):null;}
function today(){const d=new Date();return dateISO(d.getFullYear(),d.getMonth()+1,d.getDate());}
const dateLabel=s=>parseDate(s)?s.split('-').reverse().join('/'):'—';
const monthLabel=s=>new Date(Number(s.slice(0,4)),Number(s.slice(5,7))-1,1).toLocaleDateString('it-IT',{month:'long',year:'numeric'});
function duration(start,end){if(!/^\d\d:\d\d$/.test(start||'')||!/^\d\d:\d\d$/.test(end||''))return null;const toM=s=>{let [h,m]=s.split(':').map(Number);return h<24&&m<60?h*60+m:null;};const a=toM(start),b=toM(end);return a==null||b==null?null:(b-a+1440)%1440;}
const quickExtras=(state,type='Animazione')=>[...QUICK.map(q=>q[0]==='Cerimonia'?[q[0],state.profile?.level==='Gold'?1000:500,q[2]]:q[0]==='Ora aggiuntiva'?[q[0],overtimeRate(state,type),q[2]]:[...q]),['Montaggio dopo le 23',900,'pay'],['Smontaggio dopo le 23',900,'pay']];
function tariffBase(state,type,m){
 const key=animationType(type)?'Animazione':type,t=Object.hasOwn(state.tariffs,key)?state.tariffs[key]:null;if(!t)return null;
 const premium=animationType(type)&&state.profile?.level!=='Base'?500:0;
 if(t.mode==='fixed')return t.cents+premium;
 if(t.mode==='hourly'&&m!=null)return Math.round(t.cents*m/60)+premium;
 if(t.mode==='duration'&&m!=null){
  const rates={...t.rates};if(animationType(type)&&Object.hasOwn(rates,180))rates[180]=state.profile?.baseAnimation??rates[180];
  if(Object.hasOwn(rates,m))return rates[m]+premium;
  const max=Math.max(...Object.keys(rates).map(Number));if(splitType(type)&&Number.isFinite(max)&&m>max)return rates[max]+Math.round(overtimeRate(state,type)*(m-max)/60)+premium;
 }
 return null;
}
const nightMinutes=(start,end)=>{let n=duration(start,end);if(n==null)return 0;let [h,min]=start.split(':').map(Number),a=h*60+min;let total=0;for(let i=0;i<n;i++){let t=(a+i)%1440;if(t>=1380||t<360)total++;}return total;};
const distanceTotal=r=>(r.extras||[]).filter(e=>e.kind==='pay'&&/^distanza\b/i.test(e.label||'')).reduce((n,e)=>n+(e.cents||0),0);
function suggestion(state,type,baseMinutes,start='',end='',extraMinutes=0,night=false){
 const t=state.tariffs[animationType(type)?'Animazione':type],m=baseMinutes==null?null:baseMinutes+(splitType(type)?0:extraMinutes);
 if(splitType(type)){const base=tariffBase(state,type,baseMinutes),extra=Math.round(overtimeRate(state,type)*extraMinutes/60);return {base,extra,extraMinutes};}
 if(['Montaggio','Smontaggio'].includes(type)&&t?.mode==='hourly'&&m!=null&&(night||start&&end)){const n=night?m:Math.min(m,nightMinutes(start,end)),normal=m-n;return {base:Math.round((normal*t.cents+n*900)/60),extra:0,extraMinutes:0,nightMinutes:n};}
 return {base:tariffBase(state,type,m),extra:0,extraMinutes:0};
}
function tariff(state,type,m){const x=suggestion(state,type,m);return x.base==null?null:x.base+x.extra;}
const historicalId=r=>String(r.notes||'').match(/\[Chiusura storica: ([^\]\s]+)\]/)?.[1]||'';
const isReconciliation=r=>r.kind==='adjust'&&(!!r.adjustFor||String(r.notes||'').includes('[Rettifica storica]'));
function historicallySettled(s,r){const id=historicalId(r);if(!id)return false;const receipt=s.records.find(x=>x.kind==='receipt'&&x.id===id);return !!receipt&&s.records.filter(x=>x.kind!=='receipt'&&historicalId(x)===id).reduce((sum,x)=>sum+amounts(x).delta,0)===receipt.cents;}
function amounts(r){if(r.kind==='receipt')return {pay:0,refund:0,adjust:0,received:r.cents,excess:r.excess||0,delta:-(r.cents||0)+(r.excess||0),pending:0};if(r.kind==='adjust'&&r.adjustFor){const d=r.adjustKind==='refund'?r.cents:-r.cents;return {pay:0,refund:0,adjust:0,receiptCorrection:d,received:0,delta:d,pending:0};}if(isReconciliation(r)){const d=r.adjustKind==='refund'?r.cents:-r.cents;return {pay:0,refund:0,adjust:0,reconciliation:d,received:0,delta:d,pending:0};}if(r.kind==='adjust')return {pay:0,refund:r.adjustKind==='refund'?r.cents:0,adjust:r.adjustKind==='refund'?0:-r.cents,received:0,delta:r.adjustKind==='refund'?r.cents:-r.cents,pending:0};let extraPay=0,refund=0;for(const e of Array.isArray(r.extras)?r.extras:[]){if(e?.kind==='refund')refund+=e.cents||0;else extraPay+=e?.cents||0;}let p=(r.base??0)+extraPay,c=r.confirmed&&r.base!=null;return {pay:c?p:0,refund,adjust:0,received:0,delta:(c?p:0)+refund,pending:c?0:p};}
function compare(a,b){return a.date.localeCompare(b.date)||String(a.created||'').localeCompare(String(b.created||''))||(a.adjustFor||a.id).localeCompare(b.adjustFor||b.id)||Number(!a.adjustFor)-Number(!b.adjustFor)||a.id.localeCompare(b.id);}
const ordered=s=>[...s.records].sort(compare);
const balance=s=>s.records.reduce((n,r)=>n+amounts(r).delta,0);
function ledger(s){let value=0;return ordered(s).map(r=>{let before=value;value+=amounts(r).delta;return {record:r,before,after:value};});}
// The recognized excess is fixed on each receipt, not recomputed against later work.
function receiptScope(s,r,edit=''){
 if(!parseDate(r.date))return {records:[],remaining:new Map()};
 const old=s.records.find(x=>x.id===edit&&x.kind==='receipt'),ref={date:r.date,created:old?.created||'9999',id:edit||'~'};
 const scoped={...s,records:ordered(s).filter(x=>x.id!==edit&&(!edit||x.adjustFor!==edit)&&compare(x,ref)<0)};
 const remaining=collection(scoped);return {records:scoped.records.filter(x=>x.kind!=='receipt'&&!x.adjustFor&&remaining.get(x.id)?.remaining>0),remaining};
}
function receiptOriginal(s,r,edit=''){
 if(!parseDate(r.date))return null;
 const old=s.records.find(x=>x.id===edit&&x.kind==='receipt');
 const ref={date:r.date,created:old?.created||'9999',id:edit||'~'};
 const before=ordered(s).filter(x=>x.id!==edit&&(!edit||x.adjustFor!==edit)&&compare(x,ref)<0).reduce((n,x)=>n+amounts(x).delta,0);
 const linked=(r.links||[]).reduce((n,l)=>n+l.cents,0);
 return Math.max(0,before,linked);
}
function receiptExpected(s,r,edit=''){return validMoney(r.dueOverride)?r.dueOverride:receiptOriginal(s,r,edit);}
function receiptDueDelta(s,r,edit=''){
 if(r.dueItems?.length)return r.dueItems.reduce((n,x)=>n+x.expected-x.original,0);if(!validMoney(r.dueOverride))return 0;
 const old=s.records.find(x=>x.id===edit&&x.kind==='receipt');
 if(old&&old.dueOverride===r.dueOverride&&old.date===r.date&&JSON.stringify(old.links)===JSON.stringify(r.links))return old.dueDelta||0;
 return r.dueOverride-(receiptOriginal(s,r,edit)??0);
}
function receiptExcess(s,r,edit=''){
 if(r.excessMode!=='correct'||!validMoney(r.cents)||!parseDate(r.date))return 0;
 const old=s.records.find(x=>x.id===edit&&x.kind==='receipt');
 if(old&&old.excessMode==='correct'&&old.cents===r.cents&&old.date===r.date&&(old.dueOverride??null)===(r.dueOverride??null)&&JSON.stringify(old.links)===JSON.stringify(r.links))return old.excess||0;
 return Math.max(0,r.cents-receiptExpected(s,r,edit));
}
function receiptCheck(s,r,edit=''){
 const expected=receiptExpected(s,r,edit),received=validMoney(r.cents)?r.cents:null;
 return {expected,received,difference:expected==null||received==null?null:received-expected};
}
function allocated(s,recordId,exclude=''){return s.records.filter(r=>r.kind==='receipt'&&r.id!==exclude).reduce((sum,r)=>sum+(r.links||[]).filter(l=>l.id===recordId).reduce((v,l)=>v+l.cents,0),0);}
function paymentStatus(s,r){if(historicallySettled(s,r))return 'Associato / saldato';if(r.kind==='service'&&!r.confirmed)return 'Da confermare';const a=amounts(r),n=allocated(s,r.id);if(!n)return 'Non associato';if(n<a.delta)return 'Parziale';return 'Associato / saldato';}
function collection(s){const result=new Map(),settled=new Set(),closedReceipts=new Set(),groups=new Map();for(const r of s.records){const k=historicalId(r);if(r.kind!=='receipt'&&k){if(!groups.has(k))groups.set(k,[]);groups.get(k).push(r);}}for(const r of s.records.filter(x=>x.kind==='receipt')){const group=groups.get(r.id);if(group&&group.reduce((n,x)=>n+amounts(x).delta,0)===r.cents){closedReceipts.add(r.id);for(const x of group)settled.add(x.id);}}
let pool=0;const rs=ordered(s).filter(r=>r.kind!=='receipt'),targets=new Map(rs.map(r=>[r.id,r])),adjusted=new Map(),attachedCorrections=new Set();
for(const r of rs){const t=targets.get(r.adjustTarget);if(r.adjustFor&&t&&!t.adjustFor&&!settled.has(t.id)&&amounts(t).delta>=0){attachedCorrections.add(r.id);adjusted.set(t.id,(adjusted.get(t.id)||0)+amounts(r).delta);}}
for(const r of rs){const a=amounts(r),delta=attachedCorrections.has(r.id)?0:a.delta+(adjusted.get(r.id)||0),total=Math.max(0,delta),closed=settled.has(r.id)||attachedCorrections.has(r.id);result.set(r.id,{total,remaining:closed?0:total,explicit:0,inferred:0,closed,pending:r.kind==='service'&&!r.confirmed&&!closed});if(!closed&&delta<0)pool-=delta;}
for(const r of s.records.filter(x=>x.kind==='receipt'&&!closedReceipts.has(x.id))){let left=r.cents-(r.excess||0);for(const l of r.links||[]){const c=result.get(l.id);if(c&&!c.closed){let a=Math.min(left,l.cents,c.remaining);c.remaining-=a;c.explicit+=a;left-=a;}}pool+=left;}
for(const r of rs){const c=result.get(r.id);if(!c.closed&&c.remaining>0&&pool>0){const v=Math.min(c.remaining,pool);c.remaining-=v;c.inferred+=v;pool-=v;}c.status=c.remaining>0?(c.remaining<c.total?'Parziale':'Da riscuotere'):c.pending?'Da confermare':c.closed||c.total>0?'Saldato':'Altro movimento';}
return result;}
function metrics(s,filter=()=>true){let m={pay:0,refund:0,adjust:0,received:0,delta:0,pending:0,pendingCount:0,services:0,minutes:0,knownHours:0,knownPay:0,unallocated:0,refundOutstanding:0,reconciliation:0,receiptCorrection:0,excess:0};for(const r of s.records){if(!filter(r))continue;let a=amounts(r);for(const k of ['pay','refund','adjust','received','delta','pending'])m[k]+=a[k];m.reconciliation+=a.reconciliation||0;m.receiptCorrection+=a.receiptCorrection||0;m.excess+=a.excess||0;if(r.kind==='service'){m.services++;const work=(r.extras||[]).reduce((n,e)=>n+(e.workMinutes||0),0);m.minutes+=(r.minutes??0)+work;if(r.minutes!=null&&r.confirmed){m.knownHours+=r.minutes+work;m.knownPay+=a.pay;}if(!r.confirmed&&!historicallySettled(s,r))m.pendingCount++;}if(r.kind==='receipt')m.unallocated+=Math.max(0,r.cents-(r.excess||0)-(r.links||[]).reduce((sum,l)=>sum+l.cents,0));if(a.refund&&!historicallySettled(s,r))m.refundOutstanding+=Math.max(0,a.refund-allocated(s,r.id));}return m;}
function validateRecord(r){const err=[];if(!r||!['service','receipt','adjust'].includes(r.kind))return ['Tipo movimento non valido'];if(!parseDate(r.date))err.push('Data valida obbligatoria');if(r.kind==='service'){if(typeof r.type!=='string'||!r.type.trim())err.push('Tipologia obbligatoria');if(r.base!=null&&(!validMoney(r.base)))err.push('Compenso non valido');if(r.confirmed&&r.base==null)err.push('Compenso obbligatorio per confermare');if((r.baseMinutes!=null||r.extraMinutes!=null)&&(!Number.isInteger(r.baseMinutes)||r.baseMinutes<0||!Number.isInteger(r.extraMinutes)||r.extraMinutes<0||r.minutes!==r.baseMinutes+r.extraMinutes))err.push('Ore base ed extra non valide');if(r.minutes!=null&&(!Number.isInteger(r.minutes)||r.minutes<0||r.minutes>10080))err.push('Ore non valide');if(!Array.isArray(r.extras)||r.extras.some(e=>!validMoney(e?.cents)||!['pay','refund'].includes(e?.kind)||typeof e?.label!=='string'||!e.label.trim()||(e.workMinutes!=null&&(!Number.isInteger(e.workMinutes)||e.workMinutes<0||e.workMinutes>10080))))err.push('Extra non validi');if(r.start&&!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(r.start))err.push('Orario di inizio non valido');if(r.end&&!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(r.end))err.push('Orario di fine non valido');}else{if(!validMoney(r.cents)||r.cents===0)err.push('Importo positivo obbligatorio');if(r.kind==='adjust'&&!['refund','deduction','expense'].includes(r.adjustKind))err.push('Natura movimento non valida');if(r.kind==='receipt'&&r.dueItems!=null&&(!Array.isArray(r.dueItems)||r.dueItems.some(x=>!x||typeof x.id!=='string'||!x.id||!validMoney(x.original)||!validMoney(x.expected))||new Set(r.dueItems.map(x=>x.id)).size!==r.dueItems.length||(r.dueItems.length&&(r.dueOverride==null||r.dueItems.reduce((n,x)=>n+x.expected-x.original,0)!==(r.dueDelta||0)))))err.push('Rettifiche per movimento non valide');if(r.kind==='receipt'&&((r.dueOverride!=null&&!validMoney(r.dueOverride))||(r.dueDelta!=null&&(!Number.isSafeInteger(r.dueDelta)||Math.abs(r.dueDelta)>10000000000||(r.dueOverride==null&&r.dueDelta!==0)))))err.push('Dovuto previsto non valido');if(r.kind==='receipt'&&((r.excessMode!=null&&!['correct','advance'].includes(r.excessMode))||(r.excess!=null&&(!validMoney(r.excess)||r.excess>r.cents||(r.excess>0&&r.excessMode!=='correct')))))err.push('Eccedenza non valida');if(r.kind==='receipt'&&(!Array.isArray(r.links)||r.links.some(l=>typeof l.id!=='string'||!validMoney(l.cents)||!l.cents)||new Set(r.links.map(l=>l.id)).size!==r.links.length||r.links.reduce((x,l)=>x+l.cents,0)>Math.min(r.cents-(r.excess||0),r.dueOverride??Infinity)))err.push('Associazioni superiori al pagamento o non valide');}return err;}
const validMoney=n=>Number.isSafeInteger(n)&&n>=0&&n<=10000000000;
function normalizedRecord(r){const o={id:typeof r.id==='string'&&r.id?r.id:id(),kind:r.kind,date:parseDate(r.date)||r.date,created:typeof r.created==='string'?r.created:new Date().toISOString(),notes:String(r.notes??'')};if(r.kind==='service')Object.assign(o,{type:norm(r.type)==='spettacolo'?'Hulk':String(r.type??''),place:String(r.place??''),minutes:r.minutes??null,baseMinutes:r.baseMinutes??null,extraMinutes:r.extraMinutes??null,start:String(r.start??''),end:String(r.end??''),night:r.night===true,base:r.base??null,confirmed:r.confirmed===true,extras:Array.isArray(r.extras)?r.extras.map(e=>({label:String(e.label??''),kind:e.kind,cents:e.cents,...(e.workMinutes!=null?{workMinutes:e.workMinutes}:{})})):[]});else if(r.kind==='receipt')Object.assign(o,{cents:r.cents,excessMode:r.excessMode??'advance',excess:r.excess??0,dueOverride:r.dueOverride??null,dueDelta:r.dueDelta??0,dueItems:Array.isArray(r.dueItems)?r.dueItems.map(x=>({id:x.id,original:x.original,expected:x.expected})):[],method:String(r.method??''),links:Array.isArray(r.links)?r.links.map(l=>({id:l.id,cents:l.cents})):[]});else Object.assign(o,{adjustKind:r.adjustKind,cents:r.cents,label:String(r.label??''),...(typeof r.adjustFor==='string'&&r.adjustFor?{adjustFor:r.adjustFor,...(typeof r.adjustTarget==='string'&&r.adjustTarget?{adjustTarget:r.adjustTarget}:{})}:{})});const errors=validateRecord(o);if(errors.length)throw Error(errors.join('; '));return o;}
function syncReceiptAdjustments(records){
 const plain=records.filter(r=>!r.adjustFor),derived=[],names=new Map(plain.map(r=>[r.id,r]));
 for(const r of plain){if(r.kind!=='receipt')continue;
  const items=r.dueItems?.length?r.dueItems.map((x,i)=>({target:x.id,delta:x.expected-x.original,original:x.original,expected:x.expected,index:i})):r.dueDelta?[{delta:r.dueDelta,expected:r.dueOverride}]:[];
  for(const x of items){if(!x.delta)continue;const target=names.get(x.target);
   derived.push({id:'receipt-adjustment-'+r.id+(x.target?'-'+encodeURIComponent(x.target):''),kind:'adjust',date:r.date,created:r.created,notes:x.target?'Importo concordato per '+(target?.place||target?.label||target?.type||'movimento')+': '+euro(x.original)+' → '+euro(x.expected)+'.':'Differenza concordata sul dovuto della riscossione. Dovuto previsto: '+euro(x.expected)+'.',adjustKind:x.delta>0?'refund':'deduction',cents:Math.abs(x.delta),label:'Rettifica riscossione'+(target?' · '+(target.place||target.label||target.type||'movimento'):''),adjustFor:r.id,...(x.target?{adjustTarget:x.target}:{})});
  }
 }
 const removed=new Set(records.filter(r=>r.adjustFor&&!derived.some(d=>d.id===r.id)).map(r=>r.id));
 return [...plain,...derived].map(r=>r.kind==='receipt'&&removed.size?{...r,links:r.links.filter(l=>!removed.has(l.id))}:r);
}
function setRecord(state,r){const v=normalizedRecord(r);const s={...state,records:[...state.records]};const i=s.records.findIndex(x=>x.id===v.id);if(i>=0){v.created=s.records[i].created;s.records[i]=v;}else s.records.push(v);if(v.kind==='service'&&i<0&&!s.types.includes(v.type))s.types=[...s.types,v.type];s.records=syncReceiptAdjustments(s.records);return s;}
function removeRecord(state,key){if(state.records.some(r=>r.id===key&&r.adjustFor))return state;const ids=new Set([key]);if(state.records.some(r=>r.id===key&&r.kind==='receipt'))for(const r of state.records)if(r.adjustFor===key||(isReconciliation(r)&&historicalId(r)===key))ids.add(r.id);return {...state,records:syncReceiptAdjustments(state.records.filter(r=>!ids.has(r.id)).map(r=>r.kind==='receipt'?{...r,links:r.links.filter(l=>!ids.has(l.id))}:r))};}
// Presets are separate from the ledger: never create a financial movement until the user saves.
function favoriteFromRecord(r,name='',key=id()){
 if(r?.kind!=='service')throw Error('Scegli un servizio da salvare come preferito.');
 const template=normalizedRecord({...r,id:undefined,created:undefined,date:today(),notes:'',extras:(r.extras||[]).filter(e=>e.kind==='pay')});
 delete template.id;delete template.created;delete template.date;delete template.notes;delete template.kind;
 const label=String(name||[template.type,template.place,template.minutes==null?'':hours(template.minutes)].filter(Boolean).join(' · ')).trim().slice(0,120);
 if(!label)throw Error('Nome del preferito mancante.');
 return {id:key,name:label,template};
}
function normalizedFavorite(f){if(!f||typeof f.id!=='string'||!f.id||typeof f.name!=='string'||!f.name.trim()||!f.template)throw Error('Preferito non valido');return favoriteFromRecord({kind:'service',...f.template},f.name,f.id);}
const DEFAULT_FAVORITE_ID='builtin-animation-3h';
function favoriteList(s){
 const amount=tariff(s,'Animazione',180);
 const builtIn={id:DEFAULT_FAVORITE_ID,name:'Animazione 3 ore',builtIn:true,template:{type:'Animazione',place:'',minutes:180,baseMinutes:180,extraMinutes:0,start:'',end:'',night:false,base:amount,confirmed:amount!=null,extras:[]}};
 return [builtIn,...(s.favorites||[]).filter(f=>f.id!==DEFAULT_FAVORITE_ID)];
}
function serviceFromFavorite(f){const v=normalizedFavorite(f);return {...v.template,kind:'service',date:today(),notes:'',extras:v.template.extras.map(e=>({...e}))};}
function addFavorite(s,r){const v=favoriteFromRecord(r),favorites=s.favorites||[];if(favorites.length>=100)throw Error('Massimo 100 preferiti. Rimuovine uno prima.');if(favorites.some(f=>JSON.stringify(f.template)===JSON.stringify(v.template)))throw Error('Questo servizio è già nei preferiti.');return {...s,favorites:[v,...favorites]};}
function renameFavorite(s,key,name){name=String(name||'').trim().slice(0,120);if(!name)throw Error('Inserisci un nome.');return {...s,favorites:(s.favorites||[]).map(f=>f.id===key?{...f,name}:f)};}
function removeFavorite(s,key){return {...s,favorites:(s.favorites||[]).filter(f=>f.id!==key)};}
function normalizeState(s){if(!s||s.version!==1||!Array.isArray(s.records))throw Error('Backup non compatibile (versione 1 richiesta).');if(s.records.length>100000)throw Error('Archivio troppo grande.');let n=fresh();if(s.profile&&typeof s.profile==='object'){n.profile.name=String(s.profile.name??'').trim().slice(0,80);if(LEVELS.includes(s.profile.level))n.profile.level=s.profile.level;if(validMoney(s.profile.baseAnimation))n.profile.baseAnimation=s.profile.baseAnimation;if(validMoney(s.profile.extraHour))n.profile.extraHour=s.profile.extraHour;if(typeof s.profile.preventZoom==='boolean')n.profile.preventZoom=s.profile.preventZoom;if(['correct','advance'].includes(s.profile.receiptMode))n.profile.receiptMode=s.profile.receiptMode;}n.records=syncReceiptAdjustments(s.records.map(normalizedRecord));if(Array.isArray(s.favorites)){if(s.favorites.length>100)throw Error('Troppi preferiti nel backup');n.favorites=s.favorites.map(normalizedFavorite);if(new Set(n.favorites.map(f=>f.id)).size!==n.favorites.length)throw Error('Preferiti duplicati nel backup');}if(new Set(n.records.map(r=>r.id)).size!==n.records.length)throw Error('ID duplicati nel backup');let targets=new Set(n.records.filter(r=>r.kind!=='receipt').map(r=>r.id));if(n.records.some(r=>r.kind==='receipt'&&r.links.some(l=>!targets.has(l.id))))throw Error('Associazioni a movimenti inesistenti nel backup');if(Array.isArray(s.types))n.types=[...new Set(s.types.filter(t=>typeof t==='string'&&t.trim()&&t.length<=100))];if(!n.types.length)n.types=['Altro'];if(s.tariffs&&typeof s.tariffs==='object'){n.tariffs=Object.create(null);for(const [k,t] of Object.entries(s.tariffs)){if(!n.types.includes(k))continue;if(['hourly','fixed'].includes(t?.mode)&&validMoney(t.cents))n.tariffs[k]={mode:t.mode,cents:t.cents};else if(t?.mode==='duration'&&t.rates&&Object.entries(t.rates).every(([m,v])=>/^\d+$/.test(m)&&Number(m)<=10080&&validMoney(v)))n.tariffs[k]={mode:t.mode,rates:{...t.rates}};}}if(!s.profile?.tariffRevision&&n.tariffs.Commissioni?.mode==='hourly'&&n.tariffs.Commissioni.cents===700)n.tariffs.Commissioni={mode:'hourly',cents:500};if((s.profile?.tariffRevision||0)<2){const revised=defaultTariffs();for(const t of ['Animazione','Mascotte','Hulk']){if(!n.types.includes(t))n.types.push(t);n.tariffs[t]=revised[t];}n.profile.baseAnimation=2500;n.profile.extraHour=500;}
n.types=n.types.filter(t=>norm(t)!=='spettacolo');delete n.tariffs.Spettacolo;if(!n.types.includes('Hulk'))n.types.push('Hulk');if(!n.types.includes('Evento'))n.types.splice(Math.max(0,n.types.indexOf('Animazione')+1),0,'Evento');
n.profile.tariffRevision=2;n.lastBackup=parseDate(s.lastBackup)?s.lastBackup:null;n.revision=Number.isSafeInteger(s.revision)?s.revision:0;return n;}
const key=r=>JSON.stringify([r.kind,r.date,r.kind==='service'?norm(r.place)+'|'+norm(r.type)+'|'+r.minutes+'|'+r.base+'|'+JSON.stringify(r.extras):r.kind==='receipt'?r.cents:r.adjustKind+'|'+norm(r.label)+'|'+r.cents]);
// Local structured parsing for new services; explicit amounts always override suggestions.
const nightPattern=/\b(?:dopo\s+(?:le\s+)?23(?::00)?|notturn[oaie]|di\s+notte)\b/i;
const durationPattern=/\b(\d+(?:[.,]\d+)?)\s*(?:ore|ora|h)\b/i;
const overtimePattern=/\b(\d+(?:[.,]\d+)?)\s*(?:ore|ora|h)\s*(?:extra|aggiuntiv[ae])\b/i;
const cleanText=v=>v.replace(/\s+/g,' ').replace(/^[\s,;:-]+|[\s,;:-]+$/g,'').trim();
function parseQuickService(line,{raw,date,issues,types,state}){
 let extras=[],notes=[],s=line.replace(/(\d+(?:[.,]\d+)?)\s*\+\s*(\d+(?:[.,]\d+)?)\s*(?:ore|ora|h)\b/gi,'$1 ore $2 ore extra');
 const parts=s.split(/\s*\+\s*/);s=parts.shift();
 const pushNote=x=>{if(x&&x.trim())notes.push(x.trim());};
 const moneyPattern=/(?:€\s*(\d+(?:[.,]\d{1,2})?)|(\d+(?:[.,]\d{1,2})?)\s*€)/;
 function explicitMoney(str,allowBare=true){
  let x=str.match(moneyPattern);if(x)return {value:cents(x[1]||x[2]),rest:cleanText(str.replace(x[0],' '))};
  x=str.match(/(?:^|\s)-\s*(\d+(?:[.,]\d{1,2})?)\s*$/);if(x)return {value:cents(x[1]),rest:cleanText(str.slice(0,x.index))};
  if(allowBare){x=str.match(/(?:^|\s)(\d+(?:[.,]\d{1,2})?)\s*$/);if(x)return {value:cents(x[1]),rest:cleanText(str.slice(0,x.index))};}
  return {value:null,rest:str};
 }
 function extractDuration(str){const x=str.match(durationPattern);return {minutes:x?minutes(x[1]):null,rest:x?cleanText(str.replace(x[0],' ')):str};}
 function findType(str){let pairs=[...types.map(t=>[t,t]),['spettacolo','Hulk'],['festa','Animazione'],['eventi','Evento'],['evento','Evento']].sort((a,b)=>b[0].length-a[0].length);for(const [word,type] of pairs){const re=new RegExp('(?:^|\\s)'+word.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'(?=\\s|$)','i'),x=str.match(re);if(x)return {type,rest:cleanText(str.replace(x[0],' '))};}return {type:'',rest:str};}
 // Remove qualifying time words before scanning amounts (23 is a clock, not a compensation).
 const night=nightPattern.test(s);s=cleanText(s.replace(nightPattern,' '));
 let overtime=0,x=s.match(overtimePattern);if(x){overtime=minutes(x[1])??0;s=cleanText(s.replace(x[0],' '));}
 let h=extractDuration(s);let m=h.minutes;s=h.rest;
 const typeMatch=findType(s);let type=typeMatch.type;s=typeMatch.rest;
 let pay=explicitMoney(s,m!=null||!!type&&/(?:^|\s)-\s*\d/.test(s)),base=pay.value;s=pay.rest;
 // A trailing number without units after a recognized service is ambiguous: prefer hours for small values.
 if(m==null&&type){let z=s.match(/(?:^|\s)(\d+(?:[.,]\d+)?)\s*$/);if(z&&Number(z[1].replace(',','.'))<10&&splitType(type)){m=minutes(z[1]);s=cleanText(s.slice(0,z.index));}else if(base==null&&z&&Number(z[1].replace(',','.'))>=10){base=cents(z[1]);s=cleanText(s.slice(0,z.index));}}
 if(type==='Consegne'&&m==null&&/^\d+$/.test(s)){pushNote('Quantità indicata: '+s);s='';}
 if(!type)issues.push('Tipologia non riconosciuta o assente');
 for(let part of parts){
  part=cleanText(part);if(!part)continue;const original=part,nightExtra=nightPattern.test(part);part=cleanText(part.replace(nightPattern,' '));
  const dur=extractDuration(part);let n=dur.minutes;part=dur.rest;
  // Amount can appear before or after a recognized label.
  let amt=explicitMoney(part,true);if(amt.value==null){const head=part.match(/^(\d+(?:[.,]\d{1,2})?)\s+(.+)$/);if(head)amt={value:cents(head[1]),rest:head[2]};}
  let label=cleanText(amt.rest),value=amt.value,l=norm(label),kind='pay',canonical='',workMinutes=null;
  if(/^(?:di )?(?:ore? extra|ore? aggiuntiv[ae]|extra|aggiuntiv[ae])$/.test(l)&&n!=null&&splitType(type)){if(value==null){overtime+=n;continue;}canonical='Ore aggiuntive ('+hours(n)+')';overtime+=n;}
  else if(/\bsmontaggio\b/.test(l)||/\bmontaggio\b/.test(l)){const t=/\bsmontaggio\b/.test(l)?'Smontaggio':'Montaggio';canonical=t+(nightExtra?' dopo le 23':'')+(n!=null?' ('+hours(n)+')':'');if(n!=null){workMinutes=n;if(value==null)value=suggestion(state,t,n,'','',0,nightExtra).base;}else if(value==null)issues.push('Indica la durata di '+canonical.toLowerCase());}
  else if(/\bcommissioni\b/.test(l)){canonical='Commissioni'+(n!=null?' ('+hours(n)+')':'');if(n!=null){workMinutes=n;if(value==null)value=tariff(state,'Commissioni',n);}}
  else if(/\b(?:distanza|spostamento|dist)\b/.test(l)){canonical='Distanza'+(n!=null?' ('+hours(n)+')':'');if(value==null&&n!=null)value=Math.min(1000,Math.round(n*500/60));}
  else if(/\bcerimonia\b/.test(l)){canonical='Cerimonia';if(value==null)value=state.profile?.level==='Gold'?1000:500;}
  else if(/\b(?:benzina|diesel|gasolio|parcheggio|autostrada|adblue|macchina|rimborso|pedaggio)\b/.test(l)){kind='refund';canonical=label||'Rimborso';}
  else if(value!=null&&label){canonical=label;}else{pushNote(original);issues.push('Dettaglio da controllare: '+original);continue;}
  if(value==null)issues.push('Importo da confermare: '+canonical);
  extras.push({label:canonical,kind,cents:value,...(workMinutes!=null?{workMinutes}:{})});
 }
 if(m==null&&overtime)issues.push('Indica le ore base');
 // A Hulk or mascot duration beyond the initial package is displayed as separate overtime, unless a base amount was explicit.
 if(base==null&&m!=null&&!overtime&&type==='Hulk'&&m>60){overtime=m-60;m=60;}
 if(base==null&&m!=null&&!overtime&&type==='Mascotte'&&m>180){overtime=m-180;m=180;}
 if(base==null&&type){base=suggestion(state,type,m,'','',overtime,night).base;}
 if(overtime&&splitType(type)&&!extras.some(e=>/^Ore aggiuntive\b/i.test(e.label)))extras.unshift({label:'Ore aggiuntive ('+hours(overtime)+')',kind:'pay',cents:Math.round(overtime*overtimeRate(state,type)/60)});
 if(base==null)issues.push('Compenso da confermare');
 if(!s)issues.push('Luogo non indicato');
 if(/\?|incert|da confermare/i.test(raw))issues.push('Importo incerto');
 return {raw,issues:[...new Set(issues)],record:{kind:'service',date,type,place:cleanText(s),minutes:m==null?null:m+overtime,baseMinutes:m,extraMinutes:m==null?null:overtime,base,confirmed:base!=null&&!/\?|incert|da confermare/i.test(raw),start:'',end:'',night:night&&['Montaggio','Smontaggio'].includes(type),extras,notes:notes.join('\n')}};
}
function parseLine(text,{quick=false,types=TYPES,state=null}={}){let raw=String(text).trim(),s=raw,issues=[],date=null;let dm=s.match(/^\s*(\d{1,4}[\/.]\d{1,2}[\/.]\d{2,4}|\d{4}-\d{2}-\d{2})\s*/);if(dm){date=parseDate(dm[1]);if(!date)issues.push('Data impossibile');s=s.slice(dm[0].length).trim();}if(!date&&!dm&&quick)date=today();if(!date&&!dm)issues.push('Data da confermare');let pm=s.match(/^\/?\/?\s*(?:riscossi?|riscossione|incassati?|pagamento ricevuto|anticipo)[\s:=-]*(.*)$/i);if(pm){let dd=pm[1].match(/(?:^|\s)(\d{1,2}\/\d{1,2}\/(?:\d{4}|\d{2}))(?=\s|$)/);if(dd&&!dm){date=parseDate(dd[1]);issues=issues.filter(x=>x!=='Data da confermare');if(!date)issues.push('Data impossibile');pm[1]=pm[1].replace(dd[0],' ').trim();}let am=pm[1].match(/^€?\s*(\d+(?:[.,]\d{1,2})?)\s*€?\s*(.*)$/);let c=am?cents(am[1]):null;if(c==null||c===0)issues.push('Importo da confermare');return {raw,issues,record:{kind:'receipt',date,cents:c,method:'',notes:am?.[2]||'',links:[],...(/^\/?\/?\s*anticipo\b/i.test(s)?{excessMode:'advance'}:{})}};}
let adj=s.match(/^(rimborso|trattenuta|spesa)\s+(.*?)(?:\s*[-:]\s*|\s+)(\d+(?:[.,]\d{1,2})?)\s*€?$/i);
if(adj){return {raw,issues,record:{kind:'adjust',date,adjustKind:({'rimborso':'refund','trattenuta':'deduction','spesa':'expense'})[norm(adj[1])],label:adj[2],cents:cents(adj[3]),notes:''}};}
if(quick)return parseQuickService(s,{raw,date,issues,types,state:state||fresh()});
let extras=[],parts=s.split(/\s*\+\s*/);s=parts.shift();
for(let p of parts){let e=p.match(/^€?\s*(\d+(?:[.,]\d{1,2})?)\s*€?\s*(.*)$/);if(!e)e=p.match(/^(.*?)\s+(\d+(?:[.,]\d{1,2})?)\s*€?$/)&&[null,RegExp.$2,RegExp.$1];if(!e||!e[2].trim()){issues.push('Supplemento da controllare: '+p);continue;}let k=QUICK.find(q=>norm(q[0])===norm(e[2]));extras.push({label:e[2].trim(),cents:cents(e[1]),kind:k?.[2]||(/rimborso|benzina|parcheggio|autostrada|adblue|macchina/i.test(e[2])?'refund':'pay')});}
let base=null;let bm=s.match(/(?:\s+-\s*|\s+-\s*€?\s*|\s+€?\s*)(\d+(?:[.,]\d{1,2})?)\s*€?\s*$/);if(bm){const before=s.slice(0,bm.index).trim();if(/\s-\s*$/.test(s.slice(0,bm.index))||s.slice(bm.index).trim().startsWith('-')||/\b(?:ore|ora)\b/i.test(before)){base=cents(bm[1]);s=before;}else if(quick&&types.some(t=>norm(before).endsWith(norm(t)))){base=cents(bm[1]);s=before;}}
let m=null;let hm=s.match(/(\d+(?:[.,]\d+)?)\s*(?:ore|ora|h)\b/i);if(hm){m=minutes(hm[1]);s=s.replace(hm[0],' ').trim();if(m==null)issues.push('Durata non valida');}
let type='';let candidates=[...types.map(t=>[t,t]),['spettacolo','Hulk'],['evento','Evento'],['festa','Animazione']].sort((a,b)=>b[0].length-a[0].length);
for(const [label,t] of candidates){let re=new RegExp('(?:^|\\s)'+label.replace(/[.*+?^\${}()|[\]\\]/g,'\\$&')+'(?=\\s|$)','i');let mt=s.match(re);if(mt){type=t;s=(s.slice(0,mt.index)+' '+s.slice(mt.index+mt[0].length)).trim();break;}}
if(!type){issues.push('Tipologia non riconosciuta o assente');}
if(m==null&&['Animazione','Hulk','Mascotte','Commissioni','Montaggio','Smontaggio','Accompagnamento'].includes(type)){let q=s.match(/(?:^|\s)(\d+(?:[.,]\d+)?)\s*$/);if(q){m=minutes(q[1]);s=s.slice(0,q.index).trim();}}
let notes='';if(type==='Consegne'){let q=s.match(/^\d+\s*$/);if(q){notes='Quantità indicata: '+q[0].trim();s='';}else {q=s.match(/(?:^|\s)(\d+)\s*$/);if(q){notes='Quantità indicata: '+q[1];s=s.slice(0,q.index).trim();}}}
if(!s)issues.push('Luogo non indicato');if(base==null)issues.push('Compenso da confermare');if(/\?|incert|da confermare/i.test(raw))issues.push('Importo incerto');
if(!quick&&m==null&&type!=='Consegne')issues.push('Durata non indicata');
return {raw,issues,record:{kind:'service',date,type,place:s.replace(/\s+/g,' ').trim(),minutes:m,base,confirmed:base!=null&&!/\?|incert|da confermare/i.test(raw),start:'',end:'',extras,notes}};
}
const monthNames=['gennaio','febbraio','marzo','aprile','maggio','giugno','luglio','agosto','settembre','ottobre','novembre','dicembre'];
const weekdayNames=['domenica','lunedi','martedi','mercoledi','giovedi','venerdi','sabato'];
function parsePhotoText(text,mode='service',state=fresh(),reference=today()){
 const lines=String(text||'').split(/\r?\n/).map(x=>x.replace(/^[\s|¦Ì!]+|[\s|¦Ì!]+$/g,'').trim()).filter(Boolean),all=norm(lines.join('\n')),warnings=[];
 let data={mode,date:null,place:'',type:'',minutes:null,base:null,reason:'',cents:null,confirmed:false};
 function numericDates(){const hits=String(text).match(/\b\d{1,2}[\/.]\d{1,2}[\/.]\d{2,4}\b/g)||[];return [...new Set(hits.map(parseDate).filter(Boolean))];}
 if(mode==='refund'){
  const dates=numericDates();if(dates.length===1)data.date=dates[0];else warnings.push('Data del rimborso da confermare.');
  const totals=lines.filter(x=>/\btotale\b/i.test(x)&&!/subtotale|imponibile|iva|parziale|sconto/i.test(x));const values=[];
  for(const line of totals){const matches=line.match(/\d+(?:[.,]\d{2})\b/g)||[];if(matches.length)values.push(cents(matches.at(-1)));}
  if(new Set(values.filter(x=>x>0)).size===1)data.cents=values.find(x=>x>0);else warnings.push('Importo del rimborso da verificare.');
  data.reason=/\b(?:benzina|diesel|gasolio|carburante)\b/.test(all)?'Benzina':/\bparcheggio\b/.test(all)?'Parcheggio':/\b(?:autostrada|pedaggio)\b/.test(all)?'Autostrada':/\badblue\b/.test(all)?'AdBlue':'Rimborso da foto';
  return {data,warnings};
 }
 const labelValue=(label)=>{const index=lines.findIndex(x=>label.test(norm(x)));if(index<0)return '';for(let i=index+1;i<Math.min(lines.length,index+3);i++){let line=lines[i].replace(/[|¦Ì]+/g,'').trim();if(!line||/^\d+$/.test(line))continue;if(/^(?:indirizzo\s*evento|citta\s*['’]?\s*evento|nota bene|descrizione|recapiti|data preventivo)\b/i.test(norm(line)))return '';return cleanText(line);}return '';};
 const city=labelValue(/\bcitt[aà]\s*['’]?\s*evento\b|\bcitt[aà]evento\b/),venue=labelValue(/\bindirizzo\s*evento\b/);
 data.place=[venue,city].filter(Boolean).join(' · ');
 if(!data.place)warnings.push('Luogo da confermare.');
 const description=lines.find(x=>/\b(?:animazione|hulk|mascotte|spettacolo|evento)\b/i.test(x)&&/\b\d+(?:[.,]\d+)?\s*(?:ore|ora|h)\b/i.test(x));
 if(description){const n=norm(description);data.type=/\bhulk\b|\bspettacolo\b/.test(n)?'Hulk':/\bmascotte\b/.test(n)?'Mascotte':/\banimazione\b/.test(n)?'Animazione':'Evento';let h=description.match(/\b(?:per\s+)?(\d+(?:[.,]\d+)?)\s*(?:ore|ora|h)\b/i);data.minutes=h?minutes(h[1]):null;}
 if(!data.type)warnings.push('Tipologia e durata da confermare.');
 // Look for weekday/date away from quote-date labels; assign year only when the image provides it,
 // or propose the nearby year that matches the weekday, clearly marked for review.
 const candidates=[];
 for(let i=0;i<lines.length;i++){let normalized=norm(lines[i]);let match=normalized.match(/\b(domenica|lunedi|martedi|mercoledi|giovedi|venerdi|sabato)\s+(\d{1,2})\s+([a-z]{3,})(?:\s+(\d{4}))?/);if(!match)continue;
  const month=monthNames.findIndex(m=>m===match[3]||(match[3].length>=3&&(m.startsWith(match[3])||match[3].startsWith(m.slice(0,5)))));if(month<0)continue;
  const wd=weekdayNames.indexOf(match[1]),quote=/data\s*preventivo|validita/.test(norm(lines.slice(Math.max(0,i-1),i+1).join(' ')))||(!/\b(?:domenica|lunedi|martedi|mercoledi|giovedi|venerdi|sabato)\s+\d/.test(norm(lines[i-1]||''))&&/data\s*preventivo|validita/.test(norm(lines[i-2]||'')));
  let date=match[4]?dateISO(match[4],month+1,match[2]):null;
  if(date&&new Date(date+'T12:00:00Z').getUTCDay()!==wd)date=null;
  candidates.push({month:month+1,day:+match[2],wd,date,quote});
 }
 const event=candidates.find(x=>!x.quote);const quote=candidates.find(x=>x.quote&&x.date);
 if(event?.date)data.date=event.date;else if(event){
  const ref=quote?.date||reference,year=Number(ref.slice(0,4)),choices=[year-1,year,year+1].map(y=>dateISO(y,event.month,event.day)).filter(d=>d&&new Date(d+'T12:00:00Z').getUTCDay()===event.wd);
  let nearest=choices.sort((a,b)=>Math.abs(Date.parse(a)-Date.parse(ref))-Math.abs(Date.parse(b)-Date.parse(ref)))[0];
  if(nearest&&Math.abs(Date.parse(nearest)-Date.parse(ref))<=366*86400000)data.date=nearest;
  warnings.push('Anno o data dell’evento non completi: verifica la data proposta.');
 }else{const dates=numericDates().filter(x=>x!==quote?.date);if(dates.length===1&&!/preventivo/.test(all))data.date=dates[0];else warnings.push('Data evento da confermare: non usare quella del preventivo.');}
 if(data.type&&data.minutes!=null)data.base=tariff(state,data.type,data.minutes);
 if(data.base==null)warnings.push('Compenso da confermare.');
 if(/spese\s+(?:di\s+)?spostamento|trasferta/.test(all))warnings.push('Spese di spostamento: verifica se ti spetta un rimborso; nessun importo aggiunto.');
 return {data,warnings};
}
function splitCSV(text){const lines=[];let row=[],cell='',quote=false;const t=text.replace(/^\uFEFF/,'');const h=t.split(/\r?\n/)[0];const sep=(h.match(/;/g)||[]).length>(h.match(/,/g)||[]).length?';':',';for(let i=0;i<t.length;i++){let c=t[i];if(c==='"'){if(quote&&t[i+1]==='"'){cell+='"';i++;}else quote=!quote;}else if(c===sep&&!quote){row.push(cell);cell='';}else if((c==='\n'||c==='\r')&&!quote){if(c==='\r'&&t[i+1]==='\n')i++;row.push(cell);if(row.some(x=>x.trim()))lines.push(row);row=[];cell='';}else cell+=c;}if(quote)throw Error('CSV: virgolette non chiuse');row.push(cell);if(row.some(x=>x.trim()))lines.push(row);return lines;}
function csv(s){const header=['id','data','movimento','luogo','tipologia','minuti','inizio','fine','compenso','confermato','extra_json','importo','metodo','natura','descrizione','note','associazioni_json','creato','compensi_maturati','rimborsi','saldo_movimento','minuti_base','minuti_extra','gestione_eccedenza','eccedenza_riconosciuta','notturno','dovuto_previsto','rettifica_dovuto','rettifica_per','rettifiche_movimenti_json','rettifica_movimento'];const q=v=>{let a=String(v??'');if(/^\s*[=+@\t\r]/.test(a)||(/^\s*-/.test(a)&&!/^-[0-9]+(?:[.,][0-9]+)?$/.test(a)))a="'"+a;return '"'+a.replace(/"/g,'""')+'"';};return '\uFEFF'+[header,...ordered(s).map(r=>{let a=amounts(r);return [r.id,dateLabel(r.date),r.kind,r.place,r.type,r.minutes,r.start,r.end,moneyInput(r.base),r.confirmed==null?'':r.confirmed?'sì':'no',JSON.stringify(r.extras||[]),moneyInput(r.cents),r.method,r.adjustKind,r.label,r.notes,JSON.stringify(r.links||[]),r.created,moneyInput(a.pay),moneyInput(a.refund),moneyInput(a.delta),r.baseMinutes,r.extraMinutes,r.excessMode,moneyInput(r.excess),r.night?'sì':'',moneyInput(r.dueOverride),moneyInput(r.dueDelta),r.adjustFor,JSON.stringify(r.dueItems||[]),r.adjustTarget];})].map(row=>row.map(q).join(';')).join('\r\n');}
function parseCSV(text,state){const [head,...rows]=splitCSV(text);if(!head)throw Error('CSV vuoto');const headers=head.map(norm);const get=(row,...keys)=>{for(const k of keys){let i=headers.indexOf(k);if(i>=0)return row[i]||'';}return '';};return rows.map(row=>{let g=(...k)=>get(row,...k),kind=g('movimento','kind')||'service';kind=({servizio:'service',riscossione:'receipt',rimborso:'adjust'})[norm(kind)]||kind;let date=parseDate(g('data','date')),issues=[];if(!date)issues.push('Data da confermare');let record;let json=(name)=>{try{return JSON.parse(g(name)||'[]');}catch{issues.push('Campo '+name+' non valido');return [];}};if(kind==='receipt')record={kind,date,cents:cents(g('importo','amount')),method:g('metodo'),notes:g('note'),excessMode:g('gestione_eccedenza')||'advance',excess:g('eccedenza_riconosciuta')?cents(g('eccedenza_riconosciuta')):0,dueOverride:cents(g('dovuto_previsto')),dueDelta:cents(g('rettifica_dovuto'))||0,dueItems:json('rettifiche_movimenti_json'),links:json('associazioni_json')};else if(kind==='adjust')record={kind,date,adjustKind:g('natura')||'refund',label:g('descrizione'),adjustFor:g('rettifica_per')||undefined,adjustTarget:g('rettifica_movimento')||undefined,cents:cents(g('importo')),notes:g('note')};else record={kind:'service',date,place:g('luogo','place'),type:g('tipologia','tipo','type'),minutes:g('minuti')!==''?Number(g('minuti')):minutes(g('ore')),baseMinutes:g('minuti_base')!==''?Number(g('minuti_base')):null,extraMinutes:g('minuti_extra')!==''?Number(g('minuti_extra')):null,start:g('inizio'),end:g('fine'),night:norm(g('notturno'))==='si',base:cents(g('compenso','importo','base')),confirmed:!['no','false','0'].includes(norm(g('confermato')))&&cents(g('compenso','importo','base'))!=null,extras:json('extra_json'),notes:g('note')};if(g('id'))record.id=g('id');if(g('creato'))record.created=g('creato');return {record,issues,raw:row.join(' · ')};});}
return {parsePhotoText,favoriteList,receiptScope,receiptOriginal,receiptDueDelta,receiptExpected,receiptCheck,favoriteFromRecord,serviceFromFavorite,addFavorite,renameFavorite,removeFavorite,animationType,splitType,overtimeRate,receiptExcess,collection,LEVELS,defaultProfile,quickExtras,suggestion,nightMinutes,distanceTotal,historicalId,historicallySettled,isReconciliation,TYPES,QUICK,defaultTariffs,fresh,id,norm,euro,moneyInput,cents,minutes,hours,dateISO,parseDate,today,dateLabel,monthLabel,duration,tariff,amounts,compare,ordered,balance,ledger,allocated,paymentStatus,metrics,validateRecord,normalizedRecord,setRecord,removeRecord,normalizeState,key,parseLine,splitCSV,csv,parseCSV};
});
