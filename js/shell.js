/* ============================================================
   shell.js — bagian umum yang bukan milik satu menu:
   - spriteHtml   : kumpulan ikon SVG (dipakai <use href="#...">)
   - overlaysHtml : lightbox, toast, overlay tunggu, dan semua sheet/modal
   Dipasang oleh core.js.
   ============================================================ */
export const spriteHtml = `<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false"><defs><symbol id="n-canvas" viewBox="0 0 24 24"><path d="M4 8V6a2 2 0 0 1 2-2h2M16 4h2a2 2 0 0 1 2 2v2M20 16v2a2 2 0 0 1-2 2h-2M8 20H6a2 2 0 0 1-2-2v-2"/><rect x="8" y="9.5" width="8" height="5" rx="1.2"/></symbol><symbol id="n-plate" viewBox="0 0 24 24"><rect x="3" y="7" width="18" height="10" rx="2.5"/><path d="M7 11h4M7 14h2M14 11h3"/></symbol><symbol id="n-tune" viewBox="0 0 24 24"><path d="M4 6h8M18 6h2M4 12h2M12 12h8M4 18h10M20 18h0"/><circle cx="15" cy="6" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="17" cy="18" r="2"/></symbol><symbol id="n-stack" viewBox="0 0 24 24"><path d="m12 4 8 4-8 4-8-4z"/><path d="m4 12 8 4 8-4M4 16l8 4 8-4"/></symbol><symbol id="n-vault" viewBox="0 0 24 24"><rect x="4" y="4" width="16" height="5" rx="1.5"/><path d="M5.5 9v8a2 2 0 0 0 2 2h9a2 2 0 0 0 2-2V9M10 13h4"/></symbol><symbol id="n-gear" viewBox="0 0 24 24"><path d="M12 3.5 19 7.5v9L12 20.5 5 16.5v-9Z"/><circle cx="12" cy="12" r="3.2"/></symbol><symbol id="i-image" viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="9" cy="10" r="1.6"/><path d="m21 16-5-5-8 8"/></symbol><symbol id="i-plate" viewBox="0 0 24 24"><rect x="2" y="6" width="20" height="12" rx="3"/><path d="M6 12h2m3 0h2m3 0h1"/></symbol><symbol id="i-layers" viewBox="0 0 24 24"><path d="m12 3 9 5-9 5-9-5z"/><path d="m3 13 9 5 9-5"/></symbol><symbol id="i-vault" viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="5" rx="1.5"/><path d="M5 9v9a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V9M10 13h4"/></symbol><symbol id="i-sliders" viewBox="0 0 24 24"><path d="M4 7h9m4 0h3M4 17h3m4 0h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/></symbol><symbol id="i-lock" viewBox="0 0 24 24"><rect x="5" y="11" width="14" height="9" rx="2.5"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></symbol><symbol id="i-unlock" viewBox="0 0 24 24"><rect x="5" y="11" width="14" height="9" rx="2.5"/><path d="M8 11V8a4 4 0 0 1 7.5-2"/></symbol><symbol id="i-eye" viewBox="0 0 24 24"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></symbol><symbol id="i-eye-off" viewBox="0 0 24 24"><path d="M3 3l18 18M10.6 6.1A9.5 9.5 0 0 1 12 5c6.5 0 10 7 10 7a17 17 0 0 1-3 3.8M6.5 7.5A16 16 0 0 0 2 12s3.5 7 10 7a9.5 9.5 0 0 0 4-.9M9.9 9.9a3 3 0 0 0 4.2 4.2"/></symbol><symbol id="i-trash" viewBox="0 0 24 24"><path d="M4 7h16M10 11v6m4-6v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3"/></symbol><symbol id="i-pencil" viewBox="0 0 24 24"><path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16z"/><path d="m13.5 6.5 4 4"/></symbol><symbol id="i-plus" viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></symbol><symbol id="i-package" viewBox="0 0 24 24"><path d="M21 8 12 3 3 8v8l9 5 9-5z"/><path d="m3 8 9 5 9-5M12 13v8"/></symbol><symbol id="i-sparkles" viewBox="0 0 24 24"><path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8zM19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8z"/></symbol><symbol id="i-check" viewBox="0 0 24 24"><path d="m4 12.5 5 5L20 6.5"/></symbol><symbol id="i-x" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></symbol><symbol id="i-shuffle" viewBox="0 0 24 24"><path d="M3 7h3c5 0 6 10 11 10h4M3 17h3c1.5 0 2.6-.8 3.5-2M14.5 9C15.4 7.8 16.5 7 18 7h3M18 4l3 3-3 3M18 14l3 3-3 3"/></symbol><symbol id="i-chevron" viewBox="0 0 24 24"><path d="m6 9 6 6 6-6"/></symbol><symbol id="i-upload" viewBox="0 0 24 24"><path d="M12 16V4m0 0L7 9m5-5 5 5M4 16v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3"/></symbol><symbol id="i-replace" viewBox="0 0 24 24"><path d="M4 9a8 8 0 0 1 14-3l2 2M20 15a8 8 0 0 1-14 3l-2-2M20 4v4h-4M4 20v-4h4"/></symbol><symbol id="i-list-plus" viewBox="0 0 24 24"><path d="M4 6h12M4 12h8M4 18h8M17 14v6m-3-3h6"/></symbol><symbol id="i-copy" viewBox="0 0 24 24"><rect x="8" y="8" width="12" height="12" rx="2.5"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/></symbol><symbol id="i-redo" viewBox="0 0 24 24"><path d="M20 5v5h-5"/><path d="M20 10a8 8 0 1 0 1 5"/></symbol><symbol id="i-swap" viewBox="0 0 24 24"><path d="M7 4 3 8l4 4M3 8h14M17 20l4-4-4-4m4 4H7"/></symbol><symbol id="i-search" viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.8-3.8"/></symbol><symbol id="i-sun" viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.4 1.4m11.2 11.2L19 19M19 5l-1.4 1.4M6.4 17.6 5 19"/></symbol><symbol id="i-moon" viewBox="0 0 24 24"><path d="M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5z"/></symbol><symbol id="i-monitor" viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="12" rx="2.5"/><path d="M8 20h8M12 16v4"/></symbol><symbol id="i-csv" viewBox="0 0 24 24"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h4"/></symbol><symbol id="i-up" viewBox="0 0 24 24"><path d="M12 19V5m-6 6 6-6 6 6"/></symbol><symbol id="i-down" viewBox="0 0 24 24"><path d="M12 5v14m6-6-6 6-6-6"/></symbol><symbol id="i-left" viewBox="0 0 24 24"><path d="M19 12H5m6-6-6 6 6 6"/></symbol><symbol id="i-right" viewBox="0 0 24 24"><path d="M5 12h14m-6-6 6 6-6 6"/></symbol><symbol id="i-target" viewBox="0 0 24 24"><circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="2.5"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3"/></symbol><symbol id="i-sort" viewBox="0 0 24 24"><path d="M4 7h10M4 12h7M4 17h4M17 5v14m0 0-3-3m3 3 3-3"/></symbol><symbol id="i-clipboard" viewBox="0 0 24 24"><rect x="5" y="4" width="14" height="17" rx="2.5"/><path d="M9 4h6v3H9zM9 12h6M9 16h4"/></symbol><symbol id="i-info" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 8v.01M12 12v4"/></symbol>
<symbol id="up" viewBox="0 0 24 24"><path d="M12 16V4m0 0-4 4m4-4 4 4M4 16v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2"/></symbol>
<symbol id="dl" viewBox="0 0 24 24"><path d="M12 4v12m0 0 4-4m-4 4-4-4M4 20h16"/></symbol>
<symbol id="cp" viewBox="0 0 24 24"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></symbol>
<symbol id="se" viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></symbol>


<symbol id="li" viewBox="0 0 24 24"><path d="M3 6h18M3 12h18M3 18h18"/></symbol>
<symbol id="gr" viewBox="0 0 24 24"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></symbol>
<symbol id="fi" viewBox="0 0 24 24"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M8 13h8M8 17h5"/></symbol>

<symbol id="rf" viewBox="0 0 24 24"><path d="M21 12a9 9 0 1 1-2.6-6.4M21 3v6h-6"/></symbol>

<symbol id="fl" viewBox="0 0 24 24"><path d="M3 6h18M7 12h10M10 18h4"/></symbol>
<symbol id="x" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></symbol>
<symbol id="cl" viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="17" rx="2.5"/><path d="M8 2v4M16 2v4M3 10h18"/></symbol>
<symbol id="st" viewBox="0 0 24 24"><path d="M4 20V10m8 10V4m8 16v-7"/></symbol>
<symbol id="cg" viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="2.5"/><path d="M9 3v18M3 9h18"/></symbol>
<symbol id="sl" viewBox="0 0 24 24"><path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/></symbol>
<symbol id="ck" viewBox="0 0 24 24"><path d="M5 13l4 4L19 7"/></symbol>
<symbol id="n-showroom" viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18M8 9v11"/></symbol>
</defs></svg>`;

export const overlaysHtml = `<div class="lightbox" id="photoLightbox" hidden>
  <div class="lightbox-top"><b id="lightboxLabel">Preview Foto</b><button type="button" class="icon-act" id="closeLightboxBtn" aria-label="Tutup preview"><svg class="i"><use href="#i-x"/></svg></button></div>
  <img id="lightboxImg" alt="Preview foto fullscreen">

  <p class="lightbox-hint">Ketuk foto untuk tutup</p>
</div>
<div class="toast" id="toast" role="status" aria-live="polite"></div>
<div class="wait-overlay" id="waitOverlay" role="alertdialog" aria-modal="true" aria-labelledby="waitTitle"><div class="wait-card"><div class="spinner" aria-hidden="true"></div><h2 id="waitTitle">Tunggu sebentar</h2><p id="waitText">Mengambil data dari server…</p></div></div>
<div class="save-flash" id="saveFlash"><svg class="i" style="width:14px;height:14px"><use href="#i-check"/></svg> Tersimpan</div>
<div class="sheet" id="previewModal" data-sheet>
  <div class="sheet-panel">
    <div class="sheet-head">
      <h2 id="previewTitle">Preview Hasil</h2>
      <button type="button" id="closePreviewBtn" class="btn btn-muted btn-xs"><svg class="i"><use href="#i-x"/></svg>Tutup</button>
    </div>
    <div id="previewContainer"></div>
  </div>
</div>
<div class="sheet" id="pasteModal" data-sheet>
  <div class="sheet-panel small">
    <div class="sheet-head">
      <h2>Tempel Banyak Nopol</h2>
      <button type="button" id="closePasteBtn" class="icon-act" aria-label="Tutup"><svg class="i"><use href="#i-x"/></svg></button>
    </div>
    <textarea id="pasteArea" class="txt" placeholder="Format :&#10;B3784ECG -> japo &amp; warna mengikuti temp&#10;R4NDY,05.92 -> warna mengikuti temp&#10;S3LVI,11.03,KUNING -> ubah semua konten&#10;&#10;Note :&#10;kalau ingin menambahkan tipe mobil manual&#10;B9999SSS,(tipe mobil),(japo),(warna)" spellcheck="false" autocapitalize="characters"></textarea>
    <!-- pasteTipeLine dihapus: tipe sudah di pilihan mobil Bulk -->
    <div class="btn-pair" style="margin-bottom:10px">
      <button type="button" class="btn btn-muted btn-xs" id="btnImportCsvFile"><svg class="i"><use href="#i-down"/></svg>File CSV / TXT</button>
      <button type="button" class="btn btn-muted btn-xs" id="btnPasteClipboard"><svg class="i"><use href="#i-copy"/></svg>Clipboard</button>
      <input type="file" id="pasteFileInput" accept=".csv, .txt, text/csv, text/plain" hidden>
    </div>
    <div class="count-line" id="pasteCount">0 nopol terdeteksi</div>
    <div id="pasteWarnings" class="paste-warnings"></div>
    <button type="button" class="btn btn-accent btn-full" id="pasteAddBtn"><svg class="i"><use href="#i-plus"/></svg>Tambahkan ke Antrean</button>
  </div>
</div>
<div class="sheet" id="bulkInfoModal" data-sheet>
  <div class="sheet-panel small">
    <div class="sheet-head">
      <h2>Info Antrean</h2>
      <button type="button" id="closeBulkInfoBtn" class="icon-act" aria-label="Tutup"><svg class="i"><use href="#i-x"/></svg></button>
    </div>
    <div id="bulkInfoBody" style="font-size:13.5px;line-height:1.5"></div>
  </div>
</div>
<div class="sheet" id="historyPreviewModal" data-sheet>
  <div class="sheet-panel vd-panel">
    <div class="sheet-head vd-head">
      <div class="grow"><h2 id="historyPreviewTitle">Detail Antrean</h2><span class="vd-meta" id="vdMeta"></span></div>
      <div class="vd-actions">
        <button type="button" class="btn btn-muted btn-xs" id="vdLoadBtn"><svg class="i"><use href="#i-redo"/></svg>Muat ke Bulk</button>
        <button type="button" class="btn btn-accent btn-xs" id="vdExportBtn"><svg class="i"><use href="#i-package"/></svg>Export ZIP</button>
      </div>
      <button type="button" id="closeHistoryPreviewBtn" class="btn btn-muted btn-xs"><svg class="i"><use href="#i-x"/></svg>Tutup</button>
    </div>
    <div class="vd-body">
      <div class="vd-main"><div id="historyPreviewGrid" class="queue-list"></div></div>
      <aside class="vd-side">
        <div class="dock-preview">
          <div class="dock-head"><span class="icon-tile"><svg class="i"><use href="#i-eye"/></svg></span>
            <div class="grow"><b id="vdPreviewTitle">Preview Hasil</b><span>4 sudut • tombol ↑ ↓ pindah plat</span></div>
            <button type="button" class="icon-act" aria-label="Bersihkan preview" onclick="document.getElementById('vdPreviewGrid').innerHTML=''"><svg class="i"><use href="#i-x"/></svg></button></div>
          <div id="vdPreviewGrid"></div>
        </div>
        <div class="thumbs-strip" id="vdTemplateStrip" aria-label="Template mobil vault"></div>
      </aside>
    </div>
  </div>
</div>
<div class="sheet" id="editVaultItemModal" data-sheet>
  <div class="sheet-panel small">
    <div class="sheet-head">
      <h2>Edit Nopol Vault</h2>
      <button type="button" id="closeEditVaultBtn" class="icon-act" aria-label="Tutup"><svg class="i"><use href="#i-x"/></svg></button>
    </div>
    <div class="plate-grid-row" style="grid-template-columns: 1fr 52px 52px;">
      <div class="fld">
        <label for="editVNomor">Nomor</label>
        <input id="editVNomor" class="inp plate-entry" type="text" maxlength="15" autocomplete="off">
      </div>
      <div class="fld">
        <label for="editVBulan">Bulan</label>
        <input id="editVBulan" class="inp" type="text" maxlength="2" inputmode="numeric">
      </div>
      <div class="fld">
        <label for="editVTahun">Tahun</label>
        <input id="editVTahun" class="inp" type="text" maxlength="2" inputmode="numeric">
      </div>
    </div>
    <div class="fld">
      <label for="editVWarna">Warna Plat</label>
      <input type="color" id="editVWarna" style="width:100%;height:44px;padding:4px;border-radius:11px;border:1.5px solid var(--border);background:var(--surface-2);cursor:pointer;">
    </div>
    <div class="fld">
      <label for="editVTipe">Tipe Mobil</label>
      <input id="editVTipe" class="inp" type="text" maxlength="60" placeholder="Contoh: Toyota Avanza (kosong = tanpa tipe)" autocomplete="off">
    </div>
    <div class="btn-pair gap-t">
      <button type="button" class="btn btn-muted" id="editVCancelBtn">Batal</button>
      <button type="button" class="btn btn-accent" id="editVSaveBtn">Simpan Perubahan</button>
    </div>
  </div>
</div>
<div class="sheet" id="renameModal" data-sheet>
  <div class="sheet-panel small">
    <div class="sheet-head"><h2>Ubah Nama Antrean</h2></div>
    <div class="fld">
      <label for="renameInput">Nama Antrean</label>
      <input type="text" id="renameInput" class="inp" placeholder="Masukkan nama antrean..." maxlength="50" autocomplete="off">
    </div>
    <div class="btn-pair gap-t">
      <button type="button" class="btn btn-muted" id="renameCancelBtn">Batal</button>
      <button type="button" class="btn btn-accent" id="renameSaveBtn">Simpan</button>
    </div>
  </div>
</div>
<div class="sheet" id="feedbackModal" data-sheet>
  <div class="sheet-panel small">
    <div class="sheet-head">
      <h2>Kirim Masukan</h2>
      <button type="button" id="closeFeedbackBtn" class="icon-act" aria-label="Tutup"><svg class="i"><use href="#i-x"/></svg></button>
    </div>
    <p class="sheet-text" style="margin-bottom:12px">Laporkan bug atau kirim saran pengembangan aplikasi.</p>
    <div class="fld">
      <textarea id="feedbackArea" class="txt" placeholder="Tuliskan masukan atau kendala yang dialami..." style="min-height:110px"></textarea>
    </div>
    <button type="button" class="btn btn-accent btn-full" id="sendFeedbackBtn"><svg class="i"><use href="#i-upload"/></svg>Kirim via Email</button>
  </div>
</div>
<div class="sheet" id="updateInfoModal" data-sheet>
  <div class="sheet-panel update-panel">
    <div class="sheet-head">
      <h2 id="updateInfoTitle">Update Nopol Studio</h2>
      <button type="button" id="closeUpdateInfoBtn" class="btn btn-muted btn-xs"><svg class="i"><use href="#i-x"/></svg>Tutup</button>
    </div>
    <p class="sheet-text" id="updateInfoNote"></p>
    <div class="update-notes" id="updateInfoBody"><p>Memuat info update...</p></div>
    <div class="update-close-bar">
      <button type="button" class="btn btn-accent" id="closeUpdateInfoBottomBtn">Tutup</button>
    </div>
  </div>
</div>
<div class="sheet" id="exportOptionsModal" data-sheet>
  <div class="sheet-panel small">
    <div class="sheet-head"><h2>Opsi Export ZIP</h2><button type="button" id="closeExportOptionsBtn" class="icon-act" aria-label="Tutup"><svg class="i"><use href="#i-x"/></svg></button></div>
    <div class="fld">
      <span class="fld-lbl">Kualitas Kompresi JPEG</span>
      <div class="tabs-seg seg3" id="exportQualitySeg">
        <button type="button" data-q="0.75">Hemat</button>
        <button type="button" data-q="0.9" class="on">Standar</button>
        <button type="button" data-q="0.98">Maksimal</button>
      </div>
    </div>
    <div class="fld" style="background:var(--surface-2);border:1px solid var(--border);padding:12px;border-radius:11px;margin-top:12px">
      <div style="display:flex;justify-content:space-between;margin-bottom:6px;font-size:13px;font-weight:600"><span>Total Gambar:</span><span id="expTotalImgs">0</span></div>
      <div style="display:flex;justify-content:space-between;margin-bottom:6px;font-size:13px;font-weight:600"><span>Perkiraan Ukuran:</span><span id="expTotalSize">0 MB</span></div>
      <div style="display:flex;justify-content:space-between;font-size:13px;font-weight:600"><span>Estimasi Waktu:</span><span id="expTotalTime">0 detik</span></div>
    </div>
    <button type="button" class="btn btn-accent btn-full gap-t" id="startExportBtn">Mulai Export ZIP</button>
  </div>
</div>
<div id="exportOverlay" hidden style="position:fixed;inset:0;z-index:150;background:rgba(6,9,16,.88);display:flex;flex-direction:column;align-items:center;justify-content:center;color:#fff;padding:24px;text-align:center">
  <h2 style="font-family:var(--font-display);font-size:22px;margin-bottom:8px">Merender & Mengemas ZIP...</h2>
  <p id="expOverlayCount" style="font-size:15px;margin-bottom:18px;color:#cbd5e1">0 / 0 Gambar</p>
  <div style="width:100%;max-width:300px;height:10px;background:rgba(255,255,255,.18);border-radius:10px;overflow:hidden;margin-bottom:10px">
    <div id="expOverlayBar" style="height:100%;width:0%;background:var(--ac);transition:width .15s"></div>
  </div>
  <div id="expOverlayPct" style="font-family:var(--font-display);font-size:24px;font-weight:700">0%</div>
</div>
<div class="sheet" id="swapSheet" data-sheet>
  <div class="sheet-panel small">
    <div class="sheet-head">
      <h2>Tukar Posisi Sudut</h2>
      <button type="button" id="closeSwapBtn" class="icon-act" aria-label="Tutup"><svg class="i"><use href="#i-x"/></svg></button>
    </div>
    <p class="sheet-text" style="margin-bottom:12px">Pilih sudut tujuan untuk menukar gambar dari <b id="swapCurrentViewLabel"></b>.</p>
    <div class="btn-pair" style="flex-direction:column; gap:8px;" id="swapTargetBtns"></div>
  </div>
</div>
<div class="sheet" id="deleteSheet" data-sheet>
  <div class="sheet-panel small">
    <div class="sheet-head">
      <h2>Hapus</h2>
      <button type="button" id="closeDeleteBtn" class="icon-act" aria-label="Tutup"[STRIPPED 12 bytes]"i"><use href="#i-x"/></svg></button>
    </div>
    <p class="sheet-text" id="deleteSheetText" style="margin-bottom:12px">Pilih yang mau dihapus.</p>
    <div class="btn-pair" style="flex-direction:column; gap:8px;">
      <button type="button" class="btn btn-danger" id="deleteSideBtn">Hapus Sisi Ini</button>
      <button type="button" class="btn btn-danger" id="deleteCarBtn">Hapus Mobil Ini</button>
      <button type="button" class="btn btn-muted" id="cancelDeleteBtn">Batal</button>
    </div>
  </div>
</div>
<div class="sheet" id="colorPickerSheet" data-sheet>
  <div class="sheet-panel small">
    <div class="sheet-head">
      <h2 id="colorPickerTitle">Pilih Warna</h2>
      <button type="button" id="closeColorPickerBtn" class="icon-act" aria-label="Tutup"><svg class="i"><use href="#i-x"/></svg></button>
    </div>
    <div class="fld">
      <span class="fld-lbl">Pilihan Cepat</span>
      <div style="display:flex; gap:12px; flex-wrap:wrap; margin-bottom:8px;" id="colorPickerPresets"></div>
    </div>
    <div class="fld">
      <label for="customColorPicker">Warna Kustom</label>
      <input type="color" id="customColorPicker" style="width:100%; height:48px; padding:4px; border-radius:11px; border:1.5px solid var(--border); background:var(--surface-2); cursor:pointer;">
    </div>
  </div>
</div>
<div class="sheet" id="carTplModal" data-sheet>
  <div class="sheet-panel">
    <div class="sheet-head">
      <h2>Pilih Mobil</h2>
      <button type="button" id="closeCarTplBtn" class="btn btn-muted btn-xs"><svg class="i"><use href="#i-x"/></svg>Tutup</button>
    </div>
    <div class="btn-pair" style="margin-bottom:12px">
      <button type="button" class="btn btn-accent btn-xs" id="btnCatalogPickerBulk">Pilih dari Katalog</button>
      <button type="button" class="btn btn-muted btn-xs" id="btnOpenShowroomBulk">Buka Katalog</button>
    </div>
    <div class="fld">
      <label for="carTplNameInput" hidden>Nama template dari template aktif</label>
      <div class="car-tpl-row">
        <input type="text" id="carTplNameInput" class="inp" placeholder="Contoh: Toyota Avanza" maxlength="50" autocomplete="off">
        <button type="button" class="btn btn-accent btn-xs" id="btnSaveCurrentCarTpl" hidden style="flex:0 0 auto;min-width:110px">Simpan Template Aktif</button>
      </div>
    </div>
    <div id="carTplList" class="queue-list gap-t"></div>
    <p class="sheet-text" id="carTplEmptyHint" style="margin-top:10px">Belum ada template mobil tersimpan. Kunci template dulu di tab Plat / Kanvas, template otomatis tersimpan di sini.</p>
  </div>
</div>
<div class="sheet" id="catalogModal" data-sheet>
  <div class="sheet-panel">
    <div class="sheet-head">
      <h2 id="catalogTitle">Pilih Mobil dari Katalog</h2>
      <button type="button" class="btn btn-muted btn-xs" id="closeCatalogBtn"><svg class="i"><use href="#i-x"/></svg>Tutup</button>
    </div>
    <div id="catalogBody"></div>
  </div>
</div>
<div class="sheet" id="batchImportModal" data-sheet>
  <div class="sheet-panel small">
    <div class="sheet-head"><h2>Import Banyak Foto</h2></div>
    <p id="batchImportText" class="sheet-text"></p>
    <div class="fld">
      <button type="button" class="btn btn-accent btn-full" id="btnBatchSplitAndLoadAll">Bagi &amp; Langsung Atur Semua</button>
      <button type="button" class="btn btn-muted btn-full gap-ts" id="btnBatchSplit">Bagi Jadi Draf Saja</button>
      <button type="button" class="btn btn-muted btn-full gap-ts" id="btnBatchSingle">Nggak, Masuk ke 1 Mobil Aja</button>
      <button type="button" class="btn btn-muted btn-full gap-ts" id="btnBatchCancel">Batal</button>
    </div>
    <p class="sheet-text" style="margin-top:8px">Yang dibagi itu per 4 foto = 1 mobil. Misal 8 foto = 2 mobil, 12 foto = 3 mobil. Tiap mobil tetap dikalibrasi satu-satu biar posisi platnya presisi.</p>
  </div>
</div>
<div class="sheet" id="carDraftModal" data-sheet>
  <div class="sheet-panel">
    <div class="sheet-head">
      <h2>Draf Import</h2>
      <button type="button" id="closeCarDraftBtn" class="btn btn-muted btn-xs"><svg class="i"><use href="#i-x"/></svg>Tutup</button>
    </div>
    <p class="sheet-text" style="margin-bottom:12px">Draf belum jadi Template Mobil. Atur semua mobil sekaligus, atau atur satu-satu.</p>
    <button type="button" class="btn btn-accent btn-full" id="btnLoadAllDrafts">Muat Semua ke Kanvas &amp; Atur Semua</button>
    <p class="sheet-text" style="margin:10px 0 12px">Atau tap <b>Atur Mobil Ini</b> di tiap kartu untuk atur satu mobil aja.</p>
    <div id="carDraftList" class="queue-list gap-t"></div>
    <p class="sheet-text" id="carDraftEmptyHint" style="margin-top:10px">Belum ada draf. Pilih 5-12 foto sekaligus di Kanvas untuk bikin draf.</p>
  </div>
</div>
<div class="sheet" id="confirmModal" data-sheet>
  <div class="sheet-panel small">
    <div class="sheet-head"><h2 id="confirmTitle">Konfirmasi</h2></div>
    <p id="confirmText" class="sheet-text"></p>
    <div class="btn-pair">
      <button type="button" class="btn btn-muted" id="confirmCancel">Batal</button>
      <button type="button" class="btn btn-danger" id="confirmOk">Ya, Lanjutkan</button>
    </div>
  </div>
</div>
<div class="sheet" id="srSheet" data-sheet>
  <div class="sheet-panel sr-modal" id="sheetPanel"></div>
</div>`;
