// popup.js
document.addEventListener("DOMContentLoaded", () => {
  chrome.storage.local.get("mode", data => {
    document.getElementById("mode").value = data.mode || "online";
  });

  document.getElementById("mode").addEventListener("change", (e) => {
    chrome.storage.local.set({ mode: e.target.value });
  });
});

