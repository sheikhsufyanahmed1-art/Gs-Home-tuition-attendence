GS Tuition Academy — Offline + Supabase Cloud Sync

Files:
- index.html
- app.js
- sw.js
- manifest.webmanifest
- SUPABASE-SETUP.sql

PEHLE ZAROORI:
1. Apni current app se JSON Backup download karein.
2. Supabase project mein pehle banaye gaye students, attendance aur fee_payments tables aur RLS policies rehne dein.
3. Supabase > SQL Editor > New Query mein SUPABASE-SETUP.sql ka code run karein. Ye students table mein note column add karta hai.

GITHUB UPDATE:
1. ZIP extract karein.
2. GitHub repository ke root mein tamam files upload karke purani files replace karein.
3. Commit changes karein.
4. App ko internet ke sath Chrome mein open/refresh karein.

ACCOUNT:
- App mein Cloud Account section mein apna email/password enter karein.
- Pehli baar Naya Account Banayein dabayein.
- Agar email verification enabled ho to inbox mein link verify karein, phir Login karein.
- Login ke baad pehli sync current phone ke local records aur cloud records ko merge karegi.
- Agli baar isi email/password se login karne par cloud records load honge.

FEATURES:
- App offline attendance aur fees entry ke liye localStorage use karti hai.
- Internet available aur login active hone par data Supabase ke sath sync hota hai.
- Students, attendance aur fee payments alag tables mein store hote hain.
- RLS policies har logged-in user ko sirf apna data access karne deti hain.
- Fee month aur asal payment date alag store hoti hain.
- Manual JSON backup/restore bhi available hai.

IMPORTANT LIMITS / SAFETY:
- Pehli baar account login aur cloud data download karne ke liye internet zaroori hai.
- Offline mein naya data phone par save hota hai; internet aane par sync hota hai.
- Chrome ka site data clear karne se unsynced local changes delete ho sakti hain. Sync complete hone ka status dekh kar hi site data clear karein; regular JSON backup bhi rakhein.
- App ko dusre phone par use karne ke liye isi account se login karein.
- Publishable key browser mein rakhna theek hai; Secret/Service Role key kabhi app mein na daalein aur kisi ko na bhejein.
- Is app ka cloud sync ek single-user tuition workflow ke liye banaya gaya hai. Ek hi account par multiple devices se ek waqt mein same record edit karne par latest sync ka data jeet sakta hai.
