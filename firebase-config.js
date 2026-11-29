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

// Memakai long polling agar koneksi realtime lebih tahan terhadap jaringan yang
// mengganggu (proxy, VPN, antivirus, atau ekstensi pemblokir iklan).
// Harus dipanggil sebelum Firestore dipakai untuk apa pun.
db.settings({ experimentalForceLongPolling: true });

// ==========================================
// KONFIGURASI CLOUDINARY - untuk foto & video karya
// Nilai di bawah diambil dari config yang sudah kamu isi sebelumnya
// ==========================================

const cloudinaryConfig = {
    cloudName: "ibxqomdi",
    uploadPreset: "karyabicara"
};


// Admin.sintaxsetara@gmail.com  admin123