// GS Tuition Academy - Complete app with offline-first local storage + Supabase cloud snapshot sync.
const KEY='gs_tuition_data_v3';
const SUPABASE_URL='https://vflegibbdxcfpdpinneg.supabase.co';
const SUPABASE_PUBLISHABLE_KEY='sb_publishable_Lz98kLacLEGJKfGoecQhBQ_uRLbV_eb';
const $=id=>document.getElementById(id);
const now=new Date();
const today=[now.getFullYear(),String(now.getMonth()+1).padStart(2,'0'),String(now.getDate()).padStart(2,'0')].join('-');
const thisMonth=today.slice(0,7);
const cloud=(window.supabase&&window.supabase.createClient)?window.supabase.createClient(SUPABASE_URL,SUPABASE_PUBLISHABLE_KEY):null;
let currentUser=null,syncing=false,syncTimer=null,editingStudentId=null;
function money(n){return 'Rs. '+Number(n||0).toLocaleString('en-PK')}
function safe(s){return String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function uid(){return Date.now()+Math.floor(Math.random()*100000)+1}
function blankData(){return {students:[],attendance:[],payments:[],diary:[],tests:[],_deleted:{students:[],attendance:[],payments:[],diary:[],tests:[]}}}
function loadData(){try{const raw=localStorage.getItem(KEY)||localStorage.getItem('gs_tuition_data_v2');const d=raw?JSON.parse(raw):{};return normalize({...blankData(),...d,_deleted:{...blankData()._deleted,...(d._deleted||{})}})}catch{return blankData()}}
function normalize(d){
 for(const k of ['students','attendance','payments','diary','tests'])if(!Array.isArray(d[k]))d[k]=[];
 if(!d._deleted)d._deleted=blankData()._deleted;
 for(const k of Object.keys(d._deleted))if(!Array.isArray(d._deleted[k]))d._deleted[k]=[];
 d.students=d.students.map(x=>({...x,id:Number(x.id)||uid(),fee:Number(x.fee??x.monthly_fee??0),whatsapp:x.whatsapp||x.parent_whatsapp||'',note:x.note||'',updatedAt:x.updatedAt||0}));
 d.attendance=d.attendance.map(x=>({...x,id:Number(x.id)||uid(),studentId:Number(x.studentId??x.student_id),date:String(x.date??x.attendance_date??''),status:x.status,updatedAt:x.updatedAt||0}));
 d.payments=d.payments.map(x=>({...x,id:Number(x.id)||uid(),studentId:Number(x.studentId??x.student_id),month:String(x.month??x.fee_month??'').slice(0,7),amount:Number(x.amount||0),date:x.date||x.paid_on||'',note:x.note||'',updatedAt:x.updatedAt||0}));
 d.diary=d.diary.map(x=>({...x,id:Number(x.id)||uid(),studentId:Number(x.studentId),date:x.date||'',subject:x.subject||'',task:x.task||'',updatedAt:x.updatedAt||0}));
 d.tests=d.tests.map(x=>({...x,id:Number(x.id)||uid(),studentId:Number(x.studentId),date:x.date||'',subject:x.subject||'',obtained:Number(x.obtained||0),total:Number(x.total||0),note:x.note||'',updatedAt:x.updatedAt||0}));
 return d;
}
let data=loadData();
function stamp(obj){obj.updatedAt=Date.now();return obj}
function save(){localStorage.setItem(KEY,JSON.stringify(data));render();if(currentUser)scheduleCloudSync()}
function setStatus(msg){if($('cloudStatus'))$('cloudStatus').textContent=msg;if($('dashboardCloud'))$('dashboardCloud').textContent=msg}
function showTab(id){document.querySelectorAll('main section').forEach(s=>s.classList.add('hidden'));$(id).classList.remove('hidden');document.querySelectorAll('nav button').forEach(b=>b.classList.toggle('active',b.dataset.tab===id));render()}
function setOptions(id,rows,all=false){const el=$(id),old=el.value;el.innerHTML=(all?'<option value="all">Tamam Students</option>':'')+rows.map(s=>`<option value="${s.id}">${safe(s.name)}</option>`).join('');if([...el.options].some(o=>o.value===old))el.value=old}
function render(){
 const students=data.students,att=data.attendance;
 $('total').textContent=students.length;
 $('present').textContent=att.filter(a=>a.date===today&&a.status==='Present').length;
 $('absent').textContent=att.filter(a=>a.date===today&&a.status==='Absent').length;
 $('dashFees').textContent=money(data.payments.filter(p=>p.month===thisMonth).reduce((n,p)=>n+p.amount,0));
 $('dashDiary').textContent=data.diary.filter(x=>x.date===today).length;
 $('dashTests').textContent=data.tests.filter(x=>x.date.startsWith(thisMonth)).length;
  $('studentList').innerHTML=students.length?students.map(s=>`<div class="student"><b>${safe(s.name)}</b><br>Monthly Fee: ${money(s.fee)}<br>Parent WhatsApp: ${safe(s.whatsapp||'Not added')}<br>Note: ${safe(s.note||'—')}<div class="row" style="margin-top:8px"><button class="orange" onclick="editStudent(${s.id})">Edit Student</button><button class="red" onclick="deleteStudent(${s.id})">Delete Student</button></div></div>`).join(''):'Abhi koi student add nahi hua.';
 for(const id of ['attendanceStudent','feeStudent','diaryStudent','testStudent','performanceStudent'])setOptions(id,students);
 setOptions('attendanceReportStudent',students,true);setOptions('diaryListStudent',students,true);
 renderFees();renderCalendar();renderDayList();renderAttendanceReport();renderDiary();renderPerformance();
}
function addStudent(){
  const name=$('name').value.trim(),fee=Number($('monthlyFee').value),whatsapp=$('parentWhatsapp').value.trim(),note=$('studentNote').value.trim();
  if(!name||$('monthlyFee').value===''||fee<0)return alert('Student ka naam aur monthly fee sahi enter karein.');
  if(editingStudentId!==null){
    const student=data.students.find(s=>Number(s.id)===Number(editingStudentId));
    if(!student){cancelStudentEdit();return alert('Student record nahi mila.');}
    Object.assign(student,{name,fee,whatsapp,note});stamp(student);
    cancelStudentEdit();save();alert('Student ki information update ho gayi.');return;
  }
  data.students.push(stamp({id:uid(),name,fee,whatsapp,note}));
  $('name').value=$('monthlyFee').value=$('parentWhatsapp').value=$('studentNote').value='';
  save();alert('Student save ho gaya.');
}
function editStudent(id){
  const student=data.students.find(s=>Number(s.id)===Number(id));
  if(!student)return alert('Student record nahi mila.');
  editingStudentId=Number(id);
  $('name').value=student.name||'';$('monthlyFee').value=student.fee??0;
  $('parentWhatsapp').value=student.whatsapp||'';$('studentNote').value=student.note||'';
  $('saveStudentBtn').textContent='Update Student';
  $('cancelStudentEditBtn').classList.remove('hidden');
  showTab('students');$('name').focus();
}
function cancelStudentEdit(){
  editingStudentId=null;
  $('name').value=$('monthlyFee').value=$('parentWhatsapp').value=$('studentNote').value='';
  $('saveStudentBtn').textContent='Save Student';
  $('cancelStudentEditBtn').classList.add('hidden');
}
function tombstone(type,id){data._deleted[type].push(Number(id));}
function deleteStudent(id){if(!confirm('Student aur us ke tamam records delete karne hain?'))return;tombstone('students',id);for(const k of ['attendance','payments','diary','tests']){data[k].filter(x=>Number(x.studentId)===Number(id)).forEach(x=>tombstone(k,x.id));data[k]=data[k].filter(x=>Number(x.studentId)!==Number(id))}data.students=data.students.filter(x=>Number(x.id)!==Number(id));save()}
function markAttendance(status){const studentId=Number($('attendanceStudent').value),date=$('attendanceDate').value;if(!studentId||!date)return alert('Student aur date select karein.');const old=data.attendance.find(a=>a.studentId===studentId&&a.date===date);if(old){old.status=status;stamp(old)}else data.attendance.push(stamp({id:uid(),studentId,date,status}));save();alert('Attendance save ho gayi.')}
function presentAll(){const date=$('attendanceDate').value;if(!date||!data.students.length)return alert('Date select karein aur students add karein.');if(!confirm(`${date} ke liye tamam students Present mark karne hain?`))return;data.students.forEach(s=>{let a=data.attendance.find(x=>x.studentId===s.id&&x.date===date);if(a){a.status='Present';stamp(a)}else data.attendance.push(stamp({id:uid(),studentId:s.id,date,status:'Present'}))});save();alert('Present All complete.')}
function addPayment(){const studentId=Number($('feeStudent').value),month=$('feeMonth').value,amount=Number($('amount').value),date=$('paymentDate').value,note=$('paymentNote').value.trim();if(!studentId||!month||amount<=0||!date)return alert('Student, fee month, amount aur payment date enter karein.');data.payments.push(stamp({id:uid(),studentId,month,amount,date,note}));$('amount').value=$('paymentNote').value='';save();alert('Payment save ho gayi.')}
function deletePayment(id){if(!confirm('Payment delete karni hai?'))return;tombstone('payments',id);data.payments=data.payments.filter(p=>p.id!==id);save()}
function renderFees(){
 const month=$('reportMonth').value||thisMonth,students=data.students;
 const expected=students.reduce((n,s)=>n+s.fee,0),received=data.payments.filter(p=>p.month===month).reduce((n,p)=>n+p.amount,0);
 const due=students.reduce((n,s)=>n+Math.max(0,s.fee-data.payments.filter(p=>p.studentId===s.id&&p.month===month).reduce((a,p)=>a+p.amount,0)),0);
 $('feeExpected').textContent=money(expected);$('feeReceived').textContent=money(received);$('feeRemaining').textContent=money(due);
 $('feeReport').innerHTML=students.length?`<h4>${safe(month)} Student-wise Report</h4><table><tr><th>Student</th><th>Fee</th><th>Paid</th><th>Due</th></tr>${students.map(s=>{const paid=data.payments.filter(p=>p.studentId===s.id&&p.month===month).reduce((n,p)=>n+p.amount,0);return `<tr><td>${safe(s.name)}</td><td>${money(s.fee)}</td><td>${money(paid)}</td><td>${money(Math.max(0,s.fee-paid))}</td></tr>`}).join('')}</table>`:'Pehle students add karein.';
 $('history').innerHTML=data.payments.slice().sort((a,b)=>b.date.localeCompare(a.date)).map(p=>`<div class="task"><b>${safe(data.students.find(s=>s.id===p.studentId)?.name||'Deleted Student')}</b><br>Fee Month: ${safe(p.month)} · ${money(p.amount)}<br>Paid on: ${safe(p.date)} ${safe(p.note)}<br><button class="red" onclick="deletePayment(${p.id})">Delete</button></div>`).join('')||'No payment record.';
}
function dateOffset(date,days){const d=new Date(date+'T12:00:00');d.setDate(d.getDate()+days);return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`}
function renderCalendar(){const value=$('calendarMonth').value||thisMonth;if(!value)return;const [y,m]=value.split('-').map(Number),offset=new Date(y,m-1,1).getDay(),days=new Date(y,m,0).getDate();let h=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map(x=>`<div class="note">${x}</div>`).join('');for(let i=0;i<offset;i++)h+='<div></div>';for(let d=1;d<=days;d++){const date=`${y}-${String(m).padStart(2,'0')}-${String(d).padStart(2,'0')}`,marked=data.attendance.some(a=>a.date===date);h+=`<button class="day ${marked?'has-record':''} ${$('attendanceDate').value===date?'selected':''}" onclick="selectDate('${date}')">${d}${marked?' •':''}</button>`}$('calendar').innerHTML=h}
function selectDate(date){$('attendanceDate').value=date;renderCalendar();renderDayList()}
function renderDayList(){const date=$('attendanceDate').value;$('dayList').innerHTML='<h4>'+safe(date)+'</h4>'+data.students.map(s=>{const a=data.attendance.find(x=>x.studentId===s.id&&x.date===date);return `<div class="student">${safe(s.name)} <b style="float:right">${safe(a?.status||'Not Marked')}</b></div>`}).join('')}
function setLastSevenDays(){$('attendanceReportTo').value=today;$('attendanceReportFrom').value=dateOffset(today,-6);renderAttendanceReport()}
function renderAttendanceReport(){const from=$('attendanceReportFrom').value,to=$('attendanceReportTo').value,sel=$('attendanceReportStudent').value;if(!from||!to||from>to){$('attendanceReport').innerHTML='Date range sahi select karein.';return}const students=sel==='all'?data.students:data.students.filter(s=>String(s.id)===sel);const rows=students.map(s=>{const a=data.attendance.filter(x=>x.studentId===s.id&&x.date>=from&&x.date<=to),p=a.filter(x=>x.status==='Present').length,ab=a.filter(x=>x.status==='Absent').length,l=a.filter(x=>x.status==='Leave').length;return {s,p,ab,l,rate:a.length?Math.round(p/a.length*100):0}});$('attendanceReport').innerHTML=`<p class="note">${safe(from)} se ${safe(to)}</p><table><tr><th>Student</th><th>Present</th><th>Absent</th><th>Leave</th><th>Chutti</th><th>%</th></tr>${rows.map(r=>`<tr><td>${safe(r.s.name)}</td><td>${r.p}</td><td>${r.ab}</td><td>${r.l}</td><td>${r.ab+r.l}</td><td>${r.rate}%</td></tr>`).join('')}</table>`}
function addDiaryTask(){const studentId=Number($('diaryStudent').value),date=$('diaryDate').value,subject=$('diarySubject').value.trim(),task=$('diaryTask').value.trim();if(!studentId||!date||!subject||!task)return alert('Student, date, subject aur task fill karein.');data.diary.push(stamp({id:uid(),studentId,date,subject,task}));$('diarySubject').value=$('diaryTask').value='';save();alert('Daily diary save ho gayi.')}
function renderDiary(){if(!$('diaryList'))return;const date=$('diaryListDate').value,sel=$('diaryListStudent').value;const rows=data.diary.filter(x=>x.date===date&&(sel==='all'||String(x.studentId)===sel));$('diaryList').innerHTML=rows.length?rows.map(x=>`<div class="task"><b>${safe(data.students.find(s=>s.id===x.studentId)?.name||'Student')}</b> · ${safe(x.subject)}<p>${safe(x.task)}</p><div class="row"><button class="green" onclick="sendDiaryFor(${x.studentId},'${x.date}')">WhatsApp</button><button class="red" onclick="deleteDiary(${x.id})">Delete</button></div></div>`).join(''):'Is date ki diary entry nahi.'}
function deleteDiary(id){if(!confirm('Diary entry delete karni hai?'))return;tombstone('diary',id);data.diary=data.diary.filter(x=>x.id!==id);save()}
function normalizePhone(p){let n=String(p||'').replace(/\D/g,'');if(n.startsWith('0'))n='92'+n.slice(1);return n}
function sendToParent(student,message){const phone=normalizePhone(student.whatsapp);if(phone.length<10)return alert('Student ke parent ka WhatsApp number Students section mein add karein.');window.open('https://wa.me/'+phone+'?text='+encodeURIComponent(message),'_blank')}
function sendDiaryFor(studentId,date){const s=data.students.find(x=>x.id===Number(studentId));if(!s)return;const rows=data.diary.filter(x=>x.studentId===s.id&&x.date===date);const msg=`Assalam-o-Alaikum!\nGS Home Tuition - Daily Diary\nStudent: ${s.name}\nDate: ${date}\n\n${rows.map((x,i)=>`${i+1}. ${x.subject}: ${x.task}`).join('\n')}\n\nShukriya\nGS Home Tuition`;sendToParent(s,msg)}
function sendDailyDiary(){const sel=$('diaryListStudent').value;if(sel==='all')return alert('WhatsApp bhejne ke liye ek student select karein.');sendDiaryFor(Number(sel),$('diaryListDate').value)}
function addTestMark(){const studentId=Number($('testStudent').value),date=$('testDate').value,subject=$('testSubject').value.trim(),obtained=Number($('testObtained').value),total=Number($('testTotal').value),note=$('testNote').value.trim();if(!studentId||!date||!subject||$('testObtained').value===''||$('testTotal').value===''||total<=0||obtained<0||obtained>total)return alert('Valid student, subject aur marks enter karein.');data.tests.push(stamp({id:uid(),studentId,date,subject,obtained,total,note}));$('testSubject').value=$('testObtained').value=$('testTotal').value=$('testNote').value='';save();alert('Test marks save ho gaye.')}
function getPerformance(){const id=Number($('performanceStudent').value),from=$('performanceFrom').value,to=$('performanceTo').value,s=data.students.find(x=>x.id===id);if(!s||!from||!to||from>to)return null;const tests=data.tests.filter(x=>x.studentId===id&&x.date>=from&&x.date<=to),diary=data.diary.filter(x=>x.studentId===id&&x.date>=from&&x.date<=to),att=data.attendance.filter(x=>x.studentId===id&&x.date>=from&&x.date<=to),obt=tests.reduce((n,x)=>n+x.obtained,0),tot=tests.reduce((n,x)=>n+x.total,0);return {s,from,to,tests,diary,att,obt,tot,pct:tot?Math.round(obt/tot*100):0,p:att.filter(x=>x.status==='Present').length,ab:att.filter(x=>x.status==='Absent').length,l:att.filter(x=>x.status==='Leave').length}}
function renderPerformance(){const r=getPerformance();if(!r){$('performanceReport').innerHTML='Student aur date range select karein.';return}$('performanceReport').innerHTML=`<p><b>${safe(r.s.name)}</b> · ${safe(r.from)} se ${safe(r.to)}</p><div class="grid"><div class="stat"><small>Test Percentage</small><strong>${r.tests.length?r.pct+'%':'—'}</strong></div><div class="stat"><small>Homework Tasks</small><strong>${r.diary.length}</strong></div><div class="stat"><small>Attendance Present</small><strong>${r.p}</strong></div></div><p>Marks: ${r.obt}/${r.tot} · Absent: ${r.ab} · Leave: ${r.l}</p><h4>Test Details</h4><table><tr><th>Date</th><th>Subject</th><th>Marks</th></tr>${r.tests.map(x=>`<tr><td>${safe(x.date)}</td><td>${safe(x.subject)}</td><td>${x.obtained}/${x.total}</td></tr>`).join('')}</table><h4>Homework</h4>${r.diary.map(x=>`<p>${safe(x.date)} · <b>${safe(x.subject)}</b>: ${safe(x.task)}</p>`).join('')}`}
function sendWeeklyReport(){const r=getPerformance();if(!r)return alert('Student aur dates select karein.');const msg=`Assalam-o-Alaikum!\nGS Home Tuition - Weekly Performance Report\nStudent: ${r.s.name}\nDuration: ${r.from} se ${r.to}\n\nTest Marks: ${r.obt}/${r.tot}\nTest Percentage: ${r.tests.length?r.pct+'%':'No test'}\nHomework Entries: ${r.diary.length}\nAttendance: Present ${r.p}, Absent ${r.ab}, Leave ${r.l}\n\nShukriya\nGS Home Tuition`;sendToParent(r.s,msg)}
function backup(){const blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json'});download(blob,'GS-Tuition-Complete-Backup.json')}
function restore(){const f=$('backupFile').files[0];if(!f)return alert('Backup file select karein.');const r=new FileReader();r.onload=()=>{try{const d=normalize(JSON.parse(r.result));if(!confirm('Current data replace ho jayega. Restore karein?'))return;data=d;localStorage.setItem(KEY,JSON.stringify(data));save();alert('Backup restore ho gaya.');}catch{alert('Backup file valid nahi.')}};r.readAsText(f)}
function download(blob,name){const u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),1000)}
function tombstoneFilter(rows,deleted){const ids=new Set(deleted.map(Number));return rows.filter(x=>!ids.has(Number(x.id)))}
function mergeRows(localRows,remoteRows,deletedIds){const map=new Map();for(const x of remoteRows)map.set(String(x.id),x);for(const x of localRows){const k=String(x.id),old=map.get(k);if(!old||Number(x.updatedAt||0)>=Number(old.updatedAt||0))map.set(k,x)}return tombstoneFilter([...map.values()],deletedIds)}
function mergeData(local,remote){
 const out=blankData();for(const k of ['students','attendance','payments','diary','tests']){out._deleted[k]=[...new Set([...(local._deleted[k]||[]),...(remote._deleted[k]||[])].map(Number))];out[k]=mergeRows(local[k]||[],remote[k]||[],out._deleted[k])}
 return out;
}
function scheduleCloudSync(){clearTimeout(syncTimer);syncTimer=setTimeout(()=>syncNow(false),900)}
async function signUpCloud(){if(!cloud)return alert('Supabase load nahi hua; internet check karein.');const email=$('authEmail').value.trim(),password=$('authPassword').value;if(!email||password.length<6)return alert('Valid email aur 6+ character password enter karein.');setStatus('Account ban raha hai...');const {data:r,error}=await cloud.auth.signUp({email,password});if(error)return setStatus('Error: '+error.message);if(r.session){currentUser=r.user;await syncNow(true)}else setStatus('Account request ho gayi. Email verify karein, phir login karein.')}
async function signInCloud(){if(!cloud)return alert('Supabase load nahi hua.');const email=$('authEmail').value.trim(),password=$('authPassword').value;if(!email||!password)return alert('Email aur password enter karein.');setStatus('Login ho raha hai...');const {data:r,error}=await cloud.auth.signInWithPassword({email,password});if(error)return setStatus('Login error: '+error.message);currentUser=r.user;await syncNow(true)}
async function signOutCloud(){if(!cloud)return;const {error}=await cloud.auth.signOut();if(error)return setStatus(error.message);currentUser=null;setStatus('Logout. Phone par local data mojood hai.')}
async function syncNow(initial=false){
 if(!cloud||!currentUser||syncing)return;if(!navigator.onLine){setStatus('Internet band hai. Phone data safe; online aane par sync hoga.');return}
 syncing=true;setStatus('Cloud sync ho raha hai...');
 try{
  const {data:row,error}=await cloud.from('tuition_app_data').select('payload,updated_at').eq('user_id',currentUser.id).maybeSingle();
  if(error)throw error;
  if(row&&row.payload){data=mergeData(data,normalize(row.payload));localStorage.setItem(KEY,JSON.stringify(data));render()}
  else if(!row && !data.students.length && !data.attendance.length && !data.payments.length){
    // First-use migration: if this device has no local records, import the legacy cloud tables.
    const [sr,ar,pr]=await Promise.all([
      cloud.from('students').select('*'),
      cloud.from('attendance').select('*'),
      cloud.from('fee_payments').select('*')
    ]);
    if(!sr.error && !ar.error && !pr.error){
      data.students=sr.data.map(x=>({id:Number(x.id),name:x.name,fee:Number(x.monthly_fee||0),note:x.note||'',whatsapp:x.parent_whatsapp||'',updatedAt:Date.now()}));
      data.attendance=ar.data.map(x=>({id:Number(x.id),studentId:Number(x.student_id),date:String(x.attendance_date||''),status:x.status,updatedAt:Date.now()}));
      data.payments=pr.data.map(x=>({id:Number(x.id),studentId:Number(x.student_id),month:String(x.fee_month||'').slice(0,7),amount:Number(x.amount||0),date:String(x.paid_on||''),note:x.note||'',updatedAt:Date.now()}));
      localStorage.setItem(KEY,JSON.stringify(data));render();
    }
  }
  const payload=JSON.parse(JSON.stringify(data));
  const {error:upErr}=await cloud.from('tuition_app_data').upsert({user_id:currentUser.id,payload,updated_at:new Date().toISOString()},{onConflict:'user_id'});
  if(upErr)throw upErr;
  setStatus('Cloud sync mukammal. Diary, marks, attendance aur fees online save hain.');
 }catch(e){setStatus('Cloud sync error: '+(e.message||'Database error')+'. Phone par data save hai.')}
 finally{syncing=false}
}
function init(){
 $('attendanceDate').value=today;$('paymentDate').value=today;$('feeMonth').value=thisMonth;$('reportMonth').value=thisMonth;$('calendarMonth').value=thisMonth;
 $('diaryDate').value=$('diaryListDate').value=$('testDate').value=today;
 $('performanceFrom').value=dateOffset(today,-6);$('performanceTo').value=today;
 $('attendanceReportFrom').value=dateOffset(today,-6);$('attendanceReportTo').value=today;
 $('reportMonth').addEventListener('change',renderFees);$('attendanceDate').addEventListener('change',()=>{renderCalendar();renderDayList()});
 $('calendarMonth').addEventListener('change',renderCalendar);$('attendanceReportFrom').addEventListener('change',renderAttendanceReport);$('attendanceReportTo').addEventListener('change',renderAttendanceReport);$('attendanceReportStudent').addEventListener('change',renderAttendanceReport);
 $('diaryListDate').addEventListener('change',renderDiary);$('diaryListStudent').addEventListener('change',renderDiary);
 $('performanceStudent').addEventListener('change',renderPerformance);$('performanceFrom').addEventListener('change',renderPerformance);$('performanceTo').addEventListener('change',renderPerformance);
 render();
 if(cloud){cloud.auth.getSession().then(({data:r})=>{if(r.session){currentUser=r.session.user;syncNow(true)}});cloud.auth.onAuthStateChange((event,session)=>{if(event==='SIGNED_IN'&&session){currentUser=session.user;setTimeout(()=>syncNow(true),0)}if(event==='SIGNED_OUT'){currentUser=null;setStatus('Logout. Phone par local data mojood hai.')}})}
}
window.addEventListener('online',()=>{if(currentUser)syncNow(true)});
window.addEventListener('offline',()=>setStatus('Internet band. Data phone par safe hai.'));
if('serviceWorker'in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{});
init();
