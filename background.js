chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({
    id: "autoFillForm",
    title: "Auto Fill Form",
    contexts: ["all"]
  });
});

chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (info.menuItemId === "autoFillForm") {
    chrome.scripting.executeScript({
      target: { tabId: tab.id },
      files: ["content.js"]
    });
  }
});
