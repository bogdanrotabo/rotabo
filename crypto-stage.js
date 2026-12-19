/*
 * The crypto stage's two moving parts: the copy button and the live numbers.
 * Shared by the front page and crypto.html.
 *
 * The numbers come from DexScreener's public API, read in the browser, every
 * thirty seconds while the tab is visible. They are the market's numbers, not
 * Rotabo's, and they say so underneath. If the API does not answer, the row
 * stays hidden: a box reading "--" next to a coin looks like a coin that died.
 *
 * Words are never written here. The labels are in the markup with data-i18n,
 * so the language copies carry them already translated and a language switch
 * repaints them like everything else. "Copied" is read off a hidden element
 * for the same reason.
 */
(function () {
  var stage = document.querySelector('.cs-stage[data-mint]');
  if (!stage) return;
  var MINT = stage.getAttribute('data-mint') || '';

  /* No coin, no stage on the front page. crypto.html keeps its hero: it is the
     page that explains the empty state. */
  if (!MINT) {
    if (stage.hasAttribute('data-cs-hide-empty')) stage.hidden = true;
    return;
  }

  function lang() { return document.documentElement.lang || undefined; }

  /* ------------------------------------------------------------- copy */
  var copy = stage.querySelector('[data-cs-copy]');
  if (copy) {
    var label = copy.querySelector('[data-cs-copy-label]') || copy;
    copy.addEventListener('click', function () {
      var was = label.textContent;
      var said = stage.querySelector('[data-cs-copied]');
      function done() {
        label.textContent = said ? said.textContent : 'Copied';
        setTimeout(function () { label.textContent = was; }, 1600);
      }
      function manual() {
        var el = stage.querySelector('.cs-mint');
        if (!el) return;
        var r = document.createRange();
        r.selectNodeContents(el);
        var s = window.getSelection();
        if (s) { s.removeAllRanges(); s.addRange(r); }
      }
      if (!navigator.clipboard || !navigator.clipboard.writeText) return manual();
      navigator.clipboard.writeText(MINT).then(done).catch(manual);
    });
  }

  /* ------------------------------------------------------ live numbers */
  var stats = stage.querySelector('[data-cs-stats]');
  if (!stats || !window.fetch) return;
  var src = stage.querySelector('[data-cs-src]');
  var cells = {
    price: stats.querySelector('[data-cs-price]'),
    mcap: stats.querySelector('[data-cs-mcap]'),
    chg: stats.querySelector('[data-cs-chg]'),
    vol: stats.querySelector('[data-cs-vol]')
  };

  /* Pump.fun prices have a run of zeros after the point that no reader can
     count. The convention on every chart is to write how many there are:
     0.00001890 is shown as 0.0₄1890. */
  var SUB = '₀₁₂₃₄₅₆₇₈₉';
  function price(v) {
    if (!(v > 0)) return '–';
    if (v >= 0.01) {
      return '$' + v.toLocaleString(lang(), { maximumFractionDigits: v >= 1 ? 2 : 4 });
    }
    var s = v.toFixed(20).split('.')[1];
    var zeros = s.match(/^0*/)[0].length;
    var digits = s.slice(zeros, zeros + 4).replace(/0+$/, '') || '0';
    if (zeros < 4) return '$0.' + s.slice(0, zeros) + digits;
    var n = String(zeros).split('').map(function (d) { return SUB[+d]; }).join('');
    return '$0.0' + n + digits;
  }
  function money(v) {
    if (!(v >= 0)) return '–';
    try {
      return new Intl.NumberFormat(lang(), {
        style: 'currency', currency: 'USD', notation: 'compact', maximumFractionDigits: 1
      }).format(v);
    } catch (e) { return '$' + Math.round(v); }
  }
  function pct(v) {
    if (typeof v !== 'number' || !isFinite(v)) return '–';
    return (v > 0 ? '+' : '') + v.toLocaleString(lang(), { maximumFractionDigits: 1 }) + '%';
  }

  function put(el, text, cls) {
    if (!el) return;
    if (el.textContent !== text && el.textContent !== '–') {
      var box = el.closest('.cs-stat');
      if (box) { box.classList.remove('flash'); void box.offsetWidth; box.classList.add('flash'); }
    }
    el.textContent = text;
    if (cls !== undefined) {
      el.classList.remove('up', 'down');
      if (cls) el.classList.add(cls);
    }
  }

  function load() {
    fetch('https://api.dexscreener.com/tokens/v1/solana/' + encodeURIComponent(MINT), { cache: 'no-store' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (pairs) {
        if (!pairs || !pairs.length) return;
        /* The deepest pool is the price; there is one today, but a second
           one would otherwise win by arriving first. */
        var p = pairs.slice().sort(function (a, b) {
          return ((b.liquidity && b.liquidity.usd) || 0) - ((a.liquidity && a.liquidity.usd) || 0);
        })[0];
        var ch = p.priceChange && p.priceChange.h24;
        put(cells.price, price(parseFloat(p.priceUsd)));
        put(cells.mcap, money(p.marketCap || p.fdv));
        put(cells.chg, pct(ch), ch > 0 ? 'up' : ch < 0 ? 'down' : '');
        put(cells.vol, money(p.volume && p.volume.h24));
        stats.hidden = false;
        if (src) src.hidden = false;
      })
      .catch(function () {});
  }

  load();
  setInterval(function () {
    if (document.visibilityState === 'visible') load();
  }, 30000);
  /* A language switch changes how numbers are written, not only words. */
  if (typeof MutationObserver === 'function') {
    new MutationObserver(load).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
  }
})();
