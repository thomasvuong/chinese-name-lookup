// ==============================
// content.js (with Option A indexing)
// Fully offline + optional online toggle
// ==============================

// Global dictionary index
let hanVietIndex = {};

// Normalize a key for lookup
function normalizeKey(str) {
  if (!str) return "";
  return str
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "") // remove accents
    .toUpperCase()
    .trim();
}

// Build flat index from hanviet.json
function buildIndex(dict) {
  const index = {};
  for (const [key, val] of Object.entries(dict)) {
    if (!val) continue;

    const hanviet = val.hanviet || "";
    const pinyin = val.pinyin || "";

    // Possible key variants
    const variants = [
      key,
      key.toUpperCase(),
      key.toLowerCase(),
      normalizeKey(key),
      hanviet,
      pinyin,
    ];

    variants.forEach(v => {
      if (v) index[normalizeKey(v)] = { hanviet, pinyin };
    });
  }
  return index;
}

// Load hanviet.json once and build index
fetch(chrome.runtime.getURL("lib/hanviet.json"))
  .then(r => r.json())
  .then(json => {
    hanVietIndex = buildIndex(json);
    console.log("HanViet index built:", Object.keys(hanVietIndex).length, "entries");
  })
  .catch(err => console.error("Failed to load hanviet.json:", err));

// Lookup word by normalized key
function lookupWord(word) {
  const key = normalizeKey(word);
  return hanVietIndex[key] || null;
}

// Convert highlighted text
async function convertText(text, mode) {
  const words = text.split(/\s+/);
  let hanVietRes = [];
  let pinyinRes = [];

  for (const w of words) {
    const found = lookupWord(w);
    if (found) {
      hanVietRes.push(found.hanviet || w);
      pinyinRes.push(found.pinyin || w);
    } else {
      hanVietRes.push(w);
      pinyinRes.push(w);
    }
  }

  // Online lookup (if enabled and available)
  if (mode === "online") {
    try {
      const [hv, py] = await lookupOnline(text);
      if (hv || py) {
        return { hanviet: hv || hanVietRes.join(" "), pinyin: py || pinyinRes.join(" ") };
      }
    } catch (e) {
      console.warn("Online lookup failed, falling back offline");
    }
  }

  return { hanviet: hanVietRes.join(" "), pinyin: pinyinRes.join(" ") };
}

// Dummy online lookup (replace with real API later)
async function lookupOnline(text) {
  try {
    const resp = await fetch("https://api.example.com/convert?text=" + encodeURIComponent(text));
    if (!resp.ok) throw new Error("Bad response");
    const data = await resp.json();
    return [data.hanviet || "", data.pinyin || ""];
  } catch (err) {
    console.warn("Online lookup failed:", err);
    return [];
  }
}

// Show result popup
function showPopup(original, hanviet, pinyin) {
  let popup = document.getElementById("hv-popup");
  if (!popup) {
    popup = document.createElement("div");
    popup.id = "hv-popup";
    popup.style.position = "fixed";
    popup.style.bottom = "20px";
    popup.style.right = "20px";
    popup.style.background = "white";
    popup.style.border = "1px solid #ccc";
    popup.style.padding = "10px";
    popup.style.zIndex = 999999;
    popup.style.fontSize = "14px";
    popup.style.boxShadow = "0 2px 6px rgba(0,0,0,0.2)";
    document.body.appendChild(popup);
  }
  popup.innerHTML = `
    <b>Original:</b> ${original}<br/>
    <b>Hán-Việt:</b> ${hanviet}<br/>
    <b>Pinyin:</b> ${pinyin}
  `;
}

// On text highlight
document.addEventListener("mouseup", () => {
  const sel = window.getSelection().toString().trim();
  if (!sel) return;

  chrome.storage.local.get("mode", async data => {
    const mode = data.mode || "offline";
    const res = await convertText(sel, mode);
    showPopup(sel, res.hanviet, res.pinyin);
  });
});

