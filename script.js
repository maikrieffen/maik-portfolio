// Copy email, show-more bullets, print, year.
(function () {
  var EMAIL = "maikrieffenstahl@gmail.com";
  document.querySelectorAll("[data-copy-email]").forEach(function (btn) {
    var label = btn.querySelector(".t") || btn;
    var original = label.textContent;
    btn.addEventListener("click", function () {
      var done = function () {
        label.textContent = window.__t ? __t("Copied") : "Copied";
        setTimeout(function () { label.textContent = original; }, 2000);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(EMAIL).then(done, function () { window.location.href = "mailto:" + EMAIL; });
      } else {
        window.location.href = "mailto:" + EMAIL;
      }
    });
  });
  document.querySelectorAll("[data-more-toggle]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var entry = btn.closest(".entry");
      entry.classList.toggle("open");
      btn.setAttribute("aria-expanded", entry.classList.contains("open") ? "true" : "false");
    });
  });
  document.querySelectorAll("[data-print]").forEach(function (btn) {
    btn.addEventListener("click", function () { window.print(); });
  });
  document.querySelectorAll("[data-year]").forEach(function (el) { el.textContent = new Date().getFullYear(); });

  // How I operate: a swipeable deck on every screen. The card in front is sharp, the ones
  // behind sit smaller and blurred, so there is only ever one card to read. Arrows on desktop.
  (function () {
  var track = document.querySelector("[data-deck]");
  if (!track) return;
  var dots = document.querySelector("[data-deck-dots]");
  var cards = Array.prototype.slice.call(track.children);
  var prev = document.querySelector("[data-deck-prev]");
  var next = document.querySelector("[data-deck-next]");
  var buttons = [];
  var frame = 0;
  var active = 0;

  // Distance of a card's centre from the track's centre, in card widths. Measured on the outer
  // slot, which never moves, so the effects on the inner card do not feed back into it.
  function offset(card) {
    var t = track.getBoundingClientRect(), c = card.getBoundingClientRect();
    return (c.left + c.width / 2 - t.left - t.width / 2) / c.width;
  }

  function centreOn(card) {
    track.scrollBy({ left: offset(card) * card.offsetWidth, behavior: "smooth" });
  }

  function buildDots() {
    if (!dots || buttons.length) return;
    cards.forEach(function (card, i) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "deck__dot";
      b.setAttribute("aria-label", "Show " + (i + 1) + " of " + cards.length);
      b.addEventListener("click", function () { centreOn(card); });
      dots.appendChild(b);
      buttons.push(b);
    });
  }

  function paint() {
    frame = 0;
    var closest = Infinity;
    cards.forEach(function (card, i) {
      var away = offset(card);
      var far = Math.min(Math.abs(away), 2.2);
      if (far < closest) { closest = far; active = i; }
      // Only the inner card moves: transforming the snap target itself makes the browser
      // snap to the shifted position and pull every scroll back.
      var face = card.firstElementChild.style;
      face.transform = "translateX(" + (-away * 14).toFixed(2) + "%) scale(" + (1 - far * 0.09).toFixed(3) + ")";
      face.filter = "blur(" + (far * 2.6).toFixed(2) + "px)";
      face.opacity = Math.max(0.3, 1 - far * 0.4).toFixed(3);
      card.style.zIndex = String(20 - Math.round(far * 10));
    });
    buttons.forEach(function (b, i) { b.classList.toggle("is-on", i === active); });
    if (prev) prev.disabled = active === 0;
    if (next) next.disabled = active === cards.length - 1;
  }

  function onScroll() { if (!frame) frame = requestAnimationFrame(paint); }

  if (prev) prev.addEventListener("click", function () { centreOn(cards[Math.max(active - 1, 0)]); });
  if (next) next.addEventListener("click", function () { centreOn(cards[Math.min(active + 1, cards.length - 1)]); });
  track.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", paint);
  buildDots();
  paint();
  })();

  // How I work: the steps as an index. On desktop the title you point at shows its
  // body next to the list. Below 1024px the same rows open and close on tap, one at a time.
  (function () {
  var list = document.querySelector("[data-plist]");
  if (!list) return;
  var items = Array.prototype.slice.call(list.querySelectorAll(".p"));
  var wide = window.matchMedia("(min-width:1024px)");

  function show(item) {
    items.forEach(function (p) {
      var on = p === item;
      p.classList.toggle("is-on", on);
      p.querySelector(".p__row").setAttribute("aria-expanded", on ? "true" : "false");
    });
  }

  items.forEach(function (item) {
    var row = item.querySelector(".p__row");
    row.addEventListener("click", function () {
      show(!wide.matches && item.classList.contains("is-on") ? null : item);
    });
    row.addEventListener("mouseenter", function () { if (wide.matches) { show(item); } });
    row.addEventListener("focus", function () { if (wide.matches) { show(item); } });
  });

  function reset() { show(wide.matches ? items[0] : null); }
  if (wide.addEventListener) { wide.addEventListener("change", reset); } else if (wide.addListener) { wide.addListener(reset); }
  reset();
  })();

  // Case study chapters: mark the chapter in view in the contents list, and on narrow screens
  // fold the list after a chapter is picked so it does not sit between the reader and the text.
  (function () {
    var toc = document.querySelector(".toc");
    if (!toc || !("IntersectionObserver" in window)) return;
    var links = Array.prototype.slice.call(toc.querySelectorAll("a[href^='#']"));
    var chapters = links.map(function (a) { return document.getElementById(a.getAttribute("href").slice(1)); }).filter(Boolean);
    var narrow = window.matchMedia("(max-width:1023px)");
    function mark(id) {
      links.forEach(function (a) { a.classList.toggle("is-on", a.getAttribute("href") === "#" + id); });
    }
    var seen = {};
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { seen[e.target.id] = e.isIntersecting; });
      var first = chapters.filter(function (c) { return seen[c.id]; })[0];
      if (first) mark(first.id);
    }, { rootMargin: "-20% 0px -65% 0px", threshold: 0 });
    chapters.forEach(function (c) { io.observe(c); });
    links.forEach(function (a) {
      a.addEventListener("click", function () { if (narrow.matches) toc.removeAttribute("open"); });
    });
    function fold() { if (narrow.matches) toc.removeAttribute("open"); else toc.setAttribute("open", ""); }
    if (narrow.addEventListener) { narrow.addEventListener("change", fold); } else if (narrow.addListener) { narrow.addListener(fold); }
    fold();
  })();
  // Case study chapters on phones: each chapter folds to its label and title, tap to open one
  // at a time, like the How I work list. Desktop and tablet keep the open chapters and contents.
  (function () {
    var body = document.querySelector(".cs__body[data-fold]");
    if (!body) return;
    var grid = body.closest(".cs__grid");
    var phone = window.matchMedia("(max-width:767px)");
    var chapters = Array.prototype.slice.call(body.querySelectorAll(".ch"));
    chapters.forEach(function (ch) {
      var h2 = ch.querySelector("h2");
      var wrap = document.createElement("div");
      var inner = document.createElement("div");
      wrap.className = "ch__body";
      wrap.id = ch.id + "-body";
      while (h2.nextSibling) inner.appendChild(h2.nextSibling);
      wrap.appendChild(inner);
      ch.appendChild(wrap);
      ch._title = h2.textContent;
      ch._h2 = h2;
    });
    // The chapter that closes does so instantly and the page scrolls by the height it lost,
    // so the tapped title stays under the finger instead of sliding out of view.
    function show(ch) {
      var before = ch ? ch.getBoundingClientRect().top : 0;
      chapters.forEach(function (c) {
        var on = c === ch;
        if (!on && c.classList.contains("is-on") && ch) c.classList.add("no-anim");
        c.classList.toggle("is-on", on);
        var btn = c._h2.querySelector("button");
        if (btn) btn.setAttribute("aria-expanded", on ? "true" : "false");
      });
      if (ch) {
        window.scrollBy(0, ch.getBoundingClientRect().top - before);
        requestAnimationFrame(function () {
          chapters.forEach(function (c) { c.classList.remove("no-anim"); });
        });
      }
    }
    function apply() {
      var on = phone.matches;
      body.classList.toggle("fold", on);
      if (grid) grid.classList.toggle("has-fold", on);
      chapters.forEach(function (ch) {
        if (on) {
          ch._h2.innerHTML = "";
          var btn = document.createElement("button");
          btn.type = "button";
          btn.className = "ch__btn";
          btn.setAttribute("aria-controls", ch.id + "-body");
          btn.innerHTML = '<span></span><span class="ch__mark" aria-hidden="true"></span>';
          btn.firstChild.textContent = ch._title;
          btn.addEventListener("click", function () { show(ch.classList.contains("is-on") ? null : ch); });
          ch._h2.appendChild(btn);
        } else {
          ch._h2.textContent = ch._title;
          ch.classList.remove("is-on");
        }
      });
      if (on) {
        var hit = location.hash && document.getElementById(location.hash.slice(1));
        show(chapters.indexOf(hit) > -1 ? hit : null);
      }
    }
    if (phone.addEventListener) { phone.addEventListener("change", apply); } else if (phone.addListener) { phone.addListener(apply); }
    apply();
  })();
  // Raptive Figma links: stored encrypted in the page (lock-links.mjs at the project root).
  // The password derives the key in the browser; once it works, the buttons become real links
  // for the rest of the visit. Without the password the URLs never appear in the page.
  (function () {
    var box = document.querySelector("[data-locked]");
    var gate = document.getElementById("gate");
    if (!box || !gate || !window.crypto || !crypto.subtle) return;
    var buttons = Array.prototype.slice.call(box.querySelectorAll("[data-lock]"));
    var form = gate.querySelector("[data-gate-form]");
    var input = gate.querySelector("[data-gate-input]");
    var error = gate.querySelector("[data-gate-error]");
    var pending = null;

    function bytes(b64) {
      var s = atob(b64), out = new Uint8Array(s.length);
      for (var i = 0; i < s.length; i++) out[i] = s.charCodeAt(i);
      return out;
    }

    function unlock(password) {
      var enc = new TextEncoder();
      return crypto.subtle.importKey("raw", enc.encode(password), "PBKDF2", false, ["deriveKey"]).then(function (base) {
        return crypto.subtle.deriveKey(
          { name: "PBKDF2", salt: bytes(box.getAttribute("data-salt")), iterations: +box.getAttribute("data-iter"), hash: "SHA-256" },
          base, { name: "AES-GCM", length: 256 }, false, ["decrypt"]);
      }).then(function (key) {
        return Promise.all(buttons.map(function (btn) {
          var parts = btn.getAttribute("data-cipher").split(".");
          return crypto.subtle.decrypt({ name: "AES-GCM", iv: bytes(parts[0]) }, key, bytes(parts[1]))
            .then(function (plain) { return new TextDecoder().decode(plain); });
        }));
      });
    }

    function reveal(urls) {
      buttons.forEach(function (btn, i) {
        var a = document.createElement("a");
        a.href = urls[i];
        a.target = "_blank";
        a.rel = "noopener";
        a.className = "art__link";
        a.innerHTML = btn.innerHTML;
        btn.parentNode.replaceChild(a, btn);
        a.nextElementSibling.textContent = window.__t ? __t("Figma, view only") : "Figma, view only";
        if (btn === pending) window.open(urls[i], "_blank", "noopener");
      });
    }

    function remembered() { try { return sessionStorage.getItem("raptive-links"); } catch (e) { return null; } }

    buttons.forEach(function (btn) {
      btn.addEventListener("click", function () {
        pending = btn;
        error.hidden = true;
        input.value = "";
        gate.showModal();
        input.focus();
      });
    });
    gate.querySelector("[data-gate-cancel]").addEventListener("click", function () { gate.close(); });
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var password = input.value;
      unlock(password).then(function (urls) {
        try { sessionStorage.setItem("raptive-links", password); } catch (err) {}
        gate.close();
        reveal(urls);
      }, function () {
        error.hidden = false;
        input.select();
      });
    });

    var saved = remembered();
    if (saved) unlock(saved).then(reveal, function () {});
  })();
})();
