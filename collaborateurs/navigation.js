// The same labels are used by scripts/build-languages.mjs for static links.
(function () {
  const labels = {
    en:"Official partners", it:"Partner ufficiali", ro:"Colaboratori oficiali",
    es:"Colaboradores oficiales", fr:"Partenaires officiels", de:"Offizielle Partner",
    pt:"Parceiros oficiais", zh:"官方合作伙伴", ar:"الشركاء الرسميون", ja:"公式パートナー",
    ko:"공식 파트너", ru:"Официальные партнёры", ms:"Rakan kongsi rasmi", hi:"आधिकारिक साझेदार",
    sw:"Washirika rasmi", vi:"Đối tác chính thức", th:"พันธมิตรอย่างเป็นทางการ", id:"Mitra resmi",
    tr:"Resmî ortaklar", bn:"আনুষ্ঠানিক অংশীদার", ur:"آفیشل پارٹنرز", bg:"Официални партньори",
    cs:"Oficiální partneři", hr:"Službeni partneri", da:"Officielle partnere", et:"Ametlikud partnerid",
    fi:"Viralliset kumppanit", el:"Επίσημοι συνεργάτες", ga:"Comhpháirtithe oifigiúla",
    lv:"Oficiālie partneri", lt:"Oficialūs partneriai", hu:"Hivatalos partnerek",
    mt:"Imsieħba uffiċjali", nl:"Officiële partners", pl:"Oficjalni partnerzy",
    sk:"Oficiálni partneri", sl:"Uradni partnerji", sv:"Officiella partner"
  };
  if (typeof document === 'undefined') { module.exports = labels; return; }
  const link = document.getElementById('official-partners');
  if (!link) return;
  const geneva = document.getElementById('ge-local');
  const translations = {
    fr:['Emprunt d’outils et conseils sur place','Catalogue','Tarifs','Horaires et accès','Guide PDF','Affiche FR','Guide indépendant de Rotabo'],
    ro:['Împrumut de unelte și sfaturi la fața locului','Catalog','Tarife','Program și acces','Ghid PDF','Afiș FR','Ghid independent Rotabo'],
    en:['Borrow tools and ask for advice in person','Catalogue','Fees','Hours and directions','PDF guide','Poster FR','Independent Rotabo guide'],
    de:['Werkzeuge ausleihen und vor Ort beraten lassen','Katalog','Tarife','Öffnungszeiten und Anfahrt','PDF-Ratgeber','Plakat FR','Unabhängiger Rotabo-Ratgeber'],
    it:['Prestito di attrezzi e consigli sul posto','Catalogo','Tariffe','Orari e accesso','Guida PDF','Manifesto FR','Guida indipendente di Rotabo'],
    es:['Préstamo de herramientas y asesoramiento presencial','Catálogo','Tarifas','Horario y acceso','Guía PDF','Cartel FR','Guía independiente de Rotabo'],
    pt:['Empréstimo de ferramentas e orientação no local','Catálogo','Preços','Horário e acesso','Guia PDF','Cartaz FR','Guia independente da Rotabo']
  };
  if (geneva) geneva.hidden = !document.querySelector('#nb-main .nb-hero');
  function localize() {
    const lang = document.documentElement.lang;
    link.querySelector('span').textContent = labels[lang] || labels.en;
    if (geneva && !geneva.hidden) {
      geneva.lang = Object.hasOwn(translations,lang) ? lang : 'fr';
      geneva.querySelectorAll('[data-ge]').forEach(el => {
        el.textContent = translations[geneva.lang][el.dataset.ge];
      });
    }
    link.href = '/collaborateurs/' + (lang === 'ro' || lang === 'en' ? '?lang=' + lang : '');
  }
  localize();
  document.addEventListener('rotabo:language', localize);
  // market.js has rendered the selected category before this deferred script runs.
  const tools = document.querySelector('#nb-main .nb-topic-intro img[src="/media/neighbourhood/tools.webp"]');
  if (!tools) return;
  const guide = document.createElement('aside');
  guide.lang = 'fr';
  guide.dir = 'ltr';
  guide.className = 'ge-tools';
  guide.innerHTML = '<a href="https://manivelle.ch/"><img src="/geneve/la-manivelle.png" alt="La Manivelle" width="100" height="56"></a><div><strong>Genève · Besoin d’un conseil avant d’emprunter ?</strong><br>À la MACO, l’équipe de La Manivelle peut vous expliquer comment utiliser un outil. <a href="/geneve/">Voir le catalogue, les tarifs et les horaires →</a></div>';
  tools.closest('.nb-topic-intro').after(guide);
})();
