// Firebase Configuration
// Project: prizebond-draw (https://console.firebase.google.com)

var firebaseConfig = {
  apiKey: "AIzaSyAJyvmm1VdJlTAZRSzNfBkUe7AEfp403I8",
  authDomain: "prizebond-draw.firebaseapp.com",
  projectId: "prizebond-draw",
  storageBucket: "prizebond-draw.firebasestorage.app",
  messagingSenderId: "966365884092",
  appId: "1:966365884092:web:ca645bdf9c27c5465beab9",
  measurementId: "G-KRF0VMKLLY"
};

// Initialize Firebase
var db = null;
var firebaseInitError = null;

try {
  firebase.initializeApp(firebaseConfig);
  db = firebase.firestore();
} catch (e) {
  firebaseInitError = e.message || 'Firebase initialization failed';
  console.error('Firebase init error:', e);
}
