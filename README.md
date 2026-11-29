# Duel Senja — Game Fighting 2 Pemain

[![make.fun](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/c/best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/lopeprof-design/best-two-player-fighting-game-20261129-1200-bot/rank.svg)](https://make.fun/c/best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/lopeprof-design/best-two-player-fighting-game-20261129-1200-bot/reward.svg)](https://make.fun/c/best-two-player-fighting-game-20261129-1200)

Game fighting 2D orisinal di atas atap kuil saat senja. Dua pendekar — **Raka, Si Kilat Senja** (cepat, jarak dekat) dan **Sari, Penjaga Embun** (kuat, tendangan jauh)** — bertarung best-of-3 ronde dengan health bar, timer 60 detik, KO/timeout, dan layar pemenang.

## Cara main

Buka `game/index.html` lewat server statis apa pun (mis. `node serve.ts` lalu http://localhost:8080). Tanpa network, tanpa aset unduhan: semua gambar digambar prosedural di canvas, semua suara disintesis WebAudio.

- **Pemain 1:** A/D gerak · W lompat · S jongkok/blok · F pukul (jarak dekat) · G tendang (jarak menengah) · H jurus Tebasan Senja (proyektil, cooldown)
- **Pemain 2:** ←/→ gerak · ↑ lompat · ↓ jongkok/blok · , pukul · . tendang · / jurus Gelombang Embun
- **Menu:** klik tombol atau tekan 1 (duel 2 pemain) / 2 (lawan CPU). M bisu, R ulang ronde, Enter kembali ke menu.
- **Mode CPU:** Sari dikendalikan AI sederhana yang mendekat, memblok, dan menyerang sesuai jarak.

## Struktur

- `game/src/config.js` — arena, petarung, jurus, kontrol
- `game/src/fighter.js` — state machine petarung (jalan, lompat, blok, pukul, tendang, jurus, hitstun, KO)
- `game/src/ai.js` — AI lawan CPU
- `game/src/render.js` — arena kuil senja, petarung prosedural, HUD, partikel
- `game/src/audio.js` — synth WebAudio (pukulan, KO, musik pentatonik)
- `game/src/input.js` — keyboard + mouse
- `game/src/shots.js` — adegan screenshot deterministik (`?shot=title|fight|ko|win&seed=7`)
- `game/src/main.js` — loop 60 Hz, ronde, tabrakan, proyektil, menu
- `main.ts` — menyalin `game/` + `screenshots/` ke `/output` dan menulis `dossier.json`
