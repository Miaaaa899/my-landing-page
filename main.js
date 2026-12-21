/* ==========================================================
   AURUM — Landing page scripts
   1 Config · 2 Header · 3 Mobile menu · 4 Active nav link
   5 Scroll reveal · 6 Counters · 7 Contact form · 8 Footer year
   ========================================================== */

(() => {
  "use strict";

  /* ---------- 1. CONFIG (edit here) ---------- */
  const CONFIG = {
    scrollOffset: 30,          // px scrolled before the header gets its background
    counterDuration: 1800,     // ms for stat counters
    // To receive form submissions, set a URL (e.g. Formspree, your API). Leave "" for demo mode.
    formEndpoint: ""
  };

  const $  = (selector, scope = document) => scope.querySelector(selector);
  const $$ = (selector, scope = document) => [...scope.querySelectorAll(selector)];

  /* ---------- 2. HEADER: add background after scrolling ---------- */
  const header = $("#header");
  const onScroll = () => header.classList.toggle("is-scrolled", window.scrollY > CONFIG.scrollOffset);
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* ---------- 3. MOBILE MENU ---------- */
  const nav = $("#nav");
  const toggle = $("#menuToggle");

  const setMenu = (open) => {
    nav.classList.toggle("is-open", open);
    toggle.setAttribute("aria-expanded", String(open));
    document.body.style.overflow = open ? "hidden" : "";
  };

  toggle.addEventListener("click", () => setMenu(!nav.classList.contains("is-open")));
  $$("a", nav).forEach((link) => link.addEventListener("click", () => setMenu(false)));
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") setMenu(false); });
  window.addEventListener("resize", () => { if (window.innerWidth > 860) setMenu(false); });

  /* ---------- 4. ACTIVE NAV LINK ON SCROLL ---------- */
  const sections = $$("main section[id]");
  const links = $$(".nav__link");

  if ("IntersectionObserver" in window) {
    const sectionObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        links.forEach((l) => l.classList.toggle("is-active", l.getAttribute("href") === `#${entry.target.id}`));
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    sections.forEach((s) => sectionObserver.observe(s));
  }

  /* ---------- 5. SCROLL REVEAL ---------- */
  const revealEls = $$(".reveal");

  if ("IntersectionObserver" in window) {
    const revealObserver = new IntersectionObserver((entries, obs) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-visible");
        obs.unobserve(entry.target);
      });
    }, { threshold: 0.12 });

    // Stagger items that sit side by side inside the same grid
    revealEls.forEach((el) => {
      const siblings = el.parentElement ? [...el.parentElement.children].filter((c) => c.classList.contains("reveal")) : [];
      const index = siblings.indexOf(el);
      if (index > 0) el.style.transitionDelay = `${Math.min(index, 5) * 90}ms`;
      revealObserver.observe(el);
    });
  } else {
    revealEls.forEach((el) => el.classList.add("is-visible"));
  }
  // Tell the <head> fail-safe that the reveal logic is running (otherwise it shows all content).
  document.documentElement.classList.add("reveal-ready");

  /* ---------- 6. ANIMATED COUNTERS ---------- */
  const counters = $$("[data-count]");
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const runCounter = (el) => {
    const target = Number(el.dataset.count);
    const suffix = el.dataset.suffix || "";
    if (reduceMotion) { el.textContent = target + suffix; return; }

    const start = performance.now();
    const tick = (now) => {
      const progress = Math.min((now - start) / CONFIG.counterDuration, 1);
      const eased = 1 - Math.pow(1 - progress, 3); // ease-out
      el.textContent = Math.round(target * eased) + suffix;
      if (progress < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };

  if ("IntersectionObserver" in window) {
    // The HTML holds the final numbers (so they show without JavaScript);
    // start the count-up from 0 here when the animation will run.
    if (!reduceMotion) counters.forEach((c) => { c.textContent = "0"; });

    const counterObserver = new IntersectionObserver((entries, obs) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        runCounter(entry.target);
        obs.unobserve(entry.target);
      });
    }, { threshold: 0.6 });
    counters.forEach((c) => counterObserver.observe(c));
  } else {
    counters.forEach(runCounter);
  }

  /* ---------- 7. CONTACT FORM ---------- */
  const form = $("#contactForm");
  const statusEl = $("#formStatus");

  const validators = {
    name:    (v) => (v.trim().length >= 2 ? "" : "Please enter your name."),
    email:   (v) => (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim()) ? "" : "Please enter a valid email."),
    message: (v) => (v.trim().length >= 10 ? "" : "Please tell us a little more (10+ characters).")
  };

  const showError = (field, message) => {
    const el = $(`[data-error-for="${field.name}"]`, form);
    if (el) el.textContent = message;
    field.classList.toggle("is-invalid", Boolean(message));
  };

  const validateField = (field) => {
    const rule = validators[field.name];
    if (!rule) return true;
    const message = rule(field.value);
    showError(field, message);
    return !message;
  };

  $$("input, textarea", form).forEach((field) => {
    field.addEventListener("blur", () => validateField(field));
    field.addEventListener("input", () => { if (field.classList.contains("is-invalid")) validateField(field); });
  });

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    statusEl.textContent = "";

    const fields = $$("input, textarea", form);
    const allValid = fields.map(validateField).every(Boolean);
    if (!allValid) {
      statusEl.textContent = "Please check the highlighted fields.";
      return;
    }

    const button = $("button[type='submit']", form);
    button.disabled = true;
    statusEl.textContent = "Sending…";

    try {
      if (CONFIG.formEndpoint) {
        const response = await fetch(CONFIG.formEndpoint, {
          method: "POST",
          headers: { "Accept": "application/json" },
          body: new FormData(form)
        });
        if (!response.ok) throw new Error("Request failed");
      } else {
        await new Promise((resolve) => setTimeout(resolve, 700)); // demo mode
      }
      form.reset();
      statusEl.textContent = "Thank you — we’ll be in touch within one business day.";
    } catch (error) {
      statusEl.textContent = "Something went wrong. Please try again or email us directly.";
    } finally {
      button.disabled = false;
    }
  });

  /* ---------- 8. FOOTER YEAR ---------- */
  const year = $("#year");
  if (year) year.textContent = new Date().getFullYear();
})();
