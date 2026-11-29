// ==========================================
// DASHBOARD ADMIN KARYABICARA
// Butuh: firebase-config.js (db) + Firebase Auth
// ==========================================

// Pastikan firebase-config.js sudah terbaca sebelum memakai Firebase
if (typeof firebase === "undefined" || !firebase.apps.length || typeof db === "undefined") {
    document.body.innerHTML =
        '<div style="max-width:520px;margin:15vh auto;padding:24px;font-family:sans-serif;line-height:1.6">' +
        '<h2>Firebase belum terhubung</h2>' +
        '<p>File <strong>firebase-config.js</strong> tidak terbaca. Pastikan file itu ada di folder yang sama ' +
        'dengan admin.html (atau ubah alamat &lt;script src&gt; di admin.html bila admin ada di subfolder), ' +
        'lalu muat ulang halaman. Buka Console (F12) untuk melihat file mana yang gagal dimuat.</p></div>';
    throw new Error("firebase-config.js tidak termuat");
}

const auth = firebase.auth();

// ==========================================
// MODE TANPA LOGIN (SEMENTARA, UNTUK UJI COBA)
// true  = langsung masuk dashboard tanpa login (butuh Rules sementara)
// false = wajib login admin (untuk dipakai sungguhan)
// ==========================================
const TANPA_LOGIN = true;

let semuaKarya = [];
let tabAktif = "menunggu";
let kataKunci = "";
let idDetail = null;
let berhentiMendengar = null;
let pesanLoginTertunda = "";

const $ = id => document.getElementById(id);

function escapeHTML(teks) {
    return String(teks ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}

function statusDari(karya) {
    if (karya.status === "disetujui") return "disetujui";
    if (karya.status === "ditolak") return "ditolak";
    return "menunggu"; // termasuk karya lama yang belum punya status
}

function formatTanggal(ms) {
    if (!ms) return "-";
    return new Date(ms).toLocaleString("id-ID", {
        dateStyle: "medium",
        timeStyle: "short"
    });
}

let timerToast = null;
function toast(pesan) {
    let el = document.querySelector(".toast");
    if (!el) {
        el = document.createElement("div");
        el.className = "toast";
        document.body.appendChild(el);
    }
    el.textContent = pesan;
    clearTimeout(timerToast);
    timerToast = setTimeout(() => el.remove(), 3200);
}

// ==========================================
// LOGIN / LOGOUT
// ==========================================

function tampilkanLogin(pesan) {
    $("layar-dashboard").classList.add("hidden");
    $("layar-login").classList.remove("hidden");

    const kotak = $("login-error");
    if (pesan) {
        kotak.textContent = pesan;
        kotak.classList.remove("hidden");
    } else {
        kotak.classList.add("hidden");
    }
}

function tampilkanDashboard(user) {
    $("layar-login").classList.add("hidden");
    $("layar-dashboard").classList.remove("hidden");
    $("user-email").textContent = user.email;
}

function pesanGalatLogin(error) {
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
            return "Metode login ini belum diaktifkan di Firebase Authentication (Sign-in method).";
        case "auth/unauthorized-domain":
            return "Domain ini belum diizinkan. Tambahkan " + location.hostname + " di Authentication > Settings > Authorized domains.";
        case "auth/popup-blocked":
            return "Pop-up diblokir browser. Izinkan pop-up untuk halaman ini lalu coba lagi.";
        default:
            return "Gagal masuk: " + (error.message || "terjadi kesalahan.");
    }
}

$("form-login").addEventListener("submit", async event => {
    event.preventDefault();

    const tombol = $("btn-login");
    tombol.disabled = true;
    tombol.textContent = "Memeriksa...";

    try {
        await auth.signInWithEmailAndPassword(
            $("login-email").value.trim(),
            $("login-sandi").value
        );
        $("login-sandi").value = "";
    } catch (error) {
        console.error(error);
        tampilkanLogin(pesanGalatLogin(error));
    } finally {
        tombol.disabled = false;
        tombol.textContent = "Masuk";
    }
});

$("btn-google").addEventListener("click", async () => {
    const tombol = $("btn-google");
    tombol.disabled = true;

    try {
        await auth.signInWithPopup(new firebase.auth.GoogleAuthProvider());
    } catch (error) {
        console.error(error);
        if (error.code !== "auth/popup-closed-by-user" && error.code !== "auth/cancelled-popup-request") {
            tampilkanLogin(pesanGalatLogin(error));
        }
    } finally {
        tombol.disabled = false;
    }
});

$("lihat-sandi").addEventListener("change", event => {
    $("login-sandi").type = event.target.checked ? "text" : "password";
});

$("btn-keluar").addEventListener("click", () => auth.signOut());

function pantauLogin() {
auth.onAuthStateChanged(async user => {
    if (berhentiMendengar) {
        berhentiMendengar();
        berhentiMendengar = null;
    }

    if (!user) {
        semuaKarya = [];
        tampilkanLogin(pesanLoginTertunda);
        pesanLoginTertunda = "";
        return;
    }

    // Pastikan akun ini terdaftar sebagai admin (dokumen admins/{uid})
    try {
        const dok = await db.collection("admins").doc(user.uid).get();

        if (!dok.exists) {
            pesanLoginTertunda = "Akun ini belum terdaftar sebagai admin. Daftarkan di Firestore (koleksi admins) dengan Document ID: " + user.uid;
            await auth.signOut();
            return;
        }
    } catch (error) {
        console.error(error);
        pesanLoginTertunda = "Gagal memeriksa hak akses admin. Periksa Firestore Rules.";
        await auth.signOut();
        return;
    }

    tampilkanDashboard(user);
    mulaiMendengar();
});
}

if (TANPA_LOGIN) {
    tampilkanDashboard({ email: "Mode tanpa login (sementara)" });
    $("btn-keluar").classList.add("hidden");
    mulaiMendengar();
} else {
    pantauLogin();
}

// ==========================================
// DATA REALTIME
// ==========================================

function mulaiMendengar() {
    berhentiMendengar = db.collection("karya").onSnapshot(snapshot => {
        semuaKarya = snapshot.docs
            .map(dok => ({
                pesanDukungan: [],
                ...dok.data(),
                id: dok.id
            }))
            .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));

        render();

        if (idDetail) {
            if (semuaKarya.some(k => k.id === idDetail)) {
                isiModal(idDetail);
            } else {
                tutupModal();
            }
        }
    }, error => {
        console.error(error);
        $("daftar").innerHTML = `<div class="empty">Gagal memuat data: ${escapeHTML(error.message)}</div>`;
    });
}

// ==========================================
// RENDER
// ==========================================

function hitung(status) {
    return semuaKarya.filter(k => statusDari(k) === status).length;
}

function render() {
    $("stat-total").textContent = semuaKarya.length;
    $("stat-menunggu").textContent = hitung("menunggu");
    $("stat-disetujui").textContent = hitung("disetujui");
    $("stat-ditolak").textContent = hitung("ditolak");

    $("tab-menunggu").textContent = hitung("menunggu");
    $("tab-disetujui").textContent = hitung("disetujui");
    $("tab-ditolak").textContent = hitung("ditolak");
    $("tab-semua").textContent = semuaKarya.length;

    document.querySelectorAll(".tab").forEach(tab => {
        tab.classList.toggle("active", tab.dataset.tab === tabAktif);
    });

    const kunci = kataKunci.toLowerCase();

    const tampil = semuaKarya.filter(karya => {
        if (tabAktif !== "semua" && statusDari(karya) !== tabAktif) return false;
        if (!kunci) return true;

        return [karya.judul, karya.nama, karya.sekolah, karya.kategoriKarya, karya.kategoriAbk]
            .some(teks => String(teks || "").toLowerCase().includes(kunci));
    });

    $("btn-setujui-semua").classList.toggle(
        "hidden",
        !(tabAktif === "menunggu" && tampil.length > 0)
    );

    if (tampil.length === 0) {
        $("daftar").innerHTML = `<div class="empty">Tidak ada karya di bagian ini.</div>`;
        return;
    }

    $("daftar").innerHTML = tampil.map(kartu).join("");
}

function tombolAksi(karya) {
    const id = escapeHTML(karya.id);
    const status = statusDari(karya);
    const tombol = [`<button class="btn btn-outline btn-small" data-aksi="detail" data-id="${id}">Detail</button>`];

    if (status !== "disetujui") {
        tombol.push(`<button class="btn btn-primary btn-small" data-aksi="setujui" data-id="${id}">Setujui</button>`);
    }
    if (status === "disetujui") {
        tombol.push(`<button class="btn btn-outline btn-small" data-aksi="tarik" data-id="${id}">Tarik dari Galeri</button>`);
    }
    if (status !== "ditolak") {
        tombol.push(`<button class="btn btn-outline btn-small" data-aksi="tolak" data-id="${id}">Tolak</button>`);
    }

    tombol.push(`<button class="btn btn-danger btn-small" data-aksi="hapus" data-id="${id}">Hapus</button>`);

    return tombol.join("");
}

const labelStatus = {
    menunggu: "Menunggu",
    disetujui: "Disetujui",
    ditolak: "Ditolak"
};

function kartu(karya) {
    const status = statusDari(karya);
    const jumlahPesan = (karya.pesanDukungan || []).length;

    return `
        <article class="item">
            <img src="${escapeHTML(karya.foto)}" alt="${escapeHTML(karya.judul)}" loading="lazy">
            <div>
                <div class="item-head">
                    <h3>${escapeHTML(karya.judul)}</h3>
                    <span class="badge ${status}">${labelStatus[status]}</span>
                </div>
                <p class="meta">
                    ${escapeHTML(karya.nama)}${karya.sekolah ? " · " + escapeHTML(karya.sekolah) : ""}
                    · ${escapeHTML(karya.kategoriKarya)} · ${escapeHTML(karya.kategoriAbk)}
                </p>
                <p class="meta">
                    Dikirim ${formatTanggal(karya.createdAt)}
                    · ${jumlahPesan} pesan${karya.videoUrl ? " · ada video" : ""}
                </p>
                <p class="desc">${escapeHTML(karya.latarBelakang)}</p>
                <div class="item-actions">${tombolAksi(karya)}</div>
            </div>
        </article>
    `;
}

// ==========================================
// AKSI
// ==========================================

async function ubahStatus(id, status, pesanSukses) {
    try {
        await db.collection("karya").doc(id).update({
            status,
            ditinjauPada: Date.now()
        });
        toast(pesanSukses);
    } catch (error) {
        console.error(error);
        toast("Gagal mengubah status: " + error.message);
    }
}

async function hapusKarya(id) {
    const karya = semuaKarya.find(k => k.id === id);
    if (!karya) return;

    const yakin = confirm(
        `Hapus karya "${karya.judul}" secara permanen?\n\n` +
        "Data di Firebase akan hilang. File foto/video di Cloudinary tidak ikut terhapus " +
        "(hapus manual lewat Cloudinary > Media Library bila perlu)."
    );
    if (!yakin) return;

    try {
        await db.collection("karya").doc(id).delete();
        toast("Karya dihapus.");
    } catch (error) {
        console.error(error);
        toast("Gagal menghapus: " + error.message);
    }
}

async function setujuiSemuaDiTab() {
    const daftar = semuaKarya.filter(k => statusDari(k) === "menunggu");
    if (daftar.length === 0) return;

    const kunci = kataKunci.toLowerCase();
    const sasaran = daftar.filter(karya => !kunci ||
        [karya.judul, karya.nama, karya.sekolah, karya.kategoriKarya, karya.kategoriAbk]
            .some(teks => String(teks || "").toLowerCase().includes(kunci)));

    if (!confirm(`Setujui ${sasaran.length} karya sekaligus dan tampilkan di galeri?`)) return;

    try {
        for (let i = 0; i < sasaran.length; i += 400) {
            const batch = db.batch();
            sasaran.slice(i, i + 400).forEach(karya => {
                batch.update(db.collection("karya").doc(karya.id), {
                    status: "disetujui",
                    ditinjauPada: Date.now()
                });
            });
            await batch.commit();
        }
        toast(`${sasaran.length} karya disetujui.`);
    } catch (error) {
        console.error(error);
        toast("Gagal menyetujui: " + error.message);
    }
}

async function hapusPesan(id, indeks) {
    const karya = semuaKarya.find(k => k.id === id);
    if (!karya) return;

    if (!confirm("Hapus pesan apresiasi ini?")) return;

    const sisa = (karya.pesanDukungan || []).filter((_, i) => i !== indeks);

    try {
        await db.collection("karya").doc(id).update({ pesanDukungan: sisa });
        toast("Pesan dihapus.");
    } catch (error) {
        console.error(error);
        toast("Gagal menghapus pesan: " + error.message);
    }
}

// ==========================================
// MODAL DETAIL
// ==========================================

function isiModal(id) {
    const karya = semuaKarya.find(k => k.id === id);
    if (!karya) return;

    const status = statusDari(karya);
    const pesan = karya.pesanDukungan || [];

    const daftarPesan = pesan.length
        ? pesan.map((p, i) => ({ p, i })).reverse().map(({ p, i }) => `
            <div class="msg">
                <div>
                    <strong>${escapeHTML(p.pengirim)}</strong>
                    <small>${p.dibuat ? formatTanggal(p.dibuat) : escapeHTML(p.waktu || "")}</small>
                    ${escapeHTML(p.teks)}
                </div>
                <button class="btn btn-danger btn-small" data-aksi="hapus-pesan"
                    data-id="${escapeHTML(karya.id)}" data-indeks="${i}">Hapus</button>
            </div>
        `).join("")
        : `<p class="meta">Belum ada pesan.</p>`;

    $("modal-isi").innerHTML = `
        <img class="cover" src="${escapeHTML(karya.foto)}" alt="${escapeHTML(karya.judul)}">
        ${karya.videoUrl ? `<video controls preload="metadata" src="${escapeHTML(karya.videoUrl)}"></video>` : ""}

        <div class="item-head">
            <h2>${escapeHTML(karya.judul)}</h2>
            <span class="badge ${status}">${labelStatus[status]}</span>
        </div>
        <p class="meta">${escapeHTML(karya.latarBelakang)}</p>

        <div class="info-grid">
            <div><small>Nama Anak</small>${escapeHTML(karya.nama)}</div>
            <div><small>Sekolah / Komunitas</small>${escapeHTML(karya.sekolah || "-")}</div>
            <div><small>Profil Anak</small>${escapeHTML(karya.kategoriAbk)}</div>
            <div><small>Kategori Karya</small>${escapeHTML(karya.kategoriKarya)}</div>
            <div><small>Dikirim</small>${formatTanggal(karya.createdAt)}</div>
            <div><small>Ditinjau</small>${karya.ditinjauPada ? formatTanggal(karya.ditinjauPada) : "Belum"}</div>
        </div>

        <h4>Cerita di Balik Karya</h4>
        <p class="story">${escapeHTML(karya.cerita)}</p>

        <div class="item-actions">${tombolAksi(karya).replace(
            `<button class="btn btn-outline btn-small" data-aksi="detail" data-id="${escapeHTML(karya.id)}">Detail</button>`, ""
        )}</div>

        <h4>Pesan Apresiasi (${pesan.length})</h4>
        ${daftarPesan}
    `;
}

function bukaModal(id) {
    idDetail = id;
    isiModal(id);
    $("modal").classList.remove("hidden");
    document.body.style.overflow = "hidden";
}

function tutupModal() {
    idDetail = null;
    $("modal").classList.add("hidden");
    $("modal-isi").innerHTML = "";
    document.body.style.overflow = "";
}

// ==========================================
// EVENT
// ==========================================

document.addEventListener("click", event => {
    const tab = event.target.closest(".tab");
    if (tab) {
        tabAktif = tab.dataset.tab;
        render();
        return;
    }

    if (event.target === $("modal")) {
        tutupModal();
        return;
    }

    const tombol = event.target.closest("[data-aksi]");
    if (!tombol) return;

    const id = tombol.dataset.id;

    switch (tombol.dataset.aksi) {
        case "detail": bukaModal(id); break;
        case "setujui": ubahStatus(id, "disetujui", "Karya disetujui dan tampil di galeri."); break;
        case "tarik": ubahStatus(id, "menunggu", "Karya ditarik dari galeri."); break;
        case "tolak": ubahStatus(id, "ditolak", "Karya ditolak."); break;
        case "hapus": hapusKarya(id); break;
        case "hapus-pesan": hapusPesan(id, Number(tombol.dataset.indeks)); break;
        case "tutup-modal": tutupModal(); break;
    }
});

$("btn-setujui-semua").addEventListener("click", setujuiSemuaDiTab);

$("cari").addEventListener("input", event => {
    kataKunci = event.target.value.trim();
    render();
});

document.addEventListener("keydown", event => {
    if (event.key === "Escape" && idDetail) tutupModal();
});