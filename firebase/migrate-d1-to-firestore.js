/* ينقل بياناتك القديمة من Cloudflare D1 إلى Firestore (مرة وحدة)
   node migrate-d1-to-firestore.js https://موقعك.workers.dev   (لازم الموقع القديم يكون شغال)  */
const admin = require('firebase-admin');
admin.initializeApp({ credential: admin.credential.cert(require('./serviceAccount.json')) });
const db = admin.firestore();
const site = (process.argv[2] || '').replace(/\/$/, '');
const COLS = ['users','cases','wanted','civilians','duty','markers','nodes','links','logs','tasks','taskfiles'].map((x) => 'police_' + x);
(async () => {
  for (const c of COLS) {
    const rows = await (await fetch(`${site}/api/db?c=${c}`)).json();
    for (let i = 0; i < rows.length; i += 400) {
      const b = db.batch();
      rows.slice(i, i + 400).forEach((r) => { const { id, ...d } = r; b.set(db.collection(c).doc(id), d); });
      await b.commit();
    }
    console.log(c, rows.length);
  }
})();
