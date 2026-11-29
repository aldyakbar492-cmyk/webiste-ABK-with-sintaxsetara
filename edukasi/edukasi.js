// ==========================================
// HALAMAN EDUKASI
// ==========================================

const $ = id => document.getElementById(id);

function escapeHTML(teks) {
    return String(teks)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;");
}

function jeda(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

function acakUrutan(daftar) {
    const salinan = [...daftar];
    for (let i = salinan.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [salinan[i], salinan[j]] = [salinan[j], salinan[i]];
    }
    return salinan;
}

// ==========================================
// MENU MOBILE
// ==========================================

const mobileMenu = $("mobile-menu");
const mobileMenuBtn = $("mobile-menu-btn");
const iconMenu = $("icon-menu");
const iconClose = $("icon-close");

function tutupMenuMobile() {
    mobileMenu.classList.add("hidden");
    iconMenu.classList.remove("hidden");
    iconClose.classList.add("hidden");
}

mobileMenuBtn.addEventListener("click", () => {
    const tertutup = mobileMenu.classList.toggle("hidden");
    iconMenu.classList.toggle("hidden", !tertutup);
    iconClose.classList.toggle("hidden", tertutup);
});

document.querySelectorAll(".mobile-link").forEach(link => {
    link.addEventListener("click", tutupMenuMobile);
});

// ==========================================
// BANTUAN AKSESIBILITAS
// ==========================================

const stateAkses = {
    dyslexic: false,
    largeText: false,
    brightness: false
};

function toggleAksesibilitas(fitur) {
    stateAkses[fitur] = !stateAkses[fitur];

    if (fitur === "dyslexic") {
        document.body.classList.toggle("mode-dyslexic", stateAkses.dyslexic);
        $("status-dyslexic").textContent = stateAkses.dyslexic ? "Aktif" : "Mati";
    }

    if (fitur === "largeText") {
        document.body.classList.toggle("mode-large-text", stateAkses.largeText);
        $("status-textsize").textContent = stateAkses.largeText ? "Aktif" : "Normal";
    }

    if (fitur === "brightness") {
        document.body.classList.toggle("mode-brightness", stateAkses.brightness);
        $("status-brightness").textContent = stateAkses.brightness ? "Terang" : "Normal";
    }

    const tombol = {
        dyslexic: "btn-toggle-dyslexic",
        largeText: "btn-toggle-textsize",
        brightness: "btn-toggle-brightness"
    };

    $(tombol[fitur]).classList.toggle("active", stateAkses[fitur]);
}

// ==========================================
// TAB (dipakai untuk profil dan simulasi)
// ==========================================

function pasangTab(daftarTab, pilih, ambilKunci) {
    daftarTab.forEach((tab, indeks) => {
        tab.addEventListener("click", () => pilih(ambilKunci(tab), false));

        // Navigasi keyboard: panah kiri/kanan, Home, End
        tab.addEventListener("keydown", event => {
            let tujuan = null;

            if (event.key === "ArrowRight") tujuan = (indeks + 1) % daftarTab.length;
            if (event.key === "ArrowLeft") tujuan = (indeks - 1 + daftarTab.length) % daftarTab.length;
            if (event.key === "Home") tujuan = 0;
            if (event.key === "End") tujuan = daftarTab.length - 1;

            if (tujuan !== null) {
                event.preventDefault();
                pilih(ambilKunci(daftarTab[tujuan]), true);
            }
        });
    });
}

function tampilkanTab(daftarTab, daftarPanel, awalanId, nama, kunciTab, fokus) {
    daftarTab.forEach(tab => {
        const aktif = kunciTab(tab) === nama;
        tab.classList.toggle("active", aktif);
        tab.setAttribute("aria-selected", aktif ? "true" : "false");
        tab.tabIndex = aktif ? 0 : -1;
        if (aktif && fokus) tab.focus();
    });

    daftarPanel.forEach(panel => {
        panel.classList.toggle("hidden", panel.id !== awalanId + nama);
    });
}

// ---------- Tab profil ----------

const tabProfil = Array.from(document.querySelectorAll("#profil .edu-tab"));
const panelProfil = Array.from(document.querySelectorAll("#profil .edu-panel"));
const kunciProfil = tab => tab.dataset.profil;

function pilihProfil(nama, fokus) {
    tampilkanTab(tabProfil, panelProfil, "panel-", nama, kunciProfil, fokus);
}

pasangTab(tabProfil, pilihProfil, kunciProfil);
pilihProfil("netra", false);

const profilDariAlamat = location.hash.replace("#", "");
if (tabProfil.some(tab => kunciProfil(tab) === profilDariAlamat)) {
    pilihProfil(profilDariAlamat, false);
}

// ---------- Tab simulasi ----------

const tabSim = Array.from(document.querySelectorAll("#coba .edu-tab"));
const panelSim = Array.from(document.querySelectorAll("#coba .edu-panel"));
const kunciSim = tab => tab.dataset.sim;

function hentikanSemuaSimulasi() {
    hentikanSuara();
    hentikanAmbienAutisme();
    tokenDown++;
}

function pilihSim(nama, fokus) {
    hentikanSemuaSimulasi();
    tampilkanTab(tabSim, panelSim, "sim-", nama, kunciSim, fokus);

    if (nama === "netra") renderNetra();
    if (nama === "daksa") posisiTargetBaru();
    if (nama === "autisme") bangunGangguan();
}

pasangTab(tabSim, pilihSim, kunciSim);

// Tautan "Coba simulasinya" di tiap profil
document.querySelectorAll(".edu-link-sim").forEach(link => {
    link.addEventListener("click", event => {
        event.preventDefault();
        pilihSim(link.dataset.sim, false);
        $("coba").scrollIntoView({ behavior: "smooth" });
    });
});

// ==========================================
// AUDIO (Web Audio untuk bising, dengung, dan bunyi latar)
// ==========================================

let konteksAudio = null;

function ambilAudio() {
    if (!konteksAudio) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        konteksAudio = new AC();
    }
    if (konteksAudio.state === "suspended") konteksAudio.resume();
    return konteksAudio;
}

// Bising latar (noise cokelat: terdengar seperti dengung keramaian)
function buatPenyuaraBising() {
    let sumber = null;
    let gain = null;

    return {
        mulai(volume) {
            const ctx = ambilAudio();
            if (!ctx) return false;
            if (sumber) { this.atur(volume); return true; }

            const panjang = ctx.sampleRate * 2;
            const buffer = ctx.createBuffer(1, panjang, ctx.sampleRate);
            const data = buffer.getChannelData(0);
            let terakhir = 0;

            for (let i = 0; i < panjang; i++) {
                const putih = Math.random() * 2 - 1;
                terakhir = (terakhir + 0.02 * putih) / 1.02;
                data[i] = terakhir * 3.5;
            }

            sumber = ctx.createBufferSource();
            sumber.buffer = buffer;
            sumber.loop = true;

            gain = ctx.createGain();
            gain.gain.value = 0;

            sumber.connect(gain).connect(ctx.destination);
            sumber.start();
            this.atur(volume);
            return true;
        },
        atur(volume) {
            if (gain) gain.gain.setTargetAtTime(volume, konteksAudio.currentTime, 0.05);
        },
        berhenti() {
            if (!sumber) return;
            const s = sumber, g = gain;
            sumber = null;
            gain = null;
            g.gain.setTargetAtTime(0, konteksAudio.currentTime, 0.05);
            setTimeout(() => { try { s.stop(); } catch (e) {} }, 300);
        }
    };
}

// Dengung bernada tinggi (tinitus)
function buatPenyuaraDengung() {
    let osilator = null;
    let gain = null;

    return {
        mulai(volume) {
            const ctx = ambilAudio();
            if (!ctx || osilator) return;

            osilator = ctx.createOscillator();
            osilator.type = "sine";
            osilator.frequency.value = 5200;

            gain = ctx.createGain();
            gain.gain.value = 0;
            gain.gain.setTargetAtTime(volume, ctx.currentTime, 0.1);

            osilator.connect(gain).connect(ctx.destination);
            osilator.start();
        },
        berhenti() {
            if (!osilator) return;
            const o = osilator, g = gain;
            osilator = null;
            gain = null;
            g.gain.setTargetAtTime(0, konteksAudio.currentTime, 0.05);
            setTimeout(() => { try { o.stop(); } catch (e) {} }, 300);
        }
    };
}

// ==========================================
// SIMULASI 1: PENGLIHATAN
// ==========================================

const areaNetra = $("sim-netra-area");
const kontenNetra = $("sim-netra-konten");
const overlayNetra = $("sim-netra-overlay");
const modeNetra = $("sim-netra-mode");
const tingkatNetra = $("sim-netra-tingkat");
const nilaiNetra = $("sim-netra-nilai");

const posNetra = { x: 200, y: 110 };

function renderNetra() {
    const tingkat = Number(tingkatNetra.value);
    nilaiNetra.textContent = tingkat;

    kontenNetra.style.filter = "none";
    overlayNetra.style.background = "none";

    switch (modeNetra.value) {
        case "kabur":
            kontenNetra.style.filter = `blur(${tingkat * 0.9}px)`;
            break;

        case "terowongan": {
            const r = Math.max(36, 220 - tingkat * 18);
            overlayNetra.style.background =
                `radial-gradient(circle at ${posNetra.x}px ${posNetra.y}px, ` +
                `transparent ${r}px, rgba(20,20,20,.97) ${r + 60}px)`;
            break;
        }

        case "bintik": {
            const r = 18 + tingkat * 9;
            overlayNetra.style.background =
                `radial-gradient(circle at ${posNetra.x}px ${posNetra.y}px, ` +
                `rgba(70,70,70,.97) ${r}px, rgba(70,70,70,0) ${r + 40}px)`;
            kontenNetra.style.filter = `blur(${tingkat * 0.15}px)`;
            break;
        }

        case "gelap":
            overlayNetra.style.background = `rgba(10,10,10,${0.45 + tingkat * 0.05})`;
            kontenNetra.style.filter = `blur(${tingkat * 0.3}px)`;
            break;
    }
}

areaNetra.addEventListener("pointermove", event => {
    const kotak = areaNetra.getBoundingClientRect();
    posNetra.x = event.clientX - kotak.left;
    posNetra.y = event.clientY - kotak.top;

    if (modeNetra.value === "terowongan" || modeNetra.value === "bintik") renderNetra();
});

modeNetra.addEventListener("change", renderNetra);
tingkatNetra.addEventListener("input", renderNetra);

// ==========================================
// SIMULASI 2: PENDENGARAN (dengan suara)
// ==========================================

// Kalimat contoh sengaja berbahasa Indonesia agar bisa dibacakan suara perangkat.
const kalimatSuara =
    "Besok kita berkumpul pukul delapan pagi di depan perpustakaan, " +
    "jangan lupa membawa kartu pelajar dan alat tulis.";

const kataSuara = kalimatSuara.split(" ");

const sliderSuara = $("demo-suara");
const sliderVolume = $("demo-volume");
const sliderBising = $("demo-bising");
const cekTinitus = $("demo-tinitus");
const teksSuara = $("demo-suara-teks");
const tombolPutar = $("btn-putar-suara");
const tombolAcak = $("btn-acak-suara");
const statusSuara = $("suara-status");

const bisaBicara = "speechSynthesis" in window && "SpeechSynthesisUtterance" in window;

const bisingPendengaran = buatPenyuaraBising();
const dengungPendengaran = buatPenyuaraDengung();

let hilangSuara = new Set();
let tokenPutar = 0;

function volumeBising() {
    return Number(sliderBising.value) / 100 * 0.35;
}

function acakKataHilang() {
    const persen = Number(sliderSuara.value);
    const jumlahHilang = Math.round(kataSuara.length * (1 - persen / 100));
    const urutan = acakUrutan(kataSuara.map((_, i) => i));
    hilangSuara = new Set(urutan.slice(0, jumlahHilang));
}

function tampilkanTeksSuara() {
    $("suara-nilai").textContent = sliderSuara.value;
    $("volume-nilai").textContent = sliderVolume.value;
    $("bising-nilai").textContent = sliderBising.value;

    teksSuara.innerHTML = kataSuara
        .map((kata, i) => hilangSuara.has(i)
            ? `<span class="hilang" aria-hidden="true">▒▒▒</span>`
            : escapeHTML(kata))
        .join(" ");
}

function pilihSuaraIndonesia() {
    const daftar = window.speechSynthesis.getVoices();
    return daftar.find(s => s.lang && s.lang.toLowerCase().startsWith("id")) || null;
}

function ucapkan(teks) {
    return new Promise(resolve => {
        const ucapan = new SpeechSynthesisUtterance(teks);
        ucapan.lang = "id-ID";
        ucapan.rate = 0.9;
        ucapan.volume = Number(sliderVolume.value) / 100;

        const suara = pilihSuaraIndonesia();
        if (suara) ucapan.voice = suara;

        let selesai = false;
        const akhiri = () => {
            if (!selesai) {
                selesai = true;
                resolve();
            }
        };

        ucapan.onend = akhiri;
        ucapan.onerror = akhiri;
        setTimeout(akhiri, 8000); // jaga-jaga bila browser tidak memanggil onend

        window.speechSynthesis.speak(ucapan);
    });
}

function hentikanSuara() {
    tokenPutar++;
    if (bisaBicara) window.speechSynthesis.cancel();
    bisingPendengaran.berhenti();
    dengungPendengaran.berhenti();
    tombolPutar.disabled = false;
    tombolPutar.textContent = "▶ Putar suara";
}

async function putarSuara() {
    if (!bisaBicara) {
        statusSuara.textContent = "Browser ini belum mendukung suara. Coba Chrome, Edge, atau Safari terbaru.";
        return;
    }

    hentikanSuara();
    const token = tokenPutar;

    tombolPutar.disabled = true;
    tombolPutar.textContent = "Memutar…";

    statusSuara.textContent = pilihSuaraIndonesia()
        ? ""
        : "Suara Bahasa Indonesia tidak ditemukan di perangkat ini, jadi dipakai suara bawaan.";

    // Bising latar dan dengung dinyalakan bersamaan dengan suara
    if (Number(sliderBising.value) > 0) bisingPendengaran.mulai(volumeBising());
    if (cekTinitus.checked) dengungPendengaran.mulai(0.03);

    // Kelompokkan kata berurutan yang terdengar; kata yang hilang jadi hening
    const segmen = [];
    let kelompok = [];

    kataSuara.forEach((kata, i) => {
        if (hilangSuara.has(i)) {
            if (kelompok.length) segmen.push({ tipe: "kata", teks: kelompok.join(" ") });
            kelompok = [];
            segmen.push({ tipe: "hening" });
        } else {
            kelompok.push(kata);
        }
    });
    if (kelompok.length) segmen.push({ tipe: "kata", teks: kelompok.join(" ") });

    for (const bagian of segmen) {
        if (token !== tokenPutar) return;

        if (bagian.tipe === "hening") {
            await jeda(500);
        } else {
            await ucapkan(bagian.teks);
        }
    }

    if (token === tokenPutar) {
        await jeda(800); // beri waktu bising terdengar sebentar setelah kalimat selesai
        if (token === tokenPutar) hentikanSuara();
    }
}

sliderSuara.addEventListener("input", () => {
    hentikanSuara();
    acakKataHilang();
    tampilkanTeksSuara();
});

sliderVolume.addEventListener("input", tampilkanTeksSuara);

sliderBising.addEventListener("input", () => {
    tampilkanTeksSuara();
    bisingPendengaran.atur(volumeBising()); // langsung terdengar saat digeser
});

tombolAcak.addEventListener("click", () => {
    hentikanSuara();
    acakKataHilang();
    tampilkanTeksSuara();
});

tombolPutar.addEventListener("click", putarSuara);

if (bisaBicara) window.speechSynthesis.getVoices(); // sebagian browser memuat suara tertunda

acakKataHilang();
tampilkanTeksSuara();

// ==========================================
// SIMULASI 3: GERAK TUBUH
// ==========================================

const areaDaksa = $("sim-daksa-area");
const targetDaksa = $("sim-daksa-target");
const kursorDaksa = $("sim-daksa-kursor");
const sliderDaksa = $("sim-daksa-getar");
const RADIUS_TARGET = 28;

const skorDaksa = { hit: 0, miss: 0 };
const posTarget = { x: 0, y: 0 };

function perbaruiSkorDaksa() {
    $("sim-daksa-hit").textContent = skorDaksa.hit;
    $("sim-daksa-miss").textContent = skorDaksa.miss;
}

function posisiTargetBaru() {
    const lebar = areaDaksa.clientWidth || 320;
    const tinggi = areaDaksa.clientHeight || 240;

    posTarget.x = RADIUS_TARGET + Math.random() * (lebar - RADIUS_TARGET * 2);
    posTarget.y = RADIUS_TARGET + Math.random() * (tinggi - RADIUS_TARGET * 2);

    targetDaksa.style.left = posTarget.x + "px";
    targetDaksa.style.top = posTarget.y + "px";
}

// Posisi "tangan" digoyang acak sesuai tingkat getaran
function goyang(x, y) {
    const getar = Number(sliderDaksa.value);
    return {
        x: x + (Math.random() * 2 - 1) * getar,
        y: y + (Math.random() * 2 - 1) * getar
    };
}

areaDaksa.addEventListener("pointermove", event => {
    const kotak = areaDaksa.getBoundingClientRect();
    const p = goyang(event.clientX - kotak.left, event.clientY - kotak.top);

    kursorDaksa.classList.remove("hidden");
    kursorDaksa.style.left = p.x + "px";
    kursorDaksa.style.top = p.y + "px";
});

areaDaksa.addEventListener("pointerleave", () => kursorDaksa.classList.add("hidden"));

areaDaksa.addEventListener("pointerdown", event => {
    const kotak = areaDaksa.getBoundingClientRect();
    const p = goyang(event.clientX - kotak.left, event.clientY - kotak.top);

    const titik = document.createElement("div");
    titik.className = "edu-titik";
    titik.style.left = p.x + "px";
    titik.style.top = p.y + "px";
    areaDaksa.appendChild(titik);
    setTimeout(() => titik.remove(), 650);

    if (Math.hypot(p.x - posTarget.x, p.y - posTarget.y) <= RADIUS_TARGET) {
        skorDaksa.hit++;
        posisiTargetBaru();
    } else {
        skorDaksa.miss++;
    }

    perbaruiSkorDaksa();
});

sliderDaksa.addEventListener("input", () => {
    $("sim-daksa-nilai").textContent = sliderDaksa.value;
});

$("sim-daksa-reset").addEventListener("click", () => {
    skorDaksa.hit = 0;
    skorDaksa.miss = 0;
    perbaruiSkorDaksa();
    posisiTargetBaru();
});

document.querySelectorAll(".edu-jalur button").forEach(tombol => {
    tombol.addEventListener("click", () => {
        $("sim-daksa-jalur-hasil").textContent = tombol.dataset.pesan;
    });
});

// ==========================================
// SIMULASI 4: SPEKTRUM AUTISME (terlalu banyak rangsangan)
// ==========================================

const sliderAutisme = $("sim-autisme-tingkat");
const layerGangguan = $("sim-autisme-layer");
const cekSuaraAutisme = $("sim-autisme-suara");
const kataGangguan = [
    "Ding!", "Notifikasi baru", "Cepat!", "Beli sekarang", "Hei, lihat ini",
    "Pesan masuk", "Jangan lupa!", "Diskon 50%", "Berisik", "Siapa itu?"
];
const warnaGangguan = ["#b4493f", "#1d6fd1", "#7b2cbf", "#f77f00", "#2e9e4f", "#26382f"];

const bisingAutisme = buatPenyuaraBising();
let timerPing = null;
let angkaTugas = 7;
let waktuMulaiTugas = Date.now();

function bangunGangguan() {
    const tingkat = Number(sliderAutisme.value);
    $("sim-autisme-nilai").textContent = tingkat;

    layerGangguan.innerHTML = "";

    for (let i = 0; i < tingkat * 7; i++) {
        const el = document.createElement("span");
        el.className = "edu-gangguan";
        el.textContent = kataGangguan[Math.floor(Math.random() * kataGangguan.length)];
        el.style.left = Math.random() * 85 + "%";
        el.style.top = Math.random() * 90 + "%";
        el.style.fontSize = 12 + Math.random() * 16 + "px";
        el.style.color = warnaGangguan[Math.floor(Math.random() * warnaGangguan.length)];
        el.style.opacity = 0.35 + Math.random() * 0.45;
        el.style.animationDuration = 6 + Math.random() * 6 + "s";
        el.style.animationDelay = -Math.random() * 6 + "s";
        layerGangguan.appendChild(el);
    }

    if (tingkat >= 4) {
        const garis = document.createElement("div");
        garis.className = "edu-gangguan-garis";
        layerGangguan.appendChild(garis);
    }

    aturAmbienAutisme();
}

function bunyiPing() {
    const ctx = konteksAudio;
    if (!ctx) return;

    const tingkat = Number(sliderAutisme.value);
    const osilator = ctx.createOscillator();
    const gain = ctx.createGain();

    osilator.frequency.value = 700 + Math.random() * 900;
    gain.gain.value = 0;
    gain.gain.linearRampToValueAtTime(0.03 + tingkat * 0.01, ctx.currentTime + 0.02);
    gain.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.18);

    osilator.connect(gain).connect(ctx.destination);
    osilator.start();
    osilator.stop(ctx.currentTime + 0.2);
}

function jadwalkanPing() {
    clearTimeout(timerPing);

    const tingkat = Number(sliderAutisme.value);
    if (!cekSuaraAutisme.checked || tingkat === 0) return;

    timerPing = setTimeout(() => {
        bunyiPing();
        jadwalkanPing();
    }, 900 + Math.random() * 2600 / tingkat);
}

function aturAmbienAutisme() {
    const tingkat = Number(sliderAutisme.value);

    if (cekSuaraAutisme.checked && tingkat > 0) {
        bisingAutisme.mulai(tingkat * 0.06);
        jadwalkanPing();
    } else {
        hentikanAmbienAutisme();
    }
}

function hentikanAmbienAutisme() {
    clearTimeout(timerPing);
    bisingAutisme.berhenti();
}

function tugasBaru() {
    angkaTugas = 1 + Math.floor(Math.random() * 9);
    $("sim-autisme-instruksi").textContent =
        `Ketik angka ${angkaTugas} pada kolom di bawah, lalu tekan Kirim.`;
    $("sim-autisme-input").value = "";
    $("sim-autisme-umpan").textContent = "";
    waktuMulaiTugas = Date.now();
}

sliderAutisme.addEventListener("input", bangunGangguan);
cekSuaraAutisme.addEventListener("change", aturAmbienAutisme);
$("sim-autisme-ulang").addEventListener("click", tugasBaru);

$("sim-autisme-kirim").addEventListener("click", () => {
    const jawaban = $("sim-autisme-input").value.trim();
    const detik = ((Date.now() - waktuMulaiTugas) / 1000).toFixed(1);

    $("sim-autisme-umpan").textContent = Number(jawaban) === angkaTugas && jawaban !== ""
        ? `Berhasil dalam ${detik} detik. Coba naikkan tingkat keramaian lalu bandingkan waktunya.`
        : "Belum tepat. Baca instruksinya sekali lagi.";
});

bangunGangguan();

// ==========================================
// SIMULASI 5: DOWN SYNDROME (instruksi terlalu cepat)
// ==========================================

const langkahDown = [
    { teks: "Ambil buku", ikon: "📕" },
    { teks: "Buka halaman lima", ikon: "📖" },
    { teks: "Tulis namamu", ikon: "✏️" },
    { teks: "Taruh di meja guru", ikon: "🪑" }
];

const jedaDown = [700, 1100, 1600, 2300, 3200];
const labelKecepatan = ["Sangat cepat", "Cepat", "Sedang", "Pelan", "Sangat pelan"];

const sliderDown = $("sim-down-kecepatan");
const layarDown = $("sim-down-layar");
const pertanyaanDown = $("sim-down-pertanyaan");
const umpanDown = $("sim-down-umpan");
const cekGambarDown = $("sim-down-gambar");
let tokenDown = 0;

async function mulaiDown() {
    const token = ++tokenDown;
    const gambar = cekGambarDown.checked;
    const lama = jedaDown[Number(sliderDown.value) - 1];

    umpanDown.textContent = "";
    pertanyaanDown.innerHTML = "";

    for (let i = 0; i < langkahDown.length; i++) {
        if (token !== tokenDown) return;

        layarDown.innerHTML =
            `<div><small>Langkah ${i + 1}</small><strong>` +
            `${gambar ? langkahDown[i].ikon + " " : ""}${escapeHTML(langkahDown[i].teks)}` +
            `</strong></div>`;

        await jeda(lama);
    }

    if (token !== tokenDown) return;

    const nomor = 1 + Math.floor(Math.random() * langkahDown.length);
    layarDown.innerHTML = `<div><small>Selesai</small><strong>Langkah ke-${nomor} tadi apa?</strong></div>`;

    pertanyaanDown.innerHTML = "";
    acakUrutan(langkahDown).forEach(langkah => {
        const tombol = document.createElement("button");
        tombol.type = "button";
        tombol.className = "btn btn-secondary";
        tombol.textContent = langkah.teks;

        tombol.addEventListener("click", () => {
            const benar = langkah.teks === langkahDown[nomor - 1].teks;
            umpanDown.textContent = benar
                ? "Benar! Coba ulangi dengan kecepatan lebih tinggi dan tanpa gambar, lalu bandingkan."
                : `Belum tepat. Jawabannya "${langkahDown[nomor - 1].teks}". Coba lagi dengan lebih pelan dan dengan gambar.`;
        });

        pertanyaanDown.appendChild(tombol);
    });
}

sliderDown.addEventListener("input", () => {
    $("sim-down-nilai").textContent = labelKecepatan[Number(sliderDown.value) - 1];
});

$("sim-down-mulai").addEventListener("click", mulaiDown);

// ==========================================
// SIMULASI 6: DISLEKSIA (usaha ekstra saat membaca)
// ==========================================

const kalimatDisleksia =
    "Budi dan Dedi pergi ke pasar bersama ibu, lalu mereka membeli buah pisang, apel, dan semangka.";

const petaHuruf = { b: "d", d: "b", p: "q", q: "p", B: "D", D: "B", P: "Q", Q: "P" };

const sliderDisleksia = $("sim-disleksia-tingkat");
const teksDisleksia = $("sim-disleksia-teks");
const teksAsliDisleksia = $("sim-disleksia-asli");

function ubahKata(kata, peluangHuruf, peluangTukar) {
    let huruf = kata.split("").map(h =>
        petaHuruf[h] && Math.random() < peluangHuruf ? petaHuruf[h] : h);

    // Tukar dua huruf bersebelahan di tengah kata panjang
    if (huruf.length >= 4 && Math.random() < peluangTukar) {
        const i = 1 + Math.floor(Math.random() * (huruf.length - 3));
        [huruf[i], huruf[i + 1]] = [huruf[i + 1], huruf[i]];
    }

    return huruf.join("");
}

function renderDisleksia() {
    const tingkat = Number(sliderDisleksia.value);
    $("sim-disleksia-nilai").textContent = tingkat;

    const peluangHuruf = [0, 0.5, 1, 1][tingkat];
    const peluangTukar = [0, 0, 0.3, 0.55][tingkat];

    teksDisleksia.textContent = kalimatDisleksia
        .split(" ")
        .map(kata => ubahKata(kata, peluangHuruf, peluangTukar))
        .join(" ");

    // Pada tingkat tertinggi, huruf dibuat lebih rapat sehingga sulit dipisahkan
    teksDisleksia.style.letterSpacing = tingkat === 3 ? "-0.05em" : "normal";
    teksDisleksia.style.lineHeight = tingkat === 3 ? "1.3" : "1.8";
}

sliderDisleksia.addEventListener("input", renderDisleksia);
$("sim-disleksia-acak").addEventListener("click", renderDisleksia);

$("sim-disleksia-jawab").addEventListener("click", () => {
    const tersembunyi = teksAsliDisleksia.classList.toggle("hidden");
    teksAsliDisleksia.textContent = kalimatDisleksia;
    $("sim-disleksia-jawab").textContent =
        tersembunyi ? "Tampilkan teks aslinya" : "Sembunyikan teks aslinya";
});

renderDisleksia();

// ==========================================
// SIMULASI 7: BUTA WARNA
// ==========================================

const pilihanWarna = $("demo-warna");
const areaWarna = $("demo-warna-area");

pilihanWarna.addEventListener("change", () => {
    const jenis = pilihanWarna.value;
    areaWarna.style.filter = jenis === "normal" ? "none" : `url(#filter-${jenis})`;
});

// ==========================================
// BERSIH-BERSIH SAAT HALAMAN DITUTUP
// ==========================================

window.addEventListener("beforeunload", hentikanSemuaSimulasi);

// Tampilan awal simulasi penglihatan
renderNetra();