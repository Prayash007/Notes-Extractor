// Background service worker for YouTube Lecture Notes extension
// Handles keyboard shortcuts and messaging between components

console.log('YouTube Lecture Notes: Background service worker loaded');

// Listen for keyboard commands
chrome.commands.onCommand.addListener((command) => {
  console.log('Command received:', command);
  
  // Get the active tab
  chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
    if (tabs[0]?.id) {
      // Send message to content script
      chrome.tabs.sendMessage(tabs[0].id, { 
        action: command 
      }).catch(err => {
        console.log('Could not send message to tab:', err);
      });
    }
  });
});

// Listen for messages from content script or popup
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  console.log('Background received message:', request);
  
  if (request.action === 'download-pdf') {
    // Handle PDF download if needed
    sendResponse({ success: true });
  }
  
  return true; // Keep message channel open for async response
});

// Handle extension installation
chrome.runtime.onInstalled.addListener((details) => {
  if (details.reason === 'install') {
    console.log('YouTube Lecture Notes installed');
    
    // Initialize storage structure
    chrome.storage.local.get(['subjects'], (result) => {
      if (!result.subjects) {
        chrome.storage.local.set({ 
          subjects: {} 
        }, () => {
          console.log('Initialized storage structure');
        });
      }
    });
  }
});
