/* Loads the products the admin added (Firebase Firestore) and hands them to products.js.
   The result is kept in sessionStorage for a few minutes so moving between pages does not
   download every picture again. If anything fails, products.js is told so it can show a message. */
   (function () {
    "use strict";
    var cfg = window.AUTOHUB_FIREBASE;
    var KEY = "autohubProducts";
    var TTL = 3 * 60 * 1000;
  
    function done(items, error) {
      var data = { items: items || [], error: error || "" };
      window.AutoHubStore = data;
      window.dispatchEvent(new CustomEvent("autohubstore", { detail: data }));
    }
    function secs(x) { return x && x.createdAt && typeof x.createdAt.seconds === "number" ? x.createdAt.seconds : 0; }
  
    if (!cfg || !cfg.apiKey || /YOUR_/.test(cfg.apiKey) || /YOUR_/.test(cfg.projectId)) { done([], "config"); return; }
  
    try {
      var saved = JSON.parse(sessionStorage.getItem(KEY) || "null");
      if (saved && Array.isArray(saved.items) && Date.now() - saved.t < TTL) { done(saved.items); return; }
    } catch (e) {}
  
    var V = "10.12.2";
    var base = "https://www.gstatic.com/firebasejs/" + V + "/";
    Promise.all([import(base + "firebase-app.js"), import(base + "firebase-firestore.js")]).then(function (m) {
      var app = m[0].initializeApp(cfg);
      var fs = m[1];
      var db = fs.getFirestore(app);
      /* No orderBy: a document missing createdAt would otherwise fail the whole query. */
      return fs.getDocs(fs.collection(db, "products"));
    }).then(function (snap) {
      var items = [];
      snap.forEach(function (d) { var x = d.data(); x.id = d.id; items.push(x); });
      items.sort(function (a, b) { return secs(b) - secs(a); });
      try { sessionStorage.setItem(KEY, JSON.stringify({ t: Date.now(), items: items })); } catch (e) {}
      done(items);
    }).catch(function (err) {
      console.warn("AutoHub store: could not load products.", err && err.code ? err.code : "", err && err.message ? err.message : "");
      done([], "load");
    });
  })();
  