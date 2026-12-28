/* ============================================================
   core.js — logika utama (Tahap 1: dipindah apa adanya dari index.html lama)
   Urutan: pasang tampilan semua menu -> jalankan logika -> jalankan CSV.
   Logika di dalamnya dipecah ke plat.js, preset.js, bulk.js, vault.js,
   kanvas.js, settings.js secara bertahap (Tahap berikutnya).
   ============================================================ */
import { spriteHtml, overlaysHtml } from './shell.js';
import { html as kanvasHtml } from './kanvas.js';
import { html as platHtml } from './plat.js';
import { html as presetHtml } from './preset.js';
import { html as bulkHtml } from './bulk.js';
import { html as vaultHtml } from './vault.js';
import { html as settingsHtml } from './settings.js';
import * as csv from './csv.js';
import * as showroom from './showroom.js';

/* ---- 1) PASANG TAMPILAN (sebelum logika jalan, karena logika mencari elemennya) ---- */
const PANELS = {
  'panel-studio': kanvasHtml, 'panel-plat': platHtml, 'panel-preset': presetHtml,
  'panel-bulk': bulkHtml, 'panel-csv': csv.html, 'panel-showroom': showroom.html, 'panel-history': vaultHtml,
  'panel-settings': settingsHtml
};
document.body.insertAdjacentHTML('afterbegin', spriteHtml);
Object.keys(PANELS).forEach(function (id) { document.getElementById(id).innerHTML = PANELS[id]; });
document.getElementById('bottomNav').insertAdjacentHTML('afterend', overlaysHtml);

/* ---- 2) LOGIKA UTAMA + SCRIPT TAMBAHAN (isi lama, tidak diubah) ---- */
(function () {
  "use strict";
  const $ = id => document.getElementById(id);
  const HISTORY_KEY = "platHistoryBatches";
  /* === SPLIT v2: kunci jembatan state antar-halaman === */
  const TRANSIENT_KEY = "platTransientV1";
  const TRANSIENT_SMALL_KEY = "platTransientSmall";
  const TRANSIENT_TS_KEY = "platTransientTs";
  const TEMPLATE_TS_KEY = "platTemplateTs";
  const PENDING_FOCUS_KEY = "platPendingFocus";
  const BULK_STORAGE_KEY = "platBulkData";
  const TEMPLATE_STORAGE_KEY = "platTemplateData";
  const QUALITY_KEY = "platExportQuality";
  const VIEWS = ["depan", "kiri", "kanan", "belakang"];
  const VIEW_LABEL = { depan: "Depan", kiri: "Kiri", kanan: "Kanan", belakang: "Belakang" };
  const PLATE_W = 230, PLATE_H = 75;
  const REF_W = 600;
  const NOPOL_LS = 1, NOPOL_WS = 12, YEAR_LS = 1;
  const PRESETS = [
    { n: "Putih", v: "#ffffff" }, { n: "Hitam", v: "#111111" }, { n: "Kuning", v: "#f5c518" },
    { n: "Merah", v: "#e63946" }, { n: "Hijau", v: "#2ecc71" },  { n: "Biru",   v: "#3498db" }
  ];
  /* ===== ASET PNG PLAT + LOGO DARI REPO (SATU-SATUNYA SUMBER GAMBAR PLAT) =====
     Gambar 1 = plat_*.png (background plat, sudah termasuk bingkai + tekstur).
     Gambar 2 = logo_samsat_*.png (logo, sudah hitam-putih di PNG-nya, dipakai apa adanya).
     Pemetaan berdasarkan warna plat yang dipilih user. Warna kustom / Biru
     jatuh ke plat terdekat (dihitung dari jarak RGB ke 5 warna standar).
     Preview DOM, mini bulk/vault, preview modal, dan export canvas SEMUANYA
     memakai fungsi plateAssetFor() yang sama, jadi tidak ada lagi plat CSS. */
  const PLATE_ASSETS = {
    "Putih":  "./assets/img/plat/plat_putih.png",
    "Hitam":  "./assets/img/plat/plat_hitam.png",
    "Kuning": "./assets/img/plat/plat_kuning.png",
    "Merah":  "./assets/img/plat/plat_merah.png",
    "Hijau":  "./assets/img/plat/plat_hijau.png"
  };
  /* Plat kusam (toggle Plat Kusam di Preset): hanya Putih/Hitam/Kuning
     yang punya file kusam, Merah/Hijau tetap pakai plat biasa. */
  const PLATE_KUSAM_ASSETS = {
    "Putih":  "./assets/img/plat/plat_putih_kusam.png",
    "Hitam":  "./assets/img/plat/plat_hitam_kusam.png",
    "Kuning": "./assets/img/plat/plat_kuning_kusam.png"
  };
  /* File plat yang gagal dimuat (mis. belum ada di repo): plateAssetFor
     jatuh balik ke plat biasa, bukan plat kosong. */
  const plateAssetFailed = {};
  const FRAME_PLAT_URL = "./assets/img/plat/frame_plat.png";
  const LOGO_ASSETS = {
    "Putih":  "./assets/img/logo/logo_samsat_putih.png",
    "Hitam":  "./assets/img/logo/logo_samsat_hitam.png",
    "Kuning": "./assets/img/logo/logo_samsat_kuning.png",
    "Merah":  "./assets/img/logo/logo_samsat_merah.png",
    "Hijau":  "./assets/img/logo/logo_samsat_hijau.png"
  };
  const PLATE_RGB = {
    "Putih": [255,255,255], "Hitam": [17,17,17], "Kuning": [245,197,24],
    "Merah": [230,57,70], "Hijau": [46,204,113]
  };
  function hexToRgb(hex) {
    let h = String(hex || "").replace("#", "");
    if (h.length === 3) h = h[0]+h[0]+h[1]+h[1]+h[2]+h[2];
    if (h.length !== 6) return [255,255,255];
    return [parseInt(h.slice(0,2),16), parseInt(h.slice(2,4),16), parseInt(h.slice(4,6),16)];
  }
  function nearestPlateName(hex) {
    const p = PRESETS.find(x => x.v.toLowerCase() === String(hex||"").toLowerCase());
    if (p && PLATE_ASSETS[p.n]) return p.n;
    const rgb = hexToRgb(hex);
    let best = "Putih", bestD = Infinity;
    Object.keys(PLATE_RGB).forEach(n => {
      const c = PLATE_RGB[n];
      const d = (rgb[0]-c[0])**2 + (rgb[1]-c[1])**2 + (rgb[2]-c[2])**2;
      if (d < bestD) { bestD = d; best = n; }
    });
    return best;
  }
  function plateAssetFor(hex, warnaName, warnaTeks, kusam) {
    const name = (warnaName && PLATE_ASSETS[warnaName]) ? warnaName : nearestPlateName(hex);
    const _kusamUrl = (kusam && PLATE_KUSAM_ASSETS[name]) ? PLATE_KUSAM_ASSETS[name] : "";
    const _useKusam = !!(_kusamUrl && !plateAssetFailed[_kusamUrl]);
    const rawPlate = _useKusam ? _kusamUrl : PLATE_ASSETS[name];
    /* LOGO = WARNA PLAT (seperti sebelum perubahan terakhir).
       Plat putih -> logo putih (samar / emboss), plat hitam -> logo hitam, dst. */
    const logoName = name;
    const rawLogo = LOGO_ASSETS[logoName] || LOGO_ASSETS["Hitam"];
    /* BUG BARU (teks meluber): file asli masih ada padding putih/transparan,
       kalau dipakai buat preview, kotak hitamnya mengecil dan teks meluber.
       Jadi preview BALIK pakai hasil trim (trimmedUrlCache) biar kotak hitamnya
       ngepas ke kotak 230x75. Kalau trim belum siap, fallback ke file asli. */
    return { name, logoName, kusam: _useKusam, plateUrl: trimmedUrlCache[rawPlate] || rawPlate, logoUrl: rawLogo };
  }
  /* PNG transparan: hitam di preview JPEG hanya background viewer, bukan isi file.
     Cache hasil auto-trim (dataURL tanpa padding transparan). Sebelum preload
     selesai, plateAssetFor pakai file asli dulu, setelah preload selesai
     otomatis pakai versi ter-trim lalu applyPlate() dipanggil ulang. */
  const trimmedUrlCache = {};
  /* Potong padding transparan: cari bbox piksel dengan alpha > 10.
     Bekerja untuk plat & logo, warna apapun, framing apapun. */
  /* insetXFrac / insetYFrac: potong ke dalam dari bbox transparan.
     Sekarang tidak dipakai (0 / 0) — PNG plat dipakai mentah apa adanya
     biar mirip gambar 2: rim putih + bingkai hitam + sudut bulatnya utuh. */
  function trimTransparent(img, insetXFrac, insetYFrac) {
    try {
      const w = img.naturalWidth || img.width, h = img.naturalHeight || img.height;
      if (!w || !h) return null;
      const c = document.createElement("canvas");
      c.width = w; c.height = h;
      const ctx = c.getContext("2d");
      ctx.drawImage(img, 0, 0);
      const data = ctx.getImageData(0, 0, w, h).data;
      let minX = w, minY = h, maxX = -1, maxY = -1;
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          if (data[(y * w + x) * 4 + 3] > 40) {
            if (x < minX) minX = x;
            if (x > maxX) maxX = x;
            if (y < minY) minY = y;
            if (y > maxY) maxY = y;
          }
        }
      }
      if (maxX < 0) return c;
      const pad = 0;
      minX = Math.max(0, minX - pad); minY = Math.max(0, minY - pad);
      maxX = Math.min(w - 1, maxX + pad); maxY = Math.min(h - 1, maxY + pad);
      const ix = Math.round((maxX - minX + 1) * (insetXFrac || 0));
      const iy = Math.round((maxY - minY + 1) * (insetYFrac || 0));
      minX += ix; minY += iy; maxX -= ix; maxY -= iy;
      const out = document.createElement("canvas");
      out.width = maxX - minX + 1; out.height = maxY - minY + 1;
      out.getContext("2d").drawImage(c, minX, minY, out.width, out.height, 0, 0, out.width, out.height);
      return out;
    } catch (e) { return null; }
  }
  /* Plat: potong padding transparan + kotak putih di luar bingkai hitam.
     Logo JANGAN pakai ini, logo putih bakal kehapus. Plat putih aman karena
     scan berhenti di baris/kolom yang ada piksel hitam bingkai. */
  function trimPlatePng(img) {
    try {
      const base = trimTransparent(img, 0, 0);
      if (!base) return null;
      const w = base.width, h = base.height;
      const bctx = base.getContext("2d");
      const data = bctx.getImageData(0, 0, w, h).data;
      const isWhite = (x, y) => {
        const i = (y * w + x) * 4;
        const a = data[i + 3];
        if (a <= 10) return true;
        return data[i] >= 170 && data[i + 1] >= 170 && data[i + 2] >= 170;
      };
      const rowWhite = (y, x0, x1) => {
        let white = 0, total = 0;
        for (let x = x0; x <= x1; x++) { total++; if (isWhite(x, y)) white++; }
        return total > 0 && white / total >= 0.97;
      };
      const colWhite = (x, y0, y1) => {
        let white = 0, total = 0;
        for (let y = y0; y <= y1; y++) { total++; if (isWhite(x, y)) white++; }
        return total > 0 && white / total >= 0.97;
      };
      let minX = 0, minY = 0, maxX = w - 1, maxY = h - 1;
      while (minY < maxY && rowWhite(minY, minX, maxX)) minY++;
      while (maxY > minY && rowWhite(maxY, minX, maxX)) maxY--;
      while (minX < maxX && colWhite(minX, minY, maxY)) minX++;
      while (maxX > minX && colWhite(maxX, minY, maxY)) maxX--;
      if ((maxX - minX + 1) < w * 0.5 || (maxY - minY + 1) < h * 0.5) return base;
      if (minX === 0 && minY === 0 && maxX === w - 1 && maxY === h - 1) return base;
      /* Jangan potong sampai mentok bingkai, sisain rim putih 5px biar
         atasnya nggak keliatan kepotong dan sudut bulatnya balik. */
      const RIM = 5;
      minX = Math.max(0, minX - RIM);
      minY = Math.max(0, minY - RIM);
      maxX = Math.min(w - 1, maxX + RIM);
      maxY = Math.min(h - 1, maxY + RIM);
      const out = document.createElement("canvas");
      out.width = maxX - minX + 1; out.height = maxY - minY + 1;
      out.getContext("2d").drawImage(base, minX, minY, out.width, out.height, 0, 0, out.width, out.height);
      return out;
    } catch (e) { return null; }
  }
  async function preloadTrimmedAssets() {
    const urls = [...Object.values(PLATE_ASSETS), ...Object.values(PLATE_KUSAM_ASSETS)];
    for (const url of urls) {
      try {
        const img = await loadPlatePng(url);
        if (!img) { plateAssetFailed[url] = true; continue; }
        const trimmed = trimPlatePng(img) || trimTransparent(img, 0, 0);
        if (trimmed) { trimmedUrlCache[url] = trimmed.toDataURL("image/png"); try { applyPlate(); queueMini(); } catch (e) {} try { if (typeof queuePresetPreview === "function") queuePresetPreview(); else if (typeof renderPresetPreview === "function") renderPresetPreview(); } catch (e) {} }
      } catch (e) {}
    }
    try {
      const fImg = await loadPlatePng(FRAME_PLAT_URL);
      if (fImg) {
        const fTrim = trimPlatePng(fImg) || trimTransparent(fImg, 0, 0);
        if (fTrim) trimmedUrlCache[FRAME_PLAT_URL] = fTrim.toDataURL("image/png");
      }
    } catch (e) {}
    try { applyPlate(); queueMini(); } catch (e) {}
    /* Preview Preset pakai elemen sendiri (presetPlate), bukan platePreview.
       Kalau tidak digambar ulang di sini, Preset tetap pakai ukuran lama
       sampai user menggeser slider / toggle. */
    try { if (typeof queuePresetPreview === "function") queuePresetPreview(); else if (typeof renderPresetPreview === "function") renderPresetPreview(); } catch (e) {}
  }
  const SLIDER_GROUPS = [
    { title: "Perspektif & Skala", items: [
      { key: "scale", label: "Ukuran Plat", min: 10, max: 200, step: 1, unit: "%" },
      { key: "rotate", label: "Rotasi", min: -45, max: 45, step: 1, unit: "°" },
      { key: "skewX", label: "Miring Horizontal (Skew X)", min: -60, max: 60, step: 1, unit: "°" },
      { key: "skewY", label: "Miring Vertikal (Skew Y)", min: -60, max: 60, step: 1, unit: "°" }
    ]},
    { title: "Bingkai & Realisme", items: [
      { key: "radius", label: "Radius Sudut", min: 0, max: 40, step: 1, unit: "px" },
      { key: "borderThickness", label: "Ketebalan Bingkai", min: 0, max: 20, step: 1, unit: "px" },
      { key: "noise", label: "Tekstur Noise", min: 0, max: 100, step: 1, unit: "%" },
      { key: "blur", label: "Blur Penyatu", min: 0, max: 4, step: 0.2, unit: "px" }
    ]},
  ];
  const TEXT_GROUPS = [
    { title: "", items: [
      { key: "nopolSize", label: "Ukuran Teks Nopol (Maks)", min: 8, max: 70, step: 1, unit: "px" },
      { key: "tahunSize", label: "Ukuran Teks Tahun (Maks)", min: 4, max: 30, step: 1, unit: "px" },
      { key: "tinggi", label: "Tinggi Teks Nopol", min: 50, max: 150, step: 1, unit: "%" },
      { key: "lebarNopol", label: "Gepeng Nopol Kiri / Kanan", min: 50, max: 150, step: 1, unit: "%" },
      { key: "tahunTinggi", label: "Tinggi Teks Tahun", min: 50, max: 150, step: 1, unit: "%" },
      { key: "thickness", label: "Ketebalan Teks", min: 0, max: 4, step: 0.5, unit: "px" },
      { key: "nopolY", label: "Posisi Nopol Naik / Turun", min: -12, max: 12, step: 0.5, unit: "px" },
      { key: "tahunY", label: "Posisi Bulan-Tahun Naik / Turun", min: -12, max: 12, step: 0.5, unit: "px" }
    ]}
  ];
  const FRAME_GROUPS = [
    { title: "", items: [
      { key: "frameW", label: "Lebar Frame Plat", min: 100, max: 150, step: 1, unit: "%" },
      { key: "frameH", label: "Tinggi Frame Plat", min: 100, max: 160, step: 1, unit: "%" }
    ]}
  ];
  const STYLE_KEYS = ["scale", "rotate", "skewX", "skewY", "noise", "blur", "radius", "borderThickness"];
  const TEXT_KEYS = ["nopolSize", "tahunSize", "tinggi", "tahunTinggi", "thickness", "autofit", "showLogo", "nopolY", "tahunY", "showDot", "showFrame", "emboss", "kusam", "lebarNopol", "frameW", "frameH", "logoX", "logoY", "logoW", "logoH"];
  const ALL_SLIDER_KEYS = ["scale", "rotate", "skewX", "skewY", "noise", "blur", "radius", "borderThickness", "nopolSize", "tahunSize", "tinggi", "tahunTinggi", "thickness", "nopolY", "tahunY", "lebarNopol", "frameW", "frameH"];
  const FIT_PAD = 8;
  const FONT_N = "'FE-Schrift','Arial Black',Impact,sans-serif";
  const FONT_Y = "'FE-Schrift',Arial,Helvetica,sans-serif";
  const FONT_N_BLACK = "'PlatNomor',Arial,Helvetica,sans-serif";
  const FONT_Y_BLACK = "'PlatNomor',Arial,Helvetica,sans-serif";
  function isBlackPlate(p) {
    if (!p) return false;
    if (p.warnaName === "Hitam") return true;
    return plateAssetFor(p.warna, p.warnaName).name === "Hitam";
  }
  function fontNFor(p) { return isBlackPlate(p) ? FONT_N_BLACK : FONT_N; }
  function fontYFor(p) { return isBlackPlate(p) ? FONT_Y_BLACK : FONT_Y; }
  const MIN_GAP = 10;
  const AI_MODELS = {
    gemini:    [["gemini-3.8-flash", "Gemini 3.8 Flash (Rekomendasi)"], ["gemini-3.5-flash-lite", "Gemini 3.5 Flash Lite"], ["gemini-2.5-flash", "Gemini 2.5 Flash"]],
    openai:    [["gpt-4o-mini", "GPT-4o Mini"], ["gpt-4o", "GPT-4o"]],
    anthropic: [["claude-haiku-5-5", "Claude Haiku 5.5 (Cepat)"], ["claude-sonnet-5-5", "Claude Sonnet 5.5"], ["claude-3-haiku-20240307", "Claude 3 Haiku"], ["claude-3-5-sonnet-20240620", "Claude 3.5 Sonnet"]],
    groq:      [["llama-3.2-11b-vision-preview", "Llama 3.2 11B Vision"], ["llama-3.2-90b-vision-preview", "Llama 3.2 90B Vision"]],
    openrouter:[["meta-llama/llama-3.2-11b-vision-instruct:free", "Llama 3.2 11B (Free)"], ["qwen/qwen-2-vl-7b-instruct:free", "Qwen 2 VL 7B (Free)"], ["google/gemini-flash-1.5:free", "Gemini Flash 1.5 (Free)"]],
    zhipu:     [["glm-4v-flash", "GLM-4V Flash (Free)"], ["glm-4v-plus", "GLM-4V Plus"]],
    ovh:       [["Qwen2.5-VL-72B-Instruct", "Qwen 2.5 VL 72B"], ["Mistral-Small-3.2-24B-Instruct-2506", "Mistral Small 3.2"]]
  };
  const AI_PROMPT = "Deteksi plat nomor kendaraan, merk, dan tipe spesifik mobil pada gambar ini. Kembalikan HANYA format JSON murni tanpa markdown: {\"ymin\": 10, \"xmin\": 20, \"ymax\": 30, \"xmax\": 40, \"brand\": \"Toyota Avanza\"}. Kotak harus RAPAT ke tepi luar plat, tanpa bumper, tanpa bayangan, tanpa spasi di luar bingkai. 'ymin/xmin/ymax/xmax' adalah koordinat kotak plat dalam skala 0-1000 relatif ke foto utuh yang dikirim, bukan foto crop. Jika plat tidak ada, isi koordinat dengan -1. Jika merk/tipe tidak jelas, isi brand dengan \"Tidak diketahui\".";

// Perubahan 3: Desktop currentK pakai lebar imageWrap, bukan clientWidth foto
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const clamp = (n, a, b) => Math.min(b, Math.max(a, n));
  const ico = n => `<svg class="i" aria-hidden="true"><use href="#i-${n}"/></svg>`;
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, c => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    }[c]));
  }
  function isDark(hex) {
    let h = String(hex).replace("#", "");
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    if (h.length !== 6) return false;
    const r = parseInt(h.slice(0, 2), 16), g = parseInt(h.slice(2, 4), 16), b = parseInt(h.slice(4, 6), 16);
    return (0.299 * r + 0.587 * g + 0.114 * b) < 140;
  }
  let idb = null;
  try {
    if (typeof localforage !== "undefined") idb = localforage.createInstance({ name: "platNomorDB" });
  } catch (e) {}
  async function lsGet(k, fb) {
    if (!idb) { try { const r = localStorage.getItem(k); return r == null ? fb : JSON.parse(r); } catch (e) { return fb; } }
    try { const r = await idb.getItem(k); return r == null ? fb : r; } catch (e) { return fb; }
  }
  async function lsSet(k, v) {
    if (!idb) {
      try { localStorage.setItem(k, JSON.stringify(v)); return true; }
      catch (e) { showToast("Memori browser penuh (LocalStorage).", true); return false; }
    }
    try { await idb.setItem(k, v); return true; }
    catch (e) { showToast("Gagal simpan ke IndexedDB. Memori penuh?", true); return false; }
  }
  async function lsRemove(k) {
    if (!idb) { try { localStorage.removeItem(k); } catch (e) {} return; }
    try { await idb.removeItem(k); } catch (e) {}
  }
  function nameFor(hex) {
    let h = String(hex || "").toLowerCase();
    if (/^#[0-9a-f]{3}$/.test(h)) h = "#" + h[1] + h[1] + h[2] + h[2] + h[3] + h[3];
    const p = PRESETS.find(x => x.v.toLowerCase() === h);
    return p ? p.n : "Kustom";
  }
  const SHADOW_BY_PLATE = {
    "Putih": "#808080", "Hitam": "#808080", "Kuning": "#808080",
    "Merah": "#000000", "Hijau": "#808080", "Biru": "#000000"
  };
  function defaultShadowForPlate(hex, name) {
    const n = name || nameFor(hex);
    if (SHADOW_BY_PLATE[n]) return SHADOW_BY_PLATE[n];
    try {
      let h = String(hex || "#ffffff").replace("#", "").toLowerCase();
      if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
      if (h.length !== 6) return "#808080";
      const r = parseInt(h.slice(0, 2), 16), g = parseInt(h.slice(2, 4), 16), b = parseInt(h.slice(4, 6), 16);
      let best = null, bestD = Infinity;
      PRESETS.forEach(p => {
        const ph = p.v.replace("#", "");
        const pr = parseInt(ph.slice(0, 2), 16), pg = parseInt(ph.slice(2, 4), 16), pb = parseInt(ph.slice(4, 6), 16);
        const d = (r - pr) * (r - pr) + (g - pg) * (g - pg) + (b - pb) * (b - pb);
        if (d < bestD) { bestD = d; best = p; }
      });
      if (best && SHADOW_BY_PLATE[best.n]) return SHADOW_BY_PLATE[best.n];
    } catch (e) {}
    return "#808080";
  }
  let flashTimer = null;
  function flashSave() {
    const el = $("saveFlash");
    if (!el) return;
    el.classList.add("show");
    clearTimeout(flashTimer);
    flashTimer = setTimeout(() => el.classList.remove("show"), 1400);
  }
  let toastTimer = null;
  const toastEl = $("toast");
  function showToast(msg, isError, action, iconName) {
    toastEl.textContent = "";
    if (iconName) {
      const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      svg.setAttribute("class", "i");
      const use = document.createElementNS("http://www.w3.org/2000/svg", "use");
      use.setAttribute("href", "#i-" + iconName);
      svg.appendChild(use);
      toastEl.appendChild(svg);
    }
    const sp = document.createElement("span");
    sp.textContent = msg;
    toastEl.appendChild(sp);
    if (action) {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "toast-act";
      b.textContent = action.label;
      b.onclick = () => { clearTimeout(toastTimer); toastEl.classList.remove("show", "has-act"); action.fn(); };
      toastEl.appendChild(b);
    }
    toastEl.classList.toggle("err", !!isError);
    toastEl.classList.toggle("has-act", !!action);
    toastEl.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove("show", "has-act"), action ? 5500 : 2500);
  }
  let pendingConfirm = null;
  let ignoreNextPopState = false;
  let lastBackPress = 0;
  /* === BACK: toast lalu keluar, bukan bolak-balik halaman ===
     Navigasi antar-panel TIDAK menambah riwayat (lihat setTab: ganti panel, bukan pindah file
     dulu lewat history.back, lalu location.replace). Jadi tombol back HP:
     - kalau modal/sheet/lightbox terbuka -> tutup modal itu dulu, jangan keluar
     - kalau tidak ada modal -> back ke-1 tampilkan toast, back ke-2 keluar app
     - kalau riwayat masih ada sisa halaman lama (misal dari versi lama),
       back ke-2 lompat ke entri pertama lalu mundur lagi supaya tidak
       mampir ke halaman lain (misal dari Bulk balik ke Plat dulu). */
  let navPendingUrl = null;
  let navPending = false;
  let isExitJump = false;
  try {
    const _exitAt = parseInt(sessionStorage.getItem("platExitRequested") || "0", 10);
    if (_exitAt && Date.now() - _exitAt < 3000) {
      sessionStorage.removeItem("platExitRequested");
      const _navType = (performance.getEntriesByType && performance.getEntriesByType("navigation")[0] && performance.getEntriesByType("navigation")[0].type) || "";
      if (_navType === "back_forward") isExitJump = true;
    } else if (_exitAt) {
      sessionStorage.removeItem("platExitRequested");
    }
  } catch (e) {}
  if (!isExitJump && window.history && window.history.pushState) {
    history.pushState({ page: "app" }, "");
  }
  if (isExitJump) {
    /* Sudah di entri pertama (hasil lompatan keluar), mundur sekali lagi = keluar. */
    setTimeout(() => { try { history.back(); } catch (e) {} }, 30);
  }
  window.addEventListener("popstate", () => {
    /* INTEGRASI SHOWROOM: sheet/lightbox Showroom ditutup dulu */
    for (const _h of (window.__backHooks || [])) { try { if (_h()) return; } catch (e) {} }
    /* MERGED: tidak ada lagi pindah halaman, navPending tidak dipakai. */
    /* Sheet CSV (.sh) dulu: kalau ada yang terbuka, tutup itu, jangan keluar. */
    const _csvSheets = document.querySelectorAll('.sh.open');
    if (_csvSheets.length > 0) {
      _csvSheets.forEach(s => s.classList.remove("open"));
      document.body.classList.remove("lock");
      return;
    }
    if (ignoreNextPopState) { ignoreNextPopState = false; return; }
    /* Modal dulu: lightbox (punya riwayat modal sendiri, lihat openLightbox). */
    const _lb = document.getElementById("photoLightbox");
    if (_lb && !_lb.hidden && _lb.classList.contains("open")) {
      closeLightbox(true);
      return;
    }
    const openSheets = document.querySelectorAll('.sheet.open');
    if (openSheets.length > 0) {
      closeSheet(openSheets[openSheets.length - 1].id, true);
      return;
    }
    const now = Date.now();
    if (now - lastBackPress >= 2000) {
      lastBackPress = now;
      showToast("Tekan sekali lagi untuk keluar", false, null, "plate");
      try { history.pushState({ page: "app" }, ""); } catch (e) {}
    } else {
      /* Tekan ke-2 dalam 2 detik = keluar, jangan mampir ke halaman lain. */
      try { sessionStorage.setItem("platExitRequested", String(Date.now())); } catch (e) {}
      try {
        if (history.length > 1) history.go(-history.length);
        else history.back();
      } catch (e) { try { history.back(); } catch (e2) {} }
    }
  });
  function openSheet(id) {
    document.body.appendChild($(id));
    $(id).classList.add("open");
    document.body.classList.add("modal-open");
    history.pushState({ modal: id }, "");
  }
  function closeSheet(id, fromHistory = false) {
    if (id === "srSheet" && window.__srModalBeforeClose && window.__srModalBeforeClose(fromHistory) === false) {
      $(id).querySelectorAll(".sheet-panel").forEach(p => p.style.transform = "");
      return;
    }
    const _wasOpen = $(id).classList.contains("open");
    if (id === "updateInfoModal" && window.__updateInfoVersion) {
      try { localStorage.setItem("platUpdateInfoSeen", window.__updateInfoVersion); } catch (e) {}
    }
    $(id).classList.remove("open");
    if (document.querySelectorAll(".sheet.open").length === 0) {
      document.body.classList.remove("modal-open");
    }
    $(id).querySelectorAll(".sheet-panel").forEach(p => p.style.transform = "");
    if (id === "srSheet" && _wasOpen && window.__srModalClosed) window.__srModalClosed(fromHistory);
    if (id === "previewModal") {
      previewToken++;
      const oldToken = previewToken;
      setTimeout(() => {
        if (previewToken === oldToken && !$(id).classList.contains("open")) $(id).querySelector("#previewContainer").innerHTML = "";
      }, 300);
    }
    if (id === "confirmModal" && pendingConfirm) {
      if (!fromHistory && history.state && history.state.modal) { ignoreNextPopState = true; history.back(); }
      const f = pendingConfirm;
      pendingConfirm = null;
      f(false, fromHistory);
      return;
    }
    if (!fromHistory && history.state && history.state.modal) {
      ignoreNextPopState = true;
      history.back();
    }
  }
  /* Modal Showroom digabung ke sini: Showroom mengirim isi lewat event,
     buka-tutup, drag handle, backdrop, Escape, dan history diurus core. */
  window.addEventListener("showroom:modal-open", function (e) {
    const d = (e && e.detail) || {};
    const sheet = $("srSheet"), panel = $("sheetPanel");
    if (!sheet || !panel) return;
    const wasOpen = sheet.classList.contains("open");
    const oldScroll = panel.scrollTop;
    const handle = panel.querySelector(":scope > .drag-handle");
    panel.className = "sheet-panel sr-modal" + (d.wide ? " " + d.wide : "");
    panel.dataset.kind = d.kind || "";
    panel.style.transform = "";
    panel.innerHTML = d.html || "";
    if (handle) panel.prepend(handle);
    if (!wasOpen) openSheet("srSheet");
    panel.scrollTop = d.keepScroll ? oldScroll : 0;
  });
  window.addEventListener("showroom:modal-close", function (e) {
    const fromHistory = !!(e && e.detail && e.detail.fromHistory);
    const sheet = $("srSheet");
    if (sheet && sheet.classList.contains("open")) closeSheet("srSheet", fromHistory);
    else if (window.__srModalClosed) window.__srModalClosed(fromHistory);
  });
  document.querySelectorAll("[data-sheet]").forEach(s => {
    s.addEventListener("click", e => { if (e.target === s) closeSheet(s.id); });
  });
  document.querySelectorAll(".sheet-panel").forEach(panel => {
    const handle = document.createElement("div");
    handle.className = "drag-handle";
    handle.setAttribute("aria-label", "Geser ke bawah untuk menutup");
    panel.prepend(handle);
    let startY = 0, dragDelta = 0, isDragging = false;
    handle.style.touchAction = "none";
    handle.addEventListener("pointerdown", e => {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      startY = e.clientY;
      dragDelta = 0;
      isDragging = true;
      panel.classList.add("dragging");
      panel.style.animation = "none";
      panel.style.transition = "none";
      panel.style.overflow = "hidden";
      try { handle.setPointerCapture(e.pointerId); } catch (err) {}
      if (e.cancelable) e.preventDefault();
    });
    handle.addEventListener("pointermove", e => {
      if (!isDragging) return;
      dragDelta = Math.max(0, e.clientY - startY);
      panel.style.transform = "translateY(" + dragDelta + "px)";
      if (e.cancelable) e.preventDefault();
    });
    const endDrag = (e) => {
      if (!isDragging) return;
      isDragging = false;
      if (e && typeof e.clientY === "number") dragDelta = Math.max(dragDelta, Math.max(0, e.clientY - startY));
      panel.classList.remove("dragging");
      panel.style.overflow = "";
      try { handle.releasePointerCapture(e.pointerId); } catch (err) {}
      if (dragDelta > 110) {
        const sheet = panel.closest(".sheet");
        panel.style.transition = "transform .22s ease-out";
        panel.style.transform = "translateY(100%)";
        setTimeout(() => { if (sheet) closeSheet(sheet.id); }, 230);
      } else {
        panel.style.transition = "transform .22s ease-out";
        panel.style.transform = "";
        setTimeout(() => { panel.style.transition = ""; }, 240);
      }
      dragDelta = 0;
    };
    handle.addEventListener("pointerup", endDrag);
    handle.addEventListener("pointercancel", endDrag);
  });
  document.querySelectorAll(".sheet textarea, .sheet input").forEach(el => {
    el.addEventListener("focus", () => {
      setTimeout(() => el.scrollIntoView({ behavior: "smooth", block: "center" }), 350);
    });
  });
  let _ptrStartY = 0;
document.addEventListener("touchstart", e => { if (e.touches.length) _ptrStartY = e.touches[0].clientY; }, { passive: true });
document.addEventListener("touchmove", e => {
  if (!e.touches.length) return;
  const dy = e.touches[0].clientY - _ptrStartY;
  const _sp = e.target.closest ? e.target.closest(".sheet-panel") : null; const _csvPb = e.target.closest ? e.target.closest("#panel-csv .sh .pb, #panel-csv .sh .pn") : null; if (window.innerWidth < 980 && dy > 0 && window.scrollY === 0 && !_sp && !_csvPb && !(e.target.closest && e.target.closest("textarea, .thumbs-strip, .multi-switcher"))) e.preventDefault();
}, { passive: false });
document.addEventListener("keydown", e => {
    if (e.key === "Escape") { const _open = document.querySelectorAll(".sheet.open"); if (_open.length) closeSheet(_open[_open.length - 1].id); }
  });
  document.addEventListener("focusin", (e) => {
    if (e.target.tagName === "TEXTAREA" || (e.target.tagName === "INPUT" && !["file","color","range","checkbox"].includes(e.target.type))) {
      document.body.classList.add("kb-open");
    }
  });
  document.addEventListener("focusout", () => {
    setTimeout(() => {
      const act = document.activeElement;
      if (!act || !act.matches("input, textarea")) document.body.classList.remove("kb-open");
    }, 50);
  });
  function askConfirm(title, text, okLabel) {
    return new Promise(res => {
      if (pendingConfirm) { const _old = pendingConfirm; pendingConfirm = null; _old(false, true); }
      $("confirmTitle").textContent = title;
      $("confirmText").textContent = text;
      $("confirmOk").textContent = okLabel || "Ya, Lanjutkan";
      let _settled = false;
      const done = (v, fromHist = false) => {
        if (_settled) return;
        _settled = true;
        if (pendingConfirm === done) pendingConfirm = null;
        closeSheet("confirmModal", fromHist);
        res(v);
      };
      pendingConfirm = done;
      $("confirmOk").onclick = () => done(true);
      $("confirmCancel").onclick = () => done(false);
      openSheet("confirmModal");
    });
  }
  async function setTab(name) {
    if(name === "studio") name = "showroom";
    /* === MERGED (satu file): pindah PANEL, bukan pindah halaman. ===
       Dulu SPLIT v2: setTab pindah file lewat location.replace (index/plat/preset/bulk/csv/vault/setting).
       Sekarang semua panel ada di index.html ini, jadi cukup toggle .panel + .dock-btn.
       Transient tetap disimpan dulu (foto kanvas belum kunci) supaya tidak hilang. */
    try { await persistTransient(); } catch (e) {}
    document.querySelectorAll(".panel").forEach(p => p.classList.toggle("active", p.dataset.panel === name));
    document.querySelectorAll(".dock-btn").forEach(b => {
      const on = b.dataset.tab === name;
      b.classList.toggle("on", on);
      if (on) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current");
    });
    try { document.body.dataset.activeTab = name; } catch (e) {}
    try { document.body.dataset.page = name; } catch (e) {}
    document.body.classList.remove("kb-open");
    if (document.activeElement) document.activeElement.blur();
    if (name === "plat") applyPlate();
    if (name === "preset") syncPresetPanel();
    if (name === "bulk") { renderBulk(); try { await consumePendingBulkImport(); } catch (e) {} }
    if (name === "history") renderHistory();
    if (name === "showroom" || name === "settings") { try { showroom.ensure(); } catch (e) { console.warn("Showroom:", e); } }
    try { localStorage.setItem("platTab", name); } catch (e) {}
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
  document.querySelectorAll(".dock-btn").forEach(b => b.addEventListener("click", (e) => { if (e) e.preventDefault(); setTab(b.dataset.tab); }));
  /* Tombol CSV di header + di panel Bulk (icon-act) juga lewat setTab,
     supaya transient tersimpan dan riwayat tidak menumpuk. */
  document.querySelectorAll('a.icon-act[href*="nopol-csv"]').forEach(a => {
    a.addEventListener("click", (e) => { if (e) e.preventDefault(); setTab("csv"); });
  });
  /* Header kanan atas sekarang tombol Setelan (gear), bukan CSV lagi. */
  document.querySelectorAll('a.icon-act[data-tab="settings"]').forEach(a => {
    a.addEventListener("click", (e) => { if (e) e.preventDefault(); setTab("settings"); });
  });
  $("btnBulkPickCatalogEmpty").addEventListener("click", () => openCatalogModal("picker", "bulk"));
  if($("btnPlatPickCar")) $("btnPlatPickCar").addEventListener("click", () => openCatalogModal("picker", "bulk"));
  /* Noise dimatikan untuk plat PNG: tekstur sudah ada di dalam PNG-nya.
     Generator tetap dipertahankan (dipakai canvas export bila noise > 0),
     tapi --noise-opacity di DOM selalu 0 agar PNG tidak ditimpa noise CSS. */
  
  (function makeNoise() {
    try {
      const c = document.createElement("canvas");
      c.width = c.height = 128;
      const x = c.getContext("2d");
      const id = x.createImageData(128, 128);
      for (let i = 0; i < id.data.length; i += 4) {
        const v = 120 + Math.floor(Math.random() * 136);
        id.data[i] = id.data[i + 1] = id.data[i + 2] = v;
        id.data[i + 3] = 255;
      }
      x.putImageData(id, 0, 0);
      
      document.documentElement.style.setProperty("--noise-img", "url(" + c.toDataURL("image/png") + ")");
    } catch (e) {}
  })();
  function defaultState(view) {
    return {
      img: null, brand: "", left: "50%", top: "80%", scale: 100, rotate: 0, skewX: 0, skewY: 0,
      noise: 30, blur: 0, radius: 7, borderThickness: 3, nopolSize: 50, tahunSize: 25,
      tinggi: 100, tahunTinggi: 80, thickness: 0, autofit: true, showLogo: true, nopolY: 4, tahunY: -8.5, showDot: true, showFrame: false, emboss: false, kusam: true, lebarNopol: 85, frameW: 105, frameH: 125, hidden: view === "kiri" || view === "kanan", logoX: -2, logoY: -30, logoW: 104, logoH: 150, calibSource: "", calibChecked: false, calibUpdatedAt: 0, calibAiKey: ""
    };
  }
  function freshState(old, img, view) {
    const n = defaultState(view);
    if (old) TEXT_KEYS.forEach(k => { if (old[k] !== undefined) n[k] = old[k]; });
    if (old && old.img) ["left", "top", "scale", "rotate", "skewX", "skewY", "noise", "blur", "radius", "borderThickness", "hidden", "brand", "calibSource", "calibUpdatedAt"].forEach(k => { if (old[k] !== undefined) n[k] = old[k]; });
    n.img = img || null;
    return n;
  }
  const mctx = document.createElement("canvas").getContext("2d");
  function calcFit(str, size, ls, ws, family, on) {
    if (on === false) return size;
    mctx.font = (String(family).indexOf("PlatNomor") >= 0 ? "700 " : "") + size + "px " + family;
    let gw = 0, sp = 0;
    const chars = Array.from(str);
    for (let i = 0; i < chars.length; i++) {
      const c = chars[i];
      gw += mctx.measureText(c).width;
      if (i < chars.length - 1) sp += ls + (c === " " ? ws : 0);
    }
    const maxW = PLATE_W - 8 - FIT_PAD * 2;
    if (gw <= 0 || gw + sp <= maxW) return size;
    return Math.max(4, Math.round(size * (maxW - sp) / gw * 10) / 10);
  }
  function nomorParts(nomor) {
    const t = String(nomor).trim().split(/\s+/).filter(Boolean);
    if (t.length === 0) return [];
    if (t.length === 1) return t;
    if (t.length === 2) return [t[0], t[1]];
    return [t[0], t.slice(1, -1).join(" "), t[t.length - 1]];
  }
  function partW(str, size, p) {
    mctx.font = (String(fontNFor(p)).indexOf("PlatNomor") >= 0 ? "700 " : "") + size + "px " + fontNFor(p);
    const ch = Array.from(str);
    return ch.reduce((a, c) => a + mctx.measureText(c).width, 0) + NOPOL_LS * Math.max(0, ch.length - 1);
  }
  function fitNomor(nomor, size, on, p) {
    if (on === false) return size;
    const parts = nomorParts(nomor);
    if (parts.length < 2) return calcFit(nomor, size, NOPOL_LS, NOPOL_WS, fontNFor(p), true);
    mctx.font = (String(fontNFor(p)).indexOf("PlatNomor") >= 0 ? "700 " : "") + size + "px " + fontNFor(p);
    let gw = 0, sp = 0;
    parts.forEach(pt => {
      const ch = Array.from(pt);
      ch.forEach(c => gw += mctx.measureText(c).width);
      sp += NOPOL_LS * Math.max(0, ch.length - 1);
    });
    const maxW = PLATE_W - 8 - FIT_PAD * 2;
    const gaps = MIN_GAP * (parts.length - 1);
    if (gw <= 0 || gw + sp + gaps <= maxW) return size;
    return Math.max(4, Math.round(size * (maxW - sp - gaps) / gw * 10) / 10);
  }
  function setNomorDOM(el, nomor, justify) {
    const parts = nomorParts(nomor);
    if (justify !== false && parts.length === 2) {
      /* 2 segmen (mis. "S 3 LVI" -> ["S", "3 LVI"]): segmen kiri nempel kiri,
         segmen kanan DI TENGAH plat — bukan di kanan, bukan di-stretch. */
      el.classList.remove("just");
      el.classList.add("just2");
      el.innerHTML = parts.map(x => `<span class="np">${esc(x)}</span>`).join("");
    } else if (justify !== false && parts.length >= 3) {
      el.classList.remove("just2");
      el.classList.add("just");
      el.innerHTML = parts.map(x => `<span class="np">${esc(x)}</span>`).join("");
    } else {
      el.classList.remove("just");
      el.classList.remove("just2");
      el.textContent = nomor;
    }
  }

  function fitSizes(st, p) {
    const sxFit = (Number.isFinite(Number(st.lebarNopol)) ? Number(st.lebarNopol) : 85) / 100;
    const baseN = fitNomor(p.nomor, st.nopolSize, st.autofit, p);
    const nFit = st.autofit === false ? baseN : Math.min(st.nopolSize, Math.max(4, Math.round(baseN / Math.max(0.5, sxFit) * 10) / 10));
    const yFit = calcFit(p.bulan + "•" + p.tahun, st.tahunSize, YEAR_LS, 0, fontYFor(p), st.autofit);
    return { n: nFit, y: yFit };
  }
  let viewData = {};
  VIEWS.forEach(v => viewData[v] = defaultState(v));
  let currentView = "depan";
  let historyBatches = [];
  let bulkItems = [];
  let templateData = null;
  let editorOpen = false;
  let editIndex = -1;
  let bulkStartNumber = 1;
  let plateColorName = "Putih";
  let previewToken = 0;
  let renameIndex = -1;
  let activeVaultIndex = -1;
  let editVaultBatchIdx = -1;
  let editVaultPlateIdx = -1;
  let exporting = false;
  let bulkQ = "";
  let bulkPreviewIndex = -1;
  /* ===== TIPE MOBIL + NAMA VAULT (Vault terkunci) =====
     - activeTipeMobil = tipe dari AI (generate AI / brand template).
     - Header bulk + info tipe di bawah textarea modal bulk SELALU pakai tipe AI.
     - Label di atas plat mini di Bulk dan preview Vault pakai tipe CSV per item saja,
       kosong / ketik manual = "-".
     - Nama vault baru = tipe AI. Fallback kalau AI kosong = tipe CSV terbanyak.
       Vault lama dibiarkan, tidak auto-rename.
     - Export: Hasil > tipe AI / nama vault > tiap tipe CSV (grup case/spasi-insensitive).
       Kalau tipe CSV kosong / sama dengan folder atasnya, foldernya jadi "-".
       Rename manual (nameCustom) tidak ditimpa. */
  let activeTipeMobil = "";
  /* ===== TEMPLATE MOBIL MULTI-MOBIL (Opsi A, ringan) =====
     - 1 template = nama + foto 4 sudut (sudah dikompres max 1000px di readImageFile) + posisi plat per sudut.
     - Bulk hanya punya 1 pilihan template di atas. Semua nopol ikut template itu.
     - Vault tetap simpan salinan templateData per batch (tidak diubah), jadi batch lama aman.
     - Library tersimpan terpisah, tidak menghapus template aktif / bulk saat ganti mobil.
     - Limit 10 hanya warning (askConfirm), bukan blokir. */
  const CAR_TPL_KEY = "platCarTemplatesV1";
  const CAR_TPL_ACTIVE_KEY = "platActiveCarTplId";
  const CAR_TPL_LIMIT = 10;
  let carTemplates = [];
  let activeCarTplId = "";
  let bulkCarTplId = "";
  let carTplBusy = false;
  function cloneTemplateData(data){
    if(!data) return null;
    const out = JSON.parse(JSON.stringify(data));
    delete out._vaultSnapshot;
    return out;
  }
  function vaultSnapshotMeta(){
    const meta = templateData && templateData._vaultSnapshot;
    return meta && VIEWS.some(function(v){ return templateData[v] && templateData[v].img; }) ? meta : null;
  }
  function templateThumb(data){
    if(!data) return "";
    for(const v of VIEWS){ if(data[v] && data[v].img) return data[v].img; }
    return "";
  }
  function bulkCarStatus(){
    const snap = vaultSnapshotMeta();
    if(snap){
      const local = carTemplates.find(function(t){ return t.id === (snap.carTplId || bulkCarTplId || activeCarTplId); }) ||
        (snap.catalogId ? carTemplates.find(function(t){ return t.catalogMeta && t.catalogMeta.catalogId === snap.catalogId; }) : null) || null;
      const catalogId = snap.catalogId || (local && local.catalogMeta && local.catalogMeta.catalogId) || "";
      const name = snap.name || (local && local.name) || brandFromTemplate(templateData) || "Mobil dari Vault";
      const sub = local && catalogId ? "Dari Vault • Snapshot saat disimpan • Terhubung Showroom" :
        local ? "Dari Vault • Snapshot saat disimpan • Mobil lokal" :
        "Dari Vault • Tidak terhubung Showroom";
      return { kind: "vault", name: name, sub: sub, data: templateData, tpl: local, catalogId: catalogId, connected: !!(local && catalogId) };
    }
    const tpl = bulkTpl();
    if(!tpl) return null;
    let sub = carTplViewsCount(tpl) + " sudut";
    try{
      const info = catalogInfoFromData(tpl.data);
      if(info && info.text) sub = info.text;
    }catch(e){}
    const catalogId = (tpl.catalogMeta && tpl.catalogMeta.catalogId) || "";
    return { kind: "local", name: tpl.name || "Mobil", sub: sub, data: tpl.data, tpl: tpl, catalogId: catalogId, connected: !!catalogId };
  }
  function bulkVaultMetaForSave(){
    const status = bulkCarStatus();
    const snap = vaultSnapshotMeta();
    return {
      carTplId: (status && status.tpl ? status.tpl.id : "") || (snap ? snap.carTplId : "") || bulkCarTplId || activeCarTplId || "",
      catalogId: status ? status.catalogId : "",
      carName: status ? status.name : ""
    };
  }
  function bulkTpl(){
    if(bulkCarTplId){
      var _b = carTemplates.find(function(t){ return t.id === bulkCarTplId; });
      if(_b && _b.data) return _b;
    }
    if(activeCarTplId){
      var _a = carTemplates.find(function(t){ return t.id === activeCarTplId; });
      if(_a && _a.data) return _a;
    }
    return null;
  }
  function bulkTemplateData(){
    if(vaultSnapshotMeta()) return templateData;
    var _t = bulkTpl();
    return _t ? _t.data : templateData;
  }
  async function applyBulkCarTpl(id){
    var tpl = carTemplates.find(function(t){ return t.id === id; });
    if(!tpl || !tpl.data) return false;
    var _prevBulkCarTplId = bulkCarTplId;
    var _hadVaultSnapshot = !!vaultSnapshotMeta();
    var _snapViewBulk = JSON.parse(JSON.stringify(viewData));
    var _snapTplBulk = templateData ? JSON.parse(JSON.stringify(templateData)) : null;
    var _snapViewNameBulk = currentView;
    bulkCarTplId = tpl.id;
    activeCarTplId = tpl.id;
    try{ await persistActiveCarTplId(); }catch(e){}
    try{ await lsSet("platBulkCarTplId", bulkCarTplId); }catch(e){}
    try{ setActiveTipe(brandFromTemplate(tpl.data) || tpl.name || ""); }catch(e){}
    updateTemplateUI();
    try{ if(typeof _snapViewBulk !== "undefined"){ viewData = _snapViewBulk; templateData = _snapTplBulk; if(templateData) delete templateData._vaultSnapshot; currentView = _snapViewNameBulk; loadViewState(); } }catch(e){}
    if(_hadVaultSnapshot || (_prevBulkCarTplId && _prevBulkCarTplId !== tpl.id)){
      activeVaultIndex = -1;
      try{ await lsSet("platActiveVaultIndex", -1); }catch(e){}
      if(_hadVaultSnapshot){ try{ await saveTemplate(); }catch(e){} }
      updateTemplateUI();
    }
    showToast('Bulk sekarang pakai "' + tpl.name + '" ✓ Antrean tetap ' + bulkItems.length + ' nopol');
    return true;
  }
  function carTplViewsCount(tpl){
    if(!tpl || !tpl.data) return 0;
    return VIEWS.filter(function(v){ return tpl.data[v] && tpl.data[v].img; }).length;
  }
  function carTplThumb(tpl){
    if(!tpl || !tpl.data) return "";
    for(const v of VIEWS){ if(tpl.data[v] && tpl.data[v].img) return tpl.data[v].img; }
    return "";
  }
  function carTplNameForCurrent(){
    const locked = (typeof catalogLockedNameForAi === "function" ? catalogLockedNameForAi() : "") || "";
    if(locked) return locked;
    const ai = (typeof getAITipe === "function" ? getAITipe() : "") || "";
    if(ai) return ai;
    const b = (typeof brandFromTemplate === "function" ? brandFromTemplate(templateData) : "") || "";
    if(b) return b;
    return "";
  }
  function carTplUniqueName(base){
    let name = String(base || "").trim() || "Mobil Baru";
    const lower = carTemplates.map(function(t){ return String(t.name||"").trim().toLowerCase(); });
    if(lower.indexOf(name.toLowerCase()) === -1) return name;
    let i = 2;
    while(lower.indexOf((name + " " + i).toLowerCase()) !== -1) i++;
    return name + " " + i;
  }
  async function saveCarTemplates(){
    if(await lsSet(CAR_TPL_KEY, carTemplates)){ return true; }
    showToast("Gagal simpan template mobil", true);
    return false;
  }
  async function persistActiveCarTplId(){
    try{ await lsSet(CAR_TPL_ACTIVE_KEY, activeCarTplId || ""); }catch(e){}
  }
  function renderCarTplSelect(){
    const sel = $("carTemplateSelect");
    if(!sel) return;
    const _status = bulkCarStatus();
    const _snapOption = _status && _status.kind === "vault" && !_status.tpl ?
      '<option value="__vault_snapshot__" disabled>' + esc(_status.name) + ' • Dari Vault</option>' : "";
    if(!carTemplates.length){
      if(activeCarTplId && !_status) { activeCarTplId = ""; persistActiveCarTplId(); }
      sel.innerHTML = _snapOption || '<option value="">Belum ada mobil dipilih</option>';
      sel.value = _snapOption ? "__vault_snapshot__" : "";
    } else {
      const _bulk = bulkTpl();
      sel.innerHTML = '<option value="">— Pilih Mobil untuk Bulk —</option>' + _snapOption + carTemplates.map(function(t){
        return '<option value="' + esc(t.id) + '">' + esc(t.name) + ' • ' + carTplViewsCount(t) + ' sudut</option>';
      }).join("");
      sel.value = _bulk ? _bulk.id : (_snapOption ? "__vault_snapshot__" : "");
    }
    const _pk = $("bulkCarPickerBtn");
    if(_pk){
      const _thumb = _status ? templateThumb(_status.data) : "";
      _pk.innerHTML = (_thumb ? '<img src="' + esc(_thumb) + '" alt="">' : '') +
        '<span class="bulk-car-meta"><b>' + esc(_status ? _status.name : "Belum ada mobil dipilih") + '</b><span>' + esc(_status ? _status.sub : "Tap untuk pilih dari katalog") + '</span></span>' +
        '<span class="bulk-car-act">' + (_status ? "Ganti" : "Pilih") + '</span>';
      try{
        const _catalogId = _status ? _status.catalogId : "";
        if(_catalogId) localStorage.setItem("platBulkCatalogId", _catalogId); else localStorage.removeItem("platBulkCatalogId");
      }catch(e){}
    }
    const nameInput = $("carTplNameInput");
    if(nameInput){
      const lockedName = (typeof catalogLockedNameForAi === "function" ? catalogLockedNameForAi() : "") || "";
      nameInput.disabled = !!lockedName;
      nameInput.title = lockedName ? "Nama dari katalog terkunci" : "";
      if(document.activeElement !== nameInput){
        const cur = carTplNameForCurrent();
        if(cur) nameInput.value = cur;
        else if(!nameInput.value) nameInput.value = "";
      }
    }
  }
  function renderCarTplList(){
    const list = $("carTplList");
    const emptyHint = $("carTplEmptyHint");
    if(!list) return;
    if(!carTemplates.length){
      list.innerHTML = "";
      if(emptyHint) emptyHint.hidden = false;
      return;
    }
    if(emptyHint) emptyHint.hidden = true;
    list.innerHTML = carTemplates.map(function(t){
      const thumb = carTplThumb(t);
      const isActive = t.id === bulkCarTplId;
      const _isCatalog = !!(t.catalogMeta && t.catalogMeta.catalogId);
      const _info = (typeof catalogInfoFromData === "function" ? catalogInfoFromData(t.data) : null);
      return '<div class="car-tpl-item" data-car-id="' + esc(t.id) + '">' +
        (thumb ? '<img class="car-tpl-thumb" src="' + thumb + '" alt="">' : '<div class="car-tpl-thumb"></div>') +
        '<div class="car-tpl-meta"><b>Mobil #' + (carTemplates.indexOf(t)+1) + ' \u2022 ' + esc(t.name) + (isActive ? ' \u2022 Aktif' : '') + (_isCatalog ? ' \u2022 Katalog' : '') + '</b><span>' + carTplViewsCount(t) + ' sudut \u2022 ' + esc(t.updatedAt ? new Date(t.updatedAt).toLocaleDateString("id-ID", {day:"numeric", month:"short", year:"numeric"}) : "") + (_info ? '<br>' + esc(_info.text) : '') + '</span></div>' +
        '<div class="car-tpl-actions">' +
          '<button type="button" class="btn btn-accent btn-xs" data-car-act="use" data-id="' + esc(t.id) + '">' + (isActive ? (vaultSnapshotMeta() ? 'Pakai Terbaru' : 'Dipakai') : 'Pakai') + '</button>' +
          '<button type="button" class="car-tpl-x" data-car-act="del" data-id="' + esc(t.id) + '" title="Hapus template" aria-label="Hapus ' + esc(t.name) + '">\u00d7</button>' +
        '</div></div>';
    }).join("");
  }
  async function upsertCurrentAsCarTpl(nameOverride){
    if(!templateData || !VIEWS.some(function(v){ return templateData[v] && templateData[v].img; })) return null;
    const now = Date.now();
    const wantedName = String(nameOverride || carTplNameForCurrent() || "").trim();
    // 0) Mobil dari katalog: nama terkunci, selalu update entry asal.
    if(activeCarTplId && !activeDraftId){
      const cat = carTemplates.find(function(t){ return t.id === activeCarTplId; });
      if(cat && cat.catalogMeta && cat.catalogMeta.catalogId){
        VIEWS.forEach(function(v){ if(templateData[v]) templateData[v].brand = cat.name; });
        cat.data = cloneTemplateData(templateData);
        cat.updatedAt = now;
        if(await saveCarTemplates()){ renderCarTplSelect(); renderCarTplList(); }
        return cat;
      }
    }
    // 1) Kalau sedang aktif, update entry itu (jangan duplikat). Nama dipertahankan kecuali user isi nama baru.
    if(activeCarTplId){
      const ex = carTemplates.find(function(t){ return t.id === activeCarTplId; });
      if(ex && (!wantedName || String(ex.name||"").trim().toLowerCase() === wantedName.toLowerCase())){
        ex.data = cloneTemplateData(templateData);
        if(wantedName) ex.name = wantedName;
        ex.updatedAt = now;
        if(await saveCarTemplates()){ renderCarTplSelect(); renderCarTplList(); }
        return ex;
      }
    }
    // 2) Kalau nama sama persis (case-insensitive), update entry itu.
    if(wantedName && !activeDraftId){
      const same = carTemplates.find(function(t){ return String(t.name||"").trim().toLowerCase() === wantedName.toLowerCase(); });
      if(same){
        same.data = cloneTemplateData(templateData);
        same.updatedAt = now;
        activeCarTplId = same.id;
        await persistActiveCarTplId();
        if(await saveCarTemplates()){ renderCarTplSelect(); renderCarTplList(); }
        return same;
      }
    }
    // 3) Baru: warning kalau sudah >=10, tapi tetap boleh lanjut.
    if(carTemplates.length >= CAR_TPL_LIMIT){
      showToast("Sudah " + carTemplates.length + " template mobil. Hapus yang tidak dipakai biar ringan.");
    }
    const entry = { id: "car_" + now + "_" + Math.random().toString(36).slice(2,7), name: carTplUniqueName(wantedName || ("Mobil Baru " + (carTemplates.length + 1))), data: cloneTemplateData(templateData), createdAt: now, updatedAt: now };
    carTemplates.push(entry);
    activeCarTplId = entry.id;
    await persistActiveCarTplId();
    if(!(await saveCarTemplates())){ carTemplates = carTemplates.filter(function(t){ return t.id !== entry.id; }); return null; }
    renderCarTplSelect(); renderCarTplList();
    return entry;
  }
  async function applyCarTpl(id, opts){
    opts = opts || {};
    const tpl = carTemplates.find(function(t){ return t.id === id; });
    if(!tpl || !tpl.data) { showToast("Mobil tidak ditemukan", true); return false; }
    if(!opts.silent && bulkItems && bulkItems.length){
      const ok = true;
      if(!ok){ renderCarTplSelect(); return false; }
    }
    const prevTpl = templateData;
    templateData = cloneTemplateData(tpl.data);
    VIEWS.forEach(function(v){ viewData[v] = Object.assign(defaultState(), tpl.data[v] || {}); });
    const first = VIEWS.find(function(v){ return viewData[v].img; });
    if(first) currentView = first;
    activeCarTplId = tpl.id;
    bulkCarTplId = tpl.id;
    try{ await lsSet("platBulkCarTplId", bulkCarTplId); }catch(e){}
    await persistActiveCarTplId();
    if(!(await saveTemplate())){ templateData = prevTpl; VIEWS.forEach(function(v){ viewData[v] = Object.assign(defaultState(), (prevTpl && prevTpl[v]) || {}); }); showToast("Gagal memakai mobil ini", true); renderCarTplSelect(); return false; }
    try{ setActiveTipe(tpl.name || ""); }catch(e){}
    editorOpen = false;
    activeVaultIndex = -1;
    try{ await lsSet("platActiveVaultIndex", -1); }catch(e){}
    try{ loadViewState(); }catch(e){}
    updateTemplateUI();
    renderCarTplSelect(); renderCarTplList();
    if(!opts.silent) showToast('Mobil \"' + tpl.name + '\" dipakai di Bulk ✓');
    return true;
  }
  function syncCanvasTabsFromTemplates(){
    if(!carTemplates || !carTemplates.length){ multiMode = false; multiCars = []; multiIndex = 0; try{ multiRender(); }catch(e){} return; }
    multiCars = carTemplates.map(function(tpl, idx){
      return { id: tpl.id, draftId: "", catalogId: (tpl.catalogMeta && tpl.catalogMeta.catalogId) || "", name: tpl.name || ("Mobil #" + (idx+1)), photos: [], data: cloneTemplateData(tpl.data || {}), visited: true };
    });
    var _prevIdx = multiIndex;
    var _ai = multiCars.findIndex(function(c){ return c.id === activeCarTplId; });
    multiIndex = _ai>=0 ? _ai : Math.min(Math.max(0,_prevIdx), multiCars.length-1);
    multiMode = false;
    try{ multiRender(); }catch(e){}
  }
  async function deleteCarTemplateById(id, opts){
    opts=opts||{};
    var tpl=carTemplates.find(function(x){ return x.id===id; }); if(!tpl) return false;
    var _vaultSnapDel = vaultSnapshotMeta();
    var _isVaultSnapLocal = !!(_vaultSnapDel && (_vaultSnapDel.carTplId === id || bulkCarTplId === id || activeCarTplId === id));
    if(!opts.silent){
      var ok=await askConfirm("Hapus Mobil Lokal?", _isVaultSnapLocal ? 'Salinan lokal "'+tpl.name+'" akan dihapus. Antrean Bulk tetap memakai snapshot Vault dan tetap bisa export. Mobil di katalog Showroom dan nopol di Vault tidak ikut terhapus.' : 'Mobil "'+tpl.name+'" akan dihapus dari Bulk. Mobil di katalog Showroom dan nopol di Vault tidak ikut terhapus.', "Hapus Mobil");
      if(!ok) return false;
    }
    var wasActive=(activeCarTplId===id);
    var wasBulk=(bulkCarTplId===id);
    var delIdx=carTemplates.findIndex(function(x){ return x.id===id; });
    carTemplates=carTemplates.filter(function(x){ return x.id!==id; });
    if(!(await saveCarTemplates())) return false;
    if(_isVaultSnapLocal){
      bulkCarTplId=""; activeCarTplId="";
      try{ await lsSet("platBulkCarTplId",""); }catch(e){}
      await persistActiveCarTplId();
      _vaultSnapDel.carTplId=""; _vaultSnapDel.local=false; _vaultSnapDel.connected=false;
      try{ await saveTemplate(); }catch(e){}
      try{ localStorage.removeItem("platBulkCatalogId"); }catch(e){}
      renderCarTplSelect(); renderCarTplList(); multiRender();
      updateTemplateUI(); renderBulk();
      showToast("Mobil lokal dihapus ✓ Bulk tetap pakai snapshot Vault");
      return true;
    }
    if(!carTemplates.length){
      bulkCarTplId=""; try{ await lsSet("platBulkCarTplId",""); }catch(e){}
      templateData=null; bulkItems=[]; activeCarTplId=""; await persistActiveCarTplId();
      multiMode=false; multiCars=[]; multiIndex=0;
      try{ await lsRemove(TEMPLATE_STORAGE_KEY); }catch(e){}
      try{ await lsRemove(BULK_STORAGE_KEY); }catch(e){}
      VIEWS.forEach(function(v){ viewData[v]=defaultState(); });
      renderCarTplSelect(); renderCarTplList(); multiRender();
      updateTemplateUI(); multiRender(); renderBulk();
    } else if(wasActive || wasBulk){
      bulkCarTplId=""; activeCarTplId="";
      try{ await lsSet("platBulkCarTplId",""); }catch(e){}
      await persistActiveCarTplId();
      templateData=null; editorOpen=false; activeTipeMobil="";
      VIEWS.forEach(function(v){ viewData[v]=defaultState(); });
      try{ await lsRemove(TEMPLATE_STORAGE_KEY); }catch(e){}
      try{ localStorage.removeItem("platBulkCatalogId"); }catch(e){}
      syncCanvasTabsFromTemplates();
      renderCarTplSelect(); renderCarTplList(); multiRender(); updateTemplateUI(); renderBulk();
    } else {
      renderCarTplSelect(); renderCarTplList(); multiRender();
    }
    showToast("Mobil lokal dihapus ✓"); return true;
  }
  async function initCarTemplates(){
    try{
      const stored = await lsGet(CAR_TPL_KEY, null);
      carTemplates = Array.isArray(stored) ? stored.filter(function(t){ return t && t.id && t.data; }) : [];
      const storedActive = await lsGet(CAR_TPL_ACTIVE_KEY, "");
      activeCarTplId = typeof storedActive === "string" ? storedActive : "";
      const storedBulk = await lsGet("platBulkCarTplId", "");
      bulkCarTplId = typeof storedBulk === "string" && carTemplates.some(function(t){ return t.id === storedBulk; }) ? storedBulk : activeCarTplId;
      // Migrasi: library kosong tapi sudah ada template aktif lama -> jadikan 1 template, jangan hapus yang lama.
      // Snapshot Vault tidak dimigrasi jadi mobil lokal.
      if(!carTemplates.length && templateData && !vaultSnapshotMeta() && VIEWS.some(function(v){ return templateData[v] && templateData[v].img; })){
        const nm = carTplNameForCurrent() || "Mobil Baru 1";
        const entry = { id: "car_" + Date.now() + "_" + Math.random().toString(36).slice(2,7), name: nm, data: cloneTemplateData(templateData), createdAt: Date.now(), updatedAt: Date.now() };
        carTemplates.push(entry);
        activeCarTplId = entry.id;
        bulkCarTplId = entry.id;
        try{ await lsSet("platBulkCarTplId", bulkCarTplId); }catch(e){}
        await saveCarTemplates();
        await persistActiveCarTplId();
      }
      if(activeCarTplId && !carTemplates.some(function(t){ return t.id === activeCarTplId; })) activeCarTplId = "";
      renderCarTplSelect(); renderCarTplList();
      try{ syncCanvasTabsFromTemplates(); }catch(e){}
      // FIX reload: kalau templateData kosong, kunci kanvas ke mobil aktif/pertama supaya Mobil #1 tidak hilang.
      if(carTemplates.length && !templateData && (activeCarTplId || bulkCarTplId)){
        var _t = carTemplates.find(function(x){ return x.id===bulkCarTplId; }) || carTemplates.find(function(x){ return x.id===activeCarTplId; });
        if(_t && _t.data){
          templateData=cloneTemplateData(_t.data);
          VIEWS.forEach(function(v){ viewData[v]=Object.assign(defaultState(), _t.data[v]||{}); });
          activeCarTplId=_t.id; await persistActiveCarTplId();
          try{ await saveTemplate(); }catch(e){}
        }
      }
    }catch(e){ carTemplates = []; renderCarTplSelect(); }
  }

  /* ===== KATALOG SHOWROOM (Firebase) =====
     - Picker hanya mengambil mobil terpilih ke template lokal (maks. 10 template lokal).
     - Mobil dari katalog menyimpan catalogId; nama dikunci dan tidak ditimpa AI.
     - Simpan ke katalog: foto hanya di-upload ulang kalau berubah.
     - Offline: simpan ke katalog diberi warning dan tidak diproses. */
  let catalogState = { mode: "picker", ready: false, firebasePromise: null, user: null, cars: [], selected: new Set(), query: "", pendingIds: [], busy: false, loading: "", returnTab: "bulk", saveName: "" };
  function catalogNorm(s){ return String(s || "").trim().toLowerCase().replace(/\s+/g, " "); }
  function catalogMetaOf(t){ return (t && t.catalogMeta && t.catalogMeta.catalogId) ? t.catalogMeta : null; }
  function catalogLocalById(catalogId){ return carTemplates.find(function(t){ const m = catalogMetaOf(t); return m && m.catalogId === catalogId; }) || null; }
  function catalogLockedNameForAi(){
    try{
      if(typeof multiMode !== "undefined" && multiMode && multiCars[multiIndex] && multiCars[multiIndex].catalogId) return multiCars[multiIndex].name || "";
    }catch(e){}
    try{ if(typeof activeDraftId !== "undefined" && activeDraftId) return ""; }catch(e){}
    const t = carTemplates.find(function(x){ return x.id === activeCarTplId; });
    return catalogMetaOf(t) ? (t.name || "") : "";
  }
  function catalogOfflineWarn(action){
    if(navigator.onLine === false){ showToast("Offline. " + action + " tidak diproses. Sambungkan internet dulu.", true); return true; }
    return false;
  }
  let catalogWaitDepth = 0, catalogWaitShownAt = 0, catalogWaitHideTimer = 0;
  function catalogShowWait(title, msg){
    catalogWaitDepth++;
    $("waitTitle").textContent = title || "Tunggu sebentar";
    $("waitText").textContent = msg || "Mengambil data dari server…";
    const token = { timer: 0 };
    if($("waitOverlay").classList.contains("open")){ clearTimeout(catalogWaitHideTimer); return token; }
    token.timer = setTimeout(function(){ const overlay = $("waitOverlay"); if(catalogWaitDepth > 0 && !overlay.classList.contains("open")){ catalogWaitShownAt = Date.now(); overlay.classList.add("open"); } }, 600);
    return token;
  }
  function catalogHideWait(shown){
    if(!shown) return;
    if(shown.timer) clearTimeout(shown.timer);
    catalogWaitDepth = Math.max(0, catalogWaitDepth - 1);
    if(catalogWaitDepth) return;
    const overlay = $("waitOverlay"); if(!overlay.classList.contains("open")) return;
    const sisa = Math.max(0, 300 - (Date.now() - catalogWaitShownAt));
    if(!sisa) overlay.classList.remove("open");
    else { clearTimeout(catalogWaitHideTimer); catalogWaitHideTimer = setTimeout(function(){ if(!catalogWaitDepth) overlay.classList.remove("open"); }, sisa); }
  }
  function catalogWithTimeout(promise, ms, msg){
    return Promise.race([promise, new Promise(function(_, reject){ setTimeout(function(){ reject(new Error(msg || "Server lama merespons. Cek koneksi, lalu coba lagi.")); }, ms); })]);
  }
  let catalogLoadingWait = null;
  function catalogSetLoading(text){
    catalogState.loading = text || "";
    if(catalogState.loading){
      if(catalogLoadingWait) $("waitText").textContent = catalogState.loading;
      else catalogLoadingWait = catalogShowWait("Tunggu sebentar", catalogState.loading);
    }else if(catalogLoadingWait){
      catalogHideWait(catalogLoadingWait);
      catalogLoadingWait = null;
    }
    if($("catalogModal") && $("catalogModal").classList.contains("open")) renderCatalogModal();
  }
  function catalogInfoFromMeta(car){
    const photos = Array.isArray(car && car.photosMeta) ? car.photosMeta : [];
    const assigned = VIEWS.filter(function(v){ return photos.some(function(p){ return p && p.side === v; }); });
    const missing = VIEWS.filter(function(v){ return assigned.indexOf(v) === -1; });
    const calib = ["depan", "belakang"].filter(function(v){
      const p = photos.find(function(x){ return x && x.side === v; });
      return p && !(p.calibration && (p.calibration.checked || p.calibration.aiDone || p.calibration.source === "ai" || p.calibration.source === "manual"));
    });
    const backup = photos.filter(function(p){ return p && !p.side; }).length;
    let text = "";
    if(!assigned.length) text = "Belum bisa diambil: sisi foto belum diatur";
    else {
      const parts = [];
      if(missing.length) parts.push("Kurang foto: " + missing.map(function(v){ return VIEW_LABEL[v]; }).join(", "));
      if(calib.length) parts.push("Kalibrasi belum dicek: " + calib.map(function(v){ return VIEW_LABEL[v]; }).join(", "));
      if(backup) parts.push(backup + " foto cadangan");
      text = parts.length ? parts.join(" • ") : "Lengkap • kalibrasi depan/belakang sudah dicek";
    }
    return { assigned: assigned, missing: missing, calib: calib, backup: backup, text: text, canTake: assigned.length > 0 };
  }
  function catalogInfoFromData(data){
    const assigned = VIEWS.filter(function(v){ return data && data[v] && data[v].img; });
    const missing = VIEWS.filter(function(v){ return assigned.indexOf(v) === -1; });
    const calib = ["depan", "belakang"].filter(function(v){ return data && data[v] && data[v].img && !data[v].calibChecked && data[v].calibSource !== "ai" && data[v].calibSource !== "manual"; });
    const parts = [];
    if(missing.length) parts.push("Kurang foto: " + missing.map(function(v){ return VIEW_LABEL[v]; }).join(", "));
    if(calib.length) parts.push("Kalibrasi belum dicek: " + calib.map(function(v){ return VIEW_LABEL[v]; }).join(", "));
    return { assigned: assigned, missing: missing, calib: calib, text: parts.length ? parts.join(" • ") : "Lengkap • kalibrasi depan/belakang sudah dicek" };
  }
  function catalogLoadScript(src){
    return new Promise(function(resolve, reject){
      const ready = src.indexOf("firebase-app") !== -1 ? !!window.firebase
        : src.indexOf("firebase-auth") !== -1 ? !!(window.firebase && window.firebase.auth)
        : src.indexOf("firebase-firestore") !== -1 ? !!(window.firebase && window.firebase.firestore)
        : false;
      const old = document.querySelector('script[src="' + src + '"]');
      if(old && (ready || old.dataset.catalogLoaded === "1")){ old.dataset.catalogLoaded = "1"; resolve(); return; }
      if(old && old.dataset.catalogFailed !== "1"){
        old.addEventListener("load", function(){ old.dataset.catalogLoaded = "1"; resolve(); }, { once: true });
        old.addEventListener("error", function(){ old.dataset.catalogFailed = "1"; reject(new Error("Gagal memuat Firebase. Cek koneksi internet.")); }, { once: true });
        return;
      }
      if(old) old.remove();
      const s = document.createElement("script");
      s.src = src;
      s.onload = function(){ s.dataset.catalogLoaded = "1"; resolve(); };
      s.onerror = function(){ s.dataset.catalogFailed = "1"; reject(new Error("Gagal memuat Firebase. Cek koneksi internet.")); };
      document.head.appendChild(s);
    });
  }
  async function catalogEnsureFirebase(){
    if(catalogState.ready) return true;
    if(catalogState.firebasePromise) return catalogState.firebasePromise;
    catalogState.firebasePromise = catalogEnsureFirebaseOnce().catch(function(e){
      catalogState.firebasePromise = null;
      throw e;
    });
    return catalogState.firebasePromise;
  }
  async function catalogEnsureFirebaseOnce(){
    if(catalogState.ready) return true;
    if(catalogOfflineWarn("Katalog")) throw new Error("Offline");
    const res = await fetch("./firebase.json", { cache: "no-store" });
    if(!res.ok) throw new Error("firebase.json tidak ditemukan di folder yang sama.");
    const cfg = await res.json();
    if(!cfg || !cfg.apiKey || !cfg.authDomain || !cfg.projectId || !cfg.appId || /ISI_|GANTI_|YOUR_/i.test(JSON.stringify(cfg))) throw new Error("firebase.json belum diisi config Firebase yang benar.");
    if(!(window.firebase && firebase.auth && firebase.firestore)){
      await catalogLoadScript("https://www.gstatic.com/firebasejs/10.12.2/firebase-app-compat.js");
      await catalogLoadScript("https://www.gstatic.com/firebasejs/10.12.2/firebase-auth-compat.js");
      await catalogLoadScript("https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore-compat.js");
    }
    if(!(window.firebase && window.firebase.auth && window.firebase.firestore)) throw new Error("Firebase gagal dimuat. Cek koneksi internet, lalu coba lagi.");
    if(!firebase.apps.length) firebase.initializeApp(cfg);
    try{ await firebase.auth().setPersistence(firebase.auth.Auth.Persistence.LOCAL); }catch(e){}
    await new Promise(function(resolve){
      let done = false;
      const finish = function(user){ if(done) return; done = true; catalogState.user = user || null; resolve(); };
      firebase.auth().onAuthStateChanged(function(user){
        catalogState.user = user || null;
        if(!done){ finish(user); return; }
        if($("catalogModal") && $("catalogModal").classList.contains("open")) renderCatalogModal();
        if(user && catalogState.pendingIds.length) catalogImportPending();
      });
      setTimeout(function(){ finish(firebase.auth().currentUser); }, 5000);
    });
    catalogState.ready = true;
    return true;
  }
  function catalogCollection(){
    if(!catalogState.user) throw new Error("Login dulu pakai akun yang sama dengan showroom.");
    return firebase.firestore().collection("users").doc(catalogState.user.uid).collection("cars");
  }
  async function catalogLocalPendingCars(){
    try{
      if(!window.indexedDB) return [];
      if(indexedDB.databases){
        const dbs = await indexedDB.databases();
        if(!dbs.some(function(d){ return d && d.name === "showroomDB"; })) return [];
      }
      return await new Promise(function(resolve){
        let req;
        try{ req = indexedDB.open("showroomDB", 1); }catch(e){ resolve([]); return; }
        req.onerror = function(){ resolve([]); };
        req.onsuccess = function(){
          try{
            const db = req.result;
            if(!db.objectStoreNames.contains("cars")){ db.close(); resolve([]); return; }
            const get = db.transaction("cars", "readonly").objectStore("cars").getAll();
            get.onerror = function(){ db.close(); resolve([]); };
            get.onsuccess = function(){
              const all = get.result || []; db.close();
              resolve(all.filter(function(c){ return c && c._pendingSync && !c.deletedAt; }).map(function(c){
                const photos = Array.isArray(c.photos) ? c.photos : [];
                const front = photos.find(function(p){ return p && p.side === "depan" && p.img; }) || photos.find(function(p){ return p && p.img; });
                return {
                  id: c.id, name: c.name || "Tanpa nama", version: c.version || 1, updatedAt: c.updatedAt || Date.now(),
                  thumbnail: front ? (front.thumb || front.img) : "",
                  photosMeta: photos.map(function(p){ return { id: p.id, fileName: p.fileName, side: p.side || null, thumb: p.thumb || "", hash: p.hash || "", calibration: p.calibration || {}, createdAt: p.createdAt || 0 }; }),
                  _localPending: true, _localPhotos: photos
                };
              }));
            };
          }catch(e){ resolve([]); }
        };
      });
    }catch(e){ return []; }
  }
  async function catalogLocalCarData(car, target){
    const photos = Array.isArray(car._localPhotos) ? car._localPhotos : [];
    const data = {}, metaPhotos = {};
    for(const v of VIEWS){
      const full = photos.find(function(p){ return p && p.side === v && p.img; });
      const base = target && target.data && target.data[v] ? JSON.parse(JSON.stringify(target.data[v])) : defaultState(v);
      if(full){
        const cal = full.calibration || {};
        data[v] = Object.assign(base, {
          img: full.img, brand: car.name || "",
          left: cal.left || "50%", top: cal.top || "80%", scale: Number(cal.scale) || 100,
          rotate: Number(cal.rotate) || 0, skewX: Number(cal.skewX) || 0, skewY: Number(cal.skewY) || 0,
          hidden: (v === "kiri" || v === "kanan") && (!cal.source || cal.source === "none") ? true : !!cal.hidden,
          calibSource: cal.source || "none", calibChecked: !!cal.checked, calibUpdatedAt: cal.updatedAt || 0,
          calibAiKey: cal.source === "ai" ? catalogCalibKey(cal) : ""
        });
        metaPhotos[v] = { photoId: full.id, fileName: full.fileName || (v + ".jpg"), hash: full.hash || "", thumb: full.thumb || "", imgKey: await catalogHashText(full.img), calibration: JSON.parse(JSON.stringify(cal)) };
      }else{
        data[v] = Object.assign(base, { img: null, brand: car.name || "", calibSource: "", calibChecked: false, calibUpdatedAt: 0, calibAiKey: "" });
      }
    }
    data._formDefaults = (target && target.data && target.data._formDefaults) || (templateData && templateData._formDefaults) || currentFormItem();
    data._formDefaults.tipeMobil = car.name || "";
    data._formDefaults.tipeSource = "ai";
    return { data: data, meta: { catalogId: car.id, nameLocked: true, version: car.version || 1, updatedAt: car.updatedAt || Date.now(), photos: metaPhotos } };
  }
  async function catalogFetchCars(){
    await catalogEnsureFirebase();
    if(!catalogState.user){ catalogState.cars = await catalogLocalPendingCars(); return catalogState.cars; }
    const shownWait = catalogShowWait("Tunggu sebentar", "Mengambil daftar mobil dari server…");
    let snap;
    try{ snap = await catalogWithTimeout(catalogCollection().get(), 30000, "Server lama merespons saat mengambil daftar mobil. Cek koneksi, lalu coba lagi."); }
    finally{ catalogHideWait(shownWait); }
    const remote = snap.docs.map(function(d){ return Object.assign({ id: d.id }, d.data() || {}); })
      .filter(function(c){ return !c.deletedAt; })
      .sort(function(a, b){ return String(a.name || "").localeCompare(String(b.name || ""), "id"); });
    const localPending = await catalogLocalPendingCars();
    const localIds = new Set(localPending.map(function(c){ return c.id; }));
    catalogState.cars = localPending.concat(remote.filter(function(c){ return !localIds.has(c.id); }));
    return catalogState.cars;
  }
  function catalogAuthHtml(){
    return '<p class="sheet-text">Login pakai akun yang sama dengan Showroom. Setelah login, satu mobil katalog bisa dipilih untuk Bulk.</p>' +
      '<div class="fld"><label for="catalogEmail">Email</label><input type="email" id="catalogEmail" class="inp" autocomplete="email" placeholder="email@contoh.com"></div>' +
      '<div class="fld"><label for="catalogPass">Password</label><input type="password" id="catalogPass" class="inp" autocomplete="current-password" placeholder="Password"></div>' +
      '<div class="btn-pair"><button type="button" class="btn btn-accent" data-catalog-act="login">Login</button><button type="button" class="btn btn-muted" data-catalog-act="register">Daftar</button></div>';
  }
  function catalogListHtml(){
    const kata = catalogNorm(catalogState.query).replace(/[^a-z0-9]+/g, " ").split(" ").filter(Boolean);
    const cars = catalogState.cars.filter(function(c){ const nama = catalogNorm(c.name).replace(/[^a-z0-9]+/g, " "); return kata.every(function(k){ return nama.indexOf(k) !== -1; }); });
    if(!cars.length) return '<p class="sheet-text">Tidak ada mobil yang cocok.</p>';
    const bulk = bulkTpl();
    const bulkStatus = bulkCarStatus();
    const bulkCatalogId = bulkStatus ? bulkStatus.catalogId : "";
    return cars.map(function(car){
      const info = catalogInfoFromMeta(car);
      const local = catalogLocalById(car.id);
      const isBulk = !!bulkCatalogId && bulkCatalogId === car.id;
      const sameName = !local && carTemplates.some(function(t){ return catalogNorm(t.name) === catalogNorm(car.name); });
      const action = !info.canTake ? "Belum Bisa" : isBulk ? "Perbarui" : bulkStatus ? "Ganti" : "Pilih";
      const metas = Array.isArray(car.photosMeta) ? car.photosMeta : [];
      const frontMeta = metas.find(function(p){ return p && p.side === "depan" && p.thumb; }) || metas.find(function(p){ return p && p.thumb; });
      const thumb = car.thumbnail || (frontMeta ? frontMeta.thumb : "");
      return '<button type="button" class="car-tpl-item catalog-item' + (isBulk ? ' on' : '') + (info.canTake ? '' : ' disabled') + '" data-catalog-pick-id="' + esc(car.id) + '"' + (info.canTake ? '' : ' disabled') + '>' +
        (thumb ? '<img class="car-tpl-thumb" src="' + esc(thumb) + '" alt="" loading="lazy">' : '<div class="car-tpl-thumb" style="display:grid;place-items:center;background:var(--surface-3);color:var(--text-3)">▦</div>') +
        '<div class="car-tpl-meta"><b>' + esc(car.name || "Tanpa nama") + (car._localPending ? ' • Menunggu sinkron' : isBulk ? (bulkStatus && bulkStatus.kind === "vault" ? ' • Snapshot Vault di Bulk' : ' • Sedang di Bulk') : sameName ? ' • Nama sama dengan mobil lokal' : '') + '</b><span>' + esc((car._localPending ? 'Dari antrean offline Showroom • ' : '') + info.text) + '</span></div>' +
        '<span class="catalog-pick-act">' + action + '</span>' +
      '</button>';
    }).join("");
  }
  function catalogPickerHtml(){
    return '<p class="sheet-text">Tap satu mobil untuk memasukkannya ke Bulk. Mobil yang sedang dipakai akan diganti, antrean nopol tetap <b>' + bulkItems.length + ' nopol</b>.</p>' +
      (catalogState.pendingIds.length ? '<p class="catalog-note">1 mobil dikirim dari Showroom. Login dulu, mobilnya langsung masuk Bulk.</p>' : '') +
      '<div class="fld"><label for="catalogSearch">Cari mobil</label><input type="search" id="catalogSearch" class="inp" placeholder="Cari tipe mobil…" value="' + esc(catalogState.query) + '" autocomplete="off"></div>' +
      '<div id="catalogList" class="queue-list">' + catalogListHtml() + '</div>' +
      '<div class="btn-pair gap-ts"><button type="button" class="btn btn-muted" data-catalog-act="refresh">Refresh</button><button type="button" class="btn btn-muted" data-catalog-act="open-showroom">Buka Showroom</button></div>' +
      (catalogState.user ? '<p class="sheet-text" style="margin-top:10px">Login sebagai ' + esc(catalogState.user.email || "") + ' • <button type="button" class="catalog-link" data-catalog-act="logout">Logout</button></p>' : '<p class="catalog-note">Mobil yang menunggu sinkron bisa langsung dipakai di Bulk. Mobil katalog lain butuh internet dan login. <button type="button" class="catalog-link" data-catalog-act="show-login">Login</button></p>');
  }
  function catalogDataImagesMatch(a, b){
    return VIEWS.every(function(v){ return ((a && a[v] && a[v].img) || "") === ((b && b[v] && b[v].img) || ""); });
  }
  function catalogCurrentSource(){
    try{ if(typeof multiMode !== "undefined" && multiMode) return { error: "Mode Atur Semua aktif. Simpan ke katalog satu-satu setelah Simpan Semua Template / keluar mode ini." }; }catch(e){}
    const useView = !templateData || editorOpen;
    const data = useView ? viewData : templateData;
    if(!data || !VIEWS.some(function(v){ return data[v] && data[v].img; })) return { error: "Belum ada foto mobil aktif untuk disimpan ke katalog." };
    let entry = null;
    let draft = false;
    try{ draft = !!(typeof activeDraftId !== "undefined" && activeDraftId); }catch(e){}
    if(!draft){
      const ref = templateData || data;
      const candidates = carTemplates.filter(function(t){ return catalogDataImagesMatch(t.data, ref); });
      entry = candidates.find(function(t){ return t.id === activeCarTplId; }) || candidates[0] || (editorOpen ? carTemplates.find(function(t){ return t.id === activeCarTplId; }) : null) || null;
    }
    return { data: cloneTemplateData(data), entry: entry, meta: catalogMetaOf(entry) };
  }
  function catalogSaveHtml(){
    const src = catalogCurrentSource();
    if(src.error) return '<p class="sheet-text">' + esc(src.error) + '</p>';
    const info = catalogInfoFromData(src.data);
    const locked = !!src.meta;
    if(!catalogState.saveName) catalogState.saveName = locked ? src.entry.name : (brandFromTemplate(src.data) || activeTipeMobil || (src.entry && src.entry.name) || "");
    return '<p class="sheet-text">' + (locked ? 'Mobil ini berasal dari katalog. Nama terkunci, perubahan kalibrasi akan meng-update mobil yang sama. Foto hanya di-upload ulang kalau berubah.' : 'Nama awal bisa dari AI / brand. Cek dan betulkan dulu sebelum disimpan. Setelah masuk katalog, nama ini terkunci dan tidak ditimpa AI.') + '</p>' +
      '<div class="fld"><label for="catalogSaveName">Nama mobil di katalog</label><input type="text" id="catalogSaveName" class="inp" maxlength="80" autocomplete="off" value="' + esc(catalogState.saveName) + '"' + (locked ? ' disabled' : '') + ' placeholder="Contoh: Toyota Avanza"></div>' +
      '<p class="catalog-note">' + esc(info.text) + '</p>' +
      '<div class="btn-pair"><button type="button" class="btn btn-muted" data-catalog-act="close">Batal</button><button type="button" class="btn btn-accent" data-catalog-act="save">Simpan ke Katalog</button></div>' +
      '<p class="sheet-text" style="margin-top:10px">Login sebagai ' + esc(catalogState.user.email || "") + ' • <button type="button" class="catalog-link" data-catalog-act="logout">Logout</button></p>';
  }
  function renderCatalogModal(){
    const title = $("catalogTitle"), body = $("catalogBody");
    if(!title || !body) return;
    title.textContent = catalogState.mode === "save" ? "Simpan ke Katalog" : "Pilih Mobil dari Katalog";
    if(navigator.onLine === false && catalogState.mode === "picker" && catalogState.cars.some(function(c){ return c._localPending; })){ body.innerHTML = catalogPickerHtml(); return; }
    if(navigator.onLine === false){ body.innerHTML = '<p class="catalog-note warn">Offline dan belum ada mobil menunggu sinkron di perangkat ini. Sambungkan internet dulu, lalu buka lagi.</p>'; return; }
    if(catalogState.loading) return;
    if(!catalogState.user && catalogState.mode === "picker" && catalogState.cars.some(function(c){ return c._localPending; })){ body.innerHTML = catalogPickerHtml(); return; }
    if(!catalogState.user){ body.innerHTML = catalogAuthHtml(); return; }
    body.innerHTML = catalogState.mode === "save" ? catalogSaveHtml() : catalogPickerHtml();
  }
  async function openCatalogModal(mode, returnTab){
    if(catalogState.loading) return;
    catalogState.mode = mode || "picker";
    catalogState.returnTab = returnTab || "bulk";
    if(catalogState.mode === "save"){
      if(catalogOfflineWarn("Simpan ke katalog")) return;
      const src = catalogCurrentSource();
      if(src.error){ showToast(src.error, true); return; }
      catalogState.saveName = "";
    }
    if(catalogState.mode === "picker" && catalogState.pendingIds.length){
      const localPending = await catalogLocalPendingCars();
      if(localPending.some(function(c){ return c.id === catalogState.pendingIds[0]; })){
        await catalogImportCars(catalogState.pendingIds.slice());
        return;
      }
      /* Kiriman dari showroom: jangan buka modal picker dulu.
         Modal hanya muncul kalau belum login, atau konfirmasi nama sama. */
      catalogSetLoading("Menghubungkan ke server…");
      try{
        await catalogEnsureFirebase();
        if(catalogState.user){
          const ok = await catalogImportPending();
          if(!ok){ catalogState.pendingIds = []; catalogSetLoading(""); }
          return;
        }
      }catch(e){
        if(!e || e.message !== "Offline") showToast((e && e.message) || "Katalog gagal dibuka", true);
      }
      catalogSetLoading("");
      if(navigator.onLine === false) catalogState.cars = localPending;
      openSheet("catalogModal");
      renderCatalogModal();
      return;
    }
    if(catalogState.mode === "picker" && navigator.onLine === false){
      catalogState.cars = await catalogLocalPendingCars();
      openSheet("catalogModal");
      renderCatalogModal();
      return;
    }
    if(catalogState.mode === "picker") catalogState.cars = await catalogLocalPendingCars();
    catalogSetLoading("Menyinkronkan Server… Mohon menunggu, sedang memuat katalog.");
    try{
      await catalogEnsureFirebase();
      if(catalogState.user && catalogState.mode === "picker"){
        catalogSetLoading("Sedang memuat daftar mobil dari katalog… Mohon menunggu.");
        await catalogFetchCars();
      }
    }catch(e){ showToast(e.message || "Katalog gagal dibuka", true); }
    catalogSetLoading("");
    renderCatalogModal();
    openSheet("catalogModal");
  }
  async function catalogAuth(action){
    const email = ($("catalogEmail") && $("catalogEmail").value || "").trim();
    const pass = $("catalogPass") && $("catalogPass").value || "";
    if(!email || !pass) return showToast("Email dan password wajib diisi", true);
    const shownWait = catalogShowWait("Tunggu sebentar", action === "login" ? "Login ke server…" : "Mendaftarkan akun ke server…");
    let importStarted = false;
    try{
      catalogSetLoading("Menyinkronkan Server… Mohon menunggu.");
      await catalogEnsureFirebase();
      if(action === "login") await catalogWithTimeout(firebase.auth().signInWithEmailAndPassword(email, pass), 30000, "Server lama merespons saat login. Cek koneksi, lalu coba lagi.");
      else await catalogWithTimeout(firebase.auth().createUserWithEmailAndPassword(email, pass), 30000, "Server lama merespons saat daftar. Cek koneksi, lalu coba lagi.");
      catalogState.user = firebase.auth().currentUser;
      showToast("Login katalog berhasil ✓");
      if(catalogState.pendingIds.length){ importStarted = true; catalogImportPending(); return; }
      if(catalogState.mode === "picker"){
        catalogSetLoading("Sedang memuat daftar mobil dari katalog… Mohon menunggu.");
        await catalogFetchCars();
      }
    }catch(e){ showToast(e.message || "Login gagal", true); }
    finally{ if(!importStarted) catalogSetLoading(""); catalogHideWait(shownWait); }
  }
  async function catalogHashText(s){
    try{
      if(crypto.subtle && window.TextEncoder){
        const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(String(s)));
        return Array.from(new Uint8Array(buf)).map(function(x){ return x.toString(16).padStart(2, "0"); }).join("").slice(0, 40);
      }
    }catch(e){}
    let h1 = 2166136261, h2 = 42424242;
    const str = String(s);
    for(let i = 0; i < str.length; i++){ const c = str.charCodeAt(i); h1 = Math.imul(h1 ^ c, 16777619); h2 = Math.imul(h2 ^ c, 1597334677); }
    return ("h" + str.length + "-" + (h1 >>> 0).toString(16) + (h2 >>> 0).toString(16)).slice(0, 40);
  }
  function catalogUid(){
    try{ if(crypto.randomUUID) return crypto.randomUUID(); }catch(e){}
    return "photo_" + Date.now() + "_" + Math.random().toString(36).slice(2, 10);
  }
  function catalogCalibFields(st){
    return { left: st.left || "50%", top: st.top || "80%", scale: Number(st.scale) || 100, rotate: Number(st.rotate) || 0, skewX: Number(st.skewX) || 0, skewY: Number(st.skewY) || 0, hidden: !!st.hidden };
  }
  function catalogCalibKey(st){ const c = catalogCalibFields(st); return [c.left, c.top, c.scale, c.rotate, c.skewX, c.skewY, c.hidden ? 1 : 0].join("|"); }
  async function catalogDownloadCar(car, target){
    const shownWait = catalogShowWait("Tunggu sebentar", "Mengambil foto " + (car.name || "mobil") + " dari server…");
    let snap;
    try{ snap = await catalogWithTimeout(catalogCollection().doc(car.id).collection("photos").get(), 45000, "Server lama merespons saat mengambil foto " + (car.name || "mobil") + ". Cek koneksi, lalu coba lagi."); }
    finally{ catalogHideWait(shownWait); }
    const photos = snap.docs.map(function(d){ return Object.assign({ id: d.id }, d.data() || {}); });
    const data = {}, metaPhotos = {};
    for(const v of VIEWS){
      const meta = (car.photosMeta || []).find(function(p){ return p && p.side === v; });
      const full = photos.find(function(p){ return meta && p.id === meta.id; }) || photos.find(function(p){ return p.side === v; });
      const base = target && target.data && target.data[v] ? JSON.parse(JSON.stringify(target.data[v])) : defaultState(v);
      if(full && full.img){
        const cal = full.calibration || (meta && meta.calibration) || {};
        data[v] = Object.assign(base, {
          img: full.img, brand: car.name || "",
          left: cal.left || "50%", top: cal.top || "80%", scale: Number(cal.scale) || 100,
          rotate: Number(cal.rotate) || 0, skewX: Number(cal.skewX) || 0, skewY: Number(cal.skewY) || 0, hidden: (v === "kiri" || v === "kanan") && (!cal.source || cal.source === "none") ? true : !!cal.hidden,
          calibSource: cal.source || "none", calibChecked: !!cal.checked, calibUpdatedAt: cal.updatedAt || 0, calibAiKey: cal.source === "ai" ? catalogCalibKey(cal) : ""
        });
        metaPhotos[v] = { photoId: full.id, fileName: full.fileName || (meta && meta.fileName) || (v + ".jpg"), hash: full.hash || (meta && meta.hash) || "", thumb: full.thumb || (meta && meta.thumb) || "", imgKey: await catalogHashText(full.img), calibration: JSON.parse(JSON.stringify(cal)) };
      } else {
        data[v] = Object.assign(base, { img: null, brand: car.name || "", calibSource: "", calibChecked: false, calibUpdatedAt: 0, calibAiKey: "" });
      }
    }
    data._formDefaults = (target && target.data && target.data._formDefaults) || (templateData && templateData._formDefaults) || currentFormItem();
    data._formDefaults.tipeMobil = car.name || "";
    data._formDefaults.tipeSource = "ai";
    return { data: data, meta: { catalogId: car.id, nameLocked: true, version: car.version || 1, updatedAt: car.updatedAt || Date.now(), photos: metaPhotos } };
  }
  async function catalogChooseLocalDuplicate(car){
    if(await askConfirm("Nama Sama di Kanvas", '"' + car.name + '" sudah ada di Kanvas, tapi bukan mobil katalog yang sama. Update template lama dengan foto dari katalog?', "Update Template Lama")) return "update";
    if(await askConfirm("Buat Salinan?", 'Mobil katalog "' + car.name + '" akan masuk sebagai salinan dengan nama berbeda. Template lama tidak diubah.', "Buat Salinan")) return "copy";
    return "skip";
  }
  async function catalogImportCars(ids){
    ids = (Array.isArray(ids) ? ids : []).slice(0, 1);
    if(catalogState.busy) return false;
    const localPending = await catalogLocalPendingCars();
    const localCars = ids.map(function(id){ return localPending.find(function(c){ return c.id === id; }); }).filter(Boolean);
    const localOnly = !!ids.length && localCars.length === ids.length;
    if(!localOnly && catalogOfflineWarn("Ambil mobil dari katalog")) return false;
    catalogState.busy = true;
    catalogSetLoading(localOnly ? "Memasukkan mobil antrean offline ke Bulk…" : "Menyinkronkan Server… Mohon menunggu.");
    try{
      let cars;
      if(localOnly){
        cars = localCars;
      }else{
        await catalogEnsureFirebase();
        if(!catalogState.user){ catalogState.pendingIds = ids.slice(); catalogSetLoading(""); showToast("Login dulu, mobil dari Showroom langsung masuk Bulk setelah login.", true); return false; }
        catalogSetLoading("Sedang memuat data mobil dari katalog… Mohon menunggu.");
        const fresh = await catalogFetchCars();
        cars = ids.map(function(id){ return fresh.find(function(c){ return c.id === id; }); }).filter(Boolean);
      }
      if(!cars.length) throw new Error("Mobil dari katalog tidak ditemukan / sudah dihapus.");
      const plans = [], skipped = [];
      for(const car of cars){
        const info = catalogInfoFromMeta(car);
        if(!info.canTake){ skipped.push(car.name + " (sisi foto belum diatur)"); continue; }
        const byId = catalogLocalById(car.id);
        const byName = byId ? null : carTemplates.find(function(t){ return catalogNorm(t.name) === catalogNorm(car.name); });
        let action = "new", target = null;
        if(byId){ action = "update"; target = byId; }
        else if(byName){
          catalogSetLoading("");
          const choice = await catalogChooseLocalDuplicate(car);
          if(choice === "skip"){ skipped.push(car.name + " (dilewati)"); continue; }
          action = choice; target = choice === "update" ? byName : null;
          catalogSetLoading("Sedang mengambil foto dari katalog… Mohon menunggu.");
        }
        plans.push({ car: car, action: action, target: target });
      }
      if(!plans.length){ showToast("Tidak ada mobil yang diambil. " + skipped.join(", "), true); renderCatalogModal(); return false; }
      const prevBulkTplId = bulkTpl() ? bulkTpl().id : "";
      for(let i = 0; i < plans.length; i++){
        const plan = plans[i];
        catalogSetLoading("Sedang mengambil foto dari katalog (" + (i + 1) + "/" + plans.length + "): " + (plan.car.name || "Mobil") + "… Mohon menunggu.");
        const got = plan.car._localPending ? await catalogLocalCarData(plan.car, plan.target) : await catalogDownloadCar(plan.car, plan.target);
        plan.data = got.data; plan.meta = got.meta;
      }
      catalogSetLoading("Sedang memasukkan mobil ke Bulk… Mohon menunggu.");
      const before = JSON.parse(JSON.stringify(carTemplates));
      const importedIds = [];
      try{
        const now = Date.now();
        plans.forEach(function(plan){
          if(plan.action === "update" && plan.target){
            plan.target.name = plan.car.name || plan.target.name;
            plan.target.data = plan.data;
            plan.target.catalogMeta = plan.meta;
            plan.target.updatedAt = now;
            importedIds.push(plan.target.id);
          } else {
            const entry = {
              id: "car_" + now + "_" + Math.random().toString(36).slice(2, 8),
              name: plan.action === "copy" ? carTplUniqueName(plan.car.name || "Mobil Katalog") : (plan.car.name || "Mobil Katalog"),
              data: plan.data,
              catalogMeta: plan.action === "copy" ? { sourceCatalogId: plan.car.id } : plan.meta,
              createdAt: now, updatedAt: now
            };
            carTemplates.push(entry);
            importedIds.push(entry.id);
          }
        });
        if(prevBulkTplId && importedIds[0] && prevBulkTplId !== importedIds[0]){
          carTemplates = carTemplates.filter(function(t){ return t.id !== prevBulkTplId; });
        }
        if(!(await saveCarTemplates())) throw new Error("Gagal simpan mobil Bulk. Memori penuh?");
      }catch(e){ carTemplates = before; renderCarTplSelect(); renderCarTplList(); throw e; }
      catalogState.selected.clear();
      catalogState.pendingIds = [];
      renderCarTplSelect(); renderCarTplList();
      try{ syncCanvasTabsFromTemplates(); }catch(e){}
      if(!importedIds[0]){
        renderCatalogModal();
        showToast("Mobil Bulk tidak diganti.");
        return true;
      }
      await applyCarTpl(importedIds[0], { silent: true });
      if($("catalogModal").classList.contains("open")) closeSheet("catalogModal");
      setTab("bulk");
      const _pickedName = plans[0] && plans[0].car ? (plans[0].car.name || "Mobil") : "Mobil";
      const _refreshed = !!prevBulkTplId && importedIds[0] === prevBulkTplId;
      showToast((_refreshed ? "Bulk diperbarui dari katalog: " : "Bulk sekarang pakai ") + _pickedName + " ✓ Antrean tetap " + bulkItems.length + " nopol." + (plans[0] && plans[0].car && plans[0].car._localPending ? " Mobil ini masih menunggu sinkron dari Showroom." : "") + (skipped.length ? " Dilewati: " + skipped.join(", ") : ""));
      return true;
    }catch(e){ showToast(e.message || "Gagal ambil mobil dari katalog", true); renderCatalogModal(); return false; }
    finally{ catalogState.busy = false; catalogSetLoading(""); }
  }
  async function catalogImportPending(){
    if(!catalogState.pendingIds.length || catalogState.busy) return false;
    const ids = catalogState.pendingIds.slice();
    if(navigator.onLine === false || !catalogState.user){
      const localPending = await catalogLocalPendingCars();
      if(localPending.some(function(c){ return c.id === ids[0]; })) return await catalogImportCars(ids);
      renderCatalogModal(); return false;
    }
    return await catalogImportCars(ids);
  }
  function catalogMakeThumb(dataUrl){
    return new Promise(function(resolve){
      const img = new Image();
      img.onload = function(){
        try{
          const scale = Math.min(1, 360 / img.naturalWidth, 360 / img.naturalHeight);
          const c = document.createElement("canvas");
          c.width = Math.max(1, Math.round(img.naturalWidth * scale));
          c.height = Math.max(1, Math.round(img.naturalHeight * scale));
          const x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height);
          resolve(c.toDataURL("image/jpeg", 0.72));
        }catch(e){ resolve(dataUrl); }
      };
      img.onerror = function(){ resolve(dataUrl); };
      img.src = dataUrl;
    });
  }
  function catalogCalibrationForSave(st, baseline){
    const fields = catalogCalibFields(st);
    const now = Date.now();
    const changed = !baseline || catalogCalibKey(fields) !== catalogCalibKey(baseline);
    if(st.calibSource === "ai" && (!st.calibAiKey || st.calibAiKey === catalogCalibKey(fields))){
      return Object.assign({}, fields, { source: "ai", checked: false, aiStatus: "ai", updatedAt: st.calibUpdatedAt || now });
    }
    if(!changed && baseline) return Object.assign({}, fields, { source: baseline.source || "none", checked: !!baseline.checked, aiStatus: baseline.aiStatus || "none", updatedAt: baseline.updatedAt || now });
    const d = defaultState();
    if(!baseline && catalogCalibKey(fields) === catalogCalibKey(d)) return Object.assign({}, fields, { source: "none", checked: false, aiStatus: "none", updatedAt: now });
    return Object.assign({}, fields, { source: "manual", checked: true, aiStatus: "none", updatedAt: now });
  }
  async function catalogChooseDuplicate(name){
    if(await askConfirm("Nama Sudah Ada di Katalog", '"' + name + '" sudah ada di katalog. Update mobil lama? Foto sisi yang sama diganti, foto cadangan lama tetap disimpan.', "Update Mobil Lama")) return "update";
    if(await askConfirm("Simpan Sebagai Mobil Baru?", 'Nama "' + name + '" akan tetap sama dengan mobil katalog lama.', "Simpan Sebagai Baru")) return "new";
    return "cancel";
  }
  async function catalogSaveCurrent(){
    if(catalogState.busy) return;
    if(catalogOfflineWarn("Simpan ke katalog")) return;
    const src = catalogCurrentSource();
    if(src.error) return showToast(src.error, true);
    const nameInput = $("catalogSaveName");
    const name = src.meta ? src.entry.name : String((nameInput && nameInput.value) || "").trim();
    if(!name) return showToast("Nama mobil wajib diisi. Cek nama dari AI dulu.", true);
    catalogState.busy = true;
    try{
      await catalogEnsureFirebase();
      if(!catalogState.user){ renderCatalogModal(); return showToast("Login dulu pakai akun showroom.", true); }
      if(catalogOfflineWarn("Simpan ke katalog")) return;
      const cars = await catalogFetchCars();
      let targetCar = null, targetId = src.meta ? src.meta.catalogId : "";
      if(targetId){
        targetCar = cars.find(function(c){ return c.id === targetId; }) || null;
        if(!targetCar){
          if(!(await askConfirm("Mobil Asal Tidak Ada", "Mobil asal di katalog sudah dihapus / tidak ditemukan. Simpan sebagai mobil baru dengan nama yang sama?", "Simpan Baru"))) return;
          targetId = "";
        }
      }
      if(!targetId){
        const dup = cars.find(function(c){ return catalogNorm(c.name) === catalogNorm(name); });
        if(dup){
          const choice = await catalogChooseDuplicate(name);
          if(choice === "cancel") return;
          if(choice === "update"){ targetCar = dup; targetId = dup.id; }
        }
      }
      if(!targetId) targetId = catalogUid();
      let localEntry = src.entry || catalogLocalById(targetId) || null;
      if(!localEntry && carTemplates.length >= CAR_TPL_LIMIT){
        if(!(await askConfirm("Template Kanvas Penuh", "Template lokal sudah " + carTemplates.length + "/" + CAR_TPL_LIMIT + ". Mobil tetap bisa disimpan ke katalog, tapi tidak ditambah sebagai template Kanvas. Lanjutkan?", "Tetap Simpan"))) return;
      }
      const now = Date.now();
      const photosMeta = JSON.parse(JSON.stringify((targetCar && targetCar.photosMeta) || []));
      const metaPhotos = {};
      const batch = firebase.firestore().batch();
      const carRef = catalogCollection().doc(targetId);
      for(const v of VIEWS){
        const st = src.data[v];
        const existingIdx = photosMeta.findIndex(function(p){ return p && p.side === v; });
        const existing = existingIdx >= 0 ? photosMeta[existingIdx] : null;
        const baselineMeta = src.meta && src.meta.catalogId === targetId && src.meta.photos ? src.meta.photos[v] : null;
        if(st && st.img){
          const imgKey = await catalogHashText(st.img);
          const unchanged = !!(existing && baselineMeta && baselineMeta.photoId === existing.id && baselineMeta.imgKey === imgKey);
          const calibration = catalogCalibrationForSave(st, (baselineMeta && baselineMeta.calibration) || (existing && existing.calibration) || null);
          const photoId = (existing && existing.id) || (baselineMeta && baselineMeta.photoId) || catalogUid();
          const thumb = unchanged && existing.thumb ? existing.thumb : await catalogMakeThumb(st.img);
          const fileName = (existing && existing.fileName) || (baselineMeta && baselineMeta.fileName) || (v + ".jpg");
          const hash = unchanged && existing.hash ? existing.hash : imgKey;
          const createdAt = (existing && existing.createdAt) || now;
          const metaPhoto = { id: photoId, fileName: fileName, side: v, thumb: thumb, hash: hash, calibration: calibration, createdAt: createdAt };
          if(existingIdx >= 0) photosMeta[existingIdx] = metaPhoto; else photosMeta.push(metaPhoto);
          const photoDoc = { id: photoId, fileName: fileName, side: v, thumb: thumb, hash: hash, calibration: calibration, createdAt: createdAt };
          if(!unchanged) photoDoc.img = st.img;
          batch.set(carRef.collection("photos").doc(photoId), photoDoc, { merge: true });
          metaPhotos[v] = { photoId: photoId, fileName: fileName, hash: hash, thumb: thumb, imgKey: imgKey, calibration: JSON.parse(JSON.stringify(calibration)) };
        } else if(existing){
          existing.side = null;
          batch.set(carRef.collection("photos").doc(existing.id), { side: null, calibration: existing.calibration || catalogCalibrationForSave(defaultState(), null) }, { merge: true });
        }
      }
      const thumbMeta = photosMeta.find(function(p){ return p.side === "depan"; }) || photosMeta.find(function(p){ return p.side; }) || photosMeta[0];
      const version = ((targetCar && targetCar.version) || 0) + 1;
      batch.set(carRef, {
        name: name, searchName: catalogNorm(name), nameSource: "gudang",
        thumbnail: thumbMeta ? thumbMeta.thumb : "", photosMeta: photosMeta,
        version: version, createdAt: (targetCar && targetCar.createdAt) || now, updatedAt: now, deletedAt: null
      }, { merge: true });
      if(catalogOfflineWarn("Simpan ke katalog")) return;
      const shownWait = catalogShowWait("Tunggu sebentar", "Menyimpan " + name + " ke server…");
      try{ await catalogWithTimeout(batch.commit(), 45000, "Server lama merespons saat menyimpan ke katalog. Cek koneksi, lalu coba lagi."); }
      finally{ catalogHideWait(shownWait); }
      const data = JSON.parse(JSON.stringify(src.data));
      VIEWS.forEach(function(v){
        data[v].brand = name;
        const mp = metaPhotos[v];
        if(mp){ data[v].calibSource = mp.calibration.source; data[v].calibChecked = !!mp.calibration.checked; data[v].calibUpdatedAt = mp.calibration.updatedAt; data[v].calibAiKey = mp.calibration.source === "ai" ? catalogCalibKey(mp.calibration) : ""; }
      });
      data._formDefaults = currentFormItem();
      data._formDefaults.tipeMobil = name;
      data._formDefaults.tipeSource = "ai";
      const meta = { catalogId: targetId, nameLocked: true, version: version, updatedAt: now, photos: metaPhotos };
      if(!localEntry && carTemplates.length < CAR_TPL_LIMIT){
        localEntry = { id: "car_" + now + "_" + Math.random().toString(36).slice(2, 8), name: name, data: data, catalogMeta: meta, createdAt: now, updatedAt: now };
        carTemplates.push(localEntry);
      } else if(localEntry){
        localEntry.name = name; localEntry.data = data; localEntry.catalogMeta = meta; localEntry.updatedAt = now;
      }
      templateData = JSON.parse(JSON.stringify(data));
      VIEWS.forEach(function(v){ viewData[v] = Object.assign(defaultState(), data[v] || {}); });
      if(localEntry){
        activeCarTplId = localEntry.id; bulkCarTplId = localEntry.id;
        await persistActiveCarTplId();
        try{ await lsSet("platBulkCarTplId", bulkCarTplId); }catch(e){}
      }
      await saveTemplate();
      await saveCarTemplates();
      setActiveTipe(name);
      editorOpen = false;
      renderCarTplSelect(); renderCarTplList();
      try{ syncCanvasTabsFromTemplates(); }catch(e){}
      try{ loadViewState(); }catch(e){}
      updateTemplateUI();
      closeSheet("catalogModal");
      showToast('"' + name + '" tersimpan ke katalog ✓' + (localEntry ? "" : " Template Kanvas penuh, jadi tidak ditambah ke Kanvas."));
    }catch(e){ showToast(e.message || "Gagal simpan ke katalog", true); }
    finally{ catalogState.busy = false; }
  }
  function catalogHandlePendingSend(){
    let ids = [];
    try{
      const q = new URLSearchParams(location.search);
      ids = String(q.get("catalogIds") || "").split(",").map(function(x){ return x.trim(); }).filter(Boolean);
      if(ids.length){ q.delete("catalogIds"); const qs = q.toString(); history.replaceState(null, "", location.pathname + (qs ? "?" + qs : "") + location.hash); }
    }catch(e){}
    if(!ids.length){
      try{ ids = JSON.parse(sessionStorage.getItem("nopolCatalogSendIds") || "[]"); sessionStorage.removeItem("nopolCatalogSendIds"); }catch(e){}
    }
    if(Array.isArray(ids) && ids.length){
      catalogState.pendingIds = ids.slice(0, 1);
      catalogState.selected.clear();
      openCatalogModal("picker", "bulk");
    }
  }
  /* INTEGRASI SHOWROOM: dulu lewat location.replace("./index.html?catalogIds=..."), kini lewat event */
  window.addEventListener("showroom:send", async function(){ try{ await setTab("bulk"); }catch(e){} catalogHandlePendingSend(); });
  window.addEventListener("showroom:goto", function(e){ setTab((e && e.detail) || "showroom"); });
  (function bindCatalogEvents(){
    const pickBtn = $("btnCatalogPicker"); if(pickBtn) pickBtn.addEventListener("click", function(){ openCatalogModal("picker", "bulk"); });
    const closeCatalogBtn = $("closeCatalogBtn"); if(closeCatalogBtn) closeCatalogBtn.addEventListener("click", function(){ closeSheet("catalogModal"); });
    const saveBtn = $("btnCatalogSave"); if(saveBtn) saveBtn.addEventListener("click", function(){ openCatalogModal("save", "studio"); });
    const pickBulk = $("btnCatalogPickerBulk"); if(pickBulk) pickBulk.addEventListener("click", function(){ closeSheet("carTplModal"); openCatalogModal("picker", "bulk"); });
    const openBulk = $("btnOpenShowroomBulk"); if(openBulk) openBulk.addEventListener("click", async function(){ try{ await persistTransient(); }catch(e){} closeSheet("carTplModal"); setTab("showroom"); });
    const body = $("catalogBody"); if(!body) return;
    body.addEventListener("click", async function(e){
      const pick = e.target.closest("[data-catalog-pick-id]");
      if(pick){ if(!pick.disabled) catalogImportCars([pick.dataset.catalogPickId]); return; }
      const btn = e.target.closest("[data-catalog-act]"); if(!btn) return;
      const act = btn.dataset.catalogAct;
      if(act === "close") closeSheet("catalogModal");
      else if(act === "show-login"){ body.innerHTML = catalogAuthHtml(); }
      else if(act === "login" || act === "register") catalogAuth(act);
      else if(act === "logout"){ try{ await firebase.auth().signOut(); }catch(err){} catalogState.user = null; catalogState.cars = await catalogLocalPendingCars(); catalogState.selected.clear(); renderCatalogModal(); }
      else if(act === "refresh"){ try{ if(navigator.onLine === false){ catalogState.cars = await catalogLocalPendingCars(); }else{ catalogSetLoading("Sedang memuat ulang daftar mobil dari katalog… Mohon menunggu."); await catalogFetchCars(); } }catch(err){ showToast(err.message, true); } catalogSetLoading(""); renderCatalogModal(); }
      else if(act === "open-showroom"){ try{ await persistTransient(); }catch(err){} closeSheet("catalogModal"); setTab("showroom"); }

      else if(act === "save") catalogSaveCurrent();
    });
    /* Picker katalog sekarang tap langsung satu mobil, tanpa checkbox. */
    body.addEventListener("input", function(e){
      if(e.target.id === "catalogSearch"){ catalogState.query = e.target.value; const list = $("catalogList"); if(list) list.innerHTML = catalogListHtml(); }
      if(e.target.id === "catalogSaveName") catalogState.saveName = e.target.value;
    });
    window.addEventListener("online", function(){ if(catalogState.pendingIds.length && catalogState.user) catalogImportPending(); });
  })();
  function itemTipe(it){ return String((it && (it.tipeMobil || it.tipe)) || "").trim(); }
  function titleCaseTipe(s){ return String(s||"").toLowerCase().replace(/(^|[\s\-])([a-z])/g, function(m,p,c){ return p + c.toUpperCase(); }); }
  function distinctTipes(plates){ const out=[]; (plates||[]).forEach(function(p){ const v=itemTipe(p); if(v && out.indexOf(v)===-1) out.push(v); }); return out; }
  function mostFrequentTipe(plates){ let best=""; let bestN=0; const counts={}; (plates||[]).forEach(function(p){ const v=itemTipe(p); if(!v) return; counts[v]=(counts[v]||0)+1; if(counts[v]>bestN){ bestN=counts[v]; best=v; } }); return best; }

  function templateBrand(){ for(const v of VIEWS){ const b=(templateData&&templateData[v]&&templateData[v].brand)||(viewData[v]&&viewData[v].brand); if(b&&String(b).trim().toLowerCase()!=="tidak diketahui") return titleCaseTipe(b); } return ""; }
  function normTipeKey(s){ return String(s||"").trim().toLowerCase().replace(/\s+/g, " "); }
  function getAITipe(){ const _snap = vaultSnapshotMeta(); if(_snap) return _snap.name || brandFromTemplate(templateData) || ""; const _bt = bulkTpl(); if(_bt && _bt.catalogMeta && _bt.catalogMeta.catalogId) return _bt.name || ""; if(_bt && _bt.data){ const _bb = brandFromTemplate(_bt.data); if(_bb) return _bb; } const tb=templateBrand(); if(tb) return tb; if(activeTipeMobil && String(activeTipeMobil).trim() && String(activeTipeMobil).trim().toLowerCase()!=="tidak diketahui") return titleCaseTipe(activeTipeMobil); return ""; }
  function brandFromTemplate(tpl){ if(!tpl) return ""; for(const v of VIEWS){ const b=tpl[v] && tpl[v].brand; if(b && String(b).trim() && String(b).trim().toLowerCase()!=="tidak diketahui") return titleCaseTipe(b); } return ""; }
  function vaultNameForPlates(plates){ try { return mostFrequentTipe(plates || []) || ""; } catch (e) { return ""; } }
  function aiVaultNameForPlates(plates){ const ai=getAITipe(); if(ai) return ai; return vaultNameForPlates(plates); }
  function vaultAITipe(batch){ if(!batch) return getAITipe(); const b=brandFromTemplate(batch.template); if(b) return b; if(batch.name && !/\(\d+\s*tipe\)/i.test(String(batch.name))) return String(batch.name).trim(); return getAITipe(); }
  function csvTipeForItem(it){ if(!it) return ""; if(it.tipeSource==="csv") return itemTipe(it).toUpperCase(); if(it.tipeSource===undefined) return itemTipe(it).toUpperCase(); return ""; }
  function displayTipeForItem(it){ return csvTipeForItem(it); }
  function csvTipeRaw(s){ return String(s || "").trim().replace(/\s+/g, " "); }
  function warnaMobilOf(it){ return String((it && it.warnaMobil) || "").trim(); }
  const WARNA_MOBIL_MAP = { "putih":"#ffffff", "hitam":"#111318", "silver":"#c7ccd4", "abu-abu":"#8a93a3", "abu abu":"#8a93a3", "abuabu":"#8a93a3", "grey":"#8a93a3", "gray":"#8a93a3", "merah":"#dc2626", "maroon":"#7f1d1d", "marun":"#7f1d1d", "biru":"#2563eb", "biru tua":"#1e3a8a", "biru muda":"#38bdf8", "hijau":"#16a34a", "kuning":"#eab308", "oranye":"#f97316", "orange":"#f97316", "coklat":"#92400e", "cokelat":"#92400e", "gold":"#d4af37", "emas":"#d4af37", "krem":"#e7dcc3", "cream":"#e7dcc3", "pink":"#ec4899", "ungu":"#9333ea", "tosca":"#14b8a6", "bronze":"#b08d57", "champagne":"#e6d3a3", "beige":"#d6c7a8", "white":"#ffffff", "pearl white":"#ffffff", "white pearl":"#ffffff", "super white":"#ffffff", "solid white":"#ffffff", "off white":"#f8f5ee", "ivory":"#fffff0", "black":"#111318", "jet black":"#0a0a0a", "solid black":"#111318", "red":"#dc2626", "dark red":"#991b1b", "burgundy":"#800020", "blue":"#2563eb", "navy":"#1e3a8a", "dark blue":"#1e3a8a", "light blue":"#38bdf8", "sky blue":"#38bdf8", "dongker":"#1e3a8a", "biru dongker":"#1e3a8a", "green":"#16a34a", "dark green":"#166534", "light green":"#4ade80", "hijau tua":"#166534", "hijau muda":"#4ade80", "olive":"#808000", "lime":"#84cc16", "yellow":"#eab308", "brown":"#92400e", "dark brown":"#78350f", "chocolate":"#7b3f00", "purple":"#9333ea", "violet":"#8b5cf6", "turquoise":"#14b8a6", "teal":"#0f766e", "aqua":"#22d3ee", "cyan":"#06b6d4", "copper":"#b87333", "tembaga":"#b87333", "perak":"#c7ccd4", "abu":"#8a93a3", "graphite":"#383838", "charcoal":"#36454f", "titanium":"#878681", "dark grey":"#6b7280", "dark gray":"#6b7280", "light grey":"#c7ccd4", "light gray":"#c7ccd4", "abu tua":"#6b7280", "abu muda":"#c7ccd4", "rose":"#f43f5e", "magenta":"#d946ef", "mustard":"#ca8a04", "khaki":"#c3b091" };
  function warnaMobilHex(name){ return WARNA_MOBIL_MAP[String(name || "").trim().toLowerCase()] || "#9aa3b2"; }
  function warnaMobilParts(name){
    const s = String(name || "").trim().toLowerCase().replace(/\s+/g, " ");
    if(!s || s === "-") return [];
    if(WARNA_MOBIL_MAP[s]) return [WARNA_MOBIL_MAP[s]];
    const words = s.split(/[\s\/-]+/).filter(Boolean);
    const parts = [];
    for(let i = 0; i < words.length;){
      const two = words.slice(i, i + 2).join(" ");
      if(WARNA_MOBIL_MAP[two]){ parts.push(WARNA_MOBIL_MAP[two]); i += 2; continue; }
      if(WARNA_MOBIL_MAP[words[i]]) parts.push(WARNA_MOBIL_MAP[words[i]]);
      i++;
    }
    return parts;
  }
  function warnaMobilBg(name){
    const parts = warnaMobilParts(name);
    if(!parts.length) return "#9aa3b2";
    if(parts.length === 1) return parts[0];
    const step = 100 / parts.length;
    return "linear-gradient(90deg," + parts.map((hex, i) => hex + " " + (i * step) + "% " + ((i + 1) * step) + "%").join(",") + ")";
  }
  function warnaPlatBadgeHtml(it){
    const name = String((it && (it.warnaName || nameFor(it.warna))) || "").trim() || "-";
    const bg = (it && it.warna) || "#ffffff";
    const fg = (it && it.warnaTeks) || (isDark(bg) ? "#ffffff" : "#111318");
    return `<span title="Plat ${esc(name)}" style="display:inline-flex;align-items:center;justify-content:center;flex:1 1 0;min-width:54px;min-height:0;box-sizing:border-box;padding:0 8px;border-radius:99px;background:${esc(bg)};color:${esc(fg)};border:1px solid rgba(0,0,0,.2);font-size:9px;font-weight:800;letter-spacing:.06em;line-height:1">PLAT</span>`;
  }
  function warnaMobilBadgeHtml(it){
    const w = warnaMobilOf(it);
    if(!w) return `<span title="Mobil -" style="display:inline-flex;align-items:center;justify-content:center;flex:1 1 0;min-width:54px;min-height:0;box-sizing:border-box;padding:0 8px;border-radius:99px;background:transparent;color:var(--text-3,#8a93a3);border:1px dashed rgba(0,0,0,.25);font-size:9px;font-weight:800;letter-spacing:.06em;line-height:1">MOBIL</span>`;
    const parts = warnaMobilParts(w);
    const bg = warnaMobilBg(w);
    const fg = parts.length && parts.every(hex => isDark(hex)) ? "#ffffff" : "#111318";
    const shadow = parts.some(hex => isDark(hex)) && parts.some(hex => !isDark(hex)) ? ";text-shadow:0 0 4px rgba(255,255,255,.95),0 0 4px rgba(255,255,255,.95)" : "";
    return `<span title="Mobil ${esc(w)}" style="display:inline-flex;align-items:center;justify-content:center;flex:1 1 0;min-width:54px;min-height:0;box-sizing:border-box;padding:0 8px;border-radius:99px;background:${esc(bg)};color:${fg}${shadow};border:1px solid rgba(0,0,0,.2);font-size:9px;font-weight:800;letter-spacing:.06em;line-height:1">MOBIL</span>`;
  }
  function warnaBadgesHtml(it){ return `<div style="display:flex;flex-direction:column;gap:4px;flex-shrink:0;align-self:stretch">` + warnaPlatBadgeHtml(it) + warnaMobilBadgeHtml(it) + `</div>`; }
  function tipeAboveHtml(it){ const label=displayTipeForItem(it) || "-"; return `<div class="plate-mini-tipe-above" title="${esc(label)}">${esc(label)}</div>`; }
  function wrapMiniWithTipe(it, aiTipe){ return `<div class="plate-mini-col" style="display:flex;flex-direction:row !important;align-items:stretch;gap:8px;width:auto;min-width:0">${chipHtml(it, true)}${warnaBadgesHtml(it)}</div>`; }
  function refreshBulkTipeLine(){ return; }
  function setActiveTipe(v){ const s=String(v||"").trim(); if(s && s.toLowerCase()!=="tidak diketahui") activeTipeMobil = titleCaseTipe(s); else if(!s) activeTipeMobil=""; refreshBulkTipeLine(); }
  function clearActiveTipeOnEmpty(){ if(bulkItems.length) return; activeTipeMobil=templateBrand()||""; refreshBulkTipeLine(); }
  function restoreActiveTipeFromBulk(){ activeTipeMobil = templateBrand() || activeTipeMobil || ""; refreshBulkTipeLine(); }
  const normQ = s => String(s).toUpperCase().replace(/\s+/g, "");
  const bulkMatch = it => !bulkQ || normQ([it.nomor, it.bulan, it.tahun, it.warnaName, it.warna, itemTipe(it), warnaMobilOf(it)].join(" ")).includes(bulkQ);
  async function loadHistoryBatches() {
    const d = await lsGet(HISTORY_KEY, []);
    return Array.isArray(d) ? d : [];
  }
  async function saveHistoryBatches() {
    if (historyBatches.length > 30) historyBatches = historyBatches.slice(0, 30);
    if (activeVaultIndex >= historyBatches.length) activeVaultIndex = -1;
    if (await lsSet(HISTORY_KEY, historyBatches)) {
      await lsSet("platActiveVaultIndex", activeVaultIndex);
      flashSave();
      return true;
    }
    showToast("Penyimpanan penuh. Hapus beberapa data lama.", true);
    return false;
  }
  function updateVaultStats() {
    let totalNopol = 0, totalPhotos = 0;
    historyBatches.forEach(b => {
      const plates = Array.isArray(b.plates) ? b.plates : Array.isArray(b.items) ? b.items : (Array.isArray(b) ? b : []);
      totalNopol += plates.length;
      const tpl = b.template;
      const nv = tpl ? VIEWS.filter(v => tpl[v] && tpl[v].img).length : 0;
      totalPhotos += plates.length * nv;
    });
    const elN = $("vaultStatNopol"), elP = $("vaultStatPhotos");
    if (elN) elN.textContent = totalNopol;
    if (elP) elP.textContent = totalPhotos;
  }
  async function saveBulkData() {
    if (await lsSet(BULK_STORAGE_KEY, bulkItems)) { flashSave(); return true; }
    showToast("Gagal simpan Bulk", true);
    return false;
  }
  async function saveTemplate() {
    if (await lsSet(TEMPLATE_STORAGE_KEY, templateData)) { try { localStorage.setItem(TEMPLATE_TS_KEY, String(Date.now())); } catch (e) {} flashSave(); return true; }
    showToast("Penyimpanan penuh, template gagal disimpan", true);
    return false;
  }
  function getDefaultBatchName() {
    if (bulkItems && bulkItems.length) { const _nm=aiVaultNameForPlates(bulkItems); if(_nm) return _nm; return ""; }
    const tpl = templateData || viewData;
    if (!tpl) return "";
    for (const v of VIEWS) {
      if (tpl[v] && tpl[v].brand && tpl[v].brand.trim() !== "" && tpl[v].brand.trim().toLowerCase() !== "tidak diketahui") {
        return tpl[v].brand.trim();
      }
    }
    return "";
  }
  const fileInput = $("fileInput"), drop = $("drop"), stage = $("stage");
  const previewImg = $("preview"), imageWrap = $("imageWrap"), stageActions = $("stageActions");
  const platePreview = $("platePreview"), plateText = $("plateText"), plateYear = $("plateYear");
  const miniPlate = $("miniPlate"), miniText = $("miniText"), miniYear = $("miniYear");
  const manualTools = $("manualTools"), toggleEditorBtn = $("toggleEditorBtn");
  const nomorEl = $("nomor"), bulanEl = $("bulan"), tahunEl = $("tahun");
  const warnaEl = $("warna"), warnaTeksEl = $("warnaTeks"), warnaShadowEl = $("warnaShadow");
  const hidePlateChk = $("hidePlateChk"), viewSelect = $("viewSelect");
  const bulkListEl = $("bulkList"), listEl = $("list");
  if (listEl && window.MutationObserver) {
    new MutationObserver(() => updateVaultStats()).observe(listEl, { childList: true, subtree: true });
  }
  updateVaultStats();
  /* ===== SPLIT v2: JEMBATAN STATE ANTAR-HALAMAN =====
     Kenapa perlu: di file tunggal, pindah tab tidak menghancurkan DOM,
     jadi nomor yang diketik + foto kanvas yang belum dikunci tetap ada
     di memori. Di versi pecah, pindah halaman = DOM dihancurkan, jadi
     state itu HARUS dititipkan ke penyimpanan sebelum pindah, lalu
     dipulihkan di halaman tujuan. Tanpa ini Kanvas jadi blank / nomor
     hilang — itulah yang rusak di pecahan v1.
     - Form + editIndex + currentView: salinan kecil (sync, localStorage)
       supaya selamat walau halaman di-refresh mendadak.
     - viewData (termasuk foto kanvas): salinan lengkap (IndexedDB
       via localforage, tanpa toast kalau gagal) karena foto bisa MB-an.
     - Aturan pulih: transient hanya dipakai kalau lebih baru dari
       template terakhir yang disimpan. Kalau template lebih baru,
       templateData yang jadi sumber kebenaran (mencegah state basi
       menimpa edit template yang baru disimpan). */
  let __transientTimer = null;
  let __transientSaving = false;
  function __transientSmallObj() {
    try {
      return {
        ts: Date.now(),
        form: {
          nomor: nomorEl ? nomorEl.value : "",
          bulan: bulanEl ? bulanEl.value : "",
          tahun: tahunEl ? tahunEl.value : "",
          warna: warnaEl ? warnaEl.value : "",
          warnaTeks: warnaTeksEl ? warnaTeksEl.value : "",
          warnaShadow: warnaShadowEl ? warnaShadowEl.value : "",
          plateColorName: (typeof plateColorName !== "undefined" ? plateColorName : "")
        },
        editIndex: (typeof editIndex !== "undefined" ? editIndex : -1),
        currentView: (typeof currentView !== "undefined" ? currentView : "depan"),
        editorOpen: (typeof editorOpen !== "undefined" ? editorOpen : false),
        activeVaultIndex: (typeof activeVaultIndex !== "undefined" ? activeVaultIndex : -1),
        bulkStartNumber: (typeof bulkStartNumber !== "undefined" ? bulkStartNumber : 1),
        activeTipeMobil: (typeof activeTipeMobil !== "undefined" ? activeTipeMobil : "")
      };
    } catch (e) { return null; }
  }
  function __saveTransientSmallSync() {
    try {
      const small = __transientSmallObj();
      if (!small) return;
      localStorage.setItem(TRANSIENT_TS_KEY, String(small.ts));
      localStorage.setItem(TRANSIENT_SMALL_KEY, JSON.stringify(small));
    } catch (e) {}
  }
  async function persistTransient() {
    if (__transientSaving) return;
    __transientSaving = true;
    try {
      __saveTransientSmallSync();
      const small = __transientSmallObj();
      if (!small) return;
      const full = {
        ts: small.ts,
        viewData: JSON.parse(JSON.stringify(viewData)),
        currentView: small.currentView,
        form: small.form,
        editIndex: small.editIndex,
        editorOpen: small.editorOpen,
        activeVaultIndex: small.activeVaultIndex,
        bulkStartNumber: small.bulkStartNumber,
        activeTipeMobil: small.activeTipeMobil
      };
      try {
        if (idb) await idb.setItem(TRANSIENT_KEY, full);
        else { try { localStorage.setItem(TRANSIENT_KEY, JSON.stringify(full)); } catch (e) {} }
      } catch (e) {}
    } finally { __transientSaving = false; }
  }
  function schedulePersistTransient() {
    __saveTransientSmallSync();
    if (__transientTimer) clearTimeout(__transientTimer);
    __transientTimer = setTimeout(() => { persistTransient(); }, 500);
  }
  async function restoreTransient() {
    let small = null, full = null;
    let templateTs = 0, transientTs = 0;
    try { templateTs = parseInt(localStorage.getItem(TEMPLATE_TS_KEY) || "0", 10) || 0; } catch (e) {}
    try { transientTs = parseInt(localStorage.getItem(TRANSIENT_TS_KEY) || "0", 10) || 0; } catch (e) {}
    try { small = JSON.parse(localStorage.getItem(TRANSIENT_SMALL_KEY) || "null"); } catch (e) {}
    try { full = await lsGet(TRANSIENT_KEY, null); } catch (e) {}
    const fullTs = (full && full.ts) || 0;
    const effectiveTs = Math.max(transientTs, fullTs);
    const isFresh = effectiveTs > templateTs;
    if (full && full.viewData && isFresh) {
      VIEWS.forEach(v => { if (full.viewData[v]) viewData[v] = Object.assign(defaultState(), full.viewData[v]); });
      if (full.currentView && VIEWS.indexOf(full.currentView) !== -1) currentView = full.currentView;
    }
    const src = small || full;
    if (src && src.form && isFresh) {
      if (nomorEl) nomorEl.value = src.form.nomor || "";
      if (bulanEl) bulanEl.value = src.form.bulan || "";
      if (tahunEl) tahunEl.value = src.form.tahun || "";
      if (warnaEl) warnaEl.value = src.form.warna || warnaEl.value;
      if (warnaTeksEl) warnaTeksEl.value = src.form.warnaTeks || warnaTeksEl.value;
      if (warnaShadowEl) warnaShadowEl.value = src.form.warnaShadow || warnaShadowEl.value;
      if (src.form.plateColorName) plateColorName = src.form.plateColorName;
    }
    if (src && isFresh) {
      if (typeof src.editIndex === "number") editIndex = src.editIndex;
      if (typeof src.activeVaultIndex === "number") activeVaultIndex = src.activeVaultIndex;
      if (typeof src.bulkStartNumber === "number") bulkStartNumber = src.bulkStartNumber;
      if (typeof src.activeTipeMobil === "string") activeTipeMobil = src.activeTipeMobil;
      if (typeof src.editorOpen === "boolean") editorOpen = src.editorOpen;
      /* Pulihkan tampilan "sedang mengedit" di Plat: banner + label tombol.
         Tanpa ini, editIndex pulih tapi UI-nya kelihatan seperti tambah baru. */
      if (editIndex >= 0) {
        if (bulkItems && bulkItems[editIndex]) {
          try {
            $("editBanner").hidden = false;
            $("editBannerText").textContent = "Mengedit " + bulkItems[editIndex].nomor;
            $("addBtnLabel").textContent = "Simpan Perubahan";
          } catch (e) {}
        } else {
          /* Item yang sedang diedit sudah tidak ada (misal bulk dikosongkan
             lalu halaman di-refresh sebelum transient sempat tersimpan).
             Jangan biarkan editIndex nyangkut — nanti tambahData akan
             menimpa indeks kosong. */
          editIndex = -1;
          try { $("editBanner").hidden = true; $("addBtnLabel").textContent = "Tambah ke Bulk"; } catch (e) {}
        }
      }
    }
    try {
      const pf = localStorage.getItem(PENDING_FOCUS_KEY);
      if (pf) {
        localStorage.removeItem(PENDING_FOCUS_KEY);
        setTimeout(() => { const el = document.getElementById(pf); if (el && el.focus) { try { el.focus(); } catch (e) {} } }, 350);
      }
    } catch (e) {}
  }
  /* Simpan state tiap ada perubahan: ketik, ganti checkbox/select,
     klik (nudge, AI, import foto, tambah bulk, dll). Debounce 500ms
     supaya geser slider tidak menulis IndexedDB berkali-kali. */
  document.addEventListener("input", () => schedulePersistTransient(), true);
  document.addEventListener("change", () => schedulePersistTransient(), true);
  document.addEventListener("click", () => schedulePersistTransient(), true);
  window.addEventListener("beforeunload", () => { try { __saveTransientSmallSync(); } catch (e) {} });
  document.addEventListener("visibilitychange", () => { if (document.hidden) schedulePersistTransient(); });
  function getPlate() {
    return {
      nomor: nomorEl.value.trim() || "S 3 LVI",
      bulan: bulanEl.value.trim() || "11",
      tahun: tahunEl.value.trim() || "03",
      warna: warnaEl.value,
      warnaTeks: warnaTeksEl.value,
      warnaShadow: warnaShadowEl.value,

      warnaName: plateColorName || nameFor(warnaEl.value)
    };
  }
  /* DOM plat: background = PNG plat, logo = PNG logo. Teks tetap FE-Schrift
     di atas PNG. Radius/border CSS dimatikan karena bingkai sudah di PNG. */
  function stylePlate(plEl, tEl, yEl, st, p) {
    let _ps = null;
    try { const _pn = (p.warnaName && presetStore.list[p.warnaName]) ? p.warnaName : nearestPlateName(p.warna); if (_pn && presetStore.list[_pn]) { const _l = presetStore.list[_pn]; _ps = _l.find(x => x.id === presetStore.active[_pn]) || _l[0]; } } catch (e) {}
    if (_ps && _ps.values) { const _sl = st.showLogo; st = Object.assign({}, st, _ps.values); if (typeof _sl === "boolean") st.showLogo = _sl; }
    const d = isDark(p.warna);
    const asset = plateAssetFor(p.warna, p.warnaName, p.warnaTeks, st.kusam === true);
    plEl.style.borderRadius = "0px";
    plEl.style.borderWidth = "0px";
    plEl.style.backgroundColor = "transparent";
    
    plEl.style.setProperty("--plate-color", p.warnaTeks);
    
    /* FIX Kuning/Merah ga ke-refresh + teks meluber: kosongkan dulu, force reflow,
       baru set gambar baru. Kalau plateUrl udah data: (hasil trim), pakai SINGLE URL.
       Jangan diduplikasi jadi url('dataURL'), url('./assets/dataURL') — URL kedua
       invalid, browser buang nilai baru & plat nempel di warna lama. */
    plEl.style.setProperty("--plate-img", "none");
    void plEl.offsetWidth;
    const _plateIsData = String(asset.plateUrl || "").indexOf("data:") === 0;
    const _plateBg = _plateIsData
      ? "url('" + asset.plateUrl + "')"
      : "url('" + asset.plateUrl + "'), url('./" + asset.plateUrl.replace(/^\.\//, "") + "')";
    plEl.style.setProperty("--plate-img", _plateBg);
    /* Plat kusam rasionya lebih panjang dari kotak plat 230x75, jadi
       direntangkan memenuhi kotak biar ukurannya sama dengan plat default.
       Plat biasa tetap contain seperti sebelumnya. */
    plEl.style.backgroundSize = asset.kusam ? "100% 100%" : "contain";
    plEl.style.setProperty("--noise-opacity", 0);
    plEl.style.filter = "drop-shadow(0 4px 8px rgba(0,0,0,0.45))" + (st.blur > 0 ? " blur(" + st.blur + "px)" : "");
    setNomorDOM(tEl, p.nomor, st.autofit);
    yEl.innerHTML = !st.showDot ? '<span class="num">' + esc(p.bulan) + '</span><span class="dot" style="visibility:hidden">•</span><span class="num">' + esc(p.tahun) + '</span>' : '<span class="num">' + esc(p.bulan) + '</span><span class="dot">•</span><span class="num">' + esc(p.tahun) + '</span>';
    const fit = fitSizes(st, p);
    tEl.style.fontFamily = fontNFor(p);
    yEl.style.fontFamily = fontYFor(p);
    tEl.style.fontWeight = isBlackPlate(p) ? "700" : "normal";
    yEl.style.fontWeight = isBlackPlate(p) ? "700" : "normal";
    tEl.style.fontSize = fit.n + "px";
    yEl.style.fontSize = fit.y + "px";
    tEl.style.transform = "translateY(" + (Number.isFinite(Number(st.nopolY)) ? Number(st.nopolY) : 4) + "px) scaleX(" + ((Number.isFinite(Number(st.lebarNopol)) ? Number(st.lebarNopol) : 85) / 100) + ") scaleY(" + ((Number.isFinite(Number(st.tinggi)) ? Number(st.tinggi) : 100) / 100) + ")";
    if (tEl.classList.contains("just") || tEl.classList.contains("just2")) tEl.style.width = (206 / ((st.lebarNopol || 85) / 100)) + "px"; else tEl.style.width = "";
    yEl.style.transform = "translateY(" + ((Number.isFinite(Number(st.tahunY)) ? Number(st.tahunY) : -8.5) + 0) + "px) scaleY(" + ((Number.isFinite(Number(st.tahunTinggi)) ? Number(st.tahunTinggi) : 80) / 100) + ")";
    const txtColor = p.warnaTeks || (d ? "#ffffff" : "#000000");
    tEl.style.color = txtColor;
    yEl.style.color = txtColor;
    tEl.style.opacity = "0.88";
    yEl.style.opacity = "0.88";
    const logoEl = plEl.querySelector('.plate-logo');
    if (logoEl) {
      logoEl.style.display = st.showLogo === true ? 'block' : 'none';
      logoEl.style.backgroundImage = "none";
      void logoEl.offsetWidth;
      logoEl.style.backgroundImage = "url('" + asset.logoUrl + "')";
      logoEl.style.backgroundColor = "transparent";
      logoEl.style.filter = "none";
      logoEl.style.opacity = "1";
      logoEl.style.left = (st.logoX !== undefined ? st.logoX : -2) + "%";
      logoEl.style.top = (st.logoY !== undefined ? st.logoY : -30) + "%";
      logoEl.style.width = (st.logoW !== undefined ? st.logoW : 104) + "%";
      logoEl.style.height = (st.logoH !== undefined ? st.logoH : 150) + "%";
    }
    let frameEl = plEl.querySelector('.plate-frame');
    if (!frameEl) { frameEl = document.createElement('div'); frameEl.className = 'plate-frame'; plEl.appendChild(frameEl); }
    frameEl.style.backgroundImage = trimmedUrlCache[FRAME_PLAT_URL]
      ? "url('" + trimmedUrlCache[FRAME_PLAT_URL] + "')"
      : "url('" + FRAME_PLAT_URL + "'), url('./assets/img/plat/frame_plat.png')";
    frameEl.style.backgroundSize = "100% 100%";
    const _fw = Number.isFinite(Number(st.frameW)) ? Number(st.frameW) : 105;
    const _fh = Number.isFinite(Number(st.frameH)) ? Number(st.frameH) : 125;
    frameEl.style.width = _fw + "%";
    frameEl.style.height = _fh + "%";
    frameEl.style.left = "50%";
    frameEl.style.right = "auto";
    frameEl.style.top = "50%";
    frameEl.style.bottom = "auto";
    frameEl.style.transform = "translate(-50%, -50%)";
    frameEl.style.display = st.showFrame === true ? 'block' : 'none';
    tEl.style.webkitTextStroke = st.thickness > 0 ? (st.thickness * 0.5) + "px " + txtColor : "0px transparent";
    yEl.style.webkitTextStroke = st.thickness > 0 ? (st.thickness * 0.3) + "px " + txtColor : "0px transparent";
    const embossOn = (_ps && _ps.values && ("emboss" in _ps.values)) ? !!_ps.values.emboss : ($("embossChk") ? $("embossChk").checked : false);
    if (embossOn) {
      const hi = isDark(txtColor) ? "rgba(255,255,255,0.55)" : "rgba(255,255,255,0.85)";
      const lo = isDark(txtColor) ? "rgba(0,0,0,0.65)" : "rgba(0,0,0,0.35)";
      tEl.style.textShadow = "0px -1px 0px " + hi + ", 1px 1px 1px " + lo;
      yEl.style.textShadow = "0px -0.5px 0px " + hi + ", 0.5px 0.5px 0.5px " + lo;
    } else {
      tEl.style.textShadow = "none";
      yEl.style.textShadow = "none";
    }
  }
  function currentK(st) {
    if (window.innerWidth >= 980 && imageWrap) {
      const w = imageWrap.getBoundingClientRect().width || previewImg.clientWidth || REF_W;
      return (w / REF_W) * (st.scale / 100);
    }
    const w = previewImg.clientWidth || REF_W;
    return (w / REF_W) * (st.scale / 100);
  }

// Perubahan 4: Load foto desktop apply ulang setelah layout final
  function applyPlate() {
    const st = viewData[currentView];
    const p = getPlate();
    platePreview.style.left = st.left;
    platePreview.style.top = st.top;
    platePreview.style.transform = `translate(-50%, -50%) scale(${currentK(st)}) rotate(${st.rotate}deg) skew(${st.skewX || 0}deg, ${st.skewY || 0}deg)`;
    platePreview.style.opacity = st.hidden ? "0" : "1";
    platePreview.style.pointerEvents = st.hidden ? "none" : "";
    stylePlate(platePreview, plateText, plateYear, st, p);
    stylePlate(miniPlate, miniText, miniYear, st, p);
    fitHero();
  }
  let miniRaf = 0;
  function queueMini() {
    if (miniRaf) return;
    miniRaf = requestAnimationFrame(() => {
      miniRaf = 0;
      /* Slider berubah -> mini harus digambar ulang, jadi flag painted
         dihapus dulu sebelum paintMiniPlates jalan. */
      bulkListEl.querySelectorAll(".plate-mini").forEach(el => el.removeAttribute("data-painted"));
      paintMiniPlates(bulkListEl);
    });
  }
  function fitHero() {
    const hero = $("plateHero");
    if (!hero || !hero.clientWidth) return;
    const avail = hero.clientWidth - 24;
    const f = Math.min(1.3, avail / PLATE_W);
    if (f > 0) {
      hero.style.setProperty("--fit", f);
      hero.style.minHeight = Math.round(PLATE_H * f + 40) + "px";
    }
  }
  const sliderEls = {};
  let tplSaveTimer = null;
  function scheduleTemplateSave() {
    if (templateData) {
      clearTimeout(tplSaveTimer);
      tplSaveTimer = setTimeout(() => { saveTemplate(); }, 400);
    }
  }
  function buildSliders(host, groups) {
    host.innerHTML = "";
    groups.forEach(g => {
      const wrap = document.createElement("div");
      wrap.className = "ctl-group";
      let target = wrap;
      if (g.title) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "grp-toggle";
        btn.innerHTML = `<div class="grow"><h3 class="sub-title">${g.title}</h3></div><svg class="i chev"><use href="#i-chevron"/></svg>`;
        btn.setAttribute("aria-expanded", "false");
        const body = document.createElement("div");
        body.hidden = true;
        btn.addEventListener("click", () => {
          body.hidden = !body.hidden;
          btn.setAttribute("aria-expanded", String(!body.hidden));
        });
        wrap.appendChild(btn);
        wrap.appendChild(body);
        target = body;
      }
      g.items.forEach(s => {
        const row = document.createElement("div");
        row.className = "ctl";
        row.innerHTML = `<label for="sl-${s.key}"><span>${s.label}</span><output id="sv-${s.key}"></output></label>
          <input type="range" id="sl-${s.key}" min="${s.min}" max="${s.max}" step="${s.step}">`;
        target.appendChild(row);
        const input = row.querySelector("input"), out = row.querySelector("output");
        sliderEls[s.key] = { input, out, cfg: s };
        let _sx = 0, _sy = 0, _sv = 0, _mode = "idle", _touchActive = false;
        const _restoreSlider = () => { if (Number(input.value) !== _sv) input.value = _sv; paintSlider(s.key); };
        input.addEventListener("pointerdown", e => { if (e.pointerType === "touch" && !_touchActive) { _sx = e.clientX; _sy = e.clientY; _sv = parseFloat(input.value); _mode = "undecided"; _touchActive = true; } }, { capture: true });
        input.addEventListener("touchstart", e => { if (!_touchActive) { const t = e.touches[0]; _sx = t.clientX; _sy = t.clientY; _sv = parseFloat(input.value); _mode = "undecided"; _touchActive = true; } }, { passive: true });
        input.addEventListener("touchmove", e => { if (!_touchActive) return; const t = e.touches[0]; const dx = Math.abs(t.clientX - _sx), dy = Math.abs(t.clientY - _sy); if (_mode === "undecided") { if (dx > 10 && dx > dy * 1.5) _mode = "slide"; else if (dy > 8 && dy >= dx) _mode = "scroll"; } if (_mode !== "slide") _restoreSlider(); }, { passive: true });
        const _endTouchSlider = () => { if (_touchActive && _mode !== "slide") _restoreSlider(); _mode = "idle"; _touchActive = false; };
        input.addEventListener("pointermove", e => { if (!_touchActive) return; const dx = Math.abs(e.clientX - _sx), dy = Math.abs(e.clientY - _sy); if (_mode === "undecided") { if (dx > 10 && dx > dy * 1.5) _mode = "slide"; else if (dy > 8 && dy >= dx) _mode = "scroll"; } if (_mode !== "slide") _restoreSlider(); });
        input.addEventListener("touchend", _endTouchSlider, { passive: true });
        input.addEventListener("touchcancel", _endTouchSlider, { passive: true });
        input.addEventListener("pointerup", _endTouchSlider);
        input.addEventListener("pointercancel", _endTouchSlider);
        input.addEventListener("input", () => {
          if (_touchActive && _mode !== "slide") { input.value = _sv; paintSlider(s.key); return; }
          const v = parseFloat(input.value);
          if (TEXT_KEYS.includes(s.key)) {
            setTextSetting(s.key, v);
          } else {
            viewData[currentView][s.key] = v;
            if (templateData && templateData[currentView]) {
              templateData[currentView][s.key] = v;
              scheduleTemplateSave();
            }
          }
          paintSlider(s.key);
          if (TEXT_KEYS.includes(s.key) && document.querySelector("#panel-preset.active")) { if (typeof queuePresetPreview === "function") queuePresetPreview(); } else { applyPlate(); queueMini(); }
        });
      });
      host.appendChild(wrap);
    });
  }
  function paintSlider(key) {
    const _s = sliderEls[key];
    if (!_s) return;
    const { input, out, cfg } = _s;
    let v = parseFloat(input.value);
    if (isNaN(v)) { v = cfg.min; input.value = v; }
    out.textContent = v + cfg.unit;
    input.style.setProperty("--p", ((v - cfg.min) / (cfg.max - cfg.min) * 100) + "%");
  }
  function syncSliders(st) {
    const defs = defaultState();
    ALL_SLIDER_KEYS.forEach(k => {
      const _el = sliderEls[k];
      if (!_el) return;
      let val = st[k] !== undefined ? st[k] : defs[k];
      if (val === undefined || val === null || Number.isNaN(Number(val))) val = _el.cfg.min;
      _el.input.value = val;
      paintSlider(k);
    });
    $("autofitChk").checked = st.autofit !== false;
    $("showLogoChk").checked = st.showLogo === true;
    $("showDotChk").checked = st.showDot === true;
    if ($("showFrameChk")) $("showFrameChk").checked = st.showFrame === true;

    if ($("embossChk")) $("embossChk").checked = st.emboss === true;
    if ($("kusamChk")) $("kusamChk").checked = st.kusam === true;
  }
  function setTextSetting(key, val) {
    VIEWS.forEach(v => {
      viewData[v][key] = val;
      if (templateData && templateData[v]) templateData[v][key] = val;
    });
    scheduleTemplateSave();
  }
  buildSliders($("sliderGroups"), SLIDER_GROUPS);
  buildSliders($("textSliders"), TEXT_GROUPS);
  buildSliders($("frameSliders"), FRAME_GROUPS);
  $("autofitChk").addEventListener("change", () => {
    setTextSetting("autofit", $("autofitChk").checked);
    applyPlate();
    queueMini();
  });
  $("showLogoChk").addEventListener("change", () => {
    setTextSetting("showLogo", $("showLogoChk").checked);
    applyPlate();
    queueMini();
  });
  $("showDotChk").addEventListener("change", () => {
    setTextSetting("showDot", $("showDotChk").checked);
    applyPlate();
    queueMini();
  });
  $("resetTextBtn").addEventListener("click", () => {
    resetActivePreset();
  });
  $("applyAllBtn").addEventListener("click", () => {
    const src = viewData[currentView];
    let n = 0;
    VIEWS.forEach(v => {
      if (v === currentView || !viewData[v].img) return;
      STYLE_KEYS.forEach(k => {
        viewData[v][k] = src[k];
        if (templateData && templateData[v]) templateData[v][k] = src[k];
      });
      n++;
    });
    if (templateData) scheduleTemplateSave();
    showToast(n ? `Gaya plat disalin ke ${n} sudut lain ✓` : "Belum ada sudut lain yang memiliki foto", !n);
  });
  function refreshViewTabs() {
    document.querySelectorAll("#viewTabs button").forEach(b => {
      const v = b.dataset.view;
      b.classList.toggle("on", v === currentView);
      b.classList.toggle("has", !!viewData[v].img);
      b.setAttribute("aria-selected", v === currentView ? "true" : "false");
    });
    viewSelect.value = currentView;
  }
  function loadViewState() { loadViewStateCore(); }
  function loadViewStateCore() {
    const st = viewData[currentView];
    if (st.img && (currentView === "kiri" || currentView === "kanan") && (!st.calibSource || st.calibSource === "none") && !st.hidden) {
      st.hidden = true;
      if (templateData && templateData[currentView]) { templateData[currentView].hidden = true; scheduleTemplateSave(); }
    }
    stage.dataset.wallpaper = currentView;
    refreshViewTabs();
    if (st.img) {
      if (previewImg.getAttribute("src") !== st.img) previewImg.src = st.img;
      imageWrap.hidden = false;
      drop.hidden = true;
      stageActions.hidden = false;
      $("nudgePad").hidden = false;
      $("plateControls").hidden = false;
      $("aiActionBtns").hidden = false;
    } else {
      previewImg.removeAttribute("src");
      imageWrap.hidden = true;
      drop.hidden = false;
      stageActions.hidden = true;
      $("nudgePad").hidden = true;
      $("plateControls").hidden = true;
      $("aiActionBtns").hidden = true;
    }
    hidePlateChk.checked = !!st.hidden;
    if (st.brand && st.brand.trim() !== "" && st.brand.trim().toLowerCase() !== "tidak diketahui") {
      $("carBrandText").textContent = st.brand;
      $("carBrandText").hidden = false;
    } else {
      $("carBrandText").textContent = "";
      $("carBrandText").hidden = true;
    }
    syncSliders(st);
    applyPlate();
    $("lockCanvasBtn").hidden = !!templateData || !VIEWS.some(v => viewData[v].img);
  }
  document.querySelectorAll("#viewTabs button").forEach(b => {
    b.addEventListener("click", () => { currentView = b.dataset.view; loadViewState(); });
  });
  viewSelect.addEventListener("change", () => { currentView = viewSelect.value; loadViewState(); });
  $("nudgePad").addEventListener("click", e => {
    const btn = e.target.closest("button");
    if (!btn || !viewData[currentView].img) return;
    const st = viewData[currentView];
    if (btn.dataset.reset) {
      st.left = "50%";
      st.top = "80%";
    } else {
      const dx = parseFloat(btn.dataset.dx) || 0;
      const dy = parseFloat(btn.dataset.dy) || 0;
      st.left = clamp((parseFloat(st.left) || 50) + dx, 0, 100) + "%";
      st.top = clamp((parseFloat(st.top) || 80) + dy, 0, 100) + "%";
    }
    if (templateData && templateData[currentView]) {
      templateData[currentView].left = st.left;
      templateData[currentView].top = st.top;
      scheduleTemplateSave();
    }
    applyPlate();
  });
  hidePlateChk.addEventListener("change", async () => {
    const prev = viewData[currentView].hidden;
    const prevSource = viewData[currentView].calibSource;
    viewData[currentView].hidden = hidePlateChk.checked;
    viewData[currentView].calibSource = "manual";
    viewData[currentView].calibUpdatedAt = Date.now();
    if (templateData) {
      const prevTpl = templateData[currentView] ? templateData[currentView].hidden : undefined;
      const prevTplSource = templateData[currentView] ? templateData[currentView].calibSource : undefined;
      if (templateData[currentView]) {
        templateData[currentView].hidden = hidePlateChk.checked;
        templateData[currentView].calibSource = "manual";
        templateData[currentView].calibUpdatedAt = viewData[currentView].calibUpdatedAt;
      }
      if (!await saveTemplate()) {
        viewData[currentView].hidden = prev;
        viewData[currentView].calibSource = prevSource;
        if (templateData[currentView]) {
          templateData[currentView].hidden = prevTpl;
          templateData[currentView].calibSource = prevTplSource;
        }
        hidePlateChk.checked = prev;
      }
    }
    applyPlate();
  });
  previewImg.addEventListener("load", () => { applyPlate(); if (window.innerWidth >= 980) requestAnimationFrame(() => requestAnimationFrame(() => applyPlate())); });

// Perubahan 5: Desktop pantau juga resize imageWrap
  function openLightbox(src, label){
    if(!src) return;
    $("lightboxImg").src = src;
    $("lightboxLabel").textContent = label || "Preview Foto";
    $("photoLightbox").hidden = false;
    $("photoLightbox").classList.add("open");
    document.body.classList.add("modal-open");
    try { history.pushState({ modal: "photoLightbox" }, ""); } catch (e) {}
  }
  function closeLightbox(fromHistory = false){
    $("photoLightbox").classList.remove("open");
    $("photoLightbox").hidden = true;
    document.body.classList.remove("modal-open");
    if (!fromHistory && history.state && history.state.modal === "photoLightbox") {
      ignoreNextPopState = true;
      history.back();
    }
  }
  previewImg.addEventListener("click", () => openLightbox(previewImg.src, "Foto • " + VIEW_LABEL[currentView]));
  $("lightboxImg").addEventListener("click", closeLightbox);
  $("closeLightboxBtn").addEventListener("click", closeLightbox);
  $("photoLightbox").addEventListener("click", e => { if(e.target === $("photoLightbox")) closeLightbox(); });
  document.addEventListener("keydown", e => { if(e.key === "Escape" && $("photoLightbox").classList.contains("open")) closeLightbox(); });
  $("templateStrip").addEventListener("click", e => {
    const img = e.target.closest("img");
    if(!img) return;
    const fig = img.closest("figure");
    const label = fig ? (fig.querySelector("figcaption")?.textContent || "") : "";
    openLightbox(img.src, "Template • " + label);
  });
  $("previewContainer").addEventListener("click", e => {
    const cv = e.target.closest("canvas");
    if(!cv) return;
    try { openLightbox(cv.toDataURL("image/jpeg", 0.92), $("previewTitle").textContent || "Preview Hasil"); }
    catch(err) { showToast("Gagal buka fullscreen", true); }
  });
  if (window.ResizeObserver) { new ResizeObserver(() => applyPlate()).observe(previewImg); if (window.innerWidth >= 980) new ResizeObserver(() => applyPlate()).observe(imageWrap); }

// Perubahan 6: Desktop skala AI pakai 1 desimal biar tidak geser karena pembulatan
  window.addEventListener("resize", applyPlate);
  function readImageFile(file) {
    return new Promise((resolve) => {
      if (!file || (file.type && !file.type.startsWith("image/") && !/\.(jpe?g|png|webp|gif|bmp)$/i.test(file.name || ""))) {
        resolve(null);
        return;
      }
      const reader = new FileReader();
      reader.onload = ev => {
        const img = new Image();
        img.onload = () => {
          const MAX = 1000;
          const scale = Math.min(1, MAX / img.width, MAX / img.height);
          const w = Math.round(img.width * scale), h = Math.round(img.height * scale);
          const canvas = document.createElement("canvas");
          canvas.width = w; canvas.height = h;
          const ctx = canvas.getContext("2d");
          ctx.clearRect(0, 0, w, h);
          if (file.type !== "image/png") { ctx.fillStyle = "#ffffff"; ctx.fillRect(0, 0, w, h); }
          ctx.drawImage(img, 0, 0, w, h);
          if (file.type === "image/png") resolve(canvas.toDataURL("image/png"));
          else resolve(canvas.toDataURL("image/jpeg", 0.82));
        };
        img.onerror = () => resolve(null);
        img.src = ev.target.result;
      };
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(file);
    });
  }
  async function applyPhotosToCurrentCar(photos){
    // Perilaku lama untuk 1-4 foto: isi sudut kosong dulu, kalau penuh timpa dari awal.
    if(!photos || !photos.length) return 0;
    if(photos.length === 1){
      viewData[currentView] = freshState(viewData[currentView], photos[0], currentView);
      loadViewState();
      return 1;
    }
    const emptyViews = VIEWS.filter(function(v){ return !viewData[v].img; });
    const targetViews = emptyViews.concat(VIEWS.filter(function(v){ return emptyViews.indexOf(v) === -1; }));
    let n = 0;
    photos.forEach(function(data, i){
      if(!data) return;
      const view = targetViews[i % targetViews.length];
      viewData[view] = freshState(viewData[view], data, view);
      n++;
    });
    loadViewState();
    return n;
  }
  async function processFiles(files) {
    if (!files || files.length === 0) return;
    // 1 foto: langsung ke sudut aktif (perilaku lama, tidak berubah).
    if (files.length === 1) {
      const data = await readImageFile(files[0]);
      if (data) {
        viewData[currentView] = freshState(viewData[currentView], data, currentView);
        loadViewState();
        showToast("Foto dimuat, silakan atur plat \u2713");
      } else {
        showToast("Gambar tidak dapat dibaca", true);
      }
      return;
    }
    // 2-4 foto: langsung ke 1 mobil (perilaku lama).
    if (files.length <= 4) {
      const fileList = Array.from(files).slice(0, 4);
      showToast("Memproses " + fileList.length + " foto...", false);
      const results = await Promise.all(fileList.map(function(f){ return readImageFile(f); }));
      const n = await applyPhotosToCurrentCar(results.filter(Boolean));
      showToast(n > 0 ? n + " foto berhasil diimport!" : "Gagal mengimport foto", n === 0);
      return;
    }
    // 5-12 foto: tanya dulu kalau Bulk / template lagi keisi, biar tidak kehapus diam-diam.
    if ((bulkItems && bulkItems.length) || templateData) {
      const _okBatch = await askConfirm("Ganti Mobil Kerja?", "Import banyak foto akan mengganti mobil yang sedang dikerjakan. Bulk & template aktif akan dikosongkan.", "Ya, Lanjut");
      if (!_okBatch) return;
    }
    const capped = Array.from(files).slice(0, 12);
    if (files.length > 12) showToast("Maksimal 12 foto sekaligus. 12 foto pertama yang dipakai.", true);
    showToast("Memproses " + capped.length + " foto...", false);
    const resultsAll = await Promise.all(capped.map(function(f){ return readImageFile(f); }));
    pendingBatchPhotos = resultsAll.filter(Boolean);
    if (!pendingBatchPhotos.length) return showToast("Gagal mengimport foto", true);
    const _nAuto = await createDraftsFromPending();
    if (!_nAuto) return;
    const _carsAuto = carDrafts.slice(-_nAuto).map(function(d){ return { id: d.id, draftId: d.id, name: d.name, photos: (d.photos || []).slice() }; });
    await enterMultiMode(_carsAuto, {skipConfirm:true});
  }
  fileInput.addEventListener("change", e => {
    if (e.target.files && e.target.files.length) processFiles(e.target.files);
    fileInput.value = "";
  });
  drop.addEventListener("click", () => fileInput.click());
  drop.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); fileInput.click(); } });
  $("replaceBtn").addEventListener("click", () => fileInput.click());
  $("swapImgBtn").addEventListener("click", () => {
    if (!viewData[currentView].img) return showToast("Belum ada gambar di sudut ini", true);
    $("swapCurrentViewLabel").textContent = VIEW_LABEL[currentView];
    $("swapTargetBtns").innerHTML = VIEWS.filter(v => v !== currentView).map(v =>
      `<button type="button" class="btn btn-muted" data-target="${v}">${VIEW_LABEL[v]} ${viewData[v].img ? '• (Terisi)' : '• (Kosong)'}</button>`
    ).join("");
    openSheet("swapSheet");
  });
  $("swapTargetBtns").addEventListener("click", async (e) => {
    const btn = e.target.closest("button[data-target]");
    if (!btn) return;
    const targetView = btn.dataset.target;
    const SWAP_KEYS = ["img", "brand", "left", "top", "scale", "rotate", "skewX", "skewY", "noise", "blur", "radius", "borderThickness", "hidden"];
    const tmp = {};
    SWAP_KEYS.forEach(k => tmp[k] = viewData[currentView][k]);
    SWAP_KEYS.forEach(k => viewData[currentView][k] = viewData[targetView][k]);
    SWAP_KEYS.forEach(k => viewData[targetView][k] = tmp[k]);
    if (templateData && templateData[currentView] && templateData[targetView]) {
      const SWAP_T = ["img", "brand", "left", "top", "scale", "rotate", "skewX", "skewY", "noise", "blur", "radius", "borderThickness", "hidden"];
      const tmpT = {};
      SWAP_T.forEach(k => tmpT[k] = templateData[currentView][k]);
      SWAP_T.forEach(k => templateData[currentView][k] = templateData[targetView][k]);
      SWAP_T.forEach(k => templateData[targetView][k] = tmpT[k]);
      await saveTemplate();
    }
    closeSheet("swapSheet");
    loadViewState();
    showToast("Posisi gambar ditukar ✓");
  });
  $("closeSwapBtn").addEventListener("click", () => closeSheet("swapSheet"));
  $("removeImgBtn").addEventListener("click", () => {
    $("deleteSheetText").textContent = "Pilih yang mau dihapus. Sisi aktif: " + VIEW_LABEL[currentView] + ".";
    openSheet("deleteSheet");
  });
  $("closeDeleteBtn").addEventListener("click", () => closeSheet("deleteSheet"));
  $("cancelDeleteBtn").addEventListener("click", () => closeSheet("deleteSheet"));
  $("deleteSideBtn").addEventListener("click", async () => {
    const view = currentView;
    const ok = await askConfirm("Hapus Sisi Ini?", "Foto sisi " + VIEW_LABEL[view] + " akan dihapus dari kanvas.", "Hapus Sisi");
    if (!ok) return;
    closeSheet("deleteSheet");
    viewData[view] = freshState(viewData[view], null, view);
    if (templateData && templateData[view]) {
      templateData[view] = freshState(templateData[view], null, view);
      scheduleTemplateSave();
    }
    loadViewState();
    showToast("Foto sisi " + VIEW_LABEL[view] + " dihapus");
  });
  $("deleteCarBtn").addEventListener("click", async () => {
    if (typeof multiMode !== "undefined" && multiMode && multiCars[multiIndex]) {
      const car = multiCars[multiIndex];
      const ok = await askConfirm("Hapus Mobil Ini?", "Mobil \"" + multiCleanName(car.name) + "\" akan dihapus dari daftar Atur Semua.", "Hapus Mobil");
      if (!ok) return;
      closeSheet("deleteSheet");
      multiCars.splice(multiIndex, 1);
      if (!multiCars.length) {
        multiMode = false;
        multiIndex = 0;
        VIEWS.forEach(v => viewData[v] = defaultState(v));
      } else {
        multiIndex = Math.min(multiIndex, multiCars.length - 1);
        const nextCar = multiCars[multiIndex];
        VIEWS.forEach(v => viewData[v] = Object.assign(defaultState(v), (nextCar.data && nextCar.data[v]) || {}));
      }
      currentView = "depan";
      loadViewState();
      multiRender();
      updateTemplateUI();
      showToast("Mobil dihapus dari Atur Semua");
      return;
    }
    const tpl = carTemplates.find(function(t){ return t.id === activeCarTplId; });
    if (tpl) {
      const ok = await deleteCarTemplateById(tpl.id);
      if (ok) {
        closeSheet("deleteSheet");
        loadViewState();
      }
      return;
    }
    const ok = await askConfirm("Hapus Mobil Ini?", "Semua foto sisi mobil ini akan dikosongkan dari Kanvas.", "Hapus Mobil");
    if (!ok) return;
    closeSheet("deleteSheet");
    if (activeDraftId) {
      const draftId = activeDraftId;
      activeDraftId = "";
      carDrafts = carDrafts.filter(function(d){ return d.id !== draftId; });
      try { await saveCarDrafts(); renderCarDraftList(); } catch (e) {}
    }
    templateData = null;
    bulkItems = [];
    editIndex = -1;
    cancelEditUI();
    activeCarTplId = "";
    bulkCarTplId = "";
    activeVaultIndex = -1;
    bulkStartNumber = 1;
    try { await persistActiveCarTplId(); } catch (e) {}
    try { await lsSet("platBulkCarTplId", ""); } catch (e) {}
    try { await lsSet("platActiveVaultIndex", -1); } catch (e) {}
    try { await lsSet("platBulkStartNum", 1); } catch (e) {}
    try { await lsRemove(TEMPLATE_STORAGE_KEY); } catch (e) {}
    try { await lsRemove(BULK_STORAGE_KEY); } catch (e) {}
    VIEWS.forEach(v => viewData[v] = defaultState(v));
    currentView = "depan";
    editorOpen = false;
    updateTemplateUI();
    renderBulk();
    loadViewState();
    showToast("Mobil ini dihapus dari Kanvas");
  });
  ["dragenter", "dragover"].forEach(n => stage.addEventListener(n, e => { e.preventDefault(); stage.classList.add("dragover"); }));
  ["dragleave", "dragend"].forEach(n => stage.addEventListener(n, e => { e.preventDefault(); stage.classList.remove("dragover"); }));
  stage.addEventListener("drop", e => {
    e.preventDefault();
    stage.classList.remove("dragover");
    if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files.length) processFiles(e.dataTransfer.files);
  });
  let isDragging = false, startX = 0, startY = 0, startLeft = 50, startTop = 80;
  platePreview.addEventListener("pointerdown", e => {
    if (imageWrap.hidden) return;
    e.preventDefault(); e.stopPropagation();
    isDragging = true;
    platePreview.setPointerCapture(e.pointerId);
    startX = e.clientX; startY = e.clientY;
    const st = viewData[currentView];
    startLeft = parseFloat(st.left) || 50;
    startTop = parseFloat(st.top) || 80;
  });
  platePreview.addEventListener("pointermove", e => {
    if (!isDragging) return;
    const rect = imageWrap.getBoundingClientRect();
    const nl = clamp(startLeft + ((e.clientX - startX) / rect.width) * 100, 0, 100);
    const nt = clamp(startTop + ((e.clientY - startY) / rect.height) * 100, 0, 100);
    const st = viewData[currentView];
    st.left = nl + "%"; st.top = nt + "%";
    platePreview.style.left = st.left; platePreview.style.top = st.top;
  });
  const endPlateDrag = e => {
    if (!isDragging) return;
    isDragging = false;
    try { platePreview.releasePointerCapture(e.pointerId); } catch (err) {}
    const st = viewData[currentView];
    if (templateData && templateData[currentView]) {
      templateData[currentView].left = st.left;
      templateData[currentView].top = st.top;
      scheduleTemplateSave();
    }
  };
  platePreview.addEventListener("pointerup", endPlateDrag);
  platePreview.addEventListener("pointercancel", endPlateDrag);

  function renderSwatches() {
    if ($("btnColorPlat")) $("btnColorPlat").style.backgroundColor = warnaEl.value;
    if ($("btnColorTeks")) $("btnColorTeks").style.backgroundColor = warnaTeksEl.value;
  }
  function setPlateColor(hex, name, autoText, shadowOverride) {
    warnaEl.value = hex;
    if (autoText) warnaTeksEl.value = isDark(hex) ? "#ffffff" : "#000000";
    const resolvedName = name || nameFor(hex);
    plateColorName = resolvedName;
    if (shadowOverride !== undefined && shadowOverride !== null && shadowOverride !== "") {
      warnaShadowEl.value = shadowOverride;
    } else if (autoText) {
      warnaShadowEl.value = defaultShadowForPlate(hex, resolvedName);
    }
    renderSwatches();
    syncTnkbPills();
    applyPlate();
    /* Preset per warna: ganti warna plat -> kalibrasi preset warna itu langsung
       diterapkan. Tidak menyentuh fungsi preview (stylePlate / drawPlate). */
    if (presetReady) {
      const _def = presetColorDef(resolvedName);
      if (_def) {
        presetColor = _def.name;
        applyPresetValues(getActivePreset(_def.name), { save: false, skipPreview: true });
        renderPresetUI();
      } else {
        try { renderPresetUI(); } catch (e) {}
      }
    }
  }
  function syncTnkbPills() {
    const cur = (warnaEl.value || "").toLowerCase();
    document.querySelectorAll("#tnkbPresets .tnkb-pill").forEach(b => b.classList.toggle("on", (b.dataset.bg || "").toLowerCase() === cur));
  }
  $("tnkbPresets").addEventListener("click", e => {
    const pill = e.target.closest(".tnkb-pill");
    if (!pill) return;
    warnaTeksEl.value = pill.dataset.txt;
    setPlateColor(pill.dataset.bg, pill.dataset.name, false, pill.dataset.sh);
    syncTnkbPills();
    showToast("Preset TNKB " + pill.dataset.name + " diterapkan ✓");
  });
  
  warnaEl.addEventListener("input", () => setPlateColor(warnaEl.value, nameFor(warnaEl.value), true));
  warnaTeksEl.addEventListener("input", () => { applyPlate(); renderSwatches(); });
  if (warnaShadowEl) warnaShadowEl.addEventListener("input", () => { applyPlate(); renderSwatches(); });

  let activeColorTarget = 'plat';
  const extraPresets = [
    { n: "Putih", v: "#ffffff" }, { n: "Hitam", v: "#111111" }, { n: "Kuning", v: "#f5c518" },
    { n: "Merah", v: "#e63946" }, { n: "Hijau", v: "#2ecc71" }, { n: "Biru", v: "#3498db" },
    { n: "Oranye", v: "#f39c12" }, { n: "Ungu", v: "#9b59b6" }, { n: "Abu", v: "#95a5a6" },
    { n: "Pink", v: "#fd79a8" }, { n: "Coklat", v: "#8b4513" }, { n: "Cyan", v: "#00cec9" }
  ];
  function openColorPicker(target) {
    activeColorTarget = target;
    $("colorPickerTitle").textContent = target === 'plat' ? "Warna Plat" : (target === 'teks' ? "Warna Teks" : "Warna Emboss Teks");
    const currentHex = target === 'plat' ? warnaEl.value : (target === 'teks' ? warnaTeksEl.value : warnaShadowEl.value);
    $("customColorPicker").value = currentHex;
    $("colorPickerPresets").innerHTML = extraPresets.map(p =>
      `<button type="button" class="sw${p.v === currentHex ? ' on' : ''}" data-color="${p.v}" style="--c:${p.v}; width:42px; height:42px;" aria-label="${p.n}"></button>`
    ).join("");
    openSheet("colorPickerSheet");
  }
  $("btnColorPlat").addEventListener("click", () => openColorPicker('plat'));
  $("btnColorTeks").addEventListener("click", () => openColorPicker('teks'));
  
  $("colorPickerPresets").addEventListener("click", e => {
    const b = e.target.closest(".sw");
    if (!b) return;
    $("colorPickerPresets").querySelectorAll(".sw").forEach(s => s.classList.remove("on"));
    b.classList.add("on");
    $("customColorPicker").value = b.dataset.color;
    const color = b.dataset.color;
    if (activeColorTarget === 'plat') setPlateColor(color, nameFor(color), true);
    else if (activeColorTarget === 'teks') { warnaTeksEl.value = color; applyPlate(); renderSwatches(); }
    else { warnaShadowEl.value = color; applyPlate(); renderSwatches(); }
  });
  $("customColorPicker").addEventListener("input", () => {
    $("colorPickerPresets").querySelectorAll(".sw").forEach(s => s.classList.remove("on"));
    const color = $("customColorPicker").value;
    if (activeColorTarget === 'plat') setPlateColor(color, nameFor(color), true);
    else if (activeColorTarget === 'teks') { warnaTeksEl.value = color; applyPlate(); renderSwatches(); }
    else { warnaShadowEl.value = color; applyPlate(); renderSwatches(); }
  });
  $("closeColorPickerBtn").addEventListener("click", () => closeSheet("colorPickerSheet"));
  $("btnRandomPlate").addEventListener("click", () => {
    const regions = ["A", "B", "D", "F", "L", "N", "P", "S", "W", "Z", "AB", "AD", "BE", "DK", "KT", "KB", "PA", "PB", "BG", "BL", "BM", "BP", "BB", "BK"];
    const letters = "ABCDEFGHJKLMNOPQRSTUVWXYZ";
    const reg = regions[Math.floor(Math.random() * regions.length)];
    const num = Math.floor(Math.random() * 9999) + 1;
    const suf = Array.from({length: 3}, () => letters[Math.floor(Math.random() * letters.length)]).join("");
    nomorEl.value = `${reg} ${num} ${suf}`;
    bulanEl.value = String(Math.floor(Math.random() * 12) + 1).padStart(2, "0");
    tahunEl.value = String(Math.floor(Math.random() * 30) + 1).padStart(2, "0");
    applyPlate();
    showToast("Nomor acak dibuat ✓");
  });
  nomorEl.addEventListener("input", (e) => {
    const start = e.target.selectionStart, end = e.target.selectionEnd;
    e.target.value = e.target.value.toUpperCase();
    e.target.setSelectionRange(start, end);
    applyPlate();
  });
  const handleNumericInput = (e) => {
    const start = e.target.selectionStart, end = e.target.selectionEnd;
    let val = e.target.value.replace(/\D/g, "").slice(0, 2);
    if (e.target.id === "bulan" && val.length === 2) {
      const n = parseInt(val, 10);
      if (n < 1) val = "01";
      else if (n > 12) val = "12";
    }
    e.target.value = val;
    e.target.setSelectionRange(Math.min(start, val.length), Math.min(end, val.length));
    applyPlate();
  };
  bulanEl.addEventListener("input", handleNumericInput);
  tahunEl.addEventListener("input", handleNumericInput);
  function setChip(el, locked, name) {
    el.classList.toggle("ok", locked);
    el.querySelector("b").textContent = locked ? (name ? "Bulk: " + name : "Bulk Aktif") : "Belum Pilih Mobil";
  }
  function renderTemplateStrip() {
    const strip = $("templateStrip");
    var _bt = bulkTemplateData();
    if (!_bt) { strip.innerHTML = ""; return; }
    strip.innerHTML = VIEWS.filter(v => _bt[v] && _bt[v].img).map(v =>
      `<figure><img src="${esc(_bt[v].img)}" alt="Template ${VIEW_LABEL[v]}"><figcaption>${VIEW_LABEL[v]}</figcaption></figure>`
    ).join("");
  }
  function renderPlatCarStatus() {
    const box = $("platCarStatus"); if (!box) return;
    const status = bulkCarStatus();
    const name = $("platCarName"), sub = $("platCarSub"), btn = $("btnPlatPickCar"), thumb = $("platCarThumb");
    box.classList.toggle("on", !!status);
    if (name) name.textContent = status ? status.name : "Belum ada mobil dipilih";
    if (sub) sub.textContent = status ? status.sub : "Pilih mobil dari katalog dulu, baru nopol bisa masuk Bulk";
    if (btn) btn.textContent = status ? "Ganti" : "Pilih Mobil";
    if (thumb) {
      const src = status ? templateThumb(status.data) : "";
      thumb.hidden = !src;
      if (src && thumb.getAttribute("src") !== src) thumb.src = src;
    }
  }
  function updateTemplateUI() { updateTemplateUICore(); }
  function updateTemplateUICore() {
    const locked = !!templateData;
    const bulkStatus = bulkCarStatus();
    const hasBulkCar = !!bulkStatus;
    const hasItems = bulkItems.length > 0;
    setChip($("templateChip"), locked || hasBulkCar, bulkStatus ? bulkStatus.name : "");
    $("lockCanvasBtn").hidden = locked || !VIEWS.some(v => viewData[v].img);
    $("bulkActions").hidden = false;
    renderPlatCarStatus();
    $("pasteBtn").hidden = !(locked || hasBulkCar);
    $("btnSortBulk").hidden = bulkItems.length < 2;
    $("btnCopyList").hidden = !bulkItems.length;
    $("bulkListCard").hidden = (!locked && !hasBulkCar && !hasItems);
    $("bulkEmpty").hidden = (locked || hasBulkCar || hasItems);
    $("unlockTemplateBtn").hidden = !(locked || hasBulkCar);
    toggleEditorBtn.hidden = !locked;
    $("lockedNote").hidden = !(locked && !editorOpen);
    manualTools.hidden = locked && !editorOpen;
    $("updateTemplateBtn").hidden = !(locked && editorOpen);
    toggleEditorBtn.innerHTML = editorOpen
      ? ico("eye-off") + "Sembunyikan Editor Kanvas"
      : ico("eye") + "Buka Editor Kanvas";
    renderTemplateStrip();
    try{ renderEditorCarSwitch(); }catch(e){}
    try{ renderCarTplSelect(); }catch(e){}
    renderBulk();
  }
  if($("lockTemplateBtn")) $("lockTemplateBtn").addEventListener("click", async () => {
    if (typeof multiMode !== "undefined" && multiMode && !templateData) { await saveAllMultiTemplates(); return; }
    const hasImage = VIEWS.some(v => viewData[v].img);
    if (!hasImage) return showToast("Import minimal 1 foto kendaraan!", true);
    templateData = JSON.parse(JSON.stringify(viewData));
    templateData._formDefaults = currentFormItem();
    if (!await saveTemplate()) { templateData = null; return; }
    let _lockedTpl = null;
    try{ _lockedTpl = await upsertCurrentAsCarTpl(); }catch(e){}
    if(_lockedTpl){ bulkCarTplId = _lockedTpl.id; activeCarTplId = _lockedTpl.id; try{ await persistActiveCarTplId(); }catch(e){} try{ await lsSet("platBulkCarTplId", bulkCarTplId); }catch(e){} }
    // Kalau kanvas ini berasal dari draf, hapus drafnya setelah berhasil jadi template.
    if(activeDraftId){
      const _did = activeDraftId;
      activeDraftId = "";
      const _before = carDrafts.length;
      carDrafts = carDrafts.filter(function(x){ return x.id !== _did; });
      if(carDrafts.length !== _before){ try{ await saveCarDrafts(); }catch(e){} try{ renderCarDraftList(); }catch(e){} }
    }
    setActiveTipe(catalogLockedNameForAi() || (viewData && viewData[currentView] && viewData[currentView].brand) || "");
    editorOpen = false;
    activeVaultIndex = -1;
    await lsSet("platActiveVaultIndex", -1);
    updateTemplateUI();
    try{ syncCanvasTabsFromTemplates(); }catch(e){}
    showToast("Template dikunci ✓ Pilih mobil di Bulk untuk produksi.");
  });
  $("lockCanvasBtn").addEventListener("click", () => { const _b = $("lockTemplateBtn"); if (_b) _b.click(); });
  $("unlockTemplateBtn").addEventListener("click", async () => {
    const _vaultSnap = vaultSnapshotMeta();
    const _selCar = _vaultSnap ? null : carTemplates.find(function(x){ return x.id === (bulkCarTplId || activeCarTplId); });
    const _selName = _vaultSnap ? _vaultSnap.name : (_selCar ? _selCar.name : "");
    const ok = await askConfirm("Kosongkan Bulk & Lepas Mobil Ini?", _vaultSnap ? ("Antrean Bulk akan dikosongkan dan mobil snapshot Vault \"" + _selName + "\" akan dilepas dari Bulk. Vault asal dan mobil di Showroom tetap aman.") : _selName ? ("Antrean Bulk akan dikosongkan dan \"" + _selName + "\" akan dilepas dari Bulk. Mobil di katalog Showroom tetap aman.") : "Antrean Bulk akan dikosongkan. Tidak ada mobil yang dipilih.", "Kosongkan & Lepas");
    if (ok && _vaultSnap) {
      bulkItems = [];
      templateData = null;
      bulkCarTplId = "";
      activeCarTplId = "";
      activeVaultIndex = -1;
      editIndex = -1;
      bulkPreviewIndex = -1;
      bulkStartNumber = 1;
      editorOpen = false;
      activeTipeMobil = "";
      refreshBulkTipeLine();
      await persistActiveCarTplId();
      try{ await lsSet("platBulkCarTplId", ""); }catch(e){}
      await lsSet("platActiveVaultIndex", -1);
      await lsSet("platBulkStartNum", 1);
      await lsRemove(TEMPLATE_STORAGE_KEY);
      await lsRemove(BULK_STORAGE_KEY);
      VIEWS.forEach(v => viewData[v] = defaultState());
      currentView = "depan";
      cancelEditUI();
      nomorEl.value = "";
      bulanEl.value = "";
      tahunEl.value = "";
      setPlateColor("#ffffff", "Putih", true);
      updateTemplateUI();
      loadViewState();
      setTab("bulk");
      showToast("Bulk dikosongkan & mobil Vault dilepas ✓");
      return;
    }
    if (ok && !_selCar && carTemplates.length) {
      bulkItems = [];
      activeVaultIndex = -1;
      await lsSet("platActiveVaultIndex", -1);
      await lsRemove(BULK_STORAGE_KEY);
      editIndex = -1;
      cancelEditUI();
      renderBulk();
      showToast("Bulk dikosongkan ✓");
      return;
    }
    if (ok && _selCar && carTemplates.length > 1) {
      bulkItems = [];
      activeVaultIndex = -1; await lsSet("platActiveVaultIndex", -1);
      await lsRemove(BULK_STORAGE_KEY);
      editIndex = -1;
      bulkStartNumber = 1;
      await lsSet("platBulkStartNum", 1);
      cancelEditUI();
      await deleteCarTemplateById(_selCar.id, { silent: true });
      renderCarTplSelect(); renderBulk(); updateTemplateUI();
      showToast("Bulk dikosongkan & \"" + _selName + "\" dilepas ✓");
      return;
    }
    if (!ok) return;
    templateData = null;
    bulkItems = [];
    carTemplates = []; try{ await saveCarTemplates(); }catch(e){}
    try { const _keepIds = new Set(multiCars.map(function(c){ return c.draftId || c.id; })); carDrafts = carDrafts.filter(function(d){ return !_keepIds.has(d.id); }); await saveCarDrafts(); } catch (e) {}
    activeDraftId = "";
    multiMode = false; multiCars = []; multiIndex = 0; try{ multiRender(); }catch(e){}
    activeCarTplId = "";
    try{ await persistActiveCarTplId(); }catch(e){}
    try{ renderCarTplSelect(); }catch(e){}
    activeTipeMobil = "";
    refreshBulkTipeLine();
    editIndex = -1;
    bulkStartNumber = 1;
    editorOpen = false;
    await lsSet("platBulkStartNum", 1);
    await lsRemove(TEMPLATE_STORAGE_KEY);
    await lsRemove(BULK_STORAGE_KEY);
    VIEWS.forEach(v => viewData[v] = defaultState());
    activeVaultIndex = -1;
    await lsSet("platActiveVaultIndex", activeVaultIndex);
    currentView = "depan";
    cancelEditUI();
    nomorEl.value = "";
    bulanEl.value = "";
    tahunEl.value = "";
    setPlateColor("#ffffff", "Putih", true);
    updateTemplateUI();
    loadViewState();
    setTab("bulk");
    showToast("Bulk dikosongkan. Pilih mobil dari katalog untuk mulai lagi.");
  });
  function renderEditorCarSwitch() {
    const bar = $("carEditSwitch"); if (!bar) return;
    const show = !!templateData && editorOpen && carTemplates.length > 1;
    bar.hidden = !show; if (!show) return;
    $("carEditList").innerHTML = carTemplates.map(function (t, i) {
      const v = VIEWS.find(function (x) { return t.data && t.data[x] && t.data[x].img; });
      const thumb = v ? t.data[v].img : "";
      return '<button type="button" class="multi-pill' + (t.id === activeCarTplId ? ' on' : '') + '" data-car-id="' + esc(t.id) + '">' + (thumb ? '<img src="' + thumb + '" alt="">' : '') + '<span>Mobil #' + (i + 1) + '<span class="multi-pill-sub">' + esc(t.name || "") + '</span></span></button>';
    }).join("");
  }
  async function editorLoadCar(id, persistCurrent) {
    const tpl = carTemplates.find(function (t) { return t.id === id; });
    if (!tpl || !tpl.data) return false;
    if (persistCurrent && activeCarTplId && !vaultSnapshotMeta() && VIEWS.some(function (v) { return viewData[v].img; })) {
      const ex = carTemplates.find(function (t) { return t.id === activeCarTplId; });
      if (ex) { const snap = JSON.parse(JSON.stringify(viewData)); snap._formDefaults = currentFormItem(); ex.data = snap; ex.updatedAt = Date.now(); try { await saveCarTemplates(); } catch (e) {} }
    }
    const _hadVaultSnapshot = !!vaultSnapshotMeta();
    templateData = cloneTemplateData(tpl.data);
    VIEWS.forEach(function (v) { viewData[v] = Object.assign(defaultState(), tpl.data[v] || {}); });
    const first = VIEWS.find(function (v) { return viewData[v].img; });
    if (first) currentView = first;
    activeCarTplId = id; bulkCarTplId = id;
    try { await persistActiveCarTplId(); } catch (e) {}
    try { await lsSet("platBulkCarTplId", bulkCarTplId); } catch (e) {}
    if (_hadVaultSnapshot) {
      activeVaultIndex = -1;
      try { await lsSet("platActiveVaultIndex", -1); } catch (e) {}
    }
    try { await saveTemplate(); } catch (e) {}
    try { setActiveTipe(tpl.name || ""); } catch (e) {}
    try { loadViewState(); } catch (e) {}
    updateTemplateUI();
    if (persistCurrent) showToast('Mobil "' + (tpl.name || "") + '" siap diedit \u2713');
    return true;
  }
  $("carEditList").addEventListener("click", function (e) {
    const b = e.target.closest("[data-car-id]");
    if (b && b.dataset.carId !== activeCarTplId) editorLoadCar(b.dataset.carId, true);
  });
  toggleEditorBtn.addEventListener("click", () => {
    editorOpen = !editorOpen;
    updateTemplateUI();
    if (editorOpen) {
      loadViewState();
      if (carTemplates.length > 1 && !vaultSnapshotMeta()) editorLoadCar(bulkCarTplId || activeCarTplId || carTemplates[0].id, false);
    }
  });
  $("updateTemplateBtn").addEventListener("click", async () => {
    if (!VIEWS.some(v => viewData[v].img)) return showToast("Template butuh minimal 1 foto", true);
    const prev = templateData;
    templateData = JSON.parse(JSON.stringify(viewData));
    templateData._formDefaults = currentFormItem();
    if (!await saveTemplate()) { templateData = prev; return; }
    let _updatedTpl = null;
    try{ _updatedTpl = await upsertCurrentAsCarTpl(); }catch(e){}
    if(_updatedTpl){ bulkCarTplId = _updatedTpl.id; activeCarTplId = _updatedTpl.id; try{ await persistActiveCarTplId(); }catch(e){} try{ await lsSet("platBulkCarTplId", bulkCarTplId); }catch(e){} }
    // Kalau kanvas ini berasal dari draf, hapus drafnya setelah berhasil jadi template.
    if(activeDraftId){
      const _did = activeDraftId;
      activeDraftId = "";
      const _before = carDrafts.length;
      carDrafts = carDrafts.filter(function(x){ return x.id !== _did; });
      if(carDrafts.length !== _before){ try{ await saveCarDrafts(); }catch(e){} try{ renderCarDraftList(); }catch(e){} }
    }
    setActiveTipe(catalogLockedNameForAi() || (viewData && viewData[currentView] && viewData[currentView].brand) || "");
    editorOpen = carTemplates.length > 1;
    activeVaultIndex = -1;
    await lsSet("platActiveVaultIndex", -1);
    updateTemplateUI();
    showToast("Template diperbarui ✓");
  });
  function chipHtml(it) {
    return `
      <div class="plate-mini-wrap">
        <div class="plate plate-mini"
             data-nomor="${esc(it.nomor)}"
             data-bulan="${esc(it.bulan || '')}"
             data-tahun="${esc(it.tahun || '')}"
             data-warna="${esc(it.warna)}"
             data-warnateks="${esc(it.warnaTeks || (isDark(it.warna) ? '#fff' : '#111'))}"
             data-warnashadow="${esc(it.warnaShadow || defaultShadowForPlate(it.warna))}"
             data-warnaname="${esc(it.warnaName || nameFor(it.warna))}">
          <span class="plate-text"></span>
          <span class="plate-year"></span>
          <div class="plate-logo"></div>
        </div>
      </div>`;
  }
  function paintOneMini(el, st) {
    if (!el || el.dataset.painted === "1") return;
    const p = {
      nomor: el.dataset.nomor,
      bulan: el.dataset.bulan,
      tahun: el.dataset.tahun,
      warna: el.dataset.warna,
      warnaTeks: el.dataset.warnateks,
      warnaShadow: el.dataset.warnashadow,
      warnaName: el.dataset.warnaname
    };
    stylePlate(el, el.querySelector('.plate-text'), el.querySelector('.plate-year'), st, p);
    el.style.filter = "none";
    el.dataset.painted = "1";
  }
  /* FIX: observer disimpan PER CONTAINER (container._miniObserver),
     bukan 1 variabel global. Kalau pakai 1 observer global, paintMiniPlates
     dari vault me-disconnect observer bulk (dan sebaliknya) — mini yang
     belum sempat ke-paint jadi tidak pernah ke-paint, tampil plat kosong. */
  function paintMiniPlates(container) {
    if (!container) return;
    const _btSt = (container && container._vaultTpl) || bulkTemplateData() || templateData; const st = (_btSt && VIEWS.map(v => _btSt[v]).find(s => s && s.img)) || viewData[currentView];
    const els = Array.from(container.querySelectorAll('.plate-mini'));
    if (!els.length) return;
    if (typeof IntersectionObserver === "undefined") { els.forEach(el => paintOneMini(el, st)); return; }
    if (container._miniObserver) container._miniObserver.disconnect();
    const obs = new IntersectionObserver((entries) => {
      entries.forEach(en => {
        if (en.isIntersecting) { paintOneMini(en.target, st); obs.unobserve(en.target); }
      });
    }, { rootMargin: "250px 0px", threshold: 0.01 });
    container._miniObserver = obs;
    els.forEach(el => { if (el.dataset.painted !== "1") obs.observe(el); });
  }
  function bulkRevealIndex(i){
    requestAnimationFrame(function(){
      const row = bulkListEl.querySelector('.q-item[data-index="' + i + '"]');
      if(row) row.scrollIntoView({ block: "center", behavior: "smooth" });
    });
  }
  function renderBulkCore() {
    const _btNv = bulkTemplateData() || templateData; const nv = _btNv ? VIEWS.filter(v => _btNv[v] && _btNv[v].img).length : 0;
    const _visibleCount = bulkItems.filter(it => bulkMatch(it)).length;
    $("bulkCount").textContent = (bulkQ ? _visibleCount + " dari " + bulkItems.length : bulkItems.length) + " nopol" + (nv ? " • " + nv + " sudut • " + (bulkItems.length * nv) + " output" : "");
    refreshBulkTipeLine();
    const badge = $("navBadge");
    badge.textContent = bulkItems.length;
    badge.hidden = !bulkItems.length;
    if($("btnSortBulk")) $("btnSortBulk").hidden = bulkItems.length < 2;
    if($("btnCopyList")) $("btnCopyList").hidden = !bulkItems.length;
    if (!bulkItems.length) {
      bulkListEl.innerHTML = `<div class="empty-state">${ico("layers")}<b>Antrean Masih Kosong</b><span>Tambahkan nomor plat di tab Plat atau gunakan fitur Tempel Banyak.</span></div>`;
      return;
    }
    const _visible = bulkItems.map((it, i) => ({ it, i })).filter(x => bulkMatch(x.it));
    bulkListEl.innerHTML = bulkItems.map((it, i) => !bulkMatch(it) ? "" : `
      <div class="q-item${i === editIndex ? " editing" : ""}${i === bulkPreviewIndex ? " sel" : ""}" data-index="${i}">
        <div class="row-num-wrap">
          ${_visible[0] && _visible[0].i === i
            ? `<input type="number" id="bulkStartNum" class="row-num-input" value="${bulkStartNumber}" min="0" max="9999">`
            : `<span class="row-num-span" data-i="${i}">${bulkStartNumber + _visible.findIndex(x => x.i === i)}</span>`}
        </div>
        ${wrapMiniWithTipe(it, getAITipe())}
        <div class="q-side">
        ${tipeAboveHtml(it)}
        <div class="q-actions">
          <button type="button" class="icon-act" data-act="edit" data-index="${i}" title="Edit" aria-label="Edit ${esc(it.nomor)}">${ico("pencil")}</button>
          <button type="button" class="icon-act" data-act="dup" data-index="${i}" title="Duplikat" aria-label="Duplikat ${esc(it.nomor)}">${ico("copy")}</button>
          <button type="button" class="icon-act danger" data-act="del" data-index="${i}" title="Hapus" aria-label="Hapus ${esc(it.nomor)}">${ico("x")}</button>
        </div>
        </div>
      </div>`).join("");
    if (!bulkListEl.innerHTML.trim()) {
      bulkListEl.innerHTML = `<div class="empty-state">${ico("search")}<b>Tidak Ditemukan</b><span>Tidak ada nopol, warna, atau tipe yang sesuai kata kunci.</span><button type="button" class="btn btn-muted btn-xs" data-act="clear-search">Hapus Filter</button></div>`;
    }
    paintMiniPlates(bulkListEl);
  }
  bulkListEl.addEventListener("input", async e => {
    if (e.target.id === "bulkStartNum") {
      const val = parseInt(e.target.value, 10);
      if (!isNaN(val) && val >= 0) {
        bulkStartNumber = val;
        await lsSet("platBulkStartNum", bulkStartNumber);
        bulkListEl.querySelectorAll(".row-num-span").forEach((span, _vi) => {
          span.textContent = bulkStartNumber + _vi;
        });
      }
    }
  });
  bulkListEl.addEventListener("click", async e => {
    const mini = e.target.closest(".plate-mini-wrap");
    if (mini) { const row = mini.closest(".q-item"); const refBtn = row ? row.querySelector("button[data-act='edit']") : null; if (refBtn) { const idx = parseInt(refBtn.dataset.index, 10); const it2 = bulkItems[idx]; if (it2) { bulkPreviewIndex = idx; bulkListEl.querySelectorAll(".q-item.sel").forEach(function(x){ x.classList.remove("sel"); }); if(row) row.classList.add("sel"); openPreview(it2, it2.nomor); } } return; }
    const btn = e.target.closest("button[data-act]");
    if (!btn) return;
    if (btn.dataset.act === "clear-search") { bulkQ = ""; $("bulkSearch").value = ""; renderBulk(); $("bulkSearch").focus(); return; }
    const i = parseInt(btn.dataset.index, 10);
    const it = bulkItems[i];
    if (!it) return;
    const act = btn.dataset.act;
    if (act === "del") {
      const ok = await askConfirm("Hapus Nopol?", "Nopol " + it.nomor + " akan dihapus dari antrean.", "Hapus");
      if (!ok) return;
      const removed = bulkItems.splice(i, 1)[0];
      if (editIndex === i) cancelEditUI(); else if (editIndex > i) editIndex--;
      if (bulkPreviewIndex === i) bulkPreviewIndex = -1; else if (bulkPreviewIndex > i) bulkPreviewIndex--;
      await saveBulkData();
      if(!bulkItems.length) clearActiveTipeOnEmpty();
      renderBulk();
      showToast("Item dihapus", false, {
        label: "Urungkan",
        fn: async () => {
          const at = Math.min(i, bulkItems.length);
          bulkItems.splice(at, 0, removed);
          if (editIndex >= at) editIndex++;
          if (bulkPreviewIndex >= at) bulkPreviewIndex++;
          await saveBulkData();
          restoreActiveTipeFromBulk();
          renderBulk();
          showToast("Item dikembalikan ✓");
        }
      });
    } else if (act === "dup") {
      if (bulkItems.length >= 500) return showToast("Maksimal 500 nopol per antrean!", true);
      bulkItems.splice(i + 1, 0, Object.assign({}, it));
      if (editIndex > i) editIndex++;
      bulkPreviewIndex = i + 1;
      await saveBulkData();
      renderBulk(); bulkRevealIndex(bulkPreviewIndex);
      showToast("Nopol diduplikat ✓");
    } else if (act === "edit") {
      startEdit(i);
    }
  });
  $("btnExportCsv").addEventListener("click", () => {
    if (!bulkItems.length) return showToast("Antrean kosong", true);
    const lines = ["Nomor,Bulan,Tahun,Warna,Tipe"];
    bulkItems.forEach(it => {
      const csvEsc = v => '"' + String(v == null ? "" : v).replace(/"/g, '""') + '"';
      lines.push([it.nomor, it.bulan || "", it.tahun || "", (it.warnaName && it.warnaName !== "Kustom" ? it.warnaName : (it.warna || "")), itemTipe(it)].map(csvEsc).join(","));
    });
    const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "Daftar_Nopol_" + Date.now() + ".csv";
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
    showToast("File CSV berhasil diunduh ✓");
  });
  $("dedupeBulkBtn").addEventListener("click", async () => {
    const backup = bulkItems.slice();
    const editItem = editIndex >= 0 ? bulkItems[editIndex] : null;
    const previewItem = bulkPreviewIndex >= 0 ? bulkItems[bulkPreviewIndex] : null;
    const unique = [];
    const seen = new Set();
    let removedCount = 0;
    bulkItems.forEach(it => {
      const key = ((it.nomor || "") + "|" + (it.bulan || "") + "|" + (it.tahun || "") + "|" + (it.warna || "")).toUpperCase().replace(/\s+/g, "");
      if (!seen.has(key)) { seen.add(key); unique.push(it); } else removedCount++;
    });
    if (removedCount === 0) return showToast("Tidak ada nopol duplikat ✓");
    bulkItems = unique;
    editIndex = editItem ? bulkItems.indexOf(editItem) : -1;
    if (editIndex < 0) cancelEditUI();
    bulkPreviewIndex = previewItem ? bulkItems.indexOf(previewItem) : -1;
    await saveBulkData();
    renderBulk();
    showToast(removedCount + " duplikat dihapus ✓", false, { label: "Urungkan", fn: async () => { bulkItems = backup; editIndex = editItem ? bulkItems.indexOf(editItem) : -1; bulkPreviewIndex = previewItem ? bulkItems.indexOf(previewItem) : -1; await saveBulkData(); renderBulk(); showToast("Duplikat dikembalikan ✓"); } });
  });
  $("clearBulkBtn").addEventListener("click", async () => {
    if (!bulkItems.length) return showToast("Antrean sudah kosong", true);
    if (!await askConfirm("Kosongkan Antrean?", "Semua nopol di antrean akan dihapus. Template tetap terkunci.", "Kosongkan")) return;
    const backup = bulkItems;
    const backupTipe = activeTipeMobil;
    const backupVault = activeVaultIndex;
    bulkItems = [];
    bulkPreviewIndex = -1; bulkQ = ""; $("bulkSearch").value = "";
    activeVaultIndex = -1;
    await lsSet("platActiveVaultIndex", -1);
    cancelEditUI();
    await saveBulkData();
    clearActiveTipeOnEmpty();
    renderBulk();
    showToast("Antrean dikosongkan", false, {
      label: "Urungkan",
      fn: async () => {
        bulkItems = backup.concat(bulkItems);
        activeTipeMobil = backupTipe;
        activeVaultIndex = backupVault;
        await lsSet("platActiveVaultIndex", activeVaultIndex);
        refreshBulkTipeLine();
        await saveBulkData();
        renderBulk();
        showToast("Antrean dikembalikan ✓");
      }
    });
  });
  function currentFormItem() {
    return {
      nomor: nomorEl.value.trim(),
      bulan: bulanEl.value.trim() || "11",
      tahun: tahunEl.value.trim() || "03",
      warna: warnaEl.value,
      warnaTeks: warnaTeksEl.value,
      warnaShadow: warnaShadowEl.value,
      warnaName: plateColorName || nameFor(warnaEl.value),
      tipeMobil: activeTipeMobil || templateBrand() || "",
      tipeSource: (activeTipeMobil || templateBrand()) ? "ai" : "manual"
    };
  }
  function fillForm(it) {
    nomorEl.value = it.nomor || "";
    bulanEl.value = it.bulan || "";
    tahunEl.value = it.tahun || "";
    warnaTeksEl.value = it.warnaTeks || (isDark(it.warna || "#fff") ? "#ffffff" : "#000000");
    warnaShadowEl.value = it.warnaShadow || defaultShadowForPlate(it.warna || "#ffffff", it.warnaName || nameFor(it.warna));
    setPlateColor(it.warna || "#ffffff", it.warnaName || nameFor(it.warna), false, warnaShadowEl.value);
  }
  function startEdit(i) {
    editIndex = i;
    bulkPreviewIndex = i;
    fillForm(bulkItems[i]);
    $("editBanner").hidden = false;
    $("editBannerText").textContent = "Mengedit " + bulkItems[i].nomor;
    $("addBtnLabel").textContent = "Simpan Perubahan";
    renderBulk();
    try { localStorage.setItem(PENDING_FOCUS_KEY, "nomor"); } catch (e) {}
    setTab("plat");
    nomorEl.focus();
  }
  function cancelEditUI() {
    editIndex = -1;
    $("editBanner").hidden = true;
    $("addBtnLabel").textContent = "Tambah ke Bulk";
  }
  $("cancelEditBtn").addEventListener("click", () => {
    const i = editIndex;
    cancelEditUI();
    nomorEl.value = "";
    applyPlate();
    if (i >= 0 && bulkItems[i]) { bulkPreviewIndex = i; setTab("bulk"); renderBulk(); bulkRevealIndex(i); }
    else { renderBulk(); nomorEl.focus(); }
  });
  async function tambahData() {
    if (!templateData) {
      const _bc = bulkTpl();
      if (!_bc || !(await applyCarTpl(_bc.id, { silent: true }))) {
        showToast("Pilih mobil dari katalog dulu", true);
        openCatalogModal("picker", "bulk");
        return;
      }
    }
    if (bulkItems.length >= 500 && editIndex < 0) return showToast("Maksimal 500 nopol per antrean!", true);
    const it = currentFormItem();
    if (!it.nomor) { showToast("Nomor plat belum diisi", true); nomorEl.focus(); return; }
    const dupKey = (it.nomor + "|" + it.bulan + "|" + it.tahun + "|" + it.warna).toUpperCase().replace(/\s+/g, "");
    const isDup = bulkItems.some((b, bi) => bi !== editIndex && ((b.nomor + "|" + b.bulan + "|" + b.tahun + "|" + b.warna) || "").toUpperCase().replace(/\s+/g, "") === dupKey);
    if (isDup) { showToast("Nopol " + it.nomor + " sudah ada di antrean", true); nomorEl.focus(); return; }
    if (editIndex >= 0) {
      const editedIndex = editIndex;
      const prev = bulkItems[editIndex];
      it.tipeMobil = itemTipe(prev);
      it.tipeSource = prev.tipeSource || "manual";
      it.warnaMobil = warnaMobilOf(prev);
      bulkItems[editIndex] = it;
      if (!await saveBulkData()) { bulkItems[editIndex] = prev; return; }
      cancelEditUI();
      bulkPreviewIndex = editedIndex;
      showToast("Perubahan disimpan ✓");
      renderBulk();
      nomorEl.value = "";
      applyPlate();
      setTab("bulk");
      bulkRevealIndex(editedIndex);
      return;
    } else {
      bulkItems.push(it);
      if (await saveBulkData() === false) { bulkItems.pop(); return; }
      const addedIndex = bulkItems.length - 1;
      showToast("Ditambahkan ke antrean ✓", false, { label: "Lihat", fn: async () => { bulkPreviewIndex = addedIndex; await setTab("bulk"); renderBulk(); bulkRevealIndex(addedIndex); } });
    }
    renderBulk();
    nomorEl.value = "";
    applyPlate();
    nomorEl.focus();
  }
  $("addBtn").addEventListener("click", tambahData);
  [nomorEl, bulanEl, tahunEl].forEach(el => el.addEventListener("keydown", e => {
    if (e.key === "Enter") { e.preventDefault(); tambahData(); }
  }));
  function parseColorToken(t) {
    const k = String(t || "").trim().toLowerCase();
    const p = PRESETS.find(x => x.n.toLowerCase() === k);
    if (p) return { hex: p.v, name: p.n };
    let m = k.match(/^#?([0-9a-f]{3})$/);
    if (m) m = ["", m[1][0]+m[1][0] + m[1][1]+m[1][1] + m[1][2]+m[1][2]];
    else m = k.match(/^#?([0-9a-f]{6})$/);
    if (m) return { hex: "#" + m[1], name: nameFor("#" + m[1]) };
    return null;
  }
  let pasteRawWithTipe = "";
  let pasteHiddenTipes = {};
  function isTipeLikeToken(t){
    var k = String(t || "").trim().toLowerCase();
    if(!k) return false;
    if(/^(\d{1,2})[\s.\-\/](\d{2,4})$/.test(k)) return false;
    if(/^(\d{4})[\s.\-\/](\d{1,2})$/.test(k)) return false;
    if(/^\d{1,2}$/.test(k)) return false;
    if(/^\d{4}$/.test(k)) return false;
    var _bm = {januari:1,jan:1,februari:1,feb:1,pebruari:1,maret:1,mar:1,april:1,apr:1,mei:1,juni:1,jun:1,juli:1,jul:1,agustus:1,agu:1,ags:1,september:1,sep:1,sept:1,oktober:1,okt:1,november:1,nov:1,desember:1,des:1};
    if(_bm[k]) return false;
    if(parseColorToken(t)) return false;
    return true;
  }
  function stripTipeForDisplay(text){
    var lines = String(text || "").split(/\r?\n/);
    var tipes = {};
    var hasTipe = false;
    var out = lines.map(function(line){
      var parts = line.split(/[,;\t|]+/).map(function(s){ return s.replace(/^"|"$/g, "").trim(); });
      if(parts.length < 4){ return line; }
      var t1 = parts[1] || "";
      if(!isTipeLikeToken(t1)){ return line; }
      hasTipe = true;
      tipes[String(parts[0]||"").toUpperCase().replace(/\s+/g,"")] = csvTipeRaw(t1);
      var rest = parts.slice(0, 1).concat(parts.slice(2));
      return rest.join(",");
    });
    return { display: out.join("\n"), tipes: tipes, hasTipe: hasTipe };
  }
  function reattachTipes(displayText, tipes){
    var lines = String(displayText || "").split(/\r?\n/);
    return lines.map(function(line, idx){
      var _k = String((line.split(/[,;\t|]+/)[0]||"")).toUpperCase().replace(/\s+/g,""); var tp = (tipes || {})[_k] || "";
      if(!tp) return line;
      var parts = line.split(/[,;\t|]+/).map(function(s){ return s.replace(/^"|"$/g, "").trim(); });
      if(!parts.length || !parts[0]) return line;
      if(parts.length >= 2 && String(parts[1] || "").toLowerCase() === tp.toLowerCase()) return line;
      var rest = parts.slice(0, 1).concat([tp]).concat(parts.slice(1));
      return rest.join(",");
    }).join("\n");
  }
  function parsePaste(text) {
    const base = currentFormItem();
    const items = [];
    const warnings = [];
    text.split(/\r?\n/).map(l => l.trim()).filter(Boolean).forEach(line => {
      const parts = line.split(/[,;\t|]+/).map(s => s.replace(/^"|"$/g, "").trim());
      let rawNomor = (parts[0] || "").toUpperCase().replace(/\s+/g, " ").slice(0, 15);
      if (rawNomor === "NOMOR" || rawNomor === "NOPOL") return;
      const _h0 = String(parts[0] || "").toLowerCase();
      if (_h0.indexOf("nomor") === 0 || _h0.indexOf("nopol") === 0 || _h0 === "plat") return;
      const msgs = [];
      if (!rawNomor) msgs.push("Nomor plat kosong");
      else if (!/[A-Z]/.test(rawNomor) || !/[0-9]/.test(rawNomor)) msgs.push("Nopol harus mengandung huruf & angka");
      else if (/[^A-Z0-9\s]/.test(rawNomor)) msgs.push("Karakter tidak valid di nopol");
      const cleanNopol = rawNomor.replace(/[^A-Z0-9]/g, "");
      const m = cleanNopol.match(/^([A-Z]{1,3})([0-9]{1,4})([A-Z]{0,3})$/);
      if (m) rawNomor = m[1] + " " + m[2] + (m[3] ? " " + m[3] : "");
      const BULAN_MAP = {
        "januari": "01", "jan": "01", "februari": "02", "feb": "02", "pebruari": "02",
        "maret": "03", "mar": "03", "april": "04", "apr": "04", "mei": "05",
        "juni": "06", "jun": "06", "juli": "07", "jul": "07", "agustus": "08",
        "agu": "08", "ags": "08", "september": "09", "sep": "09", "sept": "09",
        "oktober": "10", "okt": "10", "november": "11", "nov": "11", "desember": "12", "des": "12"
      };
      let explicitTipe = "";
      let restParts = parts.slice(1);
      if (parts.length >= 4) {
        const t1 = String(parts[1] || "").trim();
        const low1 = t1.toLowerCase();
        const looksDate = /^(\d{1,2})[\s.\-\/](\d{2,4})$/.test(t1) || /^(\d{4})[\s.\-\/](\d{1,2})$/.test(t1) || !!BULAN_MAP[low1] || /^\d{1,2}$/.test(t1) || /^\d{4}$/.test(t1);
        const looksColor = !!parseColorToken(t1);
        if (!looksDate && !looksColor) { explicitTipe = csvTipeRaw(t1); restParts = parts.slice(2); }
        if (!explicitTipe && parts.length >= 4) { const _last = String(parts[parts.length - 1] || "").trim(); if (_last && isTipeLikeToken(_last) && !parseColorToken(_last)) { explicitTipe = csvTipeRaw(_last); restParts = restParts.slice(0, -1); } }
      }
      const it = Object.assign({}, base, { nomor: rawNomor });
      it.tipeMobil = explicitTipe || "";
      it.tipeSource = "csv";
      let parsedMonth = null, parsedYear = null;
      restParts.forEach(t => {
        const text = t.toLowerCase().trim();
        let foundM = false, foundY = false;
        const dateMatch = text.match(/^(\d{1,2})[\s.\-\/](\d{2,4})$/);
        const dateMatchRev = text.match(/^(\d{4})[\s.\-\/](\d{1,2})$/);
        if (dateMatch) {
          let mVal = parseInt(dateMatch[1], 10), yVal = dateMatch[2];
          if (mVal >= 1 && mVal <= 12) {
            parsedMonth = dateMatch[1].padStart(2, '0');
            parsedYear = yVal.length === 4 ? yVal.slice(-2) : yVal.padStart(2, '0');
            foundM = true; foundY = true;
          }
        } else if (dateMatchRev) {
          let mVal = parseInt(dateMatchRev[2], 10), yVal = dateMatchRev[1];
          if (mVal >= 1 && mVal <= 12) {
            parsedMonth = dateMatchRev[2].padStart(2, '0');
            parsedYear = yVal.slice(-2);
            foundM = true; foundY = true;
          }
        }
        if (!foundM || !foundY) {
          let year4 = text.match(/\b\d{4}\b/);
          if (year4 && !foundY) { parsedYear = year4[0].slice(-2); foundY = true; }
          text.split(/[\s\/\-.,]+/).forEach(w => {
            if (BULAN_MAP[w] && !foundM) { parsedMonth = BULAN_MAP[w]; foundM = true; }
          });
          if (!foundM) {
            let cleanText = year4 ? text.replace(year4[0], "").trim() : text;
            cleanText = cleanText.replace(/^[\s\/\-.,]+|[\s\/\-.,]+$/g, "");
            if (/^\d{1,2}$/.test(cleanText)) {
              const num = parseInt(cleanText, 10);
              if (num >= 1 && num <= 12 && parsedMonth === null) {
                parsedMonth = cleanText.padStart(2, '0');
                foundM = true;
              }
            }
          }
          if (!foundY && !(foundM && text === parsedMonth && text.length <= 2)) {
            let year2 = text.match(/\b\d{2}\b/);
            if (year2 && year2[0] !== parsedMonth) { parsedYear = year2[0]; foundY = true; }
          }
          if (!foundM && !foundY) {
            if (/^\d{1,2}$/.test(text)) {
              const num = parseInt(text, 10);
              if (parsedMonth === null) {
                if (num >= 1 && num <= 12) { parsedMonth = text.padStart(2, '0'); foundM = true; }
                else { msgs.push("Bulan '" + text + "' tidak valid (01-12)"); parsedMonth = "01"; foundM = true; }
              } else if (parsedYear === null) {
                parsedYear = text.padStart(2, '0');
                foundY = true;
              }
            } else if (/^\d{2}$/.test(text) && parsedYear === null) {
              parsedYear = text;
              foundY = true;
            }
          }
        }
        if (!foundM && !foundY) {
          const c = parseColorToken(t);
          if (c) {
            it.warna = c.hex;
            it.warnaName = c.name;
            it.warnaTeks = isDark(c.hex) ? "#ffffff" : "#000000";
            it.warnaShadow = defaultShadowForPlate(c.hex, c.name);
          } else {
            msgs.push("'" + t + "' bukan bulan/warna valid");
          }
        }
      });
      if (parsedMonth !== null) it.bulan = parsedMonth;
      if (parsedYear !== null) it.tahun = parsedYear;
      if (msgs.length) warnings.push({ line, msgs });
      else items.push(it);
    });
    return { items, warnings };
  }
  $("pasteBtn").addEventListener("click", () => {
    pasteRawWithTipe = ""; pasteHiddenTipes = {};
    $("pasteArea").value = "";
    /* pasteTipeLine dihapus: tidak ada lagi teks Tipe mobil di modal tempel */
    $("pasteCount").textContent = "0 nopol terdeteksi";
    $("pasteCount").style.color = "";
    $("pasteWarnings").innerHTML = "";
    $("pasteWarnings").style.display = "none";
    openSheet("pasteModal");
    setTimeout(() => $("pasteArea").focus(), 80);
  });
  $("closePasteBtn").addEventListener("click", () => closeSheet("pasteModal"));
  $("btnImportCsvFile").addEventListener("click", () => $("pasteFileInput").click());
  $("btnPasteClipboard").addEventListener("click", async () => {
    try {
      pasteHiddenTipes = {}; const t = await navigator.clipboard.readText();
      if (!t) return showToast("Clipboard kosong", true);
      $("pasteArea").value = t;
      $("pasteArea").dispatchEvent(new Event("input"));
      showToast("Tempelan dari clipboard ✓");
    } catch (e) {
      showToast("Gagal baca clipboard, tempel manual", true);
      $("pasteArea").focus();
    }
  });
  $("pasteFileInput").addEventListener("change", async e => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      pasteHiddenTipes = {}; let text = await file.text();
      if (text.charCodeAt(0) === 0xFEFF) text = text.slice(1);
      if (text.includes("\u0000")) {
        showToast("Format file tidak didukung. Simpan CSV sebagai UTF-8", true);
        return;
      }
      text = text.replace(/^\s+|\s+$/g, "");
      $("pasteArea").value = text;
      $("pasteArea").dispatchEvent(new Event("input"));
      showToast("File berhasil dibaca ✓");
    } catch (err) {
      showToast("Gagal membaca file: " + err.message, true);
    }
    e.target.value = "";
  });
  $("pasteArea").addEventListener("input", (e) => {
    const start = e.target.selectionStart, end = e.target.selectionEnd;
    e.target.value = e.target.value.toUpperCase();
    const _rawUpper = e.target.value;
    if(!_rawUpper.trim()){ pasteRawWithTipe = ""; pasteHiddenTipes = {}; }
    else {
      /* Tipe mobil JANGAN disembunyikan otomatis: yang diketik / ditempel di
         textarea tetap tampil apa adanya, misal B9999SSS,AVANZA,05.92,KUNING.
         parsePaste() sudah bisa baca tipe dari kolom ke-2, jadi tidak perlu
         lagi strip -> simpan hidden -> reattach. Hint textarea tidak diubah. */
      pasteRawWithTipe = _rawUpper;
      pasteHiddenTipes = {};
    }
    try { const _ns = Math.min(start, e.target.value.length); e.target.setSelectionRange(_ns, _ns); } catch (err) {}
    const { items, warnings } = parsePaste(pasteRawWithTipe || e.target.value);
    /* pasteTipeLine dihapus: tidak ada lagi teks Tipe mobil di modal tempel */
    const countEl = $("pasteCount"), warnHost = $("pasteWarnings");
    if (warnings.length === 0) {
      countEl.textContent = items.length + " nopol terdeteksi";
      countEl.style.color = "";
      warnHost.innerHTML = "";
      warnHost.style.display = "none";
    } else {
      countEl.textContent = items.length + " nopol valid, " + warnings.length + " baris bermasalah";
      countEl.style.color = "var(--bad)";
      warnHost.style.display = "flex";
      warnHost.innerHTML = warnings.map(w =>
        `<div class="paste-warn"><div class="pw-line">${esc(w.line.length > 40 ? w.line.slice(0, 40) + "…" : w.line)}</div><div class="pw-msg">${esc(w.msgs.join(" · "))}</div></div>`
      ).join("");
    }
  });
  $("pasteAddBtn").addEventListener("click", async () => {
    const { items: list, warnings } = parsePaste(pasteRawWithTipe || $("pasteArea").value);
    if (!list.length) {
      return showToast(warnings.length ? "Semua baris bermasalah. Perbaiki dulu." : "Belum ada nopol untuk ditambahkan", true);
    }
    if (bulkItems.length + list.length > 500) return showToast("Maksimal 500 nopol per antrean!", true);
    if (!templateData) { const _bc = bulkTpl(); if (!_bc || !(await applyCarTpl(_bc.id, { silent: true }))) { showToast("Pilih mobil dari katalog dulu", true); openCatalogModal("picker", "bulk"); return; } }
    // Baris bermasalah langsung dilewati, tanpa konfirmasi.
    const before = bulkItems.length;
    const seenPaste = new Set(bulkItems.map(b => ((b.nomor || "") + "|" + (b.bulan || "") + "|" + (b.tahun || "") + "|" + (b.warna || "")).toUpperCase().replace(/\s+/g, "")));
    const filteredList = list.filter(it => {
      const k = ((it.nomor || "") + "|" + (it.bulan || "") + "|" + (it.tahun || "") + "|" + (it.warna || "")).toUpperCase().replace(/\s+/g, "");
      if (seenPaste.has(k)) return false;
      seenPaste.add(k);
      return true;
    });
    const skippedDup = list.length - filteredList.length;
    if (!filteredList.length) return showToast(skippedDup ? "Semua nopol sudah ada di antrean" : "Belum ada nopol untuk ditambahkan", true);
    const _prevTipe = activeTipeMobil;
    bulkItems = bulkItems.concat(filteredList);
    // Tipe AI dipertahankan, tidak ditimpa tipe CSV
    if (!await saveBulkData()) { bulkItems = bulkItems.slice(0, before); activeTipeMobil = _prevTipe; refreshBulkTipeLine(); return; }
    updateTemplateUI();
    closeSheet("pasteModal");
    bulkPreviewIndex = before;
    showToast(filteredList.length + " nopol ditambahkan" + (skippedDup ? " • " + skippedDup + " duplikat dilewati" : "") + " ✓");
    setTab("bulk"); renderBulk(); bulkRevealIndex(before);
  });

  /* ===== PENERIMA KIRIMAN CSV -> BULK =====
     CSV (script panel-csv) menulis payload ke localStorage 'platPendingBulkImport'
     + BroadcastChannel 'nopol_bulk_sync' lalu klik tab Bulk. Di file gabungan
     tidak ada yang baca kiriman itu, jadi Bulk tidak terisi. Fungsi ini
     mengonsumsi kiriman itu (sekali pakai) dengan jalur yang sama persis
     seperti Tempel Banyak: parsePaste -> cek 500 -> cek template -> dedup
     -> simpan -> render. Dipanggil dari setTab("bulk") + listener BroadcastChannel;
     kunci localStorage dihapus dulu sebelum await supaya tidak dobel-apply. */
  async function consumePendingBulkImport() {
    var raw = null;
    try { raw = localStorage.getItem('platPendingBulkImport'); } catch (e) { raw = null; }
    if (!raw) return false;
    try { localStorage.removeItem('platPendingBulkImport'); } catch (e) {}
    var payload = null;
    try { payload = JSON.parse(raw); } catch (e) { return false; }
    var text = (payload && payload.text) || '';
    if (!text) return false;
    if (!templateData) { var _bc2 = bulkTpl(); if (!_bc2 || !(await applyCarTpl(_bc2.id, { silent: true }))) { showToast('Pilih mobil dari katalog dulu', true); return false; } }
    var parsed = parsePaste(text);
    var list = (parsed && parsed.items) || [];
    var _wmRaw = (payload && payload.warnaMobil) || {};
    var _wmByNomor = (payload && payload.warnaMobilByNomor) || {};
    var _wm = {};
    [_wmRaw, _wmByNomor].forEach(function(src){
      if(!src || typeof src !== "object") return;
      Object.keys(src).forEach(function(k){ _wm[String(k).toUpperCase().replace(/\s+/g, "")] = src[k]; });
    });
    list.forEach(function(it){
      if(typeof _wmRaw === "string" && _wmRaw.trim()){ it.warnaMobil = _wmRaw.trim(); return; }
      var _k = String(it.nomor || "").toUpperCase().replace(/\s+/g, "");
      if(_wm[_k]) it.warnaMobil = String(_wm[_k]).trim();
    });
    if (!list.length) {
      showToast((parsed && parsed.warnings && parsed.warnings.length) ? 'Semua baris bermasalah. Perbaiki dulu.' : 'Belum ada nopol untuk ditambahkan', true);
      return false;
    }
    if (bulkItems.length + list.length > 500) { showToast('Maksimal 500 nopol per antrean!', true); return false; }
    var before = bulkItems.length;
    var _bulkKey = function(b) { return ((b.nomor || '') + '|' + (b.bulan || '') + '|' + (b.tahun || '') + '|' + (b.warna || '')).toUpperCase().replace(/\s+/g, ''); };
    var _existingByKey = {};
    bulkItems.forEach(function(b, bi) { var _ek = _bulkKey(b); if (!(_ek in _existingByKey)) _existingByKey[_ek] = bi; });
    var _wmUpdated = [];
    list.forEach(function(it) {
      var _newWm = String(it.warnaMobil || '').trim();
      if (!_newWm) return;
      var _ei = _existingByKey[_bulkKey(it)];
      if (_ei === undefined) return;
      var _oldWm = (typeof warnaMobilOf === 'function' ? warnaMobilOf(bulkItems[_ei]) : bulkItems[_ei].warnaMobil) || '';
      if (String(_oldWm).trim() === _newWm) return;
      _wmUpdated.push({ i: _ei, prev: bulkItems[_ei].warnaMobil });
      bulkItems[_ei].warnaMobil = _newWm;
    });
    var seenPaste = new Set(bulkItems.map(_bulkKey));
    var filteredList = list.filter(function(it) {
      var k = ((it.nomor || '') + '|' + (it.bulan || '') + '|' + (it.tahun || '') + '|' + (it.warna || '')).toUpperCase().replace(/\s+/g, '');
      if (seenPaste.has(k)) return false;
      seenPaste.add(k);
      return true;
    });
    var skippedDup = list.length - filteredList.length;
    if (!filteredList.length && !_wmUpdated.length) { showToast(skippedDup ? 'Semua nopol sudah ada di antrean' : 'Belum ada nopol untuk ditambahkan', true); return false; }
    var _prevTipe = activeTipeMobil;
    bulkItems = bulkItems.concat(filteredList);
    // Tipe AI dipertahankan, tidak ditimpa tipe CSV (sama seperti Tempel Banyak)
    if (!await saveBulkData()) { bulkItems = bulkItems.slice(0, before); _wmUpdated.forEach(function(u) { if (bulkItems[u.i]) bulkItems[u.i].warnaMobil = u.prev; }); activeTipeMobil = _prevTipe; refreshBulkTipeLine(); return false; }
    updateTemplateUI();
    bulkPreviewIndex = filteredList.length ? before : _wmUpdated[0].i; renderBulk(); bulkRevealIndex(bulkPreviewIndex);
    var _dupOnly = Math.max(0, skippedDup - _wmUpdated.length);
    showToast(filteredList.length ? (filteredList.length + ' nopol ditambahkan dari CSV' + (_wmUpdated.length ? ' • ' + _wmUpdated.length + ' warna mobil diperbarui' : '') + (_dupOnly ? ' • ' + _dupOnly + ' duplikat dilewati' : '') + ' ✓') : (_wmUpdated.length + ' warna mobil diperbarui dari CSV ✓'));
    return true;
  }

  function renderHistory() {
    if (!historyBatches || !historyBatches.length) {
      historyBatches = [];
      listEl.innerHTML = `<div class="empty-state">${ico("vault")}<b>Vault Masih Kosong</b><span>Antrean bulk yang kamu simpan akan tersimpan aman di sini.</span></div>`;
      $("btnExportAllVault").hidden = true;
      return;
    }
    listEl.innerHTML = historyBatches.map((batch, idx) => {
      const _pl = Array.isArray(batch.plates) ? batch.plates : (Array.isArray(batch.items) ? batch.items : (Array.isArray(batch) ? batch : []));
      const count = _pl.length;
      const _ts = distinctTipes(_pl);
      const _tipeLabel = _ts.length ? (_ts.length === 1 ? _ts[0] : (mostFrequentTipe(_pl) + " (" + _ts.length + " tipe)")) : "—";
      return `
        <div class="q-item vault-card">
          <span class="vault-cover-wrap">${(function(){ const _t = batch.template; const _v = _t && VIEWS.find(function(x){ return _t[x] && _t[x].img; }); return _v ? '<img class="vault-cover" loading="lazy" decoding="async" alt="" src="' + _t[_v].img + '">' : ico("vault"); })()}</span>
          <div class="q-main">
            <div class="q-title"><span>${esc(batch.name || `Antrean #${historyBatches.length - idx}`)}</span>
              <button type="button" class="icon-act mini" data-act="rename_batch" data-idx="${idx}" title="Ubah nama" aria-label="Ubah nama">${ico("pencil")}</button>
            </div>
            <div class="q-sub">${count} nopol • ${esc(batch.date || "-")} • ${esc(_tipeLabel)}</div>
          </div>
          <div class="q-actions">
            <button type="button" class="icon-act" data-act="export_batch" data-idx="${idx}" title="Export ZIP" aria-label="Export ZIP">${ico("package")}<span>Export ZIP</span></button>
            <button type="button" class="icon-act" data-act="preview_batch" data-idx="${idx}" title="Preview" aria-label="Preview">${ico("eye")}</button>
            <button type="button" class="icon-act" data-act="load_batch" data-idx="${idx}" title="Muat ke Bulk" aria-label="Muat ke Bulk">${ico("redo")}</button>
            <button type="button" class="icon-act danger" data-act="del_batch" data-idx="${idx}" title="Hapus" aria-label="Hapus">${ico("x")}</button>
          </div>
        </div>`;
    }).join("");
    $("btnExportAllVault").hidden = false;
  }
  listEl.addEventListener("click", async e => {
    const btn = e.target.closest("button[data-act]");
    if (!btn) return;
    const idx = parseInt(btn.dataset.idx, 10);
    const batch = historyBatches[idx];
    if (!batch) return;
    const act = btn.dataset.act;
    if (act === "del_batch") {
      if (!await askConfirm("Hapus Antrean?", "Antrean ini akan dihapus permanen dari Vault.", "Hapus")) return;
      historyBatches.splice(idx, 1);
      if (activeVaultIndex === idx) activeVaultIndex = -1;
      else if (activeVaultIndex > idx) activeVaultIndex--;
      await lsSet("platActiveVaultIndex", activeVaultIndex);
      await saveHistoryBatches();
      renderHistory();
      showToast("Arsip Vault dihapus");
    } else if (act === "load_batch") {
      const _vaultName = batch.name || `Antrean #${historyBatches.length - idx}`;
      const _vaultCount = Array.isArray(batch.plates) ? batch.plates.length : 0;
      if (bulkItems.length) {
        const okLoad = await askConfirm("Timpa Bulk Saat Ini?", "Bulk sekarang berisi " + bulkItems.length + " nopol. Muat Vault \"" + _vaultName + "\" (" + _vaultCount + " nopol) akan mengganti seluruh isi Bulk. Vault asal tetap aman.", "Ya, Timpa Bulk");
        if (!okLoad) return;
      }
      const prevBulk = JSON.parse(JSON.stringify(bulkItems));
      const prevTpl = templateData ? JSON.parse(JSON.stringify(templateData)) : null;
      const prevView = JSON.parse(JSON.stringify(viewData));
      const prevStartNum = bulkStartNumber;
      const prevBulkCarTplId = bulkCarTplId;
      const prevActiveCarTplId = activeCarTplId;
      const prevActiveVaultIndex = activeVaultIndex;
      const prevActiveTipeMobil = activeTipeMobil;
      const prevBulkPreviewIndex = bulkPreviewIndex;
      bulkItems = Array.isArray(batch.plates) ? JSON.parse(JSON.stringify(batch.plates)) : [];
      { const _vb = batch.carName || brandFromTemplate(batch.template); if(_vb) setActiveTipe(_vb); else { activeTipeMobil = ""; refreshBulkTipeLine(); } }
      editIndex = -1;
      bulkPreviewIndex = -1;
      cancelEditUI();
      if (batch.startNumber !== undefined) {
        bulkStartNumber = Number.isFinite(Number(batch.startNumber)) ? Number(batch.startNumber) : 1;
        await lsSet("platBulkStartNum", bulkStartNumber);
      }
      if (batch.template && VIEWS.some(function(v){ return batch.template[v] && batch.template[v].img; })) {
        const _localTpl = (batch.carTplId && carTemplates.find(function(t){ return t.id === batch.carTplId; })) ||
          (batch.catalogId && typeof catalogLocalById === "function" ? catalogLocalById(batch.catalogId) : null) || null;
        const _catalogId = batch.catalogId || (_localTpl && _localTpl.catalogMeta && _localTpl.catalogMeta.catalogId) ||
          (batch.template._vaultSnapshot && batch.template._vaultSnapshot.catalogId) || "";
        const _carName = batch.carName || brandFromTemplate(batch.template) || (_localTpl && _localTpl.name) || batch.name || "Mobil dari Vault";
        templateData = cloneTemplateData(batch.template);
        templateData._vaultSnapshot = {
          name: _carName,
          carTplId: _localTpl ? _localTpl.id : (batch.carTplId || ""),
          catalogId: _catalogId,
          local: !!_localTpl,
          connected: !!(_localTpl && _catalogId)
        };
        bulkCarTplId = _localTpl ? _localTpl.id : "";
        try{ await lsSet("platBulkCarTplId", bulkCarTplId); }catch(e){}
        activeCarTplId = bulkCarTplId;
        try{ await persistActiveCarTplId(); }catch(e){}
        VIEWS.forEach(v => { viewData[v] = Object.assign(defaultState(), templateData[v] || {}); });
        const first = VIEWS.find(v => viewData[v].img);
        if (first) currentView = first;
        const fd = templateData._formDefaults || (batch.plates && batch.plates[0]);
        if (fd) {
          bulanEl.value = fd.bulan || "";
          tahunEl.value = fd.tahun || "";
          warnaTeksEl.value = fd.warnaTeks || (isDark(fd.warna || "#fff") ? "#ffffff" : "#000000");
          warnaShadowEl.value = fd.warnaShadow || defaultShadowForPlate(fd.warna || "#ffffff", fd.warnaName || nameFor(fd.warna));
          setPlateColor(fd.warna || "#ffffff", fd.warnaName || nameFor(fd.warna), false, warnaShadowEl.value);
        }
      } else {
        templateData = null;
        bulkCarTplId = "";
        activeCarTplId = "";
        try{ await lsSet("platBulkCarTplId", ""); }catch(e){}
        try{ await persistActiveCarTplId(); }catch(e){}
        VIEWS.forEach(v => { viewData[v] = defaultState(); });
        currentView = "depan";
      }
      if (await saveBulkData() && await saveTemplate()) {
        activeVaultIndex = idx;
        await lsSet("platActiveVaultIndex", activeVaultIndex);
        updateTemplateUI();
        loadViewState();
        if (templateData) {
          setTab("bulk");
          showToast(vaultSnapshotMeta() && !vaultSnapshotMeta().local ? "Antrean Vault dimuat • Mobil dari Vault, tetap bisa export ✓" : "Template & Antrean dimuat ✓");
        } else {
          setTab("studio");
          showToast("Data dimuat. Pilih mobil dulu untuk export!");
        }
      } else {
        bulkItems = prevBulk;
        templateData = prevTpl;
        viewData = prevView;
        bulkStartNumber = prevStartNum;
        bulkCarTplId = prevBulkCarTplId;
        activeCarTplId = prevActiveCarTplId;
        activeVaultIndex = prevActiveVaultIndex;
        activeTipeMobil = prevActiveTipeMobil;
        bulkPreviewIndex = prevBulkPreviewIndex;
        refreshBulkTipeLine();
        await lsSet("platBulkStartNum", bulkStartNumber);
        try{ await lsSet("platBulkCarTplId", bulkCarTplId); }catch(e){}
        try{ await persistActiveCarTplId(); }catch(e){}
        await lsSet("platActiveVaultIndex", activeVaultIndex);
        await saveBulkData();
        await saveTemplate();
        updateTemplateUI();
        loadViewState();
        showToast("Gagal memuat antrean.", true);
      }
    } else if (act === "rename_batch") {
      renameIndex = idx;
      $("renameInput").value = batch.name || `Antrean #${historyBatches.length - idx}`;
      openSheet("renameModal");
    } else if (act === "export_batch") {
      openExportModal([{ folderName: batch.name || `Antrean #${historyBatches.length - idx}`, aiTipe: vaultAITipe(batch) || "", plates: batch.plates, template: batch.template }], btn, false);
    } else if (act === "preview_batch") {
      const title = batch.name || `Antrean #${historyBatches.length - idx}`;
      $("historyPreviewTitle").textContent = title + " (" + batch.date + ")";
      renderVaultDetailList(idx, batch);
      openSheet("historyPreviewModal");
    }
  });
  function renderVaultDetailList(bIdx, batch) {
    $("historyPreviewGrid").innerHTML = (batch.plates || []).map((p, i) => `
      <div class="q-item">
        <div class="row-num-wrap"><span class="row-num-span">${(Number(batch.startNumber ?? 1)) + i}</span></div>
        ${wrapMiniWithTipe(p, vaultAITipe(batch))}
        <div class="q-side">
        ${tipeAboveHtml(p)}
        <div class="q-actions">
          <button type="button" class="icon-act" data-vact="preview" data-b="${bIdx}" data-p="${i}" title="Preview" aria-label="Preview">${ico("eye")}</button>
          <button type="button" class="icon-act" data-vact="edit" data-b="${bIdx}" data-p="${i}" title="Edit" aria-label="Edit">${ico("pencil")}</button>
          <button type="button" class="icon-act danger" data-vact="del" data-b="${bIdx}" data-p="${i}" title="Hapus" aria-label="Hapus">${ico("x")}</button>
        </div>
        </div>
      </div>
    `).join("");
    $("historyPreviewGrid")._vaultTpl = batch.template || null; paintMiniPlates($("historyPreviewGrid"));
    try {
      window._vdIdx = bIdx;
      const _vt = batch.template;
      $("vdTemplateStrip").innerHTML = _vt ? VIEWS.filter(v => _vt[v] && _vt[v].img).map(v => `<figure><img src="${esc(_vt[v].img)}" alt="Template ${VIEW_LABEL[v]}"><figcaption>${VIEW_LABEL[v]}</figcaption></figure>`).join("") : "";
      let _tp = ""; try { _tp = vaultAITipe(batch) || ""; } catch (e) {}
      $("vdMeta").textContent = (batch.plates || []).length + " nopol \u2022 " + (batch.date || "-") + (_tp ? " \u2022 " + _tp : "");
      $("vdPreviewGrid").innerHTML = "";
    } catch (e) {}
  }
  $("historyPreviewGrid").addEventListener("click", async e => {
    const mini = e.target.closest(".plate-mini-wrap");
    if (mini) { const row = mini.closest(".q-item"); const refBtn = row ? row.querySelector("button[data-vact='edit']") : null; if (refBtn) { const b2 = parseInt(refBtn.dataset.b, 10); const p2 = parseInt(refBtn.dataset.p, 10); const batch2 = historyBatches[b2]; if (batch2 && batch2.plates && batch2.plates[p2]) { const tpl2 = batch2.template || templateData; if (!tpl2) return showToast("Template untuk antrean ini tidak ditemukan", true); openPreview(batch2.plates[p2], batch2.plates[p2].nomor, tpl2); } } return; }
    const btn = e.target.closest("button[data-vact]");
    if (!btn) return;
    const bIdx = parseInt(btn.dataset.b, 10);
    const pIdx = parseInt(btn.dataset.p, 10);
    const act = btn.dataset.vact;
    const batch = historyBatches[bIdx];
    if (!batch || !batch.plates || !batch.plates[pIdx]) return;
    const plate = batch.plates[pIdx];
    if (act === "preview") {
      const tpl = batch.template || templateData;
      if (!tpl) return showToast("Template untuk antrean ini tidak ditemukan", true);
      openPreview(plate, plate.nomor, tpl);
    } else if (act === "del") {
      if (!await askConfirm("Hapus Nopol?", "Nopol " + plate.nomor + " akan dihapus dari antrean ini.", "Hapus")) return;
      batch.plates.splice(pIdx, 1);
      // Nama vault lama dibiarkan, tidak auto-rename saat hapus item. Hanya isi jika kosong.
      if(!batch.nameCustom && !batch.name) batch.name = aiVaultNameForPlates(batch.plates) || "";
      await saveHistoryBatches();
      if (batch.plates.length === 0) {
        closeSheet("historyPreviewModal");
        showToast("Nopol dihapus, antrean menjadi kosong");
      } else {
        const newTitle = batch.name || `Antrean #${historyBatches.length - bIdx}`;
        $("historyPreviewTitle").textContent = newTitle + " (" + batch.date + ")";
        renderVaultDetailList(bIdx, batch);
        showToast("Nopol dihapus dari antrean");
      }
      renderHistory();
    } else if (act === "edit") {
      editVaultBatchIdx = bIdx;
      editVaultPlateIdx = pIdx;
      $("editVNomor").value = plate.nomor || "";
      $("editVBulan").value = plate.bulan || "";
      $("editVTahun").value = plate.tahun || "";
      $("editVWarna").value = plate.warna || "#ffffff";
      $("editVTipe").value = itemTipe(plate);
      openSheet("editVaultItemModal");
      setTimeout(() => $("editVNomor").focus(), 80);
    }
  });
  $("editVNomor").addEventListener("input", (e) => {
    const start = e.target.selectionStart, end = e.target.selectionEnd;
    e.target.value = e.target.value.toUpperCase();
    e.target.setSelectionRange(start, end);
  });
  $("closeEditVaultBtn").addEventListener("click", () => closeSheet("editVaultItemModal"));
  $("editVCancelBtn").addEventListener("click", () => closeSheet("editVaultItemModal"));
  $("editVSaveBtn").addEventListener("click", async () => {
    if (editVaultBatchIdx < 0 || editVaultPlateIdx < 0) return;
    const nomor = $("editVNomor").value.toUpperCase().trim();
    if (!nomor) return showToast("Nomor plat tidak boleh kosong", true);
    const batch = historyBatches[editVaultBatchIdx];
    if (batch && batch.plates && batch.plates.some((pp, pi) => pi !== editVaultPlateIdx && String(pp.nomor || "").toUpperCase().trim() === nomor)) return showToast("Nopol " + nomor + " sudah ada di antrean ini", true);
    if (!batch || !batch.plates || !batch.plates[editVaultPlateIdx]) return;
    const hex = $("editVWarna").value;
    const p = batch.plates[editVaultPlateIdx];
    p.nomor = nomor;
    p.bulan = $("editVBulan").value.replace(/\D/g, "").slice(0, 2) || "11";
    p.tahun = $("editVTahun").value.replace(/\D/g, "").slice(0, 2) || "03";
    p.warna = hex;
    p.warnaTeks = isDark(hex) ? "#ffffff" : "#000000";
    p.warnaShadow = defaultShadowForPlate(hex, nameFor(hex));
    p.warnaName = nameFor(hex);
    const _vt = String($("editVTipe").value || "").trim();
    p.tipeMobil = _vt ? csvTipeRaw(_vt) : "";
    p.tipeSource = "csv";
    // Nama vault dibiarkan, tidak auto-rename dari tipe CSV. Hanya isi jika kosong.
    if(!batch.nameCustom && !batch.name) batch.name = aiVaultNameForPlates(batch.plates) || "";
    if (await saveHistoryBatches()) {
      closeSheet("editVaultItemModal");
      showToast("Nopol diperbarui ✓");
      const newTitle = batch.name || `Antrean #${historyBatches.length - editVaultBatchIdx}`;
      $("historyPreviewTitle").textContent = newTitle + " (" + batch.date + ")";
      renderVaultDetailList(editVaultBatchIdx, batch);
      renderHistory();
    } else {
      showToast("Gagal menyimpan perubahan", true);
    }
  });
  $("clearBtn").addEventListener("click", async () => {
    if (!historyBatches || !historyBatches.length) return showToast("Vault sudah kosong", true);
    if (!await askConfirm("Hapus Semua Vault?", "Seluruh arsip di Vault akan dihapus permanen.", "Hapus Semua")) return;
    historyBatches = [];
    activeVaultIndex = -1;
    await lsSet("platActiveVaultIndex", activeVaultIndex);
    await saveHistoryBatches();
    renderHistory();
    showToast("Semua data Vault dihapus");
  });
  const aiProvider = $("aiProvider"), aiModel = $("aiModel"), aiApiKey = $("aiApiKey");
  const aiStatus = $("aiStatus"), btnRunAi = $("btnRunAi"), btnRunAiAll = $("btnRunAiAll"), btnTestAi = $("btnTestAi");
  function populateModels(provider, selected) {
    const list = AI_MODELS[provider] || AI_MODELS.gemini;
    aiModel.innerHTML = list.map(([v, l]) => `<option value="${v}">${l}</option>`).join("");
    aiModel.value = list.some(m => m[0] === selected) ? selected : list[0][0];
  }
  try {
    aiApiKey.value = localStorage.getItem("aiApiKey") || "";
    aiProvider.value = localStorage.getItem("aiProvider") || "gemini";
    if (!AI_MODELS[aiProvider.value]) aiProvider.value = "gemini";
    populateModels(aiProvider.value, localStorage.getItem("aiModel") || "gemini-3.8-flash");
  } catch (e) {
    aiApiKey.value = "";
    aiProvider.value = "gemini";
    populateModels("gemini", "gemini-3.8-flash");
  }
  aiApiKey.addEventListener("input", () => { try { localStorage.setItem("aiApiKey", aiApiKey.value.trim()); } catch (e) {} });
  aiProvider.addEventListener("change", () => {
    try { localStorage.setItem("aiProvider", aiProvider.value); } catch (e) {}
    populateModels(aiProvider.value, "");
    try { localStorage.setItem("aiModel", aiModel.value); } catch (e) {}
    setAiStatus("", "Belum dites");
  });
  aiModel.addEventListener("change", () => { try { localStorage.setItem("aiModel", aiModel.value); } catch (e) {} });
  $("toggleAiBtn").addEventListener("click", () => {
    const panel = $("aiPanel");
    panel.hidden = !panel.hidden;
    $("toggleAiBtn").setAttribute("aria-expanded", String(!panel.hidden));
  });
  function setAiStatus(cls, text) {
    aiStatus.className = "ai-badge" + (cls ? " " + cls : "");
    aiStatus.textContent = text;
  }
  let aiAbortController = null;
  let aiCancelRequested = false;
  function stopAiProcess() {
    aiCancelRequested = true;
    if (aiAbortController) { try { aiAbortController.abort(); } catch (e) {} }
  }
  async function fetchJson(url, opts) {
    let res;
    const reqOpts = Object.assign({}, opts);
    if (aiAbortController && !reqOpts.signal) reqOpts.signal = aiAbortController.signal;
    try { res = await fetch(url, reqOpts); }
    catch (e) {
      if (e && e.name === "AbortError") throw new Error("Dibatalkan oleh pengguna");
      throw new Error("Koneksi gagal. Periksa internet atau izin CORS.");
    }
    let data = null;
    try { data = await res.json(); } catch (e) { data = {}; }
    return { res, data };
  }
  async function geminiCall(model, key, prompt, image, json) {
    for (let i = 0; i < 2; i++) {
      if (aiCancelRequested) throw new Error("Dibatalkan oleh pengguna");
      const parts = [{ text: prompt }];
      if (image) parts.push({ inline_data: { mime_type: "image/jpeg", data: image.split(",")[1] } });
      const body = { contents: [{ parts }] };
      if (json) body.generationConfig = { responseMimeType: "application/json" };
      const { res, data } = await fetchJson(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(key)}`,
        { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }
      );
      if (!data.error && res.ok) {
        const c = data.candidates && data.candidates[0];
        return ((c && c.content && c.content.parts) || []).map(p => p.text || "").join("");
      }
      const code = (data.error && data.error.code) || res.status;
      if (code === 503 && i < 1) { await sleep(2000); continue; }
      const err = new Error((data.error && data.error.message) || ("HTTP " + res.status));
      err.code = code;
      throw err;
    }
  }
  async function askAI(provider, model, key, prompt, image, test) {
    if (provider === "gemini") {
      if (test) return geminiCall(model, key, prompt, null, false);
      try {
        return await geminiCall(model, key, prompt, image, true);
      } catch (err) {
        if (model !== "gemini-2.5-flash" && (err.code === 503 || err.code === 404 || /high demand/i.test(err.message))) {
          showToast("Beralih ke model cadangan...");
          return await geminiCall("gemini-2.5-flash", key, prompt, image, true);
        }
        throw err;
      }
    }
    if (["openai", "groq", "openrouter", "zhipu", "ovh"].includes(provider)) {
      const content = [{ type: "text", text: prompt }];
      if (image) content.push({ type: "image_url", image_url: { url: image } });
      const body = { model, messages: [{ role: "user", content }] };
      if (test) body.max_tokens = 5;
      else if (["openai", "groq", "openrouter"].includes(provider)) body.response_format = { type: "json_object" };
      const urls = {
        openai: "https://api.openai.com/v1/chat/completions",
        groq: "https://api.groq.com/openai/v1/chat/completions",
        openrouter: "https://openrouter.ai/api/v1/chat/completions",
        zhipu: "https://open.bigmodel.cn/api/paas/v4/chat/completions",
        ovh: "https://oai.endpoints.kepler.ai.cloud.ovh.net/v1/chat/completions"
      };
      const headers = { "Content-Type": "application/json" };
      if (key) headers["Authorization"] = "Bearer " + key;
      const { res, data } = await fetchJson(urls[provider], { method: "POST", headers, body: JSON.stringify(body) });
      if (!res.ok || data.error) throw new Error((data.error && (data.error.message || data.error.detail)) || ("HTTP " + res.status));
      return (data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content) || "";
    }
    const content = [];
    if (image) content.push({ type: "image", source: { type: "base64", media_type: "image/jpeg", data: image.split(",")[1] } });
    content.push({ type: "text", text: prompt });
    const { res, data } = await fetchJson("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": key,
        "anthropic-version": "2023-06-01",
        "anthropic-dangerous-direct-browser-access": "true"
      },
      body: JSON.stringify({ model, max_tokens: test ? 8 : 300, messages: [{ role: "user", content }] })
    });
    if (!res.ok || data.error) throw new Error((data.error && data.error.message) || ("HTTP " + res.status));
    return (data.content || []).map(c => c.text || "").join("");
  }
  btnTestAi.addEventListener("click", async () => {
    const key = aiApiKey.value.trim();
    if (!key && aiProvider.value !== "ovh") return showToast("API Key kosong", true);
    setAiStatus("ai-status-loading", "Mengetes...");
    try {
      await askAI(aiProvider.value, aiModel.value, key, "Hello", null, true);
      setAiStatus("ai-status-connected", "Terhubung ✓");
    } catch (err) {
      setAiStatus("ai-status-error", "Gagal");
      showToast(err.message, true);
    }
  });
  function applyAiBox(r, targetView = currentView) {
    const st = viewData[targetView];
    const _lockedName = (typeof catalogLockedNameForAi === "function" ? catalogLockedNameForAi() : "") || "";
    st.calibSource = "ai"; st.calibChecked = false; st.calibUpdatedAt = Date.now();
    if(templateData && templateData[targetView]){ templateData[targetView].calibSource = "ai"; templateData[targetView].calibChecked = false; templateData[targetView].calibUpdatedAt = st.calibUpdatedAt; }
    if(_lockedName){
      VIEWS.forEach(v => { viewData[v].brand = _lockedName; if(templateData && templateData[v]) templateData[v].brand = _lockedName; });
      if(targetView === currentView){ $("carBrandText").textContent = _lockedName; $("carBrandText").hidden = false; }
      setActiveTipe(_lockedName);
    }
    if (!_lockedName && r.brand && typeof r.brand === "string" && r.brand.trim().toLowerCase() !== "tidak diketahui") {
      VIEWS.forEach(v => {
        viewData[v].brand = r.brand;
        if (templateData && templateData[v]) templateData[v].brand = r.brand;
      });
      if (targetView === currentView) {
        $("carBrandText").textContent = r.brand;
        $("carBrandText").hidden = false;
      }
      setActiveTipe(r.brand);
      // FIX: nama Mobil #N ikut nama AI, bukan tetap "Mobil #1".
      try{
        var _aiName = titleCaseTipe(r.brand);
        if(typeof multiCars!=="undefined" && multiCars[multiIndex]) multiCars[multiIndex].name=_aiName;
        if(activeCarTplId){ var _et=carTemplates.find(function(x){ return x.id===activeCarTplId; }); if(_et && _et.name!==_aiName){ _et.name=_aiName; _et.updatedAt=Date.now(); saveCarTemplates(); } }
        try{ multiRender(); renderCarTplSelect(); renderCarTplList(); }catch(e){}
      }catch(e){}
    }
    const v = [Number(r.ymin), Number(r.xmin), Number(r.ymax), Number(r.xmax)];
    const missing = v.some(n => !isFinite(n) || n < 0) || v[2] <= v[0] || v[3] <= v[1];
    if (missing) {
      st.hidden = true;
      st.calibAiKey = (typeof catalogCalibKey === "function" ? catalogCalibKey(st) : "");
      if (templateData && templateData[targetView]){ templateData[targetView].hidden = true; templateData[targetView].calibAiKey = st.calibAiKey; }
      if (targetView === currentView) { hidePlateChk.checked = true; applyPlate(); }
      return false;
    }
    const [ymin, xmin, ymax, xmax] = v;
    st.hidden = false;
    if (targetView === currentView) hidePlateChk.checked = false;
    st.left = clamp((xmin + xmax) / 20, 0, 100) + "%";
    st.top = clamp((ymin + ymax) / 20, 0, 100) + "%";
    const frac = (xmax - xmin) / 1000;
    st.scale = window.innerWidth >= 980 ? clamp(Math.round(frac * REF_W / PLATE_W * 1000) / 10, 10, 200) : clamp(Math.round(frac * REF_W / PLATE_W * 100), 10, 200);

// Perubahan 7: Desktop apply AI ulang setelah layout final
    st.calibAiKey = (typeof catalogCalibKey === "function" ? catalogCalibKey(st) : "");
    if (templateData && templateData[targetView]) {
      templateData[targetView].calibAiKey = st.calibAiKey;
      templateData[targetView].left = st.left;
      templateData[targetView].top = st.top;
      templateData[targetView].scale = st.scale;
      templateData[targetView].hidden = st.hidden;
    }
    if (targetView === currentView) { syncSliders(st); applyPlate(); if (window.innerWidth >= 980) requestAnimationFrame(() => requestAnimationFrame(() => applyPlate())); }
    return true;
  }
  const btnStopAi = $("btnStopAi");
  btnStopAi.addEventListener("click", () => {
    stopAiProcess();
    showToast("Menghentikan proses AI...");
  });
  btnRunAi.addEventListener("click", async () => {
    const targetView = currentView;
    const st = viewData[targetView];
    if (!st.img) return showToast("Import gambar dulu", true);
    if (st.hidden) return showToast("Plat di sisi ini disembunyikan, AI dilewati", true);
    const key = aiApiKey.value.trim();
    if (!key && aiProvider.value !== "ovh") return showToast("Isi API Key di menu Setelan dulu", true);
    const label = btnRunAi.querySelector("span");
    label.textContent = "Mendeteksi...";
    aiCancelRequested = false;
    aiAbortController = new AbortController();
    btnRunAi.disabled = btnRunAiAll.disabled = true;
    btnStopAi.hidden = false;
    try {
      const text = await askAI(aiProvider.value, aiModel.value, key, AI_PROMPT, st.img, false);
      if (aiCancelRequested) return;
      const m = String(text).match(/\{[\s\S]*\}/);
      if (!m) throw new Error("Respons AI tidak valid");
      const ok = applyAiBox(JSON.parse(m[0]), targetView);
      if (templateData) await saveTemplate();
      showToast(ok ? "Posisi plat disesuaikan AI ✓" : "AI: Plat tidak ditemukan di sisi ini.");
    } catch (err) {
      if (!aiCancelRequested) showToast("AI Error: " + err.message, true);
      else showToast("Proses AI dihentikan");
    } finally {
      aiAbortController = null;
      aiCancelRequested = false;
      btnStopAi.hidden = true;
      label.textContent = "AI 1 Sisi";
      btnRunAi.disabled = btnRunAiAll.disabled = false;
    }
  });
  btnRunAiAll.addEventListener("click", async () => {
    const key = aiApiKey.value.trim();
    if (!key && aiProvider.value !== "ovh") return showToast("Isi API Key di menu Setelan dulu", true);
    const availableViews = VIEWS.filter(v => viewData[v].img && !viewData[v].hidden);
    if (!availableViews.length) return showToast("Tidak ada sisi aktif (semua foto kosong atau plat disembunyikan)", true);
    const label = btnRunAiAll.querySelector("span");
    const oldText = label.textContent;
    aiCancelRequested = false;
    btnRunAi.disabled = btnRunAiAll.disabled = true;
    btnStopAi.hidden = false;
    let successCount = 0;
    try {
      for (let i = 0; i < availableViews.length; i++) {
        if (aiCancelRequested) break;
        const v = availableViews[i];
        if (!viewData[v] || !viewData[v].img) continue;
        label.textContent = `Proses (${i + 1}/${availableViews.length})...`;
        aiAbortController = new AbortController();
        try {
          const text = await askAI(aiProvider.value, aiModel.value, key, AI_PROMPT, viewData[v].img, false);
          if (aiCancelRequested) break;
          const m = String(text).match(/\{[\s\S]*\}/);
          if (m) { try { if (applyAiBox(JSON.parse(m[0]), v)) successCount++; } catch (err) { console.warn("AI JSON invalid sisi " + v, err); } }
        } catch (err) {
          if (aiCancelRequested || (err && /dibatalkan/i.test(err.message))) break;
          console.warn("AI skip sisi " + v, err);
        } finally {
          aiAbortController = null;
        }
        if (aiCancelRequested || i >= availableViews.length - 1) break;
        for (let w = 0; w < 10; w++) {
          if (aiCancelRequested) break;
          await sleep(100);
        }
      }
      if (aiCancelRequested) {
        showToast(`AI dihentikan (${successCount} sisi sempat terdeteksi)`);
      } else {
        if (templateData) await saveTemplate();
        showToast(`Selesai! ${successCount} sisi terdeteksi AI ✓`);
      }
    } catch (err) {
      if (!aiCancelRequested) showToast("AI Error: " + err.message, true);
      else showToast("Proses AI dihentikan");
    } finally {
      aiAbortController = null;
      aiCancelRequested = false;
      btnStopAi.hidden = true;
      label.textContent = oldText;
      btnRunAi.disabled = btnRunAiAll.disabled = false;
      loadViewState();
    }
  });
  let fontPromise = null;
  function ensureFont() {
    if (!fontPromise) {
      fontPromise = (document.fonts && document.fonts.load)
        ? Promise.all([document.fonts.load("38px 'FE-Schrift'"), document.fonts.load("16px 'FE-Schrift'"), document.fonts.load("700 38px 'PlatNomor'"), document.fonts.load("700 16px 'PlatNomor'")]).catch(() => {})
        : Promise.resolve();
    }
    return fontPromise;
  }
  function loadImg(src) {
    return new Promise((res, rej) => {
      const im = new Image();
      im.onload = () => res(im);
      im.onerror = () => rej(new Error("Gambar gagal dimuat"));
      im.src = src;
    });
  }
  function rr(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  function drawSpaced(ctx, str, cy, size, sy, strokeW, ls, ws, family, color, x0, shadowColor, sx, embossHi) {
    ctx.save();
    ctx.translate(0, cy);
    ctx.scale(sx || 1, sy);
    ctx.font = (String(family).indexOf("PlatNomor") >= 0 ? "700 " : "") + size + "px " + family;
    ctx.textBaseline = "middle";
    ctx.textAlign = "left";
    ctx.fillStyle = color;
    ctx.strokeStyle = color;
    ctx.lineJoin = "round";
    ctx.lineWidth = strokeW;
    const chars = Array.from(str);
    const adv = chars.map((c, i) => ctx.measureText(c).width + (i < chars.length - 1 ? ls : 0) + (c === " " ? ws : 0));
    let x = (x0 === undefined) ? -adv.reduce((a, b) => a + b, 0) / 2 : x0;
    if (embossHi) {
      ctx.save();
      ctx.fillStyle = embossHi;
      ctx.strokeStyle = embossHi;
      let hx = x;
      chars.forEach((c, i) => {
        if (strokeW > 0) ctx.strokeText(c, hx - 1, -1);
        ctx.fillText(c, hx - 1, -1);
        hx += adv[i];
      });
      ctx.restore();
    }
    if (shadowColor) {
      ctx.save();
      ctx.fillStyle = shadowColor;
      ctx.strokeStyle = shadowColor;
      let sx = x;
      chars.forEach((c, i) => {
        if (strokeW > 0) ctx.strokeText(c, sx + 1, 1);
        ctx.fillText(c, sx + 1, 1);
        sx += adv[i];
      });
      ctx.restore();
    }
    chars.forEach((c, i) => {
      if (strokeW > 0) ctx.strokeText(c, x, 0);
      ctx.fillText(c, x, 0);
      x += adv[i];
    });
    ctx.restore();
  }
  /* ===== PNG plat + logo: cache per file ===== */
  const platePngCache = {};
  const trimmedPlateCache = {};
  function _altAssetUrl(url) {
    /* Path asset sekarang satu lokasi pasti di ./assets/img/...,
       tidak ada lagi lokasi cadangan di root / ./assets/. */
    return null;
  }
  function loadPlatePng(url) {
    if (platePngCache[url]) return platePngCache[url];
    platePngCache[url] = new Promise((res) => {
      const im = new Image();
      im.onload = () => res(im);
      im.onerror = () => {
        const alt = _altAssetUrl(url);
        if (alt && alt !== url) {
          const im2 = new Image();
          im2.onload = () => res(im2);
          im2.onerror = () => res(null);
          im2.src = alt;
        } else res(null);
      };
      im.src = url;
    });
    return platePngCache[url];
  }
  const logoPngCache = {};
  function loadLogoPng(url) {
    if (logoPngCache[url]) return logoPngCache[url];
    logoPngCache[url] = new Promise((res) => {
      const im = new Image();
      im.onload = () => res(im);
      im.onerror = () => {
        const alt = _altAssetUrl(url);
        if (alt && alt !== url) {
          const im2 = new Image();
          im2.onload = () => res(im2);
          im2.onerror = () => res(null);
          im2.src = alt;
        } else res(null);
      };
      im.src = url;
    });
    return logoPngCache[url];
  }
  async function drawPlate(ctx, cx, cy, k, rot, st, plate) {
    let _ps = null;
    try { const _pn = (plate.warnaName && presetStore.list[plate.warnaName]) ? plate.warnaName : nearestPlateName(plate.warna); if (_pn && presetStore.list[_pn]) { const _l = presetStore.list[_pn]; _ps = _l.find(x => x.id === presetStore.active[_pn]) || _l[0]; } } catch (e) {}
    if (_ps && _ps.values) st = Object.assign({}, st, _ps.values);
    const hw = PLATE_W / 2, hh = PLATE_H / 2;
    const bg = plate.warna, dark = isDark(bg);
    const txtC = plate.warnaTeks || (dark ? "#ffffff" : "#000000");
    const embossOn = (_ps && _ps.values && ("emboss" in _ps.values)) ? !!_ps.values.emboss : ($("embossChk") ? $("embossChk").checked : false);
    const embossHi = !embossOn ? "" : (isDark(txtC) ? "rgba(255,255,255,0.55)" : "rgba(255,255,255,0.85)");
    const shC = !embossOn ? "" : "rgba(0,0,0,0.4)";
    const fontN = fontNFor(plate);
    const fontY = fontYFor(plate);
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rot);
    if (st.skewX || st.skewY) {
      ctx.transform(1, Math.tan((st.skewY || 0) * Math.PI / 180), Math.tan((st.skewX || 0) * Math.PI / 180), 1, 0, 0);
    }
    ctx.scale(k, k);
    if (st.blur > 0 && "filter" in ctx) ctx.filter = "blur(" + (st.blur * k) + "px)";
    /* Latar plat = PNG sesuai warna (bingkai + tekstur sudah di PNG). */
    const asset = plateAssetFor(plate.warna, plate.warnaName, plate.warnaTeks, st.kusam === true);
    const plateImg = await loadPlatePng(asset.plateUrl);
    if (plateImg) {
      /* Export juga potong kotak putih di luar bingkai, biar hasil JPG
         sama kayak preview DOM: tanpa kotak putih. */
      const _isTrimmed = String(asset.plateUrl || "").indexOf("data:") === 0;
      if (!trimmedPlateCache[asset.plateUrl]) trimmedPlateCache[asset.plateUrl] = _isTrimmed ? plateImg : (trimPlatePng(plateImg) || trimTransparent(plateImg, 0, 0) || plateImg);
      const _trimmed = trimmedPlateCache[asset.plateUrl];
      const _tw = _trimmed.width || PLATE_W, _th = _trimmed.height || PLATE_H;
      const _sc = Math.min(PLATE_W / _tw, PLATE_H / _th);
      const _dw = asset.kusam ? PLATE_W : _tw * _sc, _dh = asset.kusam ? PLATE_H : _th * _sc;
      const _dx = -hw + (PLATE_W - _dw) / 2, _dy = -hh + (PLATE_H - _dh) / 2;
      ctx.save();
      ctx.shadowColor = "rgba(0,0,0,0.6)";
      ctx.shadowBlur = 12 * k;
      ctx.shadowOffsetY = 4 * k;
      ctx.drawImage(_trimmed, _dx, _dy, _dw, _dh);
      ctx.restore();
    } else {
      ctx.save();
      ctx.shadowColor = "rgba(0,0,0,0.6)";
      ctx.shadowBlur = 12 * k;
      ctx.shadowOffsetY = 4 * k;
      const r = st.radius !== undefined ? st.radius : 7;
      rr(ctx, -hw, -hh, PLATE_W, PLATE_H, r);
      ctx.fillStyle = bg;
      ctx.fill();
      ctx.restore();
      ctx.fillStyle = bg;
      rr(ctx, -hw, -hh, PLATE_W, PLATE_H, r);
      ctx.fill();
    }
    if (st.showLogo === true) {
      try {
        const logoImgEarly = await loadLogoPng(asset.logoUrl);
        if (logoImgEarly) {
          ctx.save();
          ctx.globalAlpha = 1;
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = 'high';
          ctx.drawImage(logoImgEarly, -hw + PLATE_W * (st.logoX !== undefined ? st.logoX : -2) / 100, -hh + PLATE_H * (st.logoY !== undefined ? st.logoY : -30) / 100, PLATE_W * (st.logoW !== undefined ? st.logoW : 104) / 100, PLATE_H * (st.logoH !== undefined ? st.logoH : 150) / 100);
          ctx.restore();
        }
      } catch (e) {}
    }
    /* Klip ke bentuk plat agar noise/teks tidak keluar. PNG persegi panjang,
       jadi klip persegi panjang penuh sudah cukup. */
    ctx.save();
    rr(ctx, -hw, -hh, PLATE_W, PLATE_H, 0);
    ctx.clip();
    ctx.globalAlpha = 0.88;
    const fit = fitSizes(st, plate);
    const n = fit.n, y = fit.y, H = n + 2 + y;
    const top = -hh + 6 + (63 - H) / 2;
    const syNopol = (st.tinggi || 100) / 100;
    const sxNopol = (st.lebarNopol || 85) / 100;
    const syTahun = (st.tahunTinggi !== undefined ? st.tahunTinggi : 80) / 100;
    const th = st.thickness || 0;
    const parts = nomorParts(plate.nomor);
    if (st.autofit !== false && parts.length >= 2) {
      const half = (PLATE_W - 8 - FIT_PAD * 2) / 2;
      const w = parts.map(x => partW(x, n, plate) * sxNopol);
      const xs = [-half];
      const last = parts.length - 1;
      xs[last] = half - w[last];
      if (parts.length === 2) xs[1] = -w[1] / 2;
      if (parts.length === 3) xs[1] = ((-half + w[0]) + xs[2]) / 2 - w[1] / 2;
      parts.forEach((pt, i) =>
        drawSpaced(ctx, pt, top + n / 2 + (st.nopolY || 0), n, syNopol, th * 0.5, NOPOL_LS, NOPOL_WS, fontN, txtC, xs[i] / sxNopol, shC, sxNopol, embossHi));
    } else {
      drawSpaced(ctx, plate.nomor, top + n / 2 + (st.nopolY || 0), n, syNopol, th * 0.5, NOPOL_LS, NOPOL_WS, fontN, txtC, undefined, shC, sxNopol, embossHi);
    }
    const yearCY = top + n + 2 + y / 2 + 3 + (st.tahunY || 0) + 0;
    const gapY = 2;
    ctx.font = (isBlackPlate(plate) ? "700 " : "") + y + "px " + fontY;
    const yB = Array.from(plate.bulan), yT = Array.from(plate.tahun);
    const bW = yB.reduce((a, c) => a + ctx.measureText(c).width, 0) + YEAR_LS * Math.max(0, yB.length - 1);
    const tW = yT.reduce((a, c) => a + ctx.measureText(c).width, 0) + YEAR_LS * Math.max(0, yT.length - 1);
    const showDot = st.showDot === true;
    const dW = ctx.measureText("•").width;
    const totalY = bW + gapY + dW + gapY + tW;
    let yx = -totalY / 2;
    drawSpaced(ctx, plate.bulan, yearCY, y, syTahun, th * 0.3, YEAR_LS, 0, fontY, txtC, yx, shC, 1, embossHi);
    yx += bW + gapY;
    if (showDot) drawSpaced(ctx, "•", yearCY, y, syTahun, th * 0.3, 0, 0, fontY, txtC, yx, shC, 1, embossHi);
    yx += dW + gapY;
    drawSpaced(ctx, plate.tahun, yearCY, y, syTahun, th * 0.3, YEAR_LS, 0, fontY, txtC, yx, shC, 1, embossHi);
    /* Logo sudah digambar sebelum klip, di atas PNG plat, di bawah teks. */
    ctx.restore();
    if (st.showFrame === true) {
      try {
        const _pImg = await loadPlatePng(asset.plateUrl);
        let _fx = -hw, _fy = -hh, _fw = PLATE_W, _fh = PLATE_H;
        if (_pImg) {
          if (!trimmedPlateCache[asset.plateUrl]) trimmedPlateCache[asset.plateUrl] = trimPlatePng(_pImg) || trimTransparent(_pImg, 0, 0) || _pImg;
          const _t = trimmedPlateCache[asset.plateUrl];
          const _tw2 = _t.width || PLATE_W, _th2 = _t.height || PLATE_H;
          const _sc2 = Math.min(PLATE_W / _tw2, PLATE_H / _th2);
          _fw = _tw2 * _sc2; _fh = _th2 * _sc2;
          _fx = -hw + (PLATE_W - _fw) / 2; _fy = -hh + (PLATE_H - _fh) / 2;
        }
        const _fRaw = await loadPlatePng(FRAME_PLAT_URL);
        if (_fRaw) {
          if (!trimmedPlateCache[FRAME_PLAT_URL]) trimmedPlateCache[FRAME_PLAT_URL] = trimPlatePng(_fRaw) || trimTransparent(_fRaw, 0, 0) || _fRaw;
          const _fTrim = trimmedPlateCache[FRAME_PLAT_URL];
          const _frameW = Number.isFinite(Number(st.frameW)) ? Number(st.frameW) : 105;
          const _frameH = Number.isFinite(Number(st.frameH)) ? Number(st.frameH) : 125;
          const _fw2 = _fw * (_frameW / 100);
          const _fh2 = _fh * (_frameH / 100);
          const _fx2 = _fx - (_fw2 - _fw) / 2;
          const _fy2 = _fy - (_fh2 - _fh) / 2;
          ctx.drawImage(_fTrim, _fx2, _fy2, _fw2, _fh2);
        }
      } catch (e) {}
    }
    ctx.restore();
  }
  async function renderPlateToCanvas(imgSrc, state, plate, canvas, imgCache) {
    await ensureFont();
    let img = imgCache && imgCache[imgSrc];
    if (!img) { img = await loadImg(imgSrc); if (imgCache) imgCache[imgSrc] = img; }
    const sc = Math.min(1, 2400 / img.width, 2400 / img.height);
    canvas.width = Math.round(img.width * sc);
    canvas.height = Math.round(img.height * sc);
    const ctx = canvas.getContext("2d");
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.filter = "none";
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    if (state.hidden) return;
    const st = Object.assign(defaultState(), state);
    st.nopolSize = Number(st.nopolSize) || 50;
    st.tahunSize = Number(st.tahunSize) || 25;
    st.tinggi = Number(st.tinggi) || 100;
    st.tahunTinggi = Number(st.tahunTinggi) || 80;
    st.scale = Number(st.scale) || 100;
    st.rotate = Number(st.rotate) || 0;
    st.skewX = Number(st.skewX) || 0;
    st.skewY = Number(st.skewY) || 0;
    st.noise = Number.isFinite(Number(st.noise)) ? Number(st.noise) : 30;
    st.blur = Number(st.blur) || 0;
    st.radius = Number.isFinite(Number(st.radius)) ? Number(st.radius) : 7;
    st.thickness = Number(st.thickness) || 0;
    st.nopolY = Number.isFinite(Number(st.nopolY)) ? Number(st.nopolY) : 4;
    st.tahunY = Number.isFinite(Number(st.tahunY)) ? Number(st.tahunY) : -8.5;
    st.lebarNopol = Number.isFinite(Number(st.lebarNopol)) ? Number(st.lebarNopol) : 85;
    st.frameW = Number.isFinite(Number(st.frameW)) ? Number(st.frameW) : 105;
    st.frameH = Number.isFinite(Number(st.frameH)) ? Number(st.frameH) : 125;
    const pX = (Number.isFinite(parseFloat(st.left)) ? parseFloat(st.left) : 50) / 100 * canvas.width;
    const pY = (Number.isFinite(parseFloat(st.top)) ? parseFloat(st.top) : 80) / 100 * canvas.height;
    const k = (canvas.width / REF_W) * (st.scale / 100);
    await drawPlate(ctx, pX, pY, k, (st.rotate * Math.PI) / 180, st, plate);
  }
  async function openPreview(plate, title, customTpl) {
    const activeTpl = customTpl || bulkTemplateData() || templateData;
    if (!activeTpl) { showToast("Pilih mobil dari katalog dulu", true); openCatalogModal("picker", "bulk"); return; }
    previewToken++;
    const token = previewToken;
    $("previewTitle").textContent = title ? "Preview • " + title : "Preview Hasil";
    const _dw = window.innerWidth >= 980;
    const _vdOpen = _dw && $("historyPreviewModal").classList.contains("open");
    const _vdG = _vdOpen && $("vdPreviewGrid");
    const dock = _vdG || (_dw && !_vdOpen && $("panel-bulk").classList.contains("active") && $("dockPreviewGrid"));
    const container = dock || $("previewContainer");
    if (dock) { const _tt = _vdG ? $("vdPreviewTitle") : $("dockPreviewTitle"); _tt.textContent = title ? "Preview \u2022 " + title : "Preview Hasil"; }
    container.innerHTML = "<div class='loading'>Merender gambar...</div>";
    if (!dock) openSheet("previewModal");
    const frag = document.createDocumentFragment();
    for (const v of VIEWS) {
      const state = activeTpl[v];
      if (!state || !state.img) continue;
      const div = document.createElement("div");
      div.innerHTML = `<div class="vcap">${VIEW_LABEL[v]}</div>`;
      const canvas = document.createElement("canvas");
      div.appendChild(canvas);
      try { await renderPlateToCanvas(state.img, state, plate, canvas); }
      catch (e) { div.innerHTML += "<div class='loading'>Gagal dirender</div>"; }
      if (token !== previewToken) return;
      frag.appendChild(div);
    }
    if (!frag.hasChildNodes()) {
      container.innerHTML = "<div class='empty-state'>" + ico("image") + "<b>Tidak Ada Gambar</b><span>Template belum memiliki foto untuk dipreview.</span></div>";
      return;
    }
    container.innerHTML = "";
    container.appendChild(frag);
  }
  ["dockPreviewGrid","vdPreviewGrid"].forEach(gid => $(gid).addEventListener("click", e => {
    const cv = e.target.closest("canvas"); if (!cv) return;
    try { openLightbox(cv.toDataURL("image/jpeg", 0.92), ($(gid === "vdPreviewGrid" ? "vdPreviewTitle" : "dockPreviewTitle")).textContent || "Preview Hasil"); }
    catch (err) { showToast("Gagal buka fullscreen", true); }
  }));
  $("btnPreviewBulk").addEventListener("click", () => {
    if (bulkTemplateData() || templateData) openPreview(getPlate(), "");
    else { showToast("Pilih mobil dari katalog dulu", true); openCatalogModal("picker", "bulk"); }
  });
  $("closePreviewBtn").addEventListener("click", () => closeSheet("previewModal"));
  let exportQuality = 0.9;
  try {
    const q = localStorage.getItem(QUALITY_KEY);
    if (q) exportQuality = parseFloat(q) || 0.9;
  } catch (e) {}
  if (![0.75, 0.9, 0.98].includes(exportQuality)) exportQuality = 0.9;
  let pendingExportData = null;
  function updateExportEstimates() {
    if (!pendingExportData) return;
    let total = 0;
    pendingExportData.exportGroups.forEach(g => {
      if (!g.plates || !g.plates.length) return;
      const activeTpl = g.template || bulkTemplateData() || templateData;
      const views = VIEWS.filter(v => activeTpl && activeTpl[v] && activeTpl[v].img);
      if (!g.template && pendingExportData.exportGroups.length > 1) return;
      total += g.plates.length * views.length;
    });
    $("expTotalImgs").textContent = total;
    const sizePerImg = exportQuality === 0.75 ? 20 : exportQuality === 0.9 ? 45 : 75;
    $("expTotalSize").textContent = ((total * sizePerImg) / 1024).toFixed(1) + " MB";
    const totalTime = Math.ceil(total * 0.25);
    $("expTotalTime").textContent = totalTime < 60 ? totalTime + " detik" : Math.ceil(totalTime / 60) + " menit";
  }
  function openExportModal(groups, btn, save) {
    if (exporting) return;
    let allPlates = [];
    groups.forEach(g => { if (Array.isArray(g.plates)) allPlates = allPlates.concat(g.plates); });
    if (!allPlates.length) return showToast("Data kosong", true);
    let globalTpl = bulkTemplateData() || templateData;
    if (!globalTpl || !Object.values(globalTpl).some(v => v && v.img)) {
      for (let g of groups) {
        if (g.template && Object.values(g.template).some(v => v && v.img)) { globalTpl = g.template; break; }
      }
    }
    if (!globalTpl) return showToast("Pilih mobil dari katalog dulu", true);
    if (typeof JSZip === "undefined") return showToast("Library ZIP belum termuat.", true);
    pendingExportData = { exportGroups: groups, btnElement: btn, saveToVault: save };
    document.querySelectorAll("#exportQualitySeg button").forEach(b =>
      b.classList.toggle("on", Math.abs(parseFloat(b.dataset.q) - exportQuality) < 0.001));
    updateExportEstimates();
    openSheet("exportOptionsModal");
  }
  $("exportQualitySeg").addEventListener("click", e => {
    const b = e.target.closest("button[data-q]");
    if (!b) return;
    exportQuality = parseFloat(b.dataset.q);
    try { localStorage.setItem(QUALITY_KEY, String(exportQuality)); } catch (e) {}
    document.querySelectorAll("#exportQualitySeg button").forEach(x =>
      x.classList.toggle("on", Math.abs(parseFloat(x.dataset.q) - exportQuality) < 0.001));
    updateExportEstimates();
  });
  $("closeExportOptionsBtn").addEventListener("click", () => closeSheet("exportOptionsModal"));
  $("startExportBtn").addEventListener("click", () => {
    if (!pendingExportData) return;
    closeSheet("exportOptionsModal");
    const { exportGroups, btnElement, saveToVault } = pendingExportData;
    pendingExportData = null;
    doExport(exportGroups, btnElement, saveToVault);
  });
  async function doExport(exportGroups, btnElement, saveToVault = false) {
    if (exporting) return;
    let allPlates = [];
    exportGroups.forEach(g => { if (Array.isArray(g.plates)) allPlates = allPlates.concat(g.plates); });
    if (!allPlates.length) return showToast("Data kosong", true);
    let globalTpl = bulkTemplateData() || templateData;
    if (!globalTpl || !Object.values(globalTpl).some(v => v && v.img)) {
      for (let g of exportGroups) {
        if (g.template && Object.values(g.template).some(v => v && v.img)) { globalTpl = g.template; break; }
      }
    }
    if (!globalTpl) return showToast("Pilih mobil dari katalog dulu", true);
    if (typeof JSZip === "undefined") return showToast("Library ZIP belum termuat.", true);
    let total = 0;
    exportGroups.forEach(g => {
      if (!g.plates || !g.plates.length) return;
      const tpl = g.template || globalTpl;
      if (!g.template && exportGroups.length > 1) return;
      total += g.plates.length * VIEWS.filter(v => tpl[v] && tpl[v].img).length;
    });
    if (total === 0) return showToast("Gagal: Gambar mobil kosong!", true);
    let done = 0;
    exporting = true;
    const expOverlay = $("exportOverlay");
    expOverlay.hidden = false;
    const setProg = () => {
      const pct = total ? Math.round(done / total * 100) : 0;
      $("expOverlayCount").textContent = done + " / " + total + " Gambar";
      $("expOverlayPct").textContent = pct + "%";
      $("expOverlayBar").style.width = pct + "%";
    };
    setProg();
    try {
      const zip = new JSZip();
      const folderHasil = zip.folder("Hasil");
      const cache = {};
      const usedFolders = new Set();
      for (let g of exportGroups) {
        if (!g.plates || !g.plates.length) continue;
        const activeTpl = g.template || globalTpl; if(!g.template && exportGroups.length>1) continue;
        const views = VIEWS.filter(v => activeTpl[v] && activeTpl[v].img);
        let currentFolder = folderHasil;
        let topFolderName = "";
        if (g.folderName) {
          let safeFolderName = String(g.folderName).replace(/[\\/:*?"<>|]/g, "_");
          let originalName = safeFolderName, counter = 1;
          while (usedFolders.has(safeFolderName.toLowerCase())) safeFolderName = originalName + " (" + (counter++) + ")";
          usedFolders.add(safeFolderName.toLowerCase());
          topFolderName = safeFolderName;
          currentFolder = folderHasil.folder(safeFolderName);
        }
        // Grup per tipe CSV saja: kosong / sama dengan folder atas -> folder "-"
        const _groupsByTipe = new Map();
        g.plates.forEach(function(_p, _pi){
          const _csv = csvTipeForItem(_p);
          let _disp = _csv || "-";
          if (_csv && topFolderName && normTipeKey(_csv) === normTipeKey(topFolderName)) _disp = "-";
          const _key = normTipeKey(_disp);
          if(!_groupsByTipe.has(_key)) _groupsByTipe.set(_key, { display: _disp, plates: [] });
          _groupsByTipe.get(_key).plates.push({ plate: _p, idx: _pi });
        });
        const _usedSub = new Set();
        for (const [_tKey, _tGroup] of _groupsByTipe) {
          let tipeFolder = currentFolder;
          const _dispTipe = _tGroup.display || "-";
          let _safeTipe = String(_dispTipe).replace(/[\\/:*?"<>|]/g, "_").trim() || "-";
          let _origTipe = _safeTipe, _c2 = 1;
          const _subKeyBase = (topFolderName || "");
          while (_usedSub.has(_subKeyBase + "|" + _safeTipe.toLowerCase())) _safeTipe = _origTipe + " (" + (_c2++) + ")";
          _usedSub.add(_subKeyBase + "|" + _safeTipe.toLowerCase());
          tipeFolder = currentFolder.folder(_safeTipe);
          const used = new Set();
          for (let _j = 0; _j < _tGroup.plates.length; _j++) {
            const _entry = _tGroup.plates[_j];
            const plate = _entry.plate;
            const i = _entry.idx;
            let safe = String(plate.nomor || "").replace(/[^a-zA-Z0-9]/g, "") || ("Plat_" + i);
            if (used.has(safe.toLowerCase())) safe += "_" + (i + 1);
            used.add(safe.toLowerCase());
            const folderNopol = tipeFolder.folder(safe);
            for (const v of views) {
            const state = activeTpl[v];
            const canvas = document.createElement("canvas");
            try {
              await renderPlateToCanvas(state.img, state, plate, canvas, cache);
              const blob = await new Promise(res => canvas.toBlob(res, "image/jpeg", exportQuality));
              if (!blob) throw new Error("Render gagal: " + safe + "_" + v);
              folderNopol.file(safe + "_" + v + ".jpg", blob);
            } finally {
              canvas.width = canvas.height = 0;
            }
            done++;
            setProg();
            await sleep(0);
          }
          }
        }
      }
      $("expOverlayCount").textContent = "Menyusun Arsip ZIP...";
      const content = await zip.generateAsync({ type: "blob" });
      if (!content) throw new Error("Arsip ZIP kosong");
      const url = URL.createObjectURL(content);
      const a = document.createElement("a");
      a.href = url;
      a.download = "Hasil_Edit_Plat_" + Date.now() + ".zip";
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 60000);
      if (saveToVault && exportGroups.length > 0) {
        const prevBatches = JSON.parse(JSON.stringify(historyBatches));
        const prevIndex = activeVaultIndex;
        const _vaultMeta = bulkVaultMetaForSave();
        const newBatch = {
          id: Date.now().toString(),
          name: getDefaultBatchName() || undefined,
          date: new Date().toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" }),
          plates: JSON.parse(JSON.stringify(exportGroups[0].plates)),
          template: cloneTemplateData(bulkTemplateData() || templateData),
          carTplId: _vaultMeta.carTplId,
          catalogId: _vaultMeta.catalogId,
          carName: _vaultMeta.carName,
          startNumber: bulkStartNumber
        };
        historyBatches.unshift(newBatch);
        activeVaultIndex = 0;
        await lsSet("platActiveVaultIndex", activeVaultIndex);
        if (await saveHistoryBatches()) {
          await lsSet("platActiveVaultIndex", activeVaultIndex);
          renderHistory();
        } else {
          historyBatches = prevBatches;
          activeVaultIndex = prevIndex;
          await lsSet("platActiveVaultIndex", activeVaultIndex);
          renderHistory();
        }
      }
      showToast("ZIP berhasil diunduh ✓");
    } catch (err) {
      showToast("Gagal export ZIP", true);
    } finally {
      exporting = false;
      setTimeout(() => { $("exportOverlay").hidden = true; }, 700);
    }
  }
  $("btnExportZip").addEventListener("click", (e) => {
    if (!bulkItems.length) return showToast("Belum ada data bulk", true);
    openExportModal([{ folderName: aiVaultNameForPlates(bulkItems) || null, aiTipe: getAITipe() || "", plates: JSON.parse(JSON.stringify(bulkItems)) }], e.currentTarget, false);
  });
  $("btnExportAllVault").addEventListener("click", (e) => {
    const groups = historyBatches.map((b, idx) => ({
      folderName: b.name || `Antrean #${historyBatches.length - idx}`,
      aiTipe: vaultAITipe(b) || "",
      plates: b.plates,
      template: b.template
    })).filter(g => g.plates && g.plates.length > 0);
    if (!groups.length) return showToast("Vault kosong", true);
    openExportModal(groups, e.currentTarget, false);
  });
  async function loadBulkData() {
    bulkItems = await lsGet(BULK_STORAGE_KEY, []);
    if (!Array.isArray(bulkItems)) bulkItems = [];
    const t = await lsGet(TEMPLATE_STORAGE_KEY, null);
    if (t && typeof t === "object") {
      templateData = t;
      VIEWS.forEach(v => { viewData[v] = Object.assign(defaultState(), t[v] || {}); });
      const first = VIEWS.find(v => viewData[v].img);
      if (first) currentView = first;
      const fd = templateData._formDefaults || (bulkItems.length > 0 ? bulkItems[0] : null);
      if (fd) {
        bulanEl.value = fd.bulan || "";
        tahunEl.value = fd.tahun || "";
        warnaTeksEl.value = fd.warnaTeks || (isDark(fd.warna || "#fff") ? "#ffffff" : "#000000");
        warnaShadowEl.value = fd.warnaShadow || defaultShadowForPlate(fd.warna || "#ffffff", fd.warnaName || nameFor(fd.warna));
        setPlateColor(fd.warna || "#ffffff", fd.warnaName || nameFor(fd.warna), false, warnaShadowEl.value);
      }
    }
    restoreActiveTipeFromBulk();
    if (!activeTipeMobil && templateData) { const _tb = VIEWS.map(function(v){ return templateData[v] && templateData[v].brand; }).find(function(b){ return b && String(b).toLowerCase() !== "tidak diketahui"; }); if (_tb) setActiveTipe(_tb); }
  }
  /* ================= PRESET PER WARNA PLAT =================
     Kalibrasi tipografi + toggle disimpan per warna (Putih/Hitam/Kuning/
     Merah/Hijau). Tiap warna punya daftar preset, masing-masing bisa
     diganti nama. Preset #1 tiap warna = default saat ini.
     Blok ini HANYA mengatur nilai slider/toggle lewat setTextSetting()
     yang sudah ada — tidak menyentuh stylePlate() / drawPlate() /
     fungsi preview sama sekali. */
  const PRESET_STORE_KEY = "platPresetsV1";
  const PRESET_COLORS = [
    { name: "Putih", bg: "#ffffff", txt: "#000000", sh: "#808080" },
    { name: "Hitam", bg: "#111111", txt: "#ffffff", sh: "#808080" },
    { name: "Kuning", bg: "#f5c518", txt: "#000000", sh: "#808080" },
    { name: "Merah", bg: "#e63946", txt: "#ffffff", sh: "#000000" },
    { name: "Hijau", bg: "#2ecc71", txt: "#000000", sh: "#808080" }
  ];
  const PRESET_TEXT_KEYS = ["nopolSize", "tahunSize", "tinggi", "tahunTinggi", "thickness", "nopolY", "tahunY", "lebarNopol", "frameW", "frameH"];
  const PRESET_TOGGLE_KEYS = ["autofit", "showLogo", "showDot", "showFrame", "emboss", "kusam"];
  const PRESET_ALL_KEYS = PRESET_TEXT_KEYS.concat(PRESET_TOGGLE_KEYS);
  function defaultPresetValues(color) {
        if (color === "Hitam") return { nopolSize: 42, tahunSize: 21, tinggi: 100, tahunTinggi: 80, thickness: 0, nopolY: 4.5, tahunY: -5, lebarNopol: 100, frameW: 106, frameH: 120, autofit: true, showLogo: true, showDot: true, showFrame: false, shadow: false, emboss: false, kusam: true };
        if (color === "Putih") return { nopolSize: 50, tahunSize: 25, tinggi: 100, tahunTinggi: 80, thickness: 0, nopolY: 4, tahunY: -8.5, lebarNopol: 93, frameW: 103, frameH: 112, autofit: true, showLogo: true, showDot: true, showFrame: false, shadow: false, emboss: false, kusam: true };
        if (color === "Kuning") return { nopolSize: 50, tahunSize: 25, tinggi: 100, tahunTinggi: 80, thickness: 0, nopolY: 4, tahunY: -8.5, lebarNopol: 93, frameW: 106, frameH: 115, autofit: true, showLogo: true, showDot: true, showFrame: false, shadow: false, emboss: false, kusam: true };
        if (color === "Merah") return { nopolSize: 50, tahunSize: 25, tinggi: 100, tahunTinggi: 80, thickness: 0, nopolY: 4, tahunY: -8.5, lebarNopol: 93, frameW: 106, frameH: 115, autofit: true, showLogo: true, showDot: true, showFrame: false, shadow: false, emboss: false, kusam: false };
        if (color === "Hijau") return { nopolSize: 50, tahunSize: 25, tinggi: 100, tahunTinggi: 80, thickness: 0, nopolY: 4, tahunY: -8.5, lebarNopol: 93, frameW: 106, frameH: 115, autofit: true, showLogo: true, showDot: true, showFrame: false, shadow: false, emboss: false, kusam: false };
    return { nopolSize: 50, tahunSize: 25, tinggi: 100, tahunTinggi: 80, thickness: 0, nopolY: 4, tahunY: -8.5, lebarNopol: 85, frameW: 105, frameH: 125, autofit: true, showLogo: true, showDot: true, showFrame: false, shadow: false, emboss: false, kusam: false };
  }
  function freshPresetStore() {
    const list = {}, active = {};
    PRESET_COLORS.forEach(c => {
      list[c.name] = [{ id: 1, name: "Default", values: defaultPresetValues(c.name) }];
      active[c.name] = 1;
    });
    return { active, list };
  }
  let presetStore = freshPresetStore();
  try {
    const _raw = localStorage.getItem(PRESET_STORE_KEY);
    if (_raw) {
      const _parsed = JSON.parse(_raw);
      if (_parsed && _parsed.list && _parsed.active) presetStore = _parsed;
    }
  } catch (e) {}
  PRESET_COLORS.forEach(c => {
    if (!Array.isArray(presetStore.list[c.name]) || !presetStore.list[c.name].length) {
      presetStore.list[c.name] = [{ id: 1, name: "Default", values: defaultPresetValues(c.name) }];
    }
    presetStore.list[c.name].forEach(pr => {
      const _v = pr.values || {};
      if (pr.id === 1 || pr.name === "Preset #1") pr.name = "Default"; else if (/^Preset (\d+)$/.test(pr.name || "")) pr.name = "Preset #" + RegExp.$1;
      pr.values = Object.assign(defaultPresetValues(c.name), _v);
      if (!pr.name) pr.name = pr.id === 1 ? "Default" : "Preset #" + pr.id;
    });
    if (!presetStore.list[c.name].some(pr => pr.id === presetStore.active[c.name])) {
      presetStore.active[c.name] = presetStore.list[c.name][0].id;
    }
  });
    /* Default baru: Putih/Hitam/Kuning pakai plat kusam. Migrasi sekali
       untuk preset Default yang sudah tersimpan, sesudah itu toggle user
       tetap dihormati dan tidak ditimpa lagi. */
    try {
      if (!localStorage.getItem("platKusamDefaultV1")) {
        ["Putih", "Hitam", "Kuning"].forEach(n => {
          const _def = (presetStore.list[n] || []).find(pr => pr.id === 1);
          if (_def && _def.values) _def.values.kusam = true;
        });
        localStorage.setItem("platKusamDefaultV1", "1");
        savePresetStore();
      }
    } catch (e) {}
    /* Migrasi Hitam dihapus, default 40 sudah di defaultPresetValues, jangan timpa preset custom user. */
  let presetColor = "Putih";
  let presetReady = false;
  let presetSaveTimer = null;
  let presetPreviewRaf = 0;
  function queuePresetPreview() { if (presetPreviewRaf) return; presetPreviewRaf = requestAnimationFrame(() => { presetPreviewRaf = 0; renderPresetPreview(); }); }
  let presetRenameCommitted = true;
  function presetColorDef(name) { return PRESET_COLORS.find(c => c.name === name) || null; }
  function getActivePreset(color) {
    const c = color || presetColor;
    const list = presetStore.list[c] || [];
    return list.find(pr => pr.id === presetStore.active[c]) || list[0];
  }
  function savePresetStore() {
    try { localStorage.setItem(PRESET_STORE_KEY, JSON.stringify(presetStore)); } catch (e) {}
  }
  function isPresetDefault(pr) {
    if (!pr) return false;
    const d = defaultPresetValues(presetColor);
    return PRESET_ALL_KEYS.every(k => pr.values[k] === d[k]);
  }
  function applyPresetValues(preset, opts) {
    const pr = preset || getActivePreset();
    if (!pr) return;
    const o = opts || {};
    PRESET_TEXT_KEYS.forEach(k => { if (pr.values[k] !== undefined) setTextSetting(k, pr.values[k]); });
    ["autofit", "showLogo", "showDot", "showFrame", "emboss", "kusam"].forEach(k => { if (pr.values[k] !== undefined) setTextSetting(k, pr.values[k]); });


    syncSliders(viewData[currentView]);
    if (o.save !== false) savePresetStore();
    if (!o.skipPlate) { applyPlate(); queueMini(); }
    if (!o.skipPreview) renderPresetPreview();
  }
  function renderPresetPreview() {
    const plEl = $("presetPlate"), tEl = $("presetPlateText"), yEl = $("presetPlateYear"), labelEl = $("presetPreviewLabel");
    if (!plEl || !tEl || !yEl || !labelEl) return;
    const st = viewData[currentView] || {};
    const nomor = (nomorEl.value.trim() || "B 9036 ROQ");
    const bulan = (bulanEl.value.trim() || "03");
    const tahun = (tahunEl.value.trim() || "28");
    const def = presetColorDef(presetColor) || presetColorDef("Putih");
    const p = { nomor: nomor, bulan: bulan, tahun: tahun, warna: def.bg, warnaTeks: def.txt, warnaShadow: def.sh, warnaName: presetColor };
    stylePlate(plEl, tEl, yEl, st, p);
    const pr = getActivePreset();
    labelEl.textContent = "Plat " + presetColor + " • " + (pr ? pr.name : "Default");
    const card = $("presetPreviewCard");
    if (card && card.clientWidth) {
      const f = Math.min(1.3, (card.clientWidth - 24) / PLATE_W);
      if (f > 0) { card.style.setProperty("--fit", f); card.style.minHeight = Math.round(PLATE_H * f + 70) + "px"; }
    }
  }
  function renderPresetUI() {
    const row = $("presetColorRow");
    if (row) row.querySelectorAll(".tnkb-pill").forEach(b => b.classList.toggle("on", b.dataset.presetColor === presetColor));
    const list = presetStore.list[presetColor] || [];
    const curPr = getActivePreset();
    const activeId = curPr ? curPr.id : presetStore.active[presetColor];
    const sel = $("presetSelect");
    if (sel) sel.innerHTML = list.map(pr => `<option value="${pr.id}"${pr.id === activeId ? " selected" : ""}>${esc(pr.name)}</option>`).join("");
    const badge = $("presetDefaultBadge");
    if (badge) badge.hidden = !isPresetDefault(curPr);
    const info = $("presetActiveInfo");
    if (info) info.textContent = "Sedang kalibrasi plat " + presetColor + " • preset " + (curPr ? curPr.name : "Default") + ". Ganti warna di sini juga mengganti warna plat di tab Plat.";
    const sub = $("platPresetSub");
    if (sub) {
      const cur = getPlate();
      const usedColor = presetColorDef(cur.warnaName) ? cur.warnaName : nearestPlateName(cur.warna);
      const usedPreset = getActivePreset(usedColor);
      const colorLabel = cur.warnaName && cur.warnaName !== "Kustom" ? cur.warnaName : "Kustom";
      sub.textContent = "Plat " + colorLabel + (colorLabel === usedColor ? "" : " memakai preset " + usedColor) + " • " + (usedPreset ? usedPreset.name : "Default") + " — ketuk untuk kalibrasi.";
    }

    const del = $("btnDeletePreset");
    const isDefaultPreset = getActivePreset() && getActivePreset().id === 1;
    const ren = $("btnRenamePreset");
    if (ren) ren.disabled = !!isDefaultPreset;
    if (del) del.disabled = list.length <= 1 || !!isDefaultPreset;
    renderPresetPreview();
  }
  function syncPresetPanel() {
    const cur = getPlate();
    presetColor = presetColorDef(cur.warnaName) ? cur.warnaName : nearestPlateName(cur.warna);
    applyPresetValues(getActivePreset(), { save: false, skipPlate: true, skipPreview: true });
    renderPresetUI();
  }
  function selectPresetColor(name) {
    const def = presetColorDef(name);
    if (!def) return;
    savePresetStore();
    presetColor = name;
    warnaTeksEl.value = def.txt;
    setPlateColor(def.bg, def.name, false, def.sh);
    if (!presetReady) applyPresetValues(getActivePreset(name), { save: false });
    renderPresetUI();
  }
  function selectPreset(id) {
    savePresetStore();
    presetStore.active[presetColor] = id;
    savePresetStore();
    applyPresetValues(getActivePreset(), { save: false });
    renderPresetUI();
  }
  function currentUIPresetValues() {
    const cur = {};
    PRESET_TEXT_KEYS.forEach(k => { cur[k] = viewData[currentView][k] !== undefined ? viewData[currentView][k] : defaultPresetValues()[k]; });
    cur.autofit = !!($("autofitChk") && $("autofitChk").checked);
    cur.showLogo = !!($("showLogoChk") && $("showLogoChk").checked);
    cur.showDot = !!($("showDotChk") && $("showDotChk").checked);
    cur.showFrame = !!($("showFrameChk") && $("showFrameChk").checked);

    cur.emboss = !!($("embossChk") && $("embossChk").checked);
    cur.kusam = !!($("kusamChk") && $("kusamChk").checked);
    return cur;
  }
  function addPreset() {
    const list = presetStore.list[presetColor];
    if (list.length >= 5) return showToast("Maksimal 5 preset per warna", true);
    const nextId = Math.max.apply(null, list.map(x => x.id)) + 1;
    list.push({ id: nextId, name: "Preset #" + nextId, values: currentUIPresetValues() });
    presetStore.active[presetColor] = nextId;
    savePresetStore();
    renderPresetUI();
    showToast("Preset baru dibuat, beri nama dulu ✓");
    showRenameInput();
  }
  function duplicatePreset() {
    const list = presetStore.list[presetColor];
    if (list.length >= 5) return showToast("Maksimal 5 preset per warna", true);
    const src = getActivePreset();
    if (!src) return;
    const nextId = Math.max.apply(null, list.map(x => x.id)) + 1;
    list.push({ id: nextId, name: "Preset #" + nextId, values: Object.assign({}, src.values) });
    presetStore.active[presetColor] = nextId;
    savePresetStore();
    applyPresetValues(getActivePreset(), { save: false });
    renderPresetUI();
    showToast("Preset diduplikat, beri nama dulu ✓");
    showRenameInput();
  }
  async function deleteActivePreset() {
    const list = presetStore.list[presetColor];
    if (list.length <= 1) return showToast("Preset terakhir tidak bisa dihapus", true);
    const pr = getActivePreset();
    if (pr && pr.id === 1) return showToast("Preset Default tidak bisa dihapus", true);
    const ok = await askConfirm("Hapus Preset?", "Preset " + (pr ? pr.name : "") + " untuk plat " + presetColor + " akan dihapus.", "Hapus Preset");
    if (!ok) return;
    const idx = list.findIndex(x => x.id === presetStore.active[presetColor]);
    if (idx >= 0) list.splice(idx, 1);
    presetStore.active[presetColor] = list[0].id;
    savePresetStore();
    applyPresetValues(getActivePreset(), { save: false });
    renderPresetUI();
    showToast("Preset dihapus ✓");
  }
  async function resetActivePreset() {
    const pr = getActivePreset();
    if (!pr) return;
    const ok = await askConfirm("Reset Preset Warna Ini?", "Preset \"" + pr.name + "\" untuk plat " + presetColor + " akan dikembalikan ke default. Warna plat lain tidak berubah.", "Reset");
    if (!ok) return;
    pr.values = defaultPresetValues(presetColor);
    savePresetStore();
    applyPresetValues(pr, { save: false });
    renderPresetUI();
    showToast("Preset dikembalikan ke default ✓");
  }
  async function copyPresetToAllColors() {
    const src = getActivePreset();
    if (!src) return;
    const ok = await askConfirm("Salin ke Semua Warna?", "Setting preset \"" + src.name + "\" plat " + presetColor + " akan menimpa preset aktif di semua warna plat.", "Salin ke Semua");
    if (!ok) return;
    PRESET_COLORS.forEach(c => {
      const dst = getActivePreset(c.name);
      if (dst) dst.values = Object.assign({}, src.values);
    });
    savePresetStore();
    applyPresetValues(getActivePreset(), { save: false });
    renderPresetUI();
    showToast("Preset disalin ke semua warna plat ✓");
  }
  function syncPresetFromSliders() {
    if (!presetReady) return;
    const pr = getActivePreset();
    if (!pr) return;
    let changed = false;
    PRESET_TEXT_KEYS.forEach(k => {
      const v = viewData[currentView][k];
      if (v !== undefined && pr.values[k] !== v) { pr.values[k] = v; changed = true; }
    });
    if (changed) {
      clearTimeout(presetSaveTimer);
      presetSaveTimer = setTimeout(() => { presetSaveTimer = null; savePresetStore(); }, 400);
      const badge = $("presetDefaultBadge");
      if (badge) badge.hidden = !isPresetDefault(pr);
      queuePresetPreview();
    }
  }
  function syncPresetFromToggles() {
    if (!presetReady) return;
    const pr = getActivePreset();
    if (!pr) return;
    const cur = currentUIPresetValues();
    let changed = false;
    PRESET_TOGGLE_KEYS.forEach(k => { if (pr.values[k] !== cur[k]) { pr.values[k] = cur[k]; changed = true; } });
    if (changed) {
      clearTimeout(presetSaveTimer);
      presetSaveTimer = setTimeout(() => savePresetStore(), 400);
      const badge = $("presetDefaultBadge");
      if (badge) badge.hidden = !isPresetDefault(pr);
      queuePresetPreview();
    }
  }
  function showRenameInput() {
    const pr = getActivePreset();
    if (!pr) return;
    if (pr.id === 1) return;
    const sel = $("presetSelect"), chev = document.querySelector(".preset-select-chev"), badge = $("presetDefaultBadge"), inp = $("presetRenameInput");
    if (!sel || !inp) return;
    presetRenameCommitted = false;
    sel.hidden = true;
    if (chev) chev.hidden = true;
    if (badge) badge.hidden = true;
    inp.hidden = false;
    inp.value = pr.name;
    inp.focus();
    try { inp.select(); } catch (e) {}
  }
  function commitRename() {
    if (presetRenameCommitted) return;
    presetRenameCommitted = true;
    const inp = $("presetRenameInput"), sel = $("presetSelect"), chev = document.querySelector(".preset-select-chev");
    if (!inp || !sel) return;
    const v = inp.value.trim();
    const pr = getActivePreset();
    inp.hidden = true;
    sel.hidden = false;
    if (chev) chev.hidden = false;
    if (pr && v && v !== pr.name) {
      pr.name = v;
      savePresetStore();
      renderPresetUI();
      showToast("Preset diganti nama jadi " + v + " ✓");
    } else {
      renderPresetUI();
    }
  }

  function onPreset(id, evt, fn) {
    const el = $(id);
    if (el) el.addEventListener(evt, fn);
  }
  onPreset("presetColorRow", "click", e => {
    const b = e.target.closest("[data-preset-color]");
    if (!b) return;
    selectPresetColor(b.dataset.presetColor);
  });
  onPreset("presetSelect", "change", e => selectPreset(parseInt(e.target.value, 10)));
  document.querySelector(".preset-select-chev")?.addEventListener("click", () => { const _s = $("presetSelect"); if (!_s) return; _s.focus(); if (_s.showPicker) { try { _s.showPicker(); } catch (e) { _s.click(); } } else _s.click(); });
  onPreset("btnRenamePreset", "click", showRenameInput);
  onPreset("presetRenameInput", "change", commitRename);
  onPreset("presetRenameInput", "blur", commitRename);
  onPreset("presetRenameInput", "keydown", e => { if (e.key === "Enter") e.target.blur(); if (e.key === "Escape") { presetRenameCommitted = true; $("presetRenameInput").hidden = true; $("presetSelect").hidden = false; const _c = document.querySelector(".preset-select-chev"); if (_c) _c.hidden = false; renderPresetUI(); } });
  onPreset("btnDuplicatePreset", "click", duplicatePreset);
  onPreset("btnAddPreset", "click", addPreset);
  onPreset("btnDeletePreset", "click", deleteActivePreset);
  onPreset("btnCopyPresetAll", "click", copyPresetToAllColors);
  onPreset("btnApplyPresetToPlat", "click", () => { savePresetStore(); setTab("plat"); showToast("Preset diterapkan ke plat ✓"); });
  onPreset("goPresetBtn", "click", () => setTab("preset"));
  onPreset("textSliders", "input", () => { syncPresetFromSliders(); queueMini(); });
  onPreset("frameSliders", "input", () => { syncPresetFromSliders(); queueMini(); });
  onPreset("autofitChk", "change", () => { syncPresetFromToggles(); applyPlate(); queueMini(); });
  onPreset("showLogoChk", "change", () => { syncPresetFromToggles(); applyPlate(); queueMini(); });
  onPreset("showDotChk", "change", () => { syncPresetFromToggles(); applyPlate(); queueMini(); });
  onPreset("showFrameChk", "change", () => { setTextSetting("showFrame", $("showFrameChk").checked); syncPresetFromToggles(); applyPlate(); queueMini(); });

  onPreset("embossChk", "change", () => { setTextSetting("emboss", $("embossChk").checked); syncPresetFromToggles(); applyPlate(); queueMini(); });
  onPreset("kusamChk", "change", () => { setTextSetting("kusam", $("kusamChk").checked); syncPresetFromToggles(); applyPlate(); queueMini(); });

  onPreset("nomor", "input", () => queuePresetPreview());
  onPreset("bulan", "input", () => queuePresetPreview());
  onPreset("tahun", "input", () => queuePresetPreview());
  /* ===== DRAF IMPORT 8/12 FOTO (bagi per 4 = 1 mobil) =====
     - Pilih 5-12 foto -> tidak langsung ditimpa ke kanvas, ditanya dulu.
     - Bagi: tiap 4 foto jadi 1 draf. Draf disimpan ringan (foto sudah dikompres).
     - Draf bukan template: harus dimuat ke Kanvas, dikalibrasi, lalu Kunci baru jadi Template Mobil.
     - Vault tidak tersentuh draf. */
  const CAR_DRAFT_KEY = "platCarDraftsV1";
  let carDrafts = [];
  let activeDraftId = "";
  let pendingBatchPhotos = [];
  async function loadCarDrafts(){
    try{
      const s = await lsGet(CAR_DRAFT_KEY, []);
      carDrafts = Array.isArray(s) ? s.filter(function(d){ return d && d.id && Array.isArray(d.photos); }) : [];
    }catch(e){ carDrafts = []; }
    renderCarDraftBadge();
  }
  async function saveCarDrafts(){
    if(await lsSet(CAR_DRAFT_KEY, carDrafts)){ renderCarDraftBadge(); return true; }
    showToast("Gagal simpan draf", true);
    return false;
  }
  function renderCarDraftBadge(){
    const b = $("carDraftBadge");
    if(!b) return;
    if(carDrafts.length){ b.hidden = false; b.textContent = "(" + carDrafts.length + ")"; }
    else { b.hidden = true; b.textContent = ""; }
  }
  function renderCarDraftList(){
    const list = $("carDraftList");
    const emptyHint = $("carDraftEmptyHint");
    if(!list) return;
    renderCarDraftBadge();
    if(!carDrafts.length){
      list.innerHTML = "";
      if(emptyHint) emptyHint.hidden = false;
      return;
    }
    if(emptyHint) emptyHint.hidden = true;
    list.innerHTML = carDrafts.map(function(d, idx){
      const thumb = d.photos && d.photos[0] ? d.photos[0] : "";
      const isActive = d.id === activeDraftId;
      return '<div class="car-tpl-item">' +
        (thumb ? '<img class="car-tpl-thumb" src="' + thumb + '" alt="">' : '<div class="car-tpl-thumb"></div>') +
        '<div class="car-tpl-meta"><b>' + esc(d.name) + (isActive ? ' \u2022 Dibuka' : '') + '</b><span>' + (d.photos ? d.photos.length : 0) + ' foto \u2022 ' + esc(d.createdAt ? new Date(d.createdAt).toLocaleDateString("id-ID", {day:"numeric", month:"short"}) : "") + '</span></div>' +
        '<div class="car-tpl-actions">' +
          '<button type="button" class="btn btn-accent btn-xs" data-draft-act="load" data-id="' + esc(d.id) + '">Atur Mobil Ini</button>' +
          '<button type="button" class="btn btn-danger btn-xs" data-draft-act="del" data-id="' + esc(d.id) + '">Hapus</button>' +
        '</div></div>';
    }).join("");
  }
  function chunkPhotos(arr, size){
    const out = [];
    for(let i=0; i<arr.length; i+=size) out.push(arr.slice(i, i+size));
    return out;
  }
  async function createDraftsFromPending(){
    if(!pendingBatchPhotos.length) return 0;
    const groups = chunkPhotos(pendingBatchPhotos, 4);
    const now = Date.now();
    const toAdd = groups.map(function(g, gi){
      return { id: "draft_" + now + "_" + gi + "_" + Math.random().toString(36).slice(2,6), name: "Draf Mobil " + (carDrafts.length + gi + 1), photos: g.slice(), createdAt: now };
    });
    const prev = carDrafts.slice();
    carDrafts = carDrafts.concat(toAdd);
    if(!(await saveCarDrafts())){ carDrafts = prev; return 0; }
    pendingBatchPhotos = [];
    renderCarDraftList();
    return groups.length;
  }
  async function applyCarDraft(id){
    const d = carDrafts.find(function(x){ return x.id === id; });
    if(!d || !d.photos || !d.photos.length) return showToast("Draf tidak ditemukan", true);
    // Kalau Bulk / template masih ada isinya, minta konfirmasi dulu — muat draf = ganti mobil kerja.
    if((bulkItems && bulkItems.length) || templateData){
      const ok = await askConfirm("Ganti Mobil Kerja?", "Memuat draf akan mengosongkan Bulk & template aktif. Lanjutkan?", "Ya, Muat Draf");
      if(!ok) return;
    }
    // Reset kerja ke mode setup, tapi JANGAN hapus library / draf / Vault.
    multiMode = false; multiCars = []; multiIndex = 0; try{ multiRender(); }catch(e){}
    templateData = null;
    bulkItems = [];
    activeCarTplId = "";
    try{ await persistActiveCarTplId(); }catch(e){}
    try{ await lsRemove(TEMPLATE_STORAGE_KEY); }catch(e){}
    try{ await lsRemove(BULK_STORAGE_KEY); }catch(e){}
    editIndex = -1;
    bulkStartNumber = 1;
    editorOpen = false;
    activeVaultIndex = -1;
    try{ await lsSet("platActiveVaultIndex", -1); }catch(e){}
    try{ await lsSet("platBulkStartNum", 1); }catch(e){}
    VIEWS.forEach(function(v){ viewData[v] = defaultState(); });
    d.photos.forEach(function(photo, i){
      const v = VIEWS[i];
      if(!v) return;
      viewData[v] = freshState(viewData[v], photo, v);
    });
    bulkCarTplId = "";
    try{ await lsSet("platBulkCarTplId", ""); }catch(e){}
    activeDraftId = d.id;
    currentView = "depan";
    cancelEditUI();
    nomorEl.value = "";
    try{ setPlateColor("#ffffff", "Putih", true); }catch(e){}
    updateTemplateUI();
    loadViewState();
    setTab("studio");
    renderCarDraftList();
    showToast('Draf "' + d.name + '" dimuat. Atur plat lalu Kunci ✓');
  }

  /* ===== MULTI-MOBIL: Muat Semua ke Kanvas & Atur Semua =====
     - Kanvas tetap tampil 1 mobil (layar HP), tapi semua mobil sudah termuat.
     - Pindah mobil via pill di atas kanvas, posisi plat tiap mobil disimpan terpisah.
     - Simpan Semua: semua mobil jadi Template Mobil sekaligus, draf asal dihapus. */
  let multiMode = false;
  let multiCars = []; // [{id, draftId, name, photos, data, visited}]
  let multiIndex = 0;
  function multiCleanName(raw){
    let s = String(raw || "").trim().replace(/^Draf\s+/i, "").trim();
    if(!s) s = "Mobil Baru";
    return s;
  }
  function multiThumbFor(c){
    if(!c) return "";
    // Prioritas: foto DEPAN dari data (sudah dikalibrasi) -> foto depan dari photos -> foto mana pun yang ada
    if(c.data && c.data.depan && c.data.depan.img) return c.data.depan.img;
    if(c.photos && c.photos[0]) return c.photos[0];
    if(c.data){
      for(var _v=0; _v<VIEWS.length; _v++){
        if(c.data[VIEWS[_v]] && c.data[VIEWS[_v]].img) return c.data[VIEWS[_v]].img;
      }
    }
    if(c.photos){
      for(var _p=0; _p<c.photos.length; _p++){ if(c.photos[_p]) return c.photos[_p]; }
    }
    return "";
  }
  function multiSaveCurrent(){
    if(!multiMode || !multiCars[multiIndex]) return;
    var _hasImg = VIEWS.some(function(v){ return viewData[v] && viewData[v].img; });
    multiCars[multiIndex].data = JSON.parse(JSON.stringify(viewData));
    // Sinkronkan photos[] dari data, supaya photos[0] selalu = foto depan terbaru
    multiCars[multiIndex].photos = VIEWS.map(function(v){
      return (viewData[v] && viewData[v].img) ? viewData[v].img : "";
    });
    multiCars[multiIndex].visited = true;
  }
  function multiRender(){
    const bar = $("multiBar");
    if(!bar) return;
    bar.hidden = !multiMode;
    if(!multiMode){
      // Balikin tombol kunci tunggal yang disembunyikan pas mode multi.
      try{ if($("lockTemplateBtn")){ $("lockTemplateBtn").hidden = !!templateData; $("lockTemplateBtn").innerHTML = '<svg class="i"><use href="#i-lock"/></svg>Kunci Template'; } }catch(e){}
      try{ if($("lockCanvasBtn")){ $("lockCanvasBtn").innerHTML = '<svg class="i"><use href="#i-lock"/></svg>Kunci Foto & Masuk Bulk'; } }catch(e){}
      try{ if($("btnMultiSaveAll")) $("btnMultiSaveAll").hidden = false; }catch(e){}
      try{ if($("btnMultiPrev")) $("btnMultiPrev").hidden = false; }catch(e){}
      try{ if($("btnMultiNext")) $("btnMultiNext").hidden = false; }catch(e){}
      return;
    }
    // FIX: multiBar dipindah keluar manualTools, jadi pill tetap terlihat walau kanvas terkunci (manualTools hidden).
    try{ var _mb=$("multiBar"); var _mt=$("manualTools"); if(_mb && _mt && _mb.parentNode===_mt){ _mt.parentNode.insertBefore(_mb,_mt); } }catch(e){}
    const cur = multiCars[multiIndex];
    $("multiSwitcher").innerHTML = multiCars.map(function(c, i){
      const thumb = multiThumbFor(c);
      const on = i === multiIndex ? " on" : "";
      const mark = c.visited ? " \u2713" : "";
      return '<button type="button" class="multi-pill' + on + '" data-multi-idx="' + i + '">' +
        (thumb ? '<img src="' + thumb + '" alt="">' : '') +
        '<span>Mobil #' + (i+1) + '<span class="multi-pill-sub">' + esc(multiCleanName(c.name).replace(/^Mobil #\d+\s*/,"") || ("Mobil #" + (i+1))) + '</span></span>' +
        '<span class="multi-del" data-multi-del="' + i + '" role="button" title="Hapus mobil ini" aria-label="Hapus mobil">\u00d7</span></button>';
    }).join("");
    try{ const _pb=$("multiProgressBar"); if(_pb) _pb.style.width="0%"; }catch(e){}
    $("btnMultiPrev").disabled = multiIndex <= 0;
    $("btnMultiNext").disabled = multiIndex >= multiCars.length - 1;
    $("btnMultiSaveAll").textContent = "Simpan Semua Template (" + multiCars.length + ")";
    // Mode multi: tombol Kunci Template tetap tampil di kanvas, hanya kunci, tidak pindah ke Bulk.
    try{ if($("lockTemplateBtn")){ $("lockTemplateBtn").hidden = !!templateData; $("lockTemplateBtn").innerHTML = '<svg class="i"><use href="#i-lock"/></svg>Kunci Template (Semua Mobil)'; } }catch(e){}
    try{ if($("lockCanvasBtn")){ $("lockCanvasBtn").hidden = !!templateData; $("lockCanvasBtn").innerHTML = '<svg class="i"><use href="#i-lock"/></svg>Kunci Template (Semua Mobil)'; } }catch(e){}
    try{ if($("btnMultiSaveAll")) $("btnMultiSaveAll").hidden = true; }catch(e){}
    try{ if($("btnMultiPrev")) $("btnMultiPrev").hidden = true; }catch(e){}
    try{ if($("btnMultiNext")) $("btnMultiNext").hidden = true; }catch(e){}
  }
  function multiLoadIndex(i){
    if(!multiMode || !multiCars[i]) return;
    multiSaveCurrent();
    multiIndex = i;
    try {
      const _mc = multiCars[i];
      const _tpl = _mc && carTemplates.find(function(t){ return t.id === _mc.id; });
      if (_tpl && (!_mc.draftId || _mc.draftId === _tpl.id)) {
        activeCarTplId = _tpl.id;
        persistActiveCarTplId();
        setActiveTipe(brandFromTemplate(_tpl.data) || _tpl.name || "");
      }
    } catch (e) {}
    const c = multiCars[multiIndex];
    c.visited = true;
    VIEWS.forEach(function(v){ viewData[v] = Object.assign(defaultState(), (c.data && c.data[v]) || {}); });
    currentView = "depan";
    try{ loadViewState(); }catch(e){}
    multiRender();
  }
  async function enterMultiMode(cars, opts){ opts = opts || {};
    if(!cars || !cars.length) return showToast("Tidak ada mobil untuk diatur", true);
    if(!opts.skipConfirm){
      if((bulkItems && bulkItems.length) || templateData){
        const ok = await askConfirm("Ganti Mobil Kerja?", "Masuk Mode Atur Semua akan mengosongkan Bulk & template aktif. Lanjutkan?", "Ya, Lanjut");
        if(!ok) return false;
      }
    }
    // Draf jangan dihapus di sini, baru dihapus di saveAllMultiTemplates, biar exit tanpa simpan tidak hilang.
    templateData = null;
    bulkItems = [];
    activeCarTplId = "";
    activeDraftId = "";
    try{ await persistActiveCarTplId(); }catch(e){}
    try{ await lsRemove(TEMPLATE_STORAGE_KEY); }catch(e){}
    try{ await lsRemove(BULK_STORAGE_KEY); }catch(e){}
    editIndex = -1; bulkStartNumber = 1; editorOpen = false; activeVaultIndex = -1;
    try{ await lsSet("platActiveVaultIndex", -1); }catch(e){}
    try{ await lsSet("platBulkStartNum", 1); }catch(e){}
    VIEWS.forEach(function(v){ viewData[v] = defaultState(); });
    const now = Date.now();
    bulkCarTplId = "";
    try{ await lsSet("platBulkCarTplId", ""); }catch(e){}
    multiCars = cars.map(function(c, idx){
      const data = {};
      VIEWS.forEach(function(v, vi){
        const photo = (c.photos && c.photos[vi]) || null;
        data[v] = freshState(null, photo, v);
      });
      return { id: c.id || ("multi_" + now + "_" + idx), draftId: c.draftId || c.id || "", name: c.name || ("Mobil " + (idx+1)), photos: (c.photos || []).slice(), data: data, visited: idx === 0 };
    });
    multiIndex = 0;
    multiMode = true;
    VIEWS.forEach(function(v){ viewData[v] = Object.assign(defaultState(), multiCars[0].data[v] || {}); });
    currentView = "depan";
    cancelEditUI();
    nomorEl.value = "";
    try{ setPlateColor("#ffffff", "Putih", true); }catch(e){}
    updateTemplateUI();
    try{ loadViewState(); }catch(e){}
    multiRender();
    setTab("studio");
    showToast(multiCars.length + " mobil dimuat. Atur satu-satu lalu Simpan Semua \u2713");
    return true;
  }
  async function exitMultiMode(ask){
    if(!multiMode) return;
    if(ask){
      const ok = await askConfirm("Keluar Mode Atur Semua?", "Perubahan posisi plat yang belum disimpan akan hilang. Draf tetap tersimpan.", "Keluar");
      if(!ok) return;
    }
    multiMode = false;
    multiCars = [];
    multiIndex = 0;
    multiRender();
    updateTemplateUI();
  }
  async function saveAllMultiTemplates(){
    if(!multiMode || !multiCars.length) return;
    multiSaveCurrent();
    // Warning 10 template, sekali aja di awal.
    const newCount = multiCars.filter(function(c){
      const nm = multiCleanName(c.name);
      return !carTemplates.some(function(t){ return String(t.name||"").trim().toLowerCase() === nm.toLowerCase(); });
    }).length;
    // Tanpa konfirmasi limit: langsung kunci semua.
    const now = Date.now();
    const savedIds = [];
    const draftIdsToDelete = [];
    multiCars.forEach(function(c, idx){
      let _ai = "";
      try{ const _d = c.data || {}; for(const _v of VIEWS){ if(_d[_v] && _d[_v].brand){ _ai = String(_d[_v].brand).trim(); break; } } }catch(e){}
      const exById = c.id ? carTemplates.find(function(t){ return t.id === c.id; }) : null;
      const lockedName = (exById && exById.catalogMeta && exById.catalogMeta.catalogId) ? exById.name : (c.catalogId ? c.name : "");
      const base = lockedName || _ai || multiCleanName(c.name) || ("Mobil Baru " + (idx+1));
      let ex = exById || carTemplates.find(function(t){ return String(t.name||"").trim().toLowerCase() === base.toLowerCase(); });
      if(ex && savedIds.indexOf(ex.id) !== -1) ex = null;
      if(ex){
        if(lockedName){ ex.name = lockedName; VIEWS.forEach(function(v){ if(c.data && c.data[v]) c.data[v].brand = lockedName; }); }
        ex.data = JSON.parse(JSON.stringify(c.data));
        ex.updatedAt = now;
        savedIds.push(ex.id);
      } else {
        const entry = { id: "car_" + now + "_" + idx + "_" + Math.random().toString(36).slice(2,6), name: lockedName || carTplUniqueName(base), data: JSON.parse(JSON.stringify(c.data)), createdAt: now, updatedAt: now };
        if(c.catalogId) entry.catalogMeta = { catalogId: c.catalogId, nameLocked: true, photos: {} };
        carTemplates.push(entry);
        savedIds.push(entry.id);
      }
      if(c.draftId) draftIdsToDelete.push(c.draftId);
    });
    if(!(await saveCarTemplates())){
      showToast("Gagal simpan semua template", true);
      return;
    }
    // Hapus draf asal yang sudah jadi template.
    if(draftIdsToDelete.length){
      carDrafts = carDrafts.filter(function(d){ return draftIdsToDelete.indexOf(d.id) === -1; });
      try{ await saveCarDrafts(); }catch(e){}
    }
    // FIX: habis kunci, Bulk selalu mulai dari Mobil #1, bukan mobil terakhir yang dibuka.
    const _curSavedId = savedIds[0] || "";
    multiIndex = 0;
    if(_curSavedId){ activeCarTplId = _curSavedId; await persistActiveCarTplId(); bulkCarTplId = _curSavedId; try{ await lsSet("platBulkCarTplId", bulkCarTplId); }catch(e){} }
    multiCars.forEach(function(c, _i){ const _e = carTemplates.find(function(x){ return x.id === savedIds[_i]; }); if(_e) c.name = _e.name; });
    const _savedTotal = savedIds.length;
    activeDraftId = "";
    // Kunci: templateData = data mobil yang sedang dibuka, editor ditutup. multiMode & multiCars TIDAK dihapus.
    var _curTpl = carTemplates.find(function(x){ return x.id===_curSavedId; });
    if(_curTpl && _curTpl.data){
      templateData = cloneTemplateData(_curTpl.data);
      templateData._formDefaults = currentFormItem();
      await saveTemplate();
      VIEWS.forEach(function(v){ viewData[v] = Object.assign(defaultState(), _curTpl.data[v] || {}); });
      currentView = "depan";
      try{ loadViewState(); }catch(e){}
    }
    editorOpen = false;
    multiMode = false;
    renderCarTplSelect(); renderCarTplList(); renderCarDraftList();
    updateTemplateUI();
    multiRender();
    setTab("bulk");
    showToast(_savedTotal + " template mobil terkunci \u2713 Pilih mobil di Bulk.");
  }

  /* ===== EVENTS: Template Mobil ===== */
  (function bindCarTplEvents(){
    const sel = $("carTemplateSelect");
    if(sel) sel.addEventListener("change", async () => {
      const id = sel.value;
      if(!id || id === "__vault_snapshot__") { renderCarTplSelect(); return; }
      if(id === bulkCarTplId && !vaultSnapshotMeta()) return;
      if(carTplBusy) { renderCarTplSelect(); return; }
      carTplBusy = true;
      try{ await applyBulkCarTpl(id); }catch(e){ renderCarTplSelect(); }
      carTplBusy = false;
    });
    const _pkBtn = $("bulkCarPickerBtn");
    if(_pkBtn) _pkBtn.addEventListener("click", () => { openCatalogModal("picker", "bulk"); });
    const closeBtn = $("closeCarTplBtn");
    if(closeBtn) closeBtn.addEventListener("click", () => closeSheet("carTplModal"));
    const saveCur = $("btnSaveCurrentCarTpl");
    if(saveCur) saveCur.addEventListener("click", async () => {
      if(!templateData || !VIEWS.some(function(v){ return templateData[v] && templateData[v].img; })) return showToast("Belum ada template aktif untuk disimpan", true);
      const nm = String($("carTplNameInput").value || "").trim();
      // Jika user ganti nama di input dan entry aktif ada, hormati nama baru itu (tolak kalau duplikat).
      const ex = carTemplates.find(function(t){ return t.id === activeCarTplId; });
      if(ex && ex.catalogMeta && ex.catalogMeta.catalogId && nm && nm !== ex.name) return showToast("Nama mobil katalog terkunci. Ganti nama di showroom.", true);
      if(ex && nm && nm !== ex.name){
        if(carTemplates.some(function(t){ return t.id !== ex.id && String(t.name||"").trim().toLowerCase() === nm.toLowerCase(); })) return showToast("Nama sudah dipakai template lain", true);
        ex.name = nm;
      }
      const saved = await upsertCurrentAsCarTpl(nm || undefined);
      if(saved) showToast('Template mobil "' + saved.name + '" tersimpan ✓');
    });
    const listEl = $("carTplList");
    if(listEl) listEl.addEventListener("click", async (e) => {
      const btn = e.target.closest("button[data-car-act]");
      if(!btn){
        const _item = e.target.closest(".car-tpl-item[data-car-id]");
        if(_item){ closeSheet("carTplModal"); await applyBulkCarTpl(_item.dataset.carId); }
        return;
      }
      const id = btn.dataset.id;
      const act = btn.dataset.carAct;
      const tpl = carTemplates.find(function(t){ return t.id === id; });
      if(!tpl) return;
      if(act === "use"){
        closeSheet("carTplModal");
        await applyBulkCarTpl(id);
        setTab("bulk");
      } else if(act === "rename"){
        const next = window.prompt("Ganti nama template mobil:", tpl.name || "");
        if(next === null) return;
        const clean = String(next).trim();
        if(!clean) return showToast("Nama tidak boleh kosong", true);
        if(carTemplates.some(function(t){ return t.id !== id && String(t.name||"").trim().toLowerCase() === clean.toLowerCase(); })) return showToast("Nama sudah dipakai template lain", true);
        tpl.name = clean;
        tpl.updatedAt = Date.now();
        if(await saveCarTemplates()){ renderCarTplSelect(); renderCarTplList(); showToast("Nama diubah ✓"); }
      } else if(act === "del"){
        closeSheet("carTplModal");
        await deleteCarTemplateById(id);
      }
    });
  })();
  /* ===== EVENTS: Batch Import + Draf ===== */
  (function bindBatchDraftEvents(){
    const splitBtn = $("btnBatchSplit");
    if(splitBtn) splitBtn.addEventListener("click", async () => {
      closeSheet("batchImportModal");
      const n = await createDraftsFromPending();
      if(n){
        showToast(n + " draf mobil dibuat \u2713 Buka Draf untuk kalibrasi satu-satu");
        renderCarDraftList();
        openSheet("carDraftModal");
      }
    });
    const singleBtn = $("btnBatchSingle");
    if(singleBtn) singleBtn.addEventListener("click", async () => {
      closeSheet("batchImportModal");
      const first4 = pendingBatchPhotos.slice(0, 4);
      pendingBatchPhotos = [];
      const n = await applyPhotosToCurrentCar(first4);
      showToast(n > 0 ? n + " foto berhasil diimport!" : "Gagal mengimport foto", n === 0);
    });
    const cancelBtn = $("btnBatchCancel");
    if(cancelBtn) cancelBtn.addEventListener("click", () => {
      pendingBatchPhotos = [];
      closeSheet("batchImportModal");
    });
    const openDraftBtn = $("btnOpenCarDrafts");
    if(openDraftBtn) openDraftBtn.addEventListener("click", () => {
      renderCarDraftList();
      openSheet("carDraftModal");
    });
    const closeDraftBtn = $("closeCarDraftBtn");
    if(closeDraftBtn) closeDraftBtn.addEventListener("click", () => closeSheet("carDraftModal"));
    const draftList = $("carDraftList");
    if(draftList) draftList.addEventListener("click", async (e) => {
      const btn = e.target.closest("button[data-draft-act]");
      if(!btn) return;
      const id = btn.dataset.id;
      const act = btn.dataset.draftAct;
      if(act === "load"){
        closeSheet("carDraftModal");
        await applyCarDraft(id);
      } else if(act === "del"){
        const d = carDrafts.find(function(x){ return x.id === id; });
        if(!d) return;
        const ok = await askConfirm("Hapus Draf?", 'Draf "' + d.name + '" akan dihapus. Template Mobil & Vault tidak ikut terhapus.', "Hapus Draf");
        if(!ok) return;
        carDrafts = carDrafts.filter(function(x){ return x.id !== id; });
        if(activeDraftId === id) activeDraftId = "";
        if(await saveCarDrafts()){ renderCarDraftList(); showToast("Draf dihapus \u2713"); }
      }
    });
  })();
  /* ===== EVENTS: Multi-Mobil ===== */
  (function bindMultiEvents(){
    const loadAllBtn = $("btnLoadAllDrafts");
    if(loadAllBtn) loadAllBtn.addEventListener("click", async () => {
      if(!carDrafts.length) return showToast("Belum ada draf", true);
      closeSheet("carDraftModal");
      const cars = carDrafts.map(function(d){ return { id: d.id, draftId: d.id, name: d.name, photos: (d.photos || []).slice() }; });
      await enterMultiMode(cars);
    });
    const splitLoadAllBtn = $("btnBatchSplitAndLoadAll");
    if(splitLoadAllBtn) splitLoadAllBtn.addEventListener("click", async () => {
      closeSheet("batchImportModal");
      const n = await createDraftsFromPending();
      if(!n) return;
      const cars = carDrafts.slice(-n).map(function(d){ return { id: d.id, draftId: d.id, name: d.name, photos: (d.photos || []).slice() }; });
      await enterMultiMode(cars, {skipConfirm:true});
    });
    const switcher = $("multiSwitcher");
    if(switcher) switcher.addEventListener("click", async (e) => {
      const del = e.target.closest("[data-multi-del]");
      if(del){ e.stopPropagation(); var _di=parseInt(del.dataset.multiDel,10); if(!isNaN(_di) && multiCars[_di]){ multiCars.splice(_di, 1); if(!multiCars.length){ multiMode = false; multiIndex = 0; multiRender(); updateTemplateUI(); return; } if(_di <= multiIndex) multiIndex = Math.max(0, multiIndex - 1); var _c = multiCars[multiIndex]; VIEWS.forEach(function(v){ viewData[v] = Object.assign(defaultState(), (_c.data && _c.data[v]) || {}); }); currentView = "depan"; try{ loadViewState(); }catch(e){} multiRender(); } return; }
      const btn = e.target.closest("button[data-multi-idx]");
      if(!btn) return;
      const idx = parseInt(btn.dataset.multiIdx, 10);
      if(isNaN(idx) || idx === multiIndex) return;
      multiLoadIndex(idx);
    });
    const prevBtn = $("btnMultiPrev");
    if(prevBtn) prevBtn.addEventListener("click", () => { if(multiIndex > 0) multiLoadIndex(multiIndex - 1); });
    const nextBtn = $("btnMultiNext");
    if(nextBtn) nextBtn.addEventListener("click", () => { if(multiIndex < multiCars.length - 1) multiLoadIndex(multiIndex + 1); });
    const saveAllBtn = $("btnMultiSaveAll");
    if(saveAllBtn) saveAllBtn.addEventListener("click", async () => { await saveAllMultiTemplates(); });
  })();
  async function initApp() {
    const storedStart = await lsGet("platBulkStartNum", 1);
    bulkStartNumber = parseInt(storedStart, 10);
    if (isNaN(bulkStartNumber)) bulkStartNumber = 1;
    activeVaultIndex = parseInt(await lsGet("platActiveVaultIndex", -1), 10);
    if (isNaN(activeVaultIndex)) activeVaultIndex = -1;
    historyBatches = await loadHistoryBatches();
    await loadBulkData();
    try { await restoreTransient(); } catch (e) {}
    try{ await initCarTemplates(); }catch(e){}
    try{ await loadCarDrafts(); }catch(e){}
    try{ renderCarDraftList(); }catch(e){}
    

    renderSwatches();
    loadViewState();
    const curDef = presetColorDef(plateColorName);
    if (curDef) { presetColor = curDef.name; applyPresetValues(getActivePreset(curDef.name), { save: false }); }
    presetReady = true;
    renderPresetUI();
    updateTemplateUI();
    renderHistory();
    refreshBulkTipeLine();
    preloadTrimmedAssets();
    fitHero();
    if (document.fonts && document.fonts.load) {
      Promise.all([
        document.fonts.load('700 16px "Plus Jakarta Sans"'),
        document.fonts.load('700 16px "Space Grotesk"'),
        document.fonts.load('400 16px "Plus Jakarta Sans"')
      ]).catch(() => {}).then(() => { applyPlate(); try { if (typeof renderPresetPreview === "function") renderPresetPreview(); } catch (e) {} });
    }
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { applyPlate(); try { if (typeof renderPresetPreview === "function") renderPresetPreview(); } catch (e) {} });
    /* Font plat (FE-Schrift / PlatNomor) yang dipakai mengukur lebar teks.
       Sebelumnya hanya font UI yang ditunggu, jadi preview pertama diukur
       pakai font fallback (lebih sempit) — pas font plat datang, teks jadi
       lebih lebar dan B / ROQ meluber keluar bingkai sampai user geser slider.
       Muat font plat lebih awal, lalu ukur ulang begitu sudah siap. */
    try { ensureFont().then(() => { try { applyPlate(); } catch (e) {} try { if (typeof renderPresetPreview === "function") renderPresetPreview(); } catch (e) {} }); } catch (e) {}
  }
  initApp().then(async () => {
    /* Showroom adalah beranda. Tab terakhir tidak dipulihkan supaya alur
       selalu mulai dari katalog, kecuali ada kiriman mobil ke Bulk. */
    try { await setTab("showroom"); } catch (e) {}
    try{ catalogHandlePendingSend(); }catch(e){}
    setTimeout(() => { try { openUpdateInfo(true); } catch (e) {} }, 600);
  });
  if ("serviceWorker" in navigator && !window.AndroidBridge) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("./sw.js?v=510").catch(() => {});
    });
  } else if ("serviceWorker" in navigator && window.AndroidBridge) {
    navigator.serviceWorker.getRegistrations().then((regs) => { for (var r of regs) r.unregister(); }).catch(() => {});
    if (window.caches) caches.keys().then((keys) => { for (var k of keys) caches.delete(k); }).catch(() => {});
  }
  $("bulkSearch").addEventListener("input", (e) => {
    const start = e.target.selectionStart, end = e.target.selectionEnd;
    e.target.value = e.target.value.toUpperCase();
    try { e.target.setSelectionRange(start, end); } catch (err) {}
    bulkQ = normQ(e.target.value);
    renderBulk();
  });
  $("closeHistoryPreviewBtn").addEventListener("click", () => closeSheet("historyPreviewModal"));
  $("renameCancelBtn").addEventListener("click", () => closeSheet("renameModal"));
  $("renameSaveBtn").addEventListener("click", async () => {
    const newName = $("renameInput").value.trim();
    if (!newName) return showToast("Nama tidak boleh kosong", true);
    if (renameIndex >= 0) {
      historyBatches[renameIndex].name = newName;
      historyBatches[renameIndex].nameCustom = true;
      await saveHistoryBatches();
      renderHistory();
      closeSheet("renameModal");
      showToast("Nama antrean diperbarui ✓");
    }
  });
  $("renameInput").addEventListener("keydown", (e) => {
    if (e.key === "Enter") { e.preventDefault(); $("renameSaveBtn").click(); }
  });
  $("btnSaveHistoryBulk").addEventListener("click", async () => {
    if (!bulkItems.length) return showToast("Antrean masih kosong", true);
    if (!historyBatches) historyBatches = [];
    if (activeVaultIndex >= 0 && historyBatches[activeVaultIndex]) {
      const _targetName = historyBatches[activeVaultIndex].name || ("Antrean #" + (historyBatches.length - activeVaultIndex));
      // Konfirmasi ganda dihapus, sisa 1 konfirmasi di bawah.
      const targetName = historyBatches[activeVaultIndex].name || ("Antrean #" + (historyBatches.length - activeVaultIndex));
      const update = await askConfirm("Update Vault?", 'Bulk ini dari vault "' + targetName + '". Ya = timpa vault itu. Batal = simpan sebagai vault BARU.', "Ya, Timpa Vault Ini");
      if (update === undefined) return;
      if (update) {
        const prevBatches = JSON.parse(JSON.stringify(historyBatches));
        const prevIndex = activeVaultIndex;
        const _vaultMeta = bulkVaultMetaForSave();
        historyBatches[activeVaultIndex].plates = JSON.parse(JSON.stringify(bulkItems));
        historyBatches[activeVaultIndex].template = cloneTemplateData(bulkTemplateData() || templateData);
        historyBatches[activeVaultIndex].carTplId = _vaultMeta.carTplId;
        historyBatches[activeVaultIndex].catalogId = _vaultMeta.catalogId;
        historyBatches[activeVaultIndex].carName = _vaultMeta.carName;
        historyBatches[activeVaultIndex].date = new Date().toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });
        historyBatches[activeVaultIndex].startNumber = bulkStartNumber;
        if (!historyBatches[activeVaultIndex].nameCustom) historyBatches[activeVaultIndex].name = aiVaultNameForPlates(bulkItems) || "";
        if (await saveHistoryBatches()) { renderHistory(); showToast("Vault diperbarui ✓"); }
        else { historyBatches = prevBatches; activeVaultIndex = prevIndex; renderHistory(); }
        return;
      }
    }
    const _vaultMeta = bulkVaultMetaForSave();
    const newBatch = {
      id: Date.now().toString(),
      name: getDefaultBatchName() || undefined,
      date: new Date().toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" }),
      plates: JSON.parse(JSON.stringify(bulkItems)),
      template: cloneTemplateData(bulkTemplateData() || templateData),
      carTplId: _vaultMeta.carTplId,
      catalogId: _vaultMeta.catalogId,
      carName: _vaultMeta.carName,
      startNumber: bulkStartNumber
    };
    historyBatches.unshift(newBatch);
    activeVaultIndex = 0;
    await lsSet("platActiveVaultIndex", activeVaultIndex);
    if (await saveHistoryBatches()) { renderHistory(); showToast(bulkItems.length + " nopol disimpan ke Vault ✓"); }
    else { historyBatches.shift(); activeVaultIndex = -1; renderHistory(); }
  });
  $("btnForceUpdate").addEventListener("click", async () => {
    if (!await askConfirm("Force Update?", "Aplikasi akan memuat ulang dan mengambil versi terbaru.", "Update")) return;
    try {
      if ("serviceWorker" in navigator) {
        const regs = await navigator.serviceWorker.getRegistrations();
        for (let reg of regs) await reg.unregister();
      }
      if (window.caches) {
        const keys = await caches.keys();
        for (let key of keys) await caches.delete(key);
      }
    } catch (e) {}
    location.reload();
  });
  let updateInfoData = null;
  let updateInfoPromise = null;
  function loadUpdateInfo() {
    if (updateInfoData) return Promise.resolve(updateInfoData);
    if (!updateInfoPromise) {
      updateInfoPromise = fetch("./info-update.json?t=" + Date.now(), { cache: "no-store" })
        .then(r => { if (!r.ok) throw new Error("info-update.json tidak ditemukan"); return r.json(); })
        .then(data => { updateInfoData = data; window.__updateInfoVersion = data.version || ""; return data; })
        .finally(() => { updateInfoPromise = null; });
    }
    return updateInfoPromise;
  }
  function renderUpdateInfo(data) {
    $("updateInfoTitle").textContent = data.title || "Update Nopol Studio";
    $("updateInfoNote").textContent = data.note || "";
    $("updateInfoBody").innerHTML = (data.sections || []).map(sec => {
      const title = sec.title ? `<h3>${esc(sec.title)}</h3>` : "";
      if (sec.type === "code") return title + `<pre>${esc(sec.code || "")}</pre>`;
      const items = sec.items || [];
      if (sec.type === "paragraphs") return title + items.map(x => `<p>${esc(x)}</p>`).join("");
      const tag = sec.type === "steps" ? "ol" : "ul";
      return title + `<${tag}>` + items.map(x => typeof x === "string"
        ? `<li>${esc(x)}</li>`
        : `<li><b>${esc(x.label || "")}</b>${x.label ? ": " : ""}${esc(x.text || "")}</li>`).join("") + `</${tag}>`;
    }).join("");
  }
  async function openUpdateInfo(fromAuto = false) {
    if (!fromAuto) {
      $("updateInfoBody").innerHTML = "<p>Memuat info update...</p>";
      openSheet("updateInfoModal");
    }
    try {
      const data = await loadUpdateInfo();
      if (fromAuto) {
        let seen = "";
        try { seen = localStorage.getItem("platUpdateInfoSeen") || ""; } catch (e) {}
        if (!data.version || seen === data.version || document.querySelector(".sheet.open")) return;
      }
      renderUpdateInfo(data);
      if (fromAuto) openSheet("updateInfoModal");
    } catch (e) {
      if (!fromAuto) $("updateInfoBody").innerHTML = "<p>Info update belum bisa dimuat. Cek koneksi lalu coba lagi.</p>";
    }
  }
  $("btnUpdateInfo").addEventListener("click", () => openUpdateInfo(false));
  $("closeUpdateInfoBtn").addEventListener("click", () => closeSheet("updateInfoModal"));
  $("closeUpdateInfoBottomBtn").addEventListener("click", () => closeSheet("updateInfoModal"));
  $("btnFeedback").addEventListener("click", () => {
    $("feedbackArea").value = "";
    openSheet("feedbackModal");
    setTimeout(() => $("feedbackArea").focus(), 80);
  });
  $("closeFeedbackBtn").addEventListener("click", () => closeSheet("feedbackModal"));
  $("sendFeedbackBtn").addEventListener("click", () => {
    const text = $("feedbackArea").value.trim();
    if (!text) return showToast("Tulis masukan dulu", true);
    window.location.href = `mailto:ravi.project170845@gmail.com?subject=${encodeURIComponent("Feedback Aplikasi Plat Nomor")}&body=${encodeURIComponent(text)}`;
    closeSheet("feedbackModal");
    showToast("Membuka aplikasi email...");
  });
  const ACCENT_COLORS = {
    amber:   { s: "#f5a300", d: "#fbbf24", i: "#1a1300" },
    emerald: { s: "#10b981", d: "#34d399" },
    blue:    { s: "#2f5bea", d: "#7c9bff" },
    orange:  { s: "#e8590c", d: "#fb923c" },
    pink:    { s: "#d6336c", d: "#f472b6" },
    purple:  { s: "#7048e8", d: "#a78bfa" },
    cyan:    { s: "#0e8fb0", d: "#22d3ee" }
  };
  const hexRgb = h => { const n = parseInt(h.slice(1), 16); return (n >> 16 & 255) + "," + (n >> 8 & 255) + "," + (n & 255); };
  function applyAccentColor(name) {
    const c = ACCENT_COLORS[name] || ACCENT_COLORS.orange;
    const L = "--ac:" + c.s + ";--ac-rgb:" + hexRgb(c.s) + ";--ac-ink:" + (c.i || "#ffffff") + ";";
    const D = "--ac:" + c.d + ";--ac-rgb:" + hexRgb(c.d) + ";--ac-ink:" + (c.i || "#04121a") + ";";
    let css = ":root{" + L + "}@media (prefers-color-scheme:dark){:root:not([data-theme=light]){" + D + "}}:root[data-theme=dark]{" + D + "}";
    let styleEl = document.getElementById("accentStyle");
    if (!styleEl) { styleEl = document.createElement("style"); styleEl.id = "accentStyle"; document.head.appendChild(styleEl); }
    styleEl.textContent = css;
    document.querySelectorAll("#accentColors .sw").forEach(b => b.classList.toggle("on", b.dataset.accent === name));
    try { localStorage.setItem("platAccent", name); } catch (e) {}
  }
  document.querySelectorAll("#accentColors .sw").forEach(b => b.addEventListener("click", () => applyAccentColor(b.dataset.accent)));
  let savedAccent = "orange";
  try { savedAccent = localStorage.getItem("platAccent") || "orange"; } catch (e) {}
  applyAccentColor(savedAccent);
  const darkMQ = window.matchMedia ? window.matchMedia("(prefers-color-scheme: dark)") : null;
  let themeMode = "auto";
  function isDarkNow() { return themeMode === "dark" || (themeMode === "auto" && !!(darkMQ && darkMQ.matches)); }
  function applyTheme(mode) {
    themeMode = (mode === "light" || mode === "dark") ? mode : "auto";
    const root = document.documentElement;
    if (themeMode === "auto") root.removeAttribute("data-theme"); else root.setAttribute("data-theme", themeMode);
    try { localStorage.setItem("platTheme", themeMode); } catch (e) {}
    document.querySelectorAll("#themeSeg button").forEach(b => b.classList.toggle("on", b.dataset.mode === themeMode));
    document.querySelectorAll('meta[name="theme-color"]').forEach(m => m.setAttribute("content", isDarkNow() ? "#0b0d12" : "#e9ecf1"));
  }
  document.querySelectorAll("#themeSeg button").forEach(b => b.addEventListener("click", () => applyTheme(b.dataset.mode)));
  if (darkMQ && darkMQ.addEventListener) darkMQ.addEventListener("change", () => { if (themeMode === "auto") applyTheme("auto"); });
  let savedTheme = "auto";
  try { savedTheme = localStorage.getItem("platTheme") || "auto"; } catch (e) {}
  applyTheme(savedTheme);

  /* ===== FITUR BARU v6 ===== */
  function renderBulk() {
    renderBulkCore();
    try {
      const host = $("bulkChips"); if (!host) return;
      const c = {}, cMobil = {};
      bulkItems.forEach(it => { const n = it.warnaName || nameFor(it.warna); (c[n] = c[n] || { n: 0, hex: it.warna }).n++; const wm = warnaMobilOf(it) || "-"; (cMobil[wm] = cMobil[wm] || { n: 0, hex: warnaMobilBg(wm) }).n++; });
      host.innerHTML = Object.keys(c).sort((a,b) => c[b].n - c[a].n).map(k => '<span class="cchip"><i style="background:' + esc(c[k].hex) + '"></i><span style="font-size:9px;font-weight:800;letter-spacing:.06em;opacity:.65">PLAT</span> ' + esc(k) + ' ' + c[k].n + '</span>').join("") + Object.keys(cMobil).sort((a,b) => cMobil[b].n - cMobil[a].n).map(k => '<span class="cchip"><i style="background:' + esc(cMobil[k].hex) + '"></i><span style="font-size:9px;font-weight:800;letter-spacing:.06em;opacity:.65">MOBIL</span> ' + esc(k) + ' ' + cMobil[k].n + '</span>').join("");
    } catch (e) {}
    try {
      const body = $("bulkInfoBody"); if (!body) return;
      const colors = {}, tipes = {}, warnaMobils = {};
      bulkItems.forEach(it => {
        const n = it.warnaName || nameFor(it.warna);
        (colors[n] = colors[n] || { n: 0, hex: it.warna }).n++;
        const t = (typeof csvTipeForItem === "function" ? csvTipeForItem(it) : "") || "-";
        tipes[t] = (tipes[t] || 0) + 1;
        const wm = warnaMobilOf(it) || "-";
        warnaMobils[wm] = (warnaMobils[wm] || 0) + 1;
      });
      let html = "<b style='display:block;margin-bottom:6px'>Warna Plat</b>";
      html += Object.keys(colors).map(k => '<div style="display:flex;align-items:center;gap:8px;margin-bottom:4px"><i style="width:14px;height:14px;border-radius:50%;background:' + esc(colors[k].hex) + ';border:1px solid rgba(0,0,0,.2);flex-shrink:0"></i><span>' + esc(k) + ' <b>' + colors[k].n + '</b></span></div>').join("");
      html += "<b style='display:block;margin:14px 0 6px'>Warna Mobil</b>";
      const wmKeys = Object.keys(warnaMobils).sort((a,b) => warnaMobils[b] - warnaMobils[a]);
      html += wmKeys.map(k => '<div style="display:flex;align-items:center;gap:8px;margin-bottom:4px"><i style="width:14px;height:14px;border-radius:50%;background:' + warnaMobilBg(k) + ';border:1px solid rgba(0,0,0,.2);flex-shrink:0"></i><span>' + esc(k) + ' <b>' + warnaMobils[k] + '</b></span></div>').join("");
      html += "<b style='display:block;margin:14px 0 6px'>Tipe Mobil (dari CSV)</b>";
      const tipeKeys = Object.keys(tipes).sort((a,b) => tipes[b] - tipes[a]);
      html += tipeKeys.map(k => '<div style="display:flex;justify-content:space-between;gap:12px;margin-bottom:3px"><span>' + esc(k) + '</span><b>' + tipes[k] + '</b></div>').join("") || "<div style='color:var(--text-3)'>Tidak ada data tipe</div>";
      body.innerHTML = html;
    } catch (e) {}
  }
  $("btnBulkInfo") && $("btnBulkInfo").addEventListener("click", () => openSheet("bulkInfoModal"));
  $("closeBulkInfoBtn") && $("closeBulkInfoBtn").addEventListener("click", () => closeSheet("bulkInfoModal"));



  $("btnSortBulk").addEventListener("click", async () => {
    if (bulkItems.length < 2) return showToast("Belum cukup nopol untuk diurutkan", true);
    const backup = bulkItems.slice();
    const editItem = editIndex >= 0 ? bulkItems[editIndex] : null;
    const previewItem = bulkPreviewIndex >= 0 ? bulkItems[bulkPreviewIndex] : null;
    bulkItems.sort((a, b) => String(a.nomor).localeCompare(String(b.nomor), "id", { numeric: true, sensitivity: "base" }));
    editIndex = editItem ? bulkItems.indexOf(editItem) : -1;
    bulkPreviewIndex = previewItem ? bulkItems.indexOf(previewItem) : -1;
    await saveBulkData(); renderBulk();
    showToast("Antrean diurutkan A–Z ✓", false, { label: "Urungkan", fn: async () => { bulkItems = backup; editIndex = editItem ? bulkItems.indexOf(editItem) : -1; bulkPreviewIndex = previewItem ? bulkItems.indexOf(previewItem) : -1; await saveBulkData(); renderBulk(); showToast("Urutan dikembalikan ✓"); } });
  });
  $("btnCopyList").addEventListener("click", async () => {
    if (!bulkItems.length) return showToast("Antrean kosong", true);
    const text = bulkItems.map(it => [it.nomor, it.bulan || "", it.tahun || "", it.warnaName && it.warnaName !== "Kustom" ? it.warnaName : it.warna].join(", ")).join("\n");
    try { await navigator.clipboard.writeText(text); }
    catch (e) { const t = document.createElement("textarea"); t.value = text; document.body.appendChild(t); t.select(); try { document.execCommand("copy"); } catch (e2) {} t.remove(); }
    showToast(bulkItems.length + " nopol disalin (siap ditempel) ✓");
  });


  window.addEventListener("offline", () => showToast("Offline — editor tetap jalan, AI butuh internet", true));
  window.addEventListener("online", () => showToast("Kembali online ✓"));
  /* Terima kiriman CSV -> Bulk secara real-time (CSV post ke BroadcastChannel 'nopol_bulk_sync').
     Isinya tidak dipakai langsung; consumePendingBulkImport baca dari localStorage
     (kunci sekali pakai) supaya tidak dobel dengan setTab("bulk"). */
  try {
    if (typeof BroadcastChannel !== 'undefined') {
      var _bulkBC = new BroadcastChannel('nopol_bulk_sync');
      _bulkBC.onmessage = function(ev) {
        try { if (ev && ev.data && ev.data.type === 'BULK_IMPORT') { consumePendingBulkImport(); } } catch (e) {}
      };
    }
  } catch (e) {}
})();

/* ===== SCRIPT TAMBAHAN (dulu <script> kedua, tanpa perubahan logika) ===== */
(function(){
  function $(i){return document.getElementById(i);}
  var bl=$("bulkList"), hl=$("historyPreviewGrid");
  function reveal(l,it){var sc=l.closest(".vd-main")||l,r=it.getBoundingClientRect(),c=sc.getBoundingClientRect();if(r.top<c.top)sc.scrollTop-=(c.top-r.top)+6;else if(r.bottom>c.bottom)sc.scrollTop+=(r.bottom-c.bottom)+6;}
  function items(l){return Array.prototype.filter.call(l.querySelectorAll(".q-item"),function(x){return x.querySelector(".plate-mini-wrap");});}
  function mark(l,it){Array.prototype.forEach.call(l.querySelectorAll(".q-item.sel"),function(x){x.classList.remove("sel");});if(it)it.classList.add("sel");}
  [bl,hl].forEach(function(l){l.addEventListener("click",function(e){var m=e.target.closest(".plate-mini-wrap");if(m)mark(l,m.closest(".q-item"));},true);});
  document.addEventListener("keydown",function(e){
    if(e.key!=="ArrowDown"&&e.key!=="ArrowUp")return;
    if(window.innerWidth<980)return;
    var open=document.querySelectorAll(".sheet.open"),vd=$("historyPreviewModal").classList.contains("open"),l;
    if(vd){if(open.length>1)return;l=hl;}
    else{if(open.length||!$("panel-bulk").classList.contains("active")||$("photoLightbox").classList.contains("open"))return;l=bl;}
    var t=e.target;if(t&&/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))return;
    var a=items(l);if(!a.length)return;
    var i=-1;a.forEach(function(x,k){if(x.classList.contains("sel"))i=k;});
    i=e.key==="ArrowDown"?Math.min(a.length-1,i+1):Math.max(0,i<0?0:i-1);
    e.preventDefault();mark(l,a[i]);reveal(l,a[i]);a[i].querySelector(".plate-mini-wrap").click();
  });
  /* proxy tombol hapus (command bar desktop) */
  [["proxyClearBulk","clearBulkBtn"],["proxyDedupeBulk","dedupeBulkBtn"],["proxyUnlockBulk","unlockTemplateBtn"]].forEach(function(p){
    $(p[0]).addEventListener("click",function(){$(p[1]).click();});
  });
  var ub=$("unlockTemplateBtn");function syncU(){$("proxyUnlockBulk").hidden=ub.hidden;}syncU();
  new MutationObserver(syncU).observe(ub,{attributes:true,attributeFilter:["hidden"]});
  /* aksi detail vault */
  function vAct(sel,close){return function(){var b=document.querySelector('#list '+sel+'[data-idx="'+window._vdIdx+'"]');if(b){if(close)$("closeHistoryPreviewBtn").click();b.click();}};}
  $("vdExportBtn").addEventListener("click",vAct('[data-act=export_batch]',false));
  $("vdLoadBtn").addEventListener("click",vAct('[data-act=load_batch]',true));
  /* tinggi gambar kanvas mengikuti stage (desktop pas satu layar) */
  var st=$("stage");
  function fit(){
    if(window.innerWidth<980){document.documentElement.style.removeProperty("--stage-h");return;}
    var h=st.clientHeight-34; if(h>120)document.documentElement.style.setProperty("--stage-h",h+"px");
  }
  if(window.ResizeObserver)new ResizeObserver(fit).observe(st);
  window.addEventListener("resize",fit);fit();
  /* anti macet scroll: kontainer non-scroll tidak boleh bergeser (fokus/scrollIntoView) */
  var ws=document.querySelector(".workspace");
  function guard(){
    if(window.innerWidth<980)return;
    [document.scrollingElement,document.body,ws].forEach(function(e){if(e){if(e.scrollTop)e.scrollTop=0;if(e.scrollLeft)e.scrollLeft=0;}});
    Array.prototype.forEach.call(document.querySelectorAll(".panel,.pz-left,#manualTools,#manualTools>section,#savedListCard,#bulkListCard,.stage,.inspector,.bk-top"),function(e){if(e.scrollTop)e.scrollTop=0;});
  }
  window.addEventListener("scroll",guard,{passive:true});
  [ws].concat(Array.prototype.slice.call(document.querySelectorAll(".panel,.pz-left,#manualTools,#manualTools>section,#savedListCard,#bulkListCard,.stage,.inspector,.bk-top"))).forEach(function(e){e.addEventListener("scroll",guard,{passive:true});});
  /* rail tipe mobil (kolom kiri kanvas) */
  var rl=$("carRailList"),rc=$("carRailCount"),rsig="",rraf=0,lastThumb="";
  function esc(s){return String(s).replace(/[&<>"]/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c];});}
  function pills(id,kind){return Array.prototype.map.call($(id).querySelectorAll(".multi-pill"),function(b,i){var im=b.querySelector("img"),sb=b.querySelector(".multi-pill-sub");return{kind:kind,key:kind==="multi"?b.dataset.multiIdx:b.dataset.carId,on:b.classList.contains("on"),thumb:im?im.getAttribute("src"):"",num:i+1,name:sb?sb.textContent:""};});}
  function buildRail(){
    rraf=0;if(window.innerWidth<1200)return;
    var items=[];
    if(!$("multiBar").hidden&&$("multiSwitcher").children.length)items=pills("multiSwitcher","multi");
    else if(!$("carEditSwitch").hidden)items=pills("carEditList","edit");
    else if(!$("plateControls").hidden){
      var s=$("preview").getAttribute("src");if(s)lastThumb=s;
      var bp=document.querySelector("#stage .brand-pill");
      items=[{kind:"single",key:"0",on:true,thumb:lastThumb,num:1,name:bp&&bp.textContent.trim()?bp.textContent.trim():"Mobil 1"}];
    }else lastThumb="";
    var sig=items.map(function(i){return i.kind+"|"+i.key+"|"+i.on+"|"+i.name+"|"+(i.thumb||"").length;}).join("~");
    if(sig===rsig)return;rsig=sig;rc.textContent=items.length;
    rl.innerHTML=items.map(function(it){return '<div class="rail-card'+(it.on?" on":"")+'" role="button" tabindex="0" data-kind="'+it.kind+'" data-key="'+esc(it.key)+'">'+(it.thumb?'<img src="'+esc(it.thumb)+'" alt="">':'<div class="rail-thumb-empty"><svg class="i"><use href="#i-image"/></svg></div>')+(it.kind==="multi"?'<span class="rail-del" role="button" aria-label="Hapus mobil" data-rail-del="'+esc(it.key)+'">\u00d7</span>':"")+'<div class="rail-meta"><b>Mobil #'+it.num+'</b><span>'+esc(it.name||"")+'</span></div></div>';}).join("");
  }
  function schedRail(){if(!rraf)rraf=requestAnimationFrame(buildRail);}
  rl.addEventListener("click",function(e){
    var dl=e.target.closest("[data-rail-del]");
    if(dl){var x=$("multiSwitcher").querySelector('[data-multi-del="'+dl.dataset.railDel+'"]');if(x)x.click();return;}
    var c=e.target.closest(".rail-card");if(!c)return;
    var b=c.dataset.kind==="multi"?$("multiSwitcher").querySelector('[data-multi-idx="'+c.dataset.key+'"]'):c.dataset.kind==="edit"?$("carEditList").querySelector('[data-car-id="'+c.dataset.key+'"]'):null;
    if(b&&!b.classList.contains("on"))b.click();
  });
  if(window.MutationObserver){
    var mo=new MutationObserver(schedRail);
    mo.observe($("multiSwitcher"),{childList:true,subtree:true});mo.observe($("carEditList"),{childList:true,subtree:true});
    mo.observe($("multiBar"),{attributes:true,attributeFilter:["hidden"]});mo.observe($("carEditSwitch"),{attributes:true,attributeFilter:["hidden"]});
    mo.observe($("plateControls"),{attributes:true,attributeFilter:["hidden"]});
    mo.observe($("stage"),{childList:true,subtree:true,attributes:true,attributeFilter:["src"]});
  }
  window.addEventListener("resize",schedRail);schedRail();
})();

/* ---- 3) CSV (dulu script terakhir) ---- */
csv.init();
