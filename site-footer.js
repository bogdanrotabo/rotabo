(function (win, doc) {
  "use strict";

  var footer;
  var labels;
  var active = "en";
  var dictionaries = Object.create(null);
  var requests = Object.create(null);

  function paint() {
    if (!footer) return;
    var words = dictionaries[active];
    if (!words) {
      // The legal pages load a document fragment, not a UI dictionary.
      var code = active;
      if (requests[code] || typeof win.fetch !== "function") return;
      requests[code] = true;
      win.fetch("/locales/" + code + ".json")
        .then(function (response) { return response.ok ? response.json() : null; })
        .then(function (dict) {
          if (dict && dict.footer) {
            dictionaries[code] = win.RotaboLang && win.RotaboLang.applyCurrentLabels ? win.RotaboLang.applyCurrentLabels(code,dict).footer : dict.footer;
            if (active === code) paint();
          }
        })
        .catch(function () { /* The current links and their labels remain usable. */ })
        .then(function () { delete requests[code]; });
      return;
    }
    labels.forEach(function (element) {
      var key = element.dataset.footerKey;
      element.textContent = words[key] || dictionaries.en[key];
    });
    footer.lang = active;
    footer.dir = active === "ar" || active === "ur" ? "rtl" : "ltr";
  }

  // Routed by each page after its content language is known. A legal
  // document pinned to English can differ from the saved site preference.
  function setLanguage(code, words) {
    if (!/^[a-z]{2}$/.test(code)) return;
    active = code;
    if (words) dictionaries[code] = win.RotaboLang && win.RotaboLang.applyCurrentLabels ? win.RotaboLang.applyCurrentLabels(code,{footer:words}).footer : words;
    paint();
    // The share row above the footer (site-share.js) follows the same language.
    if (win.RotaboSiteShare) win.RotaboSiteShare.setLanguage(code);
  }

  function mount() {
    footer = doc.querySelector(".rotabo-site-footer");
    if (!footer) return;
    labels = Array.from(footer.querySelectorAll("[data-footer-key]"));
    if (!dictionaries.en) {
      dictionaries.en = {};
      labels.forEach(function (element) {
        dictionaries.en[element.dataset.footerKey] = element.textContent;
      });
    }
    paint();
  }

  win.RotaboSiteFooter = { setLanguage: setLanguage, language: function () { return active; } };
  if (doc.querySelector(".rotabo-site-footer")) mount();
  else doc.addEventListener("DOMContentLoaded", mount, {once: true});
})(window, document);
