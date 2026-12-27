// content.js: Scrapes job details from LinkedIn, Indeed, and Glassdoor

// Listen for messages from popup
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'clip_job') {
    try {
      const data = scrapeJobData();
      sendResponse({ success: true, data: data });
    } catch (err) {
      console.error('myCVpal Clip Error:', err);
      sendResponse({ success: false, error: err.message || 'Scrape operation failed.' });
    }
  }
  return true;
});

// Main scraping logic
function scrapeJobData() {
  const url = window.location.href;
  let company = '';
  let jobTitle = '';
  let jobDescription = '';

  if (url.includes('linkedin.com')) {
    // 1. LINKEDIN SCRAPER
    jobTitle = getElementText([
      '.job-details-jobs-unified-top-card__job-title',
      '.jobs-unified-top-card__job-title',
      'h1.t-24',
      '.jobs-details-panel h2'
    ]);

    company = getElementText([
      '.job-details-jobs-unified-top-card__company-name a',
      '.jobs-unified-top-card__company-name',
      '.jobs-unified-top-card__company-name a',
      '.job-details-jobs-unified-top-card__company-name'
    ]);

    jobDescription = getElementText([
      '#job-details',
      '.jobs-description__content',
      '.jobs-box__html-content',
      '.jobs-description'
    ]);

  } else if (url.includes('indeed.com')) {
    // 2. INDEED SCRAPER
    jobTitle = getElementText([
      '.jobsearch-JobInfoHeader-title',
      'h1.jobsearch-JobInfoHeader-title',
      'h1'
    ]);

    company = getElementText([
      '.jobsearch-InlineCompanyRating-companyHeader a',
      '.jobsearch-InlineCompanyRating-companyHeader',
      '.jobsearch-CompanyReview--inline',
      '[data-company-name="true"]'
    ]);

    jobDescription = getElementText([
      '#jobDescriptionText',
      '.jobsearch-JobComponent-description'
    ]);

  } else if (url.includes('glassdoor.com') || url.includes('glassdoor.co.in')) {
    // 3. GLASSDOOR SCRAPER
    jobTitle = getElementText([
      '.job-title',
      '[data-test="job-title"]',
      'h1.JobDetails_jobTitle__y9g20',
      'h1'
    ]);

    company = getElementText([
      '.employer-name',
      '[data-test="employer-name"]',
      '.JobDetails_employerName__A995C',
      '.employerName'
    ]);

    jobDescription = getElementText([
      '.jobDescriptionContent',
      '#JobDescriptionContainer',
      '.JobDetails_jobDescription__uW_fK'
    ]);
  }

  // Robust generic fallbacks if specific selectors failed
  if (!jobTitle) {
    const h1 = document.querySelector('h1');
    jobTitle = h1 ? h1.innerText.trim() : document.title.split('|')[0].trim();
  }

  if (!company) {
    // Infer company from page headers or title
    const docTitle = document.title;
    if (docTitle.includes(' at ')) {
      company = docTitle.split(' at ')[1].split('|')[0].trim();
    } else {
      company = 'Unknown Company';
    }
  }

  if (!jobDescription) {
    jobDescription = 'No description scraped. Please paste the job description manually inside the tracker.';
  }

  return {
    company: company.replace(/\n/g, ' ').replace(/\s+/g, ' ').trim(),
    jobTitle: jobTitle.replace(/\n/g, ' ').replace(/\s+/g, ' ').trim(),
    jobUrl: url,
    jobDescription: jobDescription.trim()
  };
}

// Selector search helper
function getElementText(selectors) {
  for (const selector of selectors) {
    const el = document.querySelector(selector);
    if (el) {
      // Return innerText or textContent cleanly
      const text = el.innerText || el.textContent;
      if (text && text.trim().length > 0) {
        return text.trim();
      }
    }
  }
  return '';
}

// ----------------------------------------------------
// FLOATING WIDGET INJECTION
// ----------------------------------------------------
function injectFloatingButton() {
  // Avoid injecting duplicates
  if (document.getElementById('mycvfriend-floating-widget')) return;

  const btn = document.createElement('button');
  btn.id = 'mycvfriend-floating-widget';
  btn.innerText = '✦ Save to myCVpal';
  
  // Style in absolute state-of-the-art dark mesh mode matching web app
  Object.assign(btn.style, {
    position: 'fixed',
    bottom: '24px',
    right: '24px',
    zIndex: '999999',
    backgroundColor: '#0f1115',
    color: '#fff',
    border: '1px solid #1e293b',
    borderRadius: '10px',
    padding: '10px 16px',
    fontSize: '12px',
    fontWeight: 'bold',
    cursor: 'pointer',
    boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.4), 0 0 1px 1px rgba(79, 70, 229, 0.2)',
    transition: 'all 0.2s ease-in-out',
    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif'
  });

  // Animations
  btn.addEventListener('mouseenter', () => {
    btn.style.transform = 'translateY(-2px) scale(1.02)';
    btn.style.borderColor = '#4f46e5';
    btn.style.boxShadow = '0 12px 30px -5px rgba(79, 70, 229, 0.3)';
  });

  btn.addEventListener('mouseleave', () => {
    btn.style.transform = 'translateY(0) scale(1)';
    btn.style.borderColor = '#1e293b';
    btn.style.boxShadow = '0 10px 25px -5px rgba(0, 0, 0, 0.4), 0 0 1px 1px rgba(79, 70, 229, 0.2)';
  });

  // Action Click
  btn.addEventListener('click', () => {
    btn.disabled = true;
    btn.innerText = '✦ Scraping details...';

    try {
      const jobData = scrapeJobData();

      // Send to background service worker background.js to handle DB POST
      chrome.runtime.sendMessage({ action: 'save_scraped_job', data: jobData }, (response) => {
        btn.disabled = false;
        btn.innerText = '✦ Save to myCVpal';

        if (response && response.success) {
          showFloatingToast(`Job at ${jobData.company} saved!`);
        } else {
          const errMsg = response ? response.error : 'Access token not configured. Please open extension popup to log in.';
          alert(`myCVpal Clipper Warning: ${errMsg}`);
        }
      });
    } catch (err) {
      btn.disabled = false;
      btn.innerText = '✦ Save to myCVpal';
      alert('Failed to automatically clip this page.');
    }
  });

  document.body.appendChild(btn);
}

// Injected confirmation toast helper
function showFloatingToast(msg) {
  const toast = document.createElement('div');
  toast.innerText = msg;
  Object.assign(toast.style, {
    position: 'fixed',
    bottom: '80px',
    right: '24px',
    zIndex: '999999',
    backgroundColor: '#10b981',
    color: '#fff',
    borderRadius: '8px',
    padding: '8px 16px',
    fontSize: '11px',
    fontWeight: 'bold',
    boxShadow: '0 4px 12px rgba(0,0,0,0.3)',
    fontFamily: 'sans-serif',
    opacity: '0',
    transition: 'all 0.3s ease-in-out'
  });

  document.body.appendChild(toast);
  
  // Fade in
  setTimeout(() => {
    toast.style.opacity = '1';
  }, 100);

  // Fade out and destroy
  setTimeout(() => {
    toast.style.opacity = '0';
    setTimeout(() => {
      document.body.removeChild(toast);
    }, 300);
  }, 2500);
}

// Inject on load
if (document.readyState === 'complete' || document.readyState === 'interactive') {
  injectFloatingButton();
} else {
  window.addEventListener('DOMContentLoaded', injectFloatingButton);
}
