# 소리RUSH (Sori Rush)

[Bahasa Indonesia](#bahasa-indonesia) | [English](#english)

<p>
  <img src="docs/screenshots/menu.webp" width="160" alt="Menu">
  <img src="docs/screenshots/neon.webp" width="160" alt="Neon Malam">
  <img src="docs/screenshots/sakura.webp" width="160" alt="Sakura">
  <img src="docs/screenshots/siber.webp" width="160" alt="Kota Siber">
  <img src="docs/screenshots/galaksi.webp" width="160" alt="Galaksi">
</p>

## Bahasa Indonesia

소리RUSH adalah game ritme untuk Android. Not turun di empat jalur A, W, S, dan D, lalu kamu ketuk tepat saat not sampai di tombol. "Sori" (소리) artinya suara dalam bahasa Korea.

Kamu bisa main dengan lagu sendiri. Pilih file lagu atau video dari HP, lalu game menyusun not dari nada lagu itu. Semua proses ini jalan di HP, tidak ada yang diunggah ke server. Kalau hasilnya kurang pas, not bisa diubah di editor.

### Isi game

- 13 tema, dari Neon Malam sampai tiga tema legendaris dengan latar 3D: Naga Emas, Kota Siber, dan Galaksi.
- FEVER (poin ×2) dan OVERDRIVE (poin ×1,5 dan kebal miss) saat combo tinggi.
- Not tahan dan bonus Perfect Release.
- 18 item bantuan, misalnya Perisai Combo, Nyawa Kedua, dan Bom Not.
- Lima minigame: Ingat Nada, Tebak Lagu, Ketuk Tempo, Survival, dan Jam Bebas.
- Toko dan koin untuk membuka tema serta item.
- Pengaturan kualitas grafis, batas FPS, dan laporan Diagnosa untuk mengecek kelancaran di HP kamu.

### Pasang

1. Buka halaman [Releases](../../releases) dan unduh `SoriRush.apk` dari versi terbaru.
2. Buka file itu di HP. Kalau Android menolak, izinkan pemasangan dari sumber ini.

Butuh Android 7.0 atau lebih baru.

### Build sendiri

Proyek ini memakai Gradle 8.9 dan JDK 17.

```
gradle assembleRelease
```

Tanpa kunci tanda tangan, hasilnya APK yang belum ditandatangani. Versi rilis dibuat lewat workflow **Release** di tab Actions.

### Lisensi

Hak cipta dilindungi. Kode dan aset boleh dilihat, tapi tidak boleh disalin atau dipakai ulang tanpa izin. Lihat [LICENSE](LICENSE). Komponen pihak ketiga (three.js, Basic Pitch, dan font) memakai lisensinya masing-masing, tercantum di [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

## English

소리RUSH is a rhythm game for Android. Notes fall down four lanes, A, W, S, and D, and you tap each one as it reaches its button. "Sori" (소리) means sound in Korean.

You can play your own music. Pick an audio or video file on your phone and the game builds a chart from the song's pitch. All of this runs on the phone and nothing is uploaded. If a chart feels off, you can fix it in the editor.

### What's in it

- 13 themes, from Neon Malam up to three legendary themes with 3D backgrounds: Naga Emas, Kota Siber, and Galaksi.
- FEVER (×2 points) and OVERDRIVE (×1.5 points, misses don't count) on long combos.
- Hold notes with a Perfect Release bonus.
- 18 power-up items, such as Perisai Combo (combo shield), Nyawa Kedua (extra life), and Bom Not (note bomb).
- Five minigames: Ingat Nada, Tebak Lagu, Ketuk Tempo, Survival, and Jam Bebas.
- A shop where coins unlock themes and items.
- Graphics quality and FPS limit settings, plus a Diagnostics report that shows how smoothly the game runs on your phone.

The game's interface is in Indonesian.

### Install

1. Go to [Releases](../../releases) and download `SoriRush.apk` from the latest version.
2. Open the file on your phone. If Android blocks it, allow installs from that source.

Requires Android 7.0 or newer.

### Building

The project uses Gradle 8.9 and JDK 17.

```
gradle assembleRelease
```

Without a signing key the build produces an unsigned APK. Signed releases are built by the **Release** workflow in the Actions tab.

### License

All rights reserved. You may read the code and assets, but you may not copy or reuse them without permission. See [LICENSE](LICENSE). Third-party components (three.js, Basic Pitch, and the fonts) keep their own licenses, listed in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
