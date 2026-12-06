/* Assam Bangiya Saraswat Math - Client Interactions & Utilities */
document.addEventListener("DOMContentLoaded", () => {
  const pathPrefix = document.body.getAttribute("data-root-prefix") || "./";

  // Toast helper
  let toastEl = document.getElementById("absToast");
  if (!toastEl) {
    toastEl = document.createElement("div");
    toastEl.id = "absToast";
    toastEl.className = "toast-banner";
    toastEl.setAttribute("role", "status");
    toastEl.setAttribute("aria-live", "polite");
    document.body.appendChild(toastEl);
  }
  let toastTimer = null;
  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove("show"), 2600);
  }

  // 1. Web Audio API: Bronze Temple Bell + Optional Tanpura Shruti Drone
  let audioCtx = null;
  let droneNodes = null;
  let isDroneActive = false;

  function ensureAudioContext() {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    if (!audioCtx) audioCtx = new AudioCtx();
    if (audioCtx.state === "suspended") audioCtx.resume();
    return audioCtx;
  }

  function playTempleBell() {
    const ctx = ensureAudioContext();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const partials = [
        { f: 293.66, g: 0.32, d: 3.4 },
        { f: 587.33, g: 0.2, d: 2.7 },
        { f: 880.0, g: 0.12, d: 1.9 },
        { f: 1174.66, g: 0.06, d: 1.3 },
        { f: 1760.0, g: 0.03, d: 0.8 }
      ];
      partials.forEach((p) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(p.f, now);
        osc.detune.setValueAtTime((Math.random() - 0.5) * 6, now);
        gain.gain.setValueAtTime(p.g, now);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + p.d);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + p.d);
      });
    } catch (_) {}
  }

  function toggleShrutiDrone(pitchHz = 146.83) {
    const ctx = ensureAudioContext();
    if (!ctx) {
      showToast("Audio playback is not supported in this browser.");
      return;
    }

    if (isDroneActive && droneNodes) {
      const now = ctx.currentTime;
      droneNodes.master.gain.exponentialRampToValueAtTime(0.0001, now + 0.45);
      const oldNodes = droneNodes;
      setTimeout(() => {
        oldNodes.oscs.forEach((o) => {
          try { o.stop(); } catch (_) {}
        });
      }, 500);
      droneNodes = null;
      isDroneActive = false;
      updateDroneUI(false);
      return;
    }

    const master = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 680;
    master.gain.setValueAtTime(0.001, ctx.currentTime);
    master.gain.exponentialRampToValueAtTime(0.08, ctx.currentTime + 0.8);
    filter.connect(master);
    master.connect(ctx.destination);

    // Sa - Pa - Sa - Sa(low) tanpura interval ratios
    const ratios = [1, 1.498, 2, 0.5];
    const oscs = ratios.map((r, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = idx === 3 ? "triangle" : "sawtooth";
      osc.frequency.value = pitchHz * r;
      osc.detune.value = (idx - 1.5) * 2.5;
      g.gain.value = idx === 1 ? 0.22 : 0.28;
      osc.connect(g);
      g.connect(filter);
      osc.start();
      return osc;
    });

    droneNodes = { master, oscs };
    isDroneActive = true;
    updateDroneUI(true);
  }

  function updateDroneUI(active) {
    document.querySelectorAll("[data-shruti-toggle]").forEach((btn) => {
      btn.setAttribute("aria-pressed", String(active));
      const label = btn.querySelector("[data-shruti-label]");
      if (label) label.textContent = active ? "Pause Tanpura Drone" : "Play Tanpura Drone";
    });
    document.querySelectorAll("[data-eq-meter]").forEach((el) => {
      el.classList.toggle("eq-playing", active);
    });
  }

  document.querySelectorAll(".sound-bell-toggle").forEach((btn) => {
    btn.addEventListener("click", () => {
      playTempleBell();
      btn.classList.add("neu-card-recessed");
      setTimeout(() => btn.classList.remove("neu-card-recessed"), 320);
    });
  });

  document.querySelectorAll("[data-shruti-toggle]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const pitchSelect = document.getElementById("shrutiPitchSelect");
      const hz = pitchSelect ? parseFloat(pitchSelect.value) || 146.83 : 146.83;
      toggleShrutiDrone(hz);
    });
  });

  const pitchSelect = document.getElementById("shrutiPitchSelect");
  if (pitchSelect) {
    pitchSelect.addEventListener("change", () => {
      if (isDroneActive) {
        toggleShrutiDrone();
        setTimeout(() => toggleShrutiDrone(parseFloat(pitchSelect.value) || 146.83), 520);
      }
    });
  }

  // 2. Live Kokilamukh IST Clock & Daily Schedule Status (useful for overseas visitors)
  function updateAshramClock() {
    const clockNodes = document.querySelectorAll("[data-ist-clock]");
    const statusNodes = document.querySelectorAll("[data-ashram-status]");
    if (clockNodes.length === 0 && statusNodes.length === 0) return;

    const now = new Date();
    const istTime = new Intl.DateTimeFormat("en-IN", {
      timeZone: "Asia/Kolkata",
      hour: "2-digit",
      minute: "2-digit",
      hour12: true
    }).format(now);

    const istHour = parseInt(
      new Intl.DateTimeFormat("en-GB", {
        timeZone: "Asia/Kolkata",
        hour: "2-digit",
        hour12: false
      }).format(now),
      10
    );

    let statusText = "Morning Sadhana & Temple Darshan";
    if (istHour >= 9 && istHour < 18) statusText = "Ashram Office Open (9 AM – 6 PM IST)";
    else if (istHour >= 18 && istHour < 20) statusText = "Evening Arati & Sankirtan";
    else if (istHour >= 20 || istHour < 5) statusText = "Ashram Rest Hours";

    clockNodes.forEach((n) => {
      n.textContent = `${istTime} IST`;
    });
    statusNodes.forEach((n) => {
      n.textContent = statusText;
    });
  }
  updateAshramClock();
  setInterval(updateAshramClock, 30000);

  // 3. Language / Script Switcher (EN / BN / HI) for header & key labels
  const i18nDict = {
    en: {
      nav_home: "Home",
      nav_lineage: "Swami Nigamananda",
      nav_services: "Ashrams & Seva",
      nav_media: "Books & Aryadarpan",
      nav_contact: "Reach Us",
      nav_donate: "e-Donations",
      hero_badge: "Jayguru • Shanti Ashram • Estd. 1912",
      hero_subtitle: "Kokilamukh, Jorhat, Assam",
      hero_motto: "Shiva Jnane Jiva Seva"
    },
    bn: {
      nav_home: "নীড়পাতা",
      nav_lineage: "স্বামী নিগমানন্দ",
      nav_services: "আশ্রম ও সেবা",
      nav_media: "গ্রন্থ ও আর্যদর্পণ",
      nav_contact: "যোগাযোগ",
      nav_donate: "ই-দান",
      hero_badge: "জয়গুরু • শান্তি আশ্রম • স্থাপিত ১৯১২",
      hero_subtitle: "কোকিলামুখ, যোরহাট, অসম",
      hero_motto: "শিবজ্ঞানে জীবসেবা"
    },
    hi: {
      nav_home: "मुख्य पृष्ठ",
      nav_lineage: "स्वामी निगमानंद",
      nav_services: "आश्रम एवं सेवा",
      nav_media: "पुस्तकें व आर्यदर्पण",
      nav_contact: "संपर्क",
      nav_donate: "ई-दान",
      hero_badge: "जयगुरु • शांति आश्रम • स्थापित 1912",
      hero_subtitle: "कोकिलामुख, जोरहाट, असम",
      hero_motto: "शिवज्ञाने जीवसेवा"
    }
  };

  function applyLanguage(lang) {
    const pack = i18nDict[lang] || i18nDict.en;
    document.querySelectorAll("[data-i18n]").forEach((el) => {
      const key = el.getAttribute("data-i18n");
      if (pack[key]) el.textContent = pack[key];
    });
    document.querySelectorAll("[data-lang-btn]").forEach((btn) => {
      btn.classList.toggle("active", btn.getAttribute("data-lang-btn") === lang);
    });
    try { localStorage.setItem("absmath_lang", lang); } catch (_) {}
  }

  let savedLang = "en";
  try { savedLang = localStorage.getItem("absmath_lang") || "en"; } catch (_) {}
  applyLanguage(savedLang);

  document.querySelectorAll("[data-lang-btn]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const lang = btn.getAttribute("data-lang-btn");
      applyLanguage(lang);
      showToast(lang === "bn" ? "বাংলা লেবেল সক্রিয়" : lang === "hi" ? "हिन्दी लेबल सक्रिय" : "English labels active");
    });
  });

  // 4. Copy-to-Clipboard
  document.querySelectorAll("[data-copy-target]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const targetElem = document.querySelector(btn.getAttribute("data-copy-target"));
      const text = targetElem ? (targetElem.innerText || targetElem.value || "").trim() : "";
      if (!text) return;
      try {
        await navigator.clipboard.writeText(text);
        btn.classList.add("copy-tooltip", "active");
        showToast("Copied to clipboard");
        setTimeout(() => btn.classList.remove("active"), 1800);
      } catch (_) {
        showToast("Copy unavailable in this browser context");
      }
    });
  });

  // 5. Mobile Navigation Drawer
  const mobileToggle = document.getElementById("mobileNavToggle");
  const mobileDrawer = document.getElementById("mobileDrawer");
  const drawerBackdrop = document.getElementById("drawerBackdrop");
  const drawerClose = document.getElementById("drawerClose");

  function openDrawer() {
    if (mobileDrawer) mobileDrawer.classList.add("open");
    if (drawerBackdrop) drawerBackdrop.classList.add("open");
    document.body.style.overflow = "hidden";
  }
  function closeDrawer() {
    if (mobileDrawer) mobileDrawer.classList.remove("open");
    if (drawerBackdrop) drawerBackdrop.classList.remove("open");
    document.body.style.overflow = "";
  }
  if (mobileToggle) mobileToggle.addEventListener("click", openDrawer);
  if (drawerClose) drawerClose.addEventListener("click", closeDrawer);
  if (drawerBackdrop) drawerBackdrop.addEventListener("click", closeDrawer);

  // 6. Four Paths Interactive Explorer (Home & Lineage)
  const pathData = {
    tantra: {
      badge: "Path 1 • Shakti Sadhana",
      title: "Tantra under Sri Sri Bamakhepa",
      place: "Tarapith Mahashmashan, Birbhum",
      book: "Tantrikguru (1911)",
      summary: "Initiated by Bamacharan Chattopadhyay (Bamakhepa) at Tarapith, Swami Nigamananda practised Tara sadhana and attained direct vision of the Divine Mother before moving on to non-dual Vedanta."
    },
    gyana: {
      badge: "Path 2 • Advaita Vedanta",
      title: "Gyana & Sannyas Initiation",
      place: "Pushkar & Sringeri Saraswati Tradition",
      book: "Jnaniguru (1908) & Vedanta Bibek (1926)",
      summary: "Receiving Sannyas from Swami Satchidananda Saraswati, he entered Nirvikalpa Samadhi and later wrote Jnaniguru and Vedanta Bibek to explain Shankaracharya's Advaita without obscure jargon."
    },
    yoga: {
      badge: "Path 3 • Ashtanga & Hatha Yoga",
      title: "Yoga under Rishi Sumeru Das",
      place: "Himalayas & Garo Hills, Assam",
      book: "Yogiguru (1905)",
      summary: "After months of search, he met Yogi Sumeru Das (Koot Hoomi Lal Singh) and mastered pranayama, mudras, and savikalpa yoga samadhi. Yogiguru became his earliest published manual."
    },
    bhakti: {
      badge: "Path 4 • Prema Bhakti",
      title: "Divine Love at Vrindavan",
      place: "Sri Vrindavan Dham",
      book: "Premikguru (1910)",
      summary: "Guided by Gouranga's devotion and Radha-Krishna bhava at Vrindavan, he realized Bhav Samadhi and returned to serve society through Shiva Jnane Jiva Seva."
    }
  };

  const pathButtons = document.querySelectorAll("[data-path-tab]");
  const pathPanel = document.getElementById("pathDetailPanel");
  if (pathButtons.length > 0 && pathPanel) {
    pathButtons.forEach((btn) => {
      btn.addEventListener("click", () => {
        const key = btn.getAttribute("data-path-tab");
        const item = pathData[key];
        if (!item) return;
        pathButtons.forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        pathPanel.querySelector("[data-path-badge]").textContent = item.badge;
        pathPanel.querySelector("[data-path-title]").textContent = item.title;
        pathPanel.querySelector("[data-path-place]").textContent = item.place;
        pathPanel.querySelector("[data-path-book]").textContent = item.book;
        pathPanel.querySelector("[data-path-summary]").textContent = item.summary;
      });
    });
  }

  // 7. Lightbox Image Viewer
  const lightboxItems = Array.from(document.querySelectorAll("[data-lightbox]"));
  if (lightboxItems.length > 0) {
    const overlay = document.createElement("div");
    overlay.className = "lightbox-overlay";
    overlay.setAttribute("role", "dialog");
    overlay.setAttribute("aria-modal", "true");
    overlay.innerHTML = `
      <div class="relative max-w-3xl w-full bg-[#FAF6EE] rounded-2xl p-4 sm:p-6 shadow-2xl border border-[#D4AF37]/60 text-center">
        <button id="lbClose" class="neu-icon-btn !w-9 !h-9 absolute top-3 right-3 text-lg" aria-label="Close image preview">&times;</button>
        <img id="lbImg" src="" alt="" class="max-h-[70vh] mx-auto rounded-xl object-contain bg-[#F5EFEB]"/>
        <p id="lbCaption" class="text-xs sm:text-sm font-semibold text-[#2C1810] mt-3"></p>
        <div class="flex justify-center gap-3 mt-3">
          <button id="lbPrev" class="neu-btn !py-1.5 !px-4 text-xs">Prev</button>
          <button id="lbNext" class="neu-btn !py-1.5 !px-4 text-xs">Next</button>
        </div>
      </div>`;
    document.body.appendChild(overlay);

    let currentIdx = 0;
    const lbImg = overlay.querySelector("#lbImg");
    const lbCap = overlay.querySelector("#lbCaption");

    function showLightbox(idx) {
      currentIdx = (idx + lightboxItems.length) % lightboxItems.length;
      const target = lightboxItems[currentIdx];
      lbImg.src = target.getAttribute("data-lightbox") || target.getAttribute("src");
      lbImg.alt = target.getAttribute("alt") || "Ashram photograph";
      lbCap.textContent = target.getAttribute("data-caption") || target.getAttribute("alt") || "";
      overlay.classList.add("open");
      document.body.style.overflow = "hidden";
    }

    function hideLightbox() {
      overlay.classList.remove("open");
      document.body.style.overflow = "";
    }

    lightboxItems.forEach((el, idx) => {
      el.style.cursor = "zoom-in";
      el.addEventListener("click", () => showLightbox(idx));
    });
    overlay.querySelector("#lbClose").addEventListener("click", hideLightbox);
    overlay.querySelector("#lbPrev").addEventListener("click", () => showLightbox(currentIdx - 1));
    overlay.querySelector("#lbNext").addEventListener("click", () => showLightbox(currentIdx + 1));
    overlay.addEventListener("click", (e) => { if (e.target === overlay) hideLightbox(); });
    document.addEventListener("keydown", (e) => {
      if (!overlay.classList.contains("open")) return;
      if (e.key === "Escape") hideLightbox();
      if (e.key === "ArrowLeft") showLightbox(currentIdx - 1);
      if (e.key === "ArrowRight") showLightbox(currentIdx + 1);
    });
  }

  // 8. Multi-Currency Seva Estimator & Remittance Reference Generator (Services & Donate)
  const currencyRates = {
    INR: { symbol: "₹", mult: 1 },
    USD: { symbol: "$", mult: 0.012 },
    EUR: { symbol: "€", mult: 0.011 },
    GBP: { symbol: "£", mult: 0.0094 }
  };
  let activeCurrency = "INR";

  function refreshSevaAmounts() {
    const rate = currencyRates[activeCurrency] || currencyRates.INR;
    document.querySelectorAll("[data-inr-amount]").forEach((el) => {
      const inr = parseFloat(el.getAttribute("data-inr-amount"));
      if (Number.isNaN(inr)) return;
      if (activeCurrency === "INR") {
        el.textContent = `₹${inr.toLocaleString("en-IN")}`;
      } else {
        const conv = Math.max(1, Math.round(inr * rate.mult));
        el.textContent = `~${rate.symbol}${conv.toLocaleString("en-US")} (₹${inr.toLocaleString("en-IN")})`;
      }
    });
  }

  document.querySelectorAll("[data-currency-btn]").forEach((btn) => {
    btn.addEventListener("click", () => {
      activeCurrency = btn.getAttribute("data-currency-btn");
      document.querySelectorAll("[data-currency-btn]").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      refreshSevaAmounts();
    });
  });

  const sevaSelect = document.getElementById("sevaPurposeSelect");
  const slipPreview = document.getElementById("remittanceSlipText");
  const donorNameInput = document.getElementById("slipDonorName");
  const donorAmountInput = document.getElementById("slipAmount");
  const slipGenerateBtn = document.getElementById("generateSlipBtn");

  if (slipGenerateBtn && slipPreview) {
    slipGenerateBtn.addEventListener("click", () => {
      const name = (donorNameInput && donorNameInput.value.trim()) || "Devotee";
      const purpose = (sevaSelect && sevaSelect.value) || "General Ashram Seva";
      const amt = (donorAmountInput && donorAmountInput.value.trim()) || "1100";
      const refId = `ABSM-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
      slipPreview.value = [
        `Reference: ${refId}`,
        `Donor: ${name}`,
        `Seva Purpose: ${purpose}`,
        `Amount (${activeCurrency}): ${amt}`,
        `Payable To: Assam Bangiya Saraswat Math`,
        `Prachar Bibhag Contact: (+91) 033-25635486 / saraswatmath@gmail.com`
      ].join("\n");
      showToast("Remittance reference generated");
    });
  }

  // 9. Media Page: Library Filter & Excerpt Modal
  const bookSearch = document.getElementById("bookSearchInput");
  const bookFilterBtns = document.querySelectorAll("[data-book-filter]");
  const bookCards = document.querySelectorAll("[data-book-card]");
  let currentBookCat = "all";

  function filterBooks() {
    const q = (bookSearch ? bookSearch.value : "").trim().toLowerCase();
    bookCards.forEach((card) => {
      const cat = card.getAttribute("data-book-cat") || "";
      const txt = card.innerText.toLowerCase();
      const matchCat = currentBookCat === "all" || cat === currentBookCat;
      const matchSearch = !q || txt.includes(q);
      card.style.display = matchCat && matchSearch ? "" : "none";
    });
  }
  if (bookSearch) bookSearch.addEventListener("input", filterBooks);
  bookFilterBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      currentBookCat = btn.getAttribute("data-book-filter");
      bookFilterBtns.forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      filterBooks();
    });
  });

  const excerpts = {
    yogiguru: {
      title: "Yogiguru (1905) – Opening Premise",
      text: "True yoga is not bodily display. Steady posture, calm breath, and inward focus prepare the mind so a householder can live in the world without losing inner stillness."
    },
    jnaniguru: {
      title: "Jnaniguru (1908) – On Discrimination",
      text: "Book-learning alone leaves doubts untouched. By examining the waking, dreaming, and deep sleep states, the seeker learns to separate the witness from passing thoughts."
    },
    tantrikguru: {
      title: "Tantrikguru (1911) – Correcting Misconceptions",
      text: "Vedic Tantra is disciplined worship of Shakti as the Mother of the universe. Swami Nigamananda wrote this volume to separate authentic sadhana from superstition."
    },
    premikguru: {
      title: "Premikguru (1910) – From Faith to Love",
      text: "Devotion begins with quiet trust (Shraddha), deepens through regular remembrance, and ripens into selfless affection where service to others becomes worship."
    },
    brahmacharya: {
      title: "Brahmacharya Sadhana – Student Discipline",
      text: "Written for young students and residents of Saraswat Chhatrabas, outlining daily habits, study discipline, truthfulness, and physical restraint."
    },
    vedanta: {
      title: "Vedanta Bibek (1926) – Practical Advaita",
      text: "A compact handbook contrasting what endures with what changes, intended for readers who want clear Advaita principles without dense commentary."
    }
  };

  const excerptModal = document.getElementById("excerptModal");
  if (excerptModal) {
    const exTitle = document.getElementById("excerptModalTitle");
    const exBody = document.getElementById("excerptModalBody");
    const exClose = document.getElementById("excerptModalClose");

    document.querySelectorAll("[data-read-excerpt]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const key = btn.getAttribute("data-read-excerpt");
        const entry = excerpts[key];
        if (!entry) return;
        exTitle.textContent = entry.title;
        exBody.textContent = entry.text;
        excerptModal.classList.add("open");
      });
    });
    if (exClose) exClose.addEventListener("click", () => excerptModal.classList.remove("open"));
    excerptModal.addEventListener("click", (e) => {
      if (e.target === excerptModal) excerptModal.classList.remove("open");
    });
  }

  // 10. Contact Page: Ashram Directory Filter + Interactive SVG Network Map
  const ashramSearch = document.getElementById("ashramSearchInput");
  const regionBtns = document.querySelectorAll("[data-region-filter]");
  const ashramCards = document.querySelectorAll("[data-ashram-card]");
  const mapPins = document.querySelectorAll("[data-map-pin]");
  const mapReadout = document.getElementById("mapSelectedReadout");
  let activeRegion = "all";

  function filterAshrams() {
    const q = (ashramSearch ? ashramSearch.value : "").trim().toLowerCase();
    ashramCards.forEach((card) => {
      const reg = card.getAttribute("data-region") || "";
      const txt = card.innerText.toLowerCase();
      const show = (activeRegion === "all" || reg === activeRegion) && (!q || txt.includes(q));
      card.style.display = show ? "" : "none";
    });
  }
  if (ashramSearch) ashramSearch.addEventListener("input", filterAshrams);
  regionBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      activeRegion = btn.getAttribute("data-region-filter");
      regionBtns.forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      filterAshrams();
    });
  });

  if (mapPins.length > 0 && mapReadout) {
    mapPins.forEach((pin) => {
      pin.addEventListener("click", () => {
        const name = pin.getAttribute("data-name");
        const loc = pin.getAttribute("data-loc");
        const coords = pin.getAttribute("data-coords");
        const phone = pin.getAttribute("data-phone");
        mapPins.forEach((p) => p.setAttribute("data-selected", "false"));
        pin.setAttribute("data-selected", "true");
        mapReadout.innerHTML = "";

        const titleEl = document.createElement("strong");
        titleEl.className = "block text-sm text-[#E65100]";
        titleEl.textContent = name;

        const locEl = document.createElement("span");
        locEl.className = "block text-xs text-[#2C1810] mt-0.5";
        locEl.textContent = loc;

        const metaEl = document.createElement("span");
        metaEl.className = "block text-[11px] text-[#5E483B] mt-1";
        metaEl.textContent = phone ? `Phone: ${phone}` : "Heritage Saraswat Branch Ashram";

        const mapLink = document.createElement("a");
        mapLink.href = `https://www.openstreetmap.org/?mlat=${coords.split(",")[0]}&mlon=${coords.split(",")[1]}#map=12/${coords.replace(",", "/")}`;
        mapLink.target = "_blank";
        mapLink.rel = "noopener noreferrer";
        mapLink.className = "inline-block mt-2 text-xs font-bold text-[#E65100] underline";
        mapLink.textContent = "Open in OpenStreetMap ->";

        mapReadout.append(titleEl, locEl, metaEl, mapLink);
      });
    });
  }

  // 11. Command Palette (Ctrl+K / Cmd+K) for fast navigation
  const cmdItems = [
    { label: "Home - Shanti Ashram Kokilamukh", url: `${pathPrefix}` },
    { label: "Swami Nigamananda - Life & 4 Paths", url: `${pathPrefix}lineage` },
    { label: "Ashrams & Seva - Annakshetra, Gaushala, Vidyalaya", url: `${pathPrefix}services` },
    { label: "Written Books & Aryadarpan Journal", url: `${pathPrefix}media` },
    { label: "Donations - SBI Collect, DD & Money Order", url: `${pathPrefix}donate` },
    { label: "Reach Us - Kokilamukh, Panihati & Branch Map", url: `${pathPrefix}contact` }
  ];

  const cmdOverlay = document.createElement("div");
  cmdOverlay.className = "cmd-palette-overlay";
  cmdOverlay.setAttribute("role", "dialog");
  cmdOverlay.setAttribute("aria-modal", "true");
  cmdOverlay.setAttribute("aria-label", "Quick navigation");
  cmdOverlay.innerHTML = `
    <div class="w-full max-w-lg bg-[#FAF6EE] rounded-2xl p-4 shadow-2xl border border-[#D4AF37]/60">
      <div class="flex items-center gap-2 border-b border-[#E2D9CC] pb-3 mb-3">
        <input id="cmdSearchInput" type="search" placeholder="Jump to page (Home, Lineage, Books, Donate, Contact)..." class="ashram-input !py-2 text-xs sm:text-sm" autocomplete="off"/>
        <button id="cmdCloseBtn" class="neu-btn !py-2 !px-3 text-xs">Esc</button>
      </div>
      <div id="cmdResultsList" class="space-y-1.5 max-h-64 overflow-y-auto"></div>
    </div>`;
  document.body.appendChild(cmdOverlay);

  const cmdInput = cmdOverlay.querySelector("#cmdSearchInput");
  const cmdList = cmdOverlay.querySelector("#cmdResultsList");

  function renderCmdList(filterText = "") {
    cmdList.innerHTML = "";
    const q = filterText.trim().toLowerCase();
    const matches = cmdItems.filter((item) => !q || item.label.toLowerCase().includes(q));
    matches.forEach((item) => {
      const a = document.createElement("a");
      a.href = item.url;
      a.className = "block px-3 py-2.5 rounded-xl text-xs sm:text-sm font-medium text-[#2C1810] hover:bg-[#E65100] hover:text-white transition-colors";
      a.textContent = item.label;
      cmdList.appendChild(a);
    });
    if (matches.length === 0) {
      const empty = document.createElement("p");
      empty.className = "text-xs text-[#5E483B] px-3 py-2";
      empty.textContent = "No matching pages.";
      cmdList.appendChild(empty);
    }
  }

  function openCmdPalette() {
    renderCmdList("");
    cmdOverlay.classList.add("open");
    cmdInput.value = "";
    setTimeout(() => cmdInput.focus(), 30);
  }
  function closeCmdPalette() {
    cmdOverlay.classList.remove("open");
  }

  document.querySelectorAll("[data-open-cmd]").forEach((btn) => {
    btn.addEventListener("click", openCmdPalette);
  });
  cmdOverlay.querySelector("#cmdCloseBtn").addEventListener("click", closeCmdPalette);
  cmdOverlay.addEventListener("click", (e) => { if (e.target === cmdOverlay) closeCmdPalette(); });
  cmdInput.addEventListener("input", () => renderCmdList(cmdInput.value));

  document.addEventListener("keydown", (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      if (cmdOverlay.classList.contains("open")) closeCmdPalette();
      else openCmdPalette();
    } else if (e.key === "Escape") {
      closeDrawer();
      closeCmdPalette();
      if (excerptModal) excerptModal.classList.remove("open");
    }
  });

  // 12. Supabase Guestbook & Seva Inquiry Bindings
  const guestbookList = document.getElementById("guestbookList");
  const guestbookModeBadge = document.getElementById("guestbookStorageMode");
  const guestbookForm = document.getElementById("guestbookForm");

  async function refreshGuestbook() {
    if (!guestbookList || !window.ABSMathSupabase) return;
    try {
      const { mode, items } = await window.ABSMathSupabase.fetchGuestbook(9);
      if (guestbookModeBadge) {
        guestbookModeBadge.textContent = mode === "supabase" ? "Live Supabase Postgres" : "Browser Preview (add Supabase env vars for shared DB)";
      }
      guestbookList.innerHTML = "";
      items.forEach((entry) => {
        const card = document.createElement("article");
        card.className = "neu-card-recessed p-4 text-left";
        const msgP = document.createElement("p");
        msgP.className = "text-xs text-[#2C1810] leading-relaxed mb-2";
        msgP.textContent = `"${entry.message}"`;
        const meta = document.createElement("div");
        meta.className = "flex items-center justify-between text-[11px] text-[#5E483B] font-semibold";
        const who = document.createElement("span");
        who.textContent = `${entry.name} (${entry.city_country})`;
        const date = document.createElement("span");
        date.textContent = new Date(entry.created_at).toLocaleDateString("en-IN", { year: "numeric", month: "short", day: "numeric" });
        meta.append(who, date);
        card.append(msgP, meta);
        guestbookList.appendChild(card);
      });
    } catch (err) {
      if (guestbookModeBadge) guestbookModeBadge.textContent = "Offline fallback active";
    }
  }

  if (guestbookList) refreshGuestbook();

  if (guestbookForm && window.ABSMathSupabase) {
    guestbookForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const statusEl = document.getElementById("guestbookFormStatus");
      const btn = guestbookForm.querySelector("button[type='submit']");
      const fd = new FormData(guestbookForm);
      try {
        if (btn) btn.disabled = true;
        const res = await window.ABSMathSupabase.postGuestbook({
          name: fd.get("name"),
          city_country: fd.get("city_country"),
          message: fd.get("message")
        });
        guestbookForm.reset();
        if (statusEl) {
          statusEl.textContent = res.mode === "supabase"
            ? "Note saved to Supabase guestbook."
            : "Saved in local browser preview (connect Supabase keys to publish globally).";
        }
        showToast("Guestbook message added");
        await refreshGuestbook();
      } catch (err) {
        if (statusEl) statusEl.textContent = err.message || "Could not submit message.";
      } finally {
        if (btn) btn.disabled = false;
      }
    });
  }

  document.querySelectorAll("[data-seva-inquiry-form]").forEach((form) => {
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const statusEl = form.querySelector("[data-inquiry-status]");
      const btn = form.querySelector("button[type='submit']");
      const fd = new FormData(form);
      try {
        if (btn) btn.disabled = true;
        const res = await window.ABSMathSupabase.submitInquiry({
          full_name: fd.get("full_name"),
          email: fd.get("email"),
          country: fd.get("country") || "India",
          inquiry_type: fd.get("inquiry_type") || "general",
          reference_code: fd.get("reference_code") || "",
          amount_currency: fd.get("amount_currency") || "",
          message: fd.get("message")
        });
        form.reset();
        if (statusEl) {
          statusEl.textContent = res.mode === "supabase"
            ? "Inquiry logged in Supabase. Prachar Bibhag will review and respond by email."
            : "Saved locally in preview mode. For immediate response, please email saraswatmath@gmail.com.";
        }
        showToast("Inquiry recorded");
      } catch (err) {
        if (statusEl) statusEl.textContent = err.message || "Please check all fields.";
      } finally {
        if (btn) btn.disabled = false;
      }
    });
  });
});
