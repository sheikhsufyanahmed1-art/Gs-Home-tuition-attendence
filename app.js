const DB_NAME='gsTuitionDB', DB_VERSION=1;
let db, viewDate=new Date();
const $=id=>document.getElementById(id);
const today=()=>new Date().toISOString().slice(0,10);
const ym=d=>d.slice(0,7);
const money=n=>'Rs. '+Number(n||0).toLocaleString('en-PK');
const monthName=s=>{const [y,m]=s.split('-').map(Number);return new Date(y,m-1,1).toLocaleDateString('ur-PK',{year:'numeric',month:'long'});};
function openDB(){return new Promise((resolve,reject)=>{const r=indexedDB.open(DB_NAME,DB_VERSION);r.onupgradeneeded=()=>{const d=r.result;d.createObjectStore('students',{keyPath:'id',autoIncrement:true});d.createObjectStore('attendance',{keyPath:'key'});d.createObjectStore('payments',{keyPath:'id',autoIncrement:true});};r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});}
function all(store){return new Promise((res,rej)=>{const r=db.transaction(store).objectStore(store).getAll();r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error);});}
function put(store,obj){return new Promise((res,rej)=>{const t=db.transaction(store,'readwrite');const r=t.objectStore(store).put(obj);r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error);});}
function add(store,obj){return new Promise((res,rej)=>{const t=db.transaction(store,'readwrite');const r=t.objectStore(store).add(obj);r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error);});}
function del(store,key){return new Promise((res,rej)=>{const t=db.transaction(store,'readwrite');const r=t.objectStore(store).delete(key);r.onsuccess=()=>res();r.onerror=()=>rej(r.error);});}
async function replaceAll(store,items){return new Promise((res,rej)=>{const t=db.transaction(store,'readwrite'),s=t.objectStore(store);s.clear();items.forEach(x=>s.put(x));t.oncomplete=res;t.onerror=()=>rej(t.error);});}
function selectedMonth(){return $('feesViewMonth').value||ym(today());}
async function refresh(){
 const students=await all('students'),att=await all('attendance'),payments=await all('payments');
 $('totalStudents').textContent=students.length;
 const aToday=att.filter(a=>a.date===today());$('todayPresent').textContent=aToday.filter(a=>a.status==='P').length;$('todayAbsent').textContent=aToday.filter(a=>a.status==='A').length;
 const month=ym(today()),monthPays=payments.filter(p=>p.month===month),received=monthPays.reduce((s,p)=>s+Number(p.amount),0),expected=students.reduce((s,p)=>s+Number(p.fee||0),0);
 $('monthPaid').textContent=money(received);$('expectedFees').textContent=money(expected);$('receivedFees').textContent=money(received);$('dueFees').textContent=money(Math.max(0,expected-received));
 $('paidStudents').textContent=new Set(monthPays.map(p=>p.studentId)).size;
 renderStudents(students);fillSelects(students);renderCalendar(att,students);renderFees(students,payments);renderDayAttendance(att,students);
}
function fillSelects(students){
 for(const id of ['attendanceStudent','feeStudent']){const el=$(id),old=el.value;el.innerHTML=students.map(s=>`<option value="${s.id}">${esc(s.name)}</option>`).join('');if(students.some(s=>String(s.id)===old))el.value=old;}
}
function esc(s){return String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function renderStudents(students){
 $('studentList').innerHTML=students.length?students.map(s=>`<div class="student"><div><b>${esc(s.name)}</b><div class="muted">${money(s.fee)} ماہانہ ${s.note?' · '+esc(s.note):''}</div></div><button class="btn red small" onclick="removeStudent(${s.id})">حذف</button></div>`).join(''):'ابھی کوئی طالب علم شامل نہیں۔';
}
window.removeStudent=async id=>{if(confirm('کیا اس طالب علم کو حذف کرنا ہے؟ اس کے متعلقہ حاضری اور فیس ریکارڈ بھی حذف ہوں گے۔')){const ats=await all('attendance');for(const a of ats)if(a.studentId===id)await del('attendance',a.key);const pays=await all('payments');for(const p of pays)if(p.studentId===id)await del('payments',p.id);await del('students',id);refresh();}};
$('studentForm').onsubmit=async e=>{e.preventDefault();await add('students',{name:$('studentName').value.trim(),fee:Number($('studentFee').value),note:$('studentNote').value.trim(),createdAt:today()});e.target.reset();refresh();alert('طالب علم محفوظ ہوگیا۔');};
function renderCalendar(att,students){
 const y=viewDate.getFullYear(),m=viewDate.getMonth(),first=new Date(y,m,1).getDay(),days=new Date(y,m+1,0).getDate();
 $('monthLabel').textContent=new Date(y,m,1).toLocaleDateString('ur-PK',{year:'numeric',month:'long'});
 const names=['اتوار','پیر','منگل','بدھ','جمعرات','جمعہ','ہفتہ'];let html=names.map(n=>`<div class="muted" style="text-align:center">${n}</div>`).join('');
 for(let i=0;i<first;i++)html+='<div></div>';
 const sid=Number($('attendanceStudent').value||0);
 for(let d=1;d<=days;d++){const date=`${y}-${String(m+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`,a=att.find(x=>x.date===date&&x.studentId===sid);html+=`<button class="day ${date===today()?'today':''} ${a?'marked':''}" data-date="${date}">${d}<small>${a?({P:'حاضر',A:'غیر حاضر',L:'چھٹی'}[a.status]):''}</small></button>`;}
 $('calendar').innerHTML=html;
 $('calendar').querySelectorAll('[data-date]').forEach(b=>b.onclick=()=>{$('attendanceDate').value=b.dataset.date;renderDayAttendance(att,students);});
}
function renderDayAttendance(att,students){const date=$('attendanceDate').value||today();$('dayAttendance').innerHTML=students.length?students.map(s=>{const a=att.find(x=>x.date===date&&x.studentId===s.id);return `<div class="student"><span>${esc(s.name)}</span><span class="pill ${a?({P:'present',A:'absent',L:'leave'}[a.status]):''}">${a?({P:'حاضر',A:'غیر حاضر',L:'چھٹی'}[a.status]):'غیر درج'}</span></div>`}).join(''):'طلبہ پہلے شامل کریں۔';}
async function mark(status){const sid=Number($('attendanceStudent').value),date=$('attendanceDate').value||today();if(!sid){alert('پہلے طالب علم شامل کریں۔');return;}await put('attendance',{key:`${sid}_${date}`,studentId:sid,date,status});refresh();}
$('markPresent').onclick=()=>mark('P');$('markAbsent').onclick=()=>mark('A');$('markLeave').onclick=()=>mark('L');
$('attendanceDate').value=today();$('attendanceDate').onchange=refresh;$('attendanceStudent').onchange=refresh;
$('prevMonth').onclick=()=>{viewDate.setMonth(viewDate.getMonth()-1);refresh();};$('nextMonth').onclick=()=>{viewDate.setMonth(viewDate.getMonth()+1);refresh();};
$('feeMonth').value=ym(today());$('feeDate').value=today();$('feesViewMonth').value=ym(today());$('feesViewMonth').onchange=refresh;
$('addPayment').onclick=async()=>{const sid=Number($('feeStudent').value),amount=Number($('feeAmount').value),month=$('feeMonth').value;if(!sid||!month||amount<=0){alert('طالب علم، مہینہ اور درست رقم درج کریں۔');return;}await add('payments',{studentId:sid,amount,month,date:$('feeDate').value||today(),note:$('feeNote').value.trim()});$('feeAmount').value='';$('feeNote').value='';refresh();alert('فیس وصولی محفوظ ہوگئی۔');};
function renderFees(students,payments){
 const month=selectedMonth();let totalExpected=0,totalPaid=0;
 $('feeStatus').innerHTML=students.length?`<table><thead><tr><th>طالب علم</th><th>مقررہ فیس</th><th>جمع</th><th>باقی</th><th>اسٹیٹس</th></tr></thead><tbody>${students.map(s=>{const paid=payments.filter(p=>p.studentId===s.id&&p.month===month).reduce((n,p)=>n+Number(p.amount),0),fee=Number(s.fee||0),due=Math.max(0,fee-paid);totalExpected+=fee;totalPaid+=paid;return `<tr><td>${esc(s.name)}</td><td>${money(fee)}</td><td>${money(paid)}</td><td>${money(due)}</td><td><span class="pill ${due===0?'present':paid>0?'leave':'absent'}">${due===0?'Paid':paid>0?'Partial':'Unpaid'}</span></td></tr>`}).join('')}</tbody></table><p><b>کل:</b> ${money(totalExpected)} &nbsp; <b>وصول:</b> ${money(totalPaid)} &nbsp; <b>باقی:</b> ${money(Math.max(0,totalExpected-totalPaid))}</p>`:'طلبہ پہلے شامل کریں۔';
 const hist=payments.slice().sort((a,b)=>b.date.localeCompare(a.date)).slice(0,50);
 $('paymentHistory').innerHTML=hist.length?`<table><thead><tr><th>تاریخ</th><th>طالب علم</th><th>مہینہ</th><th>رقم</th><th></th></tr></thead><tbody>${hist.map(p=>`<tr><td>${p.date}</td><td>${esc(students.find(s=>s.id===p.studentId)?.name||'حذف شدہ')}</td><td>${p.month}</td><td>${money(p.amount)}</td><td><button class="btn red small" onclick="deletePayment(${p.id})">حذف</button></td></tr>`).join('')}</tbody></table>`:'ابھی کوئی وصولی درج نہیں۔';
}
window.deletePayment=async id=>{if(confirm('اس وصولی کو حذف کرنا ہے؟')){await del('payments',id);refresh();}};
document.querySelectorAll('nav button').forEach(b=>b.onclick=()=>{document.querySelectorAll('nav button').forEach(x=>x.classList.toggle('active',x===b));document.querySelectorAll('.tab').forEach(x=>x.classList.toggle('hidden',x.id!==b.dataset.tab));refresh();});
$('exportBackup').onclick=async()=>{const data={version:1,exportedAt:new Date().toISOString(),students:await all('students'),attendance:await all('attendance'),payments:await all('payments')};download(JSON.stringify(data,null,2),'gs-tuition-backup.json','application/json');};
$('importBtn').onclick=()=>$('importFile').click();
$('importFile').onchange=async e=>{const f=e.target.files[0];if(!f)return;try{const d=JSON.parse(await f.text());if(!Array.isArray(d.students)||!Array.isArray(d.attendance)||!Array.isArray(d.payments))throw Error('invalid');if(!confirm('موجودہ ڈیٹا بیک اپ کے ڈیٹا سے تبدیل ہوگا۔ جاری رکھیں؟'))return;await replaceAll('students',d.students);await replaceAll('attendance',d.attendance);await replaceAll('payments',d.payments);alert('Backup بحال ہوگیا۔');refresh();}catch{alert('یہ درست بیک اپ فائل نہیں ہے۔');}e.target.value='';};
$('exportCsv').onclick=async()=>{const students=await all('students'),payments=await all('payments');const rows=[['Student','Monthly Fee','Month','Paid','Due']];const months=[...new Set(payments.map(p=>p.month))];students.forEach(s=>{(months.length?months:[ym(today())]).forEach(m=>{const paid=payments.filter(p=>p.studentId===s.id&&p.month===m).reduce((n,p)=>n+Number(p.amount),0);rows.push([s.name,s.fee,m,paid,Math.max(0,s.fee-paid)]);});});const csv='\ufeff'+rows.map(r=>r.map(v=>'"'+String(v??'').replace(/"/g,'""')+'"').join(',')).join('\n');download(csv,'gs-tuition-fees.csv','text/csv;charset=utf-8;');};
function download(data,name,type){const blob=new Blob([data],{type}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;a.click();URL.revokeObjectURL(url);}
(async()=>{db=await openDB();if('serviceWorker'in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{});await refresh();})();
