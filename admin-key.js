/* An Admin button on every page, for the operator only (owner's call,
   2026-12-06: "an admin button, and only I, signed in with my Gmail, can get
   in"). It is drawn only after admin-listings -- the real lock: a Google
   session on the one address in admin_emails -- answers the cheapest question
   it has, ?resource=whoami. Everyone else sees nothing, and a page without the
   Supabase library simply has no button.

   The answer is kept for the tab, so the button does not cost a request per
   page, and it is dropped the moment the session ends. */
(function(){
  if (!window.supabase) return;
  var KEY = "rotabo-admin-probe";
  var sb = window.__rotaboSupabaseClient || (window.__rotaboSupabaseClient = window.supabase.createClient(
    "https://auth.rotabo.app",
    "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImNhcWZicHp3ZGdud2pvYWVkanJnIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODYyMDkwMzgsImV4cCI6MjEwMTc4NTAzOH0.nds6gT2P32WT0wKoeCFAWuGLX3oipGKtvuU2mwdxi3w"
  ));

  function get(){ try { return sessionStorage.getItem(KEY); } catch (e) { return null; } }
  function put(v){ try { v ? sessionStorage.setItem(KEY, v) : sessionStorage.removeItem(KEY); } catch (e) {} }

  function show(){
    // The account page has its own banner slot; light it as well.
    var banner = document.getElementById("adminBanner");
    if (banner) { banner.textContent = banner.textContent || "Admin dashboard"; banner.classList.remove("hidden"); }
    if (document.getElementById("rotaboAdminKey") || location.pathname === "/admin.html") return;
    var a = document.createElement("a");
    a.id = "rotaboAdminKey";
    a.href = "/admin.html";
    a.textContent = "Admin";
    a.setAttribute("aria-label", "Admin dashboard");
    a.style.cssText = "position:fixed;left:14px;bottom:14px;z-index:9990;padding:8px 14px;border-radius:999px;" +
      "background:#6d28a8;color:#fff;font:700 13px/1 'Segoe UI',system-ui,sans-serif;text-decoration:none;" +
      "box-shadow:0 6px 18px rgba(60,20,90,.3)";
    document.body.appendChild(a);
  }
  function hide(){
    var a = document.getElementById("rotaboAdminKey");
    if (a) a.remove();
    var banner = document.getElementById("adminBanner");
    if (banner) banner.classList.add("hidden");
  }

  sb.auth.onAuthStateChange(function(event){
    if (event === "SIGNED_OUT") { put(null); hide(); }
  });

  sb.auth.getSession().then(function(r){
    var s = r && r.data && r.data.session;
    if (!s || !s.access_token) return;
    var known = get();
    if (known === "yes") return show();
    if (known === "no") return;
    return fetch("https://auth.rotabo.app/functions/v1/admin-listings?resource=whoami", {
      headers: { "Authorization": "Bearer " + s.access_token },
      cache: "no-store"
    }).then(function(res){
      put(res.ok ? "yes" : "no");
      if (res.ok) show();
    });
  }).catch(function(){ /* no button, same as before */ });
})();
