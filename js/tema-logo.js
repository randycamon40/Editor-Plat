// Pakai assets/tema/{tema}-logo.png bila ada; kalau tidak, emblem bawaan tetap tampil.
(function () {
  var html = document.documentElement, names = { p5: "persona5", naruto: "naruto", uchiha: "uchiha" };
  // Pangkas tepi transparan PNG supaya bagian bawah chibi menempel di tombol.
  function trim(skin) {
    var img = new Image();
    img.onload = function () {
      try {
        var w = img.naturalWidth, h = img.naturalHeight, c = document.createElement("canvas");
        c.width = w; c.height = h;
        var g = c.getContext("2d"); g.drawImage(img, 0, 0);
        var d = g.getImageData(0, 0, w, h).data, x0 = w, y0 = h, x1 = -1, y1 = -1;
        for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 20) {
          if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
        }
        if (x1 < 0 || html.getAttribute("data-skin") !== skin) return;
        var o = document.createElement("canvas"); o.width = x1 - x0 + 1; o.height = y1 - y0 + 1;
        o.getContext("2d").drawImage(c, x0, y0, o.width, o.height, 0, 0, o.width, o.height);
        html.style.setProperty("--chibi-tombol", 'url("' + o.toDataURL() + '")');
      } catch (e) {}
    };
    img.src = "assets/tema/" + names[skin] + "-tombol.png";
  }
  function sync() {
    var skin = html.getAttribute("data-skin");
    html.removeAttribute("data-logo");
    html.style.removeProperty("--chibi-tombol");
    if (names[skin]) trim(skin);
    if (!names[skin]) return;
    var img = new Image();
    img.onload = function () {
      if (html.getAttribute("data-skin") !== skin) return;
      html.style.setProperty("--logo", 'url("' + img.src + '")');
      html.setAttribute("data-logo", "1");
    };
    img.src = new URL("assets/tema/" + names[skin] + "-logo.png", location.href).href;
  }
  new MutationObserver(sync).observe(html, { attributes: true, attributeFilter: ["data-skin"] });
  sync();
})();
