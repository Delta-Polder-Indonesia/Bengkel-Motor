import { useState, type FormEvent } from "react";
import styles from "./LoginPanel.module.css";

interface LoginPanelProps {
  /** Mengembalikan pesan galat, atau null bila berhasil masuk. */
  onMasuk: (username: string, sandi: string) => Promise<string | null>;
  /** Keterangan mode data yang sedang aktif. */
  keterangan?: string;
}

/**
 * Layar masuk mode server.
 *
 * Hanya tampil saat `VITE_MODE_DATA=server`; mode lokal tetap langsung membuka
 * halaman Beranda seperti Tahap 1-8. Tidak ada penyimpanan sandi di browser:
 * server mengirim cookie sesi `httpOnly`.
 */
export function LoginPanel({ onMasuk, keterangan }: LoginPanelProps) {
  const [username, setUsername] = useState("");
  const [sandi, setSandi] = useState("");
  const [pesan, setPesan] = useState("");
  const [memproses, setMemproses] = useState(false);

  const kirim = async (peristiwa: FormEvent<HTMLFormElement>) => {
    peristiwa.preventDefault();
    if (memproses) return;
    if (!username.trim() || !sandi) {
      setPesan("Nama pengguna dan sandi wajib diisi.");
      return;
    }
    setMemproses(true);
    setPesan("");
    const galat = await onMasuk(username.trim(), sandi);
    setMemproses(false);
    if (galat) {
      setPesan(galat);
      return;
    }
    setSandi("");
  };

  return (
    <div className={styles.layar}>
      <form className={styles.kartu} onSubmit={kirim} aria-label="Masuk aplikasi">
        <div className={styles.merek}>BENGKEL MOTOR</div>
        <div className={styles.judul}>Masuk ke Panel Bengkel</div>
        {keterangan ? <p className={styles.keterangan}>{keterangan}</p> : null}

        <label className={styles.isian}>
          <span>Nama Pengguna</span>
          <input
            className={styles.kolom}
            value={username}
            onChange={(peristiwa) => setUsername(peristiwa.target.value)}
            autoComplete="username"
            autoFocus
          />
        </label>

        <label className={styles.isian}>
          <span>Sandi</span>
          <input
            className={styles.kolom}
            type="password"
            value={sandi}
            onChange={(peristiwa) => setSandi(peristiwa.target.value)}
            autoComplete="current-password"
          />
        </label>

        {pesan ? (
          <p className={styles.galat} role="alert">
            {pesan}
          </p>
        ) : null}

        <button type="submit" className={styles.tombol} disabled={memproses}>
          {memproses ? "Memeriksa..." : "Masuk"}
        </button>

        <p className={styles.catatan}>
          Sesi disimpan sebagai cookie httpOnly di server. Hubungi admin bila
          belum punya akun.
        </p>
      </form>
    </div>
  );
}
