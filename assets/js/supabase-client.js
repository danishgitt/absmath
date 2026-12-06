/* Supabase REST client for ABS Math portal (uses /api/config env vars when available) */
(function () {
  const LOCAL_GUESTBOOK_KEY = "absmath_guestbook_preview_v1";
  const LOCAL_INQUIRY_KEY = "absmath_inquiries_preview_v1";

  const DEFAULT_ENTRIES = [
    {
      id: "seed-1",
      created_at: "2026-02-14T08:30:00Z",
      name: "Anirban Goswami",
      city_country: "Jorhat, Assam",
      message: "Jayguru. Visited Kokilamukh Shanti Ashram during Maghi Purnima. Quiet mornings near the Brahmaputra."
    },
    {
      id: "seed-2",
      created_at: "2026-03-02T14:15:00Z",
      name: "Subhashree Chakraborty",
      city_country: "Kolkata, India",
      message: "Reading Yogiguru and Aryadarpan keeps our household connected to Thakur Nigamananda's teachings."
    },
    {
      id: "seed-3",
      created_at: "2026-04-11T17:40:00Z",
      name: "David & Priya Miller",
      city_country: "London, UK",
      message: "Helpful to have the four sadhana summaries, book notes, and Panihati office hours in one place."
    }
  ];

  let configCache = null;

  async function loadConfig() {
    if (configCache) return configCache;

    if (window.ABSMATH_SUPABASE && window.ABSMATH_SUPABASE.url && window.ABSMATH_SUPABASE.anonKey) {
      configCache = {
        configured: true,
        supabaseUrl: window.ABSMATH_SUPABASE.url.replace(/\/+$/, ""),
        supabaseAnonKey: window.ABSMATH_SUPABASE.anonKey
      };
      return configCache;
    }

    try {
      const res = await fetch("/api/config", { headers: { Accept: "application/json" } });
      if (res.ok) {
        const data = await res.json();
        if (data && data.configured && data.supabaseUrl && data.supabaseAnonKey) {
          configCache = data;
          return configCache;
        }
      }
    } catch (_) {
      // Static local preview without serverless /api/config falls back cleanly
    }

    configCache = { configured: false, supabaseUrl: "", supabaseAnonKey: "" };
    return configCache;
  }

  function readLocal(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (_) {
      return fallback;
    }
  }

  function writeLocal(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (_) {}
  }

  async function fetchGuestbook(limit = 12) {
    const cfg = await loadConfig();
    if (!cfg.configured) {
      const localItems = readLocal(LOCAL_GUESTBOOK_KEY, DEFAULT_ENTRIES);
      return { mode: "local", items: localItems.slice(0, limit) };
    }

    const endpoint = `${cfg.supabaseUrl}/rest/v1/devotee_guestbook?select=id,created_at,name,city_country,message&approved=eq.true&order=created_at.desc&limit=${limit}`;
    const res = await fetch(endpoint, {
      headers: {
        apikey: cfg.supabaseAnonKey,
        Authorization: `Bearer ${cfg.supabaseAnonKey}`
      }
    });
    if (!res.ok) {
      throw new Error(`Supabase read failed (${res.status})`);
    }
    const items = await res.json();
    return { mode: "supabase", items };
  }

  async function postGuestbook({ name, city_country, message }) {
    const cleanName = String(name || "").trim();
    const cleanCity = String(city_country || "").trim() || "India";
    const cleanMsg = String(message || "").trim();

    if (cleanName.length < 2 || cleanName.length > 80) {
      throw new Error("Please enter a name between 2 and 80 characters.");
    }
    if (cleanCity.length < 2 || cleanCity.length > 80) {
      throw new Error("Please enter your city or country (2 to 80 characters).");
    }
    if (cleanMsg.length < 4 || cleanMsg.length > 400) {
      throw new Error("Message should be between 4 and 400 characters.");
    }

    const cfg = await loadConfig();
    if (!cfg.configured) {
      const entry = {
        id: `local-${Date.now()}`,
        created_at: new Date().toISOString(),
        name: cleanName,
        city_country: cleanCity,
        message: cleanMsg
      };
      const existing = readLocal(LOCAL_GUESTBOOK_KEY, DEFAULT_ENTRIES);
      writeLocal(LOCAL_GUESTBOOK_KEY, [entry, ...existing].slice(0, 30));
      return { mode: "local", entry };
    }

    const res = await fetch(`${cfg.supabaseUrl}/rest/v1/devotee_guestbook`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Prefer: "return=representation",
        apikey: cfg.supabaseAnonKey,
        Authorization: `Bearer ${cfg.supabaseAnonKey}`
      },
      body: JSON.stringify({
        name: cleanName,
        city_country: cleanCity,
        message: cleanMsg,
        approved: true
      })
    });
    if (!res.ok) {
      const errText = await res.text();
      throw new Error(errText || `Submission failed (${res.status})`);
    }
    const rows = await res.json();
    return { mode: "supabase", entry: rows[0] || null };
  }

  async function submitInquiry(payload) {
    const clean = {
      full_name: String(payload.full_name || "").trim(),
      email: String(payload.email || "").trim(),
      country: String(payload.country || "India").trim(),
      inquiry_type: String(payload.inquiry_type || "general").trim(),
      reference_code: String(payload.reference_code || "").trim().slice(0, 80),
      amount_currency: String(payload.amount_currency || "").trim().slice(0, 40),
      message: String(payload.message || "").trim()
    };

    if (clean.full_name.length < 2 || clean.full_name.length > 100) {
      throw new Error("Please enter your full name.");
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean.email)) {
      throw new Error("Please enter a valid email address.");
    }
    if (clean.message.length < 4 || clean.message.length > 1000) {
      throw new Error("Please write a short note (4 to 1000 characters).");
    }

    const cfg = await loadConfig();
    if (!cfg.configured) {
      const existing = readLocal(LOCAL_INQUIRY_KEY, []);
      const record = { ...clean, id: `local-${Date.now()}`, created_at: new Date().toISOString() };
      writeLocal(LOCAL_INQUIRY_KEY, [record, ...existing].slice(0, 20));
      return { mode: "local", record };
    }

    const res = await fetch(`${cfg.supabaseUrl}/rest/v1/seva_inquiries`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        apikey: cfg.supabaseAnonKey,
        Authorization: `Bearer ${cfg.supabaseAnonKey}`
      },
      body: JSON.stringify(clean)
    });
    if (!res.ok) {
      const errText = await res.text();
      throw new Error(errText || `Inquiry failed (${res.status})`);
    }
    return { mode: "supabase", record: clean };
  }

  window.ABSMathSupabase = {
    loadConfig,
    fetchGuestbook,
    postGuestbook,
    submitInquiry
  };
})();
