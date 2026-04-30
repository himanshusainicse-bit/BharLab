// ── BharLab Firestore Service ─────────────────────────────────────────────
// Ye file localStorage ki jagah Firestore use karti hai
// CDN se load hoti hai — koi npm/build step nahi chahiye

import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js";
import {
  getFirestore,
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  addDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  limit,
  onSnapshot,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";

import firebaseConfig from "./firebase-config.js";

// ── Init ──────────────────────────────────────────────────────────────────
const app = initializeApp(firebaseConfig);
const db  = getFirestore(app);

// ── Collection names ──────────────────────────────────────────────────────
const USERS         = "users";
const BOOKINGS      = "bookings";
const NOTIFICATIONS = "notifications";
const EMP_NOTIFS    = "emp_notifications";
const REVIEWS       = "reviews";
const WORKER_REVIEWS= "worker_reviews";
const REPORTS       = "reports";
const REFUNDS       = "refunds";
const CANCELLATIONS = "cancellations";
const WITHDRAWALS   = "withdrawals";
const CHATS         = "chats";
const PORTFOLIOS    = "portfolios";
const CONTACT_MSGS  = "contact_messages";

// ── Helper: localStorage fallback ─────────────────────────────────────────
// Jab tak Firestore load ho, localStorage se kaam chalao
function lsGet(key) {
  try { return JSON.parse(localStorage.getItem(key) || 'null'); } catch(e) { return null; }
}
function lsSet(key, val) {
  try { localStorage.setItem(key, JSON.stringify(val)); } catch(e) {}
}

// ── USERS ─────────────────────────────────────────────────────────────────

// Phone se user dhundho
window.FS_getUserByPhone = async function(phone) {
  try {
    const q = query(collection(db, USERS), where("phone", "==", String(phone)));
    const snap = await getDocs(q);
    if (snap.empty) return null;
    return { id: snap.docs[0].id, ...snap.docs[0].data() };
  } catch(e) {
    console.warn("Firestore getUserByPhone failed, using localStorage:", e);
    const users = lsGet('bharlabUsers') || [];
    return users.find(u => u.phone === phone) || null;
  }
};

// Email se user dhundho
window.FS_getUserByEmail = async function(email) {
  try {
    const q = query(collection(db, USERS), where("email", "==", String(email).toLowerCase()));
    const snap = await getDocs(q);
    if (snap.empty) return null;
    return { id: snap.docs[0].id, ...snap.docs[0].data() };
  } catch(e) {
    console.warn("Firestore getUserByEmail failed, using localStorage:", e);
    const users = lsGet('bharlabUsers') || [];
    return users.find(u => u.email === email) || null;
  }
};

// Saare users lo
window.FS_getAllUsers = async function() {
  try {
    const snap = await getDocs(collection(db, USERS));
    return snap.docs.map(d => ({ id: d.id, ...d.data() }));
  } catch(e) {
    console.warn("Firestore getAllUsers failed, using localStorage:", e);
    return lsGet('bharlabUsers') || [];
  }
};

// User save karo (signup)
window.FS_saveUser = async function(user) {
  try {
    const phone = String(user.phone);
    await setDoc(doc(db, USERS, phone), {
      ...user,
      phone,
      createdAt: user.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString()
    });
    // localStorage mein bhi rakho as cache
    const users = lsGet('bharlabUsers') || [];
    const idx = users.findIndex(u => u.phone === phone);
    if (idx !== -1) users[idx] = user; else users.push(user);
    lsSet('bharlabUsers', users);
    return true;
  } catch(e) {
    console.warn("Firestore saveUser failed, using localStorage:", e);
    const users = lsGet('bharlabUsers') || [];
    const idx = users.findIndex(u => u.phone === user.phone);
    if (idx !== -1) users[idx] = user; else users.push(user);
    lsSet('bharlabUsers', users);
    return false;
  }
};

// User update karo
window.FS_updateUser = async function(phone, updates) {
  try {
    await updateDoc(doc(db, USERS, String(phone)), {
      ...updates,
      updatedAt: new Date().toISOString()
    });
    // localStorage cache update
    const users = lsGet('bharlabUsers') || [];
    const idx = users.findIndex(u => u.phone === phone);
    if (idx !== -1) { users[idx] = { ...users[idx], ...updates }; lsSet('bharlabUsers', users); }
    return true;
  } catch(e) {
    console.warn("Firestore updateUser failed, using localStorage:", e);
    const users = lsGet('bharlabUsers') || [];
    const idx = users.findIndex(u => u.phone === phone);
    if (idx !== -1) { users[idx] = { ...users[idx], ...updates }; lsSet('bharlabUsers', users); }
    return false;
  }
};

// ── BOOKINGS ──────────────────────────────────────────────────────────────

// Booking save karo
window.FS_saveBooking = async function(booking) {
  try {
    await setDoc(doc(db, BOOKINGS, String(booking.id)), {
      ...booking,
      createdAt: booking.createdAt || new Date().toISOString()
    });
    // localStorage cache
    const bookings = lsGet('bharlabBookings') || [];
    bookings.unshift(booking);
    lsSet('bharlabBookings', bookings);
    return true;
  } catch(e) {
    console.warn("Firestore saveBooking failed, using localStorage:", e);
    const bookings = lsGet('bharlabBookings') || [];
    bookings.unshift(booking);
    lsSet('bharlabBookings', bookings);
    return false;
  }
};

// Booking update karo (status change etc.)
window.FS_updateBooking = async function(bookingId, updates) {
  try {
    await updateDoc(doc(db, BOOKINGS, String(bookingId)), updates);
    // localStorage cache update
    const bookings = lsGet('bharlabBookings') || [];
    const idx = bookings.findIndex(b => String(b.id) === String(bookingId));
    if (idx !== -1) { bookings[idx] = { ...bookings[idx], ...updates }; lsSet('bharlabBookings', bookings); }
    return true;
  } catch(e) {
    console.warn("Firestore updateBooking failed:", e);
    const bookings = lsGet('bharlabBookings') || [];
    const idx = bookings.findIndex(b => String(b.id) === String(bookingId));
    if (idx !== -1) { bookings[idx] = { ...bookings[idx], ...updates }; lsSet('bharlabBookings', bookings); }
    return false;
  }
};

// Employer ki bookings lo
window.FS_getEmployerBookings = async function(employerPhone) {
  try {
    const q = query(
      collection(db, BOOKINGS),
      where("employerPhone", "==", String(employerPhone)),
      orderBy("createdAt", "desc")
    );
    const snap = await getDocs(q);
    return snap.docs.map(d => d.data());
  } catch(e) {
    console.warn("Firestore getEmployerBookings failed, using localStorage:", e);
    const bookings = lsGet('bharlabBookings') || [];
    return bookings.filter(b => b.employerPhone === employerPhone);
  }
};

// Worker ki bookings lo
window.FS_getWorkerBookings = async function(workerPhone) {
  try {
    const q = query(
      collection(db, BOOKINGS),
      where("workerPhone", "==", String(workerPhone)),
      orderBy("createdAt", "desc")
    );
    const snap = await getDocs(q);
    return snap.docs.map(d => d.data());
  } catch(e) {
    console.warn("Firestore getWorkerBookings failed, using localStorage:", e);
    const bookings = lsGet('bharlabBookings') || [];
    return bookings.filter(b => b.workerPhone === workerPhone);
  }
};

// Saari bookings (admin ke liye)
window.FS_getAllBookings = async function() {
  try {
    const snap = await getDocs(query(collection(db, BOOKINGS), orderBy("createdAt", "desc")));
    return snap.docs.map(d => d.data());
  } catch(e) {
    console.warn("Firestore getAllBookings failed, using localStorage:", e);
    return lsGet('bharlabBookings') || [];
  }
};

// ── NOTIFICATIONS ─────────────────────────────────────────────────────────

// Worker notification save karo
window.FS_saveNotification = async function(notif) {
  try {
    await setDoc(doc(db, NOTIFICATIONS, String(notif.id)), {
      ...notif,
      createdAt: notif.createdAt || new Date().toISOString()
    });
    return true;
  } catch(e) {
    console.warn("Firestore saveNotification failed:", e);
    return false;
  }
};

// Worker ki notifications lo
window.FS_getWorkerNotifications = async function(workerPhone) {
  try {
    const q = query(
      collection(db, NOTIFICATIONS),
      where("workerPhone", "==", String(workerPhone)),
      orderBy("createdAt", "desc"),
      limit(50)
    );
    const snap = await getDocs(q);
    return snap.docs.map(d => d.data());
  } catch(e) {
    console.warn("Firestore getWorkerNotifications failed, using localStorage:", e);
    const all = lsGet('bharlabNotifications') || [];
    return all.filter(n => n.workerPhone === workerPhone);
  }
};

// Notification read mark karo
window.FS_markNotificationRead = async function(notifId) {
  try {
    await updateDoc(doc(db, NOTIFICATIONS, String(notifId)), { read: true });
    return true;
  } catch(e) { return false; }
};

// Employer notification save karo
window.FS_saveEmpNotification = async function(notif) {
  try {
    await setDoc(doc(db, EMP_NOTIFS, String(notif.id)), {
      ...notif,
      createdAt: notif.createdAt || new Date().toISOString()
    });
    return true;
  } catch(e) { return false; }
};

// Employer ki notifications lo
window.FS_getEmpNotifications = async function(employerPhone) {
  try {
    const q = query(
      collection(db, EMP_NOTIFS),
      where("employerPhone", "==", String(employerPhone)),
      orderBy("createdAt", "desc"),
      limit(50)
    );
    const snap = await getDocs(q);
    return snap.docs.map(d => d.data());
  } catch(e) {
    console.warn("Firestore getEmpNotifications failed, using localStorage:", e);
    const all = lsGet('bharlabEmployerNotifications') || [];
    return all.filter(n => n.employerPhone === employerPhone);
  }
};

// ── REVIEWS ───────────────────────────────────────────────────────────────

window.FS_saveReview = async function(review) {
  try {
    await setDoc(doc(db, REVIEWS, String(review.id)), review);
    return true;
  } catch(e) { return false; }
};

window.FS_getApprovedReviews = async function() {
  try {
    const q = query(collection(db, REVIEWS), where("status", "==", "approved"), orderBy("createdAt", "desc"), limit(20));
    const snap = await getDocs(q);
    return snap.docs.map(d => d.data());
  } catch(e) {
    return (lsGet('bharlabReviews') || []).filter(r => r.status === 'approved');
  }
};

window.FS_saveWorkerReview = async function(review) {
  try {
    await setDoc(doc(db, WORKER_REVIEWS, String(review.id)), review);
    return true;
  } catch(e) { return false; }
};

window.FS_getWorkerReviews = async function(workerPhone) {
  try {
    const q = query(collection(db, WORKER_REVIEWS), where("workerPhone", "==", String(workerPhone)), where("status", "==", "approved"));
    const snap = await getDocs(q);
    return snap.docs.map(d => d.data());
  } catch(e) {
    return (lsGet('bharlabWorkerReviews') || []).filter(r => r.workerPhone === workerPhone && r.status === 'approved');
  }
};

// ── REPORTS ───────────────────────────────────────────────────────────────

window.FS_saveReport = async function(report) {
  try {
    await setDoc(doc(db, REPORTS, String(report.id)), report);
    return true;
  } catch(e) { return false; }
};

// ── REFUNDS ───────────────────────────────────────────────────────────────

window.FS_saveRefund = async function(refund) {
  try {
    await setDoc(doc(db, REFUNDS, String(refund.id)), refund);
    return true;
  } catch(e) { return false; }
};

window.FS_updateRefund = async function(refundId, updates) {
  try {
    await updateDoc(doc(db, REFUNDS, String(refundId)), updates);
    return true;
  } catch(e) { return false; }
};

// ── SYNC: localStorage → Firestore (ek baar migration) ───────────────────
// Agar pehle se localStorage mein data hai, Firestore mein migrate karo

window.FS_migrateFromLocalStorage = async function() {
  console.log("🔄 Migrating localStorage data to Firestore...");
  let count = 0;

  // Users migrate karo
  const users = lsGet('bharlabUsers') || [];
  for (const user of users) {
    if (user.phone) {
      await window.FS_saveUser(user);
      count++;
    }
  }

  // Bookings migrate karo
  const bookings = lsGet('bharlabBookings') || [];
  for (const booking of bookings) {
    if (booking.id) {
      await window.FS_saveBooking(booking);
      count++;
    }
  }

  // Notifications migrate karo
  const notifs = lsGet('bharlabNotifications') || [];
  for (const n of notifs) {
    if (n.id) {
      await window.FS_saveNotification(n);
      count++;
    }
  }

  console.log(`✅ Migration complete — ${count} records migrated to Firestore`);
  return count;
};

console.log("✅ BharLab Firestore service loaded — Project: bharlab-dce90");
