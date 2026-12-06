/*
 * The directory shows a public headcount. Its RPCs serve listing rows and
 * contact details only to verified viewers with existing access.
 */
(function () {
  if (!window.supabase) return;
  var SUPABASE_URL = "https://auth.rotabo.app";
  var SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImNhcWZicHp3ZGdud2pvYWVkanJnIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODYyMDkwMzgsImV4cCI6MjEwMTc4NTAzOH0.nds6gT2P32WT0wKoeCFAWuGLX3oipGKtvuU2mwdxi3w";
  var FUNCTIONS_URL = SUPABASE_URL + "/functions/v1";
  var sb = window.__rotaboSupabaseClient || (window.__rotaboSupabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    global: { fetch: function (u, o) { return fetch(u, Object.assign({}, o, { cache: "no-store" })); } }
  }));

  // Keep newly verified credentials in memory when browser storage is blocked.
  var memToken = null;    // freshly verified email token
  var memSession = null;  // viewer session minted from it

  // The verified-email token, from memory first: storage may be denied,
  // and when it is not, the two hold the same thing anyway.
  function getToken() {
    if (memToken && memToken.until > Date.now()) return { token: memToken.token, email: memToken.email };
    try {
      var token = localStorage.getItem("rotabo_verified_token");
      var email = localStorage.getItem("rotabo_verified_email");
      var until = parseInt(localStorage.getItem("rotabo_verified_until") || "0", 10);
      if (token && email && until > Date.now()) return { token: token, email: email };
    } catch (e) { /* storage denied */ }
    return null;
  }
  function storeToken(email, token) {
    var session = getSession();
    if (session && session.email.toLowerCase() !== email.toLowerCase()) clearSession();
    var until = Date.now() + 29 * 60000;
    memToken = { token: token, email: email, until: until };
    // Guarded: with storage denied the token simply lives only as long
    // as the page -- the flow must not die on the throw.
    try {
      localStorage.setItem("rotabo_verified_email", email);
      localStorage.setItem("rotabo_verified_token", token);
      localStorage.setItem("rotabo_verified_until", String(until));
    } catch (e) {}
  }

  // The verified-email token above lives ~29 minutes, which is right for
  // proving an address but wrong for paid access that lasts a month or a
  // year -- it made buyers redo the emailed code every half hour. Once
  // access is confirmed we trade it for a viewer session, minted server
  // side and capped at the paid-access expiry.
  function getSession() {
    if (memSession && memSession.until > Date.now()) return { token: memSession.token, email: memSession.email };
    try {
      var token = localStorage.getItem("rotabo_viewer_session");
      var email = localStorage.getItem("rotabo_verified_email") || "";
      var until = parseInt(localStorage.getItem("rotabo_viewer_session_until") || "0", 10);
      if (token && until > Date.now()) return { token: token, email: email };
    } catch (e) { /* storage denied */ }
    return null;
  }
  function clearSession() {
    memSession = null;
    try {
      localStorage.removeItem("rotabo_viewer_session");
      localStorage.removeItem("rotabo_viewer_session_until");
    } catch (e) {}
  }
  // Whichever credential is currently good: the long session first.
  function getCredential() { return getSession() || getToken(); }

  // A checkout started before viewer sales were paused can still return here.
  function clearPaidStamp() {
    try { localStorage.removeItem("rotabo_viewer_paid_at"); } catch (e) {}
  }

  // Swap a fresh verified-email token for a session. Best effort -- if it
  // fails the viewer simply keeps using the short token as before.
  function startSession(tok) {
    var session = getSession();
    if (!tok || (session && session.token === tok.token)) return Promise.resolve();
    // A fresh verification can restore an account whose saved session has expired.
    if (session) clearSession();
    return sb.rpc("viewer_start_session", { p_token: tok.token }).then(function (r) {
      var row = r && r.data && (Array.isArray(r.data) ? r.data[0] : r.data);
      if (!row || !row.session_token) return;
      var until = row.session_expires ? new Date(row.session_expires).getTime() : Date.now() + 30 * 86400000;
      // In memory as well, so a browser that refuses storage still holds
      // a working credential for the rest of the visit -- without it the
      // page told a paying viewer "Access unlocked" and then immediately
      // re-locked, because browse_public was called with a null token.
      memSession = { token: row.session_token, email: tok.email || "", until: until };
      try {
        localStorage.setItem("rotabo_viewer_session", row.session_token);
        localStorage.setItem("rotabo_viewer_session_until", String(until));
      } catch (e) { /* storage denied: memSession carries this visit */ }
    }).catch(function () { /* keep the short token */ });
  }

  function T(key, def, vars, section) {
    var dict = window.__dict;
    var group = dict && dict[section || "viewer"];
    var val = (group && group[key]) || def;
    if (vars) { Object.keys(vars).forEach(function (k) { val = val.split("{" + k + "}").join(vars[k]); }); }
    return val;
  }
  var STR = {
    title: ["title", "My account", "account_page"],
    login: ["login_btn", "Log in", "account_page"],
    intro: ["privateContact", "Contact details are available to people with existing access.", "neighbourhood"],
    email_ph: ["email_placeholder", "your@email.com"],
    send: ["send_btn", "Send code"],
    // Signing in with Google skips the code and the password both, and it
    // proves the address better than we can: we mail a code and hope the
    // right person reads it, Google already knows. Kept alongside the
    // email box rather than replacing it -- plenty of people here do not
    // have a Google account, and losing them to save two steps for the
    // rest would be a bad trade.
    google: ["google_btn", "Continue with Google"],
    google_or: ["google_or", "or"],
    err_google: ["err_google", "Google sign-in did not go through. Use your email instead."],
    code_ph: ["code_placeholder", "6-digit code"],
    verify: ["verify_btn", "Verify"],
    sent: ["code_sent", "We sent a code to {email}."],
    need_btn: ["need_listing_btn", "Add my free listing"],
    unlocked: ["unlocked", "Access unlocked — details are now visible."],
    err_email: ["err_email", "Please enter a valid email."],
    err_code: ["err_code", "Invalid or expired code."],
    err_generic: ["err_generic", "Something went wrong. Please try again."],
    gone: ["listing_gone", "This listing is no longer available."],
    confirming: ["confirming", "Confirming your payment…"],
    retry: ["retry_btn", "Try again"],
    // Since 2026-08-23 the emailed code no longer ends in a 29-minute
    // token and nothing else: it ends in an account. Someone who paid was
    // never a user before -- just a row keyed by email, good only in the
    // browser they paid from. That is how thousands of sessions had
    // produced eight people.
    pw_new_title: ["pw_new_title", "Choose a password"],
    pw_new_body: ["pw_new_body", "Your email is confirmed. Pick a password and this becomes your Rotabo account: next time you simply sign in, from any device, with no code to wait for."],
    pw_have_title: ["pw_have_title", "Enter your password"],
    pw_have_body: ["pw_have_body", "This email already has a Rotabo account. Sign in and everything you have unlocked comes with you."],
    pw_ph: ["pw_placeholder", "Password (at least 8 characters)"],
    pw_btn: ["pw_btn", "Continue"],
    err_pw_short: ["err_pw_short", "Please use at least 8 characters."],
    err_pw_wrong: ["err_pw_wrong", "That password does not match this email."],
    forgot: ["forgot_pw", "Forgotten your password?"]
  };
  function t(k, vars) { var s = STR[k]; return T(s[0], s[1], vars, s[2]); }

  // ----- modal -----
  var overlay, box, onUnlock;
  function injectStyles() {
    if (document.getElementById("rv-styles")) return;
    var css =
      ".rv-overlay{position:fixed;inset:0;background:rgba(40,10,55,.55);display:none;align-items:center;justify-content:center;z-index:9999;padding:18px;}" +
      ".rv-overlay.open{display:flex;}" +
      ".rv-box{background:#fff;max-width:420px;width:100%;border-radius:18px;padding:26px 24px;box-shadow:0 20px 60px rgba(60,20,80,.35);font-family:'Segoe UI',system-ui,sans-serif;color:#3a1650;position:relative;max-height:90vh;overflow:auto;}" +
      ".rv-box h3{margin:0 0 10px;font-size:1.35rem;color:#7c2d9c;}" +
      ".rv-box p{margin:0 0 14px;line-height:1.55;color:#6b5878;font-size:.98rem;}" +
      ".rv-box input{width:100%;box-sizing:border-box;border:1px solid #e2c3ee;border-radius:40px;padding:13px 18px;font-size:1rem;margin-bottom:10px;}" +
      ".rv-box input:focus{outline:none;border-color:#9b3fc0;box-shadow:0 0 0 3px rgba(155,63,192,.18);}" +
      ".rv-btn{display:block;width:100%;box-sizing:border-box;border:none;border-radius:40px;padding:14px 18px;font-size:1rem;font-weight:700;cursor:pointer;margin-bottom:10px;text-align:center;text-decoration:none;}" +
      ".rv-btn.solid{background:#9333a8;color:#fff;}" +
      // White with a grey border and the four-colour G is the shape people
      // already recognise from every other sign-in; dressing it in Rotabo
      // violet would only make them look twice at the one button that has
      // to be instantly obvious.
      ".rv-btn.google{background:#fff;color:#3c4043;border:1px solid #dadce0;display:flex;align-items:center;justify-content:center;gap:10px;}" +
      ".rv-btn.google:hover{background:#f7f8f8;}" +
      ".rv-btn.google[disabled]{opacity:.6;cursor:default;}" +
      ".rv-or{display:flex;align-items:center;gap:10px;margin:2px 0 12px;color:#9a86a6;font-size:.85rem;}" +
      ".rv-or::before,.rv-or::after{content:'';flex:1;height:1px;background:#eadcf2;}" +
      ".rv-close{position:absolute;top:12px;right:16px;background:none;border:none;font-size:1.6rem;line-height:1;color:#8a7a94;cursor:pointer;}" +
      ".rv-err{color:#b23f78;font-weight:600;font-size:.9rem;margin:0 0 10px;display:none;}" +
      ".rv-err.show{display:block;}" +
      ".rv-ok{color:#3ecb7e;font-weight:700;}" +
      "html[dir=rtl] .rv-close{right:auto;left:16px;}";
    var s = document.createElement("style");
    s.id = "rv-styles";
    s.textContent = css;
    document.head.appendChild(s);
  }
  function build() {
    injectStyles();
    overlay = document.createElement("div");
    overlay.className = "rv-overlay";
    overlay.innerHTML = '<div class="rv-box"><button class="rv-close" aria-label="Close">×</button><div class="rv-body"></div></div>';
    document.body.appendChild(overlay);
    box = overlay.querySelector(".rv-body");
    overlay.querySelector(".rv-close").addEventListener("click", close);
    overlay.addEventListener("click", function (e) { if (e.target === overlay) close(); });
  }
  // Check the category when provided, including legacy category-specific access.
  var activeCategory = null;
  var resumedSignIn = false;
  function justSignedIn() {
    var marker = null;
    try {
      marker = sessionStorage.getItem("rotabo_viewer_oauth");
      if (marker) sessionStorage.removeItem("rotabo_viewer_oauth");
    } catch (e) {}
    if (marker) resumedSignIn = true;
    return !!marker;
  }
  function open(cb, category) {
    if (!overlay) build();
    onUnlock = cb || null;
    activeCategory = category || null;
    overlay.classList.add("open");
    var tok = getCredential();
    // An intentional Google sign-in may have selected a different account.
    var fromSignIn = resumedSignIn || justSignedIn();
    resumedSignIn = false;
    if (tok && !fromSignIn) { stepAccessCheck(tok); return; }
    // Logat, dar fara credential in browserul asta. Asta e tot rostul
    // contului: sesiunea se preschimba in token de vizionare fara sa mai
    // treaca prin email. Inainte, al doilea telefon cerea iar un cod
    // desi omul platise, si de acolo multi renuntau.
    box.innerHTML = '<h3>' + esc(t("title")) + '</h3><p>…</p>';
    sb.auth.getSession().then(function (res) {
      var session = res && res.data && res.data.session;
      var email = session && session.user && session.user.email;
      if (!session || !email) { stepEmail(); return; }
      sb.rpc("viewer_token_for_session").then(function (r) {
        if (r && !r.error && r.data) {
          storeToken(email, r.data);
          stepAccessCheck({ token: r.data, email: email });
        } else stepEmail(email);
      }).catch(function () { stepEmail(email); });
    }).catch(function () { stepEmail(); });
  }
  function close() { if (overlay) overlay.classList.remove("open"); }

  function esc(s) { return (s == null ? "" : String(s)).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }

  // Google's own four-colour G. Inline because the modal must not depend
  // on a network fetch to draw its first screen, and because a strict CSP
  // is easier to keep when nothing loads from google's CDN.
  var GOOGLE_G =
    '<svg viewBox="0 0 48 48" width="19" height="19" aria-hidden="true">' +
    '<path fill="#4285F4" d="M45.1 24.5c0-1.6-.1-2.7-.4-3.9H24v7.1h12.1c-.2 1.8-1.6 4.6-4.5 6.4l-.1.3 6.5 5 .5.1c4.1-3.8 6.6-9.5 6.6-15z"/>' +
    '<path fill="#34A853" d="M24 46c5.9 0 10.9-2 14.5-5.3l-6.9-5.4c-1.8 1.3-4.3 2.2-7.6 2.2-5.8 0-10.7-3.8-12.5-9.1l-.3.1-6.7 5.2-.1.3C8 40.8 15.4 46 24 46z"/>' +
    '<path fill="#FBBC05" d="M11.5 28.4c-.5-1.4-.7-2.9-.7-4.4s.3-3 .7-4.4v-.3l-6.8-5.3-.2.1C2.9 17 2 20.4 2 24s.9 7 2.5 9.9l7-5.5z"/>' +
    '<path fill="#EB4335" d="M24 9.5c4.1 0 6.9 1.8 8.5 3.3l6.2-6C34.9 3.4 29.9 1 24 1 15.4 1 8 6.2 4.5 14.1l7 5.5C13.3 14.3 18.2 9.5 24 9.5z"/>' +
    '</svg>';

  // The whole page leaves for Google and comes back at redirectTo, by
  // which time this modal no longer exists. The marker is what tells the
  // page to re-open it -- the same trick justPaid() plays for a return
  // from Stripe. sessionStorage, not localStorage: a sign-in abandoned
  // halfway should not re-open the modal in a tab opened next week.
  function googleSignIn(btn) {
    btn.disabled = true;
    try { sessionStorage.setItem("rotabo_viewer_oauth", "1"); } catch (e) {}
    function failed() {
      btn.disabled = false;
      try { sessionStorage.removeItem("rotabo_viewer_oauth"); } catch (e) {}
      showErr(t("err_google"));
    }
    sb.auth.signInWithOAuth({
      provider: "google",
      // Without the hash: supabase-js puts the session in the fragment on
      // its way back, and a stale one of ours would collide with it.
      options: { redirectTo: location.href.split("#")[0] }
    }).then(function (r) { if (r && r.error) failed(); }).catch(failed);
  }

  function stepEmail(prefill) {
    box.innerHTML =
      '<h3>' + esc(t("title")) + '</h3>' +
      '<p>' + esc(t("intro")) + '</p>' +
      '<p class="rv-err" id="rvErr"></p>' +
      '<button class="rv-btn google" id="rvGoogle">' + GOOGLE_G + '<span>' + esc(t("google")) + '</span></button>' +
      '<div class="rv-or"><span>' + esc(t("google_or")) + '</span></div>' +
      '<input type="email" id="rvEmail" autocomplete="email" placeholder="' + esc(t("email_ph")) + '">' +
      '<button class="rv-btn solid" id="rvSend">' + esc(t("send")) + '</button>';
    box.querySelector("#rvGoogle").addEventListener("click", function () { googleSignIn(this); });
    var input = box.querySelector("#rvEmail");
    if (prefill) input.value = prefill;
    box.querySelector("#rvSend").addEventListener("click", function () {
      var email = (input.value || "").trim().toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { showErr(t("err_email")); return; }
      var btn = this; btn.disabled = true;
      // purpose tells verify-email this is not a listing, so it does not
      // hand out a permanent Rotabo number and promise it "goes live
      // together with your listing" to somebody buying viewer access.
      post({ action: "send", email: email, purpose: "viewer" }).then(function (r) {
        btn.disabled = false;
        // 429 is verify-email's own rate limit: a code went to this
        // address less than a minute ago and is still valid. Showing the
        // generic error here left the buyer staring at the email box with
        // a working code in their inbox and no field to type it into.
        // index.html has treated 429 as "go on to the code step" for a
        // while; this modal is the other half of the same flow.
        if (!r.ok && r.status !== 429) { showErr(t("err_generic")); return; }
        stepCode(email);
      }).catch(function () { btn.disabled = false; showErr(t("err_generic")); });
    });
  }
  function stepCode(email) {
    box.innerHTML =
      '<h3>' + esc(t("title")) + '</h3>' +
      '<p>' + esc(t("sent", { email: email })) + '</p>' +
      '<p class="rv-err" id="rvErr"></p>' +
      '<input type="text" id="rvCode" inputmode="numeric" autocomplete="one-time-code" placeholder="' + esc(t("code_ph")) + '">' +
      '<button class="rv-btn solid" id="rvVerify">' + esc(t("verify")) + '</button>';
    box.querySelector("#rvVerify").addEventListener("click", function () {
      var code = (box.querySelector("#rvCode").value || "").trim();
      if (!code) { showErr(t("err_code")); return; }
      var btn = this; btn.disabled = true;
      post({ action: "verify", email: email, code: code }).then(function (r) {
        btn.disabled = false;
        if (!r.ok || !r.json || !r.json.token) { showErr(t("err_code")); return; }
        storeToken(email, r.json.token);
        stepPassword({ token: r.json.token, email: email }, r.json.has_account === true);
      }).catch(function () { btn.disabled = false; showErr(t("err_code")); });
    });
  }
  // Intre codul pe email si verificarea accesului: aici o adresa
  // verificata devine cont. Nimic din ce vede omul azi nu se schimba --
  // accesul platit si anunturile sunt legate de email, nu de user id.
  // Se schimba ce i se intampla pe al doilea telefon, unde inainte o lua
  // de la zero, cu un cod nou, desi platise.
  function stepPassword(tok, hasAccount) {
    var isNew = !hasAccount;
    box.innerHTML =
      '<h3>' + esc(t(isNew ? "pw_new_title" : "pw_have_title")) + '</h3>' +
      '<p>' + esc(t(isNew ? "pw_new_body" : "pw_have_body")) + '</p>' +
      '<p class="rv-err" id="rvErr"></p>' +
      '<input type="password" id="rvPw" autocomplete="' + (isNew ? "new-password" : "current-password") + '" placeholder="' + esc(t("pw_ph")) + '">' +
      '<button class="rv-btn solid" id="rvPwGo">' + esc(t("pw_btn")) + '</button>' +
      (isNew ? "" : '<p style="text-align:center;margin:0;"><a href="/account.html" style="color:#9b3fc0;font-size:.9rem;">' + esc(t("forgot")) + '</a></p>');
    var input = box.querySelector("#rvPw");
    input.addEventListener("keydown", function (e) { if (e.key === "Enter") box.querySelector("#rvPwGo").click(); });
    box.querySelector("#rvPwGo").addEventListener("click", function () {
      var pw = input.value || "";
      if (pw.length < 8) { showErr(t("err_pw_short")); return; }
      var btn = this; btn.disabled = true;
      var work = isNew
        ? post({ action: "set_password", email: tok.email, token: tok.token, password: pw })
            .then(function () { return sb.auth.signInWithPassword({ email: tok.email, password: pw }); })
        : sb.auth.signInWithPassword({ email: tok.email, password: pw });
      // Un esec la creare sau la logare nu are voie sa coste omul accesul
      // pe care poate l-a si platit: fiecare drum de aici se termina tot
      // in stepAccessCheck, cu token-ul de email verificat in mana. Doar
      // parola gresita a cuiva cu cont deja se opreste si se anunta --
      // acolo mai departe nu are sens.
      work.then(function (res) {
        btn.disabled = false;
        if (!isNew && res && res.error) { showErr(t("err_pw_wrong")); return; }
        stepAccessCheck(tok);
      }).catch(function () { btn.disabled = false; stepAccessCheck(tok); });
    });
  }
  function accessFor(tok, category) {
    return category
      ? sb.rpc("viewer_has_access_for", { p_token: tok.token, p_category: category })
      : sb.rpc("viewer_has_access", { p_token: tok.token });
  }
  function stepAccessCheck(tok) {
    box.innerHTML = '<h3>' + esc(t("title")) + '</h3><p>…</p>';
    // Use the same category permission as the directory.
    accessFor(tok, activeCategory).then(function (r) {
      if (r && r.data === true) {
        clearPaidStamp();
        // Access confirmed: mint the long session before showing success,
        // so the next visit needs no emailed code.
        startSession(tok).then(function () {
          stepSuccess();
          if (onUnlock) onUnlock();
        });
      } else if (r && r.error) {
        stepError(tok);
      } else if (window.RotaboViewer.justPaid()) {
        stepConfirming(tok, 0);
      } else {
        // A denial for one category must not discard access to another.
        stepPrivate();
      }
    }).catch(function () { stepError(tok); });

    // A visitor can still return from a checkout started before the pause.
    var CONFIRM_TRIES = 60;   // ~3 minutes, matching the justPaid window
    function stepConfirming(tok, tries) {
      box.innerHTML = '<h3>' + esc(t("title")) + '</h3><p>' + esc(t("confirming")) + '</p>';
      setTimeout(function () {
        accessFor(tok, activeCategory).then(function (r) {
          if (r && r.data === true) {
            clearPaidStamp();
            startSession(tok).then(function () { stepSuccess(); if (onUnlock) onUnlock(); });
          } else if (tries < CONFIRM_TRIES) {
            stepConfirming(tok, tries + 1);
          } else {
            stepError(tok);
          }
        }).catch(function () {
          if (tries < CONFIRM_TRIES) stepConfirming(tok, tries + 1); else stepError(tok);
        });
      }, tries === 0 ? 0 : 3000);
    }
  }
  function stepPrivate() {
    box.innerHTML =
      '<h3>' + esc(t("title")) + '</h3>' +
      '<p>' + esc(t("intro")) + '</p>' +
      '<a class="rv-btn solid" href="/#categories">' + esc(t("need_btn")) + '</a>' +
      '<button type="button" class="rv-btn" id="rvSignIn">' + esc(t("login")) + '</button>';
    box.querySelector("#rvSignIn").addEventListener("click", function () { stepEmail(); });
  }

  // The listing itself is gone -- expired or deleted after the page
  // rendered. Before this step existed, reveal() treated "access valid
  // but zero rows" as "locked" and re-opened the modal, whose access
  // check succeeded and called reveal() again: an infinite loop of RPCs
  // behind a modal flashing "unlocked". Now it lands here, once.
  function stepGone() {
    if (!overlay) build();
    onUnlock = null;
    overlay.classList.add("open");
    box.innerHTML = '<h3>' + esc(t("title")) + '</h3><p>' + esc(t("gone")) + '</p>';
  }
  // Transient failure while checking access, or while fetching details:
  // keep every credential and let the viewer retry, instead of treating
  // the hiccup as "unpaid". reveal() can reach this with the modal never
  // built (a viewer with a live session taps "See contact" and the
  // request fails), so it opens the modal itself rather than writing
  // into a box that is not there.
  function stepError(tok) {
    if (!overlay) build();
    overlay.classList.add("open");
    box.innerHTML =
      '<h3>' + esc(t("title")) + '</h3>' +
      '<p>' + esc(t("err_generic")) + '</p>' +
      '<button class="rv-btn solid" id="rvRetry">' + esc(t("retry")) + '</button>';
    box.querySelector("#rvRetry").addEventListener("click", function () { stepAccessCheck(tok); });
  }
  function stepSuccess() {
    box.innerHTML = '<h3>' + esc(t("title")) + '</h3><p class="rv-ok">' + esc(t("unlocked")) + '</p>';
    setTimeout(close, 1400);
  }
  function showErr(msg) { var e = box.querySelector("#rvErr"); if (e) { e.textContent = msg; e.classList.add("show"); } }

  function post(body) {
    return fetch(FUNCTIONS_URL + "/verify-email", {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body)
    }).then(function (res) { return res.json().then(function (json) { return { ok: res.ok, status: res.status, json: json }; }); });
  }

  // ----- public API -----
  window.RotaboViewer = {
    hasToken: function () { return !!getCredential(); },
    // A failed check keeps the directory private and lets the viewer retry.
    checkAccess: function (category) {
      var tok = getCredential();
      if (!tok) return Promise.resolve(false);
      return accessFor(tok, category)
        .then(function (r) { return !!(r && r.data === true); })
        .catch(function () { return false; });
    },
    token: function () { var tok = getCredential(); return tok ? tok.token : null; },
    // Resume a previously initiated payment while the webhook confirms access.
    justPaid: function () {
      var at = 0;
      try { at = parseInt(localStorage.getItem("rotabo_viewer_paid_at") || "0", 10); } catch (e) {}
      return !!at && Date.now() - at < 3 * 60000;
    },
    // Just back from Google? The page navigated away and returned, so the
    // modal the visitor was standing in is gone and they would be looking
    // at the locked card again, signed in, wondering what happened. The
    // marker is read once and cleared: re-opening on a later reload would
    // be worse than not re-opening at all.
    justSignedIn: justSignedIn,
    open: open,
    // Reveal what is behind the gate. opts: {id} or {number} for a listing,
    // {company: id} for a company; optional category, onDetails(rows), onLocked().
    reveal: function (opts) {
      var tok = getCredential();
      if (!tok || resumedSignIn || justSignedIn()) {
        open(function () { window.RotaboViewer.reveal(opts); }, opts.category);
        return;
      }
      var call = opts.company
        ? sb.rpc("company_details_by_id", { p_id: opts.company, p_token: tok.token })
        : opts.id
        ? sb.rpc("get_listing_details_by_id", { p_id: opts.id, p_token: tok.token })
        : sb.rpc("get_listing_details", { p_number: opts.number, p_token: tok.token });
      call.then(function (r) {
        // A failed request is neither "locked" nor "gone": supabase-js
        // resolves with {data:null, error} on network and 5xx failures,
        // and treating that as zero rows told paying viewers a live
        // listing was "no longer available". Callers may pass onLocked to
        // react, but browse.html does not, and reporting nothing at all
        // left the "See contact" button doing visibly nothing. Say so.
        if (r && r.error) { stepError(tok); if (opts.onLocked) opts.onLocked(); return; }
        var rows = (r && r.data) || [];
        if (rows.length) { if (opts.onDetails) opts.onDetails(rows); return; }
        // Zero rows means one of two very different things: the
        // credential lacks paid access, or the listing itself vanished
        // (expired or deleted) after the page rendered. Re-opening the
        // modal for the second case used to loop forever -- the access
        // check succeeded, onUnlock re-ran reveal, zero rows again. Ask
        // which case it is, once, and only re-open for the first.
        accessFor(tok, opts.category).then(function (a) {
          if (a && a.error) stepError(tok);
          else if (a && a.data === true) stepGone();
          else open(function () { window.RotaboViewer.reveal(opts); }, opts.category);
          if (opts.onLocked) opts.onLocked();
        }).catch(function () { if (opts.onLocked) opts.onLocked(); });
      }).catch(function () { if (opts.onLocked) opts.onLocked(); });
    }
  };
})();

