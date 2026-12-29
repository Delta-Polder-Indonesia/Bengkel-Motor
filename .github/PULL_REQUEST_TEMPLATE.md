## Ringkasan perubahan

Jelaskan apa yang diubah dan mengapa, dalam Bahasa Indonesia yang singkat dan jelas.

## Jenis perubahan

- [ ] Fix (memperbaiki bug)
- [ ] Feat (menambah fitur)
- [ ] Refactor / perapihan tanpa mengubah perilaku
- [ ] Dokumentasi

## Cara menguji

Jelaskan cara perubahan ini diuji, misalnya halaman/viewport yang diperiksa, interaksi yang dicoba, dan hasil yang terlihat. Lampirkan tangkapan layar bila berkaitan dengan tampilan (tanpa data pelanggan nyata).

## Checklist

- [ ] `npm run build` berhasil tanpa error TypeScript.
- [ ] Tampilan sudah diperiksa di browser (desktop dan mobile bila menyentuh layout).
- [ ] Tidak ada CSS global baru; style berada di `*.module.css` komponen pemiliknya.
- [ ] Komponen/ikon/data baru sudah didaftarkan di barrel `index.ts` yang sesuai (satu pintu).
- [ ] Tombol ikon yang dibungkus Tooltip tidak memakai atribut `title` bawaan browser.
- [ ] Dokumentasi terdampak sudah diperbarui (README bila perlu).
- [ ] Tidak ada secret, data nyata, `node_modules/`, atau `dist/` yang ikut ter-commit.
