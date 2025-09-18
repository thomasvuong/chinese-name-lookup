chrome.runtime.onInstalled.addListener(() => {
  chrome.storage.local.set({ mode: "online" }); // default = online
});

// Background proxy
chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg.type === "lookupOnline") {
    fetch(msg.url, msg.options)
      .then(r => r.text())
      .then(html => sendResponse({ html }))
      .catch(err => sendResponse({ error: err.toString() }));
    return true;
  }

  if (msg.type === "lookupJson") {
    fetch(msg.url, msg.options)
      .then(r => r.json())
      .then(json => sendResponse({ json }))
      .catch(err => sendResponse({ error: err.toString() }));
    return true;
  }
});
