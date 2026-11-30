// Language switch (EN / DE / ES). English is the text in the HTML. German and Spanish come from
// i18n/de.js and i18n/es.js, which map each English text to its translation. This file is loaded in
// the <head>; the page calls window.__i18n() right before script.js so the other scripts already
// see the translated text. Switching language stores the choice and reloads the page.
(function () {
  var LANGS = ["en", "de", "es"];
  var SAFE = { B: 1, STRONG: 1, EM: 1, I: 1, BR: 1, SPAN: 1, A: 1 };
  var SKIP = { SCRIPT: 1, STYLE: 1, SVG: 1, NOSCRIPT: 1 };
  var base = (document.currentScript && document.currentScript.src || "").replace(/i18n\.js.*$/, "");
  var lang = "en";
  try {
    var q = /[?&]lang=(en|de|es)\b/.exec(location.search);
    lang = (q && q[1]) || localStorage.getItem("lang") || "en";
    if (q) localStorage.setItem("lang", lang);
  } catch (e) {}
  if (LANGS.indexOf(lang) < 0) lang = "en";
  document.documentElement.lang = lang;
  if (lang !== "en") {
    // Hide the sheet until the text is swapped, so English does not flash first.
    document.documentElement.className += " i18n-wait";
    document.write('<script src="' + base + "i18n/" + lang + '.js"><\/script>');
  }

  function norm(s) { return s.replace(/\s+/g, " ").replace(/^ | $/g, ""); }
  function safeInline(el) {
    var all = el.getElementsByTagName("*");
    for (var i = 0; i < all.length; i++) {
      var c = all[i];
      if (!SAFE[c.tagName.toUpperCase()]) return false;
      for (var j = 0; j < c.attributes.length; j++) if (c.attributes[j].name.indexOf("data-") === 0) return false;
    }
    return true;
  }
  function hasDirectText(el) {
    for (var n = el.firstChild; n; n = n.nextSibling) if (n.nodeType === 3 && /\S/.test(n.nodeValue)) return true;
    return false;
  }
  function walk(el, dict) {
    if (SKIP[el.tagName.toUpperCase()] || el.hasAttribute("data-no-i18n")) return;
    if (hasDirectText(el) && safeInline(el)) {
      var t = dict[norm(el.textContent)];
      if (t) { if (t.indexOf("<") > -1) el.innerHTML = t; else el.textContent = t; }
      return;
    }
    for (var n = el.firstChild; n; n = n.nextSibling) {
      if (n.nodeType === 3 && /\S/.test(n.nodeValue)) {
        var tt = dict[norm(n.nodeValue)];
        if (tt) n.nodeValue = n.nodeValue.replace(/^(\s*)[\s\S]*?(\s*)$/, function (m, a, b) { return a + tt + b; });
      } else if (n.nodeType === 1) walk(n, dict);
    }
  }
  function toggle() {
    var sheet = document.querySelector(".sheet");
    if (!sheet || sheet.querySelector(".lang")) return;
    var box = document.createElement("div");
    box.className = "lang no-print" + (sheet.querySelector(".back") ? "" : " lang--flow");
    box.setAttribute("role", "group");
    box.setAttribute("aria-label", "Language");
    box.setAttribute("data-no-i18n", "");
    LANGS.forEach(function (l) {
      var b = document.createElement("button");
      b.type = "button";
      b.textContent = l.toUpperCase();
      b.setAttribute("lang", l);
      if (l === lang) { b.className = "is-on"; b.setAttribute("aria-pressed", "true"); }
      b.addEventListener("click", function () {
        if (l === lang) return;
        try { localStorage.setItem("lang", l); } catch (e) {}
        var url = location.pathname + location.search.replace(/([?&])lang=(en|de|es)&?/, "$1").replace(/[?&]$/, "") + location.hash;
        location.replace(url);
        if (location.hash) location.reload();
      });
      box.appendChild(b);
    });
    sheet.insertBefore(box, sheet.firstChild);
  }

  // Used by script.js for the few texts it sets itself ("Copied", ...).
  window.__t = function (s) { var d = window.__I18N; return (d && d[s]) || s; };
  window.__i18n = function () {
    var dict = window.__I18N;
    if (lang !== "en" && dict) {
      walk(document.body, dict);
      if (dict[norm(document.title)]) document.title = dict[norm(document.title)];
    }
    toggle();
    document.documentElement.className = document.documentElement.className.replace(/\s*i18n-wait/, "");
  };
  // Safety net: never leave the page hidden if something above fails.
  setTimeout(function () { document.documentElement.className = document.documentElement.className.replace(/\s*i18n-wait/, ""); }, 3000);
})();
