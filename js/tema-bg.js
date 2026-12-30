// Pasang gambar dari assets/tema/ hanya bila filenya ada. Tema Default tidak disentuh.
(function () {
  var html = document.documentElement, names = { p5: "persona5", naruto: "naruto", uchiha: "uchiha" };
  var files = { "--bg-grid": "kartu-grid.jpg", "--bg-list": "kartu-list.jpg", "--bg-bulk": "bulk.png", "--bg-toast": "toast.png", "--bg-modal": "modal.jpg" };
  function sync() {
    var skin = html.getAttribute("data-skin");
    Object.keys(files).forEach(function (key) {
      html.style.removeProperty(key);
      html.removeAttribute(key.replace("--", "data-"));
      if (!names[skin]) return;
      var img = new Image();
      img.onload = function () {
        if (html.getAttribute("data-skin") !== skin) return;
        html.style.setProperty(key, 'url("' + img.src + '")');
        html.setAttribute(key.replace("--", "data-"), "");
      };
      img.src = new URL("assets/tema/" + names[skin] + "-" + files[key], location.href).href;
    });
  }
  new MutationObserver(sync).observe(html, { attributes: true, attributeFilter: ["data-skin"] });
  sync();
})();
