const STORAGE_KEY = "riwayat_kalkulator_sederhana";
const MAX_RIWAYAT = 50;
const MAX_DIGIT = 15;

const ekspresiEl = document.getElementById("ekspresi");
const layarEl = document.getElementById("layar");
const btnHapusRiwayat = document.getElementById("btn-hapus-riwayat");
const daftarRiwayatEl = document.getElementById("daftar-riwayat");
const riwayatKosongEl = document.getElementById("riwayat-kosong");
const tombolOperasi = document.querySelectorAll("[data-op]");

const OPERASI = {
  tambah: { simbol: "+", hitung: (a, b) => a + b },
  kurang: { simbol: "−", hitung: (a, b) => a - b },
  kali: { simbol: "×", hitung: (a, b) => a * b },
  bagi: { simbol: "÷", hitung: (a, b) => (b === 0 ? null : a / b) },
};

const state = {
  tampilan: "0",
  angkaPertama: null,
  operator: null,
  menungguAngkaKedua: false,
  baruSelesai: false,
  ekspresi: "",
  error: false,
};

function formatAngka(nilai) {
  if (Object.is(nilai, -0)) {
    return "0";
  }
  return String(Number(nilai.toPrecision(12)));
}

function muatRiwayat() {
  try {
    const data = localStorage.getItem(STORAGE_KEY);
    const parsed = data ? JSON.parse(data) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function simpanRiwayat(daftar) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(daftar));
  } catch {
    // Abaikan jika penyimpanan browser tidak tersedia.
  }
}

let riwayat = muatRiwayat();

function tambahRiwayat(catatan) {
  riwayat.unshift(catatan);
  if (riwayat.length > MAX_RIWAYAT) {
    riwayat.length = MAX_RIWAYAT;
  }
  simpanRiwayat(riwayat);
  renderRiwayat();
}

function renderRiwayat() {
  daftarRiwayatEl.replaceChildren();

  const kosong = riwayat.length === 0;
  riwayatKosongEl.hidden = !kosong;
  btnHapusRiwayat.disabled = kosong;

  riwayat.forEach((item, index) => {
    const li = document.createElement("li");
    li.className = "history-item";

    const teks = document.createElement("span");
    teks.className = "history-text";
    teks.textContent = item;

    const tombolHapus = document.createElement("button");
    tombolHapus.type = "button";
    tombolHapus.className = "history-remove";
    tombolHapus.textContent = "Hapus";
    tombolHapus.setAttribute("aria-label", `Hapus riwayat ${item}`);
    tombolHapus.addEventListener("click", () => {
      riwayat.splice(index, 1);
      simpanRiwayat(riwayat);
      renderRiwayat();
    });

    li.append(teks, tombolHapus);
    daftarRiwayatEl.appendChild(li);
  });
}

function renderLayar() {
  ekspresiEl.textContent = state.ekspresi;
  layarEl.textContent = state.tampilan;
  layarEl.classList.toggle("is-error", state.error);

  tombolOperasi.forEach((tombol) => {
    const aktif = state.menungguAngkaKedua && tombol.dataset.op === state.operator;
    tombol.classList.toggle("is-active", aktif);
  });
}

function bersihkanSemua() {
  state.tampilan = "0";
  state.angkaPertama = null;
  state.operator = null;
  state.menungguAngkaKedua = false;
  state.baruSelesai = false;
  state.ekspresi = "";
  state.error = false;
  renderLayar();
}

function tampilkanError(pesan) {
  state.tampilan = pesan;
  state.angkaPertama = null;
  state.operator = null;
  state.menungguAngkaKedua = false;
  state.baruSelesai = true;
  state.ekspresi = "";
  state.error = true;
  renderLayar();
}

function inputDigit(digit) {
  if (state.error || state.baruSelesai) {
    state.tampilan = digit;
    state.angkaPertama = null;
    state.operator = null;
    state.menungguAngkaKedua = false;
    state.baruSelesai = false;
    state.ekspresi = "";
    state.error = false;
    renderLayar();
    return;
  }

  if (state.menungguAngkaKedua) {
    state.tampilan = digit;
    state.menungguAngkaKedua = false;
    renderLayar();
    return;
  }

  const jumlahDigit = state.tampilan.replace(/[^0-9]/g, "").length;
  if (jumlahDigit >= MAX_DIGIT) {
    return;
  }

  state.tampilan = state.tampilan === "0" ? digit : state.tampilan + digit;
  renderLayar();
}

function inputDesimal() {
  if (state.error || state.baruSelesai) {
    state.tampilan = "0.";
    state.angkaPertama = null;
    state.operator = null;
    state.menungguAngkaKedua = false;
    state.baruSelesai = false;
    state.ekspresi = "";
    state.error = false;
    renderLayar();
    return;
  }

  if (state.menungguAngkaKedua) {
    state.tampilan = "0.";
    state.menungguAngkaKedua = false;
    renderLayar();
    return;
  }

  if (!state.tampilan.includes(".")) {
    state.tampilan += ".";
    renderLayar();
  }
}

function hapusSatu() {
  if (state.error || state.baruSelesai) {
    bersihkanSemua();
    return;
  }

  if (state.menungguAngkaKedua) {
    return;
  }

  if (state.tampilan.length <= 1 || (state.tampilan.length === 2 && state.tampilan.startsWith("-"))) {
    state.tampilan = "0";
  } else {
    state.tampilan = state.tampilan.slice(0, -1);
  }
  renderLayar();
}

function hitungOperasi(a, b, namaOperator) {
  const op = OPERASI[namaOperator];
  if (!op) {
    return null;
  }
  return op.hitung(a, b);
}

function pilihOperator(namaOperator) {
  if (!OPERASI[namaOperator] || state.error) {
    return;
  }

  const nilaiSaatIni = Number(state.tampilan);
  if (!Number.isFinite(nilaiSaatIni)) {
    tampilkanError("Input tidak valid");
    return;
  }

  if (state.operator && state.menungguAngkaKedua) {
    state.operator = namaOperator;
    state.ekspresi = `${formatAngka(state.angkaPertama)} ${OPERASI[namaOperator].simbol}`;
    renderLayar();
    return;
  }

  if (state.angkaPertama === null || state.baruSelesai) {
    state.angkaPertama = nilaiSaatIni;
  } else if (state.operator) {
    const hasil = hitungOperasi(state.angkaPertama, nilaiSaatIni, state.operator);
    if (hasil === null) {
      tampilkanError("Tidak bisa dibagi 0");
      return;
    }
    if (!Number.isFinite(hasil)) {
      tampilkanError("Angka terlalu besar");
      return;
    }

    const catatan = `${formatAngka(state.angkaPertama)} ${OPERASI[state.operator].simbol} ${formatAngka(nilaiSaatIni)} = ${formatAngka(hasil)}`;
    tambahRiwayat(catatan);

    state.angkaPertama = hasil;
    state.tampilan = formatAngka(hasil);
  }

  state.operator = namaOperator;
  state.menungguAngkaKedua = true;
  state.baruSelesai = false;
  state.ekspresi = `${formatAngka(state.angkaPertama)} ${OPERASI[namaOperator].simbol}`;
  renderLayar();
}

function hitungHasil() {
  if (state.error || !state.operator || state.angkaPertama === null) {
    return;
  }

  const angkaKedua = state.menungguAngkaKedua ? state.angkaPertama : Number(state.tampilan);
  if (!Number.isFinite(angkaKedua)) {
    tampilkanError("Input tidak valid");
    return;
  }

  const hasil = hitungOperasi(state.angkaPertama, angkaKedua, state.operator);
  if (hasil === null) {
    tampilkanError("Tidak bisa dibagi 0");
    return;
  }
  if (!Number.isFinite(hasil)) {
    tampilkanError("Angka terlalu besar");
    return;
  }

  const simbol = OPERASI[state.operator].simbol;
  const hasilTeks = formatAngka(hasil);
  const ekspresiLengkap = `${formatAngka(state.angkaPertama)} ${simbol} ${formatAngka(angkaKedua)}`;

  state.ekspresi = `${ekspresiLengkap} =`;
  state.tampilan = hasilTeks;
  state.angkaPertama = hasil;
  state.operator = null;
  state.menungguAngkaKedua = false;
  state.baruSelesai = true;

  tambahRiwayat(`${ekspresiLengkap} = ${hasilTeks}`);
  renderLayar();
}

document.querySelector(".keypad").addEventListener("click", (event) => {
  const tombol = event.target.closest("button");
  if (!tombol) {
    return;
  }

  if (tombol.dataset.digit !== undefined) {
    inputDigit(tombol.dataset.digit);
  } else if (tombol.dataset.op) {
    pilihOperator(tombol.dataset.op);
  } else if (tombol.dataset.action === "decimal") {
    inputDesimal();
  } else if (tombol.dataset.action === "equals") {
    hitungHasil();
  } else if (tombol.dataset.action === "backspace") {
    hapusSatu();
  } else if (tombol.dataset.action === "clear") {
    bersihkanSemua();
  }
});

document.addEventListener("keydown", (event) => {
  if (event.ctrlKey || event.metaKey || event.altKey) {
    return;
  }

  const { key } = event;

  if (/^[0-9]$/.test(key)) {
    inputDigit(key);
  } else if (key === "." || key === ",") {
    inputDesimal();
  } else if (key === "+") {
    pilihOperator("tambah");
  } else if (key === "-") {
    pilihOperator("kurang");
  } else if (key === "*" || key === "x" || key === "X") {
    pilihOperator("kali");
  } else if (key === "/") {
    event.preventDefault();
    pilihOperator("bagi");
  } else if (key === "Enter" || key === "=") {
    event.preventDefault();
    hitungHasil();
  } else if (key === "Backspace") {
    hapusSatu();
  } else if (key === "Escape" || key === "c" || key === "C") {
    bersihkanSemua();
  }
});

btnHapusRiwayat.addEventListener("click", () => {
  riwayat = [];
  simpanRiwayat(riwayat);
  renderRiwayat();
});

renderLayar();
renderRiwayat();
