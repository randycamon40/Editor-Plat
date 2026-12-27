/* ============================================================
   preset.js — menu Preset
   Tahap 1: berisi tampilan (html) panel #panel-preset. Logikanya
   masih di core.js dan dipindah ke sini bertahap di tahap berikutnya.
   ============================================================ */
export const html = `<div class="pz-left">
<section class="box preset-top-lock">
  <div class="box-head"><span class="icon-tile"><svg class="i"><use href="#n-tune"/></svg></span><div class="grow"><h2>Preset Kalibrasi Tipografi</h2><p>Mengikuti warna plat yang sedang aktif di tab Plat.</p></div></div>
  <div class="fld">
          <div class="tnkb-bar" id="presetColorRow" aria-label="Pilih warna plat untuk dikalibrasi">
            <button type="button" class="tnkb-pill" data-preset-color="Putih" aria-label="Putih"><i style="background:#fff;color:#111"></i><span class="pc-lbl">Putih</span></button>
            <button type="button" class="tnkb-pill" data-preset-color="Hitam" aria-label="Hitam"><i style="background:#111;color:#fff"></i><span class="pc-lbl">Hitam</span></button>
            <button type="button" class="tnkb-pill" data-preset-color="Kuning" aria-label="Kuning"><i style="background:#f5c518;color:#111"></i><span class="pc-lbl">Kuning</span></button>
            <button type="button" class="tnkb-pill" data-preset-color="Merah" aria-label="Merah"><i style="background:#e63946;color:#fff"></i><span class="pc-lbl">Merah</span></button>
            <button type="button" class="tnkb-pill" data-preset-color="Hijau" aria-label="Hijau"><i style="background:#2ecc71;color:#111"></i><span class="pc-lbl">Hijau</span></button>
          </div>
        </div>
        <div class="preset-active-info" id="presetActiveInfo">Sedang kalibrasi plat Putih.</div>
        <div class="preset-preview-card" id="presetPreviewCard">
          <div class="plate" id="presetPlate">
            <span class="plate-text" id="presetPlateText">B 9036 ROQ</span>
            <span class="plate-year" id="presetPlateYear">03•28</span>
            <div class="plate-logo"></div>
          </div>
        </div>
        <div class="preset-preview-label" id="presetPreviewLabel">Plat Putih • Default</div>
      
</section>
<section class="box pz-actions">
  <div class="btn-pair">
          <button type="button" class="btn btn-muted" id="resetTextBtn"><svg class="i"><use href="#i-redo"/></svg>Reset Warna Ini</button>
          <button type="button" class="btn btn-muted" id="btnCopyPresetAll"><svg class="i"><use href="#i-copy"/></svg>Salin ke Semua Warna</button>
        </div>
        <button type="button" class="btn btn-accent btn-full gap-ts" id="btnApplyPresetToPlat"><svg class="i"><use href="#i-check"/></svg>Terapkan ke Plat &amp; Lihat di Tab Plat</button>
        
  <p class="fit-hint" style="text-align:center;margin-top:10px">Perubahan tersimpan otomatis dan langsung terpakai di Plat, Bulk, dan hasil export.</p>
</section>
</div>
<div class="pz-right">
<section class="box pz-pick">
  <div class="pz-h"><span class="icon-tile"><svg class="i"><use href="#i-pencil"/></svg></span><div class="grow"><h2>Preset Aktif</h2><p>Preset untuk warna plat yang sedang dikalibrasi.</p></div></div>
  <div class="preset-title-row">
          <select id="presetSelect" class="preset-select" aria-label="Pilih preset"></select>
          <svg class="i preset-select-chev"><use href="#i-chevron"/></svg>
          <span class="preset-default-badge" id="presetDefaultBadge" hidden>Sesuai default</span>
          <input id="presetRenameInput" class="inp preset-rename-input" type="text" maxlength="30" hidden>
        </div>
        <div class="btn-pair">
          <button type="button" class="btn btn-muted" id="btnRenamePreset"><svg class="i"><use href="#i-pencil"/></svg>Ubah Nama</button>
          <button type="button" class="btn btn-muted" id="btnDuplicatePreset"><svg class="i"><use href="#i-copy"/></svg>Duplikat</button>
        </div>
        <div class="btn-pair gap-ts">
          <button type="button" class="btn btn-accent" id="btnAddPreset"><svg class="i"><use href="#i-plus"/></svg>Preset Baru</button>
          <button type="button" class="btn btn-muted" id="btnDeletePreset"><svg class="i"><use href="#i-trash"/></svg>Hapus</button>
        </div>
        
</section>
<section class="box pz-typo">
  <div class="pz-h"><span class="icon-tile"><svg class="i"><use href="#i-sliders"/></svg></span><div class="grow"><h2>Tipografi Plat</h2><p>Ukuran, posisi, dan jarak teks nomor &amp; masa berlaku.</p></div></div>
  <div id="textSliders"></div>
  <p class="fit-hint">Ukuran di atas adalah batas maksimal. Nopol panjang otomatis menyesuaikan agar tetap proporsional di semua sudut.</p>
</section>
<section class="box pz-opts">
  <div class="pz-h"><span class="icon-tile"><svg class="i"><use href="#i-layers"/></svg></span><div class="grow"><h2>Frame &amp; Opsi Plat</h2><p>Frame, logo, emboss, dan penyesuaian otomatis.</p></div></div>
  <div class="accordion-box" id="frameBox" style="margin-top:0">
          <label class="toggle-tile" style="background:transparent;border:0;padding:0 0 8px">
            <span>Frame Plat</span>
            <input type="checkbox" id="showFrameChk">
            <i class="toggle-pill"></i>
          </label>
          <div id="frameSliders"></div>
          <p class="fit-hint" style="margin:4px 0 0">Lebar & tinggi frame dalam % dari ukuran plat. 105% x 125% = posisi awal.</p>
        </div>
        
  <div class="pz-opts-grid">
  <label class="toggle-tile">
            <span>Auto-Fit ke Lebar Plat</span>
            <input type="checkbox" id="autofitChk" checked>
            <i class="toggle-pill"></i>
          </label>
          <label class="toggle-tile">
            <span>Logo Korlantas / Samsat</span>
            <input type="checkbox" id="showLogoChk">
            <i class="toggle-pill"></i>
          </label>


          <label class="toggle-tile">
            <span>Efek Timbul (Emboss)</span>
            <input type="checkbox" id="embossChk">
            <i class="toggle-pill"></i>
          </label>
          <label class="toggle-tile">
            <span>Plat Kusam</span>
            <input type="checkbox" id="kusamChk">
            <i class="toggle-pill"></i>
          </label>
          <label class="toggle-tile">
            <span>Titik Pemisah Bulan &bull; Tahun</span>
            <input type="checkbox" id="showDotChk">
            <i class="toggle-pill"></i>
          </label>
        
  </div>
</section>
</div>`;
