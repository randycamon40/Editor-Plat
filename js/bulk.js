/* ============================================================
   bulk.js — menu Bulk
   Tahap 1: berisi tampilan (html) panel #panel-bulk. Logikanya
   masih di core.js dan dipindah ke sini bertahap di tahap berikutnya.
   ============================================================ */
export const html = `      <section class="box" id="bulkEmpty">
        <div class="empty-state">
          <svg class="i"><use href="#n-showroom"/></svg>
          <b>Belum Ada Mobil Dipilih</b>
          <span>Pilih satu mobil dari katalog Showroom untuk mulai produksi Bulk. Antrean nopol yang sudah ada tidak akan dihapus.</span>
          <button type="button" class="btn btn-contrast btn-xs gap-ts" id="btnBulkPickCatalogEmpty">Pilih Mobil dari Katalog</button>
        </div>
      </section>
      <section class="box" id="bulkListCard" hidden>
  <div class="bk-top">
    <div class="bk-title">
      <span class="icon-tile"><svg class="i"><use href="#n-stack"/></svg></span><div class="grow"><h2>Antrean Produksi Bulk</h2><p id="bulkCount" style="font-size:12.5px;color:var(--text-2);margin-top:2px">0 nopol</p></div>
    </div>
    <div class="bk-actions">
      <div class="bk-grp bk-tools">
        <button type="button" class="btn btn-muted btn-xs" id="pasteBtn" hidden><svg class="i"><use href="#i-list-plus"/></svg>Tempel Banyak</button>
        <button type="button" class="btn btn-muted btn-xs" id="btnSortBulk" hidden><svg class="i"><use href="#i-sort"/></svg>Urutkan</button>
        <button type="button" class="btn btn-muted btn-xs" id="btnCopyList" hidden><svg class="i"><use href="#i-clipboard"/></svg>Salin</button>
        <button type="button" class="btn btn-muted btn-xs" id="btnSaveHistoryBulk"><svg class="i"><use href="#i-vault"/></svg>Simpan Vault</button>
      </div>
      <div class="bk-grp bk-export">
        <button type="button" class="btn btn-muted d-only" id="btnBulkInfo" title="Info warna & tipe" aria-label="Info warna & tipe" style="min-width:44px;padding:0 12px"><svg class="i"><use href="#i-info"/></svg></button>
        <button type="button" class="btn btn-muted" id="btnExportCsv"><svg class="i"><use href="#i-csv"/></svg>Export CSV</button>
        <button type="button" class="btn btn-accent" id="btnExportZip"><svg class="i"><use href="#i-package"/></svg><span>Export ZIP</span></button>
      </div>
    </div>
    <div class="bk-bar">
      <div class="fld" id="carTplPicker">
        <span class="fld-lbl">Mobil untuk Bulk</span>
        <div class="car-tpl-row">
          <select id="carTemplateSelect" class="sel" aria-label="Mobil untuk Bulk" hidden></select>
          <button type="button" class="bulk-car-picker" id="bulkCarPickerBtn"><span class="bulk-car-meta"><b>Belum ada mobil dipilih</b><span>Tap untuk pilih dari katalog</span></span><span class="bulk-car-act">Pilih</span></button>
        </div>
      </div>
      <div class="color-chips" id="bulkChips"></div>
      <div class="bk-danger d-only">
        <button type="button" class="btn btn-xs" id="proxyClearBulk" title="Kosongkan antrean"><svg class="i"><use href="#i-trash"/></svg>Kosongkan</button>
        <button type="button" class="btn btn-xs" id="proxyDedupeBulk" title="Hapus nopol duplikat"><svg class="i"><use href="#i-copy"/></svg>Hapus Duplikat</button>
        <button type="button" class="btn btn-xs" id="proxyUnlockBulk" title="Kosongkan Bulk &amp; Lepas Mobil Ini" hidden><svg class="i"><use href="#i-unlock"/></svg>Lepas Mobil Ini</button>
      </div>
    </div>
    <div class="search-box bk-search">
      <svg class="i"><use href="#i-search"/></svg>
      <input id="bulkSearch" class="inp" type="search" placeholder="Filter nomor polisi di antrean…" autocomplete="off">
    </div>
  </div>
  <div class="bk-body">
    <div class="bk-main">
      <div class="queue-list gap-t" id="bulkList"></div>
      <div class="btn-pair gap-t m-only">
        <button type="button" class="btn btn-muted btn-xs" id="clearBulkBtn"><svg class="i"><use href="#i-trash"/></svg>Kosongkan</button>
        <button type="button" class="btn btn-muted btn-xs" id="dedupeBulkBtn"><svg class="i"><use href="#i-copy"/></svg>Hapus Duplikat</button>
      </div>
      <button type="button" id="unlockTemplateBtn" class="btn btn-danger btn-full gap-ts m-only" hidden><svg class="i"><use href="#i-unlock"/></svg>Kosongkan Bulk &amp; Lepas Mobil Ini</button>
    </div>
    <aside class="bk-side">
      <div class="dock-preview" id="dockPreview">
        <div class="dock-head"><span class="icon-tile"><svg class="i"><use href="#i-eye"/></svg></span>
          <div class="grow"><b id="dockPreviewTitle">Preview Hasil</b><span>4 sudut • tombol ↑ ↓ pindah plat</span></div>
          <button type="button" class="icon-act" aria-label="Bersihkan preview" onclick="document.getElementById('dockPreviewGrid').innerHTML=''"><svg class="i"><use href="#i-x"/></svg></button></div>
        <div id="dockPreviewGrid"></div>
      </div>
      <div class="thumbs-strip" id="templateStrip" aria-label="Mobil aktif di Bulk"></div>
    </aside>
  </div>
</section>`;
