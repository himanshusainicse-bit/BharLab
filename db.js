// ── BharLab Database Layer ────────────────────────────────────────────────
// Firestore + localStorage dual sync
// Firestore primary, localStorage fallback/cache

import { initializeApp, getApps } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js";
import {
  getFirestore,
  collection, doc,
  getDoc, getDocs, setDoc, updateDoc, deleteDoc,
  query, where, orderBy, limit,
  onSnapshot
} from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";

// ── Firebase Init ─────────────────────────────────────────────────────────
const firebaseConfig = {
  apiKey: "AIzaSyDhCrzmZFikb6OloDhFtkOgFBY9I45dCAw",
  authDomain: "bharlab-dce90.firebaseapp.com",
  projectId: "bharlab-dce90",
  storageBucket: "bharlab-dce90.firebasestorage.app",
  messagingSenderId: "595396729339",
  appId: "1:595396729339:web:7a531c3a3c7b40f8dfd35e"
};

const app = getApps().length ? getApps()[0] : initializeApp(firebaseConfig);
const db  = getFirestore(app);

// ── localStorage helpers ──────────────────────────────────────────────────
const ls = {
  get: (k) => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch(e) { return null; } },
  set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch(e) {} },
  arr: (k) => { const v = ls.get(k); return Array.isArray(v) ? v : []; }
};

// ── Firestore available check ─────────────────────────────────────────────
let _fsAvailable = true;
async function fsCheck() {
  try {
    await getDocs(query(collection(db, 'users'), limit(1)));
    _fsAvailable = true;
  } catch(e) {
    _fsAvailable = false;
    console.warn('Firestore unavailable, using localStorage only');
  }
}
fsCheck();

// ══════════════════════════════════════════════════════════════════════════
// USERS
// ══════════════════════════════════════════════════════════════════════════

// Saare users lo (Firestore + localStorage merge)
window.DB_getUsers = async function() {
  const lsUsers = ls.arr('bharlabUsers');
  if (!_fsAvailable) return lsUsers;
  try {
    const snap = await getDocs(collection(db, 'users'));
    const fsUsers = snap.docs.map(d => d.data());
    // Merge: Firestore data primary, localStorage mein bhi cache karo
    if (fsUsers.length > 0) {
      // Firestore users ko localStorage mein sync karo
      const merged = [...fsUsers];
      // localStorage mein jo hain lekin Firestore mein nahi — unhe bhi add karo
      lsUsers.forEach(lu => {
        if (!merged.find(u => u.phone === lu.phone)) merged.push(lu);
      });
      ls.set('bharlabUsers', merged);
      return merged;
    }
    return lsUsers;
  } catch(e) {
    console.warn('DB_getUsers Firestore failed:', e.message);
    return lsUsers;
  }
};

// User save karo (signup)
window.DB_saveUser = async function(user) {
  // localStorage mein hamesha save karo
  const users = ls.arr('bharlabUsers');
  const idx = users.findIndex(u => u.phone === user.phone);
  if (idx !== -1) users[idx] = user; else users.push(user);
  ls.set('bharlabUsers', users);

  // Firestore mein bhi save karo
  if (!_fsAvailable) return;
  try {
    await setDoc(doc(db, 'users', String(user.phone)), {
      ...user,
      _updatedAt: new Date().toISOString()
    });
    console.log('✅ User saved to Firestore:', user.phone);
  } catch(e) {
    console.warn('DB_saveUser Firestore failed (saved to localStorage):', e.message);
  }
};

// User update karo
window.DB_updateUser = async function(phone, updates) {
  // localStorage update
  const users = ls.arr('bharlabUsers');
  const idx = users.findIndex(u => u.phone === phone);
  if (idx !== -1) { users[idx] = { ...users[idx], ...updates }; ls.set('bharlabUsers', users); }

  // Firestore update
  if (!_fsAvailable) return;
  try {
    await updateDoc(doc(db, 'users', String(phone)), { ...updates, _updatedAt: new Date().toISOString() });
  } catch(e) {
    console.warn('DB_updateUser Firestore failed:', e.message);
  }
};

// Phone se user dhundho
window.DB_getUserByPhone = async function(phone) {
  if (!_fsAvailable) {
    return ls.arr('bharlabUsers').find(u => u.phone === String(phone)) || null;
  }
  try {
    const d = await getDoc(doc(db, 'users', String(phone)));
    if (d.exists()) return d.data();
    // localStorage fallback
    return ls.arr('bharlabUsers').find(u => u.phone === String(phone)) || null;
  } catch(e) {
    return ls.arr('bharlabUsers').find(u => u.phone === String(phone)) || null;
  }
};

// ══════════════════════════════════════════════════════════════════════════
// BOOKINGS
// ══════════════════════════════════════════════════════════════════════════

window.DB_saveBooking = async function(booking) {
  // localStorage
  const bookings = ls.arr('bharlabBookings');
  const idx = bookings.findIndex(b => String(b.id) === String(booking.id));
  if (idx !== -1) bookings[idx] = booking; else bookings.unshift(booking);
  ls.set('bharlabBookings', bookings);

  // Firestore
  if (!_fsAvailable) return;
  try {
    await setDoc(doc(db, 'bookings', String(booking.id)), {
      ...booking,
      _updatedAt: new Date().toISOString()
    });
    console.log('✅ Booking saved to Firestore:', booking.id);
  } catch(e) {
    console.warn('DB_saveBooking Firestore failed:', e.message);
  }
};

window.DB_updateBooking = async function(bookingId, updates) {
  // localStorage
  const bookings = ls.arr('bharlabBookings');
  const idx = bookings.findIndex(b => String(b.id) === String(bookingId));
  if (idx !== -1) { bookings[idx] = { ...bookings[idx], ...updates }; ls.set('bharlabBookings', bookings); }

  // Firestore
  if (!_fsAvailable) return;
  try {
    await updateDoc(doc(db, 'bookings', String(bookingId)), { ...updates, _updatedAt: new Date().toISOString() });
    console.log('✅ Booking updated in Firestore:', bookingId);
  } catch(e) {
    console.warn('DB_updateBooking Firestore failed:', e.message);
  }
};

window.DB_getBookings = async function() {
  const lsBookings = ls.arr('bharlabBookings');
  if (!_fsAvailable) return lsBookings;
  try {
    const snap = await getDocs(query(collection(db, 'bookings'), orderBy('createdAt', 'desc')));
    const fsBookings = snap.docs.map(d => d.data());
    if (fsBookings.length > 0) {
      ls.set('bharlabBookings', fsBookings);
      return fsBookings;
    }
    return lsBookings;
  } catch(e) {
    return lsBookings;
  }
};

// ══════════════════════════════════════════════════════════════════════════
// NOTIFICATIONS
// ══════════════════════════════════════════════════════════════════════════

window.DB_saveNotification = async function(notif) {
  // localStorage
  const notifs = ls.arr('bharlabNotifications');
  notifs.unshift(notif);
  ls.set('bharlabNotifications', notifs);

  // Firestore
  if (!_fsAvailable) return;
  try {
    await setDoc(doc(db, 'notifications', String(notif.id)), {
      ...notif,
      _updatedAt: new Date().toISOString()
    });
  } catch(e) {
    console.warn('DB_saveNotification Firestore failed:', e.message);
  }
};

window.DB_updateNotification = async function(notifId, updates) {
  // localStorage
  const notifs = ls.arr('bharlabNotifications');
  const idx = notifs.findIndex(n => String(n.id) === String(notifId));
  if (idx !== -1) { notifs[idx] = { ...notifs[idx], ...updates }; ls.set('bharlabNotifications', notifs); }

  // Firestore
  if (!_fsAvailable) return;
  try {
    await updateDoc(doc(db, 'notifications', String(notifId)), updates);
  } catch(e) {
    console.warn('DB_updateNotification Firestore failed:', e.message);
  }
};

window.DB_getNotifications = async function(workerPhone) {
  const lsNotifs = ls.arr('bharlabNotifications').filter(n => n.workerPhone === workerPhone);
  if (!_fsAvailable) return lsNotifs;
  try {
    const snap = await getDocs(query(
      collection(db, 'notifications'),
      where('workerPhone', '==', String(workerPhone)),
      orderBy('createdAt', 'desc'),
      limit(50)
    ));
    const fsNotifs = snap.docs.map(d => d.data());
    return fsNotifs.length > 0 ? fsNotifs : lsNotifs;
  } catch(e) {
    return lsNotifs;
  }
};

// Employer notifications
window.DB_saveEmpNotification = async function(notif) {
  const notifs = ls.arr('bharlabEmployerNotifications');
  notifs.unshift(notif);
  ls.set('bharlabEmployerNotifications', notifs);

  if (!_fsAvailable) return;
  try {
    await setDoc(doc(db, 'emp_notifications', String(notif.id)), {
      ...notif,
      _updatedAt: new Date().toISOString()
    });
  } catch(e) {
    console.warn('DB_saveEmpNotification Firestore failed:', e.message);
  }
};

window.DB_getEmpNotifications = async function(employerPhone) {
  const lsNotifs = ls.arr('bharlabEmployerNotifications').filter(n => n.employerPhone === employerPhone);
  if (!_fsAvailable) return lsNotifs;
  try {
    const snap = await getDocs(query(
      collection(db, 'emp_notifications'),
      where('employerPhone', '==', String(employerPhone)),
      orderBy('createdAt', 'desc'),
      limit(50)
    ));
    const fsNotifs = snap.docs.map(d => d.data());
    return fsNotifs.length > 0 ? fsNotifs : lsNotifs;
  } catch(e) {
    return lsNotifs;
  }
};

// ══════════════════════════════════════════════════════════════════════════
// REVIEWS
// ══════════════════════════════════════════════════════════════════════════

window.DB_saveReview = async function(review) {
  const reviews = ls.arr('bharlabReviews');
  reviews.unshift(review);
  ls.set('bharlabReviews', reviews);

  if (!_fsAvailable) return;
  try {
    await setDoc(doc(db, 'reviews', String(review.id)), review);
  } catch(e) {
    console.warn('DB_saveReview Firestore failed:', e.message);
  }
};

window.DB_saveWorkerReview = async function(review) {
  const reviews = ls.arr('bharlabWorkerReviews');
  reviews.unshift(review);
  ls.set('bharlabWorkerReviews', reviews);

  if (!_fsAvailable) return;
  try {
    await setDoc(doc(db, 'worker_reviews', String(review.id)), review);
  } catch(e) {
    console.warn('DB_saveWorkerReview Firestore failed:', e.message);
  }
};

// ══════════════════════════════════════════════════════════════════════════
// REPORTS / REFUNDS
// ══════════════════════════════════════════════════════════════════════════

window.DB_saveReport = async function(report) {
  const reports = ls.arr('bharlabReports');
  reports.unshift(report);
  ls.set('bharlabReports', reports);

  if (!_fsAvailable) return;
  try {
    await setDoc(doc(db, 'reports', String(report.id)), report);
  } catch(e) {
    console.warn('DB_saveReport Firestore failed:', e.message);
  }
};

window.DB_saveRefund = async function(refund) {
  const refunds = ls.arr('bharlabRefunds');
  refunds.unshift(refund);
  ls.set('bharlabRefunds', refunds);

  if (!_fsAvailable) return;
  try {
    await setDoc(doc(db, 'refunds', String(refund.id)), refund);
  } catch(e) {
    console.warn('DB_saveRefund Firestore failed:', e.message);
  }
};

// ══════════════════════════════════════════════════════════════════════════
// MIGRATION — localStorage → Firestore (ek baar)
// ══════════════════════════════════════════════════════════════════════════

window.DB_migrate = async function() {
  if (!_fsAvailable) { alert('❌ Firestore available nahi hai'); return 0; }
  let count = 0;
  console.log('🔄 Migration shuru...');

  const users = ls.arr('bharlabUsers');
  for (const u of users) {
    if (u.phone) { await window.DB_saveUser(u); count++; }
  }

  const bookings = ls.arr('bharlabBookings');
  for (const b of bookings) {
    if (b.id) { await window.DB_saveBooking(b); count++; }
  }

  const notifs = ls.arr('bharlabNotifications');
  for (const n of notifs) {
    if (n.id) { await window.DB_saveNotification(n); count++; }
  }

  const reviews = ls.arr('bharlabReviews');
  for (const r of reviews) {
    if (r.id) { await window.DB_saveReview(r); count++; }
  }

  const wReviews = ls.arr('bharlabWorkerReviews');
  for (const r of wReviews) {
    if (r.id) { await window.DB_saveWorkerReview(r); count++; }
  }

  console.log(`✅ Migration complete — ${count} records`);
  return count;
};

console.log('✅ BharLab DB layer loaded — Firestore: bharlab-dce90');
