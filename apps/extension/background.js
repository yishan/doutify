// Background script to handle extension icon clicks

chrome.action.onClicked.addListener(async (tab) => {
    if (tab.id) {
        // Send a message to the active tab to toggle the sidebar
        try {
            await chrome.tabs.sendMessage(tab.id, { action: 'toggle_sidebar' });
        } catch (error) {
            console.error('Could not send message to tab. Is the content script loaded?', error);
            // Optionally inject the script if it's not there (programmatic injection)
            // But we are using declarative content_scripts for now for simplicity on specific pages
        }
    }
});

chrome.runtime.onMessage.addListener((message, sender, respond) => {
    if (message?.type !== 'IMPORT_CURRENT') return;
    const tabId = sender.tab?.id;
    if (tabId == null || !sender.frameId || sender.url !== chrome.runtime.getURL('index.html')) {
        respond({ status: 'error' });
        return;
    }

    chrome.tabs.sendMessage(tabId, { type: 'FILL_FORM', payload: message.payload }, { frameId: 0 })
        .then(result => respond(result ?? { status: 'error' }), () => respond({ status: 'error' }));
    return true;
});
