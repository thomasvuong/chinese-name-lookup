// ==============================
// Fully offline + online content.js
// ==============================

let hanVietDict = {};

// Load dictionary through background (safe on all sites)
chrome.runtime.sendMessage(
  { type: "lookupJson", url: chrome.runtime.getURL("lib/hanviet.json") },
  resp => {
    if (resp.error) {
      console.error("Failed to load hanviet.json:", resp.error);
    } else {
      hanVietDict = resp.json;
    }
  }
);

// Convert text using local dictionary
function toHanViet(text) {
  return text.split(/\s+/).map(word => {
    if (hanVietDict[word]) {
      return hanVietDict[word].hanviet || word;
    }
    return word.split("").map(ch => (hanVietDict[ch] ? hanVietDict[ch].hanviet : ch)).join(" ");
  }).join(" ");
}

// Proxy fetch via background
function fetchThroughBackground(url, options) {
  return new Promise((resolve, reject) => {
    chrome.runtime.sendMessage({ type: "lookupOnline", url, options }, resp => {
      if (resp.error) reject(resp.error);
      else resolve(resp.html);
    });
  });
}

// Vietnamese names API
async function lookupTentiengtrung(text) {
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

    if (hanviet) return [hanviet, pinyin];
  } catch (err) {
    console.warn("Tentiengtrung lookup failed:", err);
  }
  return [];
}

// Chinese names API (HVDIC)
async function lookupHvdic(text) {
  try {
    const body = new URLSearchParams({
      mode: "trans",
      lang: "1",
      capitalize: "1",
      input: text
    });

    const json = await new Promise((resolve, reject) => {
      chrome.runtime.sendMessage(
        {
          type: "lookupJson",
          url: "https://hvdic.thivien.net/transcript-query.json.php",
          options: {
            method: "POST",
            headers: {
              "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8",
              "X-Requested-With": "XMLHttpRequest"
            },
            body: body.toString()
          }
        },
        r => (r.error ? reject(r.error) : resolve(r.json))
      );
    });

    if (json.result && Array.isArray(json.result)) {
      const hanviet = json.result.map(r => r.o[0] || r.i).join(" ");
      return [hanviet, ""];
    }
  } catch (err) {
    console.warn("HVDIC lookup failed:", err);
  }
  return [];
}

// Get mode
async function getMode() {
  return new Promise(resolve => {
    chrome.storage.local.get("mode", data => resolve(data.mode || "online"));
  });
}

// Handle highlight
async function handleHighlight(text) {
  const mode = await getMode();
  let hanviet = "", pinyin = "";

  if (mode === "online") {
    if (/[\u4e00-\u9fff]/.test(text)) {
      [hanviet, pinyin] = await lookupHvdic(text); // Chinese
    } else {
      [hanviet, pinyin] = await lookupTentiengtrung(text); // Vietnamese
    }
  }

  // fallback
  if (!hanviet) {
    hanviet = toHanViet(text);
    if (window.PinyinPro) {
      pinyin = text.split("").map(ch => window.PinyinPro.get(ch) || ch).join(" ");
    }
  }

  showResultBox(text, hanviet, pinyin);
}

// Display results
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
    <b>Hán-Việt:</b> ${hanviet || "(not found)"} <br>
    <b>Pinyin:</b> ${pinyin || "(not found)"}
  `;
}

// Listen for highlight
document.addEventListener("mouseup", async () => {
  const text = window.getSelection().toString().trim();
  if (text) handleHighlight(text);
});
