# myCVpal Chrome Extension Job Clipper

The myCVpal Job Clipper is a powerful, custom-built Manifest V3 browser extension designed to clip and save job vacancies directly from **LinkedIn**, **Indeed**, and **Glassdoor** into your **Saved** column of your myCVpal Application Pipeline board.

---

## 🛠 How to Install in Chrome

Follow these simple steps to load the extension locally in developer mode:

1. **Open Extension Settings**:
   - Open Google Chrome.
   - Navigate to `chrome://extensions/` by typing it into your address bar, or click the **Puzzle Piece icon** (Extensions) in the top-right corner of Chrome and select **Manage Extensions**.
2. **Enable Developer Mode**:
   - In the top-right corner of the Extensions page, toggle the **Developer mode** switch to **ON**.
3. **Load the Unpacked Folder**:
   - Click the **Load unpacked** button in the top-left corner.
   - Select the folder named `/chrome-extension` from the local workspace:
     `c:\Users\kabin\OneDrive\Desktop\Resume Builder\chrome-extension`
4. **Pin the Extension**:
   - Click the **Puzzle Piece icon** in your browser bar, find **myCVpal Clipper**, and click the **Pin icon** to keep it easily visible.

---

## 🔑 How to Synchronize Your Account

To authenticate the extension and connect it to your personal workspace database:

1. Log into your **myCVpal** web application locally (running at `http://localhost:3000`).
2. Navigate to your **Dashboard**.
3. In the sidebar panel or Settings view, you will find your **Access Token (JWT)** (which is securely managed by Supabase SSR).
4. Click the **myCVpal Clipper** icon in your browser bar to open the popup panel.
5. Paste your copied token inside the password input field and click **Connect Clipper**.

---

## 💼 How to Clip Job Openings

You have two simple ways to save jobs:

### Method A: Using the extension Popup
1. Navigate to any job opening detail page on LinkedIn, Indeed, or Glassdoor.
2. Click the **myCVpal Clipper** icon in your browser bar.
3. Click the **🔍 Scan Page Details** button. The clipper will scrape the job title, company name, url, and full job description in real-time!
4. Click **📥 Save to myCVpal Pipeline**.

### Method B: Using the injected floating button
1. When browsing job vacancy detail pages, you will notice a custom, glassmorphic **✦ Save to myCVpal** button floating in the bottom-right corner.
2. Click **✦ Save to myCVpal** directly on the web page.
3. The content script will parse the page and sync it directly in the background. A green **✓ Job saved!** toast notification will pop up.
