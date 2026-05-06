# Multi-Scene Architecture — Complete Reference

> [!IMPORTANT]
> Ditulis ulang berdasarkan analisa langsung terhadap **semua 9 file** di `public/js/` dan **4 file** di `app/` + `lib/`.
> Setiap contoh kode diambil dari implementasi aktual, bukan pseudocode.

---

## Daftar Isi

| # | Bagian | Keterangan |
|---|--------|------------|
| 1 | [Arsitektur Dual Scene](#1-arsitektur-dual-scene) | Memisahkan pencahayaan 2 objek |
| 2 | [Render Loop Multi-Pass](#2-render-loop-multi-pass) | Cara merender 2 scene ke 1 canvas |
| 3 | [SyncContainer](#3-sinkronisasi-posisi-antar-scene) | Agar objek scene-2 ikut bergerak |
| 4 | [Dual Control System](#4-dual-control-system-lil-gui--sidebar) | lil-gui (dev) + Sidebar (prod) |
| 5 | [Sidebar Binder Pattern](#5-sidebar-binder-pattern) | Helper bindRange/bindColor/bindCheckbox |
| 6 | [Procedural Mesh Pipeline](#6-procedural-mesh-pipeline) | Membuat geometri secara runtime |
| 7 | [Data-Driven Scaling](#7-data-driven-scaling-pipeline) | API → MC → scale → 3D |
| 8 | [React ↔ Vanilla Bridge](#8-react--vanilla-bridge) | Menghubungkan 2 dunia |
| 9 | [Production Hide Pattern](#9-production-hide-pattern) | Sembunyikan dev tools |
| 10 | [Checklist Project Baru](#10-checklist-penerapan-di-project-baru) | Step-by-step untuk reuse |

---

## 1. Arsitektur Dual Scene

### Masalah
Dua objek 3D dalam satu `THREE.Scene` berbagi pencahayaan. Gelap/terangnya saling mempengaruhi.

### Solusi
Buat **dua scene**, masing-masing dengan lampu sendiri, render berlapis ke **satu canvas** dengan **satu kamera**.

### Implementasi (`scene.js`)

```javascript
// ======== MAIN SCENE (karakter GLB) ========
const scene = new THREE.Scene();
scene.background = null; // Transparan — background dari CSS

const ambientLight = new THREE.AmbientLight(0x140b0b, 1.67);
scene.add(ambientLight);

const directionalLight = new THREE.DirectionalLight(0xffffff, 0.46);
directionalLight.position.set(-20, 18.9, 7.9);
camera.add(directionalLight);  // ← Ditempel ke kamera (headlamp effect)
scene.add(camera);

const fixedLight = new THREE.AmbientLight(0xffffff, 1.34); // "Environment"
scene.add(fixedLight);

// ======== SCENE KEDUA (objek dinamis) ========
const genitalScene = new THREE.Scene();
genitalScene.background = null;

const genitalAmbientLight = new THREE.AmbientLight(0xffffff, 0.54);
genitalScene.add(genitalAmbientLight);

const genitalDirectionalLight = new THREE.DirectionalLight(0xffffff, 0.91);
genitalDirectionalLight.position.set(2.5, 3.1, 3.6);
genitalScene.add(genitalDirectionalLight);

const genitalPointLight = new THREE.PointLight(0xffffff, 1.29, 10);
genitalPointLight.position.set(0, 2, 2);
genitalScene.add(genitalPointLight);
```

> [!NOTE]
> **3 tipe lampu di scene kedua:** Ambient (fill), Directional (key), Point (rim).
> Scene utama hanya pakai 2 tipe: Ambient + Directional.
> Point light di scene kedua memberikan ekstra kontrol *depth* yang independen.

### Return Pattern
`setupScene()` mengembalikan **semua referensi** agar modul lain bisa mengakses:

```javascript
return {
    scene, genitalScene, camera, renderer, controls,
    ambientLight, directionalLight, fixedLight,
    genitalAmbientLight, genitalDirectionalLight, genitalPointLight,
    ground, gridHelper, groundMaterial,
};
```

---

## 2. Render Loop Multi-Pass

### Pola yang BENAR (dari `main.js` baris 316-325)

```javascript
function animate() {
    requestAnimationFrame(animate);
    controls.update();

    // Pass 1: Render scene utama — autoClear=true menghapus canvas
    renderer.autoClear = true;
    renderer.render(scene, camera);

    // Pass 2: Render scene kedua — autoClear=false MENUMPUK di atas
    renderer.autoClear = false;
    renderer.render(genitalScene, camera);
    renderer.autoClear = true;  // Reset untuk frame berikutnya
}
```

> [!WARNING]
> **Jangan lupa reset** `autoClear = true` di akhir! Tanpa reset, frame berikutnya akan
> menumpuk tanpa dihapus → efek "ghosting".

### Kapan Pakai `clearDepth()`?
| Skenario | Gunakan `clearDepth()`? |
|----------|----------------------|
| Objek scene-2 harus "menempel" ke karakter (occluded natural) | ❌ Tidak |
| Objek scene-2 harus SELALU terlihat di depan (UI overlay, particles) | ✅ Ya |

Implementasi ini **TIDAK** menggunakan `clearDepth()` — objek dinamis terhalang secara natural oleh geometri karakter, memberikan efek "tertanam".

---

## 3. Sinkronisasi Posisi Antar Scene

### Masalah
Objek di scene kedua tidak ikut bergerak saat model utama dirotasi, karena bukan child-nya.

### Solusi: `genitalSyncContainer` (`main.js` baris 50-72, 261-270)

```javascript
// === SETUP ===
const genitalSyncContainer = new THREE.Group();
genitalSyncContainer.add(genital);       // Objek dinamis → child
genitalScene.add(genitalSyncContainer);  // Group → scene kedua

// === SETIAP FRAME (di animate loop) ===
if (loadedModel) {
    loadedModel.updateWorldMatrix(true, false);
    genitalSyncContainer.matrix.copy(loadedModel.matrixWorld);
    genitalSyncContainer.matrix.decompose(
        genitalSyncContainer.position,
        genitalSyncContainer.quaternion,
        genitalSyncContainer.scale,
    );
}
```

> [!TIP]
> **Mengapa `decompose()`?**
> Three.js menggunakan `position`, `quaternion`, `scale` sebagai sumber kebenaran rendering.
> `matrix.copy()` hanya menyalin data mentah. `decompose()` mengekstrak ketiga komponen
> agar Three.js bisa memakainya. **Tanpa ini, perubahan tidak terlihat di layar.**

---

## 4. Dual Control System (lil-gui + Sidebar)

### Fakta yang TIDAK didokumentasikan sebelumnya

Project ini sebenarnya punya **DUA** sistem kontrol yang berjalan paralel:

```
┌─────────────────────────────────────────────────────────┐
│  lil-gui (ui.js)              ← DEVELOPMENT TOOL        │
│  ├── Hidden by default: gui.hide() di baris 427          │
│  ├── Diakses via keyboard shortcut (H key)               │
│  └── Menyimpan glansControls sebagai gui.glansControls   │
├─────────────────────────────────────────────────────────┤
│  React Sidebar (ViewerUI.js)  ← PRODUCTION UI            │
│  ├── glbPanel.js: Model position, rotation, lighting     │
│  ├── dickPanel.js: Objek dinamis controls                 │
│  └── Bind ke DOM ID yang sama (input elements)            │
└─────────────────────────────────────────────────────────┘
```

### Mengapa dua?
- **lil-gui** (`ui.js`): Dipakai saat development awal untuk rapid prototyping. Berisi SEMUA kontrol termasuk glans shape parameters yang sangat detail (20+ slider). Dipanggil `gui.hide()` saat selesai.
- **React Sidebar** (`glbPanel.js` + `dickPanel.js`): Versi "production" yang dipoles secara visual dan menggunakan pola `bindRange` untuk persistensi `localStorage`.

### Gotcha: `gui.glansControls`
Object `glansControls` didefinisikan di `ui.js` dan di-attach ke `gui`:
```javascript
gui.glansControls = glansControls;  // ui.js baris 303
```
Lalu digunakan oleh `main.js` saat scaling:
```javascript
startDataUpdates((scale) => {
    const controls = gui && gui.glansControls ? gui.glansControls : null;
    updateArbre(scale, controls);  // glansControls ikut dikirim!
});
```

> [!IMPORTANT]
> **Ini berarti:** Walaupun `gui` di-hide, objek `glansControls` tetap hidup dan menjadi
> sumber parameter bentuk untuk `dynamicPart.js`. Jika kamu hapus `ui.js`, kamu HARUS
> menyediakan objek `glansControls` dari sumber lain (misalnya Zustand store).

---

## 5. Sidebar Binder Pattern

### Tiga helper function (`glbPanel.js` / `dickPanel.js`)

```javascript
// === RANGE SLIDER ===
function bindRange(inputId, valId, callback) {
    const input = document.getElementById(inputId);
    const val = document.getElementById(valId);
    if (!input) return;

    // 1. Restore dari localStorage
    const saved = localStorage.getItem(`v3_saved_${inputId}`);
    if (saved !== null) input.value = saved;

    // 2. Aplikasikan nilai awal ke Three.js
    const v = parseFloat(input.value);
    if (val) val.textContent = v.toFixed(2);
    callback(v);

    // 3. Listen perubahan real-time
    input.addEventListener("input", () => {
        const v2 = parseFloat(input.value);
        if (val) val.textContent = v2.toFixed(2);
        localStorage.setItem(`v3_saved_${inputId}`, input.value);
        callback(v2);
    });
}

// === COLOR PICKER ===
function bindColor(inputId, callback) {
    const input = document.getElementById(inputId);
    if (!input) return;
    const saved = localStorage.getItem(`v3_saved_${inputId}`);
    if (saved !== null) input.value = saved;
    callback(input.value);
    input.addEventListener("input", () => {
        localStorage.setItem(`v3_saved_${inputId}`, input.value);
        callback(input.value);
    });
}

// === CHECKBOX ===
function bindCheckbox(inputId, callback) {
    const input = document.getElementById(inputId);
    if (!input) return;
    const saved = localStorage.getItem(`v3_saved_${inputId}`);
    if (saved !== null) input.checked = saved === "true";
    callback(input.checked);
    input.addEventListener("change", () => {
        localStorage.setItem(`v3_saved_${inputId}`, input.checked);
        callback(input.checked);
    });
}
```

### Pemakaian — Satu baris per properti:

```javascript
// Model utama (glbPanel.js)
bindRange("glb-pos-x", "glb-pos-x-val", (v) => { model.position.x = v; });
bindRange("glb-ambient-int", "glb-ambient-int-val", (v) => { ambientLight.intensity = v; });
bindColor("glb-ambient-color", (hex) => { ambientLight.color.set(hex); });

// Objek dinamis (dickPanel.js) — lampu INDEPENDEN
bindRange("dick-ambient-int", "dick-ambient-int-val", (v) => { genitalAmbientLight.intensity = v; });
```

### Inisialisasi: SETELAH model di-load

```javascript
loader.load("assets/model.glb", function(gltf) {
    loadedModel = gltf.scene;
    scene.add(loadedModel);

    // Panel diinisialisasi dengan referensi langsung ke Three.js objects
    initGlbPanel(loadedModel, { ambientLight, directionalLight, fixedLight }, settings, gridHelper);
    initDickPanel(gui, { genitalAmbientLight, genitalDirectionalLight, genitalPointLight });
});
```

---

## 6. Procedural Mesh Pipeline

### Cara objek dinamis dibuat (`dynamicPart.js`)

Objek TIDAK di-load dari file `.glb` — semuanya **dibangun secara prosedural** dari kode:

```
┌──────────────┐     ┌───────────────────┐     ┌────────────────┐
│ baseProfile  │ ──→ │ createLatheGeo()  │ ──→ │ shaft (Mesh)   │
│ (Vector2[])  │     │ + organicNoise    │     │ + skinMaterial  │
└──────────────┘     └───────────────────┘     └────────────────┘

┌──────────────┐     ┌───────────────────┐     ┌────────────────┐
│ glansControls│ ──→ │ createBulletGeo() │ ──→ │ glans (Mesh)   │
│ (20+ params) │     │ + pill shape      │     │ + glansMaterial │
└──────────────┘     └───────────────────┘     └────────────────┘
```

### `updateArbre(scale, glansControls)` — Fungsi utama pembangunan mesh

```javascript
function updateArbre(scale, glansControls = null) {
    const maxScaleForBase = 0.35;
    const thicknessScale = Math.min(scale, maxScaleForBase); // Ketebalan dibatasi
    const tipScale = scale; // Panjang ikut scale penuh

    // 1. Buat shaft dari profil LatheGeometry
    const scaledProfile = baseProfilePoints.map((p) => {
        return new THREE.Vector2(p.x * thicknessScale, p.y * tipScale);
    });
    if (shaft) genital.remove(shaft);
    shaft = new THREE.Mesh(createLatheGeometry(scaledProfile), skinMaterial);
    genital.add(shaft);

    // 2. Buat glans dari BulletGeometry (pill shape)
    if (glans) genital.remove(glans);
    glansGeometry = createBulletGeometry(baseRadius, tipRadius, ...);
    glans = new THREE.Mesh(glansGeometry, glansMaterialCustom);
    glans.name = "penis_tip"; // Tracking untuk auto-zoom kamera
    genital.add(glans);
}
```

> [!NOTE]
> **Setiap kali `updateArbre` dipanggil, mesh lama di-`remove()` dan mesh baru dibuat.**
> Ini bukan pendekatan efisien (seharusnya update geometry saja), tapi cukup untuk
> objek sederhana yang hanya di-rebuild setiap 5 detik.

---

## 7. Data-Driven Scaling Pipeline

### Alur lengkap: API → MC → Scale → 3D Model

```
┌──────────────┐    ┌───────────────┐    ┌────────────────────┐    ┌──────────────┐
│ DexScreener  │───→│ data.js       │───→│ calculateScale()   │───→│ updateArbre()│
│ API (5 dtk)  │    │ fetch pair    │    │ k * √(MC)          │    │ rebuild mesh │
└──────────────┘    └───────────────┘    └────────────────────┘    └──────────────┘
```

### Rumus Scaling (`data.js` baris 432-454)

```javascript
function calculateScaleFromMarketCap(marketCap) {
    if (marketCap <= 0) return 0.1;

    const minScale = 0.1;
    const maxScale = 5.0;

    // Square root scaling — dikalibrasi: MC=$100k → scale=1.0
    const k = 0.00316;
    let scale = k * Math.sqrt(marketCap);

    return Math.max(minScale, Math.min(maxScale, scale));
}
```

| Market Cap | Scale | Ukuran Visual |
|-----------|-------|--------------|
| $0 | 0.1 | Minimal |
| $3,000 | 0.17 | Kecil |
| $100,000 | 1.0 | Normal |
| $1,000,000 | 3.16 | Besar |
| $2,500,000+ | 5.0 | Maksimal (capped) |

### Callback Chain (`main.js` baris 328-331)

```javascript
startDataUpdates((scale) => {
    const controls = gui && gui.glansControls ? gui.glansControls : null;
    updateArbre(scale, controls); // Scale + shape parameters
});
```

### Fallback Robustness (`data.js` baris 244-251)

```javascript
// Jika FDV tidak tersedia, gunakan Liquidity × 50 sebagai proxy
const valueForScaling =
    typeof marketCap === "number" && marketCap > 0
        ? marketCap
        : typeof liquidity === "number" && liquidity > 0
            ? liquidity * 50
            : 0;
```

---

## 8. React ↔ Vanilla Bridge

### Zustand Store (`lib/useDickStore.js`)

```javascript
export const useDickStore = create(
  subscribeWithSelector((set) => ({
    ...defaultState,
    update: (key, value) => set({ [key]: value }),
    updateNested: (parent, key, value) => set((state) => ({
      [parent]: { ...state[parent], [key]: value }
    })),
    reset: () => set(defaultState),
  }))
);
```

### Ekspos ke Window (`ClientHomePage.js` baris 24)

```javascript
useEffect(() => {
    if (typeof window !== "undefined") {
        window.dickStore = useDickStore;  // Nama variable: dickStore
    }
}, []);
```

### Script Loading Order

```jsx
<Script id="legacy-runtime-config" strategy="beforeInteractive"
    dangerouslySetInnerHTML={{ __html: `window.__APP_CONFIG__ = ${runtimeConfig};` }} />

<Script id="legacy-importmap" type="importmap" strategy="beforeInteractive"
    dangerouslySetInnerHTML={{ __html: importMap }} />

<Script id="legacy-main" src="/js/main.js" type="module"
    strategy="afterInteractive" />  {/* ← SETELAH React hydration */}
```

> [!WARNING]
> **Urutan kritis:**
> 1. `beforeInteractive`: `__APP_CONFIG__` dan importmap harus tersedia sebelum apapun
> 2. `afterInteractive`: `main.js` baru dijalankan setelah React selesai hydrating
>    (menjamin `window.dickStore` sudah tersedia)

### Event Bridge untuk Data Dinamis

```javascript
// React → Vanilla: Custom Event untuk update token address
window.dispatchEvent(new CustomEvent("tokenAddressUpdated", {
    detail: { address: config.contract_address },
}));

// Vanilla (data.js) → Listen
window.addEventListener("tokenAddressUpdated", (e) => {
    TOKEN_ADDRESS = e.detail.address;
    foundPairAddress = null; // Reset agar search ulang
    updateMarketCap(updateCallback);
});
```

---

## 9. Production Hide Pattern

### Langkah 1: Sembunyikan tombol dock

```jsx
<div className="clay-dock-btn" id="dock-btn-dick"
     style={{ display: "none" }}
     onClick={() => toggleWindow('dick-panel')}>
```

### Langkah 2: Sembunyikan panel sidebar

```jsx
<div id="dick-panel" className="dick-sidebar hidden"
     style={{ display: "none" }}>
```

### Langkah 3: lil-gui sudah di-hide secara default

```javascript
gui.hide(); // ui.js baris 427
```

> [!TIP]
> Untuk mengembalikan akses developer, hapus `style={{ display: "none" }}` dari
> kedua elemen di atas. Tidak perlu mengubah logika JS apapun.

---

## 10. Checklist Penerapan di Project Baru

### A. Scene Setup (`scene.js`)
- [ ] Buat `scene` (main) dan `secondScene` (objek tambahan)
- [ ] Set `background = null` pada kedua scene
- [ ] Definisikan set lampu terpisah (minimal: Ambient + Directional per scene)
- [ ] Return semua referensi dari `setupScene()`

### B. Render Loop (`main.js`)
- [ ] Pass 1: `autoClear = true` → `render(scene, camera)`
- [ ] Pass 2: `autoClear = false` → `render(secondScene, camera)`
- [ ] Reset: `autoClear = true` di akhir frame

### C. Sync Container (`main.js`)
- [ ] Buat `new THREE.Group()` sebagai container
- [ ] `container.add(dynamicObject)` → `secondScene.add(container)`
- [ ] Setiap frame: `container.matrix.copy(mainModel.matrixWorld)` → `decompose()`

### D. Sidebar Panel (`ViewerUI.js` + `xxxPanel.js`)
- [ ] React JSX: `<input>` elements dengan ID unik + `<span>` untuk value display
- [ ] `<details>/<summary>` untuk accordion tanpa library
- [ ] Panel JS: helper `bindRange(id, valId, callback)`
- [ ] Inisialisasi panel SETELAH model di-load

### E. Data Pipeline (`data.js`)
- [ ] Fetch API setiap N detik → extract MC/FDV
- [ ] `calculateScaleFromMarketCap()` → scale value
- [ ] Callback ke `updateArbre(scale)` → rebuild mesh
- [ ] `updateAndFlashElement()` untuk update DOM + flash animation

### F. Bridge (`ClientHomePage.js`)
- [ ] `window.store = useStore` di `useEffect`
- [ ] `window.__APP_CONFIG__` via `<Script strategy="beforeInteractive">`
- [ ] Load `main.js` via `<Script strategy="afterInteractive">`
- [ ] Custom events untuk data dinamis dari React → Vanilla

### G. localStorage
- [ ] Prefix versi pada keys: `v3_saved_{inputId}`
- [ ] Naikkan versi saat mengubah default values: `v4_saved_...`

### H. Production
- [ ] `gui.hide()` di akhir `createGUI()`
- [ ] `style={{ display: "none" }}` pada dock buttons
- [ ] `style={{ display: "none" }}` pada sidebar panels

---

## File Reference

| File | Baris | Peran |
|------|-------|-------|
| `public/js/scene.js` | 163 | Setup dual scene + lampu terpisah |
| `public/js/main.js` | 337 | Render loop, sync container, model loading, inisialisasi |
| `public/js/glbPanel.js` | 309 | Sidebar: model utama (posisi, rotasi, cahaya, color balance) |
| `public/js/dickPanel.js` | 284 | Sidebar: objek dinamis (warna, shape, cahaya independen) |
| `public/js/dynamicPart.js` | 445 | Procedural mesh (LatheGeo + BulletGeo), updateArbre() |
| `public/js/ui.js` | 511 | lil-gui (hidden) + glansControls object |
| `public/js/data.js` | 547 | DexScreener API, MC→scale, DOM updates |
| `lib/useDickStore.js` | 71 | Zustand store (single source of truth) |
| `app/ClientHomePage.js` | 203 | React entry, bridge, script loading |
| `app/ViewerUI.js` | 512 | React UI (sidebar JSX, dock, cards) |
