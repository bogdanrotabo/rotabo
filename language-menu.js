(function (win, doc) {
  "use strict";

  var headers = {
    "account.html": "header .nav-inner",
    "browse.html": "header .nav-inner",
    "afise.html": "header.top",
    "crypto.html": ".shell > .top",
    "terms.html": "header .nav-inner",
    "privacy.html": "header .nav-inner",
    "impressum.html": "header .nav-inner"
  };
  // A host that drops ".html" (/crypto) serves the same page.
  var page = win.location.pathname.split("/").pop().replace(/\.html$/, "") + ".html";
  var languages = win.RotaboLang;
  if (!headers[page] || !languages || !Array.isArray(languages.catalog)) return;

  var legal = page === "terms.html" || page === "privacy.html" || page === "impressum.html";
  var catalog = languages.catalog;
  var byCode = new Map(catalog.map(function (entry) { return [entry.code, entry]; }));
  // lang_selector.label from the site's dictionaries. These pages do not all
  // expose their dictionary and the control should not fetch one a second time.
  var labels = {
    ar: "اللغة", bg: "Език", bn: "ভাষা", cs: "Jazyk", da: "Sprog",
    de: "Sprache", el: "Γλώσσα", en: "Language", es: "Idioma", et: "Keel",
    fi: "Kieli", fr: "Langue", ga: "Teanga", hi: "भाषा", hr: "Jezik",
    hu: "Nyelv", id: "Bahasa", it: "Lingua", ja: "言語", ko: "언어",
    lt: "Kalba", lv: "Valoda", ms: "Bahasa", mt: "Lingwa", nl: "Taal",
    pl: "Język", pt: "Idioma", ro: "Limbă", ru: "Язык", sk: "Jazyk",
    sl: "Jezik", sv: "Språk", sw: "Lugha", th: "ภาษา", tr: "Dil",
    ur: "زبان", vi: "Ngôn ngữ", zh: "语言"
  };

  function storedChoice() {
    try { return win.localStorage.getItem(languages.STORAGE_KEY); }
    catch (error) { return null; }
  }

  // A choice can survive this page's reload even when site storage is blocked.
  var fallback = new URL(win.location.href).searchParams.get("uiLang");
  if (byCode.has(fallback) && !storedChoice()) languages.select(fallback);

  function visibleCode(preferred) {
    var pinned = legal && new URL(win.location.href).searchParams.get("lang");
    if (pinned && /^[a-z]{2}$/.test(pinned)) return byCode.has(pinned) ? pinned : "en";
    return preferred;
  }

  function flag(entry) {
    var img = doc.createElement("img");
    img.alt = "";
    img.width = 22;
    img.height = 15;
    img.src = entry.flagPath;
    return img;
  }

  function mount() {
    var header = doc.querySelector(headers[page]);
    if (!header || header.querySelector(".rotabo-language-picker")) return;

    var picker = doc.createElement("details");
    picker.className = "rotabo-language-picker";
    var toggle = doc.createElement("summary");
    var currentName = doc.createElement("bdi");
    var currentFlag = flag(byCode.get(visibleCode(languages.preferred())) || byCode.get("en"));
    toggle.append(currentFlag, currentName);
    var list = doc.createElement("div");
    list.className = "rotabo-language-options";
    list.setAttribute("role", "group");
    picker.append(toggle, list);
    header.appendChild(picker);
    header.classList.add("rotabo-language-header");

    var buttons = catalog.map(function (entry) {
      var button = doc.createElement("button");
      button.type = "button";
      button.lang = entry.code;
      button.dataset.language = entry.code;
      var name = doc.createElement("bdi");
      name.dir = entry.dir;
      name.textContent = entry.name;
      var abbreviation = doc.createElement("small");
      abbreviation.dir = "ltr";
      abbreviation.setAttribute("aria-hidden", "true");
      abbreviation.textContent = entry.code.toUpperCase();
      var image = flag(entry);
      image.loading = "lazy";
      button.append(image, name, abbreviation);
      list.appendChild(button);
      return button;
    });

    function paint(code) {
      var entry = byCode.get(code) || byCode.get("en");
      var label = labels[entry.code] || labels.en;
      currentFlag.src = entry.flagPath;
      currentName.textContent = entry.name;
      currentName.dir = entry.dir;
      toggle.lang = entry.code;
      toggle.setAttribute("aria-label", label + " · " + entry.name);
      list.setAttribute("aria-label", label);
      list.lang = entry.code;
      buttons.forEach(function (button) {
        if (button.dataset.language === entry.code) button.setAttribute("aria-current", "true");
        else button.removeAttribute("aria-current");
      });
    }

    var choosing = false;
    var navigating = false;
    var previous = null;
    var editing = false;
    doc.addEventListener("input", function (event) {
      if (event.target.form) editing = true;
    });

    function reloadAt(url) {
      if (navigating) return;
      navigating = true;
      if (url.href === win.location.href) win.location.reload();
      else win.location.replace(url.href);
    }

    function choose(code) {
      if (!byCode.has(code) || navigating) return;
      var before = visibleCode(languages.preferred());
      var needsRefresh = before !== code || doc.documentElement.lang !== code;
      choosing = true;
      languages.select(code);
      choosing = false;
      // On a page written in one language (/fr/afise.html) another language
      // is another address, which select() is already loading.
      if (languages.pathLang && code !== languages.pathLang) { navigating = true; return; }
      previous = code;
      var url = new URL(win.location.href);
      if (legal && url.searchParams.has("lang")) url.searchParams.set("lang", code);
      if (storedChoice() === code) url.searchParams.delete("uiLang");
      else url.searchParams.set("uiLang", code);
      paint(code);
      picker.open = false;
      toggle.focus();
      if (needsRefresh && typeof win.rotaboRefreshPageLanguage !== "function") {
        reloadAt(url);
        return;
      }
      if (url.href !== win.location.href) {
        try { win.history.replaceState(win.history.state, "", url.href); }
        catch (error) { reloadAt(url); return; }
      }
      if (needsRefresh) win.rotaboRefreshPageLanguage();
    }

    list.addEventListener("click", function (event) {
      var button = event.target.closest("button[data-language]");
      if (button && list.contains(button)) choose(button.dataset.language);
    });
    picker.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && picker.open) {
        event.preventDefault();
        picker.open = false;
        toggle.focus();
        return;
      }
      var index = buttons.indexOf(event.target);
      var key = event.key;
      if (index < 0) {
        if (event.target !== toggle || (key !== "ArrowDown" && key !== "ArrowUp")) return;
        picker.open = true;
        index = buttons.indexOf(list.querySelector('[aria-current="true"]'));
      } else if (key === "ArrowDown") index = (index + 1) % buttons.length;
      else if (key === "ArrowUp") index = (index - 1 + buttons.length) % buttons.length;
      else if (key === "Home") index = 0;
      else if (key === "End") index = buttons.length - 1;
      else return;
      event.preventDefault();
      buttons[Math.max(index, 0)].focus();
    });
    doc.addEventListener("click", function (event) {
      if (picker.open && !picker.contains(event.target)) picker.open = false;
    });
    picker.addEventListener("focusout", function (event) {
      if (event.relatedTarget && !picker.contains(event.relatedTarget)) picker.open = false;
    });

    paint(visibleCode(languages.preferred()));
    languages.observe(function (preference) {
      var code = visibleCode(preference);
      var changed = previous !== null && previous !== code;
      previous = code;
      if (choosing) return;
      paint(code);
      if (!changed) return;
      if (typeof win.rotaboRefreshPageLanguage === "function") {
        win.rotaboRefreshPageLanguage();
        return;
      }
      // Never reload on the initial decision, while somebody is typing, or
      // for a late decision that the next load would have to discover again.
      if (navigating || doc.documentElement.lang === code) return;
      var restorable = storedChoice() === code;
      try { restorable = restorable || !!win.sessionStorage.getItem("rotabo_geo"); }
      catch (error) { /* A browser can disable both storage areas. */ }
      if (!editing && restorable) reloadAt(new URL(win.location.href));
      else if (byCode.has(doc.documentElement.lang)) paint(doc.documentElement.lang);
    });
  }

  if (doc.querySelector(headers[page])) mount();
  else doc.addEventListener("DOMContentLoaded", mount, {once: true});
})(window, document);
