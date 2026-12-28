/* ============================================================
   vault.js — menu Vault
   Tahap 1: berisi tampilan (html) panel #panel-history. Logikanya
   masih di core.js dan dipindah ke sini bertahap di tahap berikutnya.
   ============================================================ */
export const html = `      <section class="box" id="savedListCard">
        <div class="vt-top">
          <div class="box-head vt-title">
            <span class="icon-tile"><svg class="i"><use href="#n-vault"/></svg></span><div class="grow"><h2>Vault Proyek</h2><p>Arsip antrean &amp; template tersimpan.</p></div>
          </div>
          <div class="metrics-grid vt-stats">
            <div class="metric-card"><b id="vaultStatNopol">0</b><span>Total Nopol</span></div>
            <div class="metric-card"><b id="vaultStatPhotos">0</b><span>Estimasi Foto</span></div>
          </div>
        </div>
        <div class="queue-list" id="list"></div>
        <div class="vt-actions">
          <button type="button" class="btn btn-accent btn-full" id="btnExportAllVault" hidden><svg class="i"><use href="#i-package"/></svg><span>Export Semua Vault (ZIP)</span></button>
          <button type="button" class="btn btn-danger" id="clearBtn">Hapus Semua</button>
        </div>
      </section>`;
