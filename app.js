/* ============================================================
   AURORA COFFEE — interactions + scroll-driven WebGL
   ============================================================ */
(function () {
  "use strict";

  var prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------------- loader ---------------- */
  function boot() {
    document.body.classList.add("loaded");
    var loader = document.getElementById("loader");
    if (loader) setTimeout(function () { loader.remove(); }, 1000);
  }
  if (document.readyState === "complete") setTimeout(boot, 250);
  else window.addEventListener("load", function () { setTimeout(boot, 400); });
  setTimeout(boot, 2800); // failsafe

  /* ---------------- nav + progress ---------------- */
  var nav = document.querySelector(".nav");
  var progress = document.querySelector(".scroll-progress i");

  function onScroll() {
    var y = window.scrollY || window.pageYOffset || 0;
    if (nav) nav.classList.toggle("scrolled", y > 24);
    if (progress) {
      var max = document.documentElement.scrollHeight - window.innerHeight;
      progress.style.transform = "scaleX(" + (max > 0 ? Math.min(1, y / max) : 0) + ")";
    }
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* mobile menu */
  var toggle = document.querySelector(".nav-toggle");
  var mobile = document.querySelector(".mobile-menu");
  if (toggle && mobile) {
    toggle.addEventListener("click", function () {
      var open = document.body.classList.toggle("menu-open");
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
      mobile.setAttribute("aria-hidden", open ? "false" : "true");
      document.body.style.overflow = open ? "hidden" : "";
    });
    mobile.querySelectorAll("a").forEach(function (a) {
      a.addEventListener("click", function () {
        document.body.classList.remove("menu-open");
        document.body.style.overflow = "";
        toggle.setAttribute("aria-expanded", "false");
        mobile.setAttribute("aria-hidden", "true");
      });
    });
  }

  /* ---------------- custom cursor ---------------- */
  var finePointer = window.matchMedia("(pointer: fine)").matches;
  if (finePointer) {
    document.body.classList.add("custom-cursor");
    var dot = document.querySelector(".cursor-dot");
    var ring = document.querySelector(".cursor-ring");
    var mx = window.innerWidth / 2, my = window.innerHeight / 2;
    var rx = mx, ry = my;

    window.addEventListener("mousemove", function (e) { mx = e.clientX; my = e.clientY; }, { passive: true });

    (function cursorLoop() {
      rx += (mx - rx) * 0.16;
      ry += (my - ry) * 0.16;
      if (dot) dot.style.transform = "translate(" + mx + "px," + my + "px)";
      if (ring) ring.style.transform = "translate(" + rx + "px," + ry + "px)";
      requestAnimationFrame(cursorLoop);
    })();

    document.querySelectorAll("a, button, .menu-card, .plan, .store, .space-img").forEach(function (el) {
      el.addEventListener("mouseenter", function () { document.body.classList.add("cursor-hover"); });
      el.addEventListener("mouseleave", function () { document.body.classList.remove("cursor-hover"); });
    });
  }

  /* ---------------- reveal ---------------- */
  var revealEls = document.querySelectorAll("[data-reveal]");
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -8% 0px" });
    revealEls.forEach(function (el) { io.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add("in"); });
  }

  /* ---------------- count up ---------------- */
  var counters = document.querySelectorAll("[data-count]");
  function runCount(el) {
    var target = parseFloat(el.getAttribute("data-count"));
    var raw = el.getAttribute("data-count");
    var decimals = raw.indexOf(".") > -1 ? raw.split(".")[1].length : 0;
    var start = performance.now();
    var dur = 1700;
    function tick(now) {
      var p = Math.min(1, (now - start) / dur);
      var eased = 1 - Math.pow(1 - p, 3);
      el.textContent = (target * eased).toFixed(decimals);
      if (p < 1) requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }
  if ("IntersectionObserver" in window) {
    var cio = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { runCount(en.target); cio.unobserve(en.target); }
      });
    }, { threshold: 0.6 });
    counters.forEach(function (c) { cio.observe(c); });
  }

  /* ---------------- story steps ---------------- */
  var steps = Array.prototype.slice.call(document.querySelectorAll(".step"));
  if (steps.length) {
    var svImgs = Array.prototype.slice.call(document.querySelectorAll(".sv-img"));
    var svIndex = document.querySelector(".sv-index");
    var svCaption = document.querySelector(".sv-caption");
    var ring = document.querySelector(".ring");
    var captions = ["01 — Sourcing", "02 — Roasting", "03 — Brewing"];

    var setStep = function (i) {
      steps.forEach(function (s, k) { s.classList.toggle("active", k === i); });
      svImgs.forEach(function (im, k) { im.classList.toggle("active", k === i); });
      if (svIndex) svIndex.textContent = String(i + 1).padStart(2, "0");
      if (svCaption) svCaption.textContent = captions[i] || "";
      if (ring) ring.style.setProperty("--p", ((i + 1) / steps.length * 100).toFixed(1));
    };
    setStep(0);

    var syncStep = function () {
      var mid = window.innerHeight * 0.46;
      var current = 0;
      steps.forEach(function (s, i) {
        if (s.getBoundingClientRect().top < mid) current = i;
      });
      setStep(current);
    };
    window.addEventListener("scroll", syncStep, { passive: true });
    window.addEventListener("resize", syncStep);
    syncStep();
  }

  /* ---------------- menu filter ---------------- */
  var tabs = Array.prototype.slice.call(document.querySelectorAll(".tab"));
  var cards = Array.prototype.slice.call(document.querySelectorAll(".menu-card"));
  var menuCount = document.getElementById("menuCount");

  if (tabs.length) {
    tabs.forEach(function (tab) {
      tab.addEventListener("click", function () {
        if (tab.classList.contains("active")) return;
        tabs.forEach(function (t) {
          t.classList.remove("active");
          t.setAttribute("aria-selected", "false");
        });
        tab.classList.add("active");
        tab.setAttribute("aria-selected", "true");
        var cat = tab.getAttribute("data-cat");

        var visibleCount = 0;
        cards.forEach(function (card) {
          var show = cat === "all" || card.getAttribute("data-cat") === cat;
          if (show) {
            visibleCount++;
            card.hidden = false;
            if (!prefersReduced) {
              card.animate(
                [{ transform: "translateY(16px) scale(.985)" }, { transform: "none" }],
                { duration: 540, easing: "cubic-bezier(.16,1,.3,1)" }
              );
            }
          } else {
            card.hidden = true;
          }
        });
        if (menuCount) menuCount.textContent = String(visibleCount);
      });
    });
  }

  /* ---------------- billing toggle ---------------- */
  var billBtns = Array.prototype.slice.call(document.querySelectorAll(".bill-btn"));
  var priceEls = Array.prototype.slice.call(document.querySelectorAll("[data-monthly]"));
  if (billBtns.length) {
    billBtns.forEach(function (btn) {
      btn.addEventListener("click", function () {
        billBtns.forEach(function (b) { b.classList.remove("active"); });
        btn.classList.add("active");
        var annual = btn.getAttribute("data-billing") === "annual";
        priceEls.forEach(function (el) {
          var v = Number(annual ? el.getAttribute("data-yearly") : el.getAttribute("data-monthly"));
          el.textContent = "₩" + v.toLocaleString("ko-KR");
        });
        document.querySelectorAll(".bill-note").forEach(function (n) {
          n.textContent = annual ? "연간 일시불 · 20% 할인 적용" : "매월 자동 결제";
        });
      });
    });
  }

  /* ---------------- tilt cards ---------------- */
  if (!prefersReduced && window.matchMedia("(hover: hover)").matches) {
    document.querySelectorAll("[data-tilt]").forEach(function (card) {
      var raf;
      card.addEventListener("mousemove", function (e) {
        var r = card.getBoundingClientRect();
        var px = (e.clientX - r.left) / r.width - 0.5;
        var py = (e.clientY - r.top) / r.height - 0.5;
        cancelAnimationFrame(raf);
        raf = requestAnimationFrame(function () {
          card.style.transform =
            "perspective(900px) rotateX(" + (-py * 4.5).toFixed(2) + "deg) rotateY(" +
            (px * 6.5).toFixed(2) + "deg) translateY(-4px)";
        });
      });
      card.addEventListener("mouseleave", function () { card.style.transform = ""; });
    });
  }

})();

/* ---------------- PWA (offline) ---------------- */
(function () {
  if (!("serviceWorker" in navigator)) return;
  var secure = location.protocol === "https:" ||
    location.hostname === "localhost" || location.hostname === "127.0.0.1";
  if (!secure) return;

  window.addEventListener("load", function () {
    navigator.serviceWorker.register("sw.js").then(function (reg) {
      // 새 버전이 준비되면 다음 방문에서 자동 적용
      reg.addEventListener("updatefound", function () {
        var sw = reg.installing;
        if (!sw) return;
        sw.addEventListener("statechange", function () {
          if (sw.state === "installed" && navigator.serviceWorker.controller) {
            sw.postMessage("SKIP_WAITING");
          }
        });
      });
    }).catch(function () {});
  });
})();

