GS Tuition Academy — Roman Urdu Attendance + Fees App

Files:
- index.html
- app.js
- sw.js
- manifest.webmanifest

GitHub Pages par update:
1. Is ZIP ko extract karein.
2. GitHub repository ke root mein tamam 5 files upload karein aur purani files replace karein.
3. Commit changes karein.
4. App ko internet ke sath Chrome mein dobara open karein. Updated service worker purana cache replace karega.

Features:
- Har student ki alag monthly fee
- Attendance ka alag section aur monthly calendar
- Fees ka alag section; dashboard par fees ke numbers nahi dikhaye jate
- Payment save karte waqt alag select karein ke fee kis mahine ki hai aur asal payment kis tareekh ko mili
- Misal: December ki fee January mein mile to fee month December rakhein aur payment date January ki dalein
- Kisi bhi month ka total, received, remaining aur student-wise report
- Payment history, JSON backup/restore aur CSV export
- Offline cache; data isi phone ke isi browser mein localStorage mein save hota hai

DATA SAFETY:
- Is update mein purana data key same rakha gaya hai, is liye isi browser mein maujood app records ko preserve karna chahiye.
- Phir bhi update se pehle Backup download kar lena behtar hai.
- GitHub Pages records ko cloud par sync nahi karta. Browser ka site data clear karne se records delete ho sakte hain. Regular backup rakhein.
