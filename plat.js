/* ============================================================
   plat.js — menu Plat
   Tahap 1: berisi tampilan (html) panel #panel-plat. Logikanya
   masih di core.js dan dipindah ke sini bertahap di tahap berikutnya.
   ============================================================ */
export const html = `      <section class="box" id="templateCard">
        <div class="box-head">
          
          <span class="icon-tile"><svg class="i"><use href="#n-plate"/></svg></span><div class="grow"><h2>Desain & Data Plat</h2>
            <p>Isi nopol untuk mobil yang sedang dipakai di Bulk.</p>
          </div>
          <button type="button" id="btnRandomPlate" class="icon-act" title="Acak Nomor Plat" aria-label="Acak Nomor Plat"><svg class="i"><use href="#i-shuffle"/></svg></button>
        </div>
        <div class="plat-car-status" id="platCarStatus">
          <img id="platCarThumb" alt="" hidden>
          <span class="grow"><strong id="platCarName">Belum ada mobil dipilih</strong><span id="platCarSub">Pilih mobil dari katalog dulu, baru nopol bisa masuk Bulk</span></span>
          <button type="button" class="btn btn-muted btn-xs" id="btnPlatPickCar">Pilih Mobil</button>
        </div>
        <div class="plate-stage-hero" id="plateHero">
          <div class="plate" id="miniPlate">
            <span class="plate-text" id="miniText">S 3 LVI</span>
            <span class="plate-year" id="miniYear">11•03</span>
            <div class="plate-logo"></div>
          </div>
        </div>
      <!-- 1 card -->
        <div class="edit-strip" id="editBanner" hidden>
          <span id="editBannerText">Mengedit item</span>
          <button type="button" class="btn btn-muted btn-xs" id="cancelEditBtn">Batal</button>
        </div>
        <div class="tnkb-bar" id="tnkbPresets" aria-label="Preset Warna Standar TNKB">
          <button type="button" class="tnkb-pill" data-bg="#ffffff" data-txt="#000000" data-sh="#808080" data-name="Putih"><i style="background:#fff;color:#111"></i><span class="pc-lbl">Putih <span class="pc-sub">(Pribadi)</span></span></button>
          <button type="button" class="tnkb-pill" data-bg="#111111" data-txt="#ffffff" data-sh="#808080" data-name="Hitam"><i style="background:#111;color:#fff"></i><span class="pc-lbl">Hitam <span class="pc-sub">(Lama)</span></span></button>
          <button type="button" class="tnkb-pill" data-bg="#f5c518" data-txt="#000000" data-sh="#808080" data-name="Kuning"><i style="background:#f5c518;color:#111"></i><span class="pc-lbl">Kuning <span class="pc-sub">(Umum)</span></span></button>
          <button type="button" class="tnkb-pill" data-bg="#e63946" data-txt="#ffffff" data-sh="#000000" data-name="Merah"><i style="background:#e63946;color:#fff"></i><span class="pc-lbl">Merah <span class="pc-sub">(Dinas)</span></span></button>
          <button type="button" class="tnkb-pill" data-bg="#2ecc71" data-txt="#000000" data-sh="#808080" data-name="Hijau"><i style="background:#2ecc71;color:#111"></i><span class="pc-lbl">Hijau <span class="pc-sub">(Bebas)</span></span></button>
        </div>
        <div class="plate-grid-row">
          <div class="fld">
            <label for="nomor">Nomor Polisi</label>
            <input id="nomor" class="inp plate-entry" type="text" placeholder="S 3 LVI" maxlength="15" autocomplete="off" autocapitalize="characters" spellcheck="false">
          </div>
          <div class="fld">
            <label for="bulan">Bulan</label>
            <input id="bulan" class="inp" type="text" inputmode="numeric" placeholder="11" maxlength="2" autocomplete="off">
          </div>
          <div class="fld">
            <label for="tahun">Tahun</label>
            <input id="tahun" class="inp" type="text" inputmode="numeric" placeholder="03" maxlength="2" autocomplete="off">
          </div>
        </div>
        <div class="plate-grid-row" style="grid-template-columns: 1fr 1fr; gap: 8px; margin-bottom:12px;">
          <div class="fld">
            <span class="fld-lbl">Warna Plat</span>
            <button type="button" class="color-swatch-btn" id="btnColorPlat" aria-label="Pilih warna plat" style="background-color: #ffffff;"></button>
            <input type="color" id="warna" value="#ffffff" hidden>
          </div>
          <div class="fld">
            <span class="fld-lbl">Warna Teks</span>
            <button type="button" class="color-swatch-btn" id="btnColorTeks" aria-label="Pilih warna teks plat" style="background-color: #000000;"></button>
            <input type="color" id="warnaTeks" value="#000000" hidden>
            <input type="color" id="warnaShadow" value="#808080" hidden>
          </div>

        </div>
        <button type="button" class="preset-plat-card" id="goPresetBtn">
          <span class="preset-plat-ico"><svg class="i"><use href="#i-sliders"/></svg></span>
          <span class="grow" style="text-align:left">
            <strong class="preset-plat-title">Kalibrasi Tipografi Plat</strong>
            <span class="preset-plat-sub" id="platPresetSub">Plat Putih • Default — ketuk untuk kalibrasi.</span>
          </span>
          <svg class="i preset-plat-chev"><use href="#i-right"/></svg>
        </button>
        <div id="setupActions" hidden>
          <button type="button" class="btn btn-accent btn-full" id="lockTemplateBtnLegacy"><svg class="i"><use href="#i-lock"/></svg>Kunci Nopol Plat Nomor & Foto</button>
        </div>
        <div id="bulkActions" class="btn-pair">
          <button type="button" class="btn btn-muted" id="btnPreviewBulk"><svg class="i"><use href="#i-eye"/></svg>Preview</button>
          <button type="button" class="btn btn-accent" id="addBtn"><svg class="i"><use href="#i-plus"/></svg><span id="addBtnLabel">Tambah ke Bulk</span></button>
        </div>
      </section>`;
