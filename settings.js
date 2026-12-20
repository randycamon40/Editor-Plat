/* ============================================================
   settings.js — menu Setelan
   Tahap 1: berisi tampilan (html) panel #panel-settings. Logikanya
   masih di core.js dan dipindah ke sini bertahap di tahap berikutnya.
   ============================================================ */
export const html = `      <div class="set-col">
        <button type="button" class="btn btn-muted update-info-btn" id="btnUpdateInfo"><svg class="i"><use href="#i-sparkles"/></svg><span>Info Update Terbaru</span><svg class="i chev"><use href="#i-chevron"/></svg></button>
<section class="box" id="appearanceCard">
        <div class="box-head">
          <span class="icon-tile"><svg class="i"><use href="#n-gear"/></svg></span><div class="grow"><h2>Personalisasi Tampilan</h2>
            <p>Sesuaikan tema dan warna aksen antarmuka.</p>
          </div>
        </div>
        <div class="fld">
          <span class="fld-lbl">Mode Tema</span>
          <div class="tabs-seg seg3" id="themeSeg">
            <button type="button" data-mode="light"><svg class="i"><use href="#i-sun"/></svg>Terang</button>
            <button type="button" data-mode="dark"><svg class="i"><use href="#i-moon"/></svg>Gelap</button>
            <button type="button" data-mode="auto" class="on"><svg class="i"><use href="#i-monitor"/></svg>Sistem</button>
          </div>
        </div>
        <div class="fld" style="margin-bottom:0">
          <span class="fld-lbl">Warna Aksen</span>
          <div style="display:flex; gap:12px; flex-wrap:wrap;" id="accentColors">
            <button type="button" class="sw" data-accent="amber" style="--c:#f5a300" aria-label="Amber"></button>
            <button type="button" class="sw" data-accent="emerald" style="--c:#10b981" aria-label="Emerald"></button>
            <button type="button" class="sw on" data-accent="blue" style="--c:#2f5bea" aria-label="Kobalt"></button>
            <button type="button" class="sw" data-accent="orange" style="--c:#e8590c" aria-label="Oranye"></button>
            <button type="button" class="sw" data-accent="pink" style="--c:#d6336c" aria-label="Merah Muda"></button>
            <button type="button" class="sw" data-accent="purple" style="--c:#7048e8" aria-label="Ungu"></button>
            <button type="button" class="sw" data-accent="cyan" style="--c:#0e8fb0" aria-label="Biru Laut"></button>
          </div>
        </div>
      </section>
<section class="box" id="sysCard">
        <div class="box-head">
          <span class="icon-tile"><svg class="i"><use href="#i-monitor"/></svg></span>
          <div class="grow">
            <h2>Pemeliharaan Sistem</h2>
            <p>Segarkan cache aplikasi atau kirim masukan.</p>
          </div>
        </div>
        <div class="btn-pair">
          <button type="button" class="btn btn-muted" id="btnForceUpdate"><svg class="i"><use href="#i-redo"/></svg>Force Update</button>
          <button type="button" class="btn btn-muted" id="btnFeedback"><svg class="i"><use href="#i-pencil"/></svg>Masukan</button>
        </div>
      </section>
</div>
<div class="set-col">
<section class="box" id="aiCard">
        <button type="button" id="toggleAiBtn" class="acc-toggle" aria-expanded="false" aria-controls="aiPanel">
          <span class="icon-tile"><svg class="i"><use href="#i-sparkles"/></svg></span>
          <span class="grow">
            <h2 style="font-size:17px;">Konfigurasi AI Vision</h2>
            <p style="font-size:12px;color:var(--text-2);margin-top:2px;">Deteksi koordinat plat & tipe mobil otomatis</p>
          </span>
          <svg class="i chev"><use href="#i-chevron"/></svg>
        </button>
        <div id="aiPanel" class="ai-body" hidden>
          <div class="fld">
            <label for="aiProvider">Provider AI</label>
            <select id="aiProvider" class="sel">
              <option value="gemini">Google Gemini</option>
              <option value="openai">OpenAI</option>
              <option value="anthropic">Anthropic (Claude)</option>
              <option value="groq">Groq (Llama 3.2 Vision)</option>
              <option value="openrouter">OpenRouter (Multi-Model)</option>
              <option value="zhipu">Z.ai (GLM-4V)</option>
              <option value="ovh">OVHcloud (Gratis / Tanpa Key)</option>
            </select>
          </div>
          <div class="fld">
            <label for="aiModel">Model Vision</label>
            <select id="aiModel" class="sel">
              <option value="gemini-3.8-flash">Gemini 3.8 Flash (Rekomendasi)</option>
              <option value="gemini-2.5-flash">Gemini 2.5 Flash</option>
              <option value="gemini-3.5-flash-lite">Gemini 3.5 Flash Lite</option>
            </select>
          </div>
          <div class="fld">
            <label for="aiApiKey">API Key</label>
            <input type="password" id="aiApiKey" class="inp" placeholder="Masukkan API Key (kosongkan jika OVH)..." autocomplete="off">
          </div>
          <div class="ai-test-row">
            <button type="button" id="btnTestAi" class="btn btn-muted btn-xs">Tes Koneksi</button>
            <div id="aiStatus" class="ai-badge">Belum dites</div>
          </div>
        </div>
      </section>

      <!-- === Dari Showroom: Server & Akun, Backup, Kalibrasi. (AI memakai kartu "Konfigurasi AI Vision" di atas.) === -->
      <section class="box sr-card" id="srServerCard"><div class="box-head"><span class="icon-tile">☁</span><div class="grow"><h2>Server & Akun Showroom</h2><p>Config dibaca dari <code>server</code> di repo yang sama.</p></div></div>
        <div id="firebaseInfo"></div>
        <div id="authBox"></div>
      </section>
      <section class="box sr-card" id="srBackupCard"><div class="box-head"><span class="icon-tile">⇩</span><div class="grow"><h2>Backup & Paket Showroom</h2><p>Snapshot sesekali untuk pengaman salah hapus atau salah timpa.</p></div></div>
        <div class="btn-row"><button class="btn btn-muted" id="backupExportBtn" type="button">Export Backup</button><button class="btn btn-muted" id="backupImportBtn" type="button">Import Backup</button></div>
        <p class="muted" style="margin-top:10px">Export paket per mobil ada di detail mobil. Nama tipe dari katalog ikut terkunci untuk AI di index.</p>
      </section>
      <section class="box sr-card" id="srCalibCard"><div class="box-head"><span class="icon-tile">▦</span><div class="grow"><h2>Kalibrasi Plat Showroom</h2><p>Prompt koordinat, rumus posisi, dan skala AI sama persis dengan Kanvas. Nama mobil tetap dari folder atau manual.</p></div></div>
        <div class="kv"><span>AI sisi</span><b>Depan / kiri / kanan / belakang</b></div>
        <div class="kv"><span>Plat kiri / kanan</span><b>Disembunyikan default</b></div>
        <div class="kv"><span>Nama tipe</span><b>Folder / manual, bukan AI</b></div>
      </section>
</div>
    <p class="footer-credit">Nopol Studio Pro v6 by<br>randy&selvi.project - CreativeTech @2026</p>`;
