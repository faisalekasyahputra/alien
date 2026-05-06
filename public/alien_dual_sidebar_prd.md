# PRD: Dual Control Panel Architecture (Project: Alien)

> **Tujuan:** Mengimplementasikan sistem sidebar ganda (kiri dan kanan) untuk mengontrol karakter utama (Alien) dan objek dinamis (misal: UFO / Aksesoris) secara terpisah dan independen, tanpa menyebabkan tumpang tindih pencahayaan maupun event listener UI.

---

## 1. Arsitektur Inti (Core Architecture)
Sistem ini membutuhkan pemisahan pada 3 lapisan utama:
1. **Lapisan Visual 3D (Three.js)**: Membutuhkan pola **Multi-Scene** agar lampu untuk Alien tidak mempengaruhi objek dinamis.
2. **Lapisan UI (React JSX)**: Dua elemen DOM terpisah yang berada di ujung layar yang berlawanan.
3. **Lapisan Binder (Vanilla JS)**: Dua modul JS berbeda yang memetakan elemen DOM ke objek Three.js yang tepat menggunakan ID unik.

---

## 2. Struktur UI (React - `app/ViewerUI.js`)

Kita akan membuat dua sidebar dengan `<details>` accordion.

### Sidebar Kiri: Kontrol Alien Utama (`#alien-panel`)
- **Posisi CSS:** `left: 0`, `bottom: 0`
- **Prefix ID:** `alien-` (contoh: `alien-pos-x`, `alien-light-int`)
- **Fokus Kontrol:** Posisi model GLB, Rotasi, Skala Uniform, dan Ambient/Directional Light untuk *Main Scene*.

### Sidebar Kanan: Kontrol Objek Dinamis (`#ufo-panel`)
- **Posisi CSS:** `right: 0`, `bottom: 0`
- **Prefix ID:** `ufo-` (contoh: `ufo-scale`, `ufo-color`, `ufo-light-int`)
- **Fokus Kontrol:** Posisi, skala, bentuk mesh prosedural, dan lampu spesifik untuk *Second Scene*.

> [!TIP]
> Berikan tombol *close/hide* pada masing-masing panel dan sebuah tombol "Dock" di bagian bawah layar untuk memunculkan ulang panel yang ditutup.

---

## 3. Pemisahan Logika Binder (Vanilla JS)

Jangan gunakan satu file GUI raksasa. Buat 2 file terpisah di direktori `public/js/`.

### A. `public/js/alienPanel.js`
Berisi fungsi `initAlienPanel(model, lights, settings)`.
Di dalamnya, gunakan helper `bindRange` dan `bindColor` untuk mengikat ID berawalan `alien-` langsung ke objek `model` dan `lights` dari main scene.

```javascript
// Contoh di alienPanel.js
bindRange("alien-pos-x", "alien-pos-x-val", (v) => { model.position.x = v; });
bindColor("alien-ambient-color", (hex) => { lights.ambientLight.color.set(hex); });
```

### B. `public/js/ufoPanel.js`
Berisi fungsi `initUfoPanel(ufoGroup, ufoLights, shapeControls)`.
Di dalamnya, ikat ID berawalan `ufo-` ke objek grup dinamismu atau properti materialnya.

```javascript
// Contoh di ufoPanel.js
bindRange("ufo-scale", "ufo-scale-val", (v) => { ufoGroup.scale.set(v, v, v); });
bindColor("ufo-glow-color", (hex) => { ufoLights.pointLight.color.set(hex); });
```

---

## 4. Persistensi State (LocalStorage)

Agar saat halaman di-refresh settingan pengguna tidak hilang, setiap helper `bindRange` / `bindColor` harus menyimpan nilainya ke browser menggunakan **Prefixed Keys**.

**Format Key yang Wajib Digunakan:**
- `v1_alien_saved_{inputId}`
- Contoh: `v1_alien_saved_alien-pos-x`

> [!IMPORTANT]
> **Versioning (`v1_`) sangat penting.** Jika di masa depan kamu mengubah skala standar Alien dari `5.0` menjadi `2.0`, kamu tinggal mengganti nama key menjadi `v2_alien_saved_`. Ini akan mereset cache lama pengguna secara otomatis tanpa membuat model 3D menjadi rusak / raksasa.

---

## 5. Integrasi Three.js Engine (`public/js/main.js`)

Inisialisasi kedua panel tersebut harus dilakukan secara paralel **hanya setelah** model GLTF karakter utama selesai di-load.

**Alur Inisialisasi:**
1. Setup Main Scene & Lights (Untuk Alien).
2. Setup Second Scene & Lights (Untuk UFO / Aksesoris).
3. Load Alien GLTF.
4. Di dalam *success callback* dari GLTFLoader:
   - Masukkan model ke Main Scene.
   - Panggil `initAlienPanel(alienModel, mainLights)`.
   - Panggil `initUfoPanel(ufoGroup, secondSceneLights)`.

```javascript
// Di public/js/main.js
loader.load("assets/alien_model.glb", function (gltf) {
    const alienModel = gltf.scene;
    scene.add(alienModel);

    // INISIALISASI TERPISAH
    initAlienPanel(alienModel, { ambientLight, directionalLight });
    initUfoPanel(ufoObject, { ufoAmbientLight, ufoPointLight });
});
```

---

## 6. Action Item & Checklist Migrasi

- [ ] **Langkah 1**: Refactor `ViewerUI.js` di project Alien untuk menambahkan dua blok `<div id="alien-panel">` dan `<div id="ufo-panel">`.
- [ ] **Langkah 2**: Tambahkan CSS styling dasar agar satu menempel di `.clay-card-left` dan lainnya di `.clay-card-right`.
- [ ] **Langkah 3**: Salin pola `bindRange` dan `bindColor` dari project Dickbutt.
- [ ] **Langkah 4**: Buat file `alienPanel.js` dan petakan ke input UI alien.
- [ ] **Langkah 5**: Buat file `ufoPanel.js` dan petakan ke input UI objek dinamis.
- [ ] **Langkah 6**: Di `main.js`, hapus sistem `lil-gui` lama dan panggil fungsi inisialisasi panel baru ini di dalam fungsi loader GLTF.
- [ ] **Langkah 7**: Coba geser slider warna lampu Alien, pastikan UFO tidak ikut berubah warnanya.
