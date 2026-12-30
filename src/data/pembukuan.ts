/**
 * Struktur dan data contoh template Pembukuan bengkel motor.
 * Seluruh nama, unit, pekerjaan, dan biaya di bawah ini hanya untuk desain,
 * bukan data bengkel nyata.
 */

export interface JadwalPembukuan {
  id: string;
  tanggal: string;
  jamMasuk: string;
  jamSelesai: string;
  namaMekanik: string;
  noPolisi: string;
  pekerjaan: string;
  sparepart: string;
  biayaJasa: number;
  status: string;
}

export interface AbsensiMekanik {
  /** Nama mekanik yang hadir. */
  namaMekanik: string;
  /** Tanggal absensi dalam format ISO lokal (yyyy-mm-dd). */
  tanggal: string;
}

/** Urutan kolom dan lebar awal mengikuti permintaan panel Pembukuan. */
export const kolomJadwal = [
  { label: "No.", lebar: "56px" },
  { label: "Tanggal", lebar: "110px" },
  { label: "Jam Masuk", lebar: "100px" },
  { label: "Jam Selesai", lebar: "110px" },
  { label: "Nama Mekanik", lebar: "150px" },
  { label: "No. Polisi / Unit", lebar: "150px" },
  { label: "Pekerjaan yang Dikerjakan", lebar: "240px" },
  { label: "Sparepart Terpakai", lebar: "190px" },
  { label: "Biaya Jasa", lebar: "120px" },
  { label: "Status", lebar: "110px" },
] as const;

/** Tanggal hari ini dalam format ISO agar mudah dibandingkan per hari. */
export function tanggalHariIni(): string {
  const sekarang = new Date();
  const tahun = sekarang.getFullYear();
  const bulan = String(sekarang.getMonth() + 1).padStart(2, "0");
  const tanggal = String(sekarang.getDate()).padStart(2, "0");
  return `${tahun}-${bulan}-${tanggal}`;
}

const tanggalContoh = tanggalHariIni();

/** Nama contoh untuk pratinjau daftar mekanik di panel kiri. */
export const absensiMekanikAwal: AbsensiMekanik[] = [
  { namaMekanik: "Budi", tanggal: tanggalContoh },
  { namaMekanik: "Andi", tanggal: tanggalContoh },
  { namaMekanik: "Slamet", tanggal: tanggalContoh },
];

/** Pekerjaan contoh yang sengaja dipisah menurut nama mekanik untuk desain. */
export const jadwalPembukuan: JadwalPembukuan[] = [
  {
    id: "JOB-001",
    tanggal: tanggalContoh,
    jamMasuk: "08:00",
    jamSelesai: "09:30",
    namaMekanik: "Budi",
    noPolisi: "B 1234 XYZ",
    pekerjaan: "Ganti oli mesin",
    sparepart: "Oli Shell Advance 1L",
    biayaJasa: 50000,
    status: "Selesai",
  },
  {
    id: "JOB-002",
    tanggal: tanggalContoh,
    jamMasuk: "10:00",
    jamSelesai: "11:00",
    namaMekanik: "Budi",
    noPolisi: "B 1234 XYZ",
    pekerjaan: "Servis rem depan",
    sparepart: "Kampas rem",
    biayaJasa: 75000,
    status: "Proses",
  },
  {
    id: "JOB-003",
    tanggal: tanggalContoh,
    jamMasuk: "08:30",
    jamSelesai: "10:00",
    namaMekanik: "Andi",
    noPolisi: "D 5678 ABC",
    pekerjaan: "Perbaikan kelistrikan",
    sparepart: "Aki GS Astra",
    biayaJasa: 100000,
    status: "Selesai",
  },
  {
    id: "JOB-004",
    tanggal: tanggalContoh,
    jamMasuk: "09:00",
    jamSelesai: "10:30",
    namaMekanik: "Slamet",
    noPolisi: "F 9012 LMN",
    pekerjaan: "Ganti filter udara",
    sparepart: "Filter Aspira",
    biayaJasa: 45000,
    status: "Proses",
  },
  {
    id: "JOB-005",
    tanggal: tanggalContoh,
    jamMasuk: "11:00",
    jamSelesai: "12:00",
    namaMekanik: "Slamet",
    noPolisi: "F 9012 LMN",
    pekerjaan: "Servis rantai",
    sparepart: "-",
    biayaJasa: 30000,
    status: "Selesai",
  },
];

const formatterTanggalPanjang = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "long",
  year: "numeric",
});

/** Format tanggal lengkap untuk header, misalnya 30 Desember 2026. */
export function formatTanggalPanjang(iso: string): string {
  const tanggal = new Date(`${iso}T00:00:00`);
  return Number.isNaN(tanggal.getTime())
    ? iso
    : formatterTanggalPanjang.format(tanggal);
}

/** Ambil hanya pekerjaan milik mekanik yang dipilih, tanpa menggabungkan mekanik lain. */
export function filterPekerjaanMekanik(
  jadwal: JadwalPembukuan[],
  namaMekanik: string | null,
): JadwalPembukuan[] {
  const namaNormal = namaMekanik?.trim().toLocaleLowerCase("id-ID");
  if (!namaNormal) return [];

  return jadwal.filter(
    (item) =>
      item.namaMekanik.trim().toLocaleLowerCase("id-ID") === namaNormal,
  );
}
