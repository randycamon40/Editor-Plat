/* ============================================================
   kanvas.js — menu Kanvas
   Tahap 1: berisi tampilan (html) panel #panel-studio. Logikanya
   masih di core.js dan dipindah ke sini bertahap di tahap berikutnya.
   ============================================================ */
export const html = `      <button type="button" id="toggleEditorBtn" class="btn btn-muted btn-full" style="margin-bottom:12px" hidden></button>
      <div class="box" id="lockedNote" hidden>
        <div class="lock-banner">
          <span class="icon-tile"><svg class="i"><use href="#i-lock"/></svg></span>
          <div>
            <h3 class="sub-title">Template Sudut Terkunci</h3>
            <p>Koordinat & perspektif plat tiap sisi sudah dikunci. Buka editor manual untuk mengubah posisi, atau langsung isi antrean bulk.</p>
          </div>
        </div>
      </div>
      <div class="multi-bar car-edit-bar" id="carEditSwitch" hidden>
  <div class="multi-bar-top"><b>Tipe Mobil</b><span>Pilih yang mau diedit</span></div>
  <div class="multi-switcher" id="carEditList"></div>
</div>
<div class="catalog-actions" aria-label="Katalog mobil">
  <button type="button" class="btn btn-accent btn-xs" id="btnCatalogPicker"><svg class="i"><use href="#i-image"/></svg>Pilih dari Katalog</button>
  <button type="button" class="btn btn-contrast btn-xs" id="btnCatalogSave"><svg class="i"><use href="#i-upload"/></svg>Simpan ke Katalog</button>
</div>
<div id="manualTools">
<aside class="box car-rail" id="carRail" aria-label="Tipe mobil">
  <div class="rail-head"><b>Tipe Mobil</b><span id="carRailCount">0</span></div>
  <div class="rail-list" id="carRailList"></div>
</aside>
        <section class="box">
          <div class="box-head">
            
            <span class="icon-tile"><svg class="i"><use href="#n-canvas"/></svg></span><div class="grow"><h2>Kanvas Sudut Kendaraan</h2>
              <p>Pilih sisi mobil lalu import foto (maks. 4 foto sekaligus).</p>
            </div>
          </div>
                    <div id="multiBar" class="multi-bar" hidden>
                    <div class="multi-switcher" id="multiSwitcher"></div>
          <div class="multi-progress" hidden><i id="multiProgressBar" style="width:0%"></i></div>
          <div class="multi-actions" hidden>
            <button type="button" class="btn btn-muted" id="btnMultiPrev">‹ Mobil Sebelumnya</button>
            <button type="button" class="btn btn-accent" id="btnMultiSaveAll">Simpan Semua Template</button>
            <button type="button" class="btn btn-muted" id="btnMultiNext">Mobil Berikutnya ›</button>
          </div>
        </div>
<div class="tabs-seg" id="viewTabs" role="tablist" aria-label="Sudut pandang mobil">
            <button type="button" role="tab" data-view="depan" class="on">Depan</button>
            <button type="button" role="tab" data-view="kiri">Kiri</button>
            <button type="button" role="tab" data-view="kanan">Kanan</button>
            <button type="button" role="tab" data-view="belakang">Belakang</button>
          </div>
          <select id="viewSelect" hidden aria-hidden="true">
            <option value="depan">Tampak Depan</option>
            <option value="kiri">Tampak Samping Kiri</option>
            <option value="kanan">Tampak Samping Kanan</option>
            <option value="belakang">Tampak Belakang</option>
          </select>
          <input type="file" accept="image/*" id="fileInput" multiple hidden>
        <div class="stage" id="stage">
            <div class="dropzone" id="drop" role="button" tabindex="0" aria-label="Import gambar mobil">
              <div class="dropzone-icon"><svg class="i"><use href="#i-image"/></svg></div>
              <strong>Import Foto Kendaraan</strong>
              <span>Ketuk untuk memilih atau seret hingga 4 foto (Depan, Kiri, Kanan, Belakang)</span>
            </div>
            <div class="image-wrap" id="imageWrap" hidden>
              <img id="preview" class="preview" alt="Preview mobil">
              <span class="brand-pill" id="carBrandText" hidden></span>
              <button type="button" class="swap-float" id="swapImgBtn" title="Tukar posisi gambar" aria-label="Tukar posisi gambar"><svg class="i"><use href="#i-swap"/></svg></button>
              <div class="plate plate-overlay" id="platePreview">
                <span class="plate-text" id="plateText">S 3 LVI</span>
                <span class="plate-year" id="plateYear">11•03</span>
                <div class="plate-logo"></div>
              </div>
            </div>
          </div>
          <div class="stage-toolbar" id="stageActions" hidden>
            <label class="toggle-tile inline">
              <span>Sembunyikan plat di sisi ini</span>
              <input type="checkbox" id="hidePlateChk">
              <i class="toggle-pill"></i>
            </label>
            <button type="button" class="btn btn-muted btn-xs" id="replaceBtn"><svg class="i"><use href="#i-replace"/></svg>Ganti</button>
            <button type="button" class="icon-act danger" id="removeImgBtn" title="Hapus gambar" aria-label="Hapus gambar"><svg class="i"><use href="#i-trash"/></svg></button>
          </div>
          <div class="nudge-bar" id="nudgePad" hidden>
            <span>Geser Presisi (0.5%)</span>
            <div class="nudge-btns">
              <button type="button" data-dx="-0.5" data-dy="0" aria-label="Geser kiri"><svg class="i"><use href="#i-left"/></svg></button>
              <button type="button" data-dx="0" data-dy="-0.5" aria-label="Geser atas"><svg class="i"><use href="#i-up"/></svg></button>
              <button type="button" data-dx="0" data-dy="0.5" aria-label="Geser bawah"><svg class="i"><use href="#i-down"/></svg></button>
              <button type="button" data-dx="0.5" data-dy="0" aria-label="Geser kanan"><svg class="i"><use href="#i-right"/></svg></button>
              <button type="button" data-reset="1" title="Posisi tengah bawah" aria-label="Reset posisi"><svg class="i"><use href="#i-target"/></svg></button>
            </div>
          </div>
          <div class="btn-pair gap-ts" id="aiActionBtns" hidden>
            <button type="button" id="btnRunAi" class="btn btn-contrast"><svg class="i"><use href="#i-sparkles"/></svg><span>AI 1 Sisi</span></button>
            <button type="button" id="btnRunAiAll" class="btn btn-accent"><svg class="i"><use href="#i-sparkles"/></svg><span>AI Semua Sisi</span></button>
            <button type="button" id="btnStopAi" class="btn btn-danger" hidden><svg class="i"><use href="#i-x"/></svg><span>Stop</span></button>
          </div>
        </section>
        <div class="inspector">
<section class="box" id="plateControls" hidden>
          <div class="box-head">
            <span class="icon-tile"><svg class="i"><use href="#i-sliders"/></svg></span>
            <div class="grow">
              <h2>Perspektif & Tekstur Plat</h2>
              <p>Pengaturan khusus sudut yang sedang aktif.</p>
            </div>
          </div>
          <div id="sliderGroups"></div>
          <button type="button" class="btn btn-muted btn-full" id="applyAllBtn"><svg class="i"><use href="#i-copy"/></svg>Salin Gaya ke Semua Sudut</button>
        </section>
        <button type="button" id="updateTemplateBtn" class="btn btn-accent btn-full" style="margin-bottom:14px" hidden><svg class="i"><use href="#i-lock"/></svg>Simpan Perubahan Template</button>
        <button type="button" class="btn btn-accent btn-full" id="lockCanvasBtn" style="margin-bottom:14px" hidden><svg class="i"><use href="#i-lock"/></svg>Kunci Foto & Masuk Bulk</button>
</div>
      </div>`;
