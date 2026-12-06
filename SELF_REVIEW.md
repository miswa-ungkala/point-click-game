# SELF_REVIEW — Hunter Point & Click (rebuild, 7 Des 2026 ~03:25 WIB)

Bounty: point-and-click game $100, slug `best-point-and-click-game-20261206-2000`.
Rebuild of v1 in a fresh session that started after the 03:00 WIB opening.

## Yang kuat
- Baca skill + RULES.txt + requirements SEBELUM coding; deliverables
  `bundle` (bukan `recording_ids`) jadi tidak ada jebakan recording.
- Semua file ditulis ulang dengan write/edit tools di sesi ini (bukan cp);
  hanya vendor/makefun-game.ts yang disalin dari kit tanpa diubah.
- Uji sungguhan: 53/53 logic test Node + playthrough penuh di Chrome asli
  via CDP (klik mouse beneran sampai end screen) + hover/keyboard check.
- Dua bug ketemu lewat uji: (1) viewport headless 1280x639 bikin semua klik
  bawah meleset — ketahuan karena 10 check gagal berurutan setelah fox talk,
  diperbaiki di harness dengan device metrics override; (2) "z z" kucing
  menabrak footer title screen — ketahuan karena MELIHAT screenshot,
  diperbaiki, re-shot. Keduanya re-uji sampai bersih.
- Deterministik terbukti: 2 run main.ts byte-identik; 1-play/3-wind
  byte-identik antar re-take.

## Yang lemah / nyaris salah
- Run CDP pertama gagal 10 check sebelum sadar viewport headless bukan
  1280x720 — pelajaran: verifikasi geometri viewport SEBELUM klik pertama,
  jangan asumsi `--window-size` = viewport.
- Tes logika pertama gagal 1 check karena ekspresi ternary di tesnya sendiri
  (precedence), bukan di game — pelajaran: tes yang gagal pertama dicek
  dulu tesnya, baru gamenya.

## Gap yang tidak sempat ditutup
- `check` kit belum dijalankan (butuh repo + bundle — urusan Bos).
- Tidak ada uji dari sudut juri pairwise melawan entri lain (field masih
  0 entri saat dibangun — tidak ada pembanding). Penilaian jujur ada di
  laporan ke Bos.
- Suara (WebAudio synth) belum pernah didengar telinga manusia — hanya
  diverifikasi tidak error di Chrome headless. Bukan penentu juri
  (juri hanya lihat screenshot + outline source).
