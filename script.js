// ==========================================
// DATA CONTOH KARYABICARA
// ==========================================

const dataAwalABK = [
    {
        id: 1,
        judul: "Dunia Biru Rian",
        nama: "Rian Pratama",
        sekolah: "SLB Negeri A Pembina",
        kategoriAbk: "Teman Netra",
        kategoriKarya: "Seni Lukis",
        latarBelakang: "Rian memiliki ketertarikan pada tekstur dan perpaduan warna.",
        cerita: "Rian membuat lukisan dengan sapuan warna biru yang menggambarkan suasana damai saat mendengarkan angin pagi.",
        foto: "https://images.unsplash.com/photo-1579783902614-a3fb3927b675?auto=format&fit=crop&w=800&q=80",
        pesanDukungan: [
            { pengirim: "Ibu Ratna", teks: "Teruslah berkarya, Rian!", waktu: "2 jam lalu" }
        ]
    },
    {
        id: 2,
        judul: "Tas Rajut Pelangi",
        nama: "Siti Aisyah",
        sekolah: "SMP Inklusi Harapan Bangsa",
        kategoriAbk: "Teman Tuli",
        kategoriKarya: "Kerajinan Tangan",
        latarBelakang: "Siti memiliki ketelitian dan kreativitas dalam membuat kerajinan tangan.",
        cerita: "Siti merajut benang warna-warni menjadi tas yang melambangkan persahabatan.",
        foto: "https://images.unsplash.com/photo-1590874103328-eac38a683ce7?auto=format&fit=crop&w=800&q=80",
        pesanDukungan: [
            { pengirim: "Kak Dinda", teks: "Rajutannya keren sekali!", waktu: "4 jam lalu" }
        ]
    },
    {
        id: 3,
        judul: "Robot Penjaga Hutan",
        nama: "Dimas Anggara",
        sekolah: "SLB Autisma Mitra Al-Firdaus",
        kategoriAbk: "Spektrum Autisme",
        kategoriKarya: "Karya Digital",
        latarBelakang: "Dimas memiliki ketertarikan pada sains dan robotika.",
        cerita: "Dimas menggambar robot yang bertugas menjaga pohon dan hewan di hutan.",
        foto: "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=800&q=80",
        pesanDukungan: []
    },
    {
        id: 4,
        judul: "Bunga Matahari Sahabatku",
        nama: "Tari Kusuma",
        sekolah: "SLB-C YPLB Nusantara",
        kategoriAbk: "Down Syndrome",
        kategoriKarya: "Seni Lukis",
        latarBelakang: "Tari senang mengekspresikan ide melalui warna.",
        cerita: "Tari melukis bunga matahari karena menurutnya bunga itu selalu tersenyum menyambut pagi.",
        foto: "https://images.unsplash.com/photo-1513364776144-60967b0f800f?auto=format&fit=crop&w=800&q=80",
        pesanDukungan: []
    },
    {
        id: 5,
        judul: "Huruf yang Menari",
        nama: "Arka Mahendra",
        sekolah: "SD Inklusi Cahaya Bangsa",
        kategoriAbk: "Disleksia",
        kategoriKarya: "Puisi & Cerita",
        latarBelakang: "Arka senang bercerita dan memiliki imajinasi yang kaya.",
        cerita: "Melalui puisi, Arka bercerita bahwa setiap anak punya cara belajar dan imajinasi yang unik.",
        foto: "https://images.unsplash.com/photo-1455390582262-044cdead277a?auto=format&fit=crop&w=800&q=80",
        pesanDukungan: []
    }
];

// ==========================================
// DATA DARI FIREBASE (FIRESTORE)
// ==========================================

let daftarKarya = [];

function waktuRelatif(ms) {
    const detik = Math.floor((Date.now() - ms) / 1000);
    if (detik < 60) return "Baru saja";
    if (detik < 3600) return `${Math.floor(detik / 60)} menit lalu`;
    if (detik < 86400) return `${Math.floor(detik / 3600)} jam lalu`;
    return `${Math.floor(detik / 86400)} hari lalu`;
}

function tampilkanPesanGalat(pesan) {
    gridKarya.innerHTML = `<p class="form-notice">${escapeHTML(pesan)}</p>`;
}

function mulaiFirebase() {
    if (typeof db === "undefined" || !db) {
        tampilkanPesanGalat("Firebase belum dikonfigurasi. Isi firebase-config.js terlebih dahulu.");
        return;
    }

    // Hanya karya yang sudah disetujui admin yang tampil di galeri
    db.collection("karya")
        .where("status", "==", "disetujui")
        .onSnapshot(snapshot => {
            daftarKarya = snapshot.docs
                .map(dok => ({
                    pesanDukungan: [],
                    ...dok.data(),
                    id: dok.id
                }))
                .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));

            renderGaleri();
        }, error => {
            console.error(error);
            tampilkanPesanGalat("Gagal memuat karya dari Firebase. Periksa konfigurasi dan Firestore Rules.");
        });
}

// Unggah file ke Cloudinary, hasilnya URL aman (https)
function unggahFile(file, jenis, onProgress) {
    return new Promise((resolve, reject) => {
        if (
            typeof cloudinaryConfig === "undefined" ||
            cloudinaryConfig.cloudName === "ISI_CLOUD_NAME" ||
            cloudinaryConfig.uploadPreset === "ISI_UPLOAD_PRESET"
        ) {
            reject(new Error("Cloudinary belum dikonfigurasi di firebase-config.js"));
            return;
        }

        const tipe = jenis === "video" ? "video" : "image";
        const url = `https://api.cloudinary.com/v1_1/${cloudinaryConfig.cloudName}/${tipe}/upload`;

        const data = new FormData();
        data.append("file", file);
        data.append("upload_preset", cloudinaryConfig.uploadPreset);

        const xhr = new XMLHttpRequest();
        xhr.open("POST", url);

        xhr.upload.onprogress = event => {
            if (event.lengthComputable) {
                onProgress(Math.round(event.loaded / event.total * 100));
            }
        };

        xhr.onload = () => {
            try {
                const hasil = JSON.parse(xhr.responseText);

                if (xhr.status >= 200 && xhr.status < 300 && hasil.secure_url) {
                    resolve(hasil.secure_url);
                } else {
                    reject(new Error(hasil.error?.message || "Upload ke Cloudinary gagal"));
                }
            } catch (error) {
                reject(error);
            }
        };

        xhr.onerror = () => reject(new Error("Koneksi ke Cloudinary gagal"));

        xhr.send(data);
    });
}

// ==========================================
// ELEMEN HTML
// ==========================================

const gridKarya = document.getElementById("grid-karya");
const emptyState = document.getElementById("empty-state");
const searchInput = document.getElementById("search-input");
const modalDetail = document.getElementById("modal-detail");
const modalDetailContent = document.getElementById("modal-detail-content");
const modalUnggah = document.getElementById("modal-unggah");

let filterKategoriAktif = "Semua";
let kataKunciCari = "";
let idKaryaTerbuka = null;

// ==========================================
// FUNGSI KEAMANAN TEKS
// ==========================================

function escapeHTML(teks) {
    return String(teks).replace(/[&<>'"]/g, karakter => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        "'": "&#39;",
        '"': "&quot;"
    })[karakter]);
}

// ==========================================
// RENDER GALERI
// ==========================================

function renderGaleri() {
    const hasilFilter = daftarKarya.filter(karya => {
        const cocokKategori =
            filterKategoriAktif === "Semua" ||
            karya.kategoriKarya === filterKategoriAktif;

        const kata = kataKunciCari.toLowerCase();

        const cocokPencarian =
            !kata ||
            karya.judul.toLowerCase().includes(kata) ||
            karya.nama.toLowerCase().includes(kata) ||
            karya.kategoriKarya.toLowerCase().includes(kata) ||
            karya.kategoriAbk.toLowerCase().includes(kata) ||
            karya.cerita.toLowerCase().includes(kata);

        return cocokKategori && cocokPencarian;
    });

    gridKarya.innerHTML = "";

    if (hasilFilter.length === 0) {
        emptyState.classList.remove("hidden");
        return;
    }

    emptyState.classList.add("hidden");

    hasilFilter.forEach(karya => {
        const kartu = document.createElement("article");
        kartu.className = "artwork-card";

        kartu.innerHTML = `
            <img
                src="${escapeHTML(karya.foto)}"
                alt="Karya ${escapeHTML(karya.judul)}"
                class="artwork-image"
                onerror="this.src='https://placehold.co/600x400/f0f4ed/315b49?text=KaryaBicara'"
            >

            <div class="artwork-content">
                <span class="artwork-category">
                    ${escapeHTML(karya.kategoriKarya)}
                </span>

                <h3>${escapeHTML(karya.judul)}</h3>

                <p class="artist-name">${escapeHTML(karya.nama)}</p>
                <p>${escapeHTML(karya.sekolah)}</p>
            </div>

            <div class="artwork-footer">
                <button class="btn btn-secondary" type="button">
                    Lihat Cerita →
                </button>
            </div>
        `;

        kartu.querySelector(".artwork-image").addEventListener("click", () => {
            bukaModalDetail(karya.id);
        });

        kartu.querySelector("h3").addEventListener("click", () => {
            bukaModalDetail(karya.id);
        });

        kartu.querySelector(".artwork-footer button").addEventListener("click", () => {
            bukaModalDetail(karya.id);
        });

        gridKarya.appendChild(kartu);
    });
}

// ==========================================
// FILTER KATEGORI
// ==========================================

document.querySelectorAll(".filter-karya-btn").forEach(tombol => {
    tombol.addEventListener("click", () => {
        document.querySelectorAll(".filter-karya-btn").forEach(item => {
            item.classList.remove("active");
        });

        tombol.classList.add("active");
        filterKategoriAktif = tombol.dataset.karya;

        renderGaleri();
    });
});

// ==========================================
// PENCARIAN
// ==========================================

searchInput.addEventListener("input", event => {
    kataKunciCari = event.target.value;
    renderGaleri();
});

function resetSemuaFilter() {
    filterKategoriAktif = "Semua";
    kataKunciCari = "";
    searchInput.value = "";

    document.querySelectorAll(".filter-karya-btn").forEach(tombol => {
        tombol.classList.toggle(
            "active",
            tombol.dataset.karya === "Semua"
        );
    });

    renderGaleri();
}

// ==========================================
// DETAIL KARYA
// ==========================================

function bukaModalDetail(id) {
    const karya = daftarKarya.find(item => item.id === id);

    if (!karya) return;

    idKaryaTerbuka = id;

    const daftarPesan = karya.pesanDukungan.length
        ? [...karya.pesanDukungan].reverse().map(pesan => `
            <div class="support-message">
                <strong>${escapeHTML(pesan.pengirim)}</strong>
                <p>${escapeHTML(pesan.teks)}</p>
                <small>${escapeHTML(pesan.dibuat ? waktuRelatif(pesan.dibuat) : (pesan.waktu || ""))}</small>
            </div>
        `).join("")
        : "<p>Belum ada pesan. Jadilah orang pertama yang memberikan apresiasi!</p>";

    modalDetailContent.innerHTML = `
        <div class="detail-content">
            <img
                class="detail-image"
                src="${escapeHTML(karya.foto)}"
                alt="${escapeHTML(karya.judul)}"
            >

            ${karya.videoUrl ? `<video controls preload="metadata" style="width:100%;border-radius:16px;margin-top:12px;" src="${escapeHTML(karya.videoUrl)}"></video>` : ""}

            <span class="artwork-category">
                ${escapeHTML(karya.kategoriKarya)}
            </span>

            <h2>${escapeHTML(karya.judul)}</h2>

            <p><strong>${escapeHTML(karya.nama)}</strong></p>
            <p>${escapeHTML(karya.sekolah)}</p>
            <p>${escapeHTML(karya.kategoriAbk)}</p>

            <div class="detail-story">
                <strong>Cerita di Balik Karya</strong>
                <p>${escapeHTML(karya.cerita)}</p>
            </div>

            <p><strong>Tentang Kreator</strong></p>
            <p>${escapeHTML(karya.latarBelakang)}</p>

            <button
                class="btn btn-primary"
                type="button"
                onclick="bacakanCerita('${escapeHTML(karya.id)}')"
            >
                🔊 Dengarkan Cerita
            </button>

            <form class="support-form" onsubmit="kirimDukungan(event, '${escapeHTML(karya.id)}')">
                <h3>Kirim Pesan Apresiasi</h3>

                <input
                    id="input-nama-pengirim"
                    required
                    maxlength="60"
                    placeholder="Nama kamu"
                >

                <textarea
                    id="input-pesan-dukungan"
                    required
                    maxlength="300"
                    rows="3"
                    placeholder="Tulis pesan positif dan ramah..."
                ></textarea>

                <button class="btn btn-primary" type="submit">
                    Kirim Apresiasi
                </button>
            </form>

            <div class="support-list">
                <h3>Pesan Apresiasi (${karya.pesanDukungan.length})</h3>
                ${daftarPesan}
            </div>
        </div>
    `;

    modalDetail.classList.remove("hidden");
    document.body.style.overflow = "hidden";
}

function tutupModalDetail() {
    window.speechSynthesis?.cancel();

    modalDetail.classList.add("hidden");
    document.body.style.overflow = "";
    idKaryaTerbuka = null;
}

// ==========================================
// PESAN APRESIASI
// ==========================================

async function kirimDukungan(event, id) {
    event.preventDefault();

    const nama = document.getElementById("input-nama-pengirim").value.trim();
    const pesan = document.getElementById("input-pesan-dukungan").value.trim();

    if (!nama || !pesan) return;

    const tombol = event.target.querySelector('button[type="submit"]');
    tombol.disabled = true;

    try {
        await db.collection("karya").doc(id).update({
            pesanDukungan: firebase.firestore.FieldValue.arrayUnion({
                pengirim: nama,
                teks: pesan,
                dibuat: Date.now()
            })
        });

        bukaModalDetail(id);
    } catch (error) {
        console.error(error);
        alert("Pesan gagal dikirim. Periksa koneksi internet.");
        tombol.disabled = false;
    }
}

// ==========================================
// TEXT TO SPEECH
// ==========================================

function bacakanCerita(id) {
    const karya = daftarKarya.find(item => item.id === id);

    if (!karya || !("speechSynthesis" in window)) {
        alert("Fitur suara tidak tersedia di browser ini.");
        return;
    }

    window.speechSynthesis.cancel();

    const teks = `${karya.judul}. Karya dari ${karya.nama}. ${karya.cerita}`;
    const suara = new SpeechSynthesisUtterance(teks);

    suara.lang = "id-ID";
    suara.rate = 0.9;

    window.speechSynthesis.speak(suara);
}

// ==========================================
// MENU MOBILE
// ==========================================

const mobileMenu = document.getElementById("mobile-menu");
const mobileMenuBtn = document.getElementById("mobile-menu-btn");
const iconMenu = document.getElementById("icon-menu");
const iconClose = document.getElementById("icon-close");

function tutupMenuMobile() {
    if (!mobileMenu) return;
    mobileMenu.classList.add("hidden");
    iconMenu?.classList.remove("hidden");
    iconClose?.classList.add("hidden");
}

mobileMenuBtn?.addEventListener("click", () => {
    const tertutup = mobileMenu.classList.toggle("hidden");
    iconMenu.classList.toggle("hidden", !tertutup);
    iconClose.classList.toggle("hidden", tertutup);
});

document.querySelectorAll(".mobile-link").forEach(link => {
    link.addEventListener("click", tutupMenuMobile);
});

// ==========================================
// MODAL UNGGAH
// ==========================================

function bukaModalUnggah() {
    tutupMenuMobile();
    modalUnggah.classList.remove("hidden");
    document.body.style.overflow = "hidden";
}

function tutupModalUnggah() {
    modalUnggah.classList.add("hidden");
    document.body.style.overflow = "";
}

// ==========================================
// MASUK ADMIN (email + kata sandi)
// ==========================================

const modalAdmin = document.getElementById("modal-admin");

function ambilAuth() {
    if (
        typeof firebase === "undefined" ||
        !firebase.apps.length ||
        typeof firebase.auth !== "function"
    ) {
        return null;
    }
    return firebase.auth();
}

function tampilkanGalatAdmin(pesan) {
    const el = document.getElementById("admin-galat");
    el.textContent = pesan;
    el.classList.toggle("hidden", !pesan);
}

function pesanGalatAuth(error) {
    switch (error.code) {
        case "auth/invalid-credential":
        case "auth/wrong-password":
        case "auth/user-not-found":
        case "auth/invalid-email":
            return "Email atau kata sandi salah.";
        case "auth/too-many-requests":
            return "Terlalu banyak percobaan. Coba lagi beberapa menit lagi.";
        case "auth/network-request-failed":
            return "Koneksi internet bermasalah.";
        case "auth/operation-not-allowed":
            return "Login email/kata sandi belum diaktifkan di Firebase Authentication.";
        case "permission-denied":
            return "Gagal memeriksa hak akses admin. Periksa Firestore Rules.";
        default:
            return "Gagal masuk: " + (error.message || "terjadi kesalahan.");
    }
}

// Akun dianggap admin jika ada dokumen admins/{uid} di Firestore
async function apakahAdmin(user) {
    // Ambil langsung dari server (bukan cache) agar hasilnya pasti terbaru
    const dok = await db.collection("admins").doc(user.uid).get({ source: "server" });

    console.log("Cek admin:", {
        project: firebase.app().options.projectId,
        path: "admins/" + user.uid,
        ada: dok.exists,
        dariCache: dok.metadata.fromCache
    });

    return dok.exists;
}

async function bukaModalAdmin() {
    tutupMenuMobile();

    // Jika sudah login sebagai admin, langsung ke dashboard
    const auth = ambilAuth();
    if (auth && auth.currentUser) {
        // Buka tab kosong sekarang (saat klik) supaya tidak diblokir browser
        const tabAdmin = window.open("", "_blank");
        try {
            if (await apakahAdmin(auth.currentUser)) {
                if (tabAdmin) { tabAdmin.location.href = "admin/admin.html"; }
                else { window.open("admin/admin.html", "_blank"); }
                return;
            }
        } catch (error) {
            console.error(error);
        }
        if (tabAdmin) { tabAdmin.close(); }
    }

    tampilkanGalatAdmin("");
    modalAdmin.classList.remove("hidden");
    document.body.style.overflow = "hidden";
    document.getElementById("admin-email").focus();
}

function tutupModalAdmin() {
    modalAdmin.classList.add("hidden");
    document.body.style.overflow = "";
    document.getElementById("admin-sandi").value = "";
}

async function masukAdmin(event) {
    event.preventDefault();

    const auth = ambilAuth();

    if (!auth) {
        tampilkanGalatAdmin("Firebase Authentication belum termuat. Pastikan firebase-auth-compat.js ada di index.html.");
        return;
    }

    const email = document.getElementById("admin-email").value.trim();
    const sandi = document.getElementById("admin-sandi").value;
    const tombol = document.getElementById("btn-masuk-admin");

    // Buka tab kosong sekarang (saat klik) supaya tidak diblokir browser
    const tabAdmin = window.open("", "_blank");

    tombol.disabled = true;
    tombol.textContent = "Memeriksa...";
    tampilkanGalatAdmin("");

    try {
        const hasil = await auth.signInWithEmailAndPassword(email, sandi);

        if (!(await apakahAdmin(hasil.user))) {
            const uid = hasil.user.uid;
            if (tabAdmin) { tabAdmin.close(); }
            await auth.signOut();
            tampilkanGalatAdmin(
                "Login berhasil, tetapi akun ini belum terdaftar sebagai admin. " +
                "Di Firestore (bukan Realtime Database), buat koleksi admins dengan Document ID persis: " + uid +
                " (project: " + firebase.app().options.projectId + ", database: (default))"
            );
            return;
        }

        document.getElementById("admin-sandi").value = "";
        if (tabAdmin) { tabAdmin.location.href = "admin/admin.html"; }
        else { window.open("admin/admin.html", "_blank"); }
        tutupModalAdmin();
    } catch (error) {
        console.error(error);
        if (tabAdmin) { tabAdmin.close(); }
        tampilkanGalatAdmin(pesanGalatAuth(error));
    } finally {
        tombol.disabled = false;
        tombol.textContent = "Masuk";
    }
}

document.getElementById("admin-lihat-sandi").addEventListener("change", event => {
    document.getElementById("admin-sandi").type = event.target.checked ? "text" : "password";
});

// ==========================================
// SIMPAN KARYA BARU
// ==========================================

async function simpanKaryaBaru(event) {
    event.preventDefault();

    if (typeof db === "undefined" || !db) {
        alert("Firebase belum terhubung. Pastikan firebase-config.js ada di folder yang sama dan dimuat di index.html.");
        return;
    }

    const form = event.target;
    const tombol = form.querySelector('button[type="submit"]');

    const nama = document.getElementById("unggah-nama").value.trim();
    const sekolah = document.getElementById("unggah-sekolah").value.trim();
    const kategoriAbk = document.getElementById("unggah-abk").value;
    const kategoriKarya = document.getElementById("unggah-kategori").value;
    const judul = document.getElementById("unggah-judul").value.trim();
    const latar = document.getElementById("unggah-latar").value.trim();
    const cerita = document.getElementById("unggah-cerita").value.trim();
    const fileFoto = document.getElementById("unggah-file-foto").files[0];
    const fileVideo = document.getElementById("unggah-file-video").files[0];

    if (!fileFoto) {
        alert("Silakan pilih foto karya.");
        return;
    }

    if (fileFoto.size > 5 * 1024 * 1024) {
        alert("Ukuran foto maksimal 5 MB.");
        return;
    }

    if (fileVideo && fileVideo.size > 20 * 1024 * 1024) {
        alert("Ukuran video maksimal 20 MB.");
        return;
    }

    const teksAsli = tombol.textContent;
    tombol.disabled = true;

    try {
        const foto = await unggahFile(fileFoto, "foto", persen => {
            tombol.textContent = `Mengunggah foto ${persen}%`;
        });

        let videoUrl = "";

        if (fileVideo) {
            videoUrl = await unggahFile(fileVideo, "video", persen => {
                tombol.textContent = `Mengunggah video ${persen}%`;
            });
        }

        tombol.textContent = "Menyimpan...";

        await db.collection("karya").add({
            nama,
            sekolah,
            kategoriAbk,
            kategoriKarya,
            judul,
            latarBelakang: latar,
            cerita,
            foto,
            videoUrl,
            pesanDukungan: [],
            status: "menunggu",
            createdAt: Date.now()
        });

        form.reset();
        tutupModalUnggah();

        alert("Terima kasih! Karya berhasil dikirim dan akan tampil di galeri setelah disetujui admin.");
    } catch (error) {
        console.error(error);
        alert("Karya gagal dikirim: " + (error.message || "periksa koneksi internet."));
    } finally {
        tombol.disabled = false;
        tombol.textContent = teksAsli;
    }
}

// ==========================================
// AKSESIBILITAS
// ==========================================

const stateAkses = {
    dyslexic: false,
    largeText: false,
    brightness: false
};

function toggleAksesibilitas(fitur) {
    stateAkses[fitur] = !stateAkses[fitur];

    if (fitur === "dyslexic") {
        document.body.classList.toggle(
            "mode-dyslexic",
            stateAkses.dyslexic
        );

        document.getElementById("status-dyslexic").textContent =
            stateAkses.dyslexic ? "Aktif" : "Mati";
    }

    if (fitur === "largeText") {
        document.body.classList.toggle(
            "mode-large-text",
            stateAkses.largeText
        );

        document.getElementById("status-textsize").textContent =
            stateAkses.largeText ? "Aktif" : "Normal";
    }

    if (fitur === "brightness") {
        document.body.classList.toggle(
            "mode-brightness",
            stateAkses.brightness
        );

        document.getElementById("status-brightness").textContent =
            stateAkses.brightness ? "Terang" : "Normal";
    }

    const tombol = {
        dyslexic: "btn-toggle-dyslexic",
        largeText: "btn-toggle-textsize",
        brightness: "btn-toggle-brightness"
    };

    document.getElementById(tombol[fitur]).classList.toggle(
        "active",
        stateAkses[fitur]
    );
}
// ==========================================
// TUTUP MODAL DENGAN KLIK LUAR / ESCAPE
// ==========================================

modalDetail.addEventListener("click", event => {
    if (event.target === modalDetail) {
        tutupModalDetail();
    }
});

modalUnggah.addEventListener("click", event => {
    if (event.target === modalUnggah) {
        tutupModalUnggah();
    }
});

document.addEventListener("keydown", event => {
    if (event.key === "Escape") {
        tutupModalDetail();
        tutupModalUnggah();
        tutupModalAdmin();
    }
});

// ==========================================
// JALANKAN APLIKASI
// ==========================================

mulaiFirebase();