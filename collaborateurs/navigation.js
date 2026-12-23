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
  function localize() {
    const lang = document.documentElement.lang;
    link.querySelector('span').textContent = labels[lang] || labels.en;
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
