/* Public neighbourhood pages. Listings, accounts and sponsorship use Rotabo's existing services. */
(function () {
  'use strict';
  const categories = ['tools', 'move', 'translator', 'pets', 'drive', 'build', 'home', 'auto', 'care', 'learn', 'stay', 'other'];
  const tiers = ['bronze', 'silver', 'gold', 'platinum'];
  const media = '/media/neighbourhood/';
  const views = ['home', 'categories', 'category', 'need', 'offer', 'compose', 'how', 'sponsors', 'sponsor', 'ideas', 'members', 'safety', 'install', 'share'];
  const aliases = {categories:'categories', sponsor:'sponsors', sponsors:'sponsors', how:'how', works:'how', ideas:'ideas', members:'members', safety:'safety', drivers:'category', find:'need', offer:'offer', choose:'categories', install:'install', share:'share'};
  function escape(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, c => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'})[c]);
  }
  function get(dict, key) {
    return key.split('.').reduce((node, part) => node == null ? undefined : node[part], dict);
  }
  function stateFor(search, hash, business) {
    const query = new URLSearchParams(search);
    const anchor = String(hash || '').replace(/^#/, '');
    let view = query.get('view') || query.get('v') || (Object.hasOwn(aliases,anchor) && aliases[anchor]) || 'home';
    let category = query.get('category') || query.get('c') || (anchor === 'drivers' ? 'drive' : '');
    if (!query.has('view') && !query.has('v') && anchor.startsWith('cat-') && categories.includes(anchor.slice(4))) {
      view = 'category'; category = anchor.slice(4);
    }
    if (!views.includes(view)) view = 'home';
    if (!categories.includes(category)) category = '';
    const role = query.get('role') === 'offering' || view === 'offer' ? 'offering' : 'seeking';
    if ((view === 'category' || view === 'compose') && !category) view = 'categories';
    const tier = tiers.includes(query.get('tier')) ? query.get('tier') : '';
    if (view === 'sponsor' && !tier) view = 'sponsors';
    return {view, category, role, tier, example:query.get('example') === '1', business:!!business};
  }
  function address(s, view, args = {}) {
    const path = s.business ? '/business.html' : '/';
    if (view === 'home') return path;
    return path + '?' + new URLSearchParams({view, ...args}).toString();
  }
  function build(s, dict, defaults) {
    const t = key => get(dict,key) ?? get(defaults,key) ?? '';
    const text = key => '<span data-nb-text="' + key + '">' + escape(t(key)) + '</span>';
    const n = key => text('neighbourhood.' + key);
    const nameKey = id => 'neighbourhood.names.' + categories.indexOf(id);
    const sampleKey = (id, role) => 'neighbourhood.samples.' + categories.indexOf(id) + '.' + (role === 'offering' ? 1 : 0);
    const glyph = id => '<i class="nb-icon nb-i-' + id + '" aria-hidden="true"></i>';
    const link = (view, label, cls = '', params = {}, attrs = '') =>
      '<a href="' + escape(address(s,view,params)) + '"' + (cls ? ' class="' + cls + '"' : '') + (attrs ? ' ' + attrs : '') + '>' + label + '</a>';
    const button = (view, key, params = {}, secondary = false, icon = '') =>
      link(view, (icon ? glyph(icon) : '') + text(key), 'nb-button ' + (secondary ? 'nb-secondary' : 'nb-primary'), params);
    const homeKey = 'neighbourhood.home';
    const crumb = (key, parent) => '<nav class="nb-crumbs">' + link('home', text(homeKey)) + '<span class="nb-sep" aria-hidden="true">/</span>' +
      (parent ? link(parent[0],text(parent[1]),'',parent[2] || {}) + '<span class="nb-sep" aria-hidden="true">/</span>' : '') + '<span aria-current="page">' + text(key) + '</span></nav>';
    const inside = body => '<div class="nb-page"><div class="nb-wrap">' + body + '</div></div>';
    const heading = (key, description) => '<div class="nb-page-head"><h1>' + text(key) + '</h1>' + (description ? '<p class="nb-lead">' + text(description) + '</p>' : '') + '</div>';
    const requestKey = s.business ? 'business.choose.need_btn' : 'neighbourhood.writeNeed';
    const offerKey = s.business ? 'business.choose.offer_btn' : 'neighbourhood.writeOffer';
    const categoryKey = 'neighbourhood.categories';
    const sponsorKey = 'neighbourhood.sponsors';
    const orgKeys = s.business ? 'business.choose.' : '';
    function topicGrid(ids, intent) {
      return '<div class="nb-topic-grid">' + ids.map(id => {
        const target = intent ? 'compose' : 'category';
        const params = intent ? {category:id,role:intent} : {category:id};
        return link(target, '<div class="nb-topic-photo"><img loading="lazy" src="' + media + id + '.webp" width="480" height="480" alt=""></div><div class="nb-topic-words"><h3>' + text(nameKey(id)) + '</h3><p>' + text('categories.' + id + '.desc') + '</p></div>', 'nb-topic-card', params,'data-nb-topic="' + id + '"');
      }).join('') + '</div>';
    }
    function action(need) {
      const view = need ? 'need' : 'offer';
      const title = orgKeys ? orgKeys + view + '_title' : 'neighbourhood.' + (need ? 'ask' : 'give');
      const desc = orgKeys ? orgKeys + view + '_text' : 'neighbourhood.' + (need ? 'askText' : 'giveText');
      return link(view, '<span class="nb-insignia" aria-hidden="true">' + glyph(need ? 'search' : 'hand') + '</span><h2>' + text(title) + '</h2><p>' + text(desc) + '</p><span class="nb-action-link">' + text(need ? requestKey : offerKey) + '</span>', 'nb-action-card ' + (need ? 'nb-ask' : 'nb-give'));
    }
    function utilities() {
      const tiles = [
        ['/afise.html', 'nb-posters', glyph('document'), 'footer.posters', n('posterText')],
        [address(s,'install'), 'nb-install', '<img src="/icons/icon-192.png" width="48" height="48" alt="">', 'neighbourhood.installCard', n('installText')],
        [address(s,'share'), 'nb-share', '<span class="nb-share-symbol">↗</span>', 'share.title', '<bdi>WhatsApp · Instagram · Snapchat · Pinterest</bdi>']
      ];
      return '<section class="nb-utility-grid">' + tiles.map(([href,cls,icon,title,desc]) => '<a href="' + escape(href) + '" class="nb-utility-card ' + cls + '"><span class="nb-utility-icon" aria-hidden="true">' + icon + '</span><div><h2>' + text(title) + '</h2><p>' + desc + '</p></div></a>').join('') + '</section>';
    }
    // The twelve scenes from the Community Token page, as one sideways-scrolling
    // row between the hero and the two action cards. Same keys as crypto.html.
    const lifeAlt = ["A man sits on the floor buried in flat-pack panels while a neighbour in overalls arrives at the door with a drill and a toolbox.", "A young couple pushes a purple sofa wedged in a stairwell while an older man calmly guides it from the top with a rope.", "A man in pyjamas stands locked out on a balcony as a neighbour arrives below carrying a ladder and gives a thumbs up.", "In a rainy car park a stranger in a yellow raincoat connects jumper cables to a woman's car while her umbrella turns inside out.", "A teenage girl helps a grandmother hold her phone properly during a video call, with tea and knitting on the table.", "A young man tangled in leads walks six dogs in a park while their owner, with her leg in a cast, laughs from a bench.", "Water sprays from under a kitchen sink as the owner shelters under a pot and a calm plumber fixes the pipe.", "A woman hammers a nail with a shoe into a wall full of failed holes while a neighbour offers a power drill at the door.", "A confused man stares at an official letter at a kitchen table while a woman with glasses explains it, pointing with a pen.", "A dad despairs over a collapsed birthday cake at a garden party as a neighbour in a baker's apron brings a tall new one.", "A small elderly man faces a giant hedge with tiny scissors while a gardener arrives with a hedge trimmer and a ladder.", "An old man in a cardigan repairs a girl's flat bicycle tyre with two spoons while she watches, a cat sitting in his toolbox."];
    function life() {
      if (s.business) return '';
      return '<section class="life-home" id="communityLife"><div class="life-home-inner"><h2>' + text('crypto.life_h') + '</h2><p class="life-home-sub">' + text('crypto.life_sub') + '</p><div class="life-row" tabindex="0">' +
        lifeAlt.map((alt, i) => { const k = i + 1, nn = String(k).padStart(2,'0');
          return '<figure class="life-card"><img src="/crypto-life/' + nn + '.webp" width="960" height="720" alt="' + escape(alt) + '" loading="lazy" decoding="async"><figcaption><b dir="ltr">' + nn + ' / 12</b><h3>' + text('crypto.life_' + k + '_h') + '</h3><p>' + text('crypto.life_' + k + '_p') + '</p></figcaption></figure>'; }).join('') +
        '</div><p class="life-home-more"><a href="/crypto.html">' + text('choose.crypto_btn') + '</a></p></div></section>';
    }
    function home() {
      const a = s.business ? 'business.idea.tagline1' : 'neighbourhood.title.0';
      const b = s.business ? 'business.idea.tagline2' : 'neighbourhood.title.1';
      const promotion = s.business ? '' : '<a class="nb-topten" href="https://topten.one/?business=rotabo.app" target="_blank" rel="noopener noreferrer">' +
        '<strong>' + n('toptenFree') + '</strong><bdi dir="ltr">TopTen.one ↗</bdi></a>';
      return '<section class="nb-hero"><div class="nb-wrap nb-hero-grid"><div class="nb-hero-copy">' + promotion + '<h1>' + text(a) + ' <em>' + text(b) + '</em></h1><p>' + text(s.business ? 'business.categories.section_lead' : 'neighbourhood.intro') + '</p>' + '<div class="nb-quick"><div class="nb-quick-row"><label class="nb-search-box">' + glyph('search') + '<span class="nb-sr-only">' + n('search') + '</span><input id="nb-quick-input" type="search" autocomplete="off" aria-controls="nb-quick-results" data-nb-placeholder="neighbourhood.search" placeholder="' + escape(t('neighbourhood.search')) + '"></label>' + button('categories','neighbourhood.explore',{},false,'grid') + '</div><div id="nb-quick-results" hidden>' + categories.map(id => link('category','<img width="38" height="38" loading="lazy" alt="" src="' + media + id + '.webp">' + text(nameKey(id)) + '<span aria-hidden="true">↗</span>', 'nb-quick-item',{category:id})).join('') + '<p role="status" hidden>' + text('lang_selector.no_matches') + '</p></div></div>' +
        '</div><div class="nb-photo-stage">' + link('category','<img src="' + media + 'hero.webp" width="1360" height="907" fetchpriority="high" data-nb-alt="neighbourhood.alt" alt="' + escape(t('neighbourhood.alt')) + '"><span class="nb-photo-tag"><strong>' + n('caption') + '</strong><span class="nb-topic-label">' + glyph('tag') + text(nameKey('tools')) + '</span></span>','nb-photo-frame',{category:'tools'}) +
        '</div></div></section>' + life() + '<div class="nb-wrap"><section class="nb-paths">' + action(true) + action(false) + '</section>' + utilities() +
        (s.business ? '<section id="nb-business-tools" class="nb-page-section"></section>' : '') +
        '<section class="nb-featured"><div class="nb-section-line"><h2>' + n('featured') + '</h2>' + link('categories',n('search'),'nb-inline-link') + '</div>' + topicGrid(categories) + '</section><div id="nb-presence" class="nb-legacy-surface"></div>' + (s.business ? '' : '<div id="nb-members" class="nb-legacy-surface"></div>') + '</div>';
    }
    function directory() {
      const intent = s.view === 'need' ? 'seeking' : s.view === 'offer' ? 'offering' : '';
      const key = intent ? (intent === 'seeking' ? requestKey : offerKey) : categoryKey;
      const lead = intent ? (s.business ? 'business.choose.' + (intent === 'seeking' ? 'need' : 'offer') + '_text' : 'neighbourhood.' + (intent === 'seeking' ? 'askText' : 'giveText')) : (s.business ? 'business.categories.section_lead' : 'categories.section_lead');
      return inside(crumb(key) + heading(key,lead) + '<div class="nb-directory-bar"><label class="nb-search-box">' + glyph('search') + '<span class="nb-sr-only">' + n('search') + '</span><input id="nb-search" type="search" autocomplete="off" data-nb-placeholder="neighbourhood.search" placeholder="' + escape(t('neighbourhood.search')) + '"></label></div>' + topicGrid(categories,intent) + '<p id="nb-no-matches" class="nb-no-matches" role="status" hidden>' + text('lang_selector.no_matches') + '</p>');
    }
    const sendButton = need => button('compose',need ? requestKey : offerKey,{category:s.category,role:need ? 'seeking' : 'offering'},!need,need ? 'search' : 'hand');
    function categoryPage() {
      const id = s.category;
      const examples = ['seeking','offering'].map(role => '<article class="nb-example-card"><span class="nb-pill ' + (role === 'seeking' ? 'nb-need' : 'nb-offer') + '">' + n(role === 'seeking' ? 'sampleNeed' : 'sampleOffer') + '</span><p>' + text(sampleKey(id,role)) + '</p>' + link('compose',n('useExample'),'nb-inline-link',{category:id,role,example:'1'}) + '</article>').join('');
      return inside(crumb(nameKey(id),['categories',categoryKey]) + '<section class="nb-topic-intro"><div class="nb-topic-intro-copy"><h1>' + text(nameKey(id)) + '</h1><p class="nb-lead">' + text('categories.' + id + '.desc') + '</p><div class="nb-buttons">' + sendButton(true) + sendButton(false) + '</div></div><img class="nb-topic-art" src="' + media + id + '.webp" width="480" height="480" alt=""></section><section class="nb-page-section"><h2>' + n('examples') + '</h2><div class="nb-example-grid">' + examples + '</div></section><div class="nb-page-section"><a class="nb-button nb-primary cat-browse" href="/browse.html?category=' + id + '&amp;role=seeking">' + glyph('search') + text('categories.see_who_btn') + '</a></div>');
    }
    function formPage() {
      const offer = s.role === 'offering';
      const key = offer ? offerKey : requestKey;
      return inside(crumb(key,['category',nameKey(s.category),{category:s.category}]) + heading(key,'categories.' + s.category + '.desc') + '<div class="nb-form-layout"><div id="nb-form-slot"></div><aside class="nb-side-box"><h2>' + n(offer ? 'sampleOffer' : 'sampleNeed') + '</h2><p>' + text(sampleKey(s.category,s.role)) + '</p><button type="button" class="nb-inline-link" id="nb-use-example">' + n('useExample') + '</button></aside></div>');
    }
    function sponsorsPage() {
      const colors = ['#a86f50','#a89caf','#d7ab16','#8467a1'];
      const cards = tiers.map((tier,i) => link('sponsor','<h3>' + text('supporters.tier_' + tier) + '</h3><span class="nb-inline-link">' + text('hero.cta_become_sponsor') + '</span>','nb-tier-card',{tier},'style="--tier-color:' + colors[i] + '"')).join('');
      return inside(crumb(sponsorKey) + heading(sponsorKey,'supporters.p') + '<div class="nb-tier-grid">' + cards + '</div><section class="nb-page-section"><h2>' + text('supporters.h3') + '</h2><div id="nb-supporters"></div></section><div id="nb-partners" class="nb-page-section nb-legacy-surface"></div>');
    }
    function sponsorForm() {
      const key = 'supporters.tier_' + s.tier;
      return inside(crumb(key,['sponsors',sponsorKey]) + heading(key,'supporters.form_sub') + '<div id="nb-form-slot"></div>');
    }
    function how() {
      const steps = [1,2,3].map(i => '<li class="nb-step"><strong aria-hidden="true">' + i + '</strong><div><h3>' + text('works.step' + i) + '</h3></div></li>').join('');
      return inside(crumb('nav.how') + heading('nav.how','works.h2') + '<ol class="nb-steps">' + steps + '</ol><p class="nb-lead">' + text('works.examples') + '</p><div class="nb-buttons">' + button('need',requestKey,{},false,'search') + button('offer',offerKey,{},true,'hand') + '</div>');
    }
    if (s.view === 'home') return home();
    if (['categories','need','offer'].includes(s.view)) return directory();
    if (s.view === 'category') return categoryPage();
    if (s.view === 'compose') return formPage();
    if (s.view === 'sponsors') return sponsorsPage();
    if (s.view === 'sponsor') return sponsorForm();
    if (s.view === 'how') return how();
    if (s.view === 'share') return inside(crumb('share.title') + heading('share.title') + '<div id="nb-share"></div>');
    if (s.view === 'install') return inside(crumb('neighbourhood.installCard') + heading('neighbourhood.installCard','neighbourhood.installText') + '<div id="nb-install-actions"><img src="/icons/icon-192.png" width="80" height="80" alt="Rotabo"><div id="nb-install-button"></div><p id="nb-installed" role="status" hidden>' + n('installed') + '</p></div>');
    const nativeTitle = {ideas:'ideas.title', members:'categories.see_who_btn', safety:'nav.safety'}[s.view];
    if (s.view === 'safety') return inside(crumb(nativeTitle) + heading(nativeTitle) + '<ul class="nb-steps">' + ['check1','check2','check3','check4','check5'].map(id => '<li class="nb-step">' + text('safety.' + id) + '</li>').join('') + '</ul>');
    return inside(crumb(nativeTitle) + '<div id="nb-native-page"></div>');
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = {build,stateFor,categories,tiers}; return;
  }
  const main = document.getElementById('nb-main');
  if (!main) return;
  const defaults = window.RotaboMarketDefaults || {};
  const state = stateFor(location.search,location.hash,document.documentElement.getAttribute('data-mode') === 'business');
  let dictionary = window.__dict || defaults;
  const renderedHome = state.view === 'home' && !!main.querySelector('#nb-quick-input');
  if (!renderedHome) main.innerHTML = build(state,dictionary,defaults);
  // The token stage sits above the sponsor box, outside <main>; only the front page shows it.
  const cryptoStage = document.getElementById('cryptoStage');
  if (cryptoStage && state.view !== 'home') cryptoStage.hidden = true;
  // Keep navigation in the explicitly chosen language, including query views.
  const localePath = location.pathname.match(/^\/([a-z]{2})\//);
  if (localePath) {
    main.querySelectorAll('a[href]').forEach(a => {
      const url = a.getAttribute('href');
      if (/^\/(?:business\.html)?(?:[?#]|$)/.test(url)) a.setAttribute('href','/' + localePath[1] + url);
    });
  }
  function translate(key) { return get(dictionary,key) ?? get(defaults,key) ?? ''; }
  function move(selector,target) {
    const element = document.querySelector(selector), slot = document.getElementById(target);
    if (element && slot) slot.appendChild(element);
    return element;
  }
  let embedded, note, seedValue, edited = false;
  if (state.view === 'compose' || state.view === 'sponsor') {
    const driver = state.category === 'drive' && !state.business;
    const id = state.view === 'sponsor' ? 'sponsorModal' : driver ? (state.role === 'seeking' ? 'findDriverModal' : 'becomeDriverModal') : 'genericListingModal';
    embedded = move('#' + id,'nb-form-slot');
    if (embedded) {
      embedded.classList.add('nb-native-form');
      if (state.view === 'sponsor') window.openSponsorModal(state.tier);
      else if (driver) window.openModal(id);
      else window.openGenericModal(state.category,state.role);
      note = embedded.querySelector('[name="note"]');
      if (note) note.addEventListener('input', () => { edited = true; });
    }
  }
  if (state.view === 'sponsors') {
    move('#sponsor .spon-box','nb-supporters');
    move('#sponsorList','nb-supporters');
  }
  if (state.view === 'sponsors') move('.main-partner','nb-partners');
  if (state.view === 'home') move('#pulseBar','nb-presence');
  if (!state.business && state.view === 'home') {
    move('#members','nb-members');
  }
  if (state.view === 'share') {
    // The share page is the row itself, so the band above the footer that
    // normally carries it is left out rather than shown empty.
    move('.sharebar','nb-share');
    const band = document.getElementById('nbShareBand');
    if (band) band.hidden = true;
  }
  if (state.view === 'install') {
    const btn = move('#installBtn','nb-install-button');
    if (btn) btn.classList.add('nb-button','nb-primary');
    const installed = document.getElementById('nb-installed');
    const standalone = (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
    installed.hidden = !standalone;
    window.addEventListener('appinstalled', () => { installed.hidden = false; });
  }
  if (state.business && state.view === 'home') {
    move('#categories .pro-search:not(.biz-list)','nb-business-tools');
    move('#categories .biz-list','nb-business-tools');
  }
  if (['ideas','members'].includes(state.view)) {
    move('#' + state.view,'nb-native-page');
  }
  const quick = main.querySelector('#nb-quick-input');
  function findTopics() {
    if (!quick) return;
    const panel = document.getElementById('nb-quick-results');
    const normalize = value => value.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
    const query = normalize(quick.value);
    panel.hidden = !query;
    const cards = main.querySelectorAll('[data-nb-topic]');
    panel.querySelectorAll('a').forEach((item,i) => {
      item.hidden = !normalize(item.textContent + ' ' + cards[i].textContent).includes(query);
    });
    panel.querySelector('p').hidden = !!panel.querySelector('a:not([hidden])');
  }
  if (quick) {
    quick.addEventListener('input',findTopics);
    quick.addEventListener('keydown',event => {
      if (event.key === 'Escape') { quick.value = ''; findTopics(); }
      if (quick.value.trim() && ['Enter','ArrowDown'].includes(event.key)) {
        const hit = main.querySelector('#nb-quick-results a:not([hidden])');
        if (hit) { event.preventDefault(); event.key === 'Enter' ? hit.click() : hit.focus(); }
      }
    });
  }
  const search = document.getElementById('nb-search');
  function filter() {
    if (!search) return;
    const fold = value => value.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase().trim();
    const term = fold(search.value);
    let visible = 0;
    main.querySelectorAll('[data-nb-topic]').forEach(card => {
      card.hidden = !fold(card.textContent).includes(term);
      if (!card.hidden) visible++;
    });
    document.getElementById('nb-no-matches').hidden = visible > 0;
  }
  if (search) search.addEventListener('input',filter);
  function fillExample(overwrite) {
    if (!note || (!overwrite && (edited || (note.value && note.value !== seedValue)))) return;
    seedValue = translate('neighbourhood.samples.' + categories.indexOf(state.category) + '.' + (state.role === 'seeking' ? 0 : 1));
    note.value = seedValue;
  }
  const useExample = document.getElementById('nb-use-example');
  if (useExample) useExample.addEventListener('click', () => {
    fillExample(true); edited = false; if (note) note.focus();
  });
  function refresh(dict) {
    dictionary = dict || defaults;
    const shell = main.closest('.neighbourhood') || main;
    shell.querySelectorAll('[data-nb-text]').forEach(el => { el.textContent = translate(el.dataset.nbText); });
    shell.querySelectorAll('[data-nb-alt]').forEach(el => { el.alt = translate(el.dataset.nbAlt); });
    shell.querySelectorAll('[data-nb-placeholder]').forEach(el => { el.placeholder = translate(el.dataset.nbPlaceholder); });
    if (embedded && embedded.id === 'genericListingModal') {
      const base = 'categories.' + state.category + '.' + state.role;
      const need = state.role === 'seeking';
      document.getElementById('genericModalTitle').textContent = translate(base + '_title') || translate(need ? 'neighbourhood.writeNeed' : 'neighbourhood.writeOffer');
      document.getElementById('genericModalSub').textContent = translate(base + '_lead') || translate('categories.' + state.category + '.desc');
      if (state.business) document.getElementById('gl_name_label').textContent = translate('company_form.name_label');
    }
    if (state.example) fillExample(false);
    const title = main.querySelector('h1') || main.querySelector('h2');
    // Keep the published title when this page is displayed in its indexed language.
    const pageLanguage = location.pathname.match(/^\/([a-z]{2})\//)?.[1] || 'en';
    const previewTitle = document.querySelector('meta[property="og:title"]')?.content;
    if (state.view === 'home' && !state.business && previewTitle && document.documentElement.lang === pageLanguage) {
      document.title = previewTitle;
    } else if (title) document.title = state.view === 'home' ? 'Rotabo — ' + [translate(state.business ? 'business.idea.tagline1' : 'neighbourhood.title.0'),translate(state.business ? 'business.idea.tagline2' : 'neighbourhood.title.1')].join(' ') : title.textContent.trim() + ' · Rotabo';
    findTopics();
    filter();
    if (window.rotaboHasPageLanguage) document.documentElement.removeAttribute('data-nb-starting');
  }
  document.addEventListener('rotabo:language',event => refresh(event.detail));
  if (!renderedHome || window.__dict || document.documentElement.lang === 'en') refresh(dictionary);
  else findTopics();
  const group = ['category','compose','need','offer'].includes(state.view) ? 'categories' : state.view === 'sponsor' ? 'sponsors' : state.view;
  document.querySelectorAll('.nb-nav-main a,.nb-pop a').forEach(a => {
    const url = new URL(a.href,location.href);
    if ((url.searchParams.get('view') || url.searchParams.get('v')) === group) a.setAttribute('aria-current','page');
  });
  /* Existing bookmarks can still switch between sections without reloading the page. */
  window.addEventListener('hashchange',() => {
    const next = stateFor(location.search,location.hash,state.business);
    if (next.view !== state.view || next.category !== state.category) location.assign(address(next,next.view,next.category ? {category:next.category} : {}));
  });
})();
