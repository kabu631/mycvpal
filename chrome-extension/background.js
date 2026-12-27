// background.js: Extension background service worker

// Toggle this flag when developing locally vs building for production
const IS_DEV = false;
const BASE_URL = IS_DEV ? 'http://localhost:3000' : 'https://mycvfriend.com';
const API_ENDPOINT = `${BASE_URL}/api/extension/save-job`;

// Listen for messages from content.js floating cta
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'save_scraped_job') {
    // Retrieve stored Supabase token
    chrome.storage.local.get(['mycvfriend_token'], (result) => {
      const token = result.mycvfriend_token;
      if (!token) {
        sendResponse({ 
          success: false, 
          error: 'Supabase access token is missing. Please click the myCVpal Clipper extension icon to paste your token.' 
        });
        return;
      }

      // POST scraped job data directly to the server API route
      fetch(API_ENDPOINT, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(request.data)
      })
      .then(async (res) => {
        if (!res.ok) {
          const errObj = await res.json();
          throw new Error(errObj.error || 'Server error saving job application.');
        }
        return res.json();
      })
      .then((data) => {
        sendResponse({ success: true, data: data });
      })
      .catch((err) => {
        console.error('Background save job failed:', err);
        sendResponse({ success: false, error: err.message || 'API request failed.' });
      });
    });

    return true; // Keep message channel open for async response
  }
});
