/* ── pebble-api.js ─────────────────────────────────────────────
   Backend "leggero" per Pebble. Tiene SOLO il conteggio delle
   pietre donate — niente contenuto, niente galleria. Le poesie
   vere vivono su Instagram, sotto #threewaterpoetry.

   Usa abacus.jasoncameron.dev: un counter API pubblico e
   gratuito. Niente account, niente chiavi, niente DB. Il
   contatore vive a un URL e si incrementa con una GET.

   Se il counter è irraggiungibile (offline, blocco rete) si
   degrada a localStorage: il numero resta locale ma l'UX non
   si rompe.
   ────────────────────────────────────────────────────────────── */

const COUNTER_BASE = "https://abacus.jasoncameron.dev";
const COUNTER_NS   = "tracque";
const COUNTER_KEY  = "pebble-total";

// ── scorciatoia dev: apri qualsiasi pagina con ?reset=1
// per pulire tutto il localStorage di tr#acque e ricaricare ──
(() => {
  if (typeof window === "undefined") return;
  try {
    const u = new URL(location.href);
    if (u.searchParams.get("reset") === "1") {
      ["tracque_pebble_stash","tracque_nick","tracque_onboarded","tracque_last_submit","tracque_daily_log"]
        .forEach(k => localStorage.removeItem(k));
      u.searchParams.delete("reset");
      location.replace(u.toString());
    }
  } catch (e) { /* noop */ }
})();

const PEBBLE_API = (() => {
  const STASH_KEY = "tracque_pebble_stash";
  const LAST_SUBMIT_KEY = "tracque_last_submit";
  const DAILY_LOG_KEY = "tracque_daily_log";
  const COOLDOWN_MS = 60 * 1000;
  const DAILY_CAP = 10;

  // ── moderazione client-side leggera: solo per non gonfiare il conteggio
  //    con spam grossolano. Il contenuto non viene comunque mai salvato. ──
  const VIETATE = [
    "cazzo","stronzo","stronza","merda","puttana","puttane","figa","fica","coglione",
    "vaffanculo","fanculo","mignotta","troia","bastardo","negro","frocio",
    "fuck","shit","bitch","asshole","cunt","nigger","faggot"
  ];

  function contieneParolaccia(testo) {
    const t = (testo || "").toLowerCase();
    return VIETATE.some(p => new RegExp("\\b" + p + "\\b", "i").test(t));
  }

  function contieneLinkOSpam(testo) {
    const t = (testo || "").toLowerCase();
    if (/https?:\/\//.test(t)) return true;
    if (/www\./.test(t)) return true;
    if (/\b[a-z0-9-]+\.(com|it|net|org|io|me|app|co|xyz|info|live)\b/.test(t)) return true;
    return false;
  }

  function todayKey() {
    const d = new Date();
    return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
  }

  function readDailyLog() {
    try {
      const raw = JSON.parse(localStorage.getItem(DAILY_LOG_KEY) || "{}");
      return raw && raw.day === todayKey() ? raw : { day: todayKey(), count: 0 };
    } catch (e) {
      return { day: todayKey(), count: 0 };
    }
  }

  function bumpDailyLog() {
    const log = readDailyLog();
    log.count += 1;
    localStorage.setItem(DAILY_LOG_KEY, JSON.stringify(log));
  }

  function checkRateLimit() {
    const last = parseInt(localStorage.getItem(LAST_SUBMIT_KEY) || "0", 10);
    const ora = Date.now();
    if (ora - last < COOLDOWN_MS) {
      const wait = Math.ceil((COOLDOWN_MS - (ora - last)) / 1000);
      return { ok: false, motivo: `Aspetta ancora ${wait}s prima di donare un'altra pietra.` };
    }
    const log = readDailyLog();
    if (log.count >= DAILY_CAP) {
      return { ok: false, motivo: `Hai donato ${DAILY_CAP} pietre oggi. Torna domani — l'acqua riposa.` };
    }
    return { ok: true };
  }

  function validate(pebble) {
    const tutto = [pebble.poesia, pebble.titolo || "", pebble.firma || "", pebble.dedica || ""].join(" ");
    if (!pebble.poesia || pebble.poesia.trim().length < 2) {
      return { ok: false, motivo: "La poesia è troppo corta." };
    }
    if (pebble.poesia.length > 1200) {
      return { ok: false, motivo: "La poesia è troppo lunga." };
    }
    if (contieneParolaccia(tutto)) {
      return { ok: false, motivo: "Trovata una parola non ammessa. Le pebble sono uno spazio gentile." };
    }
    if (contieneLinkOSpam(tutto)) {
      return { ok: false, motivo: "Niente link o indirizzi web. Le pebble non sono pubblicità." };
    }
    return { ok: true };
  }

  function stashLength() {
    try { return JSON.parse(localStorage.getItem(STASH_KEY) || "[]").length; }
    catch (e) { return 0; }
  }

  function pushStash(acqua) {
    try {
      const stash = JSON.parse(localStorage.getItem(STASH_KEY) || "[]");
      stash.push({ acqua, id: crypto.randomUUID(), created_at: new Date().toISOString() });
      localStorage.setItem(STASH_KEY, JSON.stringify(stash));
    } catch (e) { /* noop */ }
  }

  async function fetchCount() {
    try {
      const r = await fetch(`${COUNTER_BASE}/get/${COUNTER_NS}/${COUNTER_KEY}`);
      if (!r.ok) return stashLength();
      const j = await r.json();
      const v = parseInt(j.value, 10);
      return Number.isFinite(v) ? v : stashLength();
    } catch (e) {
      return stashLength();
    }
  }

  async function submit(pebble) {
    const v = validate(pebble);
    if (!v.ok) return { ok: false, motivo: v.motivo };
    const rl = checkRateLimit();
    if (!rl.ok) return { ok: false, motivo: rl.motivo };

    // Manteniamo uno stash locale come fallback offline e per dev:
    // anche se la rete fallisce, il gesto è registrato lato utente.
    pushStash(pebble.acqua);
    localStorage.setItem(LAST_SUBMIT_KEY, Date.now().toString());
    bumpDailyLog();

    try {
      const r = await fetch(`${COUNTER_BASE}/hit/${COUNTER_NS}/${COUNTER_KEY}`);
      if (!r.ok) return { ok: true, simulato: true };
      return { ok: true };
    } catch (e) {
      return { ok: true, simulato: true };
    }
  }

  return {
    fetchCount,
    submit,
    validate,
  };
})();
