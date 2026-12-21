/* ============================================================
   animasi-header.js — animasi idle garis putus-putus header

   File ini berdiri sendiri. Tugasnya hanya:
   - membuat layer garis putus-putus di bawah header (.topbar)
   - menganimasikannya: berjalan, berdenyut, atau gabungan
   - membaca accordion pengaturan di Setelan:
     toggle, kecepatan, mode efek, arah, panjang garis,
     dan kelembutan (opacity)

   Toggle OFF = layer disembunyikan, garis statis asli dari
   style.css tampil lagi seperti semula.
   ============================================================ */
(function () {
  "use strict";

  var STORAGE_KEY = "platHeaderAnimSettings";
  var OLD_KEY = "platHeaderAnim";
  var LINE_CLASS = "header-dash-line";
  var ON_CLASS = "header-anim-on";

  var DEFAULTS = {
    enabled: true,
    speed: 250,
    effect: "jalan",
    dir: "right",
    dash: "rapat",
    opacity: 100
  };

  var DASH_PRESETS = {
    rapat: { period: 28, dash: 17.36 },
    normal: { period: 40, dash: 24.8 },
    renggang: { period: 56, dash: 34.72 }
  };

  function clampNumber(value, min, max, fallback) {
    var n = Number(value);
    if (!isFinite(n)) return fallback;
    return Math.min(max, Math.max(min, n));
  }

  function normalize(raw) {
    var s = {};
    raw = raw || {};
    s.enabled = raw.enabled !== false;
    s.speed = clampNumber(raw.speed, 50, 250, DEFAULTS.speed);
    s.effect = ["jalan", "denyut", "gabungan"].indexOf(raw.effect) >= 0 ? raw.effect : DEFAULTS.effect;
    s.dir = ["left", "right"].indexOf(raw.dir) >= 0 ? raw.dir : DEFAULTS.dir;
    s.dash = DASH_PRESETS[raw.dash] ? raw.dash : DEFAULTS.dash;
    s.opacity = clampNumber(raw.opacity, 40, 100, DEFAULTS.opacity);
    return s;
  }

  function readSettings() {
    try {
      var saved = localStorage.getItem(STORAGE_KEY);
      if (saved) return normalize(JSON.parse(saved));
      var old = localStorage.getItem(OLD_KEY);
      if (old !== null) return normalize({ enabled: old !== "0" });
    } catch (e) {}
    return normalize(null);
  }

  function saveSettings(settings) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
    } catch (e) {}
  }

  var settings = readSettings();

  function injectStyle() {
    if (document.getElementById("animasiHeaderStyle")) return;
    var style = document.createElement("style");
    style.id = "animasiHeaderStyle";
    style.textContent =
      ".topbar." + ON_CLASS + "{background-image:none;overflow:hidden}" +
      "." + LINE_CLASS + "{display:none}" +
      ".topbar." + ON_CLASS + " ." + LINE_CLASS + "{" +
        "display:block;position:absolute;left:0;bottom:0;" +
        "width:calc(100% + var(--ha-period,40px));height:2px;pointer-events:none;" +
        "opacity:var(--ha-opacity,1);" +
        "background-image:repeating-linear-gradient(to right,var(--ac) 0 var(--ha-dash,24.8px),transparent var(--ha-dash,24.8px) var(--ha-period,40px));" +
        "will-change:transform,opacity" +
      "}" +
      ".topbar." + ON_CLASS + " ." + LINE_CLASS + ".ha-effect-jalan{" +
        "animation:headerDashMove var(--ha-duration,2.8s) linear infinite" +
      "}" +
      ".topbar." + ON_CLASS + " ." + LINE_CLASS + ".ha-effect-denyut{" +
        "animation:headerDashPulse var(--ha-pulse-duration,2.2s) ease-in-out infinite alternate" +
      "}" +
      ".topbar." + ON_CLASS + " ." + LINE_CLASS + ".ha-effect-gabungan{" +
        "animation:headerDashMove var(--ha-duration,2.8s) linear infinite," +
        "headerDashPulse var(--ha-pulse-duration,2.2s) ease-in-out infinite alternate" +
      "}" +
      ".topbar." + ON_CLASS + " ." + LINE_CLASS + ".ha-effect-jalan.ha-dir-right{" +
        "animation-name:headerDashMoveRight" +
      "}" +
      ".topbar." + ON_CLASS + " ." + LINE_CLASS + ".ha-effect-gabungan.ha-dir-right{" +
        "animation-name:headerDashMoveRight,headerDashPulse" +
      "}" +
      "@keyframes headerDashMove{to{transform:translateX(calc(var(--ha-period,40px) * -1))}}" +
      "@keyframes headerDashMoveRight{" +
        "from{transform:translateX(calc(var(--ha-period,40px) * -1))}" +
        "to{transform:translateX(0)}" +
      "}" +
      "@keyframes headerDashPulse{" +
        "from{opacity:calc(var(--ha-opacity,1) * .35)}" +
        "to{opacity:var(--ha-opacity,1)}" +
      "}" +
      "body.modal-open ." + LINE_CLASS + "," +
      "html.header-anim-paused ." + LINE_CLASS + "{animation-play-state:paused}" +
      "@media (prefers-reduced-motion:reduce){" +
        "." + LINE_CLASS + "{animation:none}" +
      "}";
    document.head.appendChild(style);
  }

  function ensureLine() {
    var topbar = document.querySelector(".topbar");
    if (!topbar) return null;
    if (!topbar.querySelector("." + LINE_CLASS)) {
      var line = document.createElement("span");
      line.className = LINE_CLASS;
      line.setAttribute("aria-hidden", "true");
      topbar.appendChild(line);
    }
    return topbar;
  }

  function speedLabel(speed) {
    if (speed <= 70) return "Pelan";
    if (speed <= 130) return "Sedang";
    if (speed <= 190) return "Cepat";
    return "Sangat cepat";
  }

  function setRangeFill(input) {
    if (!input) return;
    var min = Number(input.min || 0);
    var max = Number(input.max || 100);
    var percent = max > min ? ((Number(input.value) - min) / (max - min)) * 100 : 0;
    input.style.setProperty("--p", percent + "%");
  }

  function syncSegmented(containerId, attr, value) {
    var box = document.getElementById(containerId);
    if (!box) return;
    var buttons = box.querySelectorAll("button");
    for (var i = 0; i < buttons.length; i++) {
      buttons[i].classList.toggle("on", buttons[i].getAttribute(attr) === value);
    }
  }

  function syncUi() {
    var toggle = document.getElementById("headerAnimToggle");
    if (toggle) toggle.checked = settings.enabled;

    var panel = document.getElementById("headerAnimPanel");
    if (panel) panel.classList.toggle("ha-off", !settings.enabled);

    var speed = document.getElementById("headerAnimSpeed");
    if (speed) {
      speed.value = settings.speed;
      setRangeFill(speed);
    }
    var speedVal = document.getElementById("headerAnimSpeedVal");
    if (speedVal) {
      var speedText = speedLabel(settings.speed) + " \u00b7 " +
        (settings.speed / 100).toFixed(1).replace(".", ",") + "x";
      if (speedVal.textContent !== speedText) speedVal.textContent = speedText;
    }

    var opacity = document.getElementById("headerAnimOpacity");
    if (opacity) {
      opacity.value = settings.opacity;
      setRangeFill(opacity);
    }
    var opacityVal = document.getElementById("headerAnimOpacityVal");
    if (opacityVal) {
      var opacityText = Math.round(settings.opacity) + "%";
      if (opacityVal.textContent !== opacityText) opacityVal.textContent = opacityText;
    }

    syncSegmented("headerAnimEffect", "data-effect", settings.effect);
    syncSegmented("headerAnimDir", "data-dir", settings.dir);
    syncSegmented("headerAnimDash", "data-dash", settings.dash);
  }

  function apply() {
    injectStyle();
    var topbar = ensureLine();
    if (topbar) {
      topbar.classList.toggle(ON_CLASS, settings.enabled);
      var line = topbar.querySelector("." + LINE_CLASS);
      if (line) {
        var preset = DASH_PRESETS[settings.dash];
        var speedFactor = settings.speed / 100;
        line.style.setProperty("--ha-period", preset.period + "px");
        line.style.setProperty("--ha-dash", preset.dash + "px");
        line.style.setProperty("--ha-duration", ((preset.period / 40) * 2.8 / speedFactor) + "s");
        line.style.setProperty("--ha-pulse-duration", (2.2 / speedFactor) + "s");
        line.style.setProperty("--ha-opacity", String(settings.opacity / 100));
        line.classList.remove("ha-effect-jalan", "ha-effect-denyut", "ha-effect-gabungan");
        line.classList.add("ha-effect-" + settings.effect);
        line.classList.toggle("ha-dir-right", settings.dir === "right" && settings.effect !== "denyut");
      }
    }
    syncUi();
  }

  function update(patch) {
    for (var key in patch) settings[key] = patch[key];
    settings = normalize(settings);
    saveSettings(settings);
    apply();
  }

  function init() {
    apply();

    document.addEventListener("click", function (e) {
      var accBtn = e.target.closest ? e.target.closest("#headerAnimAccBtn") : null;
      if (accBtn) {
        var panel = document.getElementById("headerAnimPanel");
        if (panel) {
          var willOpen = panel.hidden;
          panel.hidden = !willOpen;
          accBtn.setAttribute("aria-expanded", willOpen ? "true" : "false");
        }
        return;
      }

      var effectBtn = e.target.closest ? e.target.closest("#headerAnimEffect button[data-effect]") : null;
      if (effectBtn) {
        update({ effect: effectBtn.getAttribute("data-effect") });
        return;
      }

      var dirBtn = e.target.closest ? e.target.closest("#headerAnimDir button[data-dir]") : null;
      if (dirBtn) {
        update({ dir: dirBtn.getAttribute("data-dir") });
        return;
      }

      var dashBtn = e.target.closest ? e.target.closest("#headerAnimDash button[data-dash]") : null;
      if (dashBtn) {
        update({ dash: dashBtn.getAttribute("data-dash") });
        return;
      }

      if (e.target.closest && e.target.closest("#headerAnimReset")) {
        var enabled = settings.enabled;
        settings = normalize(null);
        settings.enabled = enabled;
        saveSettings(settings);
        apply();
      }
    });

    document.addEventListener("input", function (e) {
      if (e.target.id === "headerAnimSpeed") {
        update({ speed: Number(e.target.value) });
      } else if (e.target.id === "headerAnimOpacity") {
        update({ opacity: Number(e.target.value) });
      }
    });

    document.addEventListener("change", function (e) {
      if (e.target.id === "headerAnimToggle") {
        update({ enabled: e.target.checked });
      }
    });

    document.addEventListener("visibilitychange", function () {
      document.documentElement.classList.toggle("header-anim-paused", document.hidden);
    });

    window.addEventListener("storage", function (e) {
      if (e.key === STORAGE_KEY) {
        settings = readSettings();
        apply();
      }
    });

    var panel = document.getElementById("panel-settings");
    if (panel && window.MutationObserver) {
      new MutationObserver(syncUi).observe(panel, { childList: true, subtree: true });
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init, { once: true });
  } else {
    init();
  }
})();
