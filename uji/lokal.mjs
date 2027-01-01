/**
 * Uji regresi mode lokal (jsdom).
 *
 * Memastikan `VITE_MODE_DATA` yang tidak diset tetap berjalan penuh di
 * localStorage: tidak ada layar masuk, BAYAR membuat nota, stok berkurang,
 * Pembukuan terisi, dan profil Sistem tersimpan lewat lapisan penulisan.
 *
 * Bagian kedua menguji panel Pembukuan per mekanik: nama yang absen menjadi
 * navigasi panel kiri, panel kanan sepenuhnya milik satu mekanik terpilih
 * dengan baris "Jumlah total" harian, dan BAYAR hanya menambah baris pada
 * tabel mekanik yang dipilih.
 *
 * Jalankan dengan `npm run uji:lokal`.
 */
import { JSDOM } from "jsdom";

const dom = new JSDOM(
  "<!doctype html><html><body><div id='root'></div></body></html>",
  { url: "http://localhost:5173/", pretendToBeVisual: true },
);
const { window } = dom;
globalThis.window = window;
globalThis.document = window.document;
globalThis.HTMLElement = window.HTMLElement;
globalThis.Element = window.Element;
globalThis.Node = window.Node;
globalThis.Event = window.Event;
globalThis.MouseEvent = window.MouseEvent;
globalThis.KeyboardEvent = window.KeyboardEvent;
globalThis.getComputedStyle = window.getComputedStyle.bind(window);
globalThis.localStorage = window.localStorage;
globalThis.requestAnimationFrame = (cb) => setTimeout(cb, 0);
globalThis.cancelAnimationFrame = (id) => clearTimeout(id);
Object.defineProperty(globalThis, "navigator", {
  value: window.navigator,
  configurable: true,
});
globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const { act, createElement } = await import("react");
const { createRoot } = await import("react-dom/client");
const { createServer } = await import("vite");

const vite = await createServer({
  server: { middlewareMode: true },
  appType: "custom",
  logLevel: "error",
});
const data = await vite.ssrLoadModule("/src/data/index.ts");
const { default: App } = await vite.ssrLoadModule("/src/App.tsx");

const teks = (el) => (el?.textContent ?? "").replace(/\s+/g, " ").trim();
const semuaTombol = () => [...document.querySelectorAll("button")];
const tombol = (label, awalan = false) => {
  const target = label.toUpperCase();
  return semuaTombol().find((b) => {
    const t = teks(b).toUpperCase();
    return awalan ? t.startsWith(target) : t === target;
  });
};
const klik = async (el) => {
  if (!el) throw new Error("elemen tidak ditemukan");
  await act(async () => {
    el.dispatchEvent(new window.MouseEvent("click", { bubbles: true }));
  });
  await act(async () => {
    await new Promise((selesai) => setTimeout(selesai, 0));
  });
};
const bukaMenu = async (nama) => {
  const b = semuaTombol().find((x) => {
    const label = x.getAttribute("aria-label") ?? teks(x);
    return label.startsWith(nama);
  });
  await klik(b);
};
const isiNilai = async (el, nilai, jenis = "input") => {
  if (!el) throw new Error("elemen isian tidak ditemukan");
  const prototipe =
    el.tagName === "SELECT"
      ? window.HTMLSelectElement.prototype
      : window.HTMLInputElement.prototype;
  await act(async () => {
    Object.getOwnPropertyDescriptor(prototipe, "value").set.call(el, nilai);
    el.dispatchEvent(new window.Event(jenis, { bubbles: true }));
  });
};
const baca = (kunci) => {
  const mentah = window.localStorage.getItem(kunci);
  return mentah ? JSON.parse(mentah) : null;
};
const kartuServis = () => [
  ...document.querySelectorAll("section[aria-label^='Tabel servis ']"),
];

const hasil = [];
// Nama skenario terakhir dipakai saat uji gagal, supaya CI menampilkan titik
// berhentinya lewat anotasi GitHub Actions, bukan hanya kode keluar 1.
let skenarioAktif = "(awal)";
const catat = (nama, nilai) => {
  skenarioAktif = nama;
  hasil.push({ skenario: nama, hasil: nilai });
};
const laporkanGalat = (galat) => {
  const rincian = String(galat?.stack ?? galat)
    .split("\n")
    .slice(0, 12)
    .join("%0A");
  process.stderr.write(
    `::error::Uji lokal gagal setelah skenario "${skenarioAktif}"%0A${rincian}\n`,
  );
};
process.on("uncaughtException", laporkanGalat);
process.on("unhandledRejection", laporkanGalat);

catat("mode data", data.MODE_DATA_AKTIF);
catat("mode repositori", data.repositoriAktif().mode);

// ---- Bagian 1: aturan data tabel servis per mekanik ----------------------
const mekanikUji = data.mekanikAwal();
const notaUji = (nomor, mekanik, jasa, tanggal = "2027-01-01") => ({
  nomor,
  tanggal,
  waktu: `${tanggal}T09:30:00`,
  items: [
    {
      kode: "SP-011",
      nama: "Aki Kering GTZ5S MF",
      satuan: "Pcs",
      harga: 235000,
      qty: 2,
      subtotal: 470000,
    },
  ],
  mekanik,
  jasaServis: jasa,
  subtotal: 470000,
  total: 470000 + jasa,
  tunai: 500000,
  kembalian: 500000 - (470000 + jasa),
  status: "LUNAS",
});

catat(
  "header tabel servis",
  data.KOLOM_SERVIS_MEKANIK.map((kolom) => kolom.label).join(" | "),
);
const tabelUji = data.tabelServisPerMekanik(
  [
    notaUji("TRX-20270101-0001", "Budi Santoso", 50000),
    notaUji("TRX-20270101-0002", "Agus Setiawan", 75000),
    notaUji("TRX-20270101-0003", "Tanpa Servis", 0),
  ],
  mekanikUji,
);
catat(
  "tabel per mekanik",
  tabelUji.map((item) => `${item.namaMekanik}:${item.baris.length}`).join(" | "),
);
catat(
  "sparepart baris servis",
  tabelUji[0]?.baris[0]?.sparepart ?? "",
);
catat(
  "biaya jasa baris servis",
  tabelUji[0]?.baris[0]?.biayaJasa ?? 0,
);
catat(
  "idempoten per nomor nota",
  data.tabelServisPerMekanik(
    [
      notaUji("TRX-20270101-0001", "Budi Santoso", 50000),
      notaUji("TRX-20270101-0001", "Budi Santoso", 50000),
    ],
    mekanikUji,
  )[0]?.baris.length ?? 0,
);
const tabelHarian = data.tabelServisPerMekanik(
  [
    notaUji("TRX-20270101-0001", "Budi Santoso", 50000, "2027-01-01"),
    notaUji("TRX-20270101-0002", "Budi Santoso", 90000, "2027-01-02"),
  ],
  mekanikUji,
  "2027-01-01",
);
catat(
  "tabel harian per mekanik",
  tabelHarian
    .map((item) => `${item.namaMekanik}:${item.baris.length}:${item.totalBiayaJasa}`)
    .join(" | "),
);
// Pemisahan ledger: barang milik toko, jasa milik mekanik
const notaBarang = notaUji("TRX-20270101-0001", "Budi Santoso", 50000);
const notaJasaSaja = {
  ...notaUji("TRX-20270101-0002", "Agus Setiawan", 30000),
  items: [],
  subtotal: 0,
  total: 30000,
};
catat(
  "buku barang tanpa jasa",
  JSON.stringify(data.barisPenjualanBarang([notaBarang, notaJasaSaja])),
);
catat(
  "rekap barang harian",
  JSON.stringify(data.rekapBarangHarian([notaBarang, notaJasaSaja], "2027-01-01")),
);
catat(
  "laporan harian lengkap",
  JSON.stringify(data.rekapHarian([notaBarang, notaJasaSaja], "2027-01-01")),
);
catat(
  "pendapatan jasa 100 persen",
  JSON.stringify(
    data
      .rekapPendapatanJasa(mekanikUji, [notaBarang, notaJasaSaja])
      .map((baris) => `${baris.nama}:${baris.pendapatan}`),
  ),
);
catat(
  "csv buku barang",
  data
    .teksCsvPenjualanBarang(data.barisPenjualanBarang([notaBarang, notaJasaSaja]))
    .split("\n")
    .join(" | "),
);
// Servis motor menginap: jasa penuh milik mekanik, potongan lapak nol
const motorMenginap = (id, nopol, mekanik, jasa, status = "Dikerjakan") => ({
  id,
  nopol,
  motor: "Honda Beat",
  keluhan: "Turun mesin",
  mekanik,
  estimasi: jasa,
  status,
  dibuatPada: "2027-01-01T09:15:00",
  ...(status === "Selesai" ? { selesaiPada: "2027-01-01T16:40:00" } : {}),
});
const motorDiTokoUji = motorMenginap("SRV-01", "BK 1234 XYZ", "Budi Santoso", 150000);
const motorSelesaiUji = motorMenginap(
  "SRV-02",
  "BK 5678 ABC",
  "Agus Setiawan",
  200000,
  "Selesai",
);
catat(
  "motor di toko",
  data.motorDiToko([motorDiTokoUji, motorSelesaiUji]).map((item) => item.id).join(" | "),
);
catat(
  "rekap jasa hanya motor yang keluar",
  data
    .rekapJasaMenginap([motorDiTokoUji, motorSelesaiUji], mekanikUji, "2027-01-01")
    .map((baris) => `${baris.mekanik}:${baris.motorSelesai}:${baris.pendapatan}`)
    .join(" | "),
);
catat("potongan lapak", data.POTONGAN_LAPAK_PERSEN);
catat(
  "lama menginap",
  data.lamaMenginapHari("2026-12-30T09:00:00", new Date("2027-01-01T10:00:00")),
);
catat(
  "selesaikan motor mencatat jam keluar",
  JSON.stringify(
    data
      .selesaikanAntrian([motorDiTokoUji], "SRV-01", "2027-01-01T17:00:00")
      .map((item) => `${item.id}:${item.status}:${Boolean(item.selesaiPada)}`),
  ),
);
catat(
  "mekanik hadir untuk kasir",
  data
    .namaMekanikHadir(
      [
        { id: "x1", tanggal: "2027-01-01", mekanikId: "MK-02", shift: "Pagi", status: "Hadir" },
        { id: "x2", tanggal: "2027-01-01", mekanikId: "MK-03", shift: "Siang", status: "Izin" },
        { id: "x3", tanggal: "2026-12-31", mekanikId: "MK-01", shift: "Pagi", status: "Hadir" },
      ],
      mekanikUji,
      "2027-01-01",
    )
    .join(" | "),
);

// ---- Bagian 2: alur aplikasi mode lokal ---------------------------------
const root = createRoot(document.getElementById("root"));
await act(async () => {
  root.render(createElement(App));
});

// tidak ada layar masuk pada mode lokal
catat("layar masuk tampil", Boolean(document.querySelector("input[type='password']")));

/** Klik nama mekanik pada panel kiri (nama + label shift di dalam tombol). */
const pilihMekanik = async (nama) => {
  const b = semuaTombol().find((tombolUji) =>
    teks(tombolUji).startsWith(nama),
  );
  await klik(b);
};
const barisTabel = (kartu) =>
  [...(kartu?.querySelectorAll("tbody tr") ?? [])].map((tr) =>
    [...tr.querySelectorAll("td")].map((td) => teks(td)),
  );
const barisJumlahTotal = (kartu) =>
  [...(kartu?.querySelectorAll("tfoot tr") ?? [])].map((tr) =>
    [...tr.querySelectorAll("td")].map((td) => teks(td)),
  );
const judulPanel = () =>
  document.querySelector("section[aria-label^='Tabel servis ']")?.getAttribute(
    "aria-label",
  ) ?? "";

// Kasir tanpa absensi: dropdown hanya "Tanpa Servis" dan tanpa teks bantuan
await bukaMenu("Kasir");
catat(
  "catatan bantuan kasir",
  /absen hari ini|Catat absensi/i.test(document.body.textContent ?? ""),
);

// Data demo: nama mekanik sudah ada di panel kiri dan panel kanan terisi
await bukaMenu("Pembukuan");
catat("panel demo sebelum absensi", judulPanel());
catat(
  "nama demo panel kiri",
  [...document.querySelectorAll("aside ul button")].map((b) => teks(b)).join(" | "),
);
catat(
  "demo tidak menulis simpanan",
  JSON.stringify({
    nota: baca("bengkel.transaksi.v1"),
    pembukuan: baca("bengkel.pembukuan.v1"),
  }),
);

// Absensi Budi Santoso: namanya muncul di panel kiri dan panel kanan jadi miliknya
await klik(tombol("ABSENSI MEKANIK"));
await klik(tombol("Simpan"));
const absensiTersimpan = baca("bengkel.mekanik.v1")?.absensi ?? [];
catat(
  "absensi tersimpan",
  absensiTersimpan.map((item) => `${item.mekanikId}:${item.status}`).join(" | "),
);
catat("panel setelah absensi pertama", judulPanel());
catat(
  "nama pada panel kiri",
  [...document.querySelectorAll("aside ul button")].map((b) => teks(b)).join(" | "),
);
const kartuBudi = kartuServis()[0];
catat(
  "header panel mekanik",
  [...(kartuBudi?.querySelectorAll("thead th") ?? [])]
    .map((th) => teks(th))
    .join(" | "),
);
catat("baris demo mekanik", JSON.stringify(barisTabel(kartuBudi)));
catat("jumlah total demo", JSON.stringify(barisJumlahTotal(kartuBudi)));
catat("penanda demo", /Demo/.test(teks(kartuBudi)));

// Kasir hanya menawarkan mekanik yang sudah absen hari ini
await bukaMenu("Kasir");
catat(
  "pilihan mekanik kasir",
  [
    ...(document.querySelector(
      "select[aria-labelledby='kasir-label-mekanik']",
    )?.querySelectorAll("option") ?? []),
  ]
    .map((option) => teks(option))
    .join(" | "),
);

// Barang dari Beranda, lalu BAYAR dengan mekanik dan jasa servis
await bukaMenu("Beranda");
await klik(semuaTombol().find((b) => teks(b) === "Aki Kering GTZ5S MF"));
await bukaMenu("Kasir");
await isiNilai(
  document.querySelector("select[aria-labelledby='kasir-label-mekanik']"),
  "Budi Santoso",
  "change",
);
await isiNilai(
  document.querySelector("input[aria-labelledby='kasir-label-jasa']"),
  "50000",
);
await klik(tombol("UANG PAS"));
await klik(tombol("BAYAR", true));

const struk = document.querySelector("pre");
catat("judul struk", struk?.textContent.split("\n")[0]);
catat(
  "nomor nota",
  struk?.textContent.split("\n").find((b) => b.includes("No Nota"))?.trim(),
);
catat("nota tersimpan", baca("bengkel.transaksi.v1")?.nota.length);
catat("kas masuk tersimpan", baca("bengkel.pembukuan.v1")?.kasMasuk.length);
catat("arsip tersimpan", baca("bengkel.pembukuan.v1")?.arsip.length);
catat(
  "stok tersimpan",
  baca("bengkel.stok-barang.v1")?.parts?.find((p) => p.code === "SP-011")?.stock,
);
catat("papan galat tampil", Boolean(document.querySelector("[role='alert']")));

// Panel mekanik setelah BAYAR: baris nyata menggantikan data demo
await klik(tombol("Transaksi Baru"));
await bukaMenu("Pembukuan");
const kartuSetelahBayar = kartuServis();
catat("panel setelah bayar", judulPanel());
catat("baris servis mekanik", JSON.stringify(barisTabel(kartuSetelahBayar[0])));
catat(
  "jumlah total harian",
  JSON.stringify(barisJumlahTotal(kartuSetelahBayar[0])),
);
catat("penanda demo setelah bayar", /Demo/.test(teks(kartuSetelahBayar[0])));
catat(
  "tabel kas masuk kasir dirender",
  document.querySelectorAll(
    "section[aria-label='Kas masuk dari transaksi kasir']",
  ).length,
);
catat(
  "kas masuk tetap tercatat",
  baca("bengkel.pembukuan.v1")?.kasMasuk?.length,
);

// Pindah menu: tidak ada baris baru
await bukaMenu("Beranda");
await bukaMenu("Pembukuan");
catat("baris servis setelah pindah menu", barisTabel(kartuServis()[0]).length);

// Mekanik kedua: absensi Agus, lalu panel kanan berpindah miliknya
await klik(tombol("ABSENSI MEKANIK"));
await isiNilai(document.querySelector("#mekanikAbsensi"), "MK-02", "change");
await klik(tombol("Simpan"));
catat("panel setelah absensi kedua", judulPanel());
await pilihMekanik("Agus Setiawan");
catat("panel setelah pilih Agus", judulPanel());
catat("baris demo Agus", JSON.stringify(barisTabel(kartuServis()[0])));
await pilihMekanik("Budi Santoso");
catat("panel setelah pilih Budi", judulPanel());

// BAYAR kedua oleh mekanik berbeda
await bukaMenu("Beranda");
await klik(semuaTombol().find((b) => teks(b) === "Busi NGK CPR6EA-9"));
await bukaMenu("Kasir");
await isiNilai(
  document.querySelector("select[aria-labelledby='kasir-label-mekanik']"),
  "Agus Setiawan",
  "change",
);
await isiNilai(
  document.querySelector("input[aria-labelledby='kasir-label-jasa']"),
  "75000",
);
await klik(tombol("UANG PAS"));
await klik(tombol("BAYAR", true));
catat(
  "nomor nota kedua",
  document
    .querySelector("pre")
    ?.textContent.split("\n")
    .find((b) => b.includes("No Nota"))
    ?.trim(),
);
await klik(tombol("Transaksi Baru"));

// Tabel tiap mekanik terpisah: memilih nama menampilkan panelnya sendiri
await bukaMenu("Pembukuan");
await pilihMekanik("Budi Santoso");
catat("baris Budi", JSON.stringify(barisTabel(kartuServis()[0])));
catat("total Budi", JSON.stringify(barisJumlahTotal(kartuServis()[0])));
await pilihMekanik("Agus Setiawan");
catat("baris Agus", JSON.stringify(barisTabel(kartuServis()[0])));
catat("total Agus", JSON.stringify(barisJumlahTotal(kartuServis()[0])));
catat(
  "kas masuk setelah dua nota",
  baca("bengkel.pembukuan.v1")?.kasMasuk?.length,
);
catat(
  "tabel kedua tidak muncul setelah dua nota",
  document.querySelectorAll(
    "section[aria-label='Kas masuk dari transaksi kasir']",
  ).length,
);

// Cetak ulang dari riwayat tidak menggandakan baris
await bukaMenu("Kasir");
await klik(tombol("RIWAYAT NOTA HARIAN", true));
catat(
  "catatan teknis riwayat",
  /bengkel\.transaksi\.v1/i.test(document.body.textContent ?? ""),
);
await klik(tombol("CETAK ULANG"));
await klik(tombol("Kembali ke Riwayat"));
await klik(tombol("Tutup"));
await bukaMenu("Pembukuan");
catat("baris setelah cetak ulang", barisTabel(kartuServis()[0]).length);

// Tab Transaksi: buku barang toko tanpa jasa, laporan harian lengkap
await bukaMenu("Tambah produk");
await klik(tombol("TRANSAKSI"));
const kontenTransaksi = () =>
  document.querySelector("section[aria-label='Konten Transaksi']");
catat(
  "header buku barang",
  [...(kontenTransaksi()?.querySelectorAll("table thead th") ?? [])]
    .map((th) => teks(th))
    .join(" | "),
);
catat(
  "ringkasan buku barang",
  [...(kontenTransaksi()?.querySelectorAll("span") ?? [])]
    .map((el) => teks(el))
    .find((t) => t.includes("total barang")) ?? "",
);
catat(
  "baris buku barang",
  JSON.stringify(
    [...(kontenTransaksi()?.querySelectorAll("table tbody tr") ?? [])].map((tr) =>
      [...tr.querySelectorAll("td")].map((td) => teks(td)),
    ),
  ),
);
await klik(tombol("LAPORAN HARIAN"));
catat(
  "ringkasan laporan harian",
  [...(kontenTransaksi()?.querySelectorAll("span") ?? [])]
    .map((el) => teks(el))
    .find((t) => t.includes("barang") && t.includes("jasa")) ?? "",
);

// Tab Mekanik: pendapatan jasa 100 persen per mekanik
await klik(tombol("MEKANIK"));
await klik(tombol("PENDAPATAN JASA"));
const kontenMekanik = document.querySelector(
  "section[aria-label='Konten Mekanik']",
);
catat(
  "kolom pendapatan jasa",
  [...(kontenMekanik?.querySelectorAll("table thead th") ?? [])]
    .map((th) => teks(th))
    .join(" | "),
);
catat(
  "baris pendapatan jasa",
  JSON.stringify(
    [...(kontenMekanik?.querySelectorAll("table tbody tr") ?? [])]
      .map((tr) => [...tr.querySelectorAll("td")].map((td) => teks(td)))
      .filter((baris) => baris.length > 3),
  ),
);

// Tab Servis: motor menginap, lencana Notifikasi, dan rekap jasa mekanik
const kontenServis = () =>
  document.querySelector("section[aria-label='Konten Servis']");
const barisDari = (selector) =>
  [...(document.querySelector(selector)?.querySelectorAll("table tbody tr") ?? [])]
    .map((tr) => [...tr.querySelectorAll("td")].map((td) => teks(td)))
    .filter((baris) => baris.length > 1);
const tombolNotifikasi = () =>
  semuaTombol().find((b) =>
    (b.getAttribute("aria-label") ?? teks(b)).startsWith("Notifikasi"),
  );
await klik(tombol("SERVIS"));
catat(
  "header motor masuk",
  [...(kontenServis()?.querySelectorAll("table thead th") ?? [])]
    .map((th) => teks(th))
    .join(" | "),
);
const isianMotor = [...(kontenServis()?.querySelectorAll("form input") ?? [])];
await isiNilai(isianMotor[0], "BK 1234 XYZ");
await isiNilai(isianMotor[1], "Honda Beat");
await isiNilai(isianMotor[2], "Turun mesin");
await isiNilai(isianMotor[3], "150000");
await klik(tombol("TAMBAH MOTOR"));
catat(
  "motor menginap tersimpan",
  JSON.stringify(
    (baca("bengkel.servis.v1")?.antrian ?? []).map(
      (item) => `${item.id}:${item.nopol}:${item.status}:${item.estimasi}`,
    ),
  ),
);
catat("lencana notifikasi setelah motor masuk", teks(tombolNotifikasi()));

await bukaMenu("Notifikasi");
catat(
  "panel notifikasi tampil",
  Boolean(document.querySelector("[aria-label='Panel Notifikasi']")),
);
catat(
  "ringkasan notifikasi",
  teks(
    document.querySelector("[aria-label='Panel Notifikasi'] span"),
  ),
);
catat(
  "baris notifikasi",
  JSON.stringify(barisDari("[aria-label='Panel Notifikasi']")),
);
await klik(
  semuaTombol().find((b) =>
    (b.getAttribute("aria-label") ?? "").startsWith("Selesaikan motor"),
  ),
);
catat("lencana notifikasi setelah motor keluar", teks(tombolNotifikasi()));
catat(
  "notifikasi kosong setelah keluar",
  /Belum ada motor yang menginap/.test(
    teks(document.querySelector("[aria-label='Panel Notifikasi']")),
  ),
);

// Tombol Buka Tab Servis membuka tab Servis di Tambah produk
await klik(tombol("BUKA TAB SERVIS"));
catat(
  "tab servis terbuka dari notifikasi",
  Boolean(document.querySelector("section[aria-label='Konten Servis']")),
);
await klik(tombol("JASA MENGINAP"));
catat(
  "kolom jasa menginap",
  [...(kontenServis()?.querySelectorAll("table thead th") ?? [])]
    .map((th) => teks(th))
    .join(" | "),
);
catat(
  "baris jasa menginap",
  JSON.stringify(barisDari("section[aria-label='Konten Servis']")),
);
catat(
  "total jasa menginap",
  JSON.stringify(
    [...(kontenServis()?.querySelectorAll("tfoot tr") ?? [])].map((tr) =>
      [...tr.querySelectorAll("td")].map((td) => teks(td)),
    ),
  ),
);

// pengaturan sistem tetap tersimpan lewat lapisan penulisan
await klik(tombol("SISTEM"));
const inputProfil = [...document.querySelectorAll("section input")].filter(
  (el) => el.type === "text",
);
await isiNilai(inputProfil[0], "Bengkel Lokal Uji");
await klik(tombol("Simpan Profil"));
catat("profil tersimpan", baca("bengkel.sistem.v1")?.pengaturan?.profil?.nama);
catat("papan galat setelah simpan", Boolean(document.querySelector("[role='alert']")));

// Reset data demo ikut membersihkan data demo dan panel Pembukuan
await klik(tombol("BACKUP DATA"));
await klik(tombol("RESET DATA DEMO"));
await klik(tombol("YA, HAPUS SEMUA DATA"));
await bukaMenu("Pembukuan");
catat("tabel setelah reset demo", kartuServis().length);
catat(
  "pembukuan setelah reset",
  teks(document.querySelector("section[aria-label='Belum ada tabel servis']")),
);

// Menu Pesan dan Pengaturan tidak lagi meminjam Beranda atau header lama
await bukaMenu("Pesan");
catat(
  "panel pesan",
  Boolean(document.querySelector("[aria-label='Panel Belum Ada Pesan']")),
);
catat(
  "sisa header lama di pesan",
  /Cari nama barang|Profil Anda|Akun dan opsi lainnya/.test(
    document.body.textContent ?? "",
  ),
);
await bukaMenu("Pengaturan");
catat(
  "panel pengaturan",
  Boolean(document.querySelector("[aria-label='Panel Pengaturan']")),
);
await bukaMenu("Beranda");
catat(
  "pencarian beranda tetap ada",
  Boolean(document.querySelector("#namaInput")),
);
catat(
  "tabel beranda setelah pindah menu",
  Boolean(document.querySelector("#namaInput")) &&
    (document.body.textContent ?? "").includes("Harga Jual"),
);

console.table(
  hasil.map((baris) => ({
    skenario: baris.skenario,
    hasil:
      typeof baris.hasil === "string" ? baris.hasil : JSON.stringify(baris.hasil),
  })),
);

await act(async () => root.unmount());
await vite.close();
process.exit(0);
