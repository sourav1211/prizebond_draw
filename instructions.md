# instruction No. 1
# instruction date: 01-07-2026

hello i am new to you, i want to create a simple project which will created for matching a a ticket with draw number, I will give you some specification for your.
- first make a BRS for me according to followings:
-project showld be as simple as possible.
-only with html css and js which i can run from android mobile.
-frameword should be bootstrap, vuejs version 2.*.*, 
-my main goal is there will some number on google excel sheet, which will admin, and a login user google excel sheet where also have some number , this software call both number list and find which numbers will match from admin sheet according to user sheet.
- it shoud be free, and shoukd not have any limit to click or generation.
-should have pdf to text convertor where only found number and store.
-have some option to input admin number, and also have some option to input user numbers.
-user can see the admin number list, and also can see the user number list.
- actually this software for bangladesh bank 100 taka prizebond draw. my father have lot of prizebond, but he unable to match one by one when new draw result published. so my target is i will upload every published result pdf and upload it into my google excel sheet. my father will upload his own serial number into his google excel sheet. if he hit to match all the result, the system match my fathers every number with my number list, if matched one or more number from my list, then system will display which one or more number will got the prize and which amount.
-google excel sheet insert update delete will performeted from js axios.
-first tell me about my plan, is it possible or not?
- if yes then start to make a brs after i permit

# instruction No. 02
# instruction date: 09-07-2026

do you remember my BRS file please update that file as following.

- now we divert our idea from google sheet to firebase, so update BRS accordingly
- i use my father as an example , actually i want to learn you that, this software should be as simple as possible,
​- this should have two category user, 1. admin user (which is me) and ganaral user (non-admin)
- different ui for admin and general user
- application have a login screen first
- admin user and general user should be permited for different kinds of page view.
- admin user can create a general user or can create another admin user or can update a user 
- admin user can upload a pdf which provided by bangladesh bank (see the example from https://www.bb.org.bd/en/index.php/Investfacility/prizebond link.) 
- admin can also insert draw number single or multiple at a time
- you should give an option when insert the draw number, that is, draw date with month and year, and numbers also should categorize with draw month and draw year in different column.

# instruction No. 03
# instruction date: 09-07-2026

## Technology Change
- Divert from Google Sheets → Firebase Firestore as database
- Firebase Auth not used — simple userName/password check against users collection

## User Roles
- Admin User (me) — full access
- General User (non-admin, e.g. father) — limited access
- Login screen first → check userIsAdmin → show different UI per role
- Admin can create/update users (admin or general)

## All Tables — Complete Structure

### 1. users (prefix: user)
Columns: userId (autoId), userName, userEmail, userPassword, userIsAdmin (bool)

### 2. drawMonthYear (prefix: draw)
Columns: drawMonthYearId (autoId), drawMonth (বাংলা), drawYear (বাংলা), drawPublishDate (dd-mm-yyyy), drawExpireDate (dd-mm-yyyy, +2 years from publish), drawNumber (e.g. "৯৮ তম"), drawIsValid (0/1 default 1), drawInsertDate, drawUpdateDate, drawInsertBy, drawUpdateBy
- Unique constraint: drawMonth + drawYear
- Every new draw publishes 3 months after current draw

### 3. drawNumbers (prefix: draw)
Columns: drawId (autoId), drawMonthYearId (FK to drawMonthYear), drawSerialNumber ( e.g. "94048576"), drawSerialNumberSequence (বাংলা prefix, e.g. "খ ঘ"), drawPrizeTier , drawAmount (number), drawInsertDate, drawUpdateDate, drawInsertBy, drawUpdateBy

### 4. userBonds (prefix: bond)
Columns: bondId (autoId), bondUserId (FK to users), bondSerialNumber , bondSerialNumberSequence (বাংলা prefix), bondLabelDay (বাংলা), bondLabelMonth (বাংলা), bondLabelYear (বাংলা), bondLabelDate (auto combined from day+month+year with space), bondLabelBankName, bondLabelBankLocation, bondDbId (auto: first 3 chars of location uppercase + 5-digit sequential, e.g. DHA00001, RAJ00004), bondOwnerEmail, bondOwnerName, bondIsActive (0/1 default 1), bondIsGotPrize (0/1 default 0), bondDrawNumbersId ("" default), bondIsEncashThePrize (0/1 default 0), bondCashEncashDate ("" default), bondInsertDate, bondUpdateDate, bondInsertBy, bondUpdateBy

### 5. bondWonDetails (prefix: won)
Columns: wonId (autoId), wonUserId (FK), wonBondId (FK), wonBondDbId, wonDrawNumbersId (FK), wonSerialNumber, wonSerialNumberSequence, wonPrizeTier, wonPrizeAmount, wonMatchDate (dd-mm-yyyy), wonIsEncashed (0/1 default 0), wonEncashDate ("" default), wonInsertDate, wonUpdateDate, wonInsertBy, wonUpdateBy

### 6. drawBondMatchingHistory (prefix: history)
Columns: historyId (autoId), historyUserBondsId (FK to userBonds), historyDrawMonthYearId (FK to drawMonthYear), historyDate (dd-mm-yyyy), historyInsertDate, historyInsertBy

## Naming Conventions
- All insertBy/updateBy store userId from users table (relational)
- All tables except users have insertDate, updateDate, insertBy, updateBy

## bondLabelDate Input
- UI: 3 Bengali dropdowns (Day 1-31, Month জানুয়ারী-ডিসেম্বর, Year)
- Stores 4 columns: bondLabelDay, bondLabelMonth, bondLabelYear, bondLabelDate (auto-combined)

## bondDbId Auto-generation
- First 3 chars of location uppercase + 5-digit sequential (e.g. Dhaka → DHA00001, Rajshahi → RAJ00001)
- Query last existing bondDbId for that location prefix, increment by 1
- Father writes this DbId on physical bond paper with pencil for easy search later

## Match Flow
1. User selects a drawMonthYear → clicks Match All
2. Fetch userBonds WHERE bondIsActive = 1
3. Exclude bonds already in drawBondMatchingHistory for this drawMonthYear
4. Only unmatched bonds checked against drawNumbers (for this drawMonthYear)
5. If match found → INSERT into bondWonDetails + UPDATE userBonds (bondIsActive=0, bondIsGotPrize=1, bondDrawNumbersId=matched drawId)
6. Every checked bond (matched or not) → INSERT into drawBondMatchingHistory
7. User can later update bondIsEncashThePrize=1 and bondCashEncashDate when prize encashed

## Dashboard

### Admin Dashboard (2 cards)
| Card | Logic |
|---|---|
| Total User Count | COUNT(users) |
| Total DrawMonthYear Count | COUNT(drawMonthYear) |

### General User Dashboard (3 cards)
| Card | Logic |
|---|---|
| Total Active Bond | COUNT(userBonds WHERE bondIsActive=1) |
| Pending to Match | COUNT(drawMonthYear WHERE at least 1 userBond has no history entry for that drawMonthYear) |
| Total Win | COUNT(userBonds WHERE bondIsGotPrize=1) |

### Pending Card Drill-down (2 levels)
Level 1 — Click Pending card → table:
| drawMonthYear | Draw Number | Total Draw Count | Total Bond Count | Pending Bond Count | Action |
|---|---|---|---|---|---|
| ০৩/২০২৬ | ৯৮ তম | 250 | 80 | 0 | Details |
| ০৬/২০২৬ | ৯৯ তম | 250 | 80 | 3 | Details |
| ০৯/২০২৬ | ১০০ তম | 300 | 80 | 4 | Details |

Every row has Details button (no restriction, even 0 pending).

Level 2 — Click Details → All bonds list with ✓ (in history) or ✗ (pending) for that drawMonthYear

## PDF Upload (Admin)
- Admin uploads Bangladesh Bank prize bond PDF
- Extract text via pdf.js
- Parse Bengali digit serial numbers and Bengali prefix
- Store into drawNumbers under selected drawMonthYear
- Admin can also input single or multiple numbers manually

## Admin Features
- User management (create/update admin or general users)
- Draw management (create drawMonthYear, upload PDF, input draw numbers)
- View dashboard with 2 cards and drill-down
- View all data

## General User Features
- Add/view/delete own bonds
- Match against draw numbers
- View results (matched numbers, prize tier, amount)
- Update encashment status
- View dashboard with 3 cards and drill-down

# instruction No. 04
# instruction date: 10-07-2026

## Login Method
- Login with userName + password (NOT email)
- userEmail is optional field, userName is mandatory and unique
- users table has NO insertDate/updateDate/insertBy/updateBy columns

## Platform
- Runs on any browser: Android, iOS, Desktop
- NOT a single HTML file — project uses separate files

## Project File Structure
```
prizebond-draw/
├── index.html                 ← Main HTML
├── css/
│   └── style.css              ← Custom styles
├── js/
│   ├── app.js                 ← Vue.js app logic
│   ├── firebase-config.js     ← Firebase init
│   └── lib/                   ← Downloaded libraries (no CDN)
│       ├── vue.min.js
│       ├── bootstrap.min.css
│       ├── bootstrap.bundle.min.js
│       ├── pdf.min.js
│       ├── pdf.worker.min.js
│       ├── firebase-app-compat.js
│       └── firebase-firestore-compat.js
├── firebase.json
└── .firebaserc
```

## No CDN
- All libraries downloaded locally into js/lib/
- No external CDN dependencies
- App works offline once loaded (except Firebase Firestore calls)

## Firebase Hosting
- Deploy via: firebase init hosting → firebase deploy
- Live URL: https://prizebond-draw.web.app

## PDF Upload Flow (Updated)
1. Upload PDF → pdf.js extracts text
2. Convert Bengali digits to English digits + extract Bengali prefix
3. Show editable preview table (admin can fix wrong scans)
4. Admin clicks "Confirm" → data saved to drawNumbers

## Data Format
- drawSerialNumber: English digits (e.g. "94048576")
- bondSerialNumber: English digits (e.g. "94048576")
- drawSerialNumberSeries / bondSerialNumberSequence: Bengali prefix/series (e.g. "খ ঘ")
- All other Bangla fields: Bengali script

---

# instruction No. 05
# instruction date: 10-07-2026

## Field Renames
- `drawSerialNumberSequence` → `drawSerialNumberSeries` (DB field name and all code references)
- UI labels: "প্রিফিক্স" → "সিরিজ" (everywhere — draw preview, draw view, bond table, pending details)
- UI labels: "সিরিয়াল" → "বন্ড নম্বর" (on bond pages — table header, form label)

## Draw Number Entry — Tabbed Interface
The "ড্র নম্বর" screen now has two tabs:
1. **PDF আপলোড** — Upload PDF, extract numbers via pdf.js, show editable preview (includes series/prefix from PDF)
2. **ম্যানুয়াল ইনপুট** — Two sub-modes:
   - **একক (Single)**: One text input + "যোগ করুন" button
   - **একাধিক (Multiple)**: Dynamic input fields via "+ আরো যোগ করুন" button, "সব যোগ করুন" button to add all at once
   - **No series field in manual input** — only the number is entered

## Bond — Edit & Reject
- **Edit**: Click "এডিট" button on any active bond row → opens bond modal with pre-filled data → save updates the bond document (keeps bondDbId, userId, etc.)
- **Reject**: Click "রিজেক্ট" button → opens reason modal → must enter a reason → bond becomes inactive (`bondIsActive=0`) with `bondRejectReason` stored
- Rejected bonds show "রিজেক্ট" badge with reason as tooltip
- New DB field: `bondRejectReason` (string) on `userBonds` collection

## View Screen — "নতুন নম্বর দিন" Button
On the সংরক্ষিত ড্র নম্বর (view) screen, a "নতুন নম্বর দিন" button is added that navigates back to the add-numbers screen for the same draw.

---

# instruction No. 06
# instruction date: 10-07-2026

## Manual Draw Number Input — Redesigned
- Removed একক/একাধিক radio toggle
- Now shows 3 input fields: **সিরিয়াল** (text), **প্রাইজ** (dropdown), **টাকা** (number)
- **যোগ করুন** button adds to preview
- On add: সিরিয়াল resets to empty, প্রাইজ and টাকা retain their values
- Preview table no longer shows সিরিজ column (data still saved to DB as empty string)
- Preview table has pagination (50 per page)

## Sidebar Label Change
- "ম্যাচ" → "ফলাফল যাচাই"

## All Tables — Pagination, Search, Export
Every data table now includes:
- **Search** input field (filters by key columns)
- **Excel** export button (exports visible table to .xls file)
- **Pagination** controls (page numbers, per-page selector: 5/10/25/50)
- **SL column** (sequential number per page)

## Bond Modal — Fields Updated
- **বন্ড নম্বর**: text input (supports leading zeros)
- **সিরিজ removed**: replaced with 2 dropdowns:
  - **সিরিজের প্রথম অক্ষর**: loaded from `bondSeries` where `isFirst=true`, ordered by `orderBy`
  - **সিরিজের দ্বিতীয় অক্ষর**: loaded from `bondSeries` ordered by `orderBy`
  - Selected values are combined with space and stored in `bondSerialNumberSequence`
- **লোকেশন**: dropdown loaded from `bondLabelLocation` collection (10 locations)
- **মালিকের নাম**: auto-filled from logged-in user's `userName`

## New Collections

### `bondSeries` (auto-seeded on first load)
| seriesName | isFirst | orderBy |
|---|---|---|
| ক | true | 1 |
| খ | true | 2 |
| ... | ... | ... |
| অ | false | 38 |
| ... | ... | ... |

### `bondLabelLocation` (auto-seeded on first load, ALL CAPS)
| locationName |
|---|
| BARISHAL |
| BOGURA |
| CHATTOGRAM |
| DHAKA |
| KHULNA |
| MYMENSINGH |
| RAJSHAHI |
| RANGPUR |
| SADARGHAT |
| SYLHET |

## Username Validation
- Username cannot contain spaces (validated on save)

---

# instruction No. 07
# instruction date: 18-07-2026

## Overview — Project Migration: Single-Page → Feature-Wise Multi-Page
The project is being migrated from a single Vue.js 2 SPA (`index.html` + `app.js`) to a feature-wise multi-page structure. Every screen/feature becomes an individual HTML page with its own JS file. Common elements (header, footer, interceptor) are shared across all pages.

## Instructions

### 7.1 — Create Three Directories
Create three directories in the project root:
- `common/` — shared UI components and shared JS logic
- `admin/` — admin-only pages
- `general/` — general-user-only pages

### 7.2 — Feature-Wise HTML Pages with Individual JS Files
Extract each of the 12 screens into its own `.html` page, each with a matching `.js` file. Full file list:

| # | Screen | HTML File | JS File |
|---|--------|-----------|---------|
| 1 | Login | `login.html` | `js/login.js` |
| 2 | Admin — Dashboard | `admin/dashboard.html` | `admin/dashboard.js` |
| 3 | Admin — Draws | `admin/draws.html` | `admin/draws.js` |
| 4 | Admin — Draw Numbers List | `admin/draw-numbers-list.html` | `admin/draw-numbers-list.js` |
| 5 | Admin — Draw Numbers (Add) | `admin/draw-numbers.html` | `admin/draw-numbers.js` |
| 6 | Admin — Draw Numbers View | `admin/draw-numbers-view.html` | `admin/draw-numbers-view.js` |
| 7 | Admin — Users | `admin/users.html` | `admin/users.js` |
| 8 | General — Dashboard | `general/dashboard.html` | `general/dashboard.js` |
| 9 | General — Bonds | `general/bonds.html` | `general/bonds.js` |
| 10 | General — Match Results | `general/match.html` | `general/match.js` |
| 11 | General — Pending Drilldown | `general/pending-drilldown.html` | `general/pending-drilldown.js` |
| 12 | General — Pending Details | `general/pending-details.html` | `general/pending-details.js` |

### 7.3 — Header & Footer for Common Activity
Create:
- `common/header.html` — top bar, sidebar (navigation drawer), and shared navigation HTML
- `common/footer.html` — closing tags, shared scripts

Note: The navigation drawer (sidebar + top bar) lives in `header.html`, NOT in individual pages.

### 7.4 — Import Header & Footer Into All Pages
Every `.html` page must load `common/header.html` and `common/footer.html` via JavaScript (fetch + inject) at page load.

### 7.5 — Common JS Interceptor for Loading
Create `common/common.js` with:
- Firebase initialization (moved from `js/firebase-config.js`)
- A loading spinner (built into JS, not HTML) that shows/hides via an interceptor
- Every page has data fetch triggers on landing/load — the interceptor automatically shows the spinner before any request and hides it after, no manual `.loading = true/false` needed per page
- Shared utility functions (Bengali number conversion, pagination, search, export to Excel)
- Auth state check — redirect to login if not authenticated
- Role-based routing — after login, redirect to the appropriate dashboard

### 7.6 — Keep Project Functional
The current project works. The migration must preserve all existing functionality:
- All admin features (user mgmt, draw mgmt, PDF upload, number input)
- All general user features (bond CRUD, match, results, encash)
- Pagination, search, export on all tables
- All modals and drill-down flows
- Bengali number formatting
- Local libraries (no CDN)

### 7.7 — Post-Login Role-Based Dashboard
`login.html` is a standalone fresh page — only login materials, no header, no footer, no sidebar. It authenticates the user. After successful login:
- Admin → redirect to `admin/dashboard.html`
- General user → redirect to `general/dashboard.html`

All other pages must check auth state on load and redirect to `login.html` if not logged in.

### 7.8 — Page-to-Page Data Passing via URL Query Parameters
Pass identifiers (drawId, bondId, userId, etc.) between pages via URL query parameters, e.g. `draw-numbers.html?drawId=xxx`. Pages read these from `window.location.search` on load. No request body or POST form navigation.

### 7.9 — Vue.js 2 on Every Page
Every page has its own `new Vue({...})` instance. Vue.js is injected via `common/footer.html` (after header/footer DOM is ready) or loaded in the page head. The user is comfortable with Vue.js 2 and needs it for easy future edits.

### 7.10 — CSS Structure
Three layers of CSS per page:
1. **Library CSS** — loaded from `js/lib/` or CDN-free local files (Bootstrap, etc.) — separate from project CSS
2. **Global project CSS** — `css/style.css` — only the project's own styles (layout, colors, components)
3. **Page-specific `<style>` tag** — inline `<style></style>` in each HTML page for extra page-specific overrides

Dashboard pages may use different/dashboard-specific styles (in their own `<style>` tag or as overrides).

### 7.11 — Mobile Responsive & Scrollable
Every page must be mobile-responsive and scrollable (no fixed-height overflow hidden). Use Bootstrap's responsive grid, and ensure sidebar/nav collapses on small screens.

### 7.12 — Shared Utility Files in `common/`

Create three shared JS files in `common/`:

**7.12.1 — `common/constraintUrl.js`**
Stores all Firestore collection paths and document reference URLs used for data fetch and CRUD operations. Every page reads its endpoint from this file — no hardcoded paths in page JS.

**7.12.2 — `common/utils.js`**
Useful JavaScript prototypes and helper functions available to every page, e.g.:
- `findBy(id, array)` — find item by id in an array
- `findBy(id, name, array)` — find item where field `name` matches `id`
- Other reusable utilities (date formatting, Bengali conversion, etc.)

**7.12.3 — `common/constraints.js`**
Contains all label/column header key-value mappings. Each Vue instance imports these into its `labels` field and uses them to display label text on the page (following the label structure from the example code).

### 7.13 — Modern Template Design
Use a clean, modern template for the entire project — nav bar, sidebar drawer, footer, buttons, cards, tables. Professional look, not default Bootstrap.

### 7.13 — Login Page Background Animation
Add a soft aerospace-themed animation to `login.html` background (e.g. floating stars, gentle nebula, or orbiting particles). Keep it lightweight — no heavy libraries. Pure CSS or minimal canvas.

### 7.14 — Modals Belong to Their Page
Each modal (user form, draw form, bond form, reject reason, bond detail, etc.) lives inside the HTML page where it is used, NOT in header/footer or a shared file.

---

# instruction No. 08
# instruction date: 18-07-2026

## Layout Fix — #pageApp Nested Inside #mainContent

The original multi-page approach injected `header.html` into `#headerContainer` and `footer.html` (closing divs) into `#footerContainer`. This left `#pageApp` outside `.main-content`, breaking the flex layout — the `.main-content` div was empty while page content was a sibling outside it.

### Fix (in `common/page-init.js`)
After header/footer are injected into their containers, `page-init.js` moves `#pageApp` into `#mainContent`:
```js
var mc = document.getElementById('mainContent');
var pa = document.getElementById('pageApp');
if (mc && pa) mc.appendChild(pa);
```
This nests page content properly inside `.app-layout` > `.main-content`.

### CSS Additions (`css/style.css`)
- `#headerContainer { height: 100% }` — gives height context so `.app-layout`'s `calc(100% - 50px)` resolves correctly
- `.main-content` → `display: flex; flex-direction: column;`
- `#pageApp { flex: 1; display: flex; flex-direction: column; }`
- `#pageApp > * { flex: 1; }` — content div inside pageApp fills available height

## Footer — "Developed by : S.M.FAZLE RABBI"
A sticky footer is created dynamically in `page-init.js` after moving `#pageApp`:
```js
var ft = document.createElement('div');
ft.className = 'app-footer';
ft.textContent = 'Developed by : S.M.FAZLE RABBI';
mc.appendChild(ft);
```

### Behavior
- **Content short** (e.g. dashboard with few cards): `#pageApp` expands (flex: 1), pushes footer to viewport bottom
- **Content long** (e.g. table with many rows): scroll within `.main-content` reveals footer naturally after all content
- Works on mobile and desktop — no media queries needed, pure CSS flex

### CSS
```css
.app-footer {
  flex-shrink: 0;
  text-align: center;
  padding: 10px 16px;
  font-size: 0.8rem;
  color: #6c757d;
  background: #fff;
  border-top: 1px solid #dee2e6;
}
```

## Earlier Fixes (Also Applied)

### serve.json — Disable Clean URLs
File `serve.json` in project root with `"cleanUrls": false` prevents `npx serve` from stripping `.html` extensions and query parameters from URLs. Without this, `serve` removes the `.html` and drops query params like `?drawId=xxx`, breaking page navigation.

### firebase.json — Remove Rewrites Rule
The `"rewrites"` section pointing all routes to `/index.html` was removed. This rule existed from the old SPA era — it routed every URL to the single `index.html` app. With multi-page architecture, each `.html` file must be served directly. Removing rewrites fixed the white-page issue where the old SPA was loading instead of individual pages.

### page-init.js — Syntax Error Fix
An extra closing brace `}` on line 93 of `page-init.js` caused `Uncaught SyntaxError: missing ) after argument list`. Removed the stray `}` — the function expression closes correctly at the end of the IIFE.

### Sidebar Link Underline
Added `text-decoration: none` to `.menu-item` CSS to remove the default blue underline on sidebar anchor links.

All paths (sidebar `href`, `fetch()` URLs, `window.location.href` redirects) use absolute paths (leading `/`) so links work from any subdirectory page (e.g. `/admin/draws.html`, `/common/header.html`, `/login.html`).

---

## Notes
- `footer.html` no longer used (was just closing div tags — setting them as innerHTML had no DOM effect since partial closing tags are parsed as text by the browser)
- Login page (`login.html`) does NOT call `pageReady()` — no header, sidebar, or footer injected
- All other pages call `pageReady()` in their JS file → get header + footer automatically

---

# instruction No. 09
# instruction date: 18-07-2026

## New Collection: userBondBeneficiary

Create a new Firestore collection `userBondBeneficiary` with these columns:

| Column | Type | Description |
|---|---|---|
| id | autoId | Firestore auto-generated |
| userId | string | FK → users.userId |
| beneficiaryName | string | Name of the beneficiary |
| isActive | 0/1 | 1 = active, 0 = inactive |
| insertDate | string | dd-mm-yyyy hh:mm AM |
| updateDate | string | dd-mm-yyyy hh:mm AM |
| insertBy | string | userFullName or userName |
| updateBy | string | userFullName or userName |

## New General User Page: bondBeneficiary.html

Create `general/bondBeneficiary.html` + `general/bondBeneficiary.js`:
- List only the current logged-in user's beneficiaries (filtered by userId)
- Add/Edit modal with: beneficiary name text input, active/inactive toggle (no user selector - userId auto-set from session)
- Delete with confirmation

## Menu & Routing
- Add "বন্ড মালিকানা তালিকা" menu item to general sidebar section in `header.html`
- Add `bondBeneficiary.html` to `menuMap` in `page-init.js` with general menu ID
- Add `userBondBeneficiary: 'userBondBeneficiary'` to `constraintUrl.js`

---

# instruction No. 10
# instruction date: 19-07-2026

## Navbar — Display userFullName Instead of userName
- In `common/page-init.js`, show `userFullName` on navbar (instead of `userName`)
- This resolves Bengali display issues where `userName` might not render correctly

## Auto-Create Beneficiary on New User
- In `admin/users.js`, when a new user is created, auto-create a beneficiary in `userBondBeneficiary` with `beneficiaryName = userFullName` (fire-and-forget, no blocking)
- This ensures every user automatically has a matching beneficiary for bond ownership

## Bond Modal — Collapsible Seal Section
- Bond seal details (day/month/year/bank/location) are now collapsed behind a toggle in `general/bonds.html`
- Toggle: full-width div with "(+) বন্ডের সিলের বিবরণ (যদি প্রয়োজন হয়)"
- Uses Bootstrap collapse — validation no longer requires seal fields

## Bond Modal — Searchable Bank Dropdown
- Bank name field changed from text input to custom searchable dropdown
- All 61 scheduled banks of Bangladesh from `BANGLADESH_BANKS` array in `common/constraints.js`
- Click-outside handler closes dropdown
- Filterable via `bankSearch` input field

## Bond Modal — Beneficiary Dropdown for Owner Name
- Owner name field changed to `<select>` dropdown from `userBondBeneficiary` (filtered by current user)
- Auto-selects the beneficiary matching logged-in user's `userFullName`
- Saves `userBondBeneficiaryId` FK and denormalized `bondOwnerName`

## seedBondSeries() Removed
- `seedBondSeries()` function removed from `common/common.js`
- `loadBondSeries()` reads existing data from DB only — returns empty arrays if collection empty
- No more auto-seeding of `bondSeries` collection on first load

## bondInsertDate Format
- `bondInsertDate` now stored as `dd-mm-yyyy hh:mm AM` (was just `getToday()` which returned `dd-mm-yyyy`)
- Uses the same timestamp pattern as other datetime fields

## historyInsertDate Format
- `historyInsertDate` in `drawBondMatchingHistory` now stored as `dd-mm-yyyy hh:mm AM` (was `getToday()`)

## Match Page — Swal Fixes
- No-match message changed from `alert()` to `Swal.fire()` for better UX
- `winsData` defaulted to `[]` to prevent `.reduce()` crash on undefined

## Draw Numbers View — Remove Series Column
- Removed সিরিজ column header and data cell from the table on `admin/draw-numbers-view.html`
- Updated colspan from 4 to 5 (now 5 columns: #, Serial, Prize, Amount, Action)

## Draw Numbers View — Edit Modal
- Added edit button column in table
- Added modal with fields: serial number (text), prize tier (dropdown: ১ম/২য়/৩য়), amount (number)
- Series field not shown in edit modal
- On save: updates Firestore document and local array, shows success swal

## Match Results — Show Draw Number Instead of DB ID
- In `general/match.html`, both tables show **ড্র** (draw number like "৯৮ তম") instead of Db ID
- Data flow:
  - `matchAll()`: finds selected draw's `drawNumber` from loaded draws, includes `wonDrawNumber` in `winsData` and in Firestore write
  - `loadData()`: fetches `drawNumbers` in parallel, builds lookup (`drawNumbersDocId → drawNumber`), assigns `wonDrawNumberDisplay`
  - Old wins without `wonDrawNumber` fallback via `wonDrawNumbersId → drawMonthYearId → drawNumber`
- Same lookup applied in `encashWin()` reload

## Pending Dashboard — Only Count Active Bonds
- **`general/dashboard.js`**: Removed all-bonds fetch; pending count now uses only active bond IDs
- **`general/pending-drilldown.js`**: Bonds array filters to `bondIsActive == 1` only
- **`general/pending-details.js`**: Firestore query adds `.where('bondIsActive', '==', 1)` so only active bonds shown

## Pending Details Table — Remove DB ID and Bank Columns
- Removed `colDbId` and `colBank` header + data cells from `general/pending-details.html`
- Updated colspan from 6 → 4
- Updated `getPg` search fields to only search `bondSerialNumber` and `bondSerialNumberSequence`

## Bond Serial Number — Unique Validation
- In `general/bonds.js`, `saveBond()` now queries Firestore for any bond (active or inactive) with same `bondSerialNumber` for this user before saving
- On edit mode, current bond's ID is excluded from duplicate check
- Shows `"এই বন্ড নম্বর ইতিমধ্যে বিদ্যমান"` if duplicate — label added to `common/constraints.js` bonds section

## Bond Serial Number — Numeric-Only Input
- Added Vue watcher on `bondForm.bondSerialNumber` that strips all non-digit characters (`val.replace(/\D/g, '')`) on every input

## Bond Modal — Mandatory Fields
- Three fields now mandatory (marked with `*` and `required` attribute): বন্ড নম্বর, সিরিজের প্রথম অক্ষর, সিরিজের দ্বিতীয় অক্ষর
- Validation in `saveBond()` checks all three are filled before proceeding

## Logout Icon (Replace Text)
- `common/header.html`: Replaced "লগআউট" button text with inline SVG door-with-arrow icon (same style as Bootstrap Icons `box-arrow-right`)

## BRS Updated to v3.3
- Full `BRS_PrizeBond_Match_System_v2.0.md` updated with all changes above
- Version bumped from 3.2 → 3.3 (date: 2026-07-19)

---

# instruction No. 11
# instruction date: 21-07-2026

## Feature: Camera OCR Serial Number Input (Mobile Only)

### Overview
Add a live camera OCR feature on `general/bonds.html` that lets users scan bond serial numbers directly from the physical ticket using their mobile camera — no manual typing needed. Feature is **mobile/tablet only**, for **general users only** (not admin).

### UI Changes
- Insert a **camera icon** (`📷` or SVG) to the **right** of the "বন্ড নম্বর" input field in the bond modal
- The icon is **hidden on desktop** (viewport > 768px) — only visible on mobile/tablet

### Camera Overlay
- Full-screen overlay with a **bordered rectangle** (QR-scanner style) — user aligns the ticket serial number inside
- No photo capture/shutter button — scanning is continuous
- An ✕ close button for manual dismissal
- A **flashlight toggle** button for low-light environments (uses camera TorchMode)

### OCR Engine
- Uses **Tesseract.js** with Bengali (`ben`) trained data
- **Lazy loaded** (~4.5 MB) only when camera icon is tapped — not on page load
- Detects both **Bengali (০-৯)** and **English (0-9)** digits
- Converted to English digits before filling the field

### Auto-fill Behavior
- On detection with sufficient confidence → overlay closes **immediately** → number inserted into field
- User can **still edit** the number after auto-fill (field is editable)
- **Vibration**: `navigator.vibrate(100)` for tactile feedback
- **Sound**: Short beep via Web Audio API for audible feedback

### Confidence Indicator
- A colored dot inside the overlay:
  - 🟢 Green (≥ 80%) — likely correct
  - 🟡 Yellow (50–79%) — worth a glance
  - 🔴 Red (< 50%) — check carefully
- If confidence < 60% on auto-fill → input field border turns **orange** as reminder to verify

### User Flow
1. User taps camera icon → camera permission prompt
2. Camera stream starts → overlay with bordered rectangle shown
3. User places ticket number inside rectangle
4. Within ~1-3 seconds, number detected → overlay closes → field filled
5. User can edit if wrong
6. If no number detected for 10 seconds, "not detecting?" hint appears

### Files Modified
- `general/bonds.html` — camera icon + overlay HTML
- `general/bonds.js` — Vue methods for camera open/close + OCR logic
- `css/style.css` — overlay, rectangle, icon styles

### New Libraries (lazy loaded)
- `js/lib/tesseract.min.js`
- `js/lib/tesseract-core.wasm`
- `js/lib/ben.traineddata`

### Admin Unaffected
- Only `general/bonds.html` — admin's pages have no camera feature

### BRS Updated to v3.4
- Full `BRS_PrizeBond_Match_System_v2.0.md` updated with all changes above
- Version bumped from 3.3 → 3.4 (date: 2026-07-21)

---

# instruction No. 12
# instruction date: 25-07-2026

## Draw Management — isValid Toggle & Validations
- **`drawIsValid` toggle** in draw edit modal: Bootstrap form-switch (Yes/No). Defaults to `1` on create. Prevents activating expired draws (`expireDate < today`).
- **Fixed `_isExpired()` date parsing bug:** Was using `parts[0]` as year (first part of dd-mm-yyyy). Fixed to use `parts[2]` (third part).
- **Max 8 active draws:** Create blocked if `drawIsValid == 1` count ≥ 8 in DB.
- **Future publish date blocked:** `_isFuturePublish()` checks `drawPublishDate > today`. Prevents both create and update.

## Chart — Stacked Bar on General Dashboard (Sub-version 3.5a)
- **Chart.js v4.4.7** downloaded locally to `js/lib/chart.umd.min.js` (206KB).
- **This is a major feature** — separated into its own sub-section in BRS (Section 5A).

### Library & Files
| File | Change |
|---|---|
| `js/lib/chart.umd.min.js` | Chart.js v4.4.7 library (local, 206KB) |
| `common/draw-chart.js` | **New file** — `barLabelPlugin`, `destroyDrawChart()`, chart init helper |
| `css/chart.css` | **New file** — chart section styles |
| `general/dashboard.html` | `<canvas id="drawChart">`, Chart.js script tag |
| `general/dashboard.js` | Chart data assembly, `chartReady` flag, `drawBlinkTimer` |

### Chart Structure
- **Type:** Stacked bar chart (vertical bars, one bar per draw).
- **X-axis:** Draw identifiers (e.g. "৯৮ তম"). Sorted by publish date ascending (oldest left, newest right).
- **Y-axis:** Count of bonds. Auto-scaled.

### Bar Colors & Layers (3 layers)

| Layer | Bengali Label | Fill Color | Border Color |
|---|---|---|---|
| Pending (not yet matched) | পেন্ডিং | `rgba(253,126,20,0.55)` | `#fd7e14` (solid orange) |
| Verified (matched, not winner) | যাচাইকৃত | `rgba(40,167,69,0.55)` | `#28a745` (solid green) |
| Winner | বিজয়ী | `rgba(111,66,193,0.55)` | `#6f42c1` (solid purple) |

- **রিজেক্ট (Red) layer removed** — every draw had it, not useful for analysis.

### Data Source Per Draw
- **Pending** = active bonds with NO `drawBondMatchingHistory` entry for this draw.
- **Verified** = active bonds WITH history entry but NOT in `bondWonDetails` for this draw.
- **Winner** = bonds in `bondWonDetails` for this draw.

### Bar Label Plugin (`barLabelPlugin`)
- Custom Chart.js plugin in `common/draw-chart.js`.
- Draws count number (e.g. "5") in bold black text centered on each bar segment.
- Skips drawing if segment height < 16px (too small to show text).
- Font: `bold 13px Arial`.

### Blinking First Tick (Expiring Draw Indicator)
- First (oldest) x-axis label blinks **red** to indicate draw closest to expiry.
- `ticks.color` callback: `index === 0` → `'#dc3545'` (red), else `'#000'` (black).
- `setInterval(500ms)` (`drawBlinkTimer`) toggles `blinkOn` flag, re-renders via `chart.update('none')`.
- `destroyDrawChart()` clears `drawBlinkTimer` to prevent memory leaks.

### Chart Ready Flag
- `chartReady` Vue reactive data, initially `false`, set `true` after `new Chart(...)` completes.
- Used by info modal to show/hide chart legend description.

### Info Modal
- Dashboard info modal describes three chart colors and blinking indicator.
- Triggered by animated pulsing green info button.

## Draw Tables Sorted
- **ড্র প্রকাশের বিবরণী** (draws.html) table sorted by publish date descending.
- **ড্র নম্বর এন্ট্রি** (draw-numbers-list.html) table sorted by publish date descending.
- **সংরক্ষিত ড্র নম্বর** (draw-numbers-view.html) table sorted by amount (টাকা) descending.
- **Published draw numbers** (publishedDrawList.html) table sorted by amount descending.

## New Page: প্রকাশিত ড্র সমুহ (Published Draw List)
- New files: `general/publishedDrawList.html` + `general/publishedDrawList.js`.
- New menu item: "প্রকাশিত ড্র সমুহ" in general sidebar section (`common/header.html`).
- New menuMap entry in `page-init.js`: `publishedDrawList.html` → `menu-g-published`.
- New labels in `common/constraints.js`: `publishedDrawList` section + `saveAndContinue` + `cameraScan`.
- **Functionality:** Dropdown lists all active draws sorted by publish date desc. Select a draw → loads published numbers into data table with search, pagination (5/10/25/50), SL column, Excel export. Table sorted by amount desc.
- Info button (animated pulsing green "i") on page title → opens Bootstrap modal with page-specific info.

## Info Buttons (Animated Pulsing)
- Added to dashboard cards (general: 3 cards, admin: 2 cards).
- Added to "আমার বন্ড" (bonds.html) and "ফলাফল যাচাই" (match.html) page titles.
- Added to "প্রকাশিত ড্র সমুহ" (publishedDrawList.html) page title.
- CSS animation: `@keyframes pulse` with `::after` pseudo-element creating pulsing green ring.
- Each opens a Bootstrap modal (`infoModal*`) with page-specific help text.

## Dashboard Responsive Cards
- General dashboard: `col-12 col-md-4` (3 cards in a row on desktop).
- Admin dashboard: `col-12 col-md-6` (2 cards in a row on desktop).

## Reject Modal — Predefined Reasons
- Reject modal on bonds page redesigned with 6 radio options:
  1. নষ্ট হয়ে গেছে
  2. ছিঁড়ে গেছে
  3. হারিয়ে গেছে
  4. উপহার দিয়েছি
  5. বিক্রি করে দিয়েছি
  6. অন্যান্য
- "অন্যান্য" shows a textarea for custom reason input.
- Selected value stored in `bondRejectReason`.

## "Save and Continue" Button (Bond Add Modal)
- New button "সংরক্ষণ ও চালিয়ে যান" on bond add modal.
- Saves bond → keeps modal open → resets serial number and series fields → shows inline green success message "বন্ড যোগ করা হয়েছে, নতুন আরেকটি বন্ড যুক্ত করুন".
- Uses `_continueSave` flag to skip modal close. `_continueSave` properly reset after success and on modal re-open.
- `bondFormMessage` reactive data for inline success/error display.

## Delete Bond — Swal Confirmation
- `deleteBond()`: `confirm()` → `Swal.fire()` with red-styled title and details.
- Success: `Swal.fire("সফল", "ডিলিট করা হয়েছে", "success")`.

## Quick-fill Inputs on PDF Upload Tab
- Two inputs above the preview table: **প্রাইজ** (prize tier dropdown) and **টাকা** (amount number).
- Type once → all subsequently extracted rows get these values auto-filled.
- **Copy icon (📋)** per row copies the serial number to clipboard via `navigator.clipboard.writeText()`.

## Delete Button on Individual Draw Numbers
- সংরক্ষিত ড্র নম্বর (draw-numbers-view.html) table has a delete button per row.
- `Swal.fire()` confirmation → deletes document from Firestore → removes from local array → success message.
- `deleteDoc` added to `constraintUrl.js` (`drawNumbers`).

## Custom Firestore Document IDs
All new inserts use custom human-readable IDs (no migration — existing docs keep auto-generated IDs):
- **`userBonds`**: `serialNumber-timestamp` (e.g., `94048576-1721830000000`)
- **`users`**: `username-timestamp` (spaces removed, e.g., `sourav-1721830000000`) — **duplicate username validation** queries Firestore `where userName ==`, excludes current user on edit.
- **`drawMonthYear`**: `drawYear-drawNumber-timestamp` (English digits, "তম"→"th", e.g., `2024-100th-1721830000000`)
- **`drawNumbers`**: `drawSerialNumber-drawNumber-timestamp` (e.g., `94048576-100th-1721830000000`); drawNumber comes from linked drawMonthYear.

## Document ID Column in Tables
- "ডকুমেন্ট আইডি" column added to:
  - ড্র নম্বর এন্ট্রি (draw-numbers-list.html) — shows `d.id`
  - সংরক্ষিত ড্র নম্বর (draw-numbers-view.html) — shows `d.id`

## BRS Updated to v3.5a
- Full `BRS_PrizeBond_Match_System_v2.0.md` updated with all changes above.
- Version bumped from 3.4 → 3.5a (date: 2026-07-25).
- **Stacked bar chart separated into its own sub-section (BRS Section 5A)** as a major feature addition.

# instruction No. 14
# instruction date: 12-08-2026

## Summary of Changes (12-08-2026)

### Camera OCR — ROI Crop Shrunk
- Scan area shrunk from 60%×50% → 50%×18% (thin horizontal strip for single line number).
- CSS scan rectangle updated to match (top:41%, left:25%).
- Crop values updated in `_processFrame` (cropX=25%, cropY=41%, cropW=50%, cropH=18%).

### Date-based Sorting (All Pages)
All date fields are stored as `dd-mm-yyyy` text strings. Sorting now parses them as real `Date` objects for correct descending order:

- **ফলাফল যাচাই** (`match.js`) — Dropdown sorted by `drawPublishDate` descending.
- **আমার বন্ড** (`bonds.js`) — Table sorted by `bondInsertDate` descending (includes time: `dd-mm-yyyy hh:mm AM`).
- **পেন্ডিং ড্র সমূহ** (`pending-drilldown.js`) — Table sorted by `drawPublishDate` descending.

### মন্তব্য (Comment) Field — Bond Modal
- New text input field added above মালিকের নাম in bond add/edit modal.
- Saved to Firestore as `bondComment`.
- Resets when modal closes.
- Populated when editing existing bond.
- Cleared on Save and Continue.

### মন্তব্য Column — আমার বন্ড Data Table
- "মন্তব্য" column added left of Status column.
- Shows `b.bondComment` or `-` if empty.
- `bondComment` added as search candidate in `getPg()` filter keys.

### Firestore Security Rules
- Created `firestore.rules` file with `allow read, write: if true`.
- Added Firestore config to `firebase.json`.
- App does not use Firebase Authentication (login queries `users` collection directly), so rules allow all access.

### Inactive Draws Filtered from Dashboard
- General user dashboard chart now skips draws where `drawIsValid == 0`.
- Only valid/active draws shown in the stacked bar chart.

### ফলাফল যাচাই — Two-Column Layout Restructured
- **Left column (col-md-4):** Draw dropdown (sorted by `drawPublishDate` desc) + "সকল বন্ড যাচাই" button.
- **Right column (col-md-8):**
  1. **Summary card** ("ড্র বিবরণী") — Bordered grid table showing:
     - ড্র (draw number)
     - মাস/বছর (month/year)
     - মোট বন্ড (total bonds)
     - মোট পেন্ডিং (total pending)
  2. **"বিস্তারিত" button** — Toggles bond list table below:
     - Title "বন্ড তালিকা" left, badges right: `[১০০ তম]` (gray) `[পেন্ডিং: 5]` (yellow) `[মোট: 25]` (green)
     - Status filter dropdown: সকল / যাচাইকৃত / পেন্ডিং
     - Search, pagination, Excel export
     - Each bond shows done/pending status
  3. After "সকল বন্ড যাচাই" click — detail table refreshes, wins table updates.