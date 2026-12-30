/* ============================================================
   showroom.js — menu Showroom (tab ke-7)
   Dipindah dari showroom.html. Berjalan di dalam Shadow DOM supaya CSS
   dan ID-nya tidak bentrok dengan menu lain.
   - html      : isi panel #panel-showroom (cuma wadah #srHost)
   - ensure()  : dijalankan sekali, saat tab Showroom atau Setelan dibuka
   Setelan showroom (Server & Akun, Backup) ada di settings.js.
   Kartu AI memakai kartu AI milik Setelan (kunci localStorage sama).
   Kaitan ke core.js lewat event: "showroom:send" (kirim mobil ke Kanvas),
   "showroom:goto" (pindah tab), dan window.__backHooks (tombol Back).
   ============================================================ */
import { AI_SIDE_PROMPT } from './ai_side_prompt.js';
export const html = `<div id="srHost"></div>`;
let inited = false;
export function ensure() { init(); }
const CSS = `:host {
  font-family: "Optimistic", system-ui, sans-serif;
}
:where(code, pre, kbd, samp) {
  font-family: "Optimistic Mono", ui-monospace, monospace;
}

:host{color-scheme:light;--bg:#e9ecf1;--surface:#fff;--surface-2:#f3f5f8;--surface-3:#e0e4ea;--border:#dde1e8;--border-strong:#c3c9d4;--text:#0a0d13;--text-2:#4a5468;--text-3:#8c95a6;--ok:#059669;--ok-bg:rgba(5,150,105,.12);--warn:#b45309;--warn-bg:rgba(245,158,11,.16);--bad:#dc2626;--bad-bg:rgba(220,38,38,.1);--stage-bg:#0d1017;--yel:#FFD500;--font-display:'Space Grotesk',system-ui,sans-serif;--font-sans:'Plus Jakarta Sans',system-ui,-apple-system,sans-serif;--plate-font:'FE-Schrift','Arial Black',Impact,sans-serif;--r-lg:14px;--r-md:10px;--r-sm:8px;--nav-h:62px;--top-h:54px}
@media(prefers-color-scheme:dark){:host(:not([data-theme=light])){color-scheme:dark;--bg:#07080b;--surface:#0f1218;--surface-2:#161a22;--surface-3:#212733;--border:#1c212b;--border-strong:#2d3443;--text:#f2f5f9;--text-2:#a5aebe;--text-3:#6c7588;--ok:#34d399;--ok-bg:rgba(52,211,153,.15);--warn:#fbbf24;--warn-bg:rgba(251,191,36,.14);--bad:#f87171;--bad-bg:rgba(248,113,113,.15);--stage-bg:#050608}}
:host([data-theme=dark]){color-scheme:dark;--bg:#07080b;--surface:#0f1218;--surface-2:#161a22;--surface-3:#212733;--border:#1c212b;--border-strong:#2d3443;--text:#f2f5f9;--text-2:#a5aebe;--text-3:#6c7588;--ok:#34d399;--ok-bg:rgba(52,211,153,.15);--warn:#fbbf24;--warn-bg:rgba(251,191,36,.14);--bad:#f87171;--bad-bg:rgba(248,113,113,.15);--stage-bg:#050608}
*{box-sizing:border-box;-webkit-tap-highlight-color:transparent;margin:0;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}
input,textarea,select{-webkit-user-select:text;user-select:text}
img{-webkit-touch-callout:none;-webkit-user-drag:none}
.car-thumb img{pointer-events:none}
[hidden]{display:none!important}:host{-webkit-text-size-adjust:100%;overscroll-behavior-y:auto}:host{display:block;background:var(--bg);color:var(--text);font:500 14px/1.45 var(--font-sans);overflow-x:hidden;overflow-x:clip}
button,input,select,textarea{font:inherit;color:inherit}
button{cursor:pointer}
h1,h2,h3{font-family:var(--font-display);letter-spacing:-.015em}
.i{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round;flex-shrink:0}
.topbar{position:sticky;top:0;z-index:40;height:calc(var(--top-h) + env(safe-area-inset-top));padding-top:env(safe-area-inset-top);background:var(--bg);background-image:linear-gradient(to right,var(--ac) 62%,transparent 38%);background-size:44px 2px;background-repeat:repeat-x;background-position:bottom}
.topbar-inner{height:var(--top-h);max-width:900px;margin:0 auto;padding:0 14px;display:flex;align-items:center;gap:10px;position:relative}
.logo-wrap{display:flex;align-items:center;gap:10px;min-width:0}
.logo-badge{width:34px;height:34px;border-radius:9px;background:var(--ac);color:var(--ac-ink);display:grid;place-items:center;flex-shrink:0;font:800 17px var(--font-display)}
.logo-text h1{font-size:17px;line-height:1.05;white-space:nowrap}
.logo-text span{display:block;font-size:10px;font-weight:800;letter-spacing:.12em;text-transform:uppercase;color:var(--text-3);margin-top:2px;white-space:nowrap}
.top-actions{margin-left:auto;display:flex;align-items:center;gap:8px}
.status-pill{display:inline-flex;align-items:center;gap:7px;padding:6px 11px;border-radius:99px;background:var(--surface);border:1px solid var(--border);font-size:11px;font-weight:800;color:var(--text-2);white-space:nowrap;max-width:42vw;overflow:hidden;text-overflow:ellipsis}
.status-pill .dot{width:7px;height:7px;border-radius:50%;background:var(--warn);flex-shrink:0}
.status-pill.ok{color:var(--ok);background:var(--ok-bg);border-color:transparent}.status-pill.ok .dot{background:var(--ok)}
.status-pill.loading .dot{width:12px;height:12px;background:transparent;border:2px solid var(--surface-3);border-top-color:var(--ac);animation:syncSpin .8s linear infinite}
.sync-loading{display:flex;flex-direction:column;align-items:center;gap:12px}
.sync-spinner{width:38px;height:38px;border-radius:50%;border:4px solid var(--surface-3);border-top-color:var(--ac);animation:syncSpin .8s linear infinite}
@keyframes syncSpin{to{transform:rotate(360deg)}}
.icon-act{width:38px;height:38px;border-radius:var(--r-sm);border:1px solid var(--border);background:var(--surface);color:var(--text-2);display:inline-grid;place-items:center;flex-shrink:0}
.icon-act:active{background:var(--surface-3)}.icon-act.danger{background:var(--bad-bg);color:var(--bad);border-color:transparent}
.workspace{max-width:900px;margin:0 auto;padding:14px 14px calc(var(--nav-h) + 28px + env(safe-area-inset-bottom))}
.view{display:none}.view.active{display:block;animation:fi .14s ease-out}
@keyframes fi{from{opacity:0;transform:translateY(3px)}to{opacity:1;transform:none}}
.box{background:var(--surface);border:1px solid var(--border);border-radius:var(--r-lg);padding:16px;margin-bottom:12px}
.box-head{display:flex;align-items:center;gap:12px;margin-bottom:14px}.grow{flex:1;min-width:0}
.box-head h2{font-size:16px;line-height:1.2}.box-head p,.muted{font-size:12.5px;color:var(--text-2)}
.icon-tile{width:40px;height:40px;border-radius:12px;background:var(--ac);color:var(--ac-ink);display:grid;place-items:center;flex-shrink:0}
.btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:44px;padding:0 15px;border-radius:var(--r-md);border:1px solid transparent;background:var(--surface-3);color:var(--text);font-size:13.5px;font-weight:800;text-align:center;line-height:1.2}
.btn:active{transform:scale(.98)}.btn:disabled{opacity:.45;pointer-events:none}
.btn-accent{background:var(--ac);color:var(--ac-ink)}.btn-contrast{background:var(--text);color:var(--bg)}
.btn-muted{background:var(--surface);border-color:var(--border-strong)}.btn-danger{background:var(--bad-bg);color:var(--bad)}
.btn-xs{min-height:37px;padding:0 11px;font-size:12.5px;border-radius:var(--r-sm)}.btn-full{width:100%}
.btn-row{display:flex;gap:8px;flex-wrap:wrap}.btn-row .btn{flex:1 1 auto}.btn-ai-outline{background:var(--surface);border-color:var(--ac);color:var(--ac)}.detail-actions{flex-wrap:nowrap}.detail-actions .btn{flex:1 1 0;min-width:0;padding:0 6px;font-size:12.5px}
.fld{margin-bottom:12px}.fld>label{display:block;font-size:11px;font-weight:800;letter-spacing:.07em;text-transform:uppercase;color:var(--text-3);margin-bottom:6px}
.inp{width:100%;min-height:46px;padding:0 13px;border-radius:var(--r-md);border:1.5px solid var(--border);background:var(--surface-2);color:var(--text);font-weight:650;outline:0;appearance:none;-webkit-appearance:none}
.inp:focus{border-color:var(--ac);background:var(--surface)}
.toolbar{display:grid;gap:10px;margin-bottom:12px}
.search-wrap{position:relative}.search-wrap .i{position:absolute;left:12px;top:50%;transform:translateY(-50%);width:17px;height:17px;color:var(--text-3)}
.search-wrap .inp{padding-left:38px;min-height:42px}
.stats{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-bottom:12px}
.stat{background:var(--surface);border:1px solid var(--border);border-radius:var(--r-md);padding:10px 11px;min-width:0}
.stat b{display:block;font:800 20px/1 var(--font-display)}.stat span{display:block;font-size:10.5px;font-weight:800;color:var(--text-3);text-transform:uppercase;letter-spacing:.05em;margin-top:4px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
.catalog-bar{display:flex;align-items:center;justify-content:space-between;gap:10px;margin:2px 0 10px}
.catalog-bar>span{font-size:12.5px;font-weight:800;color:var(--text-2)}
.view-toggle{display:flex;gap:3px;padding:3px;background:var(--surface-2);border:1px solid var(--border);border-radius:11px}
.view-toggle button{border:0;background:none;color:var(--text-2);font:inherit;font-weight:800;font-size:12px;padding:6px 11px;border-radius:8px;cursor:pointer;display:inline-flex;align-items:center;gap:6px}
.view-toggle button.on{background:var(--surface);color:var(--text);box-shadow:0 1px 2px rgba(0,0,0,.08)}
.view-toggle svg{width:15px;height:15px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
.list-view{display:grid;gap:9px}
.list-view .car-card{display:flex;align-items:stretch;text-align:left}
.list-view .car-thumb{width:108px;flex:0 0 108px;aspect-ratio:auto;min-height:98px}
.list-view .car-meta{flex:1;min-width:0}
.list-view .car-name{white-space:normal;overflow-wrap:anywhere}
.list-view .dots{max-width:260px}
@media(min-width:980px){.list-view{grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}.list-view .car-thumb{width:150px;flex-basis:150px}}
.car-card{background:var(--surface);border:1px solid var(--border);border-radius:var(--r-lg);overflow:hidden;text-align:left;padding:0;width:100%}
.car-card:active{transform:scale(.99)}
.car-thumb{aspect-ratio:4/3;background:var(--stage-bg);display:grid;place-items:center;color:#fff;overflow:hidden}
.car-thumb img{width:100%;height:100%;object-fit:cover;display:block}
.car-meta{padding:10px 11px 11px}
.car-name{font:800 14px/1.25 var(--font-display);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.badge{display:inline-flex;align-items:center;gap:5px;border-radius:99px;padding:4px 8px;font-size:10.5px;font-weight:850;background:var(--surface-2);color:var(--text-2);margin-top:7px;max-width:100%}
.badge.ok{background:var(--ok-bg);color:var(--ok)}.badge.warn{background:var(--warn-bg);color:var(--warn)}.badge.bad{background:var(--bad-bg);color:var(--bad)}
.dots{display:flex;gap:5px;margin-top:9px}
.dot-side{flex:1;text-align:center;font-size:9.5px;font-weight:900;color:var(--text-3);border:1px solid var(--border);border-radius:7px;padding:3px 0;background:var(--surface-2)}
.dot-side.assigned{color:var(--warn);border-color:rgba(245,158,11,.45);background:var(--warn-bg)}
.dot-side.checked{color:var(--ok);border-color:transparent;background:var(--ok-bg)}
.dot-side.optional{opacity:.72}.dot-side.optional.assigned{color:var(--text-2);border-color:var(--border-strong);background:var(--surface-3);opacity:1}.dot-side.optional.checked{opacity:1}
.missing-info{display:block;margin-top:7px;font-size:11px;line-height:1.35;color:var(--text-2);font-weight:650}
.car-card{position:relative}.car-card.selected{outline:3px solid var(--ac);outline-offset:-3px}
.select-check{position:absolute;top:8px;right:8px;z-index:2;width:28px;height:28px;border-radius:50%;display:grid;place-items:center;background:var(--surface);color:var(--text-2);border:1.5px solid var(--border-strong);font-weight:900;box-shadow:0 4px 14px rgba(0,0,0,.18)}
.car-card.selected .select-check{background:var(--ac);color:#fff;border-color:transparent}
.send-bar{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(var(--nav-h) + 18px + env(safe-area-inset-bottom));z-index:45;width:min(712px,calc(100vw - 48px));display:flex;gap:8px;align-items:center;margin:0;padding:10px;border:1px solid var(--border);border-radius:var(--r-lg);background:var(--surface);box-shadow:0 12px 30px rgba(0,0,0,.18)}
.send-bar[hidden]{display:none}.send-bar b{flex:1;min-width:0}
:host(.select-mode) #view-catalog{padding-bottom:112px}
@media(max-width:430px){.send-bar{flex-wrap:wrap}.send-bar b{flex:1 1 100%}.send-bar .btn{flex:1 1 auto}}
@media(min-width:980px){.send-bar{bottom:12px;width:min(1640px,calc(100vw - 80px))}:host(.select-mode) #view-catalog{padding-bottom:84px}}
.empty{border:1.5px dashed var(--border-strong);border-radius:var(--r-lg);padding:34px 18px;text-align:center;color:var(--text-2);background:var(--surface)}
.skel-note{text-align:center;color:var(--text-2);font-size:12.5px;font-weight:750;margin:2px 0 10px}
.skel-card{pointer-events:none}
.skel-thumb{background:var(--surface-3)}
.skel-line{display:block;border-radius:6px;background:var(--surface-3)}
.skel-name{width:82%;height:15px}
.skel-badge{width:46%;height:19px;border-radius:99px;margin-top:8px}
.skel-dots{display:flex;gap:5px;margin-top:10px}
.skel-dots i{flex:1;height:19px;border-radius:7px;background:var(--surface-3)}
.skel-num{display:block;width:34px;height:20px;border-radius:6px;background:var(--surface-3)}
.skel-thumb,.skel-line,.skel-dots i,.skel-num{background-image:linear-gradient(100deg,transparent 35%,rgba(255,255,255,.55) 50%,transparent 65%);background-size:220% 100%;animation:skelShimmer 1.25s ease-in-out infinite}
@keyframes skelShimmer{from{background-position:180% 0}to{background-position:-80% 0}}
@media(prefers-reduced-motion:reduce){.skel-thumb,.skel-line,.skel-dots i,.skel-num{animation:none}}
.empty b{display:block;font:800 17px var(--font-display);color:var(--text);margin-bottom:5px}
.list{display:grid;gap:9px}
.row-card{display:flex;gap:11px;align-items:center;background:var(--surface);border:1px solid var(--border);border-radius:var(--r-lg);padding:10px}
.row-thumb{width:74px;aspect-ratio:4/3;border-radius:10px;object-fit:cover;background:var(--stage-bg);flex-shrink:0}
.row-title{font:800 14px var(--font-display);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.dock-nav{position:fixed;left:0;right:0;bottom:0;z-index:50;height:calc(var(--nav-h) + env(safe-area-inset-bottom));padding:6px 10px calc(6px + env(safe-area-inset-bottom));display:flex;gap:4px;background:var(--surface);border-top:1px solid var(--border)}
.dock-btn{flex:1;border:0;background:none;border-radius:12px;color:var(--text-2);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;font-size:10.5px;font-weight:800;position:relative}
.dock-btn.on{background:rgba(var(--ac-rgb),.12);color:var(--text)}.dock-btn.on .i{color:var(--ac)}
.counter{position:absolute;top:3px;right:calc(50% - 24px);min-width:18px;height:18px;padding:0 5px;border-radius:99px;background:var(--bad);color:#fff;font-size:10px;display:grid;place-items:center}
/* Modal Showroom sudah digabung ke core.js/style.css (#srSheet).
   Di sini tinggal kepala lightbox foto. */
.sheet-head{display:flex;align-items:center;gap:10px;margin-bottom:12px}
.sheet-head h2{font-size:17px;line-height:1.15}.sheet-head p{font-size:12.5px;color:var(--text-2);margin-top:3px}
.progress-wrap{height:9px;background:var(--surface-3);border-radius:99px;overflow:hidden;margin:12px 0}
.progress-bar{height:100%;width:0;background:var(--ac);border-radius:99px;transition:width .18s}
.toast{position:fixed;left:50%;bottom:calc(var(--nav-h) + 18px + env(safe-area-inset-bottom));transform:translate(-50%,16px);z-index:140;background:var(--text);color:var(--bg);padding:11px 15px;border-radius:12px;font-size:13px;font-weight:800;opacity:0;pointer-events:none;transition:.18s;max-width:min(92vw,560px);text-align:center;box-shadow:0 12px 34px rgba(0,0,0,.28)}
.toast.show{opacity:1;transform:translate(-50%,0)}.toast.err{background:var(--bad);color:#fff}
.lightbox{position:fixed;inset:0;z-index:130;background:var(--bg);display:none;flex-direction:column;padding:calc(env(safe-area-inset-top) + 12px) 14px calc(env(safe-area-inset-bottom) + 16px)}
.lightbox.open{display:flex}.lightbox img{width:100%;flex:1;min-height:0;object-fit:contain;border-radius:14px;background:var(--stage-bg)}
/* gaya isi modal Showroom ada di style.css (#srSheet) */
.settings-grid{display:grid;gap:12px}
.kv{display:flex;justify-content:space-between;gap:14px;padding:9px 0;border-bottom:1px dashed var(--border);font-size:13px}.kv:last-child{border-bottom:0}.kv b{text-align:right;overflow-wrap:anywhere}
code{font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:12px;background:var(--surface-2);padding:2px 6px;border-radius:6px}

/* Katalog mobile ringkas: info di atas, search di bawahnya */
.toolbar{grid-template-columns:1fr}
.toolbar .btn-row{display:grid;grid-template-columns:repeat(2,1fr);gap:7px}
.toolbar .btn-row .btn{min-height:42px;padding:0 8px;font-size:12.5px}
.list,.row-card{max-width:100%}
.row-card{flex-wrap:wrap}
.row-card .grow{flex:1 1 150px}
.row-card .btn{flex:1 1 118px;min-width:0}
.search-row{display:grid;grid-template-columns:minmax(0,1fr) 112px;gap:8px}
.filter-btn{min-height:42px;padding:0 10px;gap:6px}
.filter-btn .i{width:16px;height:16px}
.filter-btn.on{border-color:var(--ac);background:rgba(var(--ac-rgb),.12);color:var(--text)}
.filter-badge{min-width:19px;height:19px;padding:0 5px;border-radius:99px;background:var(--ac);color:var(--ac-ink,#fff);font-size:11px;font-weight:900;display:inline-grid;place-items:center}
.filter-badge[hidden]{display:none}
.active-filters{display:flex;flex-wrap:wrap;gap:6px}
.active-filters:not(:empty){margin-top:8px}
.ac-chip{display:inline-flex;align-items:center;gap:6px;border:1px solid rgba(var(--ac-rgb),.45);background:rgba(var(--ac-rgb),.12);color:var(--text);border-radius:99px;padding:6px 10px;font-size:12px;font-weight:800}
.ac-chip span{opacity:.55;font-weight:900}
.ac-chip.reset{border-color:var(--border);background:var(--surface);color:var(--text-2)}
.top-back{text-decoration:none;font-size:20px;font-weight:900}
/* gaya editor sisi/kalibrasi/preview ada di style.css (#srSheet) */
/* Progress full-screen */

.progress-overlay{position:fixed;inset:0;z-index:260;display:none;align-items:center;justify-content:center;padding:22px;background:rgba(3,5,9,.62);backdrop-filter:blur(7px);-webkit-backdrop-filter:blur(7px);touch-action:none;overscroll-behavior:contain}
.progress-overlay.open{display:flex}
.progress-card{width:min(420px,100%);background:var(--bg);border:1px solid var(--border);border-radius:20px;padding:22px 20px;text-align:center;box-shadow:0 24px 60px rgba(0,0,0,.35)}
.progress-card h2{font-size:19px;margin-bottom:5px}
.progress-card .progress-msg{font-size:13px;color:var(--text-2);min-height:19px;overflow-wrap:anywhere}
.progress-pct{font:800 44px/1.1 var(--font-display);margin:12px 0 2px}
.progress-counts{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:14px}
.progress-counts div{background:var(--surface);border:1px solid var(--border);border-radius:12px;padding:10px 6px}
.progress-counts b{display:block;font:800 20px/1 var(--font-display)}
.progress-counts span{display:block;font-size:10.5px;font-weight:800;color:var(--text-3);text-transform:uppercase;letter-spacing:.05em;margin-top:4px}
.progress-stop{margin-top:16px;width:100%}
.wait-overlay{position:fixed;inset:0;z-index:280;display:none;align-items:center;justify-content:center;padding:22px;background:rgba(3,5,9,.55);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);touch-action:none;overscroll-behavior:contain}
.wait-overlay.open{display:flex}
.wait-card{width:min(340px,100%);background:var(--bg);border:1px solid var(--border);border-radius:20px;padding:24px 20px;text-align:center;box-shadow:0 24px 60px rgba(0,0,0,.35)}
.wait-card h2{font-size:18px;margin:14px 0 5px}
.wait-card p{font-size:13px;color:var(--text-2);overflow-wrap:anywhere}
.spinner{width:46px;height:46px;margin:0 auto;border-radius:50%;border:5px solid var(--surface-3);border-top-color:var(--ac);animation:wait-spin .8s linear infinite}
@keyframes wait-spin{to{transform:rotate(360deg)}}
@media(max-width:430px){.stats{grid-template-columns:repeat(4,1fr);gap:6px}.stat{padding:8px 7px}.stat b{font-size:17px}.stat span{font-size:8.5px;letter-spacing:0}.logo-text span{display:none}.status-pill{max-width:34vw}.grid{gap:8px}.car-meta{padding:9px}}
@media(min-width:980px){
 
 .topbar{position:relative;flex:0 0 auto}
 .topbar-inner{max-width:none;padding:0 20px}
 .logo-text span{display:block}
 .dock-nav{left:50%;right:auto;top:calc(env(safe-area-inset-top) + (var(--top-h) - 38px)/2);bottom:auto;transform:translateX(-50%);width:auto;height:38px;flex-direction:row;align-items:stretch;padding:3px;gap:2px;border:0;border-radius:11px;background:var(--surface-2);z-index:60}
 .dock-btn{flex:0 0 auto;flex-direction:row;padding:0 14px;gap:7px;border-radius:8px;font-size:12.5px}
 .dock-btn.on{background:var(--text);color:var(--bg)}.dock-btn.on .i{color:var(--ac)}
 .counter{top:-7px;right:-7px}
 .workspace{flex:1 1 auto;min-height:0;width:100%;max-width:1680px;margin:0 auto;padding:16px 20px 18px;overflow:hidden;display:flex;flex-direction:column}
 .view.active{flex:1 1 auto;min-height:0;overflow-y:auto;padding-right:2px;overscroll-behavior:contain}
 .toolbar{grid-template-columns:auto minmax(0,1fr);align-items:center}
 .toolbar .btn-row{display:flex;justify-content:flex-start;flex-wrap:nowrap}.toolbar .btn-row .btn{flex:0 0 auto;min-height:40px;padding:0 14px}
 .search-row{grid-template-columns:minmax(280px,520px) 210px;min-width:0}
 .stats{grid-template-columns:repeat(4,minmax(150px,240px))}
 .grid{grid-template-columns:repeat(auto-fill,minmax(245px,1fr));gap:14px}
 .car-card:hover{border-color:var(--border-strong)}
 .settings-grid{grid-template-columns:repeat(2,minmax(0,1fr));align-items:start}

 .toast{bottom:24px}
}
@media(prefers-reduced-motion:reduce){*,*::before,*::after{animation:none!important;transition:none!important}}

/* ===== TAMBAHAN INTEGRASI (sub-tab + posisi di dalam aplikasi) ===== */
:host{display:block}
.sr-bar{display:flex;flex-wrap:nowrap;align-items:center;justify-content:space-between;gap:8px 10px;width:100%;max-width:900px;margin:0 auto;padding:12px 14px 0}
.sr-tabs{display:flex;gap:3px;padding:3px;background:var(--surface-2);border:1px solid var(--border);border-radius:12px;min-width:0}
.sr-tab{border:0;background:none;color:var(--text-2);font:inherit;font-weight:700;font-size:13px;padding:7px 13px;border-radius:9px;cursor:pointer;display:inline-flex;align-items:center;gap:6px;position:relative;white-space:nowrap;min-width:0}
.sr-bar .status-pill{flex:0 0 auto;margin-left:auto}
.sr-tab.on{background:var(--surface);color:var(--text);box-shadow:0 1px 2px rgba(0,0,0,.08)}
.sr-tab .counter{position:static;top:auto;right:auto}
@media(max-width:430px){.sr-bar{padding:10px 12px 0;gap:8px}.sr-tabs{flex:1 1 auto}.sr-tab{flex:1 1 0;justify-content:center;padding:7px 5px;font-size:12.5px}.sr-bar .status-pill{margin-left:0;font-size:11px;padding:5px 9px;white-space:nowrap;max-width:none}}
@media(min-width:980px){.sr-bar{max-width:1680px;padding:14px 20px 0;justify-content:flex-start;gap:12px}.workspace{padding-top:12px}}
`;
const HTML = `<div class="sr-bar">
 <div class="sr-tabs" role="tablist" aria-label="Menu Showroom">
  <button class="sr-tab on" type="button" data-view="catalog">Katalog</button>
  <button class="sr-tab" type="button" data-view="queue">Antrean<span class="counter" id="queueCounter" hidden>0</span></button>
  <button class="sr-tab" type="button" data-view="trash">Sampah</button>
 </div>
 <span class="status-pill loading" id="syncPill"><span class="dot"></span><span id="syncText">Menyinkronkan…</span></span>
</div>
<main class="workspace">
 <section class="view active" id="view-catalog">
  <div class="stats" id="stats"></div>
  <div class="toolbar">
   <div class="btn-row">
    <button class="btn btn-accent btn-xs" id="importPhotoBtn" type="button">Import Foto</button>
    <button class="btn btn-muted btn-xs" id="importZipBtn" type="button">Import ZIP</button>
   </div>
   <div class="search-row">
    <div class="search-wrap"><svg class="i" viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg><input class="inp" id="searchInput" type="search" placeholder="Cari tipe mobil…"></div>
    <button class="btn btn-muted filter-btn" id="filterBtn" type="button"><svg class="i" viewBox="0 0 24 24"><path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/></svg>Filter<span class="filter-badge" id="filterBadge" hidden>0</span></button>
   </div>
   <div class="active-filters" id="activeFilters"></div>
  </div>
  <div id="catalogHost"></div>
  <div class="send-bar" id="sendBar" hidden>
   <b id="sendBarText">Pilih mobil untuk dihapus ke Sampah</b>
   <button class="btn btn-muted btn-xs" id="cancelSendBtn" type="button">Batal</button>
   <button class="btn btn-danger btn-xs" id="deleteSelectedBtn" type="button" disabled>Hapus</button>
   </div>
 </section>

 <section class="view" id="view-queue">
  <section class="box"><div class="box-head"><span class="icon-tile">≡</span><div class="grow"><h2>Antrean Beres-Beres</h2><p>Status hanya info. Mobil tetap bisa dipakai walaupun belum rapi.</p></div></div>
  <div class="btn-row"><button class="btn btn-contrast" id="queueAiBtn" type="button">AI Massal 4 Sisi</button></div></section>
  <div class="list" id="queueList"></div>
 </section>

 <section class="view" id="view-trash">
  <section class="box"><div class="box-head"><span class="icon-tile">⌫</span><div class="grow"><h2>Tempat Sampah</h2><p>Mobil terhapus bisa dikembalikan. Hapus permanen tidak bisa dibatalkan.</p></div></div></section>
  <div class="list" id="trashList"></div>
 </section>

</main>
<input type="file" id="zipInput" accept=".zip,application/zip" hidden>
<input type="file" id="backupInput" accept=".zip,application/zip" hidden>
<input type="file" id="photoInput" accept="image/*" multiple hidden>

<div class="lightbox" id="lightbox"><div class="sheet-head"><div class="grow"><h2 id="lightboxTitle">Preview</h2></div><button class="icon-act" id="lightboxClose" type="button" aria-label="Tutup"><svg class="i" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg></button></div><img id="lightboxImg" alt="Preview foto mobil"></div>
<div class="progress-overlay" id="progressOverlay" role="alertdialog" aria-modal="true" aria-labelledby="progressTitle">
 <div class="progress-card">
  <h2 id="progressTitle">Memproses</h2>
  <p class="progress-msg" id="progressText"></p>
  <div class="progress-pct" id="progressPct">0%</div>
  <div class="progress-wrap"><div class="progress-bar" id="progressBar"></div></div>
  <div class="progress-counts">
   <div><b id="progressDone">0</b><span>Selesai</span></div>
   <div><b id="progressLeft">0</b><span>Belum</span></div>
   <div><b id="progressTotal">0</b><span>Total</span></div>
  </div>
  <button class="btn btn-danger progress-stop" id="progressStopBtn" type="button" data-action="stop-ai" hidden>Stop</button>
 </div>
</div>
<div class="wait-overlay" id="waitOverlay" role="alertdialog" aria-modal="true" aria-labelledby="waitTitle"><div class="wait-card"><div class="spinner" aria-hidden="true"></div><h2 id="waitTitle">Tunggu sebentar</h2><p id="waitText">Mengambil data dari server…</p></div></div>
<div class="toast" id="toast"></div>
`;
export function init() {
  if (inited) return; inited = true;
  const hostEl = document.getElementById('srHost');
  const root = hostEl.attachShadow({ mode: 'open' });
  root.innerHTML = '<style>' + CSS + '</style><link rel="stylesheet" href="./css/persona-5.css"><link rel="stylesheet" href="./css/naruto.css"><link rel="stylesheet" href="./css/uchiha.css"><link rel="stylesheet" href="./css/tema-umum.css"><link rel="stylesheet" href="./css/tema-bg.css">' + HTML;
  /* tema: salin data-theme dari <html> ke host supaya CSS showroom ikut berganti */
  const syncTheme = () => { const t = document.documentElement.getAttribute('data-theme'); if (t) hostEl.setAttribute('data-theme', t); else hostEl.removeAttribute('data-theme'); };
  const syncSkin = () => { syncTheme(); hostEl.toggleAttribute('data-skin', false); const k = document.documentElement.getAttribute('data-skin'); if (k) hostEl.setAttribute('data-skin', k); };
  syncSkin(); new MutationObserver(syncSkin).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'data-skin'] });
  /* listener "dokumen": dipasang di dalam showroom, di kartu Setelan,
     dan di modal Showroom milik core (#srSheet, di luar Shadow DOM) */
  const settingsEl = document.getElementById('panel-settings');
  const srSheetEl = document.getElementById('srSheet');
  const onDoc = (type, fn, opts) => { root.addEventListener(type, fn, opts); if (settingsEl) settingsEl.addEventListener(type, fn, opts); if (srSheetEl) srSheetEl.addEventListener(type, fn, opts); };
const $=id=>root.getElementById(id)||document.getElementById(id);
const VIEWS=["depan","kiri","kanan","belakang"];
const VIEW_LABEL={depan:"Depan",kiri:"Kiri",kanan:"Kanan",belakang:"Belakang"};
const PLATE_W=230,PLATE_H=75,REF_W=600;
const FILTERS=[["all","Semua"],["side","Perlu Atur Sisi"],["calib","Perlu Kalibrasi AI"],["ready","Rapi"]];
const AI_MODELS={
 gemini:[["gemini-3.8-flash","Gemini 3.8 Flash (Rekomendasi)"],["gemini-3.5-flash-lite","Gemini 3.5 Flash Lite"],["gemini-2.5-flash","Gemini 2.5 Flash"]],
 openai:[["gpt-4o-mini","GPT-4o Mini"],["gpt-4o","GPT-4o"]],
 anthropic:[["claude-haiku-5-5","Claude Haiku 5.5 (Cepat)"],["claude-sonnet-5-5","Claude Sonnet 5.5"],["claude-3-haiku-20240307","Claude 3 Haiku"],["claude-3-5-sonnet-20240620","Claude 3.5 Sonnet"]],
 groq:[["llama-3.2-11b-vision-preview","Llama 3.2 11B Vision"],["llama-3.2-90b-vision-preview","Llama 3.2 90B Vision"]],
 openrouter:[["meta-llama/llama-3.2-11b-vision-instruct:free","Llama 3.2 11B (Free)"],["qwen/qwen-2-vl-7b-instruct:free","Qwen 2 VL 7B (Free)"],["google/gemini-flash-1.5:free","Gemini Flash 1.5 (Free)"]],
 zhipu:[["glm-4v-flash","GLM-4V Flash (Free)"],["glm-4v-plus","GLM-4V Plus"]],
 ovh:[["Qwen2.5-VL-72B-Instruct","Qwen 2.5 VL 72B"],["Mistral-Small-3.2-24B-Instruct-2506","Mistral Small 3.2"]]
};
const AI_PLATE_PROMPT='Deteksi plat nomor kendaraan pada gambar ini. Kembalikan HANYA format JSON murni tanpa markdown: {"ymin": 10, "xmin": 20, "ymax": 30, "xmax": 40}. Kotak harus RAPAT ke tepi luar plat, tanpa bumper, tanpa bayangan, tanpa spasi di luar bingkai. \'ymin/xmin/ymax/xmax\' adalah koordinat kotak plat dalam skala 0-1000 relatif ke foto utuh yang dikirim, bukan foto crop. Jika plat tidak ada, isi koordinat dengan -1. Jangan deteksi merk atau tipe mobil.';

const state={cars:[],filter:"all",query:"",colors:[],bodies:[],extra:"all",urgent:false,sort:"unfinished",layout:localStorage.getItem("srLayout")==="list"?"list":"grid",view:"catalog",mode:"local",syncing:true,firebaseReady:false,firebaseLoading:false,firebaseError:"",firebasePromise:null,firebaseConfig:null,user:null,unsubscribe:null,selectedId:"",editorTab:"side",calibSide:"depan",dirtyPhotos:new Map(),saveTimers:new Map(),savingCars:new Map(),aiAbort:null,aiCancel:false,importDraft:null,photoPick:null,manualDraft:null,selectMode:false,selectedSend:new Set(),manualPendingName:"",offlineWarned:false,pendingRender:false,pendingSync:new Set(),pendingTimers:new Map(),syncingPending:false,catalogReady:false,skeletonOn:false,slowSync:false,skeletonTimer:0,slowTimer:0};
const clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const esc=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const uid=()=> (crypto.randomUUID?crypto.randomUUID():"id-"+Date.now().toString(36)+"-"+Math.random().toString(36).slice(2,10));
const normName=s=>String(s||"").trim().toLowerCase().replace(/\s+/g," ");
const normSearch=s=>String(s||"").toLowerCase().replace(/[-_\/.,]+/g," ").replace(/\s+/g," ").trim();
const matchesSearch=(name,query)=>{const q=normSearch(query);if(!q)return true;const target=normSearch(name),rapat=target.replace(/ /g,"");return q.split(" ").every(kata=>target.includes(kata)||rapat.includes(kata))};
const clone=o=>JSON.parse(JSON.stringify(o));
let toastTimer=0;
function toast(msg,err){const t=$("toast");t.textContent=msg;t.className="toast show"+(err?" err":"");clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.className="toast",3200)}
function defaultCalibration(){return{left:"50%",top:"80%",scale:100,rotate:0,skewX:0,skewY:0,noise:30,blur:0,radius:7,borderThickness:3,nopolSize:50,tahunSize:25,tinggi:100,tahunTinggi:80,thickness:0,autofit:true,showLogo:true,nopolY:4,tahunY:-8.5,showDot:true,showFrame:false,emboss:false,lebarNopol:85,frameW:105,frameH:125,hidden:false,logoX:-2,logoY:-30,logoW:104,logoH:150,source:"none",checked:false,aiDone:false,aiStatus:"none",updatedAt:null}}
function normalizeCar(raw){
 const car=Object.assign({id:uid(),name:"Mobil Baru",nameSource:"gudang",createdAt:Date.now(),updatedAt:Date.now(),deletedAt:null,version:1,sideArranged:false,photos:[]},raw||{});
 const rawPhotos=(car.photos&&car.photos.length?car.photos:(car.photosMeta||[]));
 car.photos=rawPhotos.map(p=>Object.assign({id:uid(),fileName:"foto.jpg",side:null,img:null,thumb:"",hash:"",createdAt:Date.now()},p,{calibration:Object.assign(defaultCalibration(),p.calibration||{})}));
 car.photos.forEach(p=>{
  if(p.calibration.source==="ai")p.calibration.aiDone=true;
  if((p.side==="kiri"||p.side==="kanan")&&p.calibration.source==="none"&&!p.calibration.aiDone)p.calibration.hidden=true;
 });
 if(!raw||raw.sideArranged===undefined)car.sideArranged=VIEWS.every(v=>car.photos.some(p=>p.side===v));
 else car.sideArranged=!!raw.sideArranged;
 delete car.photosMeta;
 return car;
}
function carById(id){return state.cars.find(c=>c.id===id)}
function photoBySide(car,side){return car.photos.find(p=>p.side===side)}
function activeCars(){return state.cars.filter(c=>!c.deletedAt)}
function trashCars(){return state.cars.filter(c=>c.deletedAt)}
function sideComplete(car){return VIEWS.every(v=>photoBySide(car,v))}
function sideArranged(car){return !!car.sideArranged||sideComplete(car)&&car.sideArranged===undefined}
function calibAiDone(car,side){const p=photoBySide(car,side);return !!(p&&p.calibration&&(p.calibration.aiDone||p.calibration.source==="ai"))}
function applySidePlateDefault(p){if(p&&p.calibration&&p.calibration.source==="none"&&!p.calibration.aiDone)p.calibration.hidden=(p.side==="kiri"||p.side==="kanan")}
function carStatus(car){
 if(!sideArranged(car))return{key:"side",label:"Perlu Atur Sisi",cls:"warn",rank:0};
 if(!(calibAiDone(car,"depan")&&calibAiDone(car,"belakang")))return{key:"calib",label:"Perlu Kalibrasi AI",cls:"warn",rank:1};
 return{key:"ready",label:"Rapi",cls:"ok",rank:4};
}
function carColor(car){
 const kata=String(car&&car.name||"").toLowerCase().replace(/[^a-z0-9]+/g," ").trim().split(" ").filter(Boolean);
 const map={hitam:"Hitam",black:"Hitam",putih:"Putih",white:"Putih",silver:"Silver",perak:"Silver",abu:"Abu-abu",abuabu:"Abu-abu",abu2:"Abu-abu",grey:"Abu-abu",gray:"Abu-abu",merah:"Merah",red:"Merah",maroon:"Maroon",biru:"Biru",blue:"Biru",hijau:"Hijau",green:"Hijau",kuning:"Kuning",yellow:"Kuning",oranye:"Oranye",orange:"Oranye",coklat:"Coklat",cokelat:"Coklat",brown:"Coklat",gold:"Gold",emas:"Gold",krem:"Krem",cream:"Krem",pink:"Pink",ungu:"Ungu",purple:"Ungu",tosca:"Tosca",toska:"Tosca",bronze:"Bronze",beige:"Beige"};
 const warna=[];
 for(let i=0;i<kata.length&&warna.length<3;i++){
  if(kata[i]==="abu"&&kata[i+1]==="abu"){if(warna[warna.length-1]!=="Abu-abu")warna.push("Abu-abu");i++;continue}
  const w=map[kata[i]];
  if(w&&warna[warna.length-1]!==w)warna.push(w);
 }
 return warna.join(" ");
}
function carKaroseri(car){
 const nama=String(car&&car.name||"");
 const teks=" "+nama.toLowerCase().replace(/[^a-z0-9]+/g," ").trim().replace(/\s+/g," ")+" ";
 const daftar=[["box freeze","Box Freeze"],["bok freeze","Box Freeze"],["box freez","Box Freeze"],["box freezer","Box Freeze"],["box frozen","Box Freeze"],["box pendingin","Box Freeze"],["reefer","Box Freeze"],["box biasa","Box Biasa"],["bok biasa","Box Biasa"],["box aluminium","Box Aluminium"],["box alumunium","Box Aluminium"],["box besi","Box Besi"],["box kayu","Box Kayu"],["wing box","Wingbox"],["wingbox","Wingbox"],["bak terbuka","Bak Terbuka"],["bak kayu","Bak Kayu"],["bak besi","Bak Besi"],["losbak","Losbak"],["blind van","Blind Van"],["flat deck","Flat Deck"],["flatdeck","Flat Deck"],["double cabin","Double Cabin"],["single cabin","Single Cabin"],["pick up","Pick Up"],["pickup","Pick Up"],["dump truck","Dump"],["car carrier","Car Carrier"],["self loader","Self Loader"],["box","Box"],["bak","Bak"],["dump","Dump"],["tangki","Tangki"],["chassis","Chassis"],["sasis","Chassis"],["crane","Crane"],["mixer","Mixer"],["towing","Towing"],["minibus","Minibus"],["microbus","Microbus"],["ambulance","Ambulans"],["ambulans","Ambulans"]];
 for(const pasangan of daftar)if(teks.includes(" "+pasangan[0]+" "))return pasangan[1];
 const pisah=nama.split(/\s+-\s+/);
 if(pisah.length>=3){
  const akhir=pisah[pisah.length-1].trim();
  const kata=akhir.toLowerCase().replace(/[^a-z0-9]+/g," ").trim().split(" ").filter(Boolean);
  const akhiranWarna=["metalik","metallic","mutiara","pearl","mica","doff","matte","glossy","solid","tua","muda"];
  if(kata.length>=1&&kata.length<=3&&!carColor({name:akhir})&&!kata.some(k=>akhiranWarna.includes(k))&&kata.some(k=>/[a-z]/.test(k)))return kata.map(k=>k.charAt(0).toUpperCase()+k.slice(1)).join(" ");
 }
 return "";
}
function filterCounts(){
 const hitung=fn=>{const m=new Map();activeCars().forEach(c=>{const v=fn(c);if(v)m.set(v,(m.get(v)||0)+1)});return m};
 const warnaCount=hitung(carColor),bodyCount=hitung(carKaroseri);
 state.colors=state.colors.filter(v=>warnaCount.has(v));
 state.bodies=state.bodies.filter(v=>bodyCount.has(v));
 return{warnaCount,bodyCount};
}
function activeFilterCount(){return (state.urgent?1:0)+(state.filter!=="all"?1:0)+state.colors.length+state.bodies.length+(state.extra!=="all"?1:0)}
function resetFilterState(){state.filter="all";state.colors=[];state.bodies=[];state.extra="all";state.urgent=false;state.sort="unfinished"}
function renderActiveFilters(){
 filterCounts();
 const btn=$("filterBtn"),badge=$("filterBadge"),host=$("activeFilters");
 const n=activeFilterCount();
 if(badge){badge.hidden=!n;badge.textContent=n;}
 if(btn)btn.classList.toggle("on",!!n);
 if(!host)return;
 const chips=[];
 if(state.urgent)chips.push(`<button type="button" class="ac-chip" data-clear="urgent">Perlu Perhatian<span>×</span></button>`);
 if(state.filter!=="all"){const l=(FILTERS.find(([v])=>v===state.filter)||[])[1]||state.filter;chips.push(`<button type="button" class="ac-chip" data-clear="filter">${esc(l)}<span>×</span></button>`);}
 state.colors.forEach(v=>chips.push(`<button type="button" class="ac-chip" data-clear-color="${esc(v)}">Warna: ${esc(v)}<span>×</span></button>`));
 state.bodies.forEach(v=>chips.push(`<button type="button" class="ac-chip" data-clear-body="${esc(v)}">Karoseri: ${esc(v)}<span>×</span></button>`));
 if(state.extra!=="all"){const l={missing:"Kurang Foto",backup:"Ada Cadangan",pending:"Menunggu Sinkron"}[state.extra]||state.extra;chips.push(`<button type="button" class="ac-chip" data-clear="extra">${esc(l)}<span>×</span></button>`);}
 if(n)chips.push(`<button type="button" class="ac-chip reset" data-action="filter-reset">Reset semua</button>`);
 host.innerHTML=chips.join("");
}
function filterModalHtml(){
 const{warnaCount,bodyCount}=filterCounts();
 const cars=activeCars();
 const statusCount={all:cars.length,side:cars.filter(c=>!sideArranged(c)).length,calib:cars.filter(c=>carStatus(c).key==="calib").length,ready:cars.filter(c=>carStatus(c).key==="ready").length};
 const extraCount={missing:cars.filter(c=>carMissingInfo(c).missing.length).length,backup:cars.filter(c=>carMissingInfo(c).backup>0).length,pending:cars.filter(c=>c._pendingSync).length};
 const hex={Hitam:"#171717",Putih:"#ffffff",Silver:"#c7ccd4","Abu-abu":"#8b929c",Merah:"#d92d20",Maroon:"#7a1f2b",Biru:"#2563eb",Hijau:"#16a34a",Kuning:"#f5c518",Oranye:"#f97316",Coklat:"#8a5a33",Gold:"#d4af37",Krem:"#ead9b0",Pink:"#ec4899",Ungu:"#7c3aed",Tosca:"#14b8a6",Bronze:"#b08d57",Beige:"#d6c2a3"};
 const dot=w=>{const p=w.split(" ").map(x=>hex[x]||"#cbd5e1");const bg=p.length>1?`linear-gradient(90deg,${p.map((c,i)=>`${c} ${i*100/p.length}% ${(i+1)*100/p.length}%`).join(",")})`:p[0];return `<span class="f-dot" style="background:${bg}"></span>`};
 const chip=(attr,val,label,aktif,ikon,count)=>`<button type="button" class="fchip${aktif?" on":""}" data-${attr}="${esc(val)}">${ikon||""}${esc(label)}${count==null?"":`<span class="f-count">${count}</span>`}</button>`;
 const grup=(label,isi)=>isi?`<div class="f-group"><div class="f-label"><span>${label}</span></div><div class="f-wrap">${isi}</div></div>`:"";
 const preset=(v,label,aktif)=>`<button type="button" class="preset-btn${aktif?" on":""}" data-preset="${v}">${label}</button>`;
 const warnaGrup=warnaCount.size?grup("Warna Mobil",Array.from(warnaCount.keys()).sort((a,b)=>a.localeCompare(b,"id")).map(w=>chip("color",w,w,state.colors.includes(w),dot(w),warnaCount.get(w))).join("")):"";
 const karoseriGrup=bodyCount.size?grup("Karoseri",Array.from(bodyCount.keys()).sort((a,b)=>a.localeCompare(b,"id")).map(v=>chip("body",v,v,state.bodies.includes(v),'<span class="f-box"></span>',bodyCount.get(v))).join("")):"";
 const hasil=filteredCars().length;
 return `<style>
  .f-head{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:14px}
  .f-head h2{margin:0;font-size:18px;font-weight:900;color:var(--text,#0a0d13)}
  .f-head-act{display:flex;align-items:center;gap:8px}
  .f-reset{border:1px solid rgba(220,38,38,.4);background:transparent;color:#dc2626;border-radius:99px;padding:7px 12px;font-size:12px;font-weight:800;cursor:pointer}
  .f-x{width:34px;height:34px;border:0;border-radius:50%;background:var(--surface-2,#eef1f6);color:var(--text,#0a0d13);display:grid;place-items:center;cursor:pointer}
  .f-x svg{width:16px;height:16px}
  .fmodal{display:grid;gap:16px}
  .f-group{display:grid;gap:8px;min-width:0}
  .f-label{display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:11px;font-weight:800;letter-spacing:.09em;text-transform:uppercase;opacity:.75;color:var(--text,#0a0d13)}
  .presets{display:grid;grid-template-columns:1fr 1fr;gap:8px}
  .preset-btn{border:1px solid var(--border,#dde1e8);background:var(--surface,#fff);color:var(--text-2,#4a5468);border-radius:14px;padding:11px 12px;font-size:12.5px;font-weight:800;text-align:left;cursor:pointer}
  .preset-btn.on{border-color:var(--ac,#f97316);background:rgba(var(--ac-rgb,249,115,22),.12);color:var(--text,#0a0d13)}
  .f-wrap{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:7px}
  .fchip{display:flex;align-items:center;gap:5px;min-width:0;min-height:40px;box-sizing:border-box;border:1px solid var(--border,#dde1e8);background:var(--surface,#fff);color:var(--text-2,#4a5468);border-radius:99px;padding:8px 10px;font-size:12px;font-weight:800;line-height:1.2;text-align:left;cursor:pointer}
  .fchip .f-count{margin-left:auto}
  @media(min-width:700px){.f-wrap{grid-template-columns:repeat(4,minmax(0,1fr))}}
  .fchip:active,.preset-btn:active{transform:scale(.97)}
  .fchip.on{background:var(--text,#0a0d13);color:var(--bg,#fff);border-color:var(--text,#0a0d13)}
  .f-dot{width:11px;height:11px;border-radius:50%;border:1px solid rgba(128,128,128,.4);flex:0 0 auto}
  .f-box{width:10px;height:10px;border:1.5px solid currentColor;border-radius:2.5px;opacity:.55;flex:0 0 auto}
  .f-count{font-size:11px;font-weight:700;opacity:.55}
  .fchip.on .f-count{opacity:.85}
  .f-foot{position:sticky;bottom:0;padding:12px 0 2px;background:var(--bg,#f3f5f8)}
  .f-foot .btn{width:100%}
 </style>
 <div class="f-head"><h2>Filter & Urutan</h2><div class="f-head-act"><button type="button" class="f-reset" data-action="filter-reset">Reset Semua</button><button type="button" class="f-x" data-action="close-sheet" aria-label="Tutup"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div></div>
 <div class="fmodal">
  <div class="f-group"><div class="f-label"><span>Filter Cepat (1-Klik)</span></div><div class="presets">
   ${preset("urgent","Perlu Perhatian (Sisi + Kalibrasi)",state.urgent)}
   ${preset("missing","Hanya Kurang Foto",state.extra==="missing")}
   ${preset("ready","Hanya Rapi",state.filter==="ready")}
   ${preset("pending","Menunggu Sinkron",state.extra==="pending")}
  </div></div>
  ${grup("Urutan Tampilan",[["unfinished","Belum rapi"],["name","Nama A–Z"],["newest","Terbaru"],["oldest","Terlama"]].map(([v,l])=>chip("sort",v,l,state.sort===v)).join(""))}
  ${grup("Status Katalog",FILTERS.map(([v,l])=>chip("filter",v,l,!state.urgent&&state.filter===v,"",statusCount[v])).join(""))}
  ${warnaGrup}
  ${karoseriGrup}
  ${grup("Kelengkapan Foto",[["missing","Kurang Foto"],["backup","Ada Cadangan"],["pending","Menunggu Sinkron"]].map(([v,l])=>chip("extra",v,l,state.extra===v,"",extraCount[v])).join(""))}
  <div class="f-foot"><button class="btn btn-accent" type="button" id="filterApplyBtn" data-action="close-sheet">Tampilkan ${hasil} Mobil</button></div>
 </div>`;
}
function openFilterModal(){openSheet(filterModalHtml(),"filter","wide",true)}
function matchesFilter(car){
 if(state.filter==="all")return true;
 if(state.filter==="side")return !sideArranged(car);
 if(state.filter==="calib")return sideArranged(car)&&carStatus(car).key==="calib";
 if(state.filter==="ready")return carStatus(car).key==="ready";
 return true;
}
function carThumb(car){const p=photoBySide(car,"depan")||car.photos[0];return p?(p.thumb||p.img||""):""}
function carMissingInfo(car){
 const assigned=VIEWS.filter(v=>photoBySide(car,v));
 const missing=VIEWS.filter(v=>!photoBySide(car,v));
 const calib=["depan","belakang"].filter(v=>!calibAiDone(car,v));
 const backup=car.photos.filter(p=>!p.side).length;
 let text="";
 if(!sideArranged(car))text="Belum bisa dikirim: sisi foto belum diatur";
 else{
  const parts=[];
  if(missing.length)parts.push("Kurang foto: "+missing.map(v=>VIEW_LABEL[v]).join(", "));
  if(calib.length)parts.push("Kalibrasi AI belum: "+calib.map(v=>VIEW_LABEL[v]).join(", "));
  if(backup)parts.push(backup+" foto cadangan");
  text=parts.length?parts.join(" • "):"Lengkap • sisi dan kalibrasi AI sudah diatur";
 }
 return{assigned,missing,calib,backup,text,canSend:sideArranged(car)&&assigned.length>0};
}
function offlineCatalogWarn(action){
 if(state.mode==="firebase"&&navigator.onLine===false){toast("Offline. "+(action||"Aksi ini")+" butuh internet.",true);return true}
 return false;
}
function updateSendBar(){
 const bar=$("sendBar");if(!bar)return;
 const btn=$("selectModeBtn");
 if(btn){btn.textContent=state.selectMode?"Batal Pilih":"Pilih untuk Hapus";btn.classList.toggle("btn-accent",state.selectMode);btn.classList.toggle("btn-muted",!state.selectMode)}
 hostEl.classList.toggle("select-mode",state.selectMode);
 bar.hidden=!state.selectMode;
 const n=state.selectedSend.size;
 const label=$("sendBarText");if(label)label.textContent=n?n+" mobil dipilih":"Pilih mobil yang mau dihapus ke Sampah";
 const del=$("deleteSelectedBtn");if(del)del.disabled=!n;
}
function sendCarsToIndex(ids){
 if(state.mode!=="firebase")return toast("Katalog masih mode lokal. Isi server dan login dulu supaya mobil bisa dikirim ke Bulk.",true);
 if(!state.user)return toast("Login dulu supaya mobil bisa dikirim ke Bulk.",true);
 if(offlineCatalogWarn("Kirim ke Bulk"))return;
 const car=(ids||[]).map(carById).filter(Boolean)[0];
 if(!car||!carMissingInfo(car).canSend)return toast("Belum bisa dikirim: sisi foto belum diatur.",true);
 try{sessionStorage.setItem("nopolCatalogSendIds",JSON.stringify([car.id]))}catch(e){}
 window.dispatchEvent(new CustomEvent("showroom:send"));
}
async function deleteSelectedCars(){
 const cars=Array.from(state.selectedSend).map(carById).filter(c=>c&&!c.deletedAt);
 if(!cars.length)return toast("Pilih mobil dulu.",true);
 if(!await askConfirm("Hapus ke Sampah?",cars.length+" mobil dipilih akan dipindah ke Sampah dan bisa dikembalikan dari menu Sampah.","Hapus"))return;
 const shownWait=showWait("Tunggu sebentar","Menghapus "+cars.length+" mobil ke sampah…");
 try{
  await nextPaint();
  for(let i=0;i<cars.length;i++){const car=carById(cars[i].id)||cars[i];$("waitText").textContent="Menghapus mobil ke sampah ("+(i+1)+"/"+cars.length+"): "+car.name+"…";car.deletedAt=Date.now();cars[i].deletedAt=car.deletedAt;await saveCar(car)}
  state.selectedSend.clear();state.selectMode=false;renderAll();closeSheet();toast(cars.length+" mobil dipindah ke sampah");
 }catch(e){console.warn(e);renderAll();closeSheet();toast("Gagal menghapus: "+e.message,true)}
 finally{hideWait(shownWait)}
}
function markDirty(car,photoId){if(!state.dirtyPhotos.has(car.id))state.dirtyPhotos.set(car.id,new Set());if(photoId)state.dirtyPhotos.get(car.id).add(photoId)}
function scheduleSave(car,photoId){markDirty(car,photoId);state.pendingRender=true;if(state.mode==="firebase"&&(navigator.onLine===false||!state.user)){schedulePendingCar(car);if(!state.offlineWarned){state.offlineWarned=true;toast(navigator.onLine===false?"Offline. Perubahan disimpan di perangkat dan akan tersinkron otomatis.":"Belum login. Perubahan disimpan di perangkat dan akan tersinkron setelah login.",true)}return}setSync("Menyimpan…");clearTimeout(state.saveTimers.get(car.id));state.saveTimers.set(car.id,setTimeout(()=>{state.saveTimers.delete(car.id);saveCar(car).catch(e=>{console.warn(e);toast("Gagal menyimpan: "+e.message,true);setSync("Gagal simpan")})},450))}
async function flushSave(car){
 if(!car)return;
 const t=state.saveTimers.get(car.id);
 if(t){clearTimeout(t);state.saveTimers.delete(car.id)}
 const dirty=state.dirtyPhotos.get(car.id);
 if(state.mode==="firebase"&&(navigator.onLine===false||!state.user)){if(t||(dirty&&dirty.size)||car._pendingSync)await queuePendingCar(car);return}
 if(t||(dirty&&dirty.size)||state.savingCars.has(car.id))await saveCar(car);
}
function setSync(text,ok){$("syncText").textContent=text;$("syncPill").classList.toggle("ok",!!ok);$("syncPill").classList.toggle("loading",/^(Memuat|Menyinkronkan|Menyimpan)/.test(String(text||"")))}
/* IndexedDB lokal */
function idb(){return new Promise((res,rej)=>{const r=indexedDB.open("showroomDB",1);r.onupgradeneeded=()=>{r.result.createObjectStore("cars",{keyPath:"id"})};r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)})}
async function idbAll(){const db=await idb();return new Promise((res,rej)=>{const q=db.transaction("cars").objectStore("cars").getAll();q.onsuccess=()=>res(q.result||[]);q.onerror=()=>rej(q.error)})}
async function idbPut(car){const db=await idb();return new Promise((res,rej)=>{const q=db.transaction("cars","readwrite").objectStore("cars").put(clone(car));q.onsuccess=()=>res();q.onerror=()=>rej(q.error)})}
async function idbDelete(id){const db=await idb();return new Promise((res,rej)=>{const q=db.transaction("cars","readwrite").objectStore("cars").delete(id);q.onsuccess=()=>res();q.onerror=()=>rej(q.error)})}
/* Antrean offline: mobil pending disimpan utuh di IndexedDB perangkat,
   lalu dikirim otomatis saat online dan sudah login. */
function pendingSyncText(){return "Offline, "+state.pendingSync.size+" mobil menunggu sinkron"}
async function queuePendingCar(car){
 car._pendingSync=true;state.pendingSync.add(car.id);
 const copy=clone(car);copy._pendingSync=true;copy._pendingUid=state.user?state.user.uid:"";copy._pendingPhotoIds=Array.from(state.dirtyPhotos.get(car.id)||[]);
 await idbPut(copy);
 setSync(navigator.onLine===false?pendingSyncText():"Menunggu sinkron: "+state.pendingSync.size+" mobil");
 return car;
}
function schedulePendingCar(car){
 car._pendingSync=true;state.pendingSync.add(car.id);setSync(pendingSyncText());
 clearTimeout(state.pendingTimers.get(car.id));
 state.pendingTimers.set(car.id,setTimeout(()=>{state.pendingTimers.delete(car.id);queuePendingCar(car).catch(e=>{console.warn(e);toast("Gagal simpan antrean offline: "+e.message,true)})},600));
}
async function clearPendingCar(car){
 if(!car)return;car._pendingSync=false;state.pendingSync.delete(car.id);
 clearTimeout(state.pendingTimers.get(car.id));state.pendingTimers.delete(car.id);
 try{await idbDelete(car.id)}catch(e){}
}
async function loadPendingCars(){
 try{
  const all=await idbAll();const uid=state.user?state.user.uid:"";
  return all.filter(c=>c&&c._pendingSync&&(!c._pendingUid||!uid||c._pendingUid===uid)).map(c=>{
   const car=normalizeCar(c);car._pendingSync=true;state.pendingSync.add(car.id);
   state.dirtyPhotos.set(car.id,new Set(c._pendingPhotoIds&&c._pendingPhotoIds.length?c._pendingPhotoIds:car.photos.map(p=>p.id)));
   return car;
  });
 }catch(e){console.warn(e);return[]}
}
async function syncPendingCars(){
 if(state.syncingPending||state.mode!=="firebase"||!state.user||navigator.onLine===false)return;
 if(!state.pendingSync.size){const pending=await loadPendingCars();pending.forEach(c=>{if(!carById(c.id))state.cars.unshift(c)})}
 const ids=Array.from(state.pendingSync);if(!ids.length)return;
 state.syncingPending=true;setSync("Menyinkronkan "+ids.length+" mobil…");let done=0;
 try{
  for(const id of ids){
   const car=carById(id);
   if(!car){state.pendingSync.delete(id);try{await idbDelete(id)}catch(e){}continue}
   await saveCar(car);done++;
  }
  if(done)toast(done+" mobil offline sudah tersinkron ✓");
  if(!state.pendingSync.size)setSync("Tersinkron",true);else setSync("Menunggu sinkron: "+state.pendingSync.size+" mobil");
 }catch(e){console.warn(e);setSync("Sinkron tertunda");toast("Sinkron tertunda: "+e.message,true)}
 finally{state.syncingPending=false;renderAll()}
}
/* Firebase */
async function loadScriptRetry(src){let lastErr;for(let i=0;i<3;i++){try{return await loadScript(src)}catch(e){lastErr=e;await new Promise(r=>setTimeout(r,1500*(i+1)))}}throw lastErr}
function loadScript(src){return new Promise((res,rej)=>{
 const old=document.querySelector('script[src="'+src+'"]');
 if(old&&old.dataset.loaded==="1"){res();return}
 if(old&&old.dataset.failed!=="1"){
  old.addEventListener("load",()=>{old.dataset.loaded="1";res()},{once:true});
  old.addEventListener("error",()=>{old.dataset.failed="1";rej(new Error("Gagal memuat "+src))},{once:true});
  return;
 }
 if(old)old.remove();
 const s=document.createElement("script");let done=false;
 const timer=setTimeout(()=>{if(done)return;done=true;s.dataset.failed="1";rej(new Error("Timeout memuat "+src))},20000);
 s.src=src;
 s.onload=()=>{if(done)return;done=true;clearTimeout(timer);s.dataset.loaded="1";res()};
 s.onerror=()=>{if(done)return;done=true;clearTimeout(timer);s.dataset.failed="1";rej(new Error("Gagal memuat "+src))};
 document.head.appendChild(s);
})}
async function loadJsZip(){if(window.JSZip)return;try{await loadScript("https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js")}catch(e){await loadScript("./js/vendor/jszip.min.js")}}
function validFirebaseConfig(c){return !!(c&&c.apiKey&&c.projectId&&c.appId&&!/ISI_|YOUR_|PLACEHOLDER/i.test(String(c.apiKey)+String(c.projectId)+String(c.appId)))}
async function initFirebase(){
 if(state.mode==="firebase"&&state.firebaseReady)return true;
 if(state.firebasePromise)return state.firebasePromise;
 state.firebasePromise=initFirebaseOnce().finally(()=>{state.firebasePromise=null});
 return state.firebasePromise;
}
async function initFirebaseOnce(){
 state.firebaseLoading=true;state.firebaseError="";
 try{renderSettings()}catch(e){}
 try{
  const res=await fetch("./firebase.json",{cache:"no-store"});
  if(!res.ok)throw new Error("firebase.json tidak ditemukan");
  const cfg=await res.json();
  state.firebaseConfig=cfg.firebaseConfig||cfg;
 }catch(e){state.firebaseConfig=null;state.firebaseError=(e&&e.message)||String(e)}
 if(!validFirebaseConfig(state.firebaseConfig)){
  state.mode="local";state.firebaseLoading=false;state.syncing=false;
  if(!state.firebaseError)state.firebaseError="Config server belum lengkap atau belum valid.";
  state.cars=(await idbAll()).map(normalizeCar);setSync("Mode lokal");renderAll();return false;
 }
 try{
  const base="https://www.gstatic.com/firebasejs/10.12.2/";
  /* INTEGRASI: jika Firebase sudah dimuat oleh katalog Kanvas, jangan dimuat ulang (akan mengganti namespace-nya) */
  if(!(window.firebase&&window.firebase.auth&&window.firebase.firestore)){
   await loadScriptRetry(base+"firebase-app-compat.js");
   await loadScriptRetry(base+"firebase-auth-compat.js");
   await loadScriptRetry(base+"firebase-firestore-compat.js");
  }
  if(!(window.firebase&&window.firebase.auth&&window.firebase.firestore))throw new Error("SDK Firebase tidak tersedia setelah dimuat.");
  if(!firebase.apps.length)firebase.initializeApp(state.firebaseConfig); try{await firebase.firestore().enablePersistence({synchronizeTabs:true})}catch(e){console.warn("Cache lokal Firestore tidak aktif, lanjut tanpa cache",e&&e.code||e)}
  try{await firebase.auth().setPersistence(firebase.auth.Auth.Persistence.LOCAL)}catch(e){console.warn("Persistence Firebase gagal, lanjut tanpa persistence lokal",e)}
  state.mode="firebase";state.firebaseReady=true;state.firebaseLoading=false;state.firebaseError="";
  firebase.auth().onAuthStateChanged(user=>{state.user=user;subscribeCars();renderAll()});
  renderAll();return true;
 }catch(e){
  console.warn(e);state.mode="local";state.firebaseReady=false;state.firebaseLoading=false;state.syncing=false;
  state.firebaseError=(e&&e.message)||String(e);
  state.cars=(await idbAll()).map(normalizeCar);setSync("Firebase gagal, lokal");
  toast("Server gagal dimuat: "+state.firebaseError,true);renderAll();return false;
 }
}
function carsCollection(){return firebase.firestore().collection("users").doc(state.user.uid).collection("cars")}
function subscribeCars(){
 if(state.unsubscribe){state.unsubscribe();state.unsubscribe=null}
 if(state.mode!=="firebase"||!state.user){state.syncing=false;markCatalogReady();if(state.mode==="firebase"){state.cars=[];loadPendingCars().then(pending=>{state.cars=pending;setSync(pending.length?"Menunggu login, "+pending.length+" mobil belum sinkron":"Belum login");renderAll()})}else{setSync("Mode lokal",true)}return}
 state.syncing=true;if(!state.cars.length)state.catalogReady=false;armCatalogLoading();setSync("Menyinkronkan…");
 loadPendingCars().then(pending=>{if(!pending.length)return;pending.forEach(c=>{if(!carById(c.id))state.cars.unshift(c)});if(navigator.onLine===false){state.syncing=false;setSync(pendingSyncText())}renderAll();syncPendingCars()});
 let firstSnap=true;const shownWait=false;
 const waitTimer=setTimeout(()=>{if(firstSnap){firstSnap=false;hideWait(shownWait);toast("Server lama merespons. Cek koneksi, data tetap dicoba dimuat.",true)}},30000);
 state.unsubscribe=carsCollection().onSnapshot(snap=>{
  if(firstSnap){firstSnap=false;clearTimeout(waitTimer);hideWait(shownWait)}
  const remote=snap.docs.map(d=>normalizeCar(Object.assign({id:d.id},d.data()))); const kotorThumb=snap.docs.filter(d=>d.data().thumbnail); if(kotorThumb.length&&!state.thumbCleanup){state.thumbCleanup=true;const b=firebase.firestore().batch();kotorThumb.slice(0,450).forEach(d=>b.update(d.ref,{thumbnail:firebase.firestore.FieldValue.delete()}));b.commit().then(()=>{if(kotorThumb.length>450)state.thumbCleanup=false}).catch(e=>{state.thumbCleanup=false;console.warn("Bersih-bersih thumbnail dobel gagal",e&&e.code||e)})}
  const localImgs=new Map();
  state.cars.forEach(c=>c.photos.forEach(p=>{if(p.img)localImgs.set(c.id+":"+p.id,p.img)}));
  remote.forEach(c=>c.photos.forEach(p=>{const img=localImgs.get(c.id+":"+p.id);if(img)p.img=img}));
  const pending=new Map(state.cars.filter(c=>c._pendingSync||state.saveTimers.has(c.id)||state.savingCars.has(c.id)||(state.dirtyPhotos.get(c.id)&&state.dirtyPhotos.get(c.id).size)).map(c=>[c.id,c]));
  const merged=remote.map(c=>pending.get(c.id)||c);
  pending.forEach((c,id)=>{if(!remote.some(r=>r.id===id))merged.unshift(c)});
  state.cars=merged;state.syncing=false;markCatalogReady();setSync(state.pendingSync.size?"Menyinkronkan "+state.pendingSync.size+" mobil…":"Tersinkron",!state.pendingSync.size);
  if(document.getElementById("srSheet")&&document.getElementById("srSheet").classList.contains("open"))state.pendingRender=true;else renderAll();
  syncPendingCars();
 },err=>{if(firstSnap){firstSnap=false;clearTimeout(waitTimer);hideWait(shownWait)}console.warn(err);state.syncing=false;markCatalogReady();loadPendingCars().then(pending=>{pending.forEach(c=>{if(!carById(c.id))state.cars.unshift(c)});setSync(navigator.onLine===false&&state.pendingSync.size?pendingSyncText():"Sinkron gagal");if(navigator.onLine!==false)toast("Gagal mengambil data katalog: "+err.message,true);renderAll()})});
}
function saveCar(car){
 const running=state.savingCars.get(car.id);
 if(running)return running.then(()=>saveCar(car));
 const p=saveCarNow(car).finally(()=>{if(state.savingCars.get(car.id)===p)state.savingCars.delete(car.id)});
 state.savingCars.set(car.id,p);
 return p;
}
async function saveCarNow(car){
 car.updatedAt=Date.now();car.version=(car.version||1)+1;
 if(state.mode==="local"){await idbPut(car);setSync("Tersimpan lokal",true);return}
 if(navigator.onLine===false||!state.user){await queuePendingCar(car);return}
 const dirty=new Set(state.dirtyPhotos.get(car.id)||[]);
 const batch=firebase.firestore().batch();
 const ref=carsCollection().doc(car.id);
 const photosMeta=car.photos.map(p=>({id:p.id,fileName:p.fileName,side:p.side||null,thumb:p.thumb||"",hash:p.hash||"",createdAt:p.createdAt||Date.now(),calibration:p.calibration}));
 batch.set(ref,{name:car.name,nameSource:"gudang",searchName:normName(car.name),createdAt:car.createdAt||Date.now(),updatedAt:car.updatedAt,deletedAt:car.deletedAt||null,version:car.version,sideArranged:!!car.sideArranged,thumbnail:firebase.firestore.FieldValue.delete(),photosMeta},{merge:true});
 car.photos.forEach(p=>{
  if(dirty.has(p.id)||dirty.size===0){
   if(p.img)batch.set(ref.collection("photos").doc(p.id),{img:p.img,thumb:p.thumb||"",fileName:p.fileName,side:p.side||null,hash:p.hash||"",calibration:p.calibration,updatedAt:Date.now()},{merge:true});
  }
 });
 await batch.commit();
 const curDirty=state.dirtyPhotos.get(car.id);
 if(curDirty){dirty.forEach(id=>curDirty.delete(id));if(curDirty.size)scheduleSave(car);else state.dirtyPhotos.delete(car.id)}
 await clearPendingCar(car);setSync(state.pendingSync.size?"Menunggu sinkron: "+state.pendingSync.size+" mobil":"Tersinkron",!state.pendingSync.size);
}
async function loadCarPhotos(car,force){
 if(!car||state.mode!=="firebase"||!state.user)return car;
 if(!force&&car.photos.every(p=>p.img))return car;
 const shownWait=showWait("Tunggu sebentar","Mengambil foto "+car.name+" dari server…");
 try{
  const snap=await withTimeout(carsCollection().doc(car.id).collection("photos").get(),45000,"Server lama merespons saat mengambil foto "+car.name+". Cek koneksi, lalu coba lagi.");
  const map=new Map(snap.docs.map(d=>[d.id,d.data()]));
  car.photos.forEach(p=>{const d=map.get(p.id);if(d){p.img=d.img||p.img;p.thumb=d.thumb||p.thumb}});
  return car;
 }finally{hideWait(shownWait)}
}
async function loadCarPhoto(car,photo){
 if(!car||!photo||photo.img||state.mode!=="firebase"||!state.user)return photo;
 const doc=await carsCollection().doc(car.id).collection("photos").doc(photo.id).get();
 if(doc.exists){const d=doc.data();photo.img=d.img||photo.img;photo.thumb=d.thumb||photo.thumb}
 return photo;
}
async function deleteCarPermanent(car){
 if(state.mode==="local")await idbDelete(car.id);
 else{
  const ref=carsCollection().doc(car.id);
  const shownWait=showWait("Tunggu sebentar","Menghapus "+car.name+" dari server…");
  try{
   const snap=await withTimeout(ref.collection("photos").get(),30000,"Server lama merespons saat menghapus data. Cek koneksi, lalu coba lagi.");
   const batch=firebase.firestore().batch();
   snap.docs.forEach(d=>batch.delete(d.ref));batch.delete(ref);
   await withTimeout(batch.commit(),30000,"Server lama merespons saat menghapus data. Cek koneksi, lalu coba lagi.");
  }finally{hideWait(shownWait)}
 }
 clearTimeout(state.saveTimers.get(car.id));state.saveTimers.delete(car.id);state.dirtyPhotos.delete(car.id);state.pendingSync.delete(car.id);clearTimeout(state.pendingTimers.get(car.id));state.pendingTimers.delete(car.id);try{await idbDelete(car.id)}catch(e){}
 state.cars=state.cars.filter(c=>c.id!==car.id);
}
/* Render katalog */
/* filter status dibuang */
function catalogLoading(){return state.syncing&&!state.catalogReady&&!activeCars().length}
function armCatalogLoading(){
 if(state.catalogReady)return;
 clearTimeout(state.skeletonTimer);clearTimeout(state.slowTimer);
 state.skeletonTimer=setTimeout(()=>{if(catalogLoading()){state.skeletonOn=true;renderAll()}},500);
 state.slowTimer=setTimeout(()=>{if(catalogLoading()){state.skeletonOn=true;state.slowSync=true;renderAll()}},6000);
}
function markCatalogReady(){state.catalogReady=true;state.skeletonOn=false;state.slowSync=false;clearTimeout(state.skeletonTimer);clearTimeout(state.slowTimer)}
function skeletonHtml(){
 const n=state.layout==="list"?5:6;
 const card=`<div class="car-card skel-card" aria-hidden="true"><span class="car-thumb skel-thumb"></span><span class="car-meta" style="display:block"><span class="skel-line skel-name"></span><span class="skel-line skel-badge"></span><span class="skel-dots"><i></i><i></i><i></i><i></i></span></span></div>`;
 return `<div class="skel-note">${state.slowSync?"Koneksi lambat, masih mencoba mengambil katalog…":"Mengambil katalog dari server…"}</div><div class="${state.layout==="list"?"list-view":"grid"}">${card.repeat(n)}</div>`;
}
function renderStats(){
 const cars=activeCars();
 const vals=[[cars.length,"Total"],[cars.filter(c=>!sideArranged(c)).length,"Perlu Sisi"],[cars.filter(c=>carStatus(c).key==="calib").length,"Kalibrasi AI"],[cars.filter(c=>carStatus(c).key==="ready").length,"Rapi"]];
 $("stats").innerHTML=vals.map(([n,l])=>`<div class="stat"><b>${catalogLoading()?'<span class="skel-num"></span>':n}</b><span>${l}</span></div>`).join("");
 const q=cars.filter(c=>carStatus(c).rank<4).length;
 $("queueCounter").hidden=!q;$("queueCounter").textContent=q;
}
function dotsHtml(car){
 return `<div class="dots">${VIEWS.map(v=>{const p=photoBySide(car,v);const cls=p?(calibAiDone(car,v)?"checked":sideArranged(car)?"assigned":""):"";const opt=(v==="kiri"||v==="kanan")?" optional":"";return `<span class="dot-side ${cls}${opt}">${v==="depan"?"D":v==="kiri"?"Ki":v==="kanan"?"Ka":"B"}</span>`}).join("")}</div>`;
}
function filteredCars(){
 let cars=activeCars().filter(matchesFilter);
 if(state.colors.length)cars=cars.filter(c=>state.colors.includes(carColor(c)));
 if(state.urgent)cars=cars.filter(c=>carStatus(c).key!=="ready");
 if(state.bodies.length)cars=cars.filter(c=>state.bodies.includes(carKaroseri(c)));
 if(state.extra==="missing")cars=cars.filter(c=>carMissingInfo(c).missing.length);
 if(state.extra==="backup")cars=cars.filter(c=>carMissingInfo(c).backup>0);
 if(state.extra==="pending")cars=cars.filter(c=>c._pendingSync);
 if(state.query)cars=cars.filter(c=>matchesSearch(c.name,state.query));
 cars.sort((a,b)=>{
  if(state.sort==="name")return a.name.localeCompare(b.name,"id");
  if(state.sort==="newest")return (b.createdAt||0)-(a.createdAt||0);
  if(state.sort==="oldest")return (a.createdAt||0)-(b.createdAt||0);
  return carStatus(a).rank-carStatus(b).rank||a.name.localeCompare(b.name,"id");
 });
 return cars;
}
function renderCatalog(){
 renderStats();renderActiveFilters();updateSendBar();
 const host=$("catalogHost");
 if(catalogLoading()){host.innerHTML=state.skeletonOn?skeletonHtml():"";return}
 if(state.mode==="firebase"&&!state.user&&!state.cars.length){host.innerHTML=`<div class="empty"><b>Login dulu</b><p>Masuk dengan akun yang sama di PC dan HP supaya katalognya sama.</p><br><button class="btn btn-accent" type="button" data-action="go-settings">Buka Setelan</button></div>`;return}
 const cars=filteredCars();
 if(!cars.length){host.innerHTML=`<div class="empty"><b>${activeCars().length?"Tidak ada yang cocok":"Katalog masih kosong"}</b><p>${activeCars().length?"Coba ubah pencarian atau filter.":"Import Foto langsung dari galeri, atau Import ZIP berisi folder mobil."}</p><br><div class="btn-row" style="justify-content:center"><button class="btn btn-accent" type="button" data-action="import-photo">Import Foto</button><button class="btn btn-muted" type="button" data-action="import-zip">Import ZIP</button>${activeCars().length?`<button class="btn btn-muted" type="button" data-action="open-filter">Filter</button>`:""}<!-- Tambah Mobil dibuang --></div></div>`;return}
 host.innerHTML=`<div class="catalog-bar"><span>${cars.length} mobil</span><div class="view-toggle" role="group" aria-label="Tampilan katalog"><button type="button" class="${state.layout!=="list"?"on":""}" data-action="view-grid"><svg viewBox="0 0 24 24"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg>Grid</button><button type="button" class="${state.layout==="list"?"on":""}" data-action="view-list"><svg viewBox="0 0 24 24"><path d="M8 6h13M8 12h13M8 18h13"/><path d="M3.5 6h.01M3.5 12h.01M3.5 18h.01"/></svg>List</button></div></div><div class="${state.layout==="list"?"list-view":"grid"}">${cars.map(car=>{const st=carStatus(car),thumb=carThumb(car),info=carMissingInfo(car),selected=state.selectedSend.has(car.id);return `<button type="button" class="car-card${selected?" selected":""}" data-action="${state.selectMode?"toggle-send":"detail"}" data-id="${car.id}">
  ${state.selectMode?`<span class="select-check">${selected?"✓":""}</span>`:""}
  <span class="car-thumb">${thumb?`<img src="${thumb}" alt="${esc(car.name)}" loading="lazy">`:"▦"}</span>
  <span class="car-meta" style="display:block"><span class="car-name" style="display:block">${esc(car.name)}</span><span class="badge ${st.cls}">${st.label}</span>${car._pendingSync?'<span class="badge warn">Menunggu sinkron</span>':""}<span class="missing-info">${esc(info.text)}</span>${dotsHtml(car)}</span>
 </button>`}).join("")}</div>`;
}
function rowHtml(car,trash){
 const st=carStatus(car),thumb=carThumb(car);
 return `<div class="row-card">${thumb?`<img class="row-thumb" src="${thumb}" alt="">`:`<span class="row-thumb"></span>`}
 <div class="grow"><div class="row-title">${esc(car.name)}</div><span class="badge ${st.cls}">${trash?"Di sampah":st.label}</span>${car._pendingSync?'<span class="badge warn">Menunggu sinkron</span>':""}<div class="muted" style="margin-top:5px">${car.photos.length} foto · ${VIEWS.filter(v=>photoBySide(car,v)).length}/4 sisi</div><div class="missing-info">${esc(carMissingInfo(car).text)}</div></div>
 ${trash?`<button class="btn btn-muted btn-xs" type="button" data-action="restore" data-id="${car.id}">Kembalikan</button><button class="btn btn-danger btn-xs" type="button" data-action="delete-permanent" data-id="${car.id}">Hapus</button>`
 :`<button class="btn btn-accent btn-xs" type="button" data-action="open-editor" data-id="${car.id}">${st.key==="side"?"Atur Sisi":"Kalibrasi"}</button>`}
 </div>`;
}
function renderQueue(){
 const cars=activeCars().filter(c=>carStatus(c).rank<4).sort((a,b)=>carStatus(a).rank-carStatus(b).rank||a.name.localeCompare(b.name,"id"));
 $("queueList").innerHTML=cars.length?cars.map(c=>rowHtml(c,false)).join(""):`<div class="empty"><b>Antrean beres</b><p>Semua mobil sudah rapi.</p></div>`;
}
function renderTrash(){
 const cars=trashCars().sort((a,b)=>(b.deletedAt||0)-(a.deletedAt||0));
 $("trashList").innerHTML=cars.length?cars.map(c=>rowHtml(c,true)).join(""):`<div class="empty"><b>Sampah kosong</b><p>Tidak ada mobil terhapus.</p></div>`;
}
let _srSettingsSig="";
function renderSettings(){
 const cfg=state.firebaseConfig;
 const _sig=state.mode+"|"+(state.firebaseLoading?"loading":"")+"|"+(state.firebaseError||"")+"|"+(state.user?state.user.email:"")+"|"+(cfg&&cfg.projectId?cfg.projectId:"");
 if(_sig===_srSettingsSig&&$("firebaseInfo")&&$("firebaseInfo").childElementCount)return;
 _srSettingsSig=_sig;
 $("firebaseInfo").innerHTML=`
  <div class="kv"><span>Status</span><b>${state.mode==="firebase"?"aktif":state.firebaseLoading?"Menghubungkan…":"Mode lokal"}</b></div>
  <div class="kv"><span>Project</span><b>${esc(cfg&&cfg.projectId?cfg.projectId:"Belum diisi")}</b></div>
  <div class="kv"><span>Akun</span><b>${esc(state.user?state.user.email:"Belum login")}</b></div>
  ${state.mode!=="firebase"&&!state.firebaseLoading?`<p class="muted" style="margin-top:10px">${state.firebaseError?"Gagal menghubungkan ke server: "+esc(state.firebaseError):"Isi <code>server</code> di repo, lalu refresh."} Selama belum terhubung, data tersimpan lokal di perangkat ini.</p><div class="btn-row" style="margin-top:12px"><button class="btn btn-accent" type="button" data-action="retry-firebase">Coba Hubungkan Lagi</button></div>`:""}`;
 if(state.mode!=="firebase"){$("authBox").innerHTML="";return}
 if(state.user){$("authBox").innerHTML=`<div class="btn-row" style="margin-top:12px"><button class="btn btn-muted" type="button" data-action="logout">Logout</button></div>`;return}
 $("authBox").innerHTML=`
  <div class="fld" style="margin-top:12px"><label for="authEmail">Email</label><input class="inp" id="authEmail" type="email" autocomplete="email" placeholder="email@contoh.com"></div>
  <div class="fld"><label for="authPass">Password</label><input class="inp" id="authPass" type="password" autocomplete="current-password" placeholder="Password akun"></div>
  <div class="btn-row"><button class="btn btn-accent" type="button" data-action="login">Login</button><button class="btn btn-muted" type="button" data-action="register">Daftar</button></div>
  <p class="muted" style="margin-top:9px">Pakai akun yang sama di semua PC dan HP.</p>`;
}
function renderAll(forceSettings){
 renderStats();
 renderSettings();
 if(state.view==="queue")renderQueue();
 else if(state.view==="trash")renderTrash();
 else renderCatalog();
}
function gotoSettings(){window.dispatchEvent(new CustomEvent("showroom:goto",{detail:"settings"}))}
function switchView(view){
 state.view=view;
 root.querySelectorAll(".view").forEach(el=>el.classList.toggle("active",el.id==="view-"+view));
 root.querySelectorAll(".sr-tab").forEach(el=>el.classList.toggle("on",el.dataset.view===view));
 renderAll(true);
}
/* Sheet / modal: cangkangnya milik core.js (#srSheet di shell.js,
   gayanya di style.css). Showroom hanya mengirim isi dan menerima
   kabar sebelum/sesudah modal ditutup. */
let ignoreNextPopState=false;
/* Tombol Back: core.js memanggil fungsi ini lebih dulu.
   Lightbox ditangani di sini, modal #srSheet ditutup core. */
function handleBack(){
 if(ignoreNextPopState){ignoreNextPopState=false;return true}
 if($("lightbox").classList.contains("open")){$("lightbox").classList.remove("open");return true}
 return false;
}
(window.__backHooks=window.__backHooks||[]).push(handleBack);
function openSheet(html,kind,wide,keepScroll){
 window.dispatchEvent(new CustomEvent("showroom:modal-open",{detail:{html:html,kind:kind,wide:wide,keepScroll:keepScroll}}));
}
function closeSheet(fromHistory){
 window.dispatchEvent(new CustomEvent("showroom:modal-close",{detail:{fromHistory:!!fromHistory}}));
}
function requestCloseSheet(){
 if(confirmResolve){const resolve=confirmResolve;confirmResolve=null;resolve(false);if(confirmReturnEditor){renderEditor(false);return}}
 closeSheet();
}
/* Dipanggil core sebelum #srSheet ditutup (drag, backdrop, Escape, Back).
   Balikkan false untuk membatalkan penutupan. */
window.__srModalBeforeClose=function(fromHistory){
 if(!confirmResolve)return true;
 const resolve=confirmResolve;confirmResolve=null;resolve(false);
 if(confirmReturnEditor){
  renderEditor(false);
  if(fromHistory){try{history.pushState({modal:"srSheet"},"")}catch(e){}}
  return false;
 }
 return true;
};
/* Dipanggil core setelah #srSheet benar-benar tertutup. */
window.__srModalClosed=function(){
 const car=carById(state.selectedId);
 const panel=$("sheetPanel");if(panel)panel.dataset.kind="";
 state.selectedId="";
 if(state.pendingRender){state.pendingRender=false;renderAll()}
 if(car)flushSave(car).catch(e=>{console.warn(e);toast("Gagal menyimpan: "+e.message,true);setSync("Gagal simpan")});
};
function sheetHead(title,sub){return `<div class="sheet-head"><div class="grow"><h2>${esc(title)}</h2>${sub?`<p>${esc(sub)}</p>`:""}</div><button class="icon-act" type="button" data-action="close-sheet" aria-label="Tutup"><svg class="i" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg></button></div>`}
let confirmResolve=null;
function askConfirm(title,msg,okLabel){
 return new Promise(res=>{
  confirmResolve=res;
  openSheet(`${sheetHead(title,msg)}<div class="btn-row"><button class="btn btn-muted" type="button" data-action="confirm-no">Batal</button><button class="btn btn-accent" type="button" data-action="confirm-yes">${esc(okLabel||"Ya")}</button></div>`,"confirm","small");
 });
}
let waitDepth=0,waitShownAt=0,waitHideTimer=0;
function showWait(title,msg){
 if($("progressOverlay").classList.contains("open"))return false;
 waitDepth++;
 $("waitTitle").textContent=title||"Tunggu sebentar";
 $("waitText").textContent=msg||"Mengambil data dari server…";
 const token={timer:0};
 if($("waitOverlay").classList.contains("open")){clearTimeout(waitHideTimer);return token}
 token.timer=setTimeout(()=>{const overlay=$("waitOverlay");if(waitDepth>0&&!overlay.classList.contains("open")&&!$("progressOverlay").classList.contains("open")){waitShownAt=Date.now();overlay.classList.add("open")}},600);
 return token;
}
function hideWait(shown){
 if(!shown)return;
 if(shown.timer)clearTimeout(shown.timer);
 waitDepth=Math.max(0,waitDepth-1);
 if(waitDepth)return;
 const overlay=$("waitOverlay");if(!overlay.classList.contains("open"))return;
 const sisa=Math.max(0,300-(Date.now()-waitShownAt));
 if(!sisa)overlay.classList.remove("open");
 else{clearTimeout(waitHideTimer);waitHideTimer=setTimeout(()=>{if(!waitDepth)overlay.classList.remove("open")},sisa)}
}
function withTimeout(promise,ms,msg){
 return Promise.race([promise,new Promise((_,rej)=>setTimeout(()=>rej(new Error(msg||"Server lama merespons. Cek koneksi, lalu coba lagi.")),ms))]);
}
function nextPaint(){return new Promise(res=>requestAnimationFrame(()=>requestAnimationFrame(()=>setTimeout(res,0))))}
async function waitImgsReady(root,ms){
 const imgs=root?Array.from(root.querySelectorAll("img")):[];
 if(!imgs.length)return;
 await withTimeout(Promise.all(imgs.map(img=>{
  if(img.complete&&img.naturalWidth)return Promise.resolve();
  if(img.decode)return img.decode().catch(()=>{if(!img.naturalWidth)throw new Error("Foto gagal ditampilkan")});
  return new Promise((res,rej)=>{img.onload=res;img.onerror=()=>rej(new Error("Foto gagal ditampilkan"))});
 })),ms||15000,"Foto lama ditampilkan. Coba pindah sisi lagi.");
}
function showProgress(title,msg,pct,canStop,counts){
 $("progressTitle").textContent=title||"Memproses";
 $("progressStopBtn").hidden=!canStop;
 $("progressOverlay").classList.add("open");
 document.body.classList.add("progress-lock");
 updateProgress(msg,pct,counts);
}
function updateProgress(msg,pct,counts){
 const p=clamp(Math.round(pct||0),0,100);
 $("progressBar").style.width=p+"%";
 $("progressPct").textContent=p+"%";
 if(msg!=null)$("progressText").textContent=msg;
 if(counts&&counts.total!=null){
  const total=Math.max(0,counts.total|0),done=clamp(counts.done|0,0,total);
  $("progressDone").textContent=done;
  $("progressLeft").textContent=total-done;
  $("progressTotal").textContent=total;
 }
}
function hideProgress(){
 $("progressOverlay").classList.remove("open");
 document.body.classList.remove("progress-lock");
}
/* Gambar */
async function hashBlob(blob){
 try{
  if(crypto.subtle){const buf=await blob.arrayBuffer();const h=await crypto.subtle.digest("SHA-256",buf);return Array.from(new Uint8Array(h)).map(x=>x.toString(16).padStart(2,"0")).join("").slice(0,40)}
 }catch(e){}
 return "h"+blob.size+"-"+Math.random().toString(36).slice(2,10);
}
function loadBitmap(blob){
 return new Promise((res,rej)=>{
  if(window.createImageBitmap){createImageBitmap(blob,{imageOrientation:"from-image"}).then(res).catch(()=>loadBitmapFallback(blob).then(res,rej));return}
  loadBitmapFallback(blob).then(res,rej);
 });
}
function loadBitmapFallback(blob){
 return new Promise((res,rej)=>{
  const url=URL.createObjectURL(blob),img=new Image();
  img.onload=()=>{URL.revokeObjectURL(url);res(img)};
  img.onerror=e=>{URL.revokeObjectURL(url);rej(e)};
  img.src=url;
 });
}
function drawToDataUrl(src,maxDim,quality){
 const w0=src.naturalWidth||src.width,h0=src.naturalHeight||src.height;
 const scale=Math.min(1,maxDim/w0,maxDim/h0);
 const w=Math.max(1,Math.round(w0*scale)),h=Math.max(1,Math.round(h0*scale));
 const c=document.createElement("canvas");c.width=w;c.height=h;
 const ctx=c.getContext("2d");ctx.fillStyle="#fff";ctx.fillRect(0,0,w,h);ctx.drawImage(src,0,0,w,h);
 return c.toDataURL("image/jpeg",quality);
}
async function processImageBlob(blob,fileName){
 const src=await loadBitmap(blob);
 let maxDim=1000,quality=.82,img=drawToDataUrl(src,maxDim,quality);
 while(img.length>820000&&quality>.55){quality-=.07;img=drawToDataUrl(src,maxDim,quality)}
 while(img.length>920000&&maxDim>680){maxDim-=100;img=drawToDataUrl(src,maxDim,quality)}
 const thumb=drawToDataUrl(src,360,.72);
 if(src.close)src.close();
 return{id:uid(),fileName:fileName||"foto.jpg",side:null,img,thumb,hash:await hashBlob(blob),createdAt:Date.now(),calibration:defaultCalibration()};
}
function dataUrlToBlob(dataUrl){
 const parts=String(dataUrl).split(","),mime=(parts[0].match(/:(.*?);/)||[])[1]||"image/jpeg";
 const bin=atob(parts[1]||""),arr=new Uint8Array(bin.length);
 for(let i=0;i<bin.length;i++)arr[i]=bin.charCodeAt(i);
 return new Blob([arr],{type:mime});
}
function downloadBlob(blob,name){
 const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();
 setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},800);
}
function safeFileName(s){return String(s||"mobil").trim().replace(/[\\/:*?"<>|]+/g,"-").replace(/\s+/g," ").slice(0,80)||"mobil"}
/* Import ZIP */
function isImagePath(path){return /\.(jpe?g|png|webp|gif|bmp)$/i.test(path)&&!/(^|\/)__MACOSX\//.test(path)&&!/(^|\/)\./.test(path)}
async function parseZipCars(file){
 await loadJsZip();
 const zip=await JSZip.loadAsync(file);
 const backupEntry=zip.file("showroom-backup.json");
 if(backupEntry)return{backup:JSON.parse(await backupEntry.async("string")),zip};
 const groups=new Map();
 Object.values(zip.files).forEach(entry=>{
  if(entry.dir||!isImagePath(entry.name))return;
  const parts=entry.name.split("/").filter(Boolean);
  const folder=parts.length>1?parts[parts.length-2]:file.name.replace(/\.zip$/i,"");
  if(!groups.has(folder))groups.set(folder,[]);
  groups.get(folder).push(entry);
 });
 const cars=Array.from(groups.entries()).map(([name,entries])=>({name:name.trim()||"Mobil Baru",entries:entries.sort((a,b)=>a.name.localeCompare(b.name,"id",{numeric:true}))}));
 return{cars,zip};
}
function duplicateKind(draft){
 const sameName=activeCars().filter(c=>normName(c.name)===normName(draft.name));
 if(!sameName.length)return"";
 return"Nama sama sudah ada";
}
async function previewZipImport(file){
 showProgress("Membaca ZIP","Mencari folder mobil…",15,false,{done:0,total:0});
 try{
  const parsed=await parseZipCars(file);
  if(parsed.backup){await importBackup(parsed.backup,parsed.zip);return}
  if(!parsed.cars.length){hideProgress();toast("Tidak ada foto mobil di ZIP",true);return}
  state.importDraft=parsed;
  hideProgress();
  openSheet(`${sheetHead("Preview Import ZIP",parsed.cars.length+" mobil terdeteksi. Nama diambil dari folder, AI tidak menamai tipe.")}
   <label class="checkline"><input type="checkbox" id="skipDupChk" checked><span>Lewati mobil yang namanya sudah ada</span></label>
   <div class="import-list">${parsed.cars.map((c,i)=>`<div class="import-row"><div class="grow"><div class="row-title">${esc(c.name)}</div><div class="muted">${c.entries.length} foto${c.entries.length!==4?" · perlu dicek":""}${duplicateKind(c)?" · "+duplicateKind(c):""}</div></div><span class="badge ${c.entries.length===4?"ok":"warn"}">${c.entries.length} foto</span></div>`).join("")}</div>
   <div class="btn-row" style="margin-top:14px"><button class="btn btn-muted" type="button" data-action="close-sheet">Batal</button><button class="btn btn-accent" type="button" data-action="confirm-import">Import</button></div>`,"import","wide");
 }catch(e){console.warn(e);hideProgress();toast("Gagal membaca ZIP: "+e.message,true)}
}
async function confirmZipImport(){
 const draft=state.importDraft;if(!draft)return;
 const skipDup=$("skipDupChk")&&$("skipDupChk").checked;
 let list=draft.cars;
 if(skipDup)list=list.filter(c=>!activeCars().some(x=>normName(x.name)===normName(c.name)));
 if(!list.length){toast("Semua mobil dilewati karena nama sudah ada");closeSheet();return}
 let done=0;
 showProgress("Import Mobil","Menyiapkan foto…",0,false,{done:0,total:list.length});
 try{
  for(const item of list){
   const photos=[];
   for(let pi=0;pi<item.entries.length;pi++){
    const entry=item.entries[pi];
    updateProgress(`Import ${item.name} · foto ${pi+1}/${item.entries.length}`,(done+pi/item.entries.length)/list.length*100,{done,total:list.length});
    const blob=await entry.async("blob");
    photos.push(await processImageBlob(blob,entry.name.split("/").pop()));
   }
   const car=normalizeCar({name:item.name,nameSource:"gudang",photos});
   state.cars.unshift(car);markDirty(car);car.photos.forEach(p=>markDirty(car,p.id));
   await saveCar(car);
   done++;
   updateProgress(item.name+" selesai",done/list.length*100,{done,total:list.length});
  }
  state.importDraft=null;renderAll();hideProgress();
  toast(done+" mobil masuk katalog"+(navigator.onLine===false||!state.user?", menunggu sinkron":""));
  closeSheet();
 }catch(e){console.warn(e);hideProgress();toast("Import berhenti: "+e.message,true);renderAll();closeSheet()}
}
/* Import Foto langsung dari galeri: tiap 4 foto berurutan jadi 1 mobil */
async function importPhotosDirect(files){
 const sorted=files.slice().sort((a,b)=>a.name.localeCompare(b.name,"id",{numeric:true}));
 const full=Math.floor(sorted.length/4),sisa=sorted.length%4;
 if(!full){toast("Pilih minimal 4 foto. Tiap 4 foto jadi 1 mobil.",true);return}
 const list=sorted.slice(0,full*4);
 let done=0,firstId="";
 showProgress("Import Foto","Menyiapkan foto…",0,false,{done:0,total:full});
 try{
  for(let g=0;g<full;g++){
   const photos=[];
   for(let pi=0;pi<4;pi++){
    const f=list[g*4+pi];
    updateProgress("Mobil "+(g+1)+"/"+full+" · foto "+(pi+1)+"/4",(g+pi/4)/full*100,{done,total:full});
    photos.push(await processImageBlob(f,f.name));
   }
   const car=normalizeCar({name:"Belum Ada Nama",nameSource:"gudang",sideArranged:false,photos});
   state.cars.unshift(car);photos.forEach(ph=>markDirty(car,ph.id));
   await saveCar(car);
   if(!firstId)firstId=car.id;
   done++;updateProgress("Mobil "+done+" masuk katalog",done/full*100,{done,total:full});
  }
  renderAll();hideProgress();closeSheet();switchView("catalog");
  toast(done+" mobil masuk katalog"+(navigator.onLine===false||!state.user?", menunggu sinkron":"")+(sisa?", "+sisa+" foto sisa tidak diimport":""));
 }catch(e){console.warn(e);hideProgress();toast("Import Foto berhenti: "+e.message,true);renderAll();closeSheet()}
}
/* Tambah manual */
function openManualAdd(){
 const restoreName=state.manualPendingName||"";
 if(!state.manualDraft||!restoreName)state.manualDraft={files:[]};
 const fileCount=state.manualDraft.files?state.manualDraft.files.length:0;
 openSheet(`${sheetHead("Tambah Mobil","Isi nama tipe manual, lalu pilih foto. Sisi diatur setelah ini.")}
  <div class="fld"><label for="manualName">Nama / Tipe Mobil</label><input class="inp" id="manualName" placeholder="Contoh: Toyota Avanza" autocomplete="off" value="${esc(restoreName)}"></div>
  <button class="btn btn-muted btn-full" type="button" data-action="manual-pick">Pilih Foto</button>
  <div id="manualPreview" class="muted" style="margin-top:10px">${fileCount?fileCount+" foto dipilih.":"Belum ada foto dipilih."}</div>
  <div class="btn-row" style="margin-top:14px"><button class="btn btn-muted" type="button" data-action="close-sheet">Batal</button><button class="btn btn-accent" type="button" data-action="manual-save">Simpan & Atur Sisi</button></div>`,"manual","small");
}
async function saveManualAdd(mode){
 const nameInput=$("manualName");
 const name=((mode&&state.manualPendingName)?state.manualPendingName:(nameInput?nameInput.value:"")||"").trim();
 const files=state.manualDraft?state.manualDraft.files:[];
 if(!name)return toast("Nama tipe mobil wajib diisi",true);
 if(!files.length)return toast("Pilih foto dulu",true);
 const dup=activeCars().find(c=>normName(c.name)===normName(name));
 if(dup&&!mode){
  state.manualPendingName=name;
  openSheet(`${sheetHead("Nama Sudah Ada di Katalog","\""+name+"\" sudah ada. Update mobil lama dengan foto baru ini, atau simpan sebagai mobil baru dengan nama yang sama?")}
   <div class="btn-row"><button class="btn btn-muted" type="button" data-action="manual-dup-cancel">Batal</button><button class="btn btn-muted" type="button" data-action="manual-dup-new">Simpan Sebagai Baru</button><button class="btn btn-accent" type="button" data-action="manual-dup-update">Update Mobil Lama</button></div>`,"manual-duplicate","small");
  return;
 }
 showProgress("Menyimpan Mobil",name,0,false,{done:0,total:files.length});
 try{
  const photos=[];
  for(let fi=0;fi<files.length;fi++){
   updateProgress(name+" · foto "+(fi+1)+"/"+files.length,fi/files.length*100,{done:fi,total:files.length});
   photos.push(await processImageBlob(files[fi],files[fi].name));
  }
  updateProgress("Menyimpan ke katalog…",100,{done:files.length,total:files.length});
  let car;
  if(mode==="update"&&dup){
   car=dup;
   car.photos.push(...photos);
  }else{
   car=normalizeCar({name,nameSource:"gudang",photos});
   state.cars.unshift(car);
  }
  photos.forEach(p=>markDirty(car,p.id));
  await saveCar(car);
  state.manualDraft=null;state.manualPendingName="";
  renderAll();hideProgress();if(navigator.onLine===false||!state.user)toast("Mobil tersimpan di perangkat, menunggu sinkron");openEditor(car.id,"side");
 }catch(e){hideProgress();toast("Gagal menyimpan: "+e.message,true)}
}
/* Detail & editor */
async function openDetail(id){
 const car=carById(id);if(!car)return;
 state.selectedId=id;
 const st=carStatus(car),front=photoBySide(car,"depan")||car.photos[0],info=carMissingInfo(car),isBulkCar=(()=>{try{return localStorage.getItem("platBulkCatalogId")===car.id}catch(e){return false}})();
 openSheet(`${sheetHead(car.name,st.label+" · Status hanya info")}
  ${front&&(front.thumb||front.img)?`<img class="detail-img" id="detailImg" src="${front.img||front.thumb}" alt="${esc(car.name)}">`:`<div class="empty"><b>Belum ada foto</b></div>`}
  ${dotsHtml(car)}
  <p class="missing-info">${esc(info.text)}</p>
  <button class="btn btn-accent btn-full" type="button" data-action="send-car" data-id="${car.id}" style="margin-top:10px" ${info.canSend?"":"disabled"}>${isBulkCar?"Perbarui di Bulk":"Kirim ke Bulk"}</button>
  <button class="btn btn-ai-outline btn-full" type="button" data-action="ai-detect-car" data-id="${car.id}" style="margin-top:8px">✦ Deteksi Sisi & Plat</button>
  <div class="btn-row detail-actions" style="margin-top:8px">
   <button class="btn btn-muted" type="button" data-action="open-editor" data-id="${car.id}" data-tab="side">Atur Sisi</button>
   <button class="btn btn-muted" type="button" data-action="open-editor" data-id="${car.id}" data-tab="calib">Kalibrasi</button>
   <button class="btn btn-muted" type="button" data-action="open-editor" data-id="${car.id}" data-tab="preview">Semua Sisi</button>
  </div>
  <div class="btn-row detail-actions" style="margin-top:8px">
   <button class="btn btn-muted" type="button" data-action="export-car" data-id="${car.id}">Export Paket Mobil</button>
   <button class="btn btn-danger" type="button" data-action="trash-car" data-id="${car.id}">Hapus ke Sampah</button>
  </div>`,"detail","wide");
 if(front&&!front.img&&state.mode==="firebase"){
  const shownWait=showWait("Tunggu sebentar","Mengambil foto "+car.name+" dari server…");
  try{await loadCarPhoto(car,front);const img=$("detailImg");if(img&&front.img)img.src=front.img}
  catch(e){toast("Gagal memuat foto: "+e.message,true)}
  finally{hideWait(shownWait)}
 }
}
async function openEditor(id,tab){
 const car=carById(id);if(!car||state.editorOpening)return;
 state.editorOpening=true;
 state.selectedId=id;state.editorTab=tab||(sideArranged(car)?"calib":"side");
 if(!calibPhotoForSide(car,state.calibSide))state.calibSide=VIEWS.find(v=>calibPhotoForSide(car,v))||"depan";
 const shownWait=showWait("Tunggu sebentar","Memuat foto "+car.name+"…");
 try{
  await nextPaint();
  await flushSave(car);
  const fresh=carById(id)||car;
  if(state.editorTab==="calib")await loadCarPhoto(fresh,calibPhotoForSide(fresh,state.calibSide));
  renderEditor(true);
  await waitImgsReady($("sheetPanel"),15000);
 }catch(e){toast("Gagal memuat foto: "+e.message,true);renderEditor(true)}
 finally{hideWait(shownWait);state.editorOpening=false}
}
function editorTabs(car){
 return `<div class="tabs">
  <button type="button" data-action="editor-tab" data-tab="side" class="${state.editorTab==="side"?"on":""}">Atur Sisi</button>
  <button type="button" data-action="editor-tab" data-tab="calib" class="${state.editorTab==="calib"?"on":""}">Kalibrasi</button>
  <button type="button" data-action="editor-tab" data-tab="preview" class="${state.editorTab==="preview"?"on":""}">Preview</button>
 </div>`;
}
function renderEditor(scrollTop){
 const car=carById(state.selectedId);if(!car)return;
 const st=carStatus(car);
 let body="";
 if(state.editorTab==="side")body=sideEditorHtml(car);
 else if(state.editorTab==="calib")body=calibEditorHtml(car);
 else body=previewHtml(car);
 openSheet(`
  <div class="sheet-head"><div class="grow"><h2>${esc(car.name)}</h2><p><span class="badge ${st.cls}">${st.label}</span>${car._pendingSync?' <span class="badge warn">Menunggu sinkron</span>':""} <span class="muted">Status hanya info</span></p></div>
  <button class="icon-act" type="button" data-action="detail" data-id="${car.id}" aria-label="Detail"><svg class="i" viewBox="0 0 24 24"><path d="M19 12H5m6-6-6 6 6 6"/></svg></button>
  <button class="icon-act" type="button" data-action="close-sheet" aria-label="Tutup"><svg class="i" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg></button></div>
  ${editorTabs(car)}
  <div class="editor-body">${body}</div>`,"editor","editor",!scrollTop);
 if(state.editorTab==="side")bindSideDrag(car);
 if(state.editorTab==="calib")bindCalibration(car);
 if(state.editorTab==="preview"){requestAnimationFrame(()=>fitPreviewPlates());$("sheetPanel").querySelectorAll(".preview-wrap img.preview").forEach(img=>{const refit=()=>requestAnimationFrame(()=>fitPreviewPlates());if(img.complete&&img.naturalWidth)refit();else{img.addEventListener("load",refit,{once:true});if(img.decode)img.decode().then(refit).catch(()=>{})}})}
}
function sideSlotPhotos(car){
 const slots=VIEWS.map(v=>{const p=photoBySide(car,v);return p?{photo:p,provisional:false}:null});
 const used=new Set(slots.filter(Boolean).map(x=>x.photo.id));
 const queue=car.photos.filter(p=>!used.has(p.id));
 for(let i=0;i<slots.length&&queue.length;i++){
  if(!slots[i])slots[i]={photo:queue.shift(),provisional:true};
 }
 return slots;
}
function calibPhotoForSide(car,side){
 const slot=sideSlotPhotos(car)[VIEWS.indexOf(side)];
 const photo=slot?slot.photo:null;
 if(photo&&slot.provisional&&photo.calibration&&photo.calibration.source==="none"&&!photo.calibration.aiDone)photo.calibration.hidden=(side==="kiri"||side==="kanan");
 return photo;
}
function materializeSideSlots(car,excludeId){
 sideSlotPhotos(car).forEach((slot,i)=>{
  if(slot&&slot.provisional&&slot.photo.id!==excludeId)slot.photo.side=VIEWS[i];
 });
}
function sideEditorHtml(car){
 const slots=sideSlotPhotos(car);
 const used=new Set(slots.filter(Boolean).map(x=>x.photo.id));
 const backup=car.photos.filter(p=>!used.has(p.id));
 const slotHtml=VIEWS.map((v,i)=>{
  const slot=slots[i],p=slot?slot.photo:null;
  return `<div class="side-slot" data-slot-side="${v}">
   <div class="side-slot-photo${p?" drag-photo":""}"${p?` data-photo-id="${p.id}"`:""}>
    ${p?(p.thumb||p.img?`<img src="${p.thumb||p.img}" alt="${esc(p.fileName)}" draggable="false" loading="lazy">`:"▦"):"Kosong"}
   </div>
   <div class="side-slot-label">${VIEW_LABEL[v]}${p&&calibAiDone(car,v)?` <span class="ok">✓</span>`:""}</div>
  </div>`;
 }).join("");
 return `<div class="editor-layout"><div>
  <div class="fld"><label for="carNameInput">Nama / Tipe Mobil</label><input class="inp" id="carNameInput" value="${esc(car.name)}" autocomplete="off"></div>
  <p class="muted" style="margin-bottom:10px">Seret foto ke posisi yang benar. Kalau urutannya sudah benar, tekan Sudah Sesuai. Ketuk foto untuk ganti atau hapus. Semua perubahan tersimpan otomatis.</p>
  <div class="side-slots">${slotHtml}</div> ${sideArranged(car)||!car.photos.length?"":`<button class="btn btn-accent" type="button" data-action="side-ok" style="width:100%;margin-top:10px">✓ Sudah Sesuai</button>`}
  ${backup.length?`<div class="backup-zone" data-backup-zone="1"><h3>Foto Cadangan</h3><div class="backup-row">${backup.map(p=>`
   <div class="backup-item"><div class="side-slot-photo drag-photo" data-photo-id="${p.id}">${p.thumb||p.img?`<img src="${p.thumb||p.img}" alt="${esc(p.fileName)}" draggable="false" loading="lazy">`:"▦"}</div><span>Cadangan</span></div>`).join("")}</div></div>`:""}
 </div>
 <aside class="inspector"><section class="box">
  <div class="kv"><span>Atur sisi</span><b>${sideArranged(car)?"Sudah diatur":"Belum diatur"}</b></div>
  <div class="kv"><span>Kalibrasi AI D/B</span><b>${calibAiDone(car,"depan")&&calibAiDone(car,"belakang")?"Sudah":"Belum"}</b></div>
  <div class="kv"><span>Foto total</span><b>${car.photos.length}</b></div>
 </section></aside></div>`;
}
function openPhotoMenu(car,photoId){
 const p=car.photos.find(x=>x.id===photoId);if(!p)return;
 const slotIndex=sideSlotPhotos(car).findIndex(x=>x&&x.photo.id===photoId);
 const label=p.side?VIEW_LABEL[p.side]:(slotIndex>=0?VIEW_LABEL[VIEWS[slotIndex]]+" (belum diatur)":"Cadangan");
 openSheet(`${sheetHead(label,p.fileName)}
  ${p.img||p.thumb?`<img class="detail-img" src="${p.img||p.thumb}" alt="${esc(p.fileName)}">`:""}
  <div class="btn-row" style="margin-top:12px">
   <button class="btn btn-muted" type="button" data-action="lightbox" data-src="${p.img||p.thumb}" data-title="${esc(car.name)} · ${esc(label)}">Lihat Besar</button>
   <button class="btn btn-muted" type="button" data-action="replace-photo" data-photo="${p.id}">Ganti Foto</button>
  </div>
  <div class="btn-row" style="margin-top:8px">
   ${p.side?`<button class="btn btn-muted" type="button" data-action="clear-side" data-photo="${p.id}">Lepas Sisi</button>`:""}
   <button class="btn btn-danger" type="button" data-action="delete-photo" data-photo="${p.id}">Hapus Foto</button>
   <button class="btn btn-muted" type="button" data-action="photo-menu-back">Kembali</button>
  </div>`,"photo-menu","small");
}
function bindSideDrag(car){
 $("sheetPanel").querySelectorAll(".drag-photo").forEach(el=>{
  el.addEventListener("contextmenu",e=>e.preventDefault());
  el.addEventListener("pointerdown",e=>{
   if(e.button!=null&&e.button>0)return;
   const photoId=el.dataset.photoId;
   const startX=e.clientX,startY=e.clientY;
   const rect=el.getBoundingClientRect();
   let dragging=false,clone=null,hot=null,done=false;
   try{el.setPointerCapture(e.pointerId)}catch(err){}
   const clearHot=()=>{if(hot){hot.classList.remove("drop-hot");hot=null}};
   const zoneAt=(x,y)=>{
    let found=null;
    $("sheetPanel").querySelectorAll(".side-slot,[data-backup-zone]").forEach(zone=>{
     const r=zone.getBoundingClientRect();
     if(x>=r.left&&x<=r.right&&y>=r.top&&y<=r.bottom)found=zone;
    });
    return found;
   };
   const move=ev=>{
    if(!dragging&&Math.hypot(ev.clientX-startX,ev.clientY-startY)<6)return;
    ev.preventDefault();
    if(!dragging){
     dragging=true;
     el.classList.add("drag-src");
     const img=el.querySelector("img");
     if(img){
      clone=img.cloneNode();
      clone.className="drag-clone";
      clone.style.width=rect.width+"px";
      clone.style.height=rect.height+"px";
      document.getElementById("srSheet").appendChild(clone);
     }
    }
    if(clone){
     clone.style.left=(ev.clientX-rect.width/2)+"px";
     clone.style.top=(ev.clientY-rect.height/2)+"px";
    }
    clearHot();
    hot=zoneAt(ev.clientX,ev.clientY);
    if(hot)hot.classList.add("drop-hot");
   };
   const finish=(ev,cancelled)=>{
    if(done)return;done=true;
    window.removeEventListener("pointermove",move);
    window.removeEventListener("pointerup",up);
    window.removeEventListener("pointercancel",cancel);
    el.classList.remove("drag-src");
    if(clone)clone.remove();
    const target=cancelled?null:(zoneAt(ev.clientX,ev.clientY)||hot);
    clearHot();
    if(cancelled)return;
    if(!dragging){openPhotoMenu(car,photoId);return}
    if(!target)return;
    const dragged=car.photos.find(p=>p.id===photoId);if(!dragged)return;
    if(target.dataset.backupZone){
     if(!dragged.side&&!sideSlotPhotos(car).some(x=>x&&x.photo.id===photoId))return;
     materializeSideSlots(car,photoId);
     dragged.side=null;
    }else{
     const targetSide=target.dataset.slotSide;
     const sourceSlot=el.closest(".side-slot");
     materializeSideSlots(car);
     if(!(sourceSlot&&sourceSlot.dataset.slotSide===targetSide)){
      const occupant=photoBySide(car,targetSide);
      const oldSide=dragged.side||null;
      if(occupant&&occupant.id!==dragged.id)occupant.side=oldSide;
      dragged.side=targetSide;
     }
    }
    car.sideArranged=true;
    car.photos.forEach(p=>{applySidePlateDefault(p);markDirty(car,p.id)});
    scheduleSave(car);renderAll();renderEditor(false);
   };
   const up=ev=>finish(ev,false);
   const cancel=ev=>finish(ev,true);
   window.addEventListener("pointermove",move,{passive:false});
   window.addEventListener("pointerup",up);
   window.addEventListener("pointercancel",cancel);
  });
 });
}
function calibEditorHtml(car){
 const side=state.calibSide,photo=calibPhotoForSide(car,side);
 const sideTabs=`<div class="calib-tabs">${VIEWS.map(v=>{const assigned=photoBySide(car,v),p=calibPhotoForSide(car,v);const suffix=assigned?(calibAiDone(car,v)?" ✓":""):p?" · belum diatur":" · kosong";return `<button type="button" data-action="calib-side" data-side="${v}" class="${side===v?"on":""}">${VIEW_LABEL[v]}${suffix}</button>`}).join("")}</div>`;
 if(!photo)return `${sideTabs}<div class="empty"><b>Sisi ${VIEW_LABEL[side]} belum ada</b><p>Belum ada foto di slot ${VIEW_LABEL[side]} pada Atur Sisi.</p><br><button class="btn btn-accent" type="button" data-action="editor-tab" data-tab="side">Atur Sisi</button></div>`;
 const c=photo.calibration;
 const aiAllowed=side==="depan"||side==="belakang";
 return `${sideTabs}<div class="calib-simple">
  <div class="calib-stage"><div class="image-wrap" id="calibWrap">
   <img class="preview" id="calibImg" src="${photo.img||photo.thumb}" alt="${esc(car.name)} ${VIEW_LABEL[side]}" draggable="false">
<!-- logo tukar dibuang -->
   <div class="plate plate-overlay" id="calibPlate"><span class="plate-text just2"><span class="np">S</span><span class="np">3</span><span class="np">LVI</span></span><span class="plate-year" aria-hidden="true">11 · 03</span></div>
  </div></div>
  <div class="calib-tools">
   <label class="toggle-tile"><span>Sembunyikan plat di sisi ini</span><input type="checkbox" id="hidePlateChk" ${c.hidden?"checked":""}><i class="toggle-pill"></i></label>
   <button type="button" class="btn btn-muted calib-ganti" data-action="replace-photo" data-photo="${photo.id}">↻ Ganti</button>
   <button type="button" class="icon-act danger calib-trash" data-action="delete-photo" data-photo="${photo.id}" title="Hapus gambar" aria-label="Hapus gambar"><svg class="i" viewBox="0 0 24 24"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6"/></svg></button>
  </div>
  <div class="nudge-bar"><span>Geser Presisi (0.5%)</span><div class="nudge-btns">
   <button type="button" data-action="nudge-calib" data-dx="-0.5" data-dy="0" aria-label="Geser kiri">←</button>
   <button type="button" data-action="nudge-calib" data-dx="0" data-dy="-0.5" aria-label="Geser atas">↑</button>
   <button type="button" data-action="nudge-calib" data-dx="0" data-dy="0.5" aria-label="Geser bawah">↓</button>
   <button type="button" data-action="nudge-calib" data-dx="0.5" data-dy="0" aria-label="Geser kanan">→</button>
   <button type="button" data-action="center-calib" title="Posisi tengah bawah" aria-label="Posisi tengah bawah">◎</button>
  </div></div>
  <div class="ctl calib-size"><label for="sl-scale"><span>Ukuran Plat</span><output id="out-scale"></output></label>
   <input type="range" id="sl-scale" data-calib="scale" data-unit="%" min="10" max="200" step="1" value="${Number(c.scale)||100}"></div>
  <div class="ai-pair">
   <button type="button" class="btn btn-contrast" id="aiOneBtn" data-action="ai-calib-one" ${aiAllowed?"":"disabled"}><span id="aiOneLabel">✦ AI 1 Sisi</span></button>
   <button type="button" class="btn btn-accent" id="aiAllBtn" data-action="ai-calib-all"><span id="aiAllLabel">✦ AI Semua Sisi</span></button>
   <button type="button" class="btn btn-danger" id="aiStopBtn" data-action="stop-ai" hidden>Stop</button>
  </div>
 </div>`;
}
function previewHtml(car){
 return `<div class="preview-grid">${VIEWS.map(v=>{const p=photoBySide(car,v);if(!p)return `<div class="preview-item"><h3>${VIEW_LABEL[v]}</h3><div class="empty" style="padding:24px"><b>Kosong</b></div></div>`;
 const c=p.calibration;
 return `<div class="preview-item"><h3>${VIEW_LABEL[v]} ${calibAiDone(car,v)?"✓":""}</h3>
 <div class="preview-stage"><div class="image-wrap preview-wrap" data-scale="${c.scale}" data-left="${parseFloat(c.left)||50}" data-top="${parseFloat(c.top)||80}" data-rotate="${c.rotate||0}" data-skewx="${c.skewX||0}" data-skewy="${c.skewY||0}" data-hidden="${c.hidden?1:0}">
 <img class="preview" src="${p.thumb||p.img}" alt="${esc(car.name)} ${VIEW_LABEL[v]}" loading="lazy">
 <div class="plate plate-overlay preview-plate"><span class="plate-text just2"><span class="np">S</span><span class="np">3</span><span class="np">LVI</span></span><span class="plate-year" aria-hidden="true">11 · 03</span></div>
 </div></div></div>`}).join("")}</div>
 <div class="btn-row" style="margin-top:12px"><button class="btn btn-muted" type="button" data-action="export-car" data-id="${car.id}">Export Paket Mobil</button></div>`;
}
function fitPreviewPlates(){
 const panel=$("sheetPanel");if(!panel)return;
 panel.querySelectorAll(".preview-wrap").forEach(wrap=>{
  const plate=wrap.querySelector(".preview-plate");if(!plate)return;
  const img=wrap.querySelector("img.preview"),w=wrap.getBoundingClientRect().width;if(!w||(img&&(!img.complete||!img.naturalWidth))){plate.style.opacity="0";return}
  const k=(w/REF_W)*((Number(wrap.dataset.scale)||100)/100);
  plate.style.left=(Number(wrap.dataset.left)||50)+"%";
  plate.style.top=(Number(wrap.dataset.top)||80)+"%";
  plate.style.transform=`translate(-50%,-50%) scale(${k}) rotate(${Number(wrap.dataset.rotate)||0}deg) skew(${Number(wrap.dataset.skewx)||0}deg,${Number(wrap.dataset.skewy)||0}deg)`;
  plate.style.opacity=wrap.dataset.hidden==="1"?"0":"1";
 });
}
function currentCalibPhoto(){const car=carById(state.selectedId);return car?calibPhotoForSide(car,state.calibSide):null}
function applyCalibPlate(){
 const photo=currentCalibPhoto(),wrap=$("calibWrap"),plate=$("calibPlate");
 if(!photo||!wrap||!plate)return;
 const c=photo.calibration,img=$("calibImg");
 const w=window.innerWidth>=980?(wrap.getBoundingClientRect().width||(img?img.clientWidth:0)||REF_W):((img?img.clientWidth:0)||REF_W);
 const k=(w/REF_W)*((Number(c.scale)||100)/100);
 plate.style.left=c.left;plate.style.top=c.top;
 plate.style.transform=`translate(-50%,-50%) scale(${k}) rotate(${c.rotate||0}deg) skew(${c.skewX||0}deg,${c.skewY||0}deg)`;
 plate.style.opacity=c.hidden?"0":"1";
 plate.style.pointerEvents=c.hidden?"none":"";
 $("sheetPanel").querySelectorAll("[data-calib]").forEach(input=>{
  const key=input.dataset.calib,val=Number(c[key])||0;
  if(document.activeElement!==input)input.value=val;
  const out=$("out-"+key);if(out)out.textContent=(Math.round(val*10)/10)+input.dataset.unit;
  input.style.setProperty("--p",((val-Number(input.min))/(Number(input.max)-Number(input.min))*100)+"%");
 });
 const hide=$("hidePlateChk");
 if(hide)hide.checked=!!c.hidden;
}
function bindCalibration(car){
 const photo=currentCalibPhoto();if(!photo)return;
 const img=$("calibImg"),plate=$("calibPlate"),wrap=$("calibWrap");
 const apply=()=>requestAnimationFrame(applyCalibPlate);
 if(img){if(img.complete)apply();else img.addEventListener("load",apply,{once:true})}
 apply();
 $("sheetPanel").querySelectorAll("[data-calib]").forEach(input=>{
  input.addEventListener("input",()=>{
   const c=photo.calibration;
   c[input.dataset.calib]=Math.round(parseFloat(input.value)*10)/10;
   c.source="manual";c.updatedAt=Date.now();
   applyCalibPlate();scheduleSave(car,photo.id);
  });
  input.addEventListener("change",()=>{state.pendingRender=true});
 });
 const hide=$("hidePlateChk");
 if(hide)hide.addEventListener("change",()=>{photo.calibration.hidden=hide.checked;photo.calibration.source="manual";photo.calibration.updatedAt=Date.now();scheduleSave(car,photo.id);applyCalibPlate()});
 if(plate&&wrap){
  let dragging=false,startX=0,startY=0,startLeft=50,startTop=80;
  plate.addEventListener("pointerdown",e=>{
   e.preventDefault();dragging=true;plate.setPointerCapture(e.pointerId);
   startX=e.clientX;startY=e.clientY;
   startLeft=parseFloat(photo.calibration.left)||50;startTop=parseFloat(photo.calibration.top)||80;
  });
  plate.addEventListener("pointermove",e=>{
   if(!dragging)return;
   const r=wrap.getBoundingClientRect();
   const nl=clamp(startLeft+((e.clientX-startX)/r.width)*100,0,100);
   const nt=clamp(startTop+((e.clientY-startY)/r.height)*100,0,100);
   photo.calibration.left=(Math.round(nl*100)/100)+"%";
   photo.calibration.top=(Math.round(nt*100)/100)+"%";
   photo.calibration.source="manual";photo.calibration.updatedAt=Date.now();
   applyCalibPlate();
  });
  const end=()=>{if(!dragging)return;dragging=false;scheduleSave(car,photo.id)};
  plate.addEventListener("pointerup",end);plate.addEventListener("pointercancel",end);
 }
}
window.addEventListener("resize",()=>{applyCalibPlate();fitPreviewPlates()});

/* AI per perangkat */
function aiSettings(){
 const provider=localStorage.getItem("aiProvider")||"gemini",model=localStorage.getItem("aiModel")||"gemini-3.8-flash",key=(localStorage.getItem("aiApiKey")||"").trim();
 if(!key&&provider!=="ovh")throw new Error("Isi API key dulu di Setelan");
 return{provider,model,key};
}
async function fetchJson(url,opts){
 let res;
 try{res=await fetch(url,Object.assign({},opts,{signal:state.aiAbort?state.aiAbort.signal:undefined}))}
 catch(e){if(e&&e.name==="AbortError")throw new Error("Dibatalkan");throw new Error("Koneksi gagal. Periksa internet atau izin CORS.")}
 let data=null;try{data=await res.json()}catch(e){data={}}
 return{res,data};
}
async function geminiCall(model,key,prompt,image,json){
 for(let i=0;i<2;i++){
  if(state.aiCancel)throw new Error("Dibatalkan");
  const parts=[{text:prompt}];
  if(image)parts.push({inline_data:{mime_type:"image/jpeg",data:image.split(",")[1]}});
  const body={contents:[{parts}]};
  if(json)body.generationConfig={responseMimeType:"application/json"};
  const{res,data}=await fetchJson(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(key)}`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)});
  if(!data.error&&res.ok){const c=data.candidates&&data.candidates[0];return((c&&c.content&&c.content.parts)||[]).map(x=>x.text||"").join("")}
  const code=(data.error&&data.error.code)||res.status;
  if(code===503&&i<1){await sleep(2000);continue}
  const err=new Error((data.error&&data.error.message)||("HTTP "+res.status));err.code=code;throw err;
 }
}
async function askAI(prompt,image,test){
 const{provider,model,key}=aiSettings();
 if(provider==="gemini"){
  if(test)return geminiCall(model,key,prompt,null,false);
  try{return await geminiCall(model,key,prompt,image,true)}
  catch(err){
   if(model!=="gemini-2.5-flash"&&(err.code===503||err.code===404||/high demand/i.test(err.message)))return geminiCall("gemini-2.5-flash",key,prompt,image,true);
   throw err;
  }
 }
 if(["openai","groq","openrouter","zhipu","ovh"].includes(provider)){
  const content=[{type:"text",text:prompt}];
  if(image)content.push({type:"image_url",image_url:{url:image}});
  const body={model,messages:[{role:"user",content}]};
  if(test)body.max_tokens=5;
  else if(["openai","groq","openrouter"].includes(provider))body.response_format={type:"json_object"};
  const urls={openai:"https://api.openai.com/v1/chat/completions",groq:"https://api.groq.com/openai/v1/chat/completions",openrouter:"https://openrouter.ai/api/v1/chat/completions",zhipu:"https://open.bigmodel.cn/api/paas/v4/chat/completions",ovh:"https://oai.endpoints.kepler.ai.cloud.ovh.net/v1/chat/completions"};
  const headers={"Content-Type":"application/json"};
  if(key)headers.Authorization="Bearer "+key;
  const{res,data}=await fetchJson(urls[provider],{method:"POST",headers,body:JSON.stringify(body)});
  if(!res.ok||data.error)throw new Error((data.error&&(data.error.message||data.error.detail))||("HTTP "+res.status));
  return(data.choices&&data.choices[0]&&data.choices[0].message&&data.choices[0].message.content)||"";
 }
 const content=[];
 if(image)content.push({type:"image",source:{type:"base64",media_type:"image/jpeg",data:image.split(",")[1]}});
 content.push({type:"text",text:prompt});
 const{res,data}=await fetchJson("https://api.anthropic.com/v1/messages",{method:"POST",headers:{"Content-Type":"application/json","x-api-key":key,"anthropic-version":"2023-06-01","anthropic-dangerous-direct-browser-access":"true"},body:JSON.stringify({model,max_tokens:test?8:300,messages:[{role:"user",content}]})});
 if(!res.ok||data.error)throw new Error((data.error&&data.error.message)||("HTTP "+res.status));
 return(data.content||[]).map(c=>c.text||"").join("");
}
function parseAiJson(text){
 if(text&&typeof text==="object"&&!Array.isArray(text))return text;
 if(Array.isArray(text))text=text.map(x=>typeof x==="string"?x:(x&&x.text)||"").join("");
 const s=String(text||"").replace(/```(?:json)?/gi,"");
 const start=s.indexOf("{");
 if(start<0)throw new Error("Respons AI tidak valid");
 let depth=0,inStr=false,esc=false;
 for(let i=start;i<s.length;i++){
  const ch=s[i];
  if(inStr){if(esc)esc=false;else if(ch==="\\")esc=true;else if(ch==='"')inStr=false;continue}
  if(ch==='"')inStr=true;
  else if(ch==="{")depth++;
  else if(ch==="}"&&--depth===0)return JSON.parse(s.slice(start,i+1));
 }
 throw new Error("Respons AI tidak valid");
}
function applyAiBoxToPhoto(photo,r){
 const v=[Number(r.ymin),Number(r.xmin),Number(r.ymax),Number(r.xmax)];
 const missing=v.some(n=>!isFinite(n)||n<0)||v[2]<=v[0]||v[3]<=v[1];
 if(missing){
  photo.calibration.aiStatus="not-found";photo.calibration.checked=false;photo.calibration.hidden=false;photo.calibration.updatedAt=Date.now();
  return false;
 }
 const[ymin,xmin,ymax,xmax]=v;
 const c=photo.calibration;
 c.left=clamp((xmin+xmax)/20,0,100)+"%";
 c.top=clamp((ymin+ymax)/20,0,100)+"%";
 const frac=(xmax-xmin)/1000;
 c.scale=window.innerWidth>=980?clamp(Math.round(frac*REF_W/PLATE_W*1000)/10,10,200):clamp(Math.round(frac*REF_W/PLATE_W*100),10,200);
 c.hidden=false;c.source="ai";c.checked=false;c.aiDone=true;c.aiStatus="done";c.updatedAt=Date.now();
 return true;
}
async function aiCalibratePhoto(car,photo){
 await loadCarPhoto(car,photo);
 if(!photo.img)throw new Error("Foto belum termuat");
 state.aiAbort=new AbortController();
 try{
  const text=await askAI(AI_PLATE_PROMPT,photo.img,false);
  if(state.aiCancel)throw new Error("Dibatalkan");
  return applyAiBoxToPhoto(photo,parseAiJson(text));
 }finally{state.aiAbort=null}
}
function resolveAiSide(r){
 const view=String(r.view||"").toLowerCase();
 const side=String(r.side||"").toLowerCase();
 const front=String(r.front_end||"").toLowerCase();
 const rear=String(r.rear_end||"").toLowerCase();
 const flank=r.flank_dominant===true||String(r.flank_dominant||"").toLowerCase()==="true";
 const sideView=flank||view==="samping"||view==="depan_3_4"||view==="belakang_3_4"||side==="kiri"||side==="kanan";
 if(sideView&&front==="kiri"&&rear==="kanan")return"kiri";
 if(sideView&&front==="kanan"&&rear==="kiri")return"kanan";
 return VIEWS.includes(side)?side:"lainnya";
}
async function aiScanSides(car){
 await loadCarPhotos(car);
 const rearrange=!sideArranged(car);
 const targetSides=rearrange?VIEWS.slice():VIEWS.filter(side=>!photoBySide(car,side));
 const targets=car.photos.filter(p=>p.img&&(rearrange||!p.side));
 const candidates=[];
 for(const photo of targets){
  if(state.aiCancel)break;
  state.aiAbort=new AbortController();
  try{
   const r=parseAiJson(await askAI(AI_SIDE_PROMPT,photo.img,false));
   const side=resolveAiSide(r),conf=Number(r.confidence)||0;
   if(targetSides.includes(side)&&conf>=55)candidates.push({photo,r,side,conf});
  }catch(e){if(state.aiCancel||/Dibatalkan/.test(e.message))throw e;console.warn("AI scan skip",e)}
  finally{state.aiAbort=null}
 }
 let assigned=0;
 const used=new Set(),filled=new Set();
 const assignSide=(photo,side,r)=>{
  const old=photoBySide(car,side);
  if(old&&old.id!==photo.id)old.side=null;
  photo.side=side;
  if(side==="depan"||side==="belakang"){if(r){applyAiBoxToPhoto(photo,r);photo.calibration.aiDone=false;photo.calibration.source="none";photo.calibration.aiStatus="none"}}
  else applySidePlateDefault(photo);
  used.add(photo.id);filled.add(side);assigned++;
 };
 candidates.sort((a,b)=>b.conf-a.conf).forEach(c=>{
  if(!used.has(c.photo.id)&&!filled.has(c.side))assignSide(c.photo,c.side,c.r);
 });
 if(rearrange&&targets.length===VIEWS.length){
  const missing=VIEWS.filter(side=>!filled.has(side));
  const rest=targets.filter(p=>!used.has(p.id));
  if(missing.length===1&&rest.length===1)assignSide(rest[0],missing[0],null);
 }
 if(filled.size===targetSides.length&&sideComplete(car))car.sideArranged=true;
 else if(rearrange)car.sideArranged=false;
 car.photos.forEach(p=>markDirty(car,p.id));
 return assigned;
}
async function runAiForCar(car,force,opts){
 let changed=0,primaryError=null;
 const progress=(msg,pct)=>{if(opts&&opts.onProgress)opts.onProgress(msg,pct)};
 try{
  progress("Mengambil foto "+car.name+"…",5);
  await loadCarPhotos(car);
  if(opts&&opts.forceSide)car.sideArranged=false;
  if(!sideArranged(car)||!sideComplete(car)){
   progress("Mendeteksi sisi "+car.name+"…",15);
   changed+=await aiScanSides(car);
  }
  for(const side of["depan","belakang"]){
   if(state.aiCancel)break;
   const photo=photoBySide(car,side);
   if(!photo)continue;
   if(calibAiDone(car,side)&&!force)continue;
   progress("Kalibrasi plat "+VIEW_LABEL[side].toLowerCase()+" "+car.name+"…",side==="depan"?55:75);
   const ok=await aiCalibratePhoto(car,photo);
   markDirty(car,photo.id);changed+=ok?1:0;
  }
  progress("Menyimpan "+car.name+"…",90);
 }catch(e){primaryError=e}
 try{await saveCar(car)}catch(e){if(!primaryError)primaryError=e;else console.warn("AI save skip",car.name,e)}
 if(primaryError)throw primaryError;
 return changed;
}
async function aiMass(){
 if(offlineCatalogWarn("AI Massal"))return;
 const cars=activeCars().filter(c=>carStatus(c).rank<4);
 if(!cars.length)return toast("Tidak ada antrean AI");
 try{aiSettings()}catch(e){toast(e.message,true);gotoSettings();return}
 state.aiCancel=false;
 let done=0,changed=0;
 showProgress("AI Massal 4 Sisi","Menyiapkan antrean…",0,true,{done:0,total:cars.length});
 try{
  for(const car of cars){
   if(state.aiCancel)break;
   updateProgress(car.name,done/cars.length*100,{done,total:cars.length});
   try{changed+=await runAiForCar(car,false)}catch(e){if(state.aiCancel)break;console.warn("AI massal skip",car.name,e)}
   done++;updateProgress(car.name+" selesai",done/cars.length*100,{done,total:cars.length});renderAll();
  }
  toast(state.aiCancel?`AI dihentikan, ${done} mobil sempat diproses`:`AI selesai, ${done} mobil diproses`);
 }finally{state.aiAbort=null;hideProgress();renderAll()}
}
async function aiDetectSingle(car){
 if(!car||car.deletedAt)return;
 if(offlineCatalogWarn("Deteksi AI"))return;
 try{aiSettings()}catch(e){toast(e.message,true);closeSheet();gotoSettings();return}
 if(!car.photos.length)return toast("Mobil ini belum ada foto",true);
 state.aiCancel=false;
 showProgress("Deteksi Sisi & Plat",car.name,0,true,{done:0,total:1});
 try{
  await runAiForCar(car,true,{forceSide:true,onProgress:(msg,pct)=>updateProgress(msg,pct,{done:0,total:1})});
  updateProgress(car.name+" selesai",100,{done:1,total:1});
  const st=carStatus(car);
  toast(state.aiCancel?"AI dihentikan":st.rank===4?"Deteksi sisi & plat selesai":"Deteksi selesai, cek sisi dan kalibrasi plat",!state.aiCancel&&st.rank!==4);
 }catch(e){
  if(state.aiCancel)toast("AI dihentikan");
  else{console.warn("AI single skip",car.name,e);toast("AI gagal: "+e.message,true)}
 }finally{
  state.aiAbort=null;hideProgress();renderAll();
  if(carById(car.id)&&state.selectedId===car.id&&$("sheetPanel").dataset.kind==="detail")openDetail(car.id);
 }
}
/* Export / backup */
function carPackageData(car){
 const views={};
 VIEWS.forEach(v=>{
  const p=photoBySide(car,v);
  views[v]=p?Object.assign({},p.calibration,{img:p.img,brand:car.name,side:v,fileName:p.fileName}):null;
 });
 return{type:"showroom-car",version:1,id:car.id,name:car.name,nameSource:"gudang",nameLockedFromAi:true,exportedAt:new Date().toISOString(),views,photos:car.photos.map(p=>({id:p.id,fileName:p.fileName,side:p.side,hash:p.hash,calibration:p.calibration}))};
}
async function exportCar(id){
 const car=carById(id);if(!car)return;
 showProgress("Export Paket",car.name,20,false,{done:0,total:1});
 try{
  await loadJsZip();await loadCarPhotos(car);
  const zip=new JSZip(),folder=zip.folder(safeFileName(car.name));
  folder.file("metadata.json",JSON.stringify(carPackageData(car),null,2));
  car.photos.forEach((p,i)=>{
   if(p.img)folder.file((p.side||("cadangan-"+(i+1)))+".jpg",dataUrlToBlob(p.img));
  });
  const blob=await zip.generateAsync({type:"blob"});
  downloadBlob(blob,safeFileName(car.name)+".zip");
  updateProgress(car.name,100,{done:1,total:1});hideProgress();closeSheet();toast("Paket mobil diexport");
 }catch(e){hideProgress();toast("Export gagal: "+e.message,true)}
}
async function exportBackup(){
 const cars=state.cars.slice();
 if(!cars.length)return toast("Belum ada data untuk dibackup",true);
 showProgress("Export Backup","Menyiapkan semua mobil…",0,false,{done:0,total:cars.length});
 try{
  await loadJsZip();
  const zip=new JSZip(),meta={type:"showroom-backup",version:1,exportedAt:new Date().toISOString(),cars:[]};
  let i=0;
  for(const car of cars){
   updateProgress(car.name,i/cars.length*100,{done:i,total:cars.length});i++;
   await loadCarPhotos(car);
   const folder=zip.folder(car.id);
   const item=clone(car);
   item.photos.forEach((p,idx)=>{
    const file="photo-"+idx+".jpg";
    if(p.img)folder.file(file,dataUrlToBlob(p.img));
    p.imgFile=file;delete p.img;
   });
   meta.cars.push(item);
  }
  zip.file("showroom-backup.json",JSON.stringify(meta,null,2));
  const blob=await zip.generateAsync({type:"blob"});
  downloadBlob(blob,"showroom-backup-"+new Date().toISOString().slice(0,10)+".zip");
  updateProgress("Selesai",100,{done:cars.length,total:cars.length});hideProgress();toast("Backup diexport");
 }catch(e){hideProgress();toast("Backup gagal: "+e.message,true)}
}
async function importBackup(meta,zip){
 if(!meta||!Array.isArray(meta.cars))throw new Error("Format backup tidak valid");
 showProgress("Import Backup",meta.cars.length+" mobil",0,false,{done:0,total:meta.cars.length});
 let done=0;
 for(const raw of meta.cars){
  updateProgress(raw.name||"Mobil",done/meta.cars.length*100,{done,total:meta.cars.length});
  const car=normalizeCar(raw);
  for(let i=0;i<car.photos.length;i++){
   const p=car.photos[i],file=raw.photos&&raw.photos[i]&&raw.photos[i].imgFile;
   const entry=file?zip.file(car.id+"/"+file):null;
   if(entry){
    const blob=await entry.async("blob");
    p.img=await new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>res(r.result);r.onerror=rej;r.readAsDataURL(blob)});
   }
  }
  const existing=carById(car.id);
  if(existing)state.cars[state.cars.indexOf(existing)]=car;else state.cars.unshift(car);
  car.photos.forEach(p=>markDirty(car,p.id));
  await saveCar(car);done++;
 }
 updateProgress("Selesai",100,{done,total:meta.cars.length});renderAll();hideProgress();closeSheet();toast(done+" mobil dari backup diimport"+(navigator.onLine===false||!state.user?", menunggu sinkron":""));
}
/* Plate asset index: plat putih repo, trim sama seperti index.html */
const PLATE_PUTIH_URL="./assets/img/plat/plat_putih.png";
function trimTransparent(img){
 try{
  const w0=img.naturalWidth||img.width,h0=img.naturalHeight||img.height;
  if(!w0||!h0)return null;
  const w=w0,h=h0;
  const c=document.createElement("canvas");c.width=w;c.height=h;
  const ctx=c.getContext("2d");ctx.drawImage(img,0,0,w,h);
  const data=ctx.getImageData(0,0,w,h).data;
  let minX=w,minY=h,maxX=-1,maxY=-1;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   if(data[(y*w+x)*4+3]>40){
    if(x<minX)minX=x;if(x>maxX)maxX=x;
    if(y<minY)minY=y;if(y>maxY)maxY=y;
   }
  }
  if(maxX<0)return c;
  const out=document.createElement("canvas");
  out.width=maxX-minX+1;out.height=maxY-minY+1;
  out.getContext("2d").drawImage(c,minX,minY,out.width,out.height,0,0,out.width,out.height);
  return out;
 }catch(e){return null}
}
function trimPlatePng(img){
 try{
  const base=trimTransparent(img);
  if(!base)return null;
  const w=base.width,h=base.height;
  const data=base.getContext("2d").getImageData(0,0,w,h).data;
  const isWhite=(x,y)=>{
   const i=(y*w+x)*4,a=data[i+3];
   if(a<=10)return true;
   return data[i]>=242&&data[i+1]>=242&&data[i+2]>=242;
  };
  const rowWhite=(y,x0,x1)=>{
   let white=0,total=0;
   for(let x=x0;x<=x1;x++){total++;if(isWhite(x,y))white++}
   return total>0&&white/total>=0.97;
  };
  const colWhite=(x,y0,y1)=>{
   let white=0,total=0;
   for(let y=y0;y<=y1;y++){total++;if(isWhite(x,y))white++}
   return total>0&&white/total>=0.97;
  };
  let minX=0,minY=0,maxX=w-1,maxY=h-1;
  while(minY<maxY&&rowWhite(minY,minX,maxX))minY++;
  while(maxY>minY&&rowWhite(maxY,minX,maxX))maxY--;
  while(minX<maxX&&colWhite(minX,minY,maxY))minX++;
  while(maxX>minX&&colWhite(maxX,minY,maxY))maxX--;
  if((maxX-minX+1)<w*0.5||(maxY-minY+1)<h*0.5)return base;
  if(minX===0&&minY===0&&maxX===w-1&&maxY===h-1)return base;
  const RIM=5;
  minX=Math.max(0,minX-RIM);minY=Math.max(0,minY-RIM);
  maxX=Math.min(w-1,maxX+RIM);maxY=Math.min(h-1,maxY+RIM);
  const out=document.createElement("canvas");
  out.width=maxX-minX+1;out.height=maxY-minY+1;
  out.getContext("2d").drawImage(base,minX,minY,out.width,out.height,0,0,out.width,out.height);
  return out;
 }catch(e){return null}
}
function trimPlateAsset(){
 const plateTargets=[hostEl,document.getElementById("srSheet")].filter(Boolean);
 const setPlateImg=v=>plateTargets.forEach(el=>el.style.setProperty("--plate-img",v));
 setPlateImg("url('./assets/img/plat/plat_putih.png')");
 const done=img=>{
  if(!img)return;
  const trimmed=trimPlatePng(img)||trimTransparent(img);
  if(trimmed)setPlateImg("url('"+trimmed.toDataURL("image/png")+"')");
 };
 const img=new Image();
 img.onload=()=>done(img);
 img.onerror=()=>{
  const alt=new Image();
  alt.onload=()=>done(alt);
  alt.onerror=()=>{};
  alt.src="./assets/img/plat/plat_putih.png";
 };
 img.src=PLATE_PUTIH_URL;
}
/* Aksi UI */
let confirmReturnEditor=false;
const _askConfirm=askConfirm;
askConfirm=function(title,msg,okLabel){
 confirmReturnEditor=["editor","photo-menu"].includes($("sheetPanel").dataset.kind);
 return _askConfirm(title,msg,okLabel);
};
async function handleAction(action,el){
 const id=el.dataset.id||state.selectedId;
 const car=carById(id)||carById(state.selectedId);
 if(action==="view-grid"||action==="view-list"){state.layout=action==="view-list"?"list":"grid";try{localStorage.setItem("srLayout",state.layout)}catch(e){}renderCatalog();return}
 if(action==="close-sheet")return requestCloseSheet();
 if(action==="open-filter")return openFilterModal();
 if(action==="filter-reset"){resetFilterState();renderCatalog();if($("sheetPanel")&&$("sheetPanel").dataset.kind==="filter")openFilterModal();return}
 if(action==="confirm-yes"||action==="confirm-no"){
  const yes=action==="confirm-yes";
  if(confirmResolve)confirmResolve(yes);
  confirmResolve=null;
  if(!yes&&confirmReturnEditor)renderEditor(false);
  else if(!yes)closeSheet();
  return;
 }
 if(action==="stop-ai"){state.aiCancel=true;if(state.aiAbort)state.aiAbort.abort();toast("Menghentikan AI…");return}
 if(action==="go-settings"){closeSheet();gotoSettings();return}
 if(action==="retry-firebase"){await initFirebase();return}
 if(action==="import-zip"){$("zipInput").click();return}
 if(action==="import-photo"){state.photoPick={type:"import-direct"};$("photoInput").multiple=true;$("photoInput").click();return}
 if(action==="add-car")return openManualAdd();
 if(action==="photo-menu-back"){renderEditor(false);return}
 if(action==="detail")return openDetail(id);
 if(action==="ai-detect-car")return aiDetectSingle(carById(id));
 if(action==="open-editor")return openEditor(id,el.dataset.tab||""); if(action==="side-ok"){ if(!car||!car.photos.length)return; materializeSideSlots(car); car.sideArranged=true; car.photos.forEach(p=>{applySidePlateDefault(p);markDirty(car,p.id)}); scheduleSave(car);renderAll();renderEditor(false);toast("Sisi ditandai sudah sesuai"); return; }
 if(action==="editor-tab"){
  const tab=el.dataset.tab;if(tab===state.editorTab)return;
  const label=tab==="side"?"Atur Sisi":tab==="calib"?"Kalibrasi":"Preview";
  const c=carById(state.selectedId);
  const shownWait=showWait("Tunggu sebentar","Memuat "+label+"…");
  try{
   await nextPaint();
   state.editorTab=tab;
   if(c&&tab==="calib"){try{await loadCarPhoto(c,calibPhotoForSide(c,state.calibSide))}catch(e){toast("Gagal mengambil foto dari server: "+e.message,true)}}
   renderEditor(true);
   await waitImgsReady($("sheetPanel"),15000);
  }catch(e){toast("Gagal memuat "+label+": "+e.message,true)}
  finally{hideWait(shownWait)}
  return;
 }
 if(action==="calib-side"){
  const side=el.dataset.side;if(side===state.calibSide)return;
  const c=carById(state.selectedId);
  const shownWait=showWait("Tunggu sebentar","Memuat sisi "+VIEW_LABEL[side]+"…");
  try{
   await nextPaint();
   state.calibSide=side;
   if(c){try{await loadCarPhoto(c,calibPhotoForSide(c,side))}catch(e){toast("Gagal mengambil foto dari server: "+e.message,true)}}
   renderEditor(false);
   await waitImgsReady($("sheetPanel"),15000);
  }catch(e){toast("Gagal memuat sisi "+VIEW_LABEL[side]+": "+e.message,true)}
  finally{hideWait(shownWait)}
  return;
 }
 if(action==="confirm-import")return confirmZipImport();
 if(action==="manual-pick"){state.photoPick={type:"manual"};$("photoInput").multiple=true;$("photoInput").click();return}
 if(action==="manual-save")return saveManualAdd();
 if(action==="manual-dup-update")return saveManualAdd("update");
 if(action==="manual-dup-new")return saveManualAdd("new");
 if(action==="manual-dup-cancel")return openManualAdd();
 if(action==="toggle-send"){
  const c=carById(id);if(!c)return;
  if(state.selectedSend.has(id))state.selectedSend.delete(id);
  else{
   /* long-press sekarang hanya untuk hapus massal, semua mobil boleh dipilih */
   state.selectedSend.add(id);
  }
  renderCatalog();return;
 }
 if(action==="send-car")return sendCarsToIndex([id]);
 if(action==="lightbox"){
  $("lightboxTitle").textContent=el.dataset.title||"Preview";
  $("lightboxImg").src=el.dataset.src;
  $("lightbox").classList.add("open");try{history.pushState({modal:"lightbox"},"")}catch(e){}return;
 }
 if(action==="login"||action==="register"){
  const email=$("authEmail").value.trim(),pass=$("authPass").value;
  if(!email||!pass)return toast("Email dan password wajib diisi",true);
  const shownWait=showWait("Tunggu sebentar",action==="login"?"Login ke server…":"Mendaftarkan akun ke server…");
  try{
   if(action==="login")await withTimeout(firebase.auth().signInWithEmailAndPassword(email,pass),30000,"Server lama merespons saat login. Cek koneksi, lalu coba lagi.");
   else await withTimeout(firebase.auth().createUserWithEmailAndPassword(email,pass),30000,"Server lama merespons saat daftar. Cek koneksi, lalu coba lagi.");
   toast("Login berhasil");
  }catch(e){toast(e.message,true)}
  finally{hideWait(shownWait)}
  return;
 }
 if(action==="logout"){await firebase.auth().signOut();toast("Logout");return}
 if(!car)return;
 if(["delete-permanent","ai-calib-one","ai-calib-all"].includes(action)&&offlineCatalogWarn(action==="delete-permanent"?"Hapus permanen":"Kalibrasi AI"))return;
 if(action==="restore"){car.deletedAt=null;scheduleSave(car);renderAll();toast("Mobil dikembalikan");return}
 if(action==="trash-car"){
  if(await askConfirm("Hapus ke Sampah?",car.name+" bisa dikembalikan dari menu Sampah.","Hapus")){
   const shownWait=showWait("Tunggu sebentar","Menghapus "+car.name+" ke sampah…");
   try{
    await nextPaint();
    const fresh=carById(car.id)||car;fresh.deletedAt=Date.now();car.deletedAt=fresh.deletedAt;await saveCar(fresh);renderAll();closeSheet();toast("Dipindah ke sampah");
   }catch(e){console.warn(e);renderAll();closeSheet();toast("Gagal menghapus: "+e.message,true)}
   finally{hideWait(shownWait)}
  }
  return;
 }
 if(action==="delete-permanent"){
  if(await askConfirm("Hapus Permanen?",car.name+" dan semua fotonya akan hilang permanen.","Hapus Permanen")){
   await deleteCarPermanent(car);renderAll();closeSheet();toast("Dihapus permanen");
  }
  return;
 }
 if(action==="export-car")return exportCar(car.id);
 if(action==="clear-side"){
  const photo=car.photos.find(p=>p.id===el.dataset.photo);
  if(photo){photo.side=null;applySidePlateDefault(photo);scheduleSave(car,photo.id);renderAll();renderEditor(false)}
  return;
 }
 if(action==="delete-photo"){
  const photo=car.photos.find(p=>p.id===el.dataset.photo);
  if(!photo)return;
  if(await askConfirm("Hapus Foto?","Foto "+photo.fileName+" akan dihapus dari mobil ini.","Hapus Foto")){
   car.photos=car.photos.filter(p=>p.id!==photo.id);
   if(state.mode==="firebase"&&state.user){
    try{await carsCollection().doc(car.id).collection("photos").doc(photo.id).delete()}catch(e){}
   }
   await saveCar(car);renderAll();renderEditor(false);
  }
  return;
 }
 if(action==="replace-photo"){state.photoPick={type:"replace",carId:car.id,photoId:el.dataset.photo};$("photoInput").multiple=false;$("photoInput").click();return}
 if(action==="swap-side"){
  const cur=state.calibSide;
  openSheet(`${sheetHead("Tukar Posisi Sudut","Foto "+VIEW_LABEL[cur]+" ditukar dengan sudut mana?")}
   <div class="btn-row">${VIEWS.filter(v=>v!==cur).map(v=>`<button class="btn btn-muted" type="button" data-action="swap-side-to" data-side="${v}">${VIEW_LABEL[v]}</button>`).join("")}</div>
   <div class="btn-row" style="margin-top:8px"><button class="btn btn-muted" type="button" data-action="photo-menu-back">Batal</button></div>`,"swap-side","small");
  return;
 }
 if(action==="swap-side-to"){
  const from=state.calibSide,to=el.dataset.side;
  materializeSideSlots(car);
  const a=photoBySide(car,from),b=photoBySide(car,to);
  if(a)a.side=b?to:null;
  if(b)b.side=from;
  car.sideArranged=true;
  car.photos.forEach(p=>{applySidePlateDefault(p);markDirty(car,p.id)});
  state.calibSide=to;
  scheduleSave(car);renderAll();renderEditor(false);return;
 }
 if(action==="nudge-calib"||action==="center-calib"){
  const photo=currentCalibPhoto();if(!photo)return;
  const c=photo.calibration;
  if(action==="center-calib"){c.left="50%";c.top="80%"}
  else{
   c.left=(Math.round(clamp((parseFloat(c.left)||50)+Number(el.dataset.dx||0),0,100)*100)/100)+"%";
   c.top=(Math.round(clamp((parseFloat(c.top)||80)+Number(el.dataset.dy||0),0,100)*100)/100)+"%";
  }
  c.source="manual";c.updatedAt=Date.now();
  applyCalibPlate();scheduleSave(car,photo.id);return;
 }
 if(action==="ai-calib-one"||action==="ai-calib-all"){
  try{aiSettings()}catch(e){toast(e.message,true);closeSheet();gotoSettings();return}
  const sides=(action==="ai-calib-all"?["depan","belakang"]:[state.calibSide]).filter(side=>calibPhotoForSide(car,side));
  if(!sides.length)return toast("Foto depan/belakang belum ada",true);
  state.aiCancel=false;
  const oneBtn=$("aiOneBtn"),allBtn=$("aiAllBtn"),stopBtn=$("aiStopBtn"),oneLabel=$("aiOneLabel"),allLabel=$("aiAllLabel");
  if(oneBtn)oneBtn.disabled=true;
  if(allBtn)allBtn.disabled=true;
  if(stopBtn)stopBtn.hidden=false;
  try{
   let ok=0;
   for(let i=0;i<sides.length;i++){
    if(state.aiCancel)break;
    const side=sides[i],photo=calibPhotoForSide(car,side);
    const label=action==="ai-calib-all"?"Proses ("+(i+1)+"/"+sides.length+")...":"Mendeteksi...";
    if(action==="ai-calib-all"&&allLabel)allLabel.textContent="✦ "+label;
    if(action==="ai-calib-one"&&oneLabel)oneLabel.textContent="✦ "+label;
    if(await aiCalibratePhoto(car,photo))ok++;
    markDirty(car,photo.id);
    if(side===state.calibSide)applyCalibPlate();
   }
   await saveCar(car);renderAll();renderEditor(false);
   toast(state.aiCancel?"AI dihentikan":ok?"Kalibrasi AI selesai":"AI tidak menemukan plat",!ok&&!state.aiCancel);
  }catch(e){renderEditor(false);toast("AI gagal: "+e.message,true)}
  return;
 }
}
let catalogLongPressTimer=0,catalogLongPressSuppressUntil=0;
onDoc("contextmenu",e=>{
 if(e.target.closest&&e.target.closest(".car-card,img"))e.preventDefault();
});
onDoc("pointerdown",e=>{
 const card=e.target.closest?e.target.closest(".car-card"):null;
 if(!card||(e.button!=null&&e.button>0))return;
 const id=card.dataset.id,startX=e.clientX,startY=e.clientY;
 clearTimeout(catalogLongPressTimer);
 const cancel=()=>{clearTimeout(catalogLongPressTimer);window.removeEventListener("pointermove",move);window.removeEventListener("pointerup",cancel);window.removeEventListener("pointercancel",cancel)};
 const move=ev=>{if(Math.hypot(ev.clientX-startX,ev.clientY-startY)>10)cancel()};
 catalogLongPressTimer=setTimeout(()=>{
  cancel();
  catalogLongPressSuppressUntil=Date.now()+800;
  if(navigator.vibrate)navigator.vibrate(15);
  if(!state.selectMode){state.selectMode=true;state.selectedSend.clear()}
  const c=carById(id);
  if(c&&!state.selectedSend.has(id))state.selectedSend.add(id);
  renderCatalog();
 },450);
 window.addEventListener("pointermove",move,{passive:true});
 window.addEventListener("pointerup",cancel);
 window.addEventListener("pointercancel",cancel);
});
onDoc("click",e=>{
 if(Date.now()<catalogLongPressSuppressUntil){e.preventDefault();e.stopPropagation();return}
 const clearChip=e.target.closest("[data-clear],[data-clear-color],[data-clear-body]");
 if(clearChip){
  if(clearChip.dataset.clear==="urgent")state.urgent=false;
  if(clearChip.dataset.clear==="filter")state.filter="all";
  if(clearChip.dataset.clear==="extra")state.extra="all";
  if(clearChip.dataset.clearColor)state.colors=state.colors.filter(v=>v!==clearChip.dataset.clearColor);
  if(clearChip.dataset.clearBody)state.bodies=state.bodies.filter(v=>v!==clearChip.dataset.clearBody);
  renderCatalog();
  if($("sheetPanel")&&$("sheetPanel").dataset.kind==="filter")openFilterModal();
  return;
 }
 const filterChip=e.target.closest("[data-filter],[data-color],[data-body],[data-extra],[data-sort],[data-preset]");
 if(filterChip){
  if(filterChip.dataset.preset==="urgent"){state.urgent=!state.urgent;if(state.urgent)state.filter="all";}
  if(filterChip.dataset.preset==="missing")state.extra=state.extra==="missing"?"all":"missing";
  if(filterChip.dataset.preset==="ready"){state.urgent=false;state.filter=state.filter==="ready"?"all":"ready";}
  if(filterChip.dataset.preset==="pending")state.extra=state.extra==="pending"?"all":"pending";
  if(filterChip.dataset.filter){state.urgent=false;const v=filterChip.dataset.filter;state.filter=state.filter===v&&v!=="all"?"all":v;}
  if(filterChip.dataset.color){const v=filterChip.dataset.color;state.colors=state.colors.includes(v)?state.colors.filter(x=>x!==v):state.colors.concat(v);}
  if(filterChip.dataset.body){const v=filterChip.dataset.body;state.bodies=state.bodies.includes(v)?state.bodies.filter(x=>x!==v):state.bodies.concat(v);}
  if(filterChip.dataset.extra){const v=filterChip.dataset.extra;state.extra=state.extra===v?"all":v;}
  if(filterChip.dataset.sort)state.sort=filterChip.dataset.sort;
  renderCatalog();
  if(filterChip.dataset.color||filterChip.dataset.body){
   filterChip.classList.toggle("on");
   const apply=$("filterApplyBtn");if(apply)apply.textContent="Tampilkan "+filteredCars().length+" Mobil";
  }else if($("sheetPanel")&&$("sheetPanel").dataset.kind==="filter")openFilterModal();
  return;
 }
 const nav=e.target.closest(".sr-tab[data-view]");
 if(nav){switchView(nav.dataset.view);return}
 const el=e.target.closest("[data-action]");
 if(el){e.preventDefault();handleAction(el.dataset.action,el).catch(err=>{console.warn(err);toast(err.message,true)})}
});
onDoc("input",e=>{
 if(e.target.id==="carNameInput"){
  const car=carById(state.selectedId);
  if(car&&e.target.value.trim()){car.name=e.target.value.trim();scheduleSave(car);renderCatalog();renderQueue()}
 }
});

$("lightboxClose").addEventListener("click",()=>{if(!$("lightbox").classList.contains("open"))return;$("lightbox").classList.remove("open");ignoreNextPopState=true;try{history.back()}catch(e){ignoreNextPopState=false}});
$("searchInput").addEventListener("input",e=>{state.query=e.target.value;renderCatalog()});
$("filterBtn").addEventListener("click",openFilterModal);
$("importZipBtn").addEventListener("click",()=>$("zipInput").click());
$("importPhotoBtn").addEventListener("click",()=>{state.photoPick={type:"import-direct"};$("photoInput").multiple=true;$("photoInput").click()});
/* long-press katalog hanya untuk hapus massal */
$("cancelSendBtn").addEventListener("click",()=>{state.selectMode=false;state.selectedSend.clear();renderCatalog()});
$("deleteSelectedBtn").addEventListener("click",deleteSelectedCars);
window.addEventListener("offline",()=>{if(state.mode==="firebase")setSync(state.pendingSync.size?pendingSyncText():"Offline")});
window.addEventListener("online",()=>{state.offlineWarned=false;if(state.mode!=="firebase")initFirebase();syncPendingCars();state.dirtyPhotos.forEach((photos,carId)=>{const car=carById(carId);if(car&&!car._pendingSync)scheduleSave(car)})});
/* tombol AI Massal katalog dibuang, tetap ada di Antrean */
$("queueAiBtn").addEventListener("click",aiMass);

$("zipInput").addEventListener("change",e=>{const f=e.target.files[0];e.target.value="";if(f)previewZipImport(f)});
$("backupInput").addEventListener("change",e=>{const f=e.target.files[0];e.target.value="";if(f)previewZipImport(f)});
$("backupExportBtn").addEventListener("click",exportBackup);
$("backupImportBtn").addEventListener("click",()=>$("backupInput").click());
$("photoInput").addEventListener("change",async e=>{
 const files=Array.from(e.target.files||[]);e.target.value="";
 if(!files.length||!state.photoPick)return;
 const pick=state.photoPick;state.photoPick=null;
 try{
  if(pick.type==="import-direct"){await importPhotosDirect(files);return}
  if(pick.type==="manual"){
   state.manualDraft.files=files;
   $("manualPreview").textContent=files.length+" foto dipilih: "+files.map(f=>f.name).join(", ");
   return;
  }
  const car=carById(pick.carId);if(!car)return;
  showProgress("Memproses Foto",car.name,0,false,{done:0,total:files.length});
  if(pick.type==="replace"){
   const old=car.photos.find(p=>p.id===pick.photoId);
   const fresh=await processImageBlob(files[0],files[0].name);
   if(old){
    old.fileName=fresh.fileName;old.img=fresh.img;old.thumb=fresh.thumb;old.hash=fresh.hash;
    Object.assign(old.calibration,{left:"50%",top:"80%",scale:100,rotate:0,skewX:0,skewY:0,checked:false,aiDone:false,source:"none",aiStatus:"none",updatedAt:Date.now()});applySidePlateDefault(old);
    markDirty(car,old.id);
   }
  }
  await saveCar(car);renderAll();updateProgress(car.name,100,{done:files.length,total:files.length});hideProgress();openEditor(car.id,state.editorTab||"side");toast("Foto diperbarui");
 }catch(err){hideProgress();toast("Gagal memproses foto: "+err.message,true)}
});

trimPlateAsset();
armCatalogLoading();
renderAll();
initFirebase();

}
