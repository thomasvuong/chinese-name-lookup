// options.js
document.addEventListener("DOMContentLoaded", () => {
  chrome.storage.local.get("mode", data => {
    const mode = data.mode || "online";
    document.getElementById("m_online").checked = (mode === "online");
    document.getElementById("m_offline").checked = (mode === "offline");
  });
});

document.getElementById("save").addEventListener("click", () => {
  const mode = document.querySelector('input[name="mode"]:checked').value;
  chrome.storage.local.set({ mode }, () => {
    document.getElementById("status").textContent = "Settings saved.";
  });
});

