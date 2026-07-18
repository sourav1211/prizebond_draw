// =======================================================
// Common JS — Firebase Init, Auth, Session, Spinner
// =======================================================

// Firebase Config
var firebaseConfig = {
  apiKey: "AIzaSyAJyvmm1VdJlTAZRSzNfBkUe7AEfp403I8",
  authDomain: "prizebond-draw.firebaseapp.com",
  projectId: "prizebond-draw",
  storageBucket: "prizebond-draw.firebasestorage.app",
  messagingSenderId: "966365884092",
  appId: "1:966365884092:web:ca645bdf9c27c5465beab9",
  measurementId: "G-KRF0VMKLLY"
};

// Firebase Init
var db = null;
var firebaseInitError = null;

try {
  firebase.initializeApp(firebaseConfig);
  db = firebase.firestore();
} catch (e) {
  firebaseInitError = e.message || 'Firebase initialization failed';
  console.error('Firebase init error:', e);
}

// ===================== SESSION MANAGEMENT =====================

var SESSION_KEY = 'prizebond_session';

function saveSession(user) {
  sessionStorage.setItem(SESSION_KEY, JSON.stringify(user));
}

function getSession() {
  try {
    var data = sessionStorage.getItem(SESSION_KEY);
    return data ? JSON.parse(data) : null;
  } catch (e) {
    return null;
  }
}

function clearSession() {
  sessionStorage.removeItem(SESSION_KEY);
}

// ===================== AUTH CHECK =====================

function requireAuth() {
  var user = getSession();
  if (!user) {
    window.location.href = '/login.html';
    return null;
  }
  return user;
}

// ===================== LOADING SPINNER =====================

var spinnerCount = 0;
var spinnerEl = null;

function showSpinner(message) {
  spinnerCount++;
  if (spinnerCount > 1) return;
  if (!spinnerEl) {
    spinnerEl = document.createElement('div');
    spinnerEl.className = 'loading-overlay';
    spinnerEl.innerHTML = '<div class="text-center"><div class="spinner-border text-success mb-3" role="status" style="width:3rem;height:3rem;"></div><p class="text-muted loading-msg">' + (message || 'লোড হচ্ছে...') + '</p></div>';
    document.body.appendChild(spinnerEl);
  } else {
    spinnerEl.style.display = 'flex';
    var msgEl = spinnerEl.querySelector('.loading-msg');
    if (msgEl) msgEl.textContent = message || 'লোড হচ্ছে...';
  }
}

function hideSpinner() {
  spinnerCount--;
  if (spinnerCount <= 0) {
    spinnerCount = 0;
    if (spinnerEl) spinnerEl.style.display = 'none';
  }
}

// ===================== INTERCEPTOR WRAPPER =====================

function withLoading(promise, message) {
  showSpinner(message);
  return promise.then(function (result) {
    hideSpinner();
    return result;
  }).catch(function (err) {
    hideSpinner();
    throw err;
  });
}

// ===================== BENGALI DATA =====================

var bengaliMonths = ['জানুয়ারী','ফেব্রুয়ারী','মার্চ','এপ্রিল','মে','জুন','জুলাই','আগস্ট','সেপ্টেম্বর','অক্টোবর','নভেম্বর','ডিসেম্বর'];

function generateBengaliDays() {
  var days = [];
  for (var i = 1; i <= 31; i++) {
    days.push(toBengaliNum(i));
  }
  return days;
}

function generateBengaliYears() {
  var years = [];
  var current = new Date().getFullYear();
  for (var y = current; y >= 1990; y--) {
    years.push(toBengaliNum(y));
  }
  return years;
}

var bengaliDays = generateBengaliDays();
var bengaliYears = generateBengaliYears();

// ===================== BOND SERIES DATA =====================

function loadBondSeries(vm, callback) {
  db.collection(CURL.bondSeries).orderBy('orderBy').get()
    .then(function (snap) {
      var all = [];
      snap.forEach(function (doc) { all.push(doc.data()); });
      if (all.length === 0) {
        seedBondSeries(function () { loadBondSeries(vm, callback); });
        return;
      }
      var firstList = all.filter(function (s) { return s.isFirst; }).map(function (s) { return s.seriesName; });
      var secondList = all.map(function (s) { return s.seriesName; });
      if (callback) callback(firstList, secondList);
    })
    .catch(function () {});
}

function seedBondSeries(callback) {
  var firstSeries = ['ক','খ','গ','ঘ','ঙ','চ','ছ','জ','ঝ','ঞ','ট','ঠ','ড','ঢ','ণ','ত','থ','দ','ধ','ন','প','ফ','ব','ভ','ম','য','র','ল','শ','ষ','স','হ','ড়','ঢ়','য়','ৎ'];
  var allSeries = ['অ','আ','ই','ঈ','উ','ঊ','ঋ','এ','ঐ','ও','ঔ','ক','খ','গ','ঘ','ঙ','চ','ছ','জ','ঝ','ঞ','ট','ঠ','ড','ঢ','ণ','ত','থ','দ','ধ','ন','প','ফ','ব','ভ','ম','য','র','ল','শ','ষ','স','হ','ড়','ঢ়','য়','ৎ'];
  var orderBy = 0;
  var seedPromises = [];
  firstSeries.forEach(function (s) {
    orderBy++;
    seedPromises.push(db.collection(CURL.bondSeries).add({ seriesName: s, isFirst: true, orderBy: orderBy }));
  });
  allSeries.forEach(function (s) {
    orderBy++;
    seedPromises.push(db.collection(CURL.bondSeries).add({ seriesName: s, isFirst: false, orderBy: orderBy }));
  });
  Promise.all(seedPromises).then(function () {
    if (callback) setTimeout(callback, 3000);
  });
}

function loadBondLocations(vm) {
  db.collection(CURL.bondLabelLocation).orderBy('locationName').get()
    .then(function (snap) {
      var list = [];
      snap.forEach(function (doc) { list.push(doc.data().locationName); });
      return list;
    })
    .then(function (list) {
      // Call capitalize if needed
      return db.collection(CURL.bondLabelLocation).get().then(function (snap) {
        var batch = db.batch();
        snap.forEach(function (doc) {
          var name = doc.data().locationName;
          var capped = name.toUpperCase();
          if (capped !== name) batch.update(doc.ref, { locationName: capped });
        });
        if (snap.size > 0) return batch.commit();
      }).then(function () {
        return list;
      });
    })
    .catch(function () {});
}
