/* مزامنة شخصيات البوت → Firestore (police_civilians)
   - تشتغل كل ساعة (مو كل 6 ثواني)
   - ما تمسح الداتا: تكتب بس الفرق (جديد/معدّل) وتحذف فقط اللي اختفى من البوت
   التشغيل:  npm i firebase-admin  ثم  node bot-sync.js
   ضع ملف serviceAccount.json (من Firebase Console → Project settings → Service accounts) جنب الملف */
const admin = require('firebase-admin');
admin.initializeApp({ credential: admin.credential.cert(require('./serviceAccount.json')) });
const db = admin.firestore();
const COL = 'police_civilians';
const EVERY = 60 * 60 * 1000; // ساعة

// 👇 اربطها ببيانات البوت عندك: ترجع [{ discordId, characters:[{sonyId,name,gender,birth,place,job}] }]
async function fetchUsersFromBot() { return []; }

const cut = (v, n) => String(v == null ? '' : v).trim().slice(0, n);
const same = (a, b) => ['name', 'gender', 'birth', 'place', 'job', 'discordId', 'sonyId'].every((k) => a[k] === b[k]);

async function syncOnce() {
  const users = await fetchUsersFromBot();
  const want = new Map();
  for (const u of users) {
    const did = cut(u.discordId, 25);
    if (!/^\d{5,25}$/.test(did)) continue;
    for (const ch of (u.characters || []).slice(0, 20)) {
      const safe = cut(ch.sonyId, 20).replace(/[^a-zA-Z0-9_-]/g, '');
      if (!safe) continue;
      want.set('bot_' + safe, {
        source: 'bot', discordId: did, sonyId: cut(ch.sonyId, 20), name: cut(ch.name, 80) || 'Unknown',
        gender: cut(ch.gender, 20), birth: cut(ch.birth, 30), place: cut(ch.place, 60), job: cut(ch.job, 60)
      });
    }
  }
  if (!want.size) { console.log('[sync] البوت رجّع قائمة فاضية — تخطّي عشان ما نمسح الداتا بالغلط'); return; }
  const snap = await db.collection(COL).where('source', '==', 'bot').get();
  const have = new Map(snap.docs.map((d) => [d.id, d.data()]));
  const batch = db.batch(); let add = 0, del = 0;
  for (const [id, data] of want) {
    if (!have.has(id) || !same(have.get(id), data)) { batch.set(db.collection(COL).doc(id), { ...data, id, syncedAt: Date.now() }, { merge: true }); add++; }
  }
  for (const id of have.keys()) if (!want.has(id)) { batch.delete(db.collection(COL).doc(id)); del++; }
  if (add || del) await batch.commit();
  console.log(`[sync] ${new Date().toISOString()} +${add} -${del}`);
}

syncOnce().catch(console.error);
setInterval(() => syncOnce().catch(console.error), EVERY);
