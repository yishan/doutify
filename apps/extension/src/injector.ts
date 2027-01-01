// This script injects the sidebar iframe into the page

const IFRAME_ID = 'doutify-sidebar-iframe';

function toggleSidebar() {
    const existingIframe = document.getElementById(IFRAME_ID);

    if (existingIframe) {
        // Toggle visibility
        if (existingIframe.style.display === 'none') {
            existingIframe.style.display = 'block';
            saveSidebarState(true);
        } else {
            existingIframe.style.display = 'none';
            saveSidebarState(false);
        }
    } else {
        createSidebar();
        saveSidebarState(true);
    }
}

function createSidebar() {
    const iframe = document.createElement('iframe');
    iframe.id = IFRAME_ID;
    iframe.src = chrome.runtime.getURL('index.html');

    // Style the iframe to float on the right
    Object.assign(iframe.style, {
        position: 'fixed',
        top: '0px',
        right: '0px',
        width: '400px', // Adjust width as needed
        height: '100vh',
        border: 'none',
        zIndex: '2147483647', // Max z-index
        boxShadow: '-2px 0 5px rgba(0,0,0,0.2)',
        backgroundColor: 'white', // Ensure background is opaque
        display: 'block'
    });

    document.body.appendChild(iframe);
}

// Listen for messages from background script
chrome.runtime.onMessage.addListener((message, _sender, _sendResponse) => {
    if (message.action === 'toggle_sidebar') {
        toggleSidebar();
    }
});

// Listen for messages from the iframe (e.g. close button)
window.addEventListener('message', (event) => {
    if (event.data.action === 'close_sidebar') {
        const iframe = document.getElementById(IFRAME_ID);
        if (iframe) {
            iframe.style.display = 'none';
            saveSidebarState(false);
        }
    }
});

// Optional: Auto-inject if desired, or wait for user action
// toggleSidebar(); 

const STORAGE_KEY_SIDEBAR_NEW_SUBJECT = 'doutify_sidebar_new_subject_status'; // Track sidebar status for new_subject pages

function saveSidebarState(isOpen: boolean) {
    if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
        // Save sidebar state specifically for new_subject pages
        // This remembers the user's last action (open or close)
        if (isOnNewSubjectPage()) {
            chrome.storage.local.set({ [STORAGE_KEY_SIDEBAR_NEW_SUBJECT]: isOpen });
            console.log(`[Doutify] Saved sidebar status for new_subject page: ${isOpen}`);
        }
    }
}

// Check if current page is music.douban.com/new_subject
function isOnNewSubjectPage(): boolean {
    return window.location.href.includes('music.douban.com/new_subject');
}

// Auto-show sidebar on new_subject pages based on saved user preference
if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
    // Only auto-show on new_subject pages
    if (isOnNewSubjectPage()) {
        chrome.storage.local.get([STORAGE_KEY_SIDEBAR_NEW_SUBJECT], (result) => {
            // Auto-show logic for new_subject pages:
            // 1. If user previously opened sidebar (status = true), auto-show on page load
            // 2. If user previously closed sidebar (status = false), don't auto-show
            // 3. If no saved status (first visit), don't auto-show (wait for user action)
            const shouldShow = result[STORAGE_KEY_SIDEBAR_NEW_SUBJECT] === true;
            
            if (shouldShow) {
                const existingIframe = document.getElementById(IFRAME_ID);
                if (!existingIframe) {
                    createSidebar();
                    console.log('[Doutify] Auto-showing sidebar (user previously opened it)');
                } else {
                    existingIframe.style.display = 'block';
                }
            } else {
                console.log('[Doutify] Not auto-showing sidebar (user has not opened it yet or closed it)');
            }
        });
    }
} 
