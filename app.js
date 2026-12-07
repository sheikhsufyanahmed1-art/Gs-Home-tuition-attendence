// GS Tuition Academy - Roman Urdu App
const KEY='gs_tuition_data_v2';
let currentUser = null; // declared before the first render/save call
let data=JSON.parse(localStorage.getItem(KEY)||'{"students":[],"attendance":[],"payments":[]}');
const $=id=>document.getElementById(id);
const now=new Date();
const today=`${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}-${String(now.getDate()).padStart(2,'0')}`;
const thisMonth=today.slice(0,7);
function save(){localStorage.setItem(KEY,JSON.stringify(data))}
function money(n){return 'Rs. '+Number(n||0).toLocaleString('en-PK')}
function safe(s){return String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function validId(value){const n=Number(value);return Number.isSafeInteger(n)&&n>0?n:null}
function makeLocalId(){return Date.now()+Math.floor(Math.random()*100000)+1}
function normalizeLocalData(input){
 const d={students:Array.isArray(input?.students)?input.students:[],attendance:Array.isArray(input?.attendance)?input.attendance:[],payments:Array.isArray(input?.payments)?input.payments:[]};
 const invalidGroups=new Map();
 d.students.forEach((student,index)=>{const key=String(student.id);if(validId(student.id)===null){if(!invalidGroups.has(key))invalidGroups.set(key,[]);invalidGroups.get(key).push({student,index,newId:makeLocalId()});}});
 const uniqueRemap=new Map();
 for(const [oldKey,items] of invalidGroups){if(items.length===1)uniqueRemap.set(oldKey,items[0].newId);}
 d.students=d.students.map(student=>({...student,id:validId(student.id)??(uniqueRemap.get(String(student.id))??makeLocalId()),fee:Number(student.fee||0),note:student.note||''}));
 d.attendance=d.attendance.map(a=>{const old=String(a.studentId);return {...a,studentId:validId(a.studentId)??uniqueRemap.get(old)??a.studentId,date:String(a.date||'')};});
 d.payments=d.payments.map(p=>{const old=String(p.studentId);return {...p,id:validId(p.id)??makeLocalId(),studentId:validId(p.studentId)??uniqueRemap.get(old)??p.studentId,amount:Number(p.amount||0)};});
 return d;
}
data=normalizeLocalData(data);
function showTab(id){document.querySelectorAll('main section').forEach(x=>x.classList.add('hidden'));$(id).classList.remove('hidden');document.querySelectorAll('nav button').forEach(b=>b.classList.toggle('active',b.dataset.tab===id));render()}
function addStudent(){
 const name=$('name').value.trim(),fee=Number($('monthlyFee').value),note=$('studentNote').value.trim();
 if(!name||$('monthlyFee').value===''||fee<0){alert('Student ka naam aur monthly fees sahi enter karein.');return}
 data.students.push({id:Date.now()+Math.floor(Math.random()*1000),name,fee,note});
 $('name').value='';$('monthlyFee').value='';$('studentNote').value='';save();render();alert('Student save ho gaya!');
}
function deleteStudent(id){
 if(!confirm('Kya aap is student ko aur uska attendance/fees record delete karna chahte hain?'))return;
 data.students=data.students.filter(s=>s.id!==id);
 data.attendance=data.attendance.filter(a=>a.studentId!==id);
 data.payments=data.payments.filter(p=>p.studentId!==id);save();render();
}
function markAttendance(status){
 const studentId=Number($('attendanceStudent').value),date=$('attendanceDate').value;
 if(!studentId||!date){alert('Pehle student aur date select karein.');return}
 data.attendance=data.attendance.filter(a=>!(a.studentId===studentId&&a.date===date));
 data.attendance.push({studentId,date,status});save();render();alert('Attendance save ho gayi!');
}
function presentAll(){
 const date=$('attendanceDate').value;
 if(!date){alert('Pehle date select karein.');return;}
 if(!data.students.length){alert('Pehle students add karein.');return;}
 if(!confirm(`${date} ke liye tamam ${data.students.length} students ko Present mark karna hai?`))return;
 const ids=new Set(data.students.map(s=>Number(s.id)));
 data.attendance=data.attendance.filter(a=>!(a.date===date&&ids.has(Number(a.studentId))));
 data.students.forEach(student=>data.attendance.push({studentId:Number(student.id),date,status:'Present'}));
 save();render();alert('Selected date ke tamam students Present mark ho gaye!');
}
function addPayment(){
 const studentId=Number($('feeStudent').value),month=$('feeMonth').value,amount=Number($('amount').value),date=$('paymentDate').value,note=$('paymentNote').value.trim();
 if(!studentId||!month||amount<=0||!date){alert('Student, month, amount aur date sahi enter karein.');return}
 data.payments.push({id:Date.now()+Math.floor(Math.random()*1000),studentId,month,amount,date,note});
 $('amount').value='';$('paymentNote').value='';save();render();alert('Fees payment save ho gayi!');
}
function deletePayment(id){if(confirm('Is payment ko delete karna hai?')){data.payments=data.payments.filter(p=>p.id!==id);save();render()}}
function render(){
 const students=data.students,payments=data.payments,att=data.attendance;
 $('total').textContent=students.length;
 const todays=att.filter(a=>a.date===today);
 $('present').textContent=todays.filter(a=>a.status==='Present').length;
 $('absent').textContent=todays.filter(a=>a.status==='Absent').length;
 $('studentList').innerHTML=students.length?students.map(s=>`<div class="student"><b>${safe(s.name)}</b><br>Monthly Fees: ${money(s.fee)} ${s.note?' | '+safe(s.note):''}<br><button class="red" onclick="deleteStudent(${s.id})">Delete Student</button></div>`).join(''):'Abhi koi student add nahi hua.';
 const opts=students.map(s=>`<option value="${s.id}">${safe(s.name)}</option>`).join('');
 const oldA=$('attendanceStudent').value,oldF=$('feeStudent').value,oldR=$('attendanceReportStudent')?.value||'all';
 $('attendanceStudent').innerHTML=opts;$('feeStudent').innerHTML=opts;
 if(students.some(s=>String(s.id)===oldA))$('attendanceStudent').value=oldA;
 if(students.some(s=>String(s.id)===oldF))$('feeStudent').value=oldF;
 if($('attendanceReportStudent')){$('attendanceReportStudent').innerHTML='<option value="all">Tamam Students</option>'+opts;if(students.some(s=>String(s.id)===oldR))$('attendanceReportStudent').value=oldR;else $('attendanceReportStudent').value='all';}
 const month=$('reportMonth').value||thisMonth;
 const totalExpected=students.reduce((n,s)=>n+Number(s.fee||0),0);
 const totalPaid=payments.filter(p=>p.month===month).reduce((n,p)=>n+Number(p.amount||0),0);
 const totalDue=students.reduce((n,s)=>n+Math.max(0,Number(s.fee||0)-payments.filter(p=>p.studentId===s.id&&p.month===month).reduce((a,p)=>a+Number(p.amount||0),0)),0);
 $('feeExpected').textContent=money(totalExpected);$('feeReceived').textContent=money(totalPaid);$('feeRemaining').textContent=money(totalDue);
 $('feeReport').innerHTML=students.length?`<h4>${safe(month)} ka Student-wise Fees Record</h4><table><tr><th>Student</th><th>Mahina Fee</th><th>Jama</th><th>Baqaya</th><th>Haalat</th></tr>${students.map(s=>{
 const paid=payments.filter(p=>p.studentId===s.id&&p.month===month).reduce((n,p)=>n+Number(p.amount||0),0),due=Math.max(0,Number(s.fee||0)-paid),status=due===0?'Mukammal':paid>0?'Kuch Jama':'Baqaya';
 return `<tr><td>${safe(s.name)}</td><td>${money(s.fee)}</td><td>${money(paid)}</td><td>${money(due)}</td><td>${status}</td></tr>`}).join('')}</table>`:'Pehle students add karein.';
 $('history').innerHTML=payments.slice().sort((a,b)=>b.date.localeCompare(a.date)).map(p=>{let s=students.find(x=>x.id===p.studentId);return `<p><b>${safe(s?.name||'Deleted Student')}</b><br>Fee ka mahina: ${safe(p.month)} | Mili: ${money(p.amount)}<br>Milne ki tareekh: ${safe(p.date)} ${p.note?'| '+safe(p.note):''} <button class="red" onclick="deletePayment(${p.id})">Delete</button></p>`}).join('')||'Abhi koi payment record nahi.';
 renderCalendar();renderDayList();renderAttendanceReport();
}
function renderCalendar(){
 const value=$('calendarMonth').value||thisMonth;if(!value)return;
 const [y,m]=value.split('-').map(Number),offset=new Date(y,m-1,1).getDay(),days=new Date(y,m,0).getDate();
 let html=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map(x=>`<div class="note">${x}</div>`).join('');
 for(let i=0;i<offset;i++)html+='<div></div>';
 for(let d=1;d<=days;d++){const date=`${y}-${String(m).padStart(2,'0')}-${String(d).padStart(2,'0')}`;const count=data.attendance.filter(a=>a.date===date).length;const selected=$('attendanceDate').value===date;html+=`<button class="day ${count?'has-record':''} ${selected?'selected':''}" onclick="selectAttendanceDate('${date}')">${d}${count?' •':''}</button>`}
 $('calendar').innerHTML=html;
}
function selectAttendanceDate(date){$('attendanceDate').value=date;renderDayList()}
function renderDayList(){const date=$('attendanceDate').value;const list=data.attendance.filter(a=>a.date===date);const counts={Present:list.filter(a=>a.status==='Present').length,Absent:list.filter(a=>a.status==='Absent').length,Leave:list.filter(a=>a.status==='Leave').length};const summary=$('daySummary');if(summary)summary.textContent=`P ${counts.Present} · A ${counts.Absent} · L ${counts.Leave}`;$('dayList').innerHTML=data.students.map(s=>{const a=list.find(x=>Number(x.studentId)===Number(s.id));const status=a?a.status:'Not Marked';return `<p class="student">${safe(s.name)} <span style="float:right;font-weight:700;color:${status==='Present'?'#16865f':status==='Absent'?'#c64b4b':status==='Leave'?'#b7791f':'#63788a'}">${status}</span></p>`}).join('')||'Abhi students add nahi huay.'}
function dateOffset(dateString,days){const d=new Date(dateString+'T12:00:00');d.setDate(d.getDate()+days);return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`}
function setLastSevenDays(){const to=$('attendanceReportTo');const from=$('attendanceReportFrom');to.value=today;from.value=dateOffset(today,-6);renderAttendanceReport()}
function renderAttendanceReport(){
 const from=$('attendanceReportFrom')?.value,to=$('attendanceReportTo')?.value,selected=$('attendanceReportStudent')?.value||'all',box=$('attendanceReport');
 if(!box)return;
 if(!from||!to||from>to){box.innerHTML='<p class="note">Shuru aur aakhri tareekh sahi select karein.</p>';return;}
 const students=selected==='all'?data.students:data.students.filter(s=>String(s.id)===String(selected));
 if(!students.length){box.innerHTML='<p class="note">Is report ke liye student record nahi mila.</p>';return;}
 const rows=students.map(student=>{
  const records=data.attendance.filter(a=>Number(a.studentId)===Number(student.id)&&a.date>=from&&a.date<=to);
  const present=records.filter(a=>a.status==='Present').length;
  const absent=records.filter(a=>a.status==='Absent').length;
  const leave=records.filter(a=>a.status==='Leave').length;
  const marked=present+absent+leave,holidays=absent+leave,rate=marked?Math.round(present/marked*100):0;
  return {name:student.name,present,absent,leave,holidays,marked,rate};
 });
 const totals=rows.reduce((t,r)=>({present:t.present+r.present,absent:t.absent+r.absent,leave:t.leave+r.leave,holidays:t.holidays+r.holidays,marked:t.marked+r.marked}),{present:0,absent:0,leave:0,holidays:0,marked:0});
 box.innerHTML=`<p class="note"><b>Duration:</b> ${safe(from)} se ${safe(to)}</p><div class="grid"><div class="stat"><small>Present</small><strong>${totals.present}</strong></div><div class="stat"><small>Absent</small><strong>${totals.absent}</strong></div><div class="stat"><small>Kul Chutti (Absent + Leave)</small><strong>${totals.holidays}</strong></div></div><table><tr><th>Student</th><th>Present</th><th>Absent</th><th>Leave</th><th>Kul Chutti</th><th>Hazri %</th></tr>${rows.map(r=>`<tr><td>${safe(r.name)}</td><td>${r.present}</td><td>${r.absent}</td><td>${r.leave}</td><td><b>${r.holidays}</b></td><td>${r.rate}%</td></tr>`).join('')}</table><p class="note">Sirf woh dates count hoti hain jin par Present, Absent ya Leave mark kiya gaya ho. Not Marked dates count nahi hotin.</p>`;
}
function backup(){const blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json'});download(blob,'GS-Tuition-Backup.json')}
function restore(){const f=$('backupFile').files[0];if(!f){alert('Backup file select karein.');return}const r=new FileReader();r.onload=()=>{try{const d=JSON.parse(r.result);if(!Array.isArray(d.students)||!Array.isArray(d.attendance)||!Array.isArray(d.payments))throw 0;if(!confirm('Maujooda data replace ho jayega. Continue?'))return;data=normalizeLocalData(d);save();render();alert('Backup restore ho gaya!')}catch{alert('Backup file valid nahi hai.')}};r.readAsText(f)}
function exportCSV(){const rows=[['Student','Monthly Fee','Month','Paid','Remaining']];const months=[...new Set(data.payments.map(p=>p.month))];data.students.forEach(s=>(months.length?months:[thisMonth]).forEach(m=>{const paid=data.payments.filter(p=>p.studentId===s.id&&p.month===m).reduce((n,p)=>n+p.amount,0);rows.push([s.name,s.fee,m,paid,Math.max(0,s.fee-paid)])}));const csv='\ufeff'+rows.map(r=>r.map(v=>'"'+String(v).replace(/"/g,'""')+'"').join(',')).join('\n');download(new Blob([csv],{type:'text/csv;charset=utf-8'}),'GS-Tuition-Fees.csv')}
function download(blob,name){const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
$('attendanceDate').value=today;$('paymentDate').value=today;$('feeMonth').value=thisMonth;$('reportMonth').value=thisMonth;$('calendarMonth').value=thisMonth;
$('attendanceReportTo').value=today;$('attendanceReportFrom').value=dateOffset(today,-6);
$('reportMonth').onchange=render;$('calendarMonth').onchange=renderCalendar;$('attendanceDate').onchange=()=>{renderDayList();renderCalendar()};
$('attendanceReportStudent').onchange=renderAttendanceReport;$('attendanceReportFrom').onchange=renderAttendanceReport;$('attendanceReportTo').onchange=renderAttendanceReport;
if('serviceWorker'in navigator){navigator.serviceWorker.register('./sw.js').catch(()=>{});}
render();

// ---------- SUPABASE CLOUD + OFFLINE SYNC ----------
// Publishable key is intended for browser use. Row Level Security protects user data.
const SUPABASE_URL = 'https://vflegibbdxcfpdpinneg.supabase.co';
const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_Lz98kLacLEGJKfGoecQhBQ_uRLbV_eb';
const cloud = (window.supabase && window.supabase.createClient)
  ? window.supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY)
  : null;
const DELETE_KEY = 'gs_tuition_cloud_deletes_v1';
let pendingDeletes = JSON.parse(localStorage.getItem(DELETE_KEY) || '{"students":[],"attendance":[],"payments":[]}');
pendingDeletes={students:(pendingDeletes.students||[]).map(Number).filter(n=>Number.isSafeInteger(n)&&n>0),attendance:(pendingDeletes.attendance||[]).map(Number).filter(n=>Number.isSafeInteger(n)&&n>0),payments:(pendingDeletes.payments||[]).map(Number).filter(n=>Number.isSafeInteger(n)&&n>0)};
let syncing = false;
let syncTimer = null;

function saveDeletes(){ localStorage.setItem(DELETE_KEY, JSON.stringify(pendingDeletes)); }
function setCloudStatus(message){ const el=$('cloudStatus'); if(el) el.textContent=message; }
function save(){
  localStorage.setItem(KEY, JSON.stringify(data));
  if(currentUser) scheduleCloudSync();
}
function scheduleCloudSync(){
  clearTimeout(syncTimer);
  syncTimer=setTimeout(()=>syncNow(),1200);
}
function mergeById(localRows, cloudRows){
  const map=new Map();
  cloudRows.forEach(x=>{ const id=validId(x.id); if(id!==null) map.set(id,{...x,id}); });
  localRows.forEach(x=>{ const id=validId(x.id); if(id!==null) map.set(id,{...x,id}); }); // current device changes take priority
  return [...map.values()];
}
// Attendance has no local numeric ID. Its stable identity is student + date.
function mergeAttendance(localRows, cloudRows){
  const map=new Map();
  const put=(a)=>{
    const studentId=Number(a.studentId), date=String(a.date||'');
    if(!Number.isFinite(studentId)||studentId<=0||!date) return;
    map.set(studentId+'|'+date,{...(map.get(studentId+'|'+date)||{}),...a,studentId,date});
  };
  cloudRows.forEach(put);
  localRows.forEach(put); // local changes take priority for the same student/date
  return [...map.values()];
}
async function signUpCloud(){
  if(!cloud){alert('Supabase library load nahi hui. Internet check karke page refresh karein.');return;}
  const email=$('authEmail').value.trim(),password=$('authPassword').value;
  if(!email||password.length<6){alert('Valid email aur kam az kam 6 characters ka password enter karein.');return;}
  setCloudStatus('Account ban raha hai...');
  const {data:result,error}=await cloud.auth.signUp({email,password});
  if(error){setCloudStatus('Masla: '+error.message);return;}
  if(result.session){currentUser=result.user;setCloudStatus('Account ban gaya. Cloud sync shuru ho raha hai...');await syncNow();}
  else setCloudStatus('Account request ho gayi. Email inbox mein verification link check karein, phir login karein.');
}
async function signInCloud(){
  if(!cloud){alert('Supabase library load nahi hui. Internet check karke page refresh karein.');return;}
  const email=$('authEmail').value.trim(),password=$('authPassword').value;
  if(!email||!password){alert('Email aur password enter karein.');return;}
  setCloudStatus('Login ho raha hai...');
  const {data:result,error}=await cloud.auth.signInWithPassword({email,password});
  if(error){setCloudStatus('Login ka masla: '+error.message);return;}
  currentUser=result.user;setCloudStatus('Login ho gaya. Cloud data load ho raha hai...');await syncNow(true);
}
async function signOutCloud(){
  if(!cloud)return;
  const {error}=await cloud.auth.signOut();
  if(error){setCloudStatus('Logout ka masla: '+error.message);return;}
  currentUser=null;setCloudStatus('Logout ho gaya. App ab bhi is phone par offline chalegi.');
}
async function syncNow(initial=false){
  if(!cloud||!currentUser||syncing)return;
  if(!navigator.onLine){setCloudStatus('Internet nahi hai. Data phone par safe hai; internet aane par sync hoga.');return;}
  syncing=true;setCloudStatus('Cloud ke sath sync ho raha hai...');
  try{
    const [sr,ar,pr]=await Promise.all([
      cloud.from('students').select('*'),
      cloud.from('attendance').select('*'),
      cloud.from('fee_payments').select('*')
    ]);
    const err=sr.error||ar.error||pr.error;if(err)throw err;
    const remoteStudents=sr.data.map(x=>({id:Number(x.id),name:x.name,fee:Number(x.monthly_fee||0),note:x.note||''}));
    const remoteAttendance=ar.data.map(x=>({id:Number(x.id),studentId:Number(x.student_id),date:x.attendance_date,status:x.status}));
    const remotePayments=pr.data.map(x=>({id:Number(x.id),studentId:Number(x.student_id),month:String(x.fee_month).slice(0,7),amount:Number(x.amount),date:x.paid_on,note:x.note||''}));
    data.students=mergeById(data.students,remoteStudents);
    data.attendance=mergeAttendance(data.attendance,remoteAttendance);
    data.payments=mergeById(data.payments,remotePayments);
    localStorage.setItem(KEY,JSON.stringify(data));

    // Process offline deletions first.
    // Ignore invalid legacy deletion IDs (e.g. null/NaN from older attendance code).
    for(const id of pendingDeletes.payments.filter(Number.isSafeInteger)) { const r=await cloud.from('fee_payments').delete().eq('id',id); if(r.error)throw r.error; }
    for(const id of pendingDeletes.attendance.filter(Number.isSafeInteger)) { const r=await cloud.from('attendance').delete().eq('id',id); if(r.error)throw r.error; }
    for(const id of pendingDeletes.students.filter(Number.isSafeInteger)) { const r=await cloud.from('students').delete().eq('id',id); if(r.error)throw r.error; }
    pendingDeletes={students:[],attendance:[],payments:[]};saveDeletes();

    const uid=currentUser.id;
    if(data.students.length){const rows=data.students.map(s=>{const id=validId(s.id);if(id===null)throw new Error('Student ID invalid hai. Pehle Backup download karein.');return {id,owner_id:uid,name:s.name,monthly_fee:Number(s.fee||0),note:s.note||null};});const r=await cloud.from('students').upsert(rows,{onConflict:'id'});if(r.error)throw r.error;}
    if(data.attendance.length){
      const rows=data.attendance
        .filter(a=>Number.isFinite(Number(a.studentId))&&Number(a.studentId)>0&&a.date&&['Present','Absent','Leave'].includes(a.status))
        .map(a=>({owner_id:uid,student_id:Number(a.studentId),attendance_date:a.date,status:a.status}));
      // Do NOT send a local id: Supabase generates the BIGINT ID.
      // Existing unique constraint is student_id + attendance_date.
      const r=await cloud.from('attendance').upsert(rows,{onConflict:'student_id,attendance_date'});if(r.error)throw r.error;
    }
    if(data.payments.length){const rows=data.payments.map(p=>{const id=validId(p.id),studentId=validId(p.studentId);if(id===null||studentId===null)throw new Error('Fee record ki ID invalid hai. Local backup safe rakhein.');return {id,owner_id:uid,student_id:studentId,fee_month:p.month+'-01',paid_on:p.date,amount:Number(p.amount),note:p.note||null};});const r=await cloud.from('fee_payments').upsert(rows,{onConflict:'id'});if(r.error)throw r.error;}
    // Pull again to capture server-assigned ids after attendance upserts.
    const [a2,p2]=await Promise.all([cloud.from('attendance').select('*'),cloud.from('fee_payments').select('*')]);
    if(a2.error)throw a2.error;if(p2.error)throw p2.error;
    data.attendance=a2.data.map(x=>({id:Number(x.id),studentId:Number(x.student_id),date:x.attendance_date,status:x.status}));
    data.payments=p2.data.map(x=>({id:Number(x.id),studentId:Number(x.student_id),month:String(x.fee_month).slice(0,7),amount:Number(x.amount),date:x.paid_on,note:x.note||''}));
    localStorage.setItem(KEY,JSON.stringify(data));render();
    setCloudStatus('Cloud sync mukammal. Aapka data online save hai.');
  }catch(e){setCloudStatus('Sync nahi ho saka: '+(e.message||'Database error')+'. Data phone par save hai.');}
  finally{syncing=false;}
}

// Track deletions so they also reach the cloud after an offline period.
const originalDeleteStudent=deleteStudent;
deleteStudent=function(id){if(!confirm('Kya aap is student ko aur uska attendance/fees record delete karna chahte hain?'))return;pendingDeletes.students.push(Number(id));saveDeletes();data.students=data.students.filter(s=>s.id!==id);data.attendance=data.attendance.filter(a=>a.studentId!==id);data.payments=data.payments.filter(p=>p.studentId!==id);save();render();};
const originalDeletePayment=deletePayment;
deletePayment=function(id){if(confirm('Is payment ko delete karna hai?')){pendingDeletes.payments.push(Number(id));saveDeletes();data.payments=data.payments.filter(p=>p.id!==id);save();render();}};
const originalMarkAttendance=markAttendance;
// Re-marking one date updates that date only. Do not queue a delete by a missing local ID.
markAttendance=function(status){originalMarkAttendance(status);};

if(cloud){
  cloud.auth.getSession().then(({data:result})=>{
    if(result.session){currentUser=result.session.user;setCloudStatus('Login active. Cloud sync check ho raha hai...');syncNow(true);}
    else setCloudStatus('Cloud login nahi hai. App offline use ho sakti hai.');
  });
  cloud.auth.onAuthStateChange((event,session)=>{
    if(event==='SIGNED_IN'&&session){currentUser=session.user;setCloudStatus('Login active.');setTimeout(()=>syncNow(true),0);}
    if(event==='SIGNED_OUT'){currentUser=null;setCloudStatus('Logout ho gaya. Local data phone par rahega.');}
  });
}
window.addEventListener('online',()=>{if(currentUser)syncNow();});
window.addEventListener('offline',()=>setCloudStatus('Internet band hai. Data phone par save ho raha hai.')); 
