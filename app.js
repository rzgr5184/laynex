// laynex site — kurulum sihirbazı + küçük etkileşimler (bağımlılıksız)
(function () {
  "use strict";

  /* ------------------------------------------------------------
     kopyala düğmeleri
     ------------------------------------------------------------ */
  document.addEventListener("click", function (ev) {
    var btn = ev.target.closest(".copy");
    if (!btn) return;
    var block = btn.closest(".code");
    if (!block) return;
    var text = (block.getAttribute("data-copy") || block.innerText || "").trim();
    var done = function () {
      var old = btn.textContent;
      btn.textContent = "kopyalandı";
      btn.classList.add("done");
      setTimeout(function () {
        btn.textContent = old;
        btn.classList.remove("done");
      }, 1400);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done, function () { fallback(text, done); });
    } else {
      fallback(text, done);
    }
  });

  function fallback(text, done) {
    var ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand("copy"); done(); } catch (e) { /* yoksay */ }
    document.body.removeChild(ta);
  }

  /* ------------------------------------------------------------
     sihirbaz
     ------------------------------------------------------------ */
  var DATA = window.LAYNEX_DATA || { rawBase: "", versions: [], fps: null };
  var RAW = DATA.rawBase || "";
  var state = { type: null, mc: null, ver: null, downloads: [] };

  var TYPE_LABEL = { media: "Medya Modu", fps: "FPS Modu", both: "İkisi birlikte" };
  var TYPE_SHORT = { media: "Medya", fps: "FPS", both: "Tam paket" };

  function $(id) { return document.getElementById(id); }
  function kb(b) { return Math.round(b / 1024) + " KB"; }
  function mb(b) { return (b / 1048576).toFixed(2).replace(".", ",") + " MB"; }
  function sha8(s) { return (s || "").slice(0, 8) + "…"; }
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function setStep(n) {
    var items = document.querySelectorAll(".stepper li");
    items.forEach(function (li) {
      var s = parseInt(li.getAttribute("data-step"), 10);
      li.classList.toggle("active", s === n);
      li.classList.toggle("done", s < n && ((s === 1 && state.type) || (s === 2 && state.mc)));
    });
    $("st-type").textContent = state.type ? TYPE_LABEL[state.type] : "seçilmedi";
    $("st-ver").textContent = state.mc || "seçilmedi";
    $("st-count").textContent = state.downloads.length ? state.downloads.length + " dosya" : "—";
  }

  function showPane(n) {
    ["pane-1", "pane-2", "pane-3"].forEach(function (id, i) {
      var el = $(id);
      if (el) el.hidden = (i + 1) !== n;
    });
    setStep(n);
  }

  function scrollWizard() {
    var w = $("wizard");
    if (!w) return;
    try { w.scrollIntoView({ behavior: "smooth", block: "start" }); } catch (e) { w.scrollIntoView(); }
  }

  /* --- adım 1: tür --- */
  function selectType(type) {
    if (!TYPE_LABEL[type]) return;
    state.type = type;
    state.mc = null;
    state.ver = null;
    state.downloads = [];
    document.querySelectorAll(".choice").forEach(function (b) {
      var on = b.getAttribute("data-type") === type;
      b.setAttribute("aria-checked", on ? "true" : "false");
      b.classList.toggle("selected", on);
    });
    renderVersions();
    showPane(2);
    scrollWizard();
  }

  /* --- adım 2: sürüm --- */
  function renderVersions() {
    var grid = $("ver-grid");
    var hint = $("ver-hint");
    if (!grid) return;
    var onlyFps = state.type === "fps" || state.type === "both";
    hint.textContent = onlyFps
      ? "FPS modu şimdilik yalnızca 1.21.11 için derlendi"
      : "11 sürüm destekliyor · 26.x henüz yok";
    var html = "";
    DATA.versions.forEach(function (v) {
      var enabled = !onlyFps || v.fps;
      if (enabled) {
        html += '<button class="ver" type="button" role="option" data-mc="' + esc(v.mc) + '">' +
          '<span class="v-mc">' + esc(v.mc) + (v.mc === "1.21.11" ? '<span class="v-now">GÜNCEL</span>' : "") + '</span>' +
          '<span class="v-meta">Java ' + esc(v.javaLabel) + ' · ' + (onlyFps ? "FPS + API" : "Laynex + API") + '</span>' +
          '</button>';
      } else {
        html += '<button class="ver off" type="button" disabled>' +
          '<span class="v-mc">' + esc(v.mc) + '<span class="v-lock">FPS yok</span></span>' +
          '<span class="v-meta">Java ' + esc(v.javaLabel) + ' · yalnızca medya modu</span>' +
          '</button>';
      }
    });
    ["26.4", "26.3", "26.2", "26.1"].forEach(function (mc) {
      html += '<button class="ver off" type="button" disabled>' +
        '<span class="v-mc">' + mc + '<span class="v-lock">yakında</span></span>' +
        '<span class="v-meta">Java 25+ · yeni nesil API</span>' +
        '</button>';
    });
    grid.innerHTML = html;
    grid.querySelectorAll(".ver[data-mc]").forEach(function (b) {
      b.addEventListener("click", function () {
        var mc = b.getAttribute("data-mc");
        var v = DATA.versions.find(function (x) { return x.mc === mc; });
        if (v) selectVersion(v);
      });
    });
  }

  function selectVersion(v) {
    state.ver = v;
    state.mc = v.mc;
    renderDownloads(v);
    showPane(3);
    scrollWizard();
  }

  /* --- adım 3: indirilecekler --- */
  function buildItems(v) {
    var items = [];
    var includeMedia = state.type === "media" || state.type === "both";
    var includeFps = state.type === "fps" || state.type === "both";

    items.push({
      kind: "core", icon: "API", cls: "core",
      name: v.api.file,
      tags: ['<span class="chip lime">zorunlu</span>', '<span class="chip">çekirdek</span>'],
      sub: kb(v.api.bytes) + " · sha256 " + sha8(v.api.sha),
      url: RAW + v.api.file, download: true
    });

    if (includeMedia) {
      items.push({
        kind: "mod", icon: "JAR", cls: "",
        name: v.laynex.file,
        tags: ['<span class="chip lime">mod</span>', '<span class="chip">medya panoları</span>'],
        sub: kb(v.laynex.bytes) + " · sha256 " + sha8(v.laynex.sha),
        url: RAW + v.laynex.file, download: true
      });
    }
    if (includeFps && DATA.fps) {
      items.push({
        kind: "mod", icon: "JAR", cls: "",
        name: DATA.fps.file,
        tags: ['<span class="chip lime">mod</span>', '<span class="chip">FPS profilleri</span>'],
        sub: kb(DATA.fps.bytes) + " · sha256 " + sha8(DATA.fps.sha),
        url: RAW + DATA.fps.file, download: true
      });
    }

    items.push({
      kind: "fabric", icon: "FAPI", cls: "fabric",
      name: v.fabric.file,
      tags: ['<span class="chip">destek</span>', '<span class="chip">resmî kaynak</span>'],
      sub: "resmî Maven/Modrinth · " + v.fabric.label,
      url: v.fabric.url, download: false, external: true
    });
    return items;
  }

  function renderDownloads(v) {
    var items = buildItems(v);
    state.downloads = items;
    $("dl-title").textContent = "İndirilecekler — " + TYPE_LABEL[state.type] + " · " + v.mc;

    var totalBytes = 0;
    var html = "";
    items.forEach(function (it) {
      if (it.download) totalBytes += (it.kind === "core" ? v.api.bytes : (it.name === v.laynex.file ? v.laynex.bytes : (DATA.fps ? DATA.fps.bytes : 0)));
    });
    items.forEach(function (it) {
      html += '<div class="dl-item ' + it.cls + '">' +
        '<span class="di-ico">' + it.icon + '</span>' +
        '<span class="di-main"><span class="di-name">' + esc(it.name) + '</span>' +
        '<span class="di-sub">' + it.tags.join("") + '<span>' + esc(it.sub) + '</span></span></span>' +
        '<a class="dl-btn' + (it.external ? " ghost" : "") + '" href="' + esc(it.url) + '"' +
        (it.download ? " download" : ' target="_blank" rel="noopener"') + '>İndir <span class="arw">↓</span></a>' +
        '</div>';
    });
    $("dl-list").innerHTML = html;

    $("dl-meta").textContent = TYPE_SHORT[state.type] + " · " + v.mc + " · Java " + v.javaLabel + " · " + items.length + " dosya ≈ " + mb(totalBytes);
    $("dl-note").textContent = "LaynexAPI olmadan modlar çalışmaz — listedeki ilk dosya bu yüzden hep API'dir.";

    $("dl-all").onclick = function () {
      var i = 0;
      function next() {
        if (i >= items.length) return;
        var it = items[i++];
        var a = document.createElement("a");
        a.href = it.url;
        if (it.download) a.download = it.name; else a.target = "_blank";
        a.rel = "noopener";
        a.style.display = "none";
        document.body.appendChild(a);
        a.click();
        setTimeout(function () {
          document.body.removeChild(a);
          next();
        }, 600);
      }
      next();
    };

    // kısayol ipuçları
    var ctrl = [];
    if (state.type === "media" || state.type === "both") {
      ctrl.push('<span><kbd>Sağ Shift</kbd> Laynex menüsü</span>');
      ctrl.push('<span><kbd>Ctrl + X</kbd> panoyu sil</span>');
    }
    if (state.type === "fps" || state.type === "both") {
      ctrl.push('<span><kbd>ESC</kbd> LaynexFPS butonu</span>');
      ctrl.push('<span><kbd>1 – 4</kbd> FPS profili</span>');
    }
    $("mini-controls").innerHTML = ctrl.join("");

    setStep(3);
  }

  /* --- geri düğmeleri --- */
  document.addEventListener("click", function (ev) {
    var b = ev.target.closest("[data-back]");
    if (!b) return;
    var to = parseInt(b.getAttribute("data-back"), 10);
    if (to === 1) {
      state.type = null; state.mc = null; state.ver = null; state.downloads = [];
      document.querySelectorAll(".choice").forEach(function (c) {
        c.classList.remove("selected");
        c.setAttribute("aria-checked", "false");
      });
      showPane(1);
    } else if (to === 2) {
      state.mc = null; state.ver = null; state.downloads = [];
      showPane(2);
    }
    scrollWizard();
  });

  /* --- başlangıç --- */
  document.querySelectorAll(".choice").forEach(function (b) {
    b.addEventListener("click", function () { selectType(b.getAttribute("data-type")); });
  });

  // mod kartlarındaki "Bu modu kur" bağlantıları
  document.querySelectorAll("[data-pick]").forEach(function (a) {
    a.addEventListener("click", function (ev) {
      ev.preventDefault();
      selectType(a.getAttribute("data-pick"));
    });
  });

  // hızlı yol: 1.21.11 + ikisi birlikte + indir listesi
  var quick = $("quick-both");
  if (quick) {
    quick.addEventListener("click", function () {
      selectType("both");
      var v = DATA.versions.find(function (x) { return x.mc === "1.21.11"; });
      if (v) selectVersion(v);
      scrollWizard();
    });
  }

  showPane(1);

  /* ------------------------------------------------------------
     üst menüde aktif bölüm vurgusu
     ------------------------------------------------------------ */
  var links = Array.prototype.slice.call(document.querySelectorAll(".nav a[href^='#']"));
  if ("IntersectionObserver" in window && links.length) {
    var map = {};
    links.forEach(function (a) { map[a.getAttribute("href").slice(1)] = a; });
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        links.forEach(function (a) { a.style.color = ""; a.style.borderBottomColor = ""; });
        var a = map[e.target.id];
        if (a) { a.style.color = "var(--text)"; a.style.borderBottomColor = "var(--lime)"; }
      });
    }, { rootMargin: "-40% 0px -55% 0px" });
    Object.keys(map).forEach(function (id) {
      var el = document.getElementById(id);
      if (el) io.observe(el);
    });
  }
})();
