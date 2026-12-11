
(function () {
  "use strict";

  /* ---------- 1. Helpers ---------- */
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  // localStorage can throw (private mode, blocked data) so wrap it.
  const store = {
    get(key) { try { return localStorage.getItem(key); } catch (e) { return null; } },
    set(key, val) { try { localStorage.setItem(key, val); } catch (e) { /* ignore */ } }
  };

  // Escape text before putting it into innerHTML (prevents injection).
  function esc(str) {
    return String(str).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }

  /* ---------- 2. Mobile menu ---------- */
  const toggle = $(".menu-toggle");
  const nav = $("#main-nav");
  if (toggle && nav) {
    toggle.addEventListener("click", () => {
      const open = nav.classList.toggle("open");
      toggle.setAttribute("aria-expanded", String(open));
    });
    // Escape closes the menu and returns focus to the button
    document.addEventListener("keydown", e => {
      if (e.key === "Escape" && nav.classList.contains("open")) {
        nav.classList.remove("open");
        toggle.setAttribute("aria-expanded", "false");
        toggle.focus();
      }
    });
  }

  /* ---------- 3. Theme + text size ---------- */
  const root = document.documentElement;
  const themeBtn = $("#theme-toggle");
  function applyTheme(t) {
    root.setAttribute("data-theme", t);
    if (themeBtn) {
      themeBtn.setAttribute("aria-pressed", String(t === "dark"));
      themeBtn.textContent = t === "dark" ? "Light" : "Dark";
    }
  }
  const savedTheme = store.get("hv-theme") ||
    (window.matchMedia && matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
  applyTheme(savedTheme);
  if (themeBtn) themeBtn.addEventListener("click", () => {
    const next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
    applyTheme(next); store.set("hv-theme", next);
  });

  let size = parseInt(store.get("hv-size") || "100", 10);
  function applySize() { root.style.setProperty("--fs", size + "%"); store.set("hv-size", size); }
  applySize();
  const bigger = $("#text-bigger"), smaller = $("#text-smaller");
  if (bigger) bigger.addEventListener("click", () => { size = Math.min(size + 10, 150); applySize(); });
  if (smaller) smaller.addEventListener("click", () => { size = Math.max(size - 10, 80); applySize(); });

  /* ---------- 4. Course finder ---------- */
  const courses = [
    { name: "Bachelor of Information Technology", level: "Undergraduate", area: "Technology", years: 3, fee: 31500, intro: "Web development, networking, databases and cyber security.", start: "Feb, Jul" },
    { name: "Bachelor of Business", level: "Undergraduate", area: "Business", years: 3, fee: 29800, intro: "Marketing, management and finance with an industry placement.", start: "Feb, Jul" },
    { name: "Bachelor of Nursing", level: "Undergraduate", area: "Health", years: 3, fee: 33200, intro: "Clinical placements in partner hospitals from first year.", start: "Feb" },
    { name: "Bachelor of Design", level: "Undergraduate", area: "Creative Arts", years: 3, fee: 30400, intro: "Graphic, UX and motion design in our studio spaces.", start: "Feb, Jul" },
    { name: "Bachelor of Education (Primary)", level: "Undergraduate", area: "Education", years: 4, fee: 28900, intro: "Classroom practice and curriculum design for primary schools.", start: "Feb" },
    { name: "Master of Data Science", level: "Postgraduate", area: "Technology", years: 2, fee: 38700, intro: "Machine learning, statistics and data engineering.", start: "Feb, Jul" },
    { name: "Master of Business Administration", level: "Postgraduate", area: "Business", years: 2, fee: 41200, intro: "Leadership and strategy for working professionals.", start: "Mar, Aug" },
    { name: "Master of Public Health", level: "Postgraduate", area: "Health", years: 2, fee: 36500, intro: "Epidemiology, health policy and community programs.", start: "Feb, Jul" },
    { name: "Diploma of Digital Media", level: "Diploma", area: "Creative Arts", years: 1, fee: 15800, intro: "Video, audio and web content production, a pathway to the Bachelor of Design.", start: "Feb, May, Jul" },
    { name: "Diploma of Business", level: "Diploma", area: "Business", years: 1, fee: 14900, intro: "A one-year pathway into the Bachelor of Business.", start: "Feb, May, Jul" }
  ];
  const courseList = $("#course-list");
  if (courseList) {
    const q = $("#course-search"), lvl = $("#course-level"), area = $("#course-area");
    const count = $("#course-count");
    const money = new Intl.NumberFormat("en-AU", { style: "currency", currency: "AUD", maximumFractionDigits: 0 });

    function renderCourses() {
      const term = q.value.trim().toLowerCase();
      const hits = courses.filter(c =>
        (!term || (c.name + " " + c.intro).toLowerCase().includes(term)) &&
        (lvl.value === "all" || c.level === lvl.value) &&
        (area.value === "all" || c.area === area.value));
      courseList.innerHTML = hits.map(c => `
        <li class="card">
          <span class="tag">${esc(c.level)}</span><span class="tag">${esc(c.area)}</span>
          <h3>${esc(c.name)}</h3>
          <p>${esc(c.intro)}</p>
          <p><strong>${c.years} year${c.years > 1 ? "s" : ""}</strong> full-time &middot; ${money.format(c.fee)} per year &middot; Intakes: ${esc(c.start)}</p>
          <a class="btn dark" href="contact.html?topic=admissions&amp;course=${encodeURIComponent(c.name)}">Enquire about this course<span class="visually-hidden">: ${esc(c.name)}</span></a>
        </li>`).join("");
      // aria-live region announces the new result count to screen readers
      count.textContent = hits.length === 0
        ? "No courses match your search."
        : `Showing ${hits.length} of ${courses.length} courses`;
    }
    [q, lvl, area].forEach(el => el.addEventListener("input", renderCourses));
    $("#course-reset").addEventListener("click", () => { q.value = ""; lvl.value = "all"; area.value = "all"; renderCourses(); q.focus(); });
    renderCourses();
  }

  /* ---------- 5. Events filter ---------- */
  const eventList = $("#event-list");
  if (eventList) {
    const buttons = $$("[data-filter]");
    const status = $("#event-count");
    function filterEvents(type) {
      let shown = 0;
      $$("li[data-type]", eventList).forEach(li => {
        const show = type === "all" || li.dataset.type === type;
        li.hidden = !show;
        if (show) shown++;
      });
      buttons.forEach(b => b.setAttribute("aria-pressed", String(b.dataset.filter === type)));
      status.textContent = `Showing ${shown} event${shown === 1 ? "" : "s"}`;
    }
    buttons.forEach(b => b.addEventListener("click", () => filterEvents(b.dataset.filter)));
    filterEvents("all");
  }

  /* ---------- 6. FAQ search ---------- */
  const faqBox = $("#faq-search");
  if (faqBox) {
    const items = $$("#faq-list details");
    const faqCount = $("#faq-count");
    faqBox.addEventListener("input", () => {
      const term = faqBox.value.trim().toLowerCase();
      let shown = 0;
      items.forEach(d => {
        const match = !term || d.textContent.toLowerCase().includes(term);
        d.hidden = !match;
        if (match) shown++;
      });
      faqCount.textContent = shown ? `${shown} question${shown === 1 ? "" : "s"} found` : "No questions match your search.";
    });
  }

  /* ---------- 7. Checklist (progress saved in the browser) ---------- */
  const checks = $$(".checklist input[type=checkbox]");
  if (checks.length) {
    const bar = $("#check-progress"), label = $("#check-label");
    let saved = {};
    try { saved = JSON.parse(store.get("hv-checklist") || "{}"); } catch (e) { saved = {}; }
    function update() {
      const done = checks.filter(c => c.checked).length;
      bar.value = done; bar.max = checks.length;
      label.textContent = `${done} of ${checks.length} tasks complete`;
    }
    checks.forEach(c => {
      c.checked = !!saved[c.id];
      c.addEventListener("change", () => {
        saved[c.id] = c.checked; store.set("hv-checklist", JSON.stringify(saved)); update();
      });
    });
    update();
  }

  /* ---------- 8. Contact form with validation ---------- */
  const form = $("#contact-form");
  if (form) {
    // Pre-fill topic/course when arriving from the course finder
    const params = new URLSearchParams(location.search);
    if (params.get("topic")) { const t = $("#topic"); if ([...t.options].some(o => o.value === params.get("topic"))) t.value = params.get("topic"); }
    if (params.get("course")) { $("#message").value = "I would like more information about: " + params.get("course") + "."; }

    const rules = {
      name: v => v.trim().length >= 2 || "Please enter your full name (at least 2 characters).",
      email: v => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()) || "Please enter a valid email address, for example name@example.com.",
      phone: v => v.trim() === "" || /^[0-9 +()-]{8,16}$/.test(v.trim()) || "Phone numbers can use digits, spaces, +, - and brackets (8 to 16 characters).",
      topic: v => v !== "" || "Please choose a topic.",
      message: v => v.trim().length >= 15 || "Please write at least 15 characters so we can help you."
    };
    function check(field) {
      const result = rules[field.name](field.value);
      const err = $("#" + field.id + "-error");
      const ok = result === true;
      field.setAttribute("aria-invalid", String(!ok));
      err.textContent = ok ? "" : result;
      return ok;
    }
    const fields = Object.keys(rules).map(n => form.elements[n]);
    fields.forEach(f => f.addEventListener("blur", () => check(f)));
    // After a first error, re-validate while typing so the message clears
    fields.forEach(f => f.addEventListener("input", () => { if (f.getAttribute("aria-invalid") === "true") check(f); }));

    const counter = $("#msg-count");
    $("#message").addEventListener("input", e => { counter.textContent = e.target.value.length + " / 500 characters"; });

    form.addEventListener("submit", e => {
      e.preventDefault();
      const status = $("#form-status");
      const results = fields.map(check);
      const firstBad = fields.find((f, i) => !results[i]);
      if (firstBad) {
        status.className = "form-status bad";
        status.textContent = "Please fix the highlighted fields and try again.";
        firstBad.focus();
        return;
      }
      // Static site: no server, so we show a confirmation instead of sending.
      status.className = "form-status ok";
      status.textContent = `Thank you, ${form.elements.name.value.trim()}. Your enquiry has been recorded (demo only: nothing is sent from a static site).`;
      status.setAttribute("tabindex", "-1"); status.focus();
      form.reset(); counter.textContent = "0 / 500 characters";
      fields.forEach(f => f.setAttribute("aria-invalid", "false"));
    });
  }
})();
