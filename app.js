// GS Tuition Academy - Roman Urdu App
const KEY='gs_tuition_data_v2';
let data=JSON.parse(localStorage.getItem(KEY)||'{"students":[],"attendance":[],"payments":[]}');
const $=id=>document.getElementById(id);
const today=new Date().toLocaleDateString('en-CA');
const thisMonth=today.slice(0,7);
function save(){localStorage.setItem(KEY,JSON.stringify(data))}
function money(n){return 'Rs. '+Number(n||0).toLocaleString('en-PK')}
function safe(s){return String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function showTab(id){document.querySelectorAll('main section').forEach(x=>x.classList.add('hidden'));$(id).classList.remove('hidden');render()}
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
function addPayment(){
 const studentId=Number($('feeStudent').value),month=$('feeMonth').value,amount=Number($('amount').value),date=$('paymentDate').value,note=$('paymentNote').value.trim();
 if(!studentId||!month||amount<=0||!date){alert('Student, month, amount aur date sahi enter karein.');return}
 data.payments.push({id:Date.now()+Math.floor(Math.random()*1000),studentId,month,amount,date,note});
 $('amount').value='';$('paymentNote').value='';save();render();alert('Fees payment save ho gayi!');
}
function deletePayment(id){if(confirm('Is payment ko delete karna hai?')){data.payments=data.payments.filter(p=>p.id!==id);save();render()}}
function render(){
 save();const students=data.students,payments=data.payments,att=data.attendance;
 $('total').textContent=students.length;
 const todays=att.filter(a=>a.date===today);
 $('present').textContent=todays.filter(a=>a.status==='Present').length;
 $('absent').textContent=todays.filter(a=>a.status==='Absent').length;
 const currentPaid=payments.filter(p=>p.month===thisMonth).reduce((n,p)=>n+p.amount,0);
 const expected=students.reduce((n,s)=>n+s.fee,0);
 $('received').textContent=money(currentPaid);$('remaining').textContent=money(Math.max(0,expected-currentPaid));
 $('studentList').innerHTML=students.length?students.map(s=>`<div class="student"><b>${safe(s.name)}</b><br>Monthly Fees: ${money(s.fee)} ${s.note?' | '+safe(s.note):''}<br><button class="red" onclick="deleteStudent(${s.id})">Delete Student</button></div>`).join(''):'Abhi koi student add nahi hua.';
 const opts=students.map(s=>`<option value="${s.id}">${safe(s.name)}</option>`).join('');
 const oldA=$('attendanceStudent').value,oldF=$('feeStudent').value;
 $('attendanceStudent').innerHTML=opts;$('feeStudent').innerHTML=opts;
 if(students.some(s=>String(s.id)===oldA))$('attendanceStudent').value=oldA;
 if(students.some(s=>String(s.id)===oldF))$('feeStudent').value=oldF;
 const month=$('reportMonth').value||thisMonth;
 $('feeReport').innerHTML=students.length?`<table><tr><th>Student</th><th>Monthly Fee</th><th>Paid</th><th>Remaining</th><th>Status</th></tr>${students.map(s=>{
 const paid=payments.filter(p=>p.studentId===s.id&&p.month===month).reduce((n,p)=>n+p.amount,0),due=Math.max(0,s.fee-paid),status=due===0?'Paid':paid>0?'Partial':'Unpaid';
 return `<tr><td>${safe(s.name)}</td><td>${money(s.fee)}</td><td>${money(paid)}</td><td>${money(due)}</td><td>${status}</td></tr>`}).join('')}</table>`:'Pehle students add karein.';
 $('history').innerHTML=payments.slice().sort((a,b)=>b.date.localeCompare(a.date)).map(p=>{let s=students.find(x=>x.id===p.studentId);return `<p>${safe(s?.name||'Deleted Student')} — ${money(p.amount)} — ${p.month} — ${p.date} <button class="red" onclick="deletePayment(${p.id})">Delete</button></p>`}).join('')||'Abhi koi payment record nahi.';
 renderCalendar();renderDayList();
}
function renderCalendar(){
 const value=$('calendarMonth').value||thisMonth;if(!value)return;
 const [y,m]=value.split('-').map(Number),offset=new Date(y,m-1,1).getDay(),days=new Date(y,m,0).getDate();
 let html=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map(x=>`<div class="note">${x}</div>`).join('');
 for(let i=0;i<offset;i++)html+='<div></div>';
 for(let d=1;d<=days;d++){const date=`${y}-${String(m).padStart(2,'0')}-${String(d).padStart(2,'0')}`;const count=data.attendance.filter(a=>a.date===date).length;html+=`<button class="day" onclick="selectAttendanceDate('${date}')">${d}${count?' •':''}</button>`}
 $('calendar').innerHTML=html;
}
function selectAttendanceDate(date){$('attendanceDate').value=date;renderDayList()}
function renderDayList(){const date=$('attendanceDate').value;const list=data.attendance.filter(a=>a.date===date);$('dayList').innerHTML=data.students.map(s=>{const a=list.find(x=>x.studentId===s.id);return `<p>${safe(s.name)}: <b>${a?a.status:'Not Marked'}</b></p>`}).join('')||'Abhi students add nahi huay.'}
function backup(){const blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json'});download(blob,'GS-Tuition-Backup.json')}
function restore(){const f=$('backupFile').files[0];if(!f){alert('Backup file select karein.');return}const r=new FileReader();r.onload=()=>{try{const d=JSON.parse(r.result);if(!Array.isArray(d.students)||!Array.isArray(d.attendance)||!Array.isArray(d.payments))throw 0;if(!confirm('Maujooda data replace ho jayega. Continue?'))return;data=d;save();render();alert('Backup restore ho gaya!')}catch{alert('Backup file valid nahi hai.')}};r.readAsText(f)}
function exportCSV(){const rows=[['Student','Monthly Fee','Month','Paid','Remaining']];const months=[...new Set(data.payments.map(p=>p.month))];data.students.forEach(s=>(months.length?months:[thisMonth]).forEach(m=>{const paid=data.payments.filter(p=>p.studentId===s.id&&p.month===m).reduce((n,p)=>n+p.amount,0);rows.push([s.name,s.fee,m,paid,Math.max(0,s.fee-paid)])}));const csv='\ufeff'+rows.map(r=>r.map(v=>'"'+String(v).replace(/"/g,'""')+'"').join(',')).join('\n');download(new Blob([csv],{type:'text/csv;charset=utf-8'}),'GS-Tuition-Fees.csv')}
function download(blob,name){const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
$('attendanceDate').value=today;$('paymentDate').value=today;$('feeMonth').value=thisMonth;$('reportMonth').value=thisMonth;$('calendarMonth').value=thisMonth;
$('reportMonth').onchange=render;$('calendarMonth').onchange=renderCalendar;$('attendanceDate').onchange=renderDayList;
if('serviceWorker'in navigator){navigator.serviceWorker.register('./sw.js').catch(()=>{});}
render();
