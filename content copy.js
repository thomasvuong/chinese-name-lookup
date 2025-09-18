import { pinyin } from "./lib/pinyin-pro.min.js";

// Load Han-Viet dictionary
let hanVietDict = {};
fetch(chrome.runtime.getURL("lib/hanviet.json"))
  .then(r => r.json())
  .then(json => hanVietDict = json);

// Convert characters -> Han-Viet
function toHanViet(text) {
  return text.split("").map(ch => hanVietDict[ch] || ch).join(" ");
}

// Convert characters -> Pinyin
function toPinyin(text) {
  return pinyin(text, { toneType: "marks" });
}

// Lookup function
function lookup(term) {
  const results = [];

  if (/[\u4e00-\u9fff]/.test(term)) {
    results.push("Pinyin: " + toPinyin(term));
    results.push("Hán-Việt: " + toHanViet(term));
  }

  return results;
}

// Show popup
function showPopup(selected, variants) {
  const old = document.getElementById("highlight-popup");
  if (old) old.remove();

  const popup = document.createElement("div");
  popup.id = "highlight-popup";
  popup.style.position = "fixed";
  popup.style.background = "white";
  popup.style.border = "1px solid #ccc";
  popup.style.padding = "8px";
  popup.style.borderRadius = "8px";
  popup.style.boxShadow = "0 2px 6px rgba(0,0,0,0.2)";
  popup.style.top = "20px";
  popup.style.right = "20px";
  popup.style.zIndex = "9999";
  popup.innerHTML = `<b>${selected}</b><br/>${variants.join("<br/>")}`;
  document.body.appendChild(popup);
  setTimeout(() => popup.remove(), 6000);
}

// Event listener
document.addEventListener("mouseup", () => {
  const selection = window.getSelection().toString().trim();
  if (!selection) return;

  const results = lookup(selection);
  if (results.length) {
    showPopup(selection, results);
  }
});

