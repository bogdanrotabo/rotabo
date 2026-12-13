/* The share row above the footer on the pages that carry .rotabo-site-footer
   (index.html and business.html have their own row, wired in the page).

   The markup is static and every link works with no script. Script adds the
   three things a link cannot do: copy the address, copy it and open TikTok
   (which takes no link from a web page), and the phone's own share sheet.
   It also rewrites the labels and the prepared text in the visitor's
   language, told by site-footer.js, which already knows it. */
(function (win, doc) {
  "use strict";

  var bars = [];
  var english;
  var active = "en";
  var dictionaries = Object.create(null);
  var requests = Object.create(null);

  function read(dict, path) {
    return path.split(".").reduce(function (node, key) {
      return node && typeof node === "object" ? node[key] : undefined;
    }, dict);
  }

  function words() {
    var dict = dictionaries[active] || {};
    function pick(path, key) {
      var value = read(dict, path);
      return typeof value === "string" && value ? value : english[key];
    }
    return {
      title: pick("share.title", "title"),
      copy: pick("share.copyLink", "copy"),
      copied: pick("crypto.copied", "copied"),
      more: pick("share.more", "more"),
      tiktok: pick("share.tiktok_hint", "tiktok"),
      text: pick("works.h2", "text")
    };
  }

  function links(url, text) {
    var u = encodeURIComponent(url);
    var t = encodeURIComponent(text);
    return {
      x: "https://x.com/intent/post?text=" + t + "&url=" + u,
      whatsapp: "https://wa.me/?text=" + encodeURIComponent(text + " " + url),
      telegram: "https://t.me/share/url?url=" + u + "&text=" + t,
      facebook: "https://www.facebook.com/sharer/sharer.php?u=" + u,
      linkedin: "https://www.linkedin.com/sharing/share-offsite/?url=" + u,
      threads: "https://www.threads.net/intent/post?text=" + encodeURIComponent(text + " " + url),
      reddit: "https://www.reddit.com/submit?url=" + u + "&title=" + t,
      email: "mailto:?subject=" + t + "&body=" + encodeURIComponent(text + "\n\n" + url)
    };
  }

  function paint(bar) {
    var w = words();
    var url = bar.getAttribute("data-share-url");
    var hrefs = links(url, w.text);
    bar.lang = active;
    bar.dir = active === "ar" || active === "ur" ? "rtl" : "ltr";
    bar.querySelector(".sb-k").textContent = w.title;
    var copy = bar.querySelector("[data-share-copy]");
    if (copy && !copy.hasAttribute("data-busy")) copy.textContent = w.copy;
    var sheet = bar.querySelector("[data-share-sheet]");
    if (sheet) sheet.textContent = w.more;
    bar.querySelectorAll("[data-share-to]").forEach(function (link) {
      var href = hrefs[link.getAttribute("data-share-to")];
      if (href) link.setAttribute("href", href);
    });
  }

  function paintAll() { bars.forEach(paint); }

  function setLanguage(code) {
    if (!/^[a-z]{2}$/.test(code || "")) return;
    active = code;
    if (!english) return;
    if (code === "en" || dictionaries[code]) { paintAll(); return; }
    if (requests[code] || typeof win.fetch !== "function") return;
    requests[code] = true;
    win.fetch("/locales/" + code + ".json")
      .then(function (response) { return response.ok ? response.json() : null; })
      .then(function (dict) {
        if (dict) dictionaries[code] = dict;
        if (active === code) paintAll();
      })
      .catch(function () { /* The English row stays, and every link in it works. */ })
      .then(function () { delete requests[code]; });
  }

  function copyAddress(url) {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        return navigator.clipboard.writeText(url).then(function () { return true; }, function () { return false; });
      }
    } catch (e) { /* fall through */ }
    return Promise.resolve(false);
  }

  function note(bar, text) {
    var el = bar.querySelector("[data-share-note]");
    if (!el) return;
    el.textContent = text;
    el.hidden = false;
  }

  function wire(bar) {
    var url = bar.getAttribute("data-share-url");
    var sheet = bar.querySelector("[data-share-sheet]");
    if (sheet && typeof navigator.share === "function") sheet.hidden = false;
    var timer;
    bar.addEventListener("click", function (e) {
      if (!e.target.closest) return;
      var w = words();

      if (e.target.closest("[data-share-sheet]")) {
        e.preventDefault();
        // Cancelling the sheet rejects; changing one's mind is not an error.
        try { navigator.share({ title: w.title, text: w.text, url: url }).catch(function () {}); } catch (err) {}
        return;
      }

      if (e.target.closest("[data-share-tiktok]")) {
        // The link itself opens tiktok.com in this same click; the copy runs
        // beside it, so the address is ready to paste when TikTok is.
        copyAddress(url).then(function (ok) {
          note(bar, ok ? w.tiktok : w.copy + ": " + url);
        });
        return;
      }

      var button = e.target.closest("[data-share-copy]");
      if (!button) return;
      e.preventDefault();
      copyAddress(url).then(function (ok) {
        if (!ok) { note(bar, w.copy + ": " + url); return; }
        button.setAttribute("data-busy", "");
        button.textContent = w.copied;
        clearTimeout(timer);
        timer = setTimeout(function () {
          button.removeAttribute("data-busy");
          button.textContent = words().copy;
        }, 1800);
      });
    });
  }

  function mount() {
    bars = Array.from(doc.querySelectorAll(".rotabo-sharebar"));
    if (!bars.length) return;
    var first = bars[0];
    english = {
      title: first.querySelector(".sb-k").textContent,
      copy: (first.querySelector("[data-share-copy]") || {}).textContent || "Copy link",
      copied: first.getAttribute("data-copied") || "Copied",
      more: (first.querySelector("[data-share-sheet]") || {}).textContent || "More",
      tiktok: first.getAttribute("data-tiktok-hint") || "Link copied. Paste it in your TikTok caption or bio.",
      text: first.getAttribute("data-share-text")
    };
    bars.forEach(wire);
    var told = win.RotaboSiteFooter && win.RotaboSiteFooter.language && win.RotaboSiteFooter.language();
    setLanguage(told || active);
  }

  win.RotaboSiteShare = { setLanguage: setLanguage };
  if (doc.readyState === "loading") doc.addEventListener("DOMContentLoaded", mount, { once: true });
  else mount();
})(window, document);
