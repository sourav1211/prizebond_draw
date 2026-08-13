# Business Requirement Specification (BRS)

## Prize Bond Matching System — Bangladesh Bank Tk. 100 Prize Bond

| **Metadata** | |
|---|---|
| **Project Name** | Prize Bond Match System |
| **Version** | 3.7 |
| **Date** | 2026-08-12 |
| **Prepared By** | System Analyst |
| **Platform** | Web (Mobile-first, runs on any browser — Android, iOS, Desktop). Accessible via Firebase Hosting URL. |
| **Tech Stack** | HTML5, CSS3, Vue.js 2.x, Bootstrap 5, pdf.js, Chart.js v4.4.7 (local), Tesseract.js, SweetAlert2, SheetJS (xlsx) — all libraries downloaded locally (no CDN) |
| **Data Store** | Firebase Firestore |
| **Auth** | Custom userName/password (Firestore users collection), session stored in sessionStorage |
| **License** | Free & Open — No usage limits |

---

## 1. Introduction

### 1.1 Purpose
The purpose of this system is to automate the matching of Bangladesh Bank Tk. 100 Prize Bond serial numbers against published draw results. The goal is to eliminate the tedious manual process of checking each bond one-by-one when new draw results are published.

### 1.2 Background
The user's father owns a large number of Tk. 100 prize bonds. Every time Bangladesh Bank publishes a new draw result (as a PDF in Bengali script), it becomes extremely laborious to manually check each bond serial against the prize list. The system will bridge this gap by:

- Allowing the father to maintain his bond serial numbers in a private Firestore collection with full bond metadata.
- Allowing the admin to upload/paste draw result numbers into another Firestore collection categorized by draw month and year.
- Providing a one-click matching mechanism that instantly highlights winning bonds, their prize amounts, and tracks encashment status.

### 1.3 Scope
- In-scope: Multi-role login, user management (admin creates users), bond management, draw result PDF upload (Bengali), number extraction and parsing, matching engine, win tracking, encashment tracking, dashboard with drill-down, bond beneficiary management.
- Out-of-scope: Payment processing, physical bond verification, multi-currency support, Firebase Authentication (simple custom auth).

---

## 2. System Architecture

```
┌──────────────────────────────────────────────────────────┐
│                    Mobile / Desktop Browser               │
│  ┌───────┐ ┌────────┐ ┌────────┐ ┌──────┐ ┌───────┐   │
│  │login  │ │ admin/ │ │general/│ │common│ │ css/  │   │
│  │.html  │ │*.html  │ │*.html  │ │*.html│ │*.css  │   │
│  └───────┘ │*.js    │ │*.js    │ │*.js  │ └───────┘   │
│            └────────┘ └────────┘ └──────┘              │
│                         │                                 │
│               Firebase SDK (REST via JS)                  │
│                         │                                 │
├─────────────────────────┼─────────────────────────────────┤
│                    Firebase Firestore                     │
│   ┌─────────────────────┼───────────────────────────┐   │
│   │  Collections:                                    │   │
│   │  ┌─ users                                       │   │
│   │  ├─ drawMonthYear                               │   │
│   │  ├─ drawNumbers                                 │   │
│   │  ├─ userBonds                                   │   │
│   │  ├─ bondWonDetails                              │   │
│   │  ├─ drawBondMatchingHistory                     │   │
│   │  ├─ bondSeries                                  │   │
│   │  ├─ bondLabelLocation                           │   │
│   │  └─ userBondBeneficiary                         │   │
│   └─────────────────────────────────────────────────┘   │
└──────────────────────────────────────────────────────────┘
```

### 2.1 Project File Structure

```
prizebond-draw/
├── login.html                        ← Standalone login page (no header/footer)
├── admin/                            ← Admin-only pages
│   ├── dashboard.html + dashboard.js
│   ├── draws.html + draws.js
│   ├── draw-numbers-list.html + draw-numbers-list.js
│   ├── draw-numbers.html + draw-numbers.js
│   ├── draw-numbers-view.html + draw-numbers-view.js
│   └── users.html + users.js
├── general/                          ← General-user-only pages
│   ├── dashboard.html + dashboard.js
│   ├── bonds.html + bonds.js
│   ├── match.html + match.js
│   ├── publishedDrawList.html + publishedDrawList.js
│   ├── pending-drilldown.html + pending-drilldown.js
│   ├── pending-details.html + pending-details.js
│   └── bondBeneficiary.html + bondBeneficiary.js
├── common/                           ← Shared across all pages
│   ├── page-init.js                  ← Header/footer injection, auth guard, sidebar toggle, layout fix (moves #pageApp into #mainContent), footer text
│   ├── common.js                     ← Firebase init, session mgmt, spinner, withLoading()
│   ├── constraintUrl.js              ← Firestore collection path constants
│   ├── constraints.js                ← All UI label key-value mappings (Bengali) + BANGLADESH_BANKS array (61 banks)
│   ├── utils.js                      ← Helper functions (filter, paginate, export, Bengali nums)
│   ├── draw-chart.js                 ← Chart.js stacked bar chart with bar label plugin, blinking first tick
│   └── header.html                   ← Top bar + sidebar navigation drawer (opened divs closed by footerContainer text)
├── css/
│   ├── style.css                     ← Custom styles (layout, sidebar, cards, loading overlay, seal-toggle, dropdown-search)
│   └── chart.css                     ← Chart section styles
├── js/
│   ├── login.js                      ← Login Vue instance logic
│   └── lib/                          ← Downloaded libraries (no CDN)
│       ├── vue.min.js                ← Vue.js 2.x
│       ├── bootstrap.min.css         ← Bootstrap 5 CSS
│       ├── bootstrap.bundle.min.js   ← Bootstrap 5 JS (no jQuery needed)
│       ├── firebase-app-compat.js    ← Firebase App
│       ├── firebase-firestore-compat.js ← Firebase Firestore
│       ├── pdf.min.js                ← pdf.js for PDF parsing
│       ├── pdf.worker.min.js         ← pdf.js web worker
│       ├── xlsx.full.min.js          ← SheetJS for Excel export
│       ├── sweetalert2.min.js        ← SweetAlert2 for modals/alerts
│       ├── chart.umd.min.js          ← Chart.js v4.4.7 (local)
│       ├── tesseract.min.js          ← Tesseract.js OCR engine
│       ├── tesseract-worker.min.js   ← Tesseract.js web worker
│       ├── tesseract-core.wasm       ← Tesseract WASM worker
│       └── ben.traineddata           ← Bengali script data for OCR
├── firebase.json
├── .firebaserc
├── serve.json                        ← cleanUrls: false for npx serve compatibility
├── scripts_firebase.txt
├── BRS_PrizeBond_Match_System_v1.0.md
├── BRS_PrizeBond_Match_System_v2.0.md
└── instructions.md
```

### 2.1.1 Layout Structure (Sticky Footer)
- `page-init.js` fetches `header.html` → injects into `#headerContainer` → moves `#pageApp` into `#mainContent` via `mc.appendChild(pa)` → appends footer div.
- `#headerContainer { height: 100% }` ensures `.app-layout`'s `height: calc(100% - 50px)` resolves correctly so flex fills viewport.
- `.main-content` uses `display: flex; flex-direction: column;` — `#pageApp { flex: 1 }` fills remaining space, `.app-footer { flex-shrink: 0 }` stays at bottom.
- When content is short: footer stuck to viewport bottom. When content is long: scroll within `.main-content` reveals footer naturally.

### 2.2 Architecture Decisions

**Additional fixes applied during migration:**
- `firebase.json` "rewrites" rule removed — was routing all URLs to the old SPA `index.html`, breaking multi-page navigation.
- `page-init.js` syntax error fixed (stray `}` removed on what was line 93).
- `.menu-item` CSS added `text-decoration: none` — removes default underline on sidebar links.
- All paths use absolute paths (leading `/`) — sidebar `href`, `fetch()` URLs, and `window.location.href` redirects work from any subdirectory.
- "বিস্তারিত" button changed from `@click` + `window.location.href` (broken on `serve`) to native `<a :href="'pending-details.html?drawId=' + d.id">` — works on both Firebase and local `serve`.
- `serve.json` added with `"cleanUrls": false` — prevents `npx serve` from stripping `.html` and query params.

| Decision | Description |
|---|---|
| **Multi-page architecture** | Each feature is a separate `.html` + `.js` pair (12 pages total). No SPA — full page navigation. |
| **Common header/footer** | `common/header.html` injected via `fetch()` + DOM on every page load. `#pageApp` is moved inside `#mainContent` by `page-init.js` for proper flex layout. Footer ("Developed by : S.M.FAZLE RABBI") created dynamically in `page-init.js`. |
| **Session via sessionStorage** | User object stored as JSON in `sessionStorage` key `prizebond_session`. Auth guard in `page-init.js` checks on every page and redirects to `/login.html` if missing. |
| **Page IDs via query params** | Identifiers like `drawId` passed via URL query params (e.g. `draw-numbers.html?drawId=xxx`), read via `getQueryParam()`. |
| **Firebase Firestore** | Real-time, scalable no-SQL, unlimited reads/writes on free tier, JSON-native structure |
| **Custom auth (no Firebase Auth)** | Simple — check userName+password against `users` collection |
| **Prefix naming for all fields** | Clear ownership (bond*, draw*, won*, history*, user*) |
| **`bondDbId` with location-sequential pattern** | Father writes this number on physical bond for quick lookup |
| **`drawBondMatchingHistory` table** | Track which bonds have been matched against which draws — enables incremental matching |
| **Loading spinner interceptor** | Global `showSpinner()`/`hideSpinner()` with counter to manage concurrent requests. `withLoading()` wrapper auto-shows/hides spinner around any promise. |
| **`userFullName` on navbar** | Navbar shows `userFullName` (not `userName`) — resolves Bengali display properly |
| **`bondInsertDate` / `historyInsertDate` format** | Stored as `dd-mm-yyyy hh:mm AM` for precise timestamp tracking |
| **`seedBondSeries()` removed** | `bondSeries` collection no longer auto-seeded; `loadBondSeries()` reads existing data only |
| **BANGLADESH_BANKS static array** | All 61 scheduled banks of Bangladesh listed in `constraints.js` — no Firestore dependency |
| **Auto-beneficiary on user creation** | When admin creates a new user, a beneficiary with `beneficiaryName = userFullName` is auto-created in `userBondBeneficiary` |
| **Favicon** | Trophy SVG (`/favicon.svg`) set on all pages via `<link rel="icon" type="image/svg+xml" href="/favicon.svg">` |
| **Floating refresh button** | Injected by `page-init.js` after login on all non-login pages |
| **Custom Firestore document IDs** | `userBonds`: `serialNumber-timestamp`; `users`: `username-timestamp` (duplicate validation); `drawMonthYear`: `drawYear-drawNumber-timestamp` (English digits); `drawNumbers`: `serialNumber-drawNumber-timestamp` |
| **Max 8 active draws** | Create blocked if `drawIsValid == 1` count ≥ 8 in DB |
| **Future publish date validation** | `_isFuturePublish()` prevents create/update if publish date > today |
| **Draw isValid toggle** | Edit modal has Bootstrap form-switch for `drawIsValid` (Yes/No). Prevent activating expired draws |
| **Reject modal with predefined reasons** | 6 radio options: নষ্ট হয়ে গেছে, ছিঁড়ে গেছে, হারিয়ে গেছে, উপহার দিয়েছি, বিক্রি করে দিয়েছি, অন্যান্য (shows textarea for custom) |
| **Dashboard responsive cards** | General: `col-12 col-md-4`; Admin: `col-12 col-md-6` |
| **Published Draw List page** | New page `publishedDrawList.html` — general users select draw from dropdown, view published numbers table with search/pagination/Excel export |

---

## 3. Database Schema

### 3.0 Naming Convention
- All columns prefixed by table context: `bond*`, `draw*`, `won*`, `history*`, `user*`
- All tables except `users` include: `insertDate`, `updateDate`, `insertBy` (userId), `updateBy` (userId)

---

### 3.1 Collection: `users` (prefix: user)

| Column | Type | Description |
|---|---|---|
| userId | string | Custom ID: `username-timestamp` (spaces removed, e.g. `sourav-1721830000000`) |
| userName | string | Unique, mandatory — used for login |
| userPassword | string | Plain text password |
| userIsAdmin | boolean | true = admin, false = general user |
| userEmail | string | Optional |
| userFullName | string | Full name in Bengali — displayed on navbar instead of userName |

---

### 3.2 Collection: `drawMonthYear` (prefix: draw)

| Column | Type | Description |
|---|---|---|
| drawMonthYearId | string | Custom ID: `drawYear-drawNumber-timestamp` (English digits, "তম"→"th", e.g. `2024-100th-1721830000000`) |
| drawMonth | string | Bengali month (e.g. "০৬") |
| drawYear | string | Bengali year (e.g. "২০২৬") |
| drawPublishDate | string | dd-mm-yyyy |
| drawExpireDate | string | dd-mm-yyyy (+2 years from publish) |
| drawNumber | string | Draw identifier (e.g. "৯৮ তম") |
| drawIsValid | 0/1 | Default 1 — max 8 active (drawIsValid=1) at any time |
| drawInsertDate | date | |
| drawUpdateDate | date | |
| drawInsertBy | string | userId |
| drawUpdateBy | string | userId |

**Constraints:**
- **Unique:** `drawMonth` + `drawYear`
- Every new draw publishes **3 months after** the current draw's publish date
- Draw expires **2 years** after publish date
- **Max 8 active draws:** Create blocked if `drawIsValid == 1` count ≥ 8 in DB
- **Future publish date blocked:** `drawPublishDate` must not be greater than today's date (prevents both create and update)
- **Expire date validation:** `drawExpireDate` = `drawPublishDate + 2 years`; create/update blocked if expire date is already past

---

### 3.3 Collection: `drawNumbers` (prefix: draw)

| Column | Type | Description |
|---|---|---|
| drawId | string | Custom ID: `drawSerialNumber-drawNumber-timestamp` (e.g. `94048576-100th-1721830000000`); drawNumber comes from linked drawMonthYear |
| drawMonthYearId | string | FK → drawMonthYear.drawMonthYearId |
| drawSerialNumber | string | English digits only (e.g. "94048576") |
| drawSerialNumberSeries | string | Bengali prefix/sequence (e.g. "খ ঘ") |
| drawPrizeTier | string | Bengali (e.g. "১ম", "২য়") |
| drawAmount | number | Prize amount in Taka |
| drawInsertDate | date | |
| drawUpdateDate | date | |
| drawInsertBy | string | userId |
| drawUpdateBy | string | userId |

---

### 3.4 Collection: `userBonds` (prefix: bond)

| Column | Type | Default | Description |
|---|---|---|---|
| bondId | string | — | Custom ID: `serialNumber-timestamp` (e.g. `94048576-1721830000000`) |
| bondUserId | string | — | FK → users.userId |
| bondSerialNumber | string | — | English digits only (e.g. "94048576") — **unique per user** (validated across active & inactive) |
| bondSerialNumberSequence | string | — | Bengali prefix (e.g. "খ ঘ") — **mandatory** |
| bondLabelDay | string | — | Bengali day (e.g. "১০") |
| bondLabelMonth | string | — | Bengali month (e.g. "জানুয়ারী") |
| bondLabelYear | string | — | Bengali year (e.g. "১৯৯৯") |
| bondLabelDate | string | — | Auto-combined: "১০ জানুয়ারী ১৯৯৯" |
| bondLabelBankName | string | — | Name of bank (selected from searchable dropdown of 61 scheduled banks) |
| bondLabelBankLocation | string | — | Location (e.g. "রাজশাহী") |
| bondComment | string | "" | User comment/remark (optional) |
| bondDbId | string | auto | Location-sequential ID (e.g. "RAJ00001") |
| bondOwnerEmail | string | — | Owner's email |
| bondOwnerName | string | — | Owner's name (denormalized from beneficiary) |
| userBondBeneficiaryId | string | — | FK → userBondBeneficiary.id |
| bondIsActive | 0/1 | **1** | 0 = won or deactivated |
| bondIsGotPrize | 0/1 | **0** | 1 = matched with a draw number |
| bondDrawNumbersId | string | **""** | FK → drawNumbers.drawId when matched |
| bondIsEncashThePrize | 0/1 | **0** | 1 = prize money collected |
| bondCashEncashDate | string | **""** | dd-mm-yyyy when encashed |
| bondRejectReason | string | **""** | Reason for rejection by user |
| bondInsertDate | string | — | dd-mm-yyyy hh:mm AM |
| bondUpdateDate | date | — | |
| bondInsertBy | string | — | userId |
| bondUpdateBy | string | — | userId |

#### bondDbId Auto-generation Logic
```
Input: bondLabelBankLocation = "Rajshahi"
→ First 3 chars uppercase: "RAJ"
→ Query last bondDbId starting with "RAJ"
→ If last was RAJ00005 → new = RAJ00006
→ If none exists → RAJ00001
```
The father writes this DbId on the physical bond paper with pencil, then arranges bonds by DbId. When a win is detected, he instantly locates the winning bond.

#### bondLabelDate Input
- UI: 3 Bengali dropdowns (Day 1-31, Month জানুয়ারী-ডিসেম্বর, Year)
- Stored as 4 columns: `bondLabelDay`, `bondLabelMonth`, `bondLabelYear`, `bondLabelDate` (auto-combined)

#### Bond Serial Number Validation
- **Numeric-only:** Input field strips all non-digit characters on every keystroke (`/\D/g`)
- **Unique per user:** Before saving, system checks all bonds (active + inactive) for duplicate `bondSerialNumber` under same `bondUserId`
- **Mandatory fields:** বন্ড নম্বর, সিরিজের প্রথম অক্ষর, সিরিজের দ্বিতীয় অক্ষর — all three required, visually marked with `*`

---

### 3.5 Collection: `bondWonDetails` (prefix: won)

| Column | Type | Default | Description |
|---|---|---|---|
| wonId | autoId | — | Firestore auto-generated |
| wonUserId | string | — | FK → users.userId |
| wonBondId | string | — | FK → userBonds.bondId |
| wonBondDbId | string | — | Copy from userBonds (for physical lookup) |
| wonDrawNumber | string | — | Draw number (e.g. "৯৮ তম") — displayed in match results instead of DB ID |
| wonDrawNumbersId | string | — | FK → drawNumbers.drawId |
| wonSerialNumber | string | — | Copy of winning serial number |
| wonSerialNumberSequence | string | — | Copy of winning prefix |
| wonPrizeTier | string | — | Bengali tier (e.g. "১ম") |
| wonPrizeAmount | number | — | Prize amount |
| wonMatchDate | string | — | dd-mm-yyyy (system date when match found) |
| wonIsEncashed | 0/1 | **0** | 1 = prize encashed |
| wonEncashDate | string | **""** | dd-mm-yyyy |
| wonInsertDate | date | — | |
| wonUpdateDate | date | — | |
| wonInsertBy | string | — | userId |
| wonUpdateBy | string | — | userId |

---

### 3.6 Collection: `bondSeries` (prefix: none)

| Column | Type | Description |
|---|---|---|
| seriesName | string | Bengali character (e.g. "ক", "খ") |
| isFirst | boolean | true = available as first character dropdown, false = second character only |
| orderBy | number | Sort order for dropdown display |

**Note:** No longer auto-seeded on first load. Admin must seed manually if needed via Firestore console. `loadBondSeries()` reads existing data only.

---

### 3.7 Collection: `bondLabelLocation` (prefix: none)

| Column | Type | Description |
|---|---|---|
| locationName | string | Location name (ALL CAPS, e.g. "BARISHAL", "DHAKA") |

**Auto-seeded** on first load with 10 predefined locations.

---

### 3.8 Collection: `drawBondMatchingHistory` (prefix: history)

| Column | Type | Description |
|---|---|---|
| historyId | autoId | Firestore auto-generated |
| historyUserBondsId | string | FK → userBonds.bondId |
| historyDrawMonthYearId | string | FK → drawMonthYear.drawMonthYearId |
| historyDate | string | dd-mm-yyyy (system date) |
| historyInsertDate | string | dd-mm-yyyy hh:mm AM |
| historyInsertBy | string | userId |

**Purpose:** Records every bond that has been processed against a draw. Enables incremental matching — only new/unmatched bonds are checked on subsequent "Match All" clicks.

---

### 3.9 Collection: `userBondBeneficiary` (prefix: none)

| Column | Type | Default | Description |
|---|---|---|---|
| id | autoId | — | Firestore auto-generated |
| userId | string | — | FK → users.userId (the user this beneficiary belongs to) |
| beneficiaryName | string | — | Name of the beneficiary |
| isActive | 0/1 | **1** | 0 = inactive, 1 = active |
| insertDate | string | — | dd-mm-yyyy hh:mm AM |
| updateDate | string | — | dd-mm-yyyy hh:mm AM |
| insertBy | string | — | userFullName or userName of creator |
| updateBy | string | — | userFullName or userName of updater |

**Purpose:** Stores bond beneficiaries — individuals entitled to claim bond prize money. Each beneficiary is linked to a user (userId FK → users). Used for tracking who owns or benefits from a bond.

**Auto-creation:** When admin creates a new user on `admin/users.html`, a beneficiary is automatically created with `beneficiaryName = userFullName` (fire-and-forget).

---

## 4. Functional Requirements

### FR-01: Login & Role-based Access
| ID | FR-01 |
|---|---|
| **Title** | Login & Role Routing |
| **Description** | App starts at `login.html` (standalone page — no header/footer/sidebar, only login form with animated stars background). User enters userName + password → system queries `users` collection WHERE `userName`. If match found, save session to `sessionStorage`, then redirect: admin → `/admin/dashboard.html`, general user → `/general/dashboard.html`. Invalid credentials show error. Navbar shows `userFullName` (not `userName`). Logout button shows an SVG door-with-arrow icon (no text). |
| **Auth guard** | Every page (except login) calls `pageReady()` which checks session on load → redirects to `/login.html` if not authenticated. |

### FR-02: Admin — User Management
| ID | FR-02 |
|---|---|
| **Title** | User CRUD (Admin only) |
| **Page** | `admin/users.html` + `admin/users.js` |
| **Description** | Admin can create new users (admin or general), edit name/email/role, or delete users. New user is inserted into `users` collection. On create, a beneficiary with `beneficiaryName = userFullName` is auto-created in `userBondBeneficiary` (fire-and-forget, no blocking). |

### FR-03: Admin — Draw Management
| ID | FR-03 |
|---|---|
| **Title** | Draw Month/Year & Number Entry |
| **Page** | `admin/draws.html`, `admin/draw-numbers.html`, `admin/draw-numbers-list.html`, `admin/draw-numbers-view.html` |
| **Description** | Admin creates a new `drawMonthYear` entry (month, year, publish date, expire date, draw number) on `admin/draws.html`. Create is blocked if expire date is past, if publish date is future, or if 8 active draws already exist. Edit modal has a **Bootstrap form-switch** for `drawIsValid` (Yes/No) — defaults to 1 on create. Prevents activating expired draws. All draw tables sorted by publish date descending. Then admin adds draw numbers on `admin/draw-numbers.html` (scoped to a specific draw via `?drawId=` query param) with two tabs: |
| | **(Tab 1) PDF Upload:** Upload a Bangladesh Bank draw result PDF → pdf.js extracts Bengali text → converts Bengali digits to English digits (6-7 digits) + extracts Bengali prefix/series → **shows editable preview table** with all extracted data (each row: serialNumber, series, prizeTier, amount). Admin can edit any field, delete rows, **quick-fill প্রাইজ and টাকা inputs** (type once, used for all subsequent rows), **copy icon (📋) per row** to copy serial number to clipboard, then click **"Confirm"** to save to `drawNumbers`. |
| | **(Tab 2) Manual Input:** Three fields: **সিরিয়াল** (number text), **প্রাইজ** (prize tier dropdown), **টাকা** (amount number). **যোগ করুন** button adds to preview. Preview table shows only serial, prize, amount (no series column — series saved as empty string). Preview supports pagination (50/page). |
| | **Navigation:** `admin/draws.html` → "Add Numbers" button → `admin/draw-numbers.html?drawId=xxx`. After numbers saved, admin can also view saved numbers on `admin/draw-numbers-view.html?drawId=xxx` which has an edit button per row (modal with serial number, prize tier dropdown, amount; series field not shown) and a **delete button per row** with Swal confirmation. The view table is sorted by amount descending. Document ID column is shown on both the add-numbers preview and the saved-numbers view. |

### FR-04: General User — Bond Management
| ID | FR-04 |
|---|---|
| **Title** | Bond CRUD (General User) |
| **Page** | `general/bonds.html` + `general/bonds.js` |
| **Description** | User can add new bonds with the following fields: |
| | **বন্ড নম্বর** (mandatory, validated: numeric-only on input, unique per user across all bonds), |
| | **সিরিজের প্রথম অক্ষর** (mandatory — dropdown from `bondSeries`), |
| | **সিরিজের দ্বিতীয় অক্ষর** (mandatory — dropdown from `bondSeries`), |
| | **মালিকের নাম** (dropdown from `userBondBeneficiary` — auto-selects the beneficiary matching logged-in user's `userFullName`), |
| | **বন্ডের সিলের বিবরণ** (collapsible section — toggled by clicking "(+) বন্ডের সিলের বিবরণ (যদি প্রয়োজন হয়)"): দিন, মাস, বছর (Bengali dropdowns), ব্যাংকের নাম (searchable dropdown of 61 scheduled banks from static `BANGLADESH_BANKS` array), লোকেশন (dropdown from `bondLabelLocation`). |
| | `bondDbId` auto-generated from location prefix. User can **view** (detail overlay), **edit** (modal with pre-filled data, keeps bondDbId), **reject** (opens reject modal with 6 predefined radio options: নষ্ট হয়ে গেছে, ছিঁড়ে গেছে, হারিয়ে গেছে, উপহার দিয়েছি, বিক্রি করে দিয়েছি, অন্যান্য — "অন্যান্য" shows textarea for custom reason; marks `bondIsActive=0` with `bondRejectReason`), and **delete** (Swal.fire confirmation → success "ডিলিট করা হয়েছে"). |
| | **"Save and Continue"** button on bond add modal — saves bond, keeps modal open, resets serial/series fields, shows inline green success message "বন্ড যোগ করা হয়েছে, নতুন আরেকটি বন্ড যুক্ত করুন". Serial and series fields reset; seal details and owner retain their values. |
| | **Validation:** Save aborts if serial number, series first, or series second is empty; if serial number is duplicate (active or inactive); serial number auto-strips non-digit characters. |

### FR-05: Matching Engine
| ID | FR-05 |
|---|---|
| **Title** | Incremental Bond Matching |
| **Page** | `general/match.html` + `general/match.js` |
| **Description** | User selects a `drawMonthYear` → clicks "Match All". System: |
| | 1. Fetches `userBonds` WHERE `bondIsActive = 1` |
| | 2. Excludes bonds already in `drawBondMatchingHistory` for this draw |
| | 3. For each unmatched bond, checks if `bondSerialNumber` matches any `drawSerialNumber` in this draw |
| | 4. Match → INSERT `bondWonDetails` (includes `wonDrawNumber` from draw), UPDATE `userBonds` (isActive=0, isGotPrize=1, bondDrawNumbersId=drawId) |
| | 5. Every checked bond → INSERT `drawBondMatchingHistory` (historyInsertDate: `dd-mm-yyyy hh:mm AM`) |
| | **Immediate results:** Top table shows matched bonds with their ড্র number (not DB ID), serial number, series, prize tier, amount, and total. |
| | **পুরস্কারের তালিকা:** Bottom table shows all wins with pagination — ড্র column (draw number) instead of DB ID. |
| | **No-match message:** Uses `Swal.fire()` (not `alert()`). |

### FR-06: Results & Encashment
| ID | FR-06 |
|---|---|
| **Title** | Win Tracking & Encashment |
| **Page** | `general/match.html` |
| **Description** | User views matched bonds with prize tier, amount, and draw number. User can mark a win as "encashed" (updates `bondIsEncashThePrize=1`, `bondCashEncashDate=system date`) and updates `bondWonDetails.wonIsEncashed=1`, `wonEncashDate=system date`. |

---

### FR-07: General User — Bond Beneficiary Management
| ID | FR-07 |
|---|---|
| **Title** | Bond Beneficiary CRUD (General User) |
| **Page** | `general/bondBeneficiary.html` + `general/bondBeneficiary.js` |
| **Description** | General users can create, edit, and delete their own bond beneficiary entries. Each beneficiary has a name and an active/inactive status. The userId is automatically set to the logged-in user's ID (no user selector). The list is filtered to show only the current user's beneficiaries. Paginated, searchable table with export to Excel. |

---

### FR-09: General User — Published Draw List
| ID | FR-09 |
|---|---|
| **Title** | Published Draw List (General User) |
| **Page** | `general/publishedDrawList.html` + `general/publishedDrawList.js` |
| **Description** | General users can browse published draw numbers. A dropdown lists all active draws (sorted by publish date descending). Selecting a draw loads all its published numbers into a data table with search, pagination (5/10/25/50 per page), SL column, and Excel export. Table sorted by amount (টাকা) descending. Shows: #, সিরিয়াল, প্রাইজ, টাকা. Info button (animated pulsing green "i") on page title opens a Bootstrap modal with page-specific info. |

---

### FR-10: General User — Camera OCR Bond Serial Input
| ID | FR-10 |
|---|---|
| **Title** | Camera OCR Serial Number Input (Mobile Only) |
| **Page** | `general/bonds.html` + `general/bonds.js` |
| **Description** | A camera icon is placed to the **right** of the "বন্ড নম্বর" input field in the bond add/edit modal. Feature is **mobile/tablet only** (hidden on viewports > 768px). |
| **Camera Overlay** | Tapping the icon opens a full-screen camera overlay with a **bordered rectangle area** (similar to QR code scanner). The user aligns the ticket's serial number inside this rectangle. No photo capture button — scanning is continuous and automatic. |
| **OCR Engine** | Uses Tesseract.js with Bengali (`ben`) trained data, loaded **lazily** only when camera is opened. Detects both Bengali (০-৯) and English (0-9) digits. |
| **Auto-fill** | Once a number is detected with sufficient confidence, the camera overlay closes automatically and the detected number (converted to English digits) is inserted into the "বন্ড নম্বর" field. User can still edit the number after auto-fill. |
| **Confidence Indicator** | A colored dot (🔴🟡🟢) inside the overlay shows real-time OCR confidence. On auto-fill, if confidence < 60%, the input field border turns orange as a visual reminder to verify. |
| **Vibration** | `navigator.vibrate(100)` triggered on successful detection for tactile feedback. |
| **Sound** | Short beep played via Web Audio API on successful detection for audible feedback. |
| **Flashlight** | A flashlight toggle button on the overlay uses camera `TorchMode` for low-light environments. |
| **Manual close** | An ✕ close button on the overlay allows manual dismissal. |
| **Scope** | General user page only — admin's bond page unaffected. |
| **Lazy loading** | Tesseract.js WASM + Bengali trained data (~4.5 MB) loaded only when camera icon is tapped, not on page load. |

---

## 5. Dashboard Specifications

### 5.1 Admin Dashboard (2 Cards)

| Card | Calculation |
|---|---|
| **Total User Count** | COUNT of all documents in `users` |
| **Total DrawMonthYear Count** | COUNT of all documents in `drawMonthYear` |

Both cards have animated pulsing green info buttons that open Bootstrap modals with page-specific help.

### 5.2 General User Dashboard (3 Cards)

| Card | Calculation |
|---|---|
| **Total Active Bond** | COUNT(`userBonds` WHERE `bondIsActive = 1`) |
| **Pending to Match** | COUNT(`drawMonthYear` WHERE at least 1 **active** bond has no `drawBondMatchingHistory` entry for that draw) |
| **Total Win** | COUNT(`userBonds` WHERE `bondIsGotPrize = 1`) |

**Note:** Pending count only considers **active** bonds (`bondIsActive = 1`). Bonds that are already won, rejected, or inactive are excluded from pending calculation.

All cards have animated pulsing green info buttons that open Bootstrap modals.

**Stacked Bar Chart** — See dedicated section **5A** below.

### 5.3 Pending Card — Drill-down (2 Levels)

**Level 1:** Click Pending card → table of all drawMonthYear entries:

| Draw Number | Month/Year | Total Draw Count | Total Bond Count | Pending | Action |
|---|---|---|---|---|---|
| ৯৮ তম | ০৩/২০২৬ | 250 | 80 | 0 | বিস্তারিত |
| ৯৯ তম | ০৬/২০২৬ | 250 | 80 | 3 | বিস্তারিত |

- **Total Bond Count** = number of active bonds for this user
- **Pending** = active bonds not yet matched for this draw
- Every row shows a **বিস্তারিত** button (even if 0 pending)

**Level 2:** Click বিস্তারিত → shows all **active** bonds with status per selected drawMonthYear:

| Serial Number | Sequence | Status |
|---|---|---|
| ৯৪০৪৮৫৭৬ | খ ঘ | ✓ (done) |
| ০৩৯৪৮৫৭৬ | ক খ | ✗ (pending) |

- Shows only active bonds (`bondIsActive = 1`)
- Columns: #, Serial Number, Series, Status — DB ID and Bank columns **removed**

---

### 5A. Stacked Bar Chart — General Dashboard

This is a major feature addition to the general user dashboard. A Chart.js stacked bar chart sits below the three dashboard cards and provides a visual overview of the user's participation across all draws.

#### 5A.1 Library
- **Chart.js v4.4.7** downloaded locally to `js/lib/chart.umd.min.js` (206KB). No CDN.
- Loaded via `<script>` tag on `general/dashboard.html`.
- Shared chart logic in `common/draw-chart.js`.

#### 5A.2 Chart Structure
- **Type:** Stacked bar chart (vertical bars, one bar per draw).
- **X-axis:** Draw identifiers (e.g. "৯৮ তম", "৯৯ তম"). **Sorted by publish date ascending** (oldest left, newest right).
- **Y-axis:** Count of bonds (integer). Auto-scaled by Chart.js.
- **Stacks:** Each bar is divided into up to 3 stacked segments (layers) representing bond status for that draw:

| Layer | Label (Bengali) | Color (fill) | Border Color |
|---|---|---|---|
| Pending (not yet matched) | পেন্ডিং | `rgba(253,126,20,0.55)` | `#fd7e14` (solid orange) |
| Verified (matched, not a winner) | যাচাইকৃত | `rgba(40,167,69,0.55)` | `#28a745` (solid green) |
| Winner | বিজয়ী | `rgba(111,66,193,0.55)` | `#6f42c1` (solid purple) |

- **রিজেক্ট (Red) layer removed:** Originally included, but every draw had rejected bonds, making the red bar visually dominant and not useful for analysis. Removed for clarity.

#### 5A.3 Data Source
For each active draw (`drawIsValid == 1`):
- **Pending count** = number of user's active bonds that have NO `drawBondMatchingHistory` entry for this draw.
- **Verified count** = number of user's active bonds that HAVE a history entry but are NOT in `bondWonDetails` for this draw.
- **Winner count** = number of user's bonds in `bondWonDetails` for this draw.

#### 5A.4 Bar Label Plugin (`barLabelPlugin`)
- Custom Chart.js plugin defined in `common/draw-chart.js`.
- After each bar segment renders, draws the count number (e.g. "5") in bold black text centered on the segment.
- Uses `chart.getDatasetMeta(datasetIndex).data[barIndex]` to get the bar element position.
- Skips drawing if segment height is too small (< 16px) to avoid text overlap.
- Font: `bold 13px Arial`.

#### 5A.5 Blinking First Tick (Expiring Draw Indicator)
- The **first (oldest) x-axis label** blinks in **red** color to indicate the draw is closest to expiry (within 2 years of publish).
- Implementation:
  - `ticks.color` callback in x-axis config checks `index === 0` → returns `'#dc3545'` (red), otherwise `'#000'` (black).
  - A `setInterval(500ms)` (`drawBlinkTimer`) toggles a `blinkOn` flag that alternates the first tick between red and black.
  - Chart is re-rendered on each interval via `chart.update('none')` (no animation).
- `destroyDrawChart()` in `common/draw-chart.js` clears the `drawBlinkTimer` interval to prevent memory leaks when navigating away.

#### 5A.6 Chart Ready Flag
- `chartReady` Vue reactive data, initially `false`.
- Set to `true` after `new Chart(...)` completes.
- Used by the info modal to show/hide chart legend description.

#### 5A.7 Chart Info Modal
- General dashboard info modal includes a description of the three chart colors and the blinking indicator.
- Triggered by the animated pulsing green info button on the dashboard.

#### 5A.8 CSS
- `css/chart.css` — dedicated stylesheet for chart section layout.
- Chart container uses `position: relative; width: 100%; max-height: 400px;`.

#### 5A.9 Files Modified
| File | Change |
|---|---|
| `common/draw-chart.js` | **New file** — `barLabelPlugin`, `destroyDrawChart()`, chart init helper |
| `css/chart.css` | **New file** — chart section styles |
| `general/dashboard.html` | `<canvas id="drawChart">`, Chart.js script tag |
| `general/dashboard.js` | Chart data assembly, `chartReady` flag, `drawBlinkTimer` |
| `js/lib/chart.umd.min.js` | Chart.js v4.4.7 library (local) |

#### 5A.10 Info Button (Animated Pulsing)
- Applied to all 3 general dashboard cards and the chart section.
- CSS `@keyframes pulse` animation with `::after` pseudo-element creating a pulsing green ring.
- Each opens a Bootstrap modal (`infoModalDashboard`) with page-specific help text describing the chart.

---

## 6. Non-Functional Requirements

| ID | Requirement |
|---|---|
| NFR-01 | **Zero Cost** — No paid APIs, hosting, or services |
| NFR-02 | **No Usage Limits** — Unlimited clicks, uploads, and matches |
| NFR-03 | **Mobile-friendly** — Responsive UI that works on Android Chrome |
| NFR-04 | **Multi-page structure** — 13 feature-wise HTML+JS pages under `admin/`, `general/`, and root. Shared logic in `common/`. All libraries downloaded locally under `js/lib/`. No CDN, no build tools, no npm. |
| NFR-05 | **Performance** — Matching 10,000 numbers completes in <3 seconds |
| NFR-06 | **Data Privacy** — All data (admin + all general users) lives in a single Firebase project owned by the admin. No third-party servers involved. |
| NFR-07 | **Relational tracking** — All insertBy/updateBy store userId for audit trail |

---

## 7. Prize Bond Reference (Tk. 100)

| Prize Category | Number of Prizes | Prize Amount (Tk.) |
|---|---|---|
| 1st Prize | 1 | 2,00,000 |
| 2nd Prize | 2 | 1,00,000 each |
| 3rd Prize | 4 | 50,000 each |
| 4th Prize | 10 | 10,000 each |
| 5th Prize | 50 | 2,000 each |
| 6th Prize | 100 | 1,000 each |
| 7th Prize (Last 2-digit) | — | 200 each |
| 8th Prize (Last 1-digit) | — | 100 each |

---

## 8. Assumptions & Constraints

| # | Item |
|---|---|
| A1 | PDF draw results are text-based (not scanned images). Camera OCR for bond serial input uses Tesseract.js with Bengali digit support. |
| A2 | User's device has internet access during matching. |
| A3 | Bond serial numbers are English digits (6-7 digits) with a Bengali prefix sequence. |
| A4 | Admin creates and manages all users. No self-registration. |
| C1 | Firebase Firestore free tier: 50k reads/day, 20k writes/day — sufficient for personal use. |
| C2 | No real-time sync — user must explicitly click "Match All" for latest results. |

---

## 9. Success Criteria

- [ ] User can login with userName/password → routed to correct UI by role.
- [ ] Admin can create users and manage draw results.
- [ ] User can add bonds with full Bengali metadata and auto-generated DbId.
- [ ] PDF upload extracts Bengali serial numbers with ≥99% accuracy.
- [ ] Incremental matching works correctly — only new bonds checked per draw.
- [ ] Matched bonds populate `bondWonDetails` and update `userBonds` accordingly.
- [ ] Pending card drill-down shows accurate draw/bond status (active bonds only).
- [ ] Encashment tracking works end-to-end.
- [ ] Admin dashboard shows user count and draw count.
- [x] Multi-page navigation works — sidebar links, breadcrumbs, back buttons all lead to correct pages.
- [x] All pages load shared header correctly via fetch injection. Footer dynamically generated by `page-init.js` with "Developed by : S.M.FAZLE RABBI". Sticky footer behavior: short content → bottom of viewport; long content → scroll to reveal.
- [ ] Session persists across page navigations (sessionStorage).
- [ ] UI is fully usable on a 6-inch Android screen.
- [ ] Total project cost: **BDT 0** (zero).
- [x] General User Bond Beneficiary management — create, edit, delete own beneficiaries (auto-linked to userId).
- [ ] Camera OCR serial input on mobile — camera icon, live scan, auto-fill with confidence indicator, vibration, sound, flashlight.
- [ ] Bond serial number must be unique across all bonds (active + inactive) for the same user — duplicate entry prevented.
- [ ] Bond serial number field accepts only numeric input — non-digit characters stripped automatically.
- [ ] Match results show draw number (e.g. "৯৮ তম") instead of DB ID.
- [ ] Edit modal on draw numbers view — allows editing serial number, prize tier, and amount.
- [ ] Logout button uses SVG icon instead of text.
- [ ] Custom Firestore document IDs: `userBonds` (serial-timestamp), `users` (username-timestamp), `drawMonthYear` (year-drawNumber-timestamp), `drawNumbers` (serial-drawNumber-timestamp).
- [ ] Duplicate username validation on user create/edit.
- [ ] Max 8 active draws enforced on create.
- [ ] Future publish date validation prevents create/update.
- [ ] Draw isValid toggle in edit modal with expiry validation.
- [ ] Draw tables sorted by publish date descending.
- [ ] Published Draw List page with draw dropdown, data table, search, pagination, Excel export.
- [ ] "Save and Continue" on bond add modal — saves without closing, resets serial/series.
- [ ] Delete bond with Swal confirmation and success message.
- [ ] Quick-fill inputs (প্রাইজ + টাকা) on PDF upload tab, copy icon per row.
- [ ] Delete button on individual draw numbers with Swal confirmation.
- [ ] Reject modal with 6 predefined radio options + custom textarea for "অন্যান্য".
- [ ] Info buttons (animated pulsing) on dashboard cards, আমার বন্ড, ফলাফল যাচাই, and প্রকাশিত ড্র সমুহ pages.
- [ ] Document ID column shown on draw numbers add and saved tables.

#### Stacked Bar Chart (Section 5A)
- [ ] Chart.js v4.4.7 loaded locally from `js/lib/chart.umd.min.js`.
- [ ] Stacked bar chart renders on general dashboard with 3 layers: পেন্ডিং (orange), যাচাইকৃত (green), বিজয়ী (purple). রিজেক্ট (red) layer removed.
- [ ] Bar label plugin draws count numbers on each segment.
- [ ] X-axis sorted by publish date ascending (oldest left, newest right).
- [ ] First (oldest) x-axis tick blinks red via `ticks.color` callback + `setInterval` 500ms.
- [ ] `destroyDrawChart()` clears blink timer on navigation.
- [ ] `chartReady` flag set after chart renders.
- [ ] Chart section has dedicated CSS in `css/chart.css`.

#### Camera OCR ROI Crop Shrunk
- [ ] Scan area shrunk from 60%×50% → 50%×18% (thin horizontal strip).
- [ ] CSS scan rectangle: top:41%, left:25%, width:50%, height:18%.
- [ ] Crop values: cropX=25%, cropY=41%, cropW=50%, cropH=18%.

#### Date-based Sorting (All Pages)
- [ ] ফলাফল যাচাই: dropdown sorted by `drawPublishDate` descending (parsed as Date).
- [ ] আমার বন্ড: table sorted by `bondInsertDate` descending (datetime with time).
- [ ] পেন্ডিং ড্র সমূহ: table sorted by `drawPublishDate` descending (parsed as Date).

#### মন্তব্য (Comment) Field
- [ ] Text input above মালিকের নাম in bond add/edit modal.
- [ ] Saved to Firestore as `bondComment`.
- [ ] Resets on modal close. Populated on edit. Cleared on Save and Continue.
- [ ] "মন্তব্য" column added left of Status inআমার বন্ড table.
- [ ] `bondComment` added as search candidate in `getPg()` filter keys.

#### Firestore Security Rules
- [ ] `firestore.rules` created with `allow read, write: if true`.
- [ ] Firestore config added to `firebase.json`.
- [ ] App uses direct Firestore queries for login (no Firebase Auth), so rules allow all access.

#### Dashboard — Inactive Draws Filtered
- [ ] General user dashboard chart skips draws where `drawIsValid == 0`.

#### ফলাফল যাচাই — Two-Column Layout
- [ ] Left column (col-md-4): Draw dropdown + "সকল বন্ড যাচাই" button.
- [ ] Right column (col-md-8): Summary card ("ড্র বিবরণী") — bordered grid table with ড্র, মাস/বছর, মোট বন্ড, মোট পেন্ডিং.
- [ ] "বিস্তারিত" button toggles bond list table below.
- [ ] Bond list: title "বন্ড তালিকা" left, badges right: draw (gray), pending (yellow), total (green).
- [ ] Status filter: সকল / যাচাইকৃত / পেন্ডিং.
- [ ] Search, pagination, Excel export on bond list.
- [ ] After "সকল বন্ড যাচাই" click — detail table refreshes, wins table updates.

---

*End of BRS v3.7 — 2026-08-12*
