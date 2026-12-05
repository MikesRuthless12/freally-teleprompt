# Freally Teleprompt — Bahasa Indonesia (Indonesian).
#
# Translated from en.ftl: same keys, same order. `npm run i18n:lint` fails the
# build on any drift. Placeables and the literal " -- " token are app syntax and
# must survive translation untouched.

## App shell
app-name = Freally Teleprompt
toolbar-library = Naskah
toolbar-import = Impor
toolbar-find = Cari
toolbar-shortcuts = Pintasan
toolbar-projector = Buka proyektor
toolbar-settings = Pengaturan
toolbar-about = Tentang
toolbar-bug-report = Laporkan masalah
toolbar-updates = Periksa pembaruan

## Window controls (the app draws its own title bar)
window-minimize = Perkecil
window-maximize = Perbesar
window-restore = Pulihkan
window-close = Tutup

## System tray
tray-show = Tampilkan Freally Teleprompt
tray-quit = Keluar

## About
about-version = Versi { $version }
about-tagline = Teleprompter lokal untuk kreator, pembicara, dan penampil. Satu mesin berbasis karakter menjaga pratinjau, proyektor, dan cermin jaringan tetap pada kata yang sama.
about-privacy = Tanpa AI, tanpa akun, tanpa telemetri. Naskah Anda tetap di perangkat Anda.
about-copyright = © 2026 Mike Weaver. Perangkat lunak bebas di bawah AGPL-3.0.
about-website = Situs web
about-source = Kode sumber
about-close = Tutup

## Transport
transport-play = Putar
transport-pause = Jeda
transport-stop = Berhenti
transport-restart = Kembali ke awal
transport-rewind = Mundur
transport-forward = Maju
transport-slower = Lebih lambat
transport-faster = Lebih cepat
transport-seek = Telusuri naskah

## Editor
editor-label = Naskah
editor-dictate = Dikte
editor-dictate-stop = Hentikan dikte
editor-dictate-hint = Tekan rekam untuk mulai dikte
editor-dictate-hint-stop = Tekan berhenti untuk mengakhiri dikte
editor-placeholder = Ketik atau tempel naskah Anda. Gunakan " -- " untuk jeda, atau " --2 " untuk berhenti 2 detik.
editor-caesura-hint = Ketik -- untuk jeda
editor-est-time = Waktu baca { $time }
editor-speed = Kecepatan (karakter per detik)
editor-speed-bpm = Kecepatan (BPM)
editor-bpm-mode = Mode BPM (menyanyi)
editor-read-aloud = Bacakan dengan sintesis ucapan bawaan OS
editor-save-failed = Tidak bisa menyimpan: { $error }

## Script library
library-title = Naskah
library-new = Baru
library-new-placeholder = Beri nama naskah baru
library-empty = Belum ada naskah. Beri nama di atas untuk mulai.
library-open = Buka
library-current = terbuka
library-rename = Ganti nama
library-save-name = Simpan
library-delete = Hapus
library-delete-confirm = Hapus?
library-delete-yes = Ya
library-delete-no = Tidak
library-close = Tutup

## Projector
projector-title = Buka proyektor
projector-display = Layar
projector-windowed = Jendela mengambang (layar ini)
projector-display-option = Layar { $n } — { $w }×{ $h }
projector-primary = (utama)
projector-fill = Penuhi seluruh layar
projector-mirror = Cermin horizontal (untuk kaca beam-splitter)
projector-mirror-hint = Aktifkan hanya jika naskah dibaca lewat kaca prompter, yang membalik gambar.
projector-open = Buka
projector-cancel = Batal
projector-exit-hint = Tekan Esc untuk keluar
projector-window-title = Freally Teleprompt — proyektor

## Prompter surface
teleprompter-empty = Belum ada naskah dimuat. Buka satu dari Naskah, atau mulai mengetik di kiri.

## Settings
settings-title = Pengaturan
settings-search-placeholder = Cari pengaturan…
settings-search-none = Tidak ada pengaturan yang cocok.
settings-changed = Berubah sejak dibuka
settings-ok = OK
settings-cat-general = Umum
settings-cat-editor = Editor
settings-cat-reading = Membaca
settings-cat-appearance = Tampilan
settings-cat-projector = Proyektor
settings-cat-network = Jaringan
settings-language = Bahasa
settings-language-auto = Sama seperti sistem saya
settings-theme = Tema
settings-theme-system = Sama seperti sistem saya
settings-theme-dark = Gelap
settings-theme-light = Terang
settings-window-section = Jendela
settings-minimize-to-tray = Perkecil ke baki sistem
settings-minimize-to-tray-note = Tombol perkecil menyembunyikan jendela alih-alih mengirimnya ke bilah tugas. Klik ikon baki sistem untuk memunculkannya kembali. Ikon hanya ada selama jendela tersembunyi — memulihkannya menghilangkan ikon itu lagi.
settings-autocomplete-section = Pelengkapan otomatis
settings-autocomplete = Sarankan kata saat saya mengetik
settings-autocomplete-note = Teks yang disarankan tampil redup di depan kursor. Tekan Tab untuk menerimanya, atau Esc untuk menutupnya. Saran berasal dari daftar kata di dalam aplikasi — tidak ada yang Anda tulis dikirim ke mana pun.
settings-autocomplete-language = Bahasa saran
settings-autocomplete-language-auto = Sama dengan bahasa aplikasi
settings-lan-off-hint = Cermin mati. Nyalakan lalu tekan Terapkan untuk mendapat tautan dan kode QR.
settings-section-reading = Membaca
settings-speed = Kecepatan baca — { $value } karakter per detik
settings-font-size = Ukuran font — { $value } px
settings-caesura = Jeda bawaan untuk " -- " — { $value } detik
settings-countdown = Hitung mundur sebelum mulai — { $value } detik
settings-section-appearance = Tampilan
settings-font-family = Jenis huruf
settings-font-system = Sistem
settings-font-sans = Tanpa kait
settings-font-serif = Berkait
settings-font-mono = Lebar tetap
settings-font-rounded = Membulat
settings-font-slab = Slab
settings-font-weight = Ketebalan
settings-text-color = Warna teks
settings-line-height = Jarak baris — { $value }
settings-margins = Margin samping — { $value } %
settings-guide = Garis baca — { $value } % dari atas
settings-section-projector = Proyektor
settings-mirror = Cerminkan tampilan proyektor (untuk kaca beam splitter)
settings-section-mirror = Cerminkan ke jaringan saya
settings-lan-enabled = Cerminkan naskah ke perangkat di jaringan saya
settings-lan-all-interfaces = Izinkan perangkat lain, bukan hanya komputer ini
settings-lan-warning = Tautan membawa kunci sekali pakai dan tidak terenkripsi, jadi gunakan hanya di jaringan yang Anda percaya. Cermin bersifat baca-saja dan naskah Anda tidak pernah diunggah ke mana pun.
settings-lan-port = Port
settings-lan-open = Buka di peramban saya
settings-lan-open-hint = Pindai kode, atau buka tautan ini di perangkat mana pun di jaringan yang sama.
settings-lan-failed = Cermin tidak bisa dijalankan: { $error }
mirror-qr-aria = Kode QR untuk tautan cermin
settings-cancel = Batal
settings-apply = Terapkan

## Onboarding tour (FT-50)
tour-step = { $n } dari { $total }
tour-skip = Lewati
tour-back = Kembali
tour-next = Lanjut
tour-done = Mulai menulis
tour-welcome-title = Selamat datang di Freally Teleprompt
tour-welcome-body = Teleprompter yang berjalan sepenuhnya di komputer Anda sendiri. Tanpa akun, tanpa awan, tanpa AI, tanpa langganan. Ini memakan waktu sekitar satu menit — tekan Lewati kapan saja, dan Anda bisa menjalankannya lagi dari pengaturan.
tour-write-title = Tulis naskah Anda
tour-write-body = Ketik atau tempel di sebelah kiri. Buka Naskah untuk menyimpan lebih dari satu; semuanya tersimpan sambil Anda menulis. Dua tanda hubung menandai jeda yang ingin Anda tahan, dan saran samar di depan kursor menyelesaikan kata-kata panjang untuk Anda.
tour-read-title = Atur tempo Anda
tour-read-body = Kecepatan adalah tempo membaca yang sebenarnya — karakter per detik — atau beralihlah ke BPM jika Anda nge-rap atau bernyanyi mengikuti ketukan. Putar, jeda, dan mundur ada di bawah editor, atau klik kata mana pun di pratinjau untuk mulai dari sana. Kata yang menyala selalu berada di garis baca.
tour-show-title = Tunjukkan kepada pembaca
tour-show-body = Proyektor menampilkan naskah di layar kedua, dibalik untuk kaca pemisah sinar jika Anda membacanya lewat kaca, atau dicerminkan ke ponsel di jaringan Anda sendiri. Selebihnya — huruf, warna, margin, bahasa, tema — ada di balik roda gigi pada bilah judul.
settings-tour-section = Langkah awal
settings-tour-replay = Tampilkan tur lagi
settings-tour-replay-note = Menjalankan kembali pengenalan empat langkah tentang editor, kendali tempo, dan proyektor. Pengaturan ditutup lebih dulu agar Anda bisa melihat yang dimaksud.

## First-run agreement
eula-title = Perjanjian Lisensi Pengguna Akhir
eula-version = Versi { $version }
eula-intro = Harap baca perjanjian ini. Anda harus menyetujuinya sebelum memakai Freally Teleprompt.
eula-scroll-hint = Gulir ke akhir untuk melanjutkan.
eula-thanks = Terima kasih telah membaca.
eula-agree = Saya Setuju
eula-decline = Tolak & Keluar

## Problem report
bug-title = Laporkan masalah
bug-intro = Tidak ada yang dikirim secara otomatis. Anda yang memilih cara mengirimnya, dan Anda bisa membaca dulu teks lengkapnya di bawah.
bug-picture-ready = Gambar jendela ini ada di papan klip Anda. Setelah issue atau email terbuka, tekan Ctrl+V (Cmd+V di Mac) di teksnya untuk menambahkannya.
bug-crash-attached = Freally Teleprompt berhenti tiba-tiba pada sesi sebelumnya. Rinciannya dilampirkan di bawah.
bug-what-happened = Apa yang terjadi?
bug-what-happened-placeholder = Apa yang sedang Anda lakukan saat masalah muncul?
bug-preview-label = Persis apa yang akan dikirim
bug-open-github = Buka isu GitHub
bug-compose-gmail = Tulis di Gmail
bug-send-email = Kirim lewat email
bug-copy = Salin laporan
bug-copied = Tersalin
bug-dismiss-crash = Abaikan crash
bug-close = Tutup

## Updates
updates-title = Pembaruan tersedia
updates-available = Freally Teleprompt { $version } sudah tersedia. Anda memakai { $current }.
updates-notes-label = Yang baru
updates-yes = Ya, perbarui sekarang
updates-no = Tidak, nanti saja
updates-installing = Mengunduh dan memasang…
updates-none = Anda memakai versi terbaru.
updates-error = Tidak dapat memeriksa pembaruan.
updates-checking = Memeriksa pembaruan…

## Startup
startup-failed = Freally Teleprompt tidak dapat dijalankan.

## Voice control (FT-31)
settings-cat-voice = Suara
settings-dictation-enabled = Tulis naskah saya dengan berbicara
settings-dictation-note = Tekan tombol rekam di atas naskah dan apa yang Anda ucapkan akan dituliskan ke dalamnya. Pengenalan berjalan di perangkat ini — tanpa akun, tanpa jaringan, dan tidak ada yang Anda ucapkan disimpan ke berkas. Mikrofon terbuka hanya selama merekam. Jika naskah sedang dicerminkan ke perangkat di jaringan Anda, kata-kata hasil dikte sampai ke sana begitu dituliskan — sama seperti apa pun yang Anda ketik.
settings-dictation-unavailable-model = Model suara belum terpasang, jadi dikte tidak dapat berjalan.
settings-dictation-unavailable-build = Dikte tidak tersedia pada versi ini.

## Musical time (FT-N03 / FT-N04)
tempo-bar-beat = Birama { $bar } · { $beat }
tempo-count-in = Hitungan masuk { $count }

## Rehearsal and pace (FT-N01 / FT-N05)
editor-rehearse = Berlatih dan catat waktu baca saya
pace-behind = Melebihi { $time }
pace-ahead = Lebih cepat { $time }
rehearsal-title = Laporan latihan
rehearsal-empty = Belum ada yang diukur. Nyalakan ini, mainkan naskah sampai habis, lalu matikan lagi.
rehearsal-col-section = Bagian
rehearsal-col-planned = Rencana
rehearsal-col-actual = Nyata
rehearsal-col-delta = Selisih
rehearsal-unfinished = belum selesai
rehearsal-suggest = Anda membacanya sekitar { $to } karakter per detik, bukan { $from }.
rehearsal-suggest-apply = Pakai kecepatan itu
rehearsal-close = Tutup

## Timing, calibration and skipped words (FT-N02 / FT-M02)
settings-cat-timing = Pewaktuan
settings-tempo-section = Tempo
settings-metronome = Mainkan klik pada tempo saat ini
settings-metronome-note = Tik lembut pada tiap ketukan saat naskah bergulir, ditekankan pada ketukan pertama birama. Hitung mundur awal menjadi hitungan masuknya. Aplikasi membuat suaranya sendiri — tidak ada yang diunduh.
settings-beats-per-bar = Ketukan per birama
settings-calibration-section = Tempo Anda sendiri
settings-chars-per-beat = { $value } karakter per ketukan
settings-chars-per-beat-note = Sebuah tempo menjadi kecepatan baca lewat satu angka: berapa karakter yang Anda lewati dalam satu ketukan. Ketuk mengikuti tempo yang Anda bawakan, dan angkanya diukur dari kecepatan baca Anda, bukan dikira-kira.
settings-tap-tempo = Ketuk
settings-tap-hint = Ketuk tiga kali atau lebih
settings-tap-bpm = Terketuk: { $bpm } BPM
settings-tap-apply = Pakai tempo ini
settings-tap-reset = Kembali ke bawaan
settings-skip-section = Kata yang tidak Anda bawakan
settings-skip-words = Kata yang dilewati
settings-skip-words-note = Satu per baris. Baris yang hanya berisi salah satunya — Reff, Bait 1, Bridge — sama sekali tidak memakan waktu, sehingga lirik Anda tetap jatuh pada birama yang Anda tuju. Kata yang sama di tengah baris sungguhan hanya melewati dirinya sendiri. Semuanya tetap tampil samar di layar, dan pembacaan lantang tidak pernah mengucapkannya.
settings-skip-words-placeholder = Satu kata per baris

## Document import (FT-M01)
import-title = Impor dokumen
import-choose = Pilih dokumen...
import-hint = Word, RTF, PDF, teks polos, atau Markdown.
import-filter = Dokumen
import-reading = Membaca dokumen...
import-format-txt = teks polos
import-format-markdown = Markdown
import-format-docx = dokumen Word
import-format-rtf = RTF
import-format-pdf = PDF
import-summary = { $format } dibaca: { $chars } karakter dalam { $paragraphs } paragraf.
import-flattened = Tebal, miring, huruf, dan warna disederhanakan menjadi teks polos.
import-truncated = Dokumen lebih panjang daripada batas sebuah naskah dan dipotong.
import-nothing-dropped = Tidak ada lagi yang tertinggal.
import-not-itemised = Isi PDF tidak dapat dirinci - bandingkan teksnya dengan aslinya.
import-drop-encoding = Berkas tidak disimpan sebagai Unicode; dibaca sebagai teks Eropa Barat.
import-drop-images = Gambar yang ditinggalkan: { $count }
import-drop-footnotes = Catatan kaki yang ditinggalkan: { $count }
import-drop-comments = Komentar yang ditinggalkan: { $count }
import-drop-headersFooters = Kepala dan kaki halaman yang ditinggalkan: { $count }
import-drop-linkTargets = Alamat tautan yang ditinggalkan (teksnya tetap): { $count }
import-drop-objects = Objek tertanam yang ditinggalkan: { $count }
import-preview = Teks untuk prompter
import-name = Simpan sebagai
import-confirm = Impor
import-cancel = Batal

## Find and replace (FT-M07)
find-title = Cari dan ganti
find-what = Cari
find-with = Ganti dengan
find-case = Cocokkan huruf besar/kecil
find-whole-word = Hanya kata utuh
find-count = { $at } dari { $total }
find-none = Tidak ada yang cocok
find-replaced = { $count } diganti
find-previous = Sebelumnya
find-next = Berikutnya
find-replace = Ganti
find-replace-all = Ganti semua
find-close = Tutup

## Pintasan, pedal kaki, dan pintasan global (FT-M04 / FT-M13 / FT-M16)
shortcuts-title = Pintasan dan pedal
shortcuts-intro = Klik sebuah penetapan untuk mengubahnya, lalu tekan tombol, remote, atau pedal yang Anda inginkan. Pintasan «Di dalam aplikasi» bekerja selama Freally Teleprompt berada di depan; yang «Di mana saja» bekerja di mana pun Anda berada.
shortcuts-search = Cari perintah dan tombol
shortcuts-command = Perintah
shortcuts-in-app = Di dalam aplikasi
shortcuts-global = Di mana saja
shortcuts-window-only = Hanya di dalam aplikasi
shortcuts-no-matches = Tidak ada perintah yang cocok.
shortcuts-listening = Tekan tombol untuk { $command }, atau Esc untuk membatalkan
shortcuts-listening-short = Tekan sebuah tombol…
shortcuts-rebind = Ubah penetapan untuk { $command }
shortcuts-clear = Hapus penetapan untuk { $command }
shortcuts-conflict = Juga ditetapkan ke { $others }
shortcuts-not-registered = Program lain sedang memakai tombol ini ({ $reason })
shortcuts-wayland = Wayland tidak mengizinkan aplikasi memesan tombol untuk seluruh sistem, sehingga penetapan «Di mana saja» mungkin tidak bekerja pada sesi ini.
shortcuts-reset = Kembalikan ke bawaan
shortcuts-cancel = Batal
shortcuts-apply = Terapkan
cmd-play-pause = Putar / jeda
cmd-stop = Hentikan
cmd-top = Kembali ke awal
cmd-faster = Percepat
cmd-slower = Perlambat
cmd-step-back = Mundur satu langkah
cmd-step-forward = Maju satu langkah
cmd-next-marker = Bagian berikutnya
cmd-prev-marker = Bagian sebelumnya
cmd-find = Cari dan ganti

## Section markers (FT-M05)
marker-list = Lompat ke bagian
marker-previous = Bagian sebelumnya
marker-next = Bagian berikutnya
marker-none-yet = Sebelum penanda pertama

## Script statistics (FT-M03)
stats-counts = { $words } kata, { $chars } karakter
stats-long-line = Baris { $line } sangat panjang ({ $chars } karakter)

# Settings ▸ Accessibility (2026-12-05)
settings-cat-accessibility = Aksesibilitas
settings-color-vision = Penglihatan warna
settings-color-vision-none = Standar
settings-color-vision-red-green = Merah-hijau
settings-color-vision-blue-yellow = Biru-kuning
settings-color-vision-mono = Monokrom
settings-contrast = Kontras
settings-contrast-system = Ikuti sistem
settings-contrast-normal = Normal
settings-contrast-high = Tinggi
settings-motion = Gerakan
settings-motion-system = Ikuti sistem
settings-motion-on = Dikurangi
settings-motion-off = Penuh
settings-text-size = Ukuran teks — { $value } %
settings-accessibility-hint = Warna yang membawa makna diwarnai ulang untuk mode yang Anda pilih; setiap makna juga punya kata atau tanda.
