/**
 * Tabel servis per mekanik untuk halaman Pembukuan.
 *
 * Satu mekanik punya satu tabel sendiri; data tidak pernah digabung dalam
 * satu tabel lintas mekanik. Tabel diindeks lewat `mekanikId` (kode MK-xx)
 * dan nama mekanik yang tercatat pada nota, sehingga mekanik yang sudah
 * dihapus dari master tetap punya tabel berisi riwayat lamanya.
 *
 * Tabel menampilkan pekerjaan satu hari (tanggal yang sedang dibuka di
 * Pembukuan) dan menutupnya dengan baris "Jumlah total" berisi penjumlahan
 * Biaya Jasa hari itu untuk mekanik tersebut.
 *
 * Baris tabel diturunkan dari nota Kasir yang sudah LUNAS, bukan dari
 * simpanan baru. Karena itu pencatatan berjalan otomatis begitu BAYAR
 * berhasil dan idempoten per nomor nota: satu nota hanya mungkin menjadi
 * satu baris pada satu tabel mekanik. Tanggal dan jam selesai diambil dari
 * waktu nota, sparepart dari barang yang dibekukan di nota, dan biaya jasa
 * dari nominal jasa servis nota. Bengkel ini bebas pajak dan tanpa diskon,
 * jadi tidak ada kolom pajak maupun potongan.
 *
 * Semua fungsi di sini murni: menerima daftar yang ada dan mengembalikan
 * daftar baru tanpa menyentuh localStorage.
 */
import { TANPA_SERVIS } from "./kasir";
import type { AbsensiShift, MekanikBengkel } from "./mekanik";
import { jamLokal, type NotaKasir } from "./notaKasir";

/** Header tabel servis tiap mekanik; urutan dan label tidak boleh diubah. */
export const KOLOM_SERVIS_MEKANIK = [
  { label: "No.", lebar: "56px" },
  { label: "Tanggal", lebar: "110px" },
  { label: "Jam Selesai", lebar: "110px" },
  { label: "Sparepart Terpakai", lebar: "260px" },
  { label: "Biaya Jasa", lebar: "130px" },
] as const;

/** Satu baris servis milik seorang mekanik. */
export interface BarisServisMekanik {
  /** Kunci idempoten: nomor nota, jadi satu nota tidak pernah dua baris. */
  id: string;
  nomorNota: string;
  /** Tanggal nota bentuk YYYY-MM-DD. */
  tanggal: string;
  /** Jam selesai bentuk HH:MM, diambil dari waktu BAYAR. */
  jamSelesai: string;
  /** Waktu ISO agar urutan baris stabil. */
  waktu: string;
  /** Ringkasan sparepart yang terpakai, atau "-" bila tanpa barang. */
  sparepart: string;
  /** Biaya jasa servis nota dalam rupiah (bebas pajak, tanpa diskon). */
  biayaJasa: number;
  /** Kode mekanik pemilik baris; kosong bila tidak ada di master. */
  mekanikId: string;
  /** Nama mekanik persis seperti yang tercatat pada nota. */
  namaMekanik: string;
  /** Baris contoh tampilan, bukan nota nyata; lihat `demoPembukuan.ts`. */
  demo?: boolean;
}

/** Tabel servis satu mekanik beserta totalnya. */
export interface TabelServisMekanik {
  /** Kode mekanik; kosong bila mekanik sudah tidak ada di master. */
  mekanikId: string;
  namaMekanik: string;
  /** Baris terbaru lebih dulu. */
  baris: BarisServisMekanik[];
  totalBiayaJasa: number;
}

/** Satu nama mekanik yang hadir pada tanggal tertentu. */
export interface KehadiranRingkas {
  mekanikId: string;
  nama: string;
  shift: string;
  /** Status kehadiran pada absensi, mis. Hadir atau Izin. */
  status: string;
}

/** Ringkasan sparepart terpakai dari isi nota, mis. "Oli Shell x2, Busi x1". */
export function sparepartDariNota(nota: NotaKasir): string {
  const daftar = nota.items
    .filter((item) => item.qty > 0)
    .map((item) => `${item.nama} x${item.qty}`);
  return daftar.length === 0 ? "-" : daftar.join(", ");
}

/**
 * Baris servis mekanik dari satu nota. Mengembalikan null bila nota tidak
 * punya mekanik (mis. penjualan barang dengan "Tanpa Servis") atau tidak
 * punya isi sama sekali, sehingga tidak ada tabel kosong yang dibuat.
 */
export function barisServisDariNota(
  nota: NotaKasir,
  mekanikId = "",
): BarisServisMekanik | null {
  const nama = nota.mekanik.trim();
  if (!nama || nama === TANPA_SERVIS) return null;
  if (nota.items.length === 0 && nota.jasaServis <= 0) return null;

  return {
    id: nota.nomor,
    nomorNota: nota.nomor,
    tanggal: nota.tanggal,
    jamSelesai: jamLokal(nota.waktu),
    waktu: nota.waktu,
    sparepart: sparepartDariNota(nota),
    biayaJasa: Math.max(0, Math.round(nota.jasaServis)),
    mekanikId,
    namaMekanik: nama,
  };
}

/** Kode mekanik dari namanya; kosong bila nama tidak ada di master. */
export function mekanikIdDariNama(
  mekanik: MekanikBengkel[],
  nama: string,
): string {
  const dicari = nama.trim().toLocaleLowerCase("id-ID");
  const cocok = mekanik.find(
    (item) => item.nama.trim().toLocaleLowerCase("id-ID") === dicari,
  );
  return cocok?.id ?? "";
}

/** Kunci pembanding nama mekanik tanpa beda huruf besar/kecil. */
function kunciNama(nama: string): string {
  return nama.trim().toLocaleLowerCase("id-ID");
}

/** Urutan mekanik di master; nama yang tidak ada diletakkan paling akhir. */
function urutanMekanik(mekanik: MekanikBengkel[]): Map<string, number> {
  return new Map(
    mekanik.map((item, indeks) => [
      item.nama.trim().toLocaleLowerCase("id-ID"),
      indeks,
    ]),
  );
}

/**
 * Kumpulan tabel servis, satu tabel per mekanik. Nota tanpa mekanik
 * dilewati; nota dengan nomor sama tidak pernah menghasilkan baris kedua.
 * `tanggal` opsional membatasi isi tabel dan totalnya pada satu hari.
 */
export function tabelServisPerMekanik(
  nota: NotaKasir[],
  mekanik: MekanikBengkel[] = [],
  tanggal?: string,
): TabelServisMekanik[] {
  const urutan = urutanMekanik(mekanik);
  const peta = new Map<string, TabelServisMekanik>();

  for (const catatan of nota) {
    if (tanggal && catatan.tanggal !== tanggal) continue;
    const baris = barisServisDariNota(
      catatan,
      mekanikIdDariNama(mekanik, catatan.mekanik),
    );
    if (!baris) continue;

    const kunci = baris.namaMekanik.toLocaleLowerCase("id-ID");
    const tabel = peta.get(kunci) ?? {
      mekanikId: baris.mekanikId,
      namaMekanik: baris.namaMekanik,
      baris: [],
      totalBiayaJasa: 0,
    };
    if (!tabel.mekanikId && baris.mekanikId) tabel.mekanikId = baris.mekanikId;
    if (!tabel.baris.some((item) => item.id === baris.id)) {
      tabel.baris.push(baris);
    }
    peta.set(kunci, tabel);
  }

  const daftar = [...peta.values()].map((tabel) => {
    const baris = [...tabel.baris].sort((a, b) =>
      b.waktu.localeCompare(a.waktu),
    );
    return {
      posisi:
        urutan.get(tabel.namaMekanik.toLocaleLowerCase("id-ID")) ??
        Number.MAX_SAFE_INTEGER,
      tabel: {
        ...tabel,
        baris,
        totalBiayaJasa: baris.reduce(
          (total, item) => total + item.biayaJasa,
          0,
        ),
      },
    };
  });

  return daftar
    .sort(
      (a, b) =>
        a.posisi - b.posisi ||
        a.tabel.namaMekanik.localeCompare(b.tabel.namaMekanik, "id-ID"),
    )
    .map((item) => item.tabel);
}

/** Absensi pada satu tanggal, terurut sesuai urutan master mekanik. */
export function kehadiranHariIni(
  absensi: AbsensiShift[],
  mekanik: MekanikBengkel[],
  tanggal: string,
): KehadiranRingkas[] {
  const urutan = urutanMekanik(mekanik);
  const daftar = absensi
    .filter((item) => item.tanggal === tanggal)
    .map((item) => {
      const cocok = mekanik.find((baris) => baris.id === item.mekanikId);
      const nama = cocok?.nama ?? item.mekanikId;
      return {
        posisi:
          urutan.get(nama.toLocaleLowerCase("id-ID")) ??
          Number.MAX_SAFE_INTEGER,
        kehadiran: {
          mekanikId: item.mekanikId,
          nama,
          shift: item.shift,
          status: item.status,
        },
      };
    });

  return daftar
    .sort(
      (a, b) =>
        a.posisi - b.posisi ||
        a.kehadiran.nama.localeCompare(b.kehadiran.nama, "id-ID"),
    )
    .map((item) => item.kehadiran);
}

/** Mekanik yang hadir hari ini, hanya yang berstatus Hadir. */
export function mekanikHadirHariIni(
  absensi: AbsensiShift[],
  mekanik: MekanikBengkel[],
  tanggal: string,
): KehadiranRingkas[] {
  return kehadiranHariIni(absensi, mekanik, tanggal).filter(
    (item) => item.status === "Hadir",
  );
}

/**
 * Nama mekanik untuk dropdown Nama Mekanik di footer Kasir: hanya mekanik
 * aktif yang sudah absen (Hadir) pada tanggal hari ini, tanpa duplikat.
 */
export function namaMekanikHadir(
  absensi: AbsensiShift[],
  mekanik: MekanikBengkel[],
  tanggal: string,
): string[] {
  const hadir = new Set(
    mekanikHadirHariIni(absensi, mekanik, tanggal).map((item) => item.mekanikId),
  );
  return mekanik
    .filter((item) => item.status === "Aktif" && hadir.has(item.id))
    .map((item) => item.nama);
}

/**
 * Susunan tabel untuk panel Pembukuan pada satu tanggal: tabel servis tiap
 * mekanik berisi pekerjaan hari itu, ditambah tabel kosong bagi mekanik yang
 * sudah absen hari ini tetapi belum punya servis. Tidak ada tabel gabungan
 * lintas mekanik, dan tiap tabel menutup dengan baris "Jumlah total" harian.
 *
 * `demo` diisi baris contoh dari `demoPembukuan.ts`. Baris contoh hanya
 * dipakai untuk mekanik yang belum punya baris nyata pada tanggal itu dan
 * tidak pernah ditulis ke simpanan mana pun.
 */
export function susunTabelServis(
  nota: NotaKasir[],
  mekanik: MekanikBengkel[],
  absensi: AbsensiShift[],
  tanggal: string,
  demo: BarisServisMekanik[] = [],
): TabelServisMekanik[] {
  const urutan = urutanMekanik(mekanik);
  const tabel = tabelServisPerMekanik(nota, mekanik, tanggal);
  const peta = new Map<string, TabelServisMekanik>(
    tabel.map((item) => [kunciNama(item.namaMekanik), item]),
  );

  // Baris demo hanya mengisi mekanik yang belum punya baris nyata hari itu,
  // sehingga total pekerjaan nyata tidak pernah bertambah karena data contoh.
  const demoPerMekanik = new Map<string, BarisServisMekanik[]>();
  for (const baris of demo) {
    if (baris.tanggal !== tanggal) continue;
    const kunci = kunciNama(baris.namaMekanik);
    const daftar = demoPerMekanik.get(kunci) ?? [];
    daftar.push(baris);
    demoPerMekanik.set(kunci, daftar);
  }
  for (const [kunci, daftar] of demoPerMekanik) {
    const tabelAda = peta.get(kunci);
    if (tabelAda) {
      if (tabelAda.baris.length > 0) continue;
      peta.set(kunci, { ...tabelAda, baris: daftar });
      continue;
    }
    const contoh = daftar[0];
    peta.set(kunci, {
      mekanikId:
        contoh.mekanikId || mekanikIdDariNama(mekanik, contoh.namaMekanik),
      namaMekanik: contoh.namaMekanik,
      baris: daftar,
      totalBiayaJasa: 0,
    });
  }

  const sudahAda = new Set(peta.keys());

  const kosong = mekanikHadirHariIni(absensi, mekanik, tanggal)
    .filter((item) => !sudahAda.has(kunciNama(item.nama)))
    .map<TabelServisMekanik>((item) => ({
      mekanikId: item.mekanikId,
      namaMekanik: item.nama,
      baris: [],
      totalBiayaJasa: 0,
    }));

  return [...peta.values(), ...kosong]
    .map((item) => {
      // Baris demo masuk tanpa urutan, jadi urutkan ulang dan hitung total
      // harian dari baris yang benar-benar tampil di tabel.
      const baris = [...item.baris].sort((a, b) =>
        b.waktu.localeCompare(a.waktu),
      );
      return {
        posisi:
          urutan.get(item.namaMekanik.toLocaleLowerCase("id-ID")) ??
          Number.MAX_SAFE_INTEGER,
        tabel: {
          ...item,
          baris,
          totalBiayaJasa: baris.reduce(
            (total, satu) => total + satu.biayaJasa,
            0,
          ),
        },
      };
    })
    .sort(
      (a, b) =>
        a.posisi - b.posisi ||
        a.tabel.namaMekanik.localeCompare(b.tabel.namaMekanik, "id-ID"),
    )
    .map((item) => item.tabel);
}
