// ==============================
// Fully offline + online content.js
// Uses global PinyinPro from bundled pinyin-pro.min.js
// ==============================

// Load Han-Viet dictionary
let hanVietDict = {};
fetch(chrome.runtime.getURL("lib/hanviet.json"))
  .then(r => r.json())
  .then(json => { hanVietDict = json; })
  .catch(err => console.error("Failed to load hanviet.json:", err));

// Helper to convert Vietnamese/Chinese text to Hán-Việt using local dictionary
function toHanViet(text) {
  return text.split(/\s+/).map(word => {
    if (hanVietDict[word]) {
      // exact word match
      return hanVietDict[word].hanviet || word;
    }
    // character-by-character fallback with spacing
    return word.split("").map(ch => {
      return hanVietDict[ch] ? hanVietDict[ch].hanviet : ch;
    }).join(" ");
  }).join(" ");
}


// Fetch online via background script to bypass CORS
function fetchThroughBackground(url, options) {
  return new Promise((resolve, reject) => {
    chrome.runtime.sendMessage({ type: "lookupOnline", url, options }, resp => {
      if (resp.error) reject(resp.error);
      else resolve(resp.html);
    });
  });
}

// Lookup Vietnamese name online using tentiengtrung.com API
async function lookupOnline(text) {
  try {
    const body = new URLSearchParams({ vietnamese_name: text, submit: "" });
    const html = await fetchThroughBackground("https://tentiengtrung.com/dich-ten-tieng-trung", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: body.toString(),
    });

    const parser = new DOMParser();
    const doc = parser.parseFromString(html, "text/html");
    const hanviet = doc.querySelector(".name_chinaa_ten")?.textContent.trim() || "";
    const pinyin = doc.querySelector(".name_chinaa_phienam")?.textContent.replace(/[()]/g, "").trim() || "";

    return [hanviet, pinyin];
  } catch (err) {
    console.warn("Online lookup failed:", err);
    return [];
  }
}

// Get current mode (online/offline) from storage
async function getMode() {
  return new Promise(resolve => {
    chrome.storage.local.get("mode", data => resolve(data.mode || "online"));
  });
}

// Main function when user highlights text
async function handleHighlight(text) {
  const mode = await getMode();
  let hanviet = "", pinyin = "";

  if (mode === "online") {
    [hanviet, pinyin] = await lookupOnline(text);
  }

  // fallback to offline dictionary if online fails or offline mode
  if (!hanviet) {
    hanviet = toHanViet(text);
    // Use PinyinPro for Pinyin of Chinese chars if available
    if (window.PinyinPro) {
      pinyin = text.split("").map(ch => window.PinyinPro.get(ch) || ch).join(" ");
    }
  }

  // Show the result (you can customize this UI)
  showResultBox(text, hanviet, pinyin);
}

// Simple result box
function showResultBox(original, hanviet, pinyin) {
  let box = document.getElementById("nameLookupResultBox");
  if (!box) {
    box = document.createElement("div");
    box.id = "nameLookupResultBox";
    box.style.position = "fixed";
    box.style.bottom = "20px";
    box.style.right = "20px";
    box.style.backgroundColor = "white";
    box.style.border = "1px solid #aaa";
    box.style.padding = "10px";
    box.style.zIndex = 999999;
    box.style.maxWidth = "300px";
    box.style.boxShadow = "0 0 10px rgba(0,0,0,0.3)";
    document.body.appendChild(box);
  }

  box.innerHTML = `
    <b>Original:</b> ${original} <br>
    <b>Hán-Việt:</b> ${hanviet} <br>
    <b>Pinyin:</b> ${pinyin}
  `;
}

// Listen for text selection
document.addEventListener("mouseup", async () => {
  const text = window.getSelection().toString().trim();
  if (text) handleHighlight(text);
});

