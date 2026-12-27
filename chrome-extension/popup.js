// popup.js: Clipper browser extension popup controller

let currentScrapedJob = null;
const DOMAIN = 'http://localhost:3000'; // Development default domain (can be updated to production)

// Elements
const loginView = document.getElementById('login-view');
const clipperView = document.getElementById('clipper-view');
const successView = document.getElementById('success-view');
const errorBanner = document.getElementById('error-banner');

const tokenInput = document.getElementById('auth-token-input');
const saveTokenBtn = document.getElementById('save-token-btn');

const clipBtn = document.getElementById('clip-btn');
const saveJobBtn = document.getElementById('save-job-btn');
const disconnectBtn = document.getElementById('disconnect-btn');

const titleVal = document.getElementById('job-title-val');
const companyVal = document.getElementById('job-company-val');
const urlVal = document.getElementById('job-url-val');
const descWords = document.getElementById('job-desc-words');
const scrapedContent = document.getElementById('scraped-content');
const noScrapedMsg = document.getElementById('no-scraped-msg');

const successDoneBtn = document.getElementById('success-done-btn');

// 1. Initial State Sync
document.addEventListener('DOMContentLoaded', () => {
  chrome.storage.local.get(['mycvfriend_token'], (result) => {
    if (result.mycvfriend_token) {
      showView('clipper');
      // Proactively trigger a clip scan when popup is loaded!
      triggerPageClip();
    } else {
      showView('login');
    }
  });
});

// View switcher helper
function showView(view) {
  loginView.classList.add('hidden');
  clipperView.classList.add('hidden');
  successView.classList.add('hidden');
  errorBanner.classList.add('hidden');

  if (view === 'login') {
    loginView.classList.remove('hidden');
  } else if (view === 'clipper') {
    clipperView.classList.remove('hidden');
  } else if (view === 'success') {
    successView.classList.remove('hidden');
  }
}

function showError(msg) {
  errorBanner.innerText = msg;
  errorBanner.classList.remove('hidden');
}

// 2. Auth Flow Handler
saveTokenBtn.addEventListener('click', () => {
  const token = tokenInput.value.trim();
  if (!token) {
    showError('Please paste a valid access token.');
    return;
  }

  chrome.storage.local.set({ mycvfriend_token: token }, () => {
    tokenInput.value = '';
    showView('clipper');
    triggerPageClip();
  });
});

disconnectBtn.addEventListener('click', () => {
  chrome.storage.local.remove(['mycvfriend_token'], () => {
    currentScrapedJob = null;
    saveJobBtn.disabled = true;
    showView('login');
  });
});

// 3. Clip Page details handler
clipBtn.addEventListener('click', triggerPageClip);

function triggerPageClip() {
  setErrorBannerHidden();
  clipBtn.disabled = true;
  clipBtn.innerText = '🔍 Scanning page...';

  // Query active tab
  chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
    if (!tabs || tabs.length === 0) {
      clipBtn.disabled = false;
      clipBtn.innerText = '🔍 Scan Page Details';
      showError('Could not find active browser tab.');
      return;
    }

    const tab = tabs[0];
    
    // Check if on correct target domains
    const url = tab.url || '';
    if (!url.includes('linkedin.com') && !url.includes('indeed.com') && !url.includes('glassdoor.com') && !url.includes('glassdoor.co.in')) {
      clipBtn.disabled = false;
      clipBtn.innerText = '🔍 Scan Page Details';
      showError('Please navigate to a LinkedIn, Indeed, or Glassdoor job vacancy details page.');
      return;
    }

    // Send scraping message to content.js
    chrome.tabs.sendMessage(tab.id, { action: 'clip_job' }, (response) => {
      clipBtn.disabled = false;
      clipBtn.innerText = '🔍 Scan Page Details';

      if (chrome.runtime.lastError) {
        console.error(chrome.runtime.lastError);
        showError('Please refresh the job page and try scanning again.');
        return;
      }

      if (response && response.success) {
        currentScrapedJob = response.data;
        renderScrapedJob(response.data);
      } else {
        showError(response ? response.error : 'Failed to clip job posting from current page.');
      }
    });
  });
}

function setErrorBannerHidden() {
  errorBanner.classList.add('hidden');
}

function renderScrapedJob(data) {
  titleVal.innerText = data.jobTitle || 'N/A';
  companyVal.innerText = data.company || 'N/A';
  urlVal.innerText = data.jobUrl || 'N/A';
  urlVal.href = data.jobUrl || '#';
  
  const words = data.jobDescription ? data.jobDescription.split(/\s+/).length : 0;
  descWords.innerText = words;

  scrapedContent.classList.remove('hidden');
  noScrapedMsg.classList.add('hidden');
  saveJobBtn.disabled = false;
}

// 4. Save Job to dashboard handler
saveJobBtn.addEventListener('click', () => {
  if (!currentScrapedJob) return;

  saveJobBtn.disabled = true;
  saveJobBtn.innerText = '📥 Logging job...';
  setErrorBannerHidden();

  chrome.storage.local.get(['mycvfriend_token'], (result) => {
    const token = result.mycvfriend_token;
    if (!token) {
      showView('login');
      return;
    }

    // Send save command directly or via service worker
    fetch(`${DOMAIN}/api/extension/save-job`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify(currentScrapedJob)
    })
    .then(async (res) => {
      saveJobBtn.disabled = false;
      saveJobBtn.innerText = '📥 Save to myCVpal Pipeline';

      if (!res.ok) {
        const errObj = await res.json();
        throw new Error(errObj.error || 'Failed to save job application.');
      }

      showView('success');
    })
    .catch((err) => {
      saveJobBtn.disabled = false;
      saveJobBtn.innerText = '📥 Save to myCVpal Pipeline';
      showError(err.message || 'Server request failed.');
    });
  });
});

successDoneBtn.addEventListener('click', () => {
  currentScrapedJob = null;
  saveJobBtn.disabled = true;
  titleVal.innerText = '-';
  companyVal.innerText = '-';
  urlVal.innerText = '-';
  urlVal.href = '#';
  descWords.innerText = '0';
  scrapedContent.classList.add('hidden');
  noScrapedMsg.classList.remove('hidden');
  showView('clipper');
  triggerPageClip();
});
