// ==========================================
// KONFIGURASI FIREBASE (project: web-abk) - untuk data karya (Firestore)
// ==========================================

const firebaseConfig = {
    apiKey: "AIzaSyCapRzgDhKRTXl8SHedO22CPKMR1R71e5s",
    authDomain: "web-abk.firebaseapp.com",
    projectId: "web-abk",
    storageBucket: "web-abk.firebasestorage.app",
    messagingSenderId: "307108492147",
    appId: "1:307108492147:web:63d97de423a71c2d874b06",
    measurementId: "G-P6QL1K6PSC"
};

firebase.initializeApp(firebaseConfig);
const db = firebase.firestore();

// ==========================================
// KONFIGURASI CLOUDINARY - untuk foto & video karya
// Ganti dua nilai di bawah (lihat langkah di chat)
// ==========================================

const cloudinaryConfig = {
    cloudName: "ibxqomdi",
    uploadPreset: "karyabicara"
};