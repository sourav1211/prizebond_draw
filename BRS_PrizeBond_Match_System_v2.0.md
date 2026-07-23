# Business Requirement Specification (BRS)

## Prize Bond Matching System — Bangladesh Bank Tk. 100 Prize Bond

| **Metadata** | |
|---|---|
| **Project Name** | Prize Bond Match System |
| **Version** | 3.4 |
| **Date** | 2026-07-21 |
| **Prepared By** | System Analyst |
| **Platform** | Web (Mobile-first, runs on any browser — Android, iOS, Desktop). Accessible via Firebase Hosting URL. |
| **Tech Stack** | HTML5, CSS3, Vue.js 2.x, Bootstrap 5, pdf.js, Tesseract.js, SweetAlert2, SheetJS (xlsx) — all libraries downloaded locally (no CDN) |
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
│   ├── pending-drilldown.html + pending-drilldown.js
│   ├── pending-details.html + pending-details.js
│   └── bondBeneficiary.html + bondBeneficiary.js
├── common/                           ← Shared across all pages
│   ├── page-init.js                  ← Header/footer injection, auth guard, sidebar toggle, layout fix (moves #pageApp into #mainContent), footer text
│   ├── common.js                     ← Firebase init, session mgmt, spinner, withLoading()
│   ├── constraintUrl.js              ← Firestore collection path constants
│   ├── constraints.js                ← All UI label key-value mappings (Bengali) + BANGLADESH_BANKS array (61 banks)
│   ├── utils.js                      ← Helper functions (filter, paginate, export, Bengali nums)
│   └── header.html                   ← Top bar + sidebar navigation drawer (opened divs closed by footerContainer text)
├── css/
│   └── style.css                     ← Custom styles (layout, sidebar, cards, loading overlay, seal-toggle, dropdown-search)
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
│       ├── tesseract.min.js          ← Tesseract.js OCR engine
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

---

## 3. Database Schema

### 3.0 Naming Convention
- All columns prefixed by table context: `bond*`, `draw*`, `won*`, `history*`, `user*`
- All tables except `users` include: `insertDate`, `updateDate`, `insertBy` (userId), `updateBy` (userId)

---

### 3.1 Collection: `users` (prefix: user)

| Column | Type | Description |
|---|---|---|
| userId | autoId | Firestore auto-generated document ID |
| userName | string | Unique, mandatory — used for login |
| userPassword | string | Plain text password |
| userIsAdmin | boolean | true = admin, false = general user |
| userEmail | string | Optional |
| userFullName | string | Full name in Bengali — displayed on navbar instead of userName |

---

### 3.2 Collection: `drawMonthYear` (prefix: draw)

| Column | Type | Description |
|---|---|---|
| drawMonthYearId | autoId | Firestore auto-generated |
| drawMonth | string | Bengali month (e.g. "০৬") |
| drawYear | string | Bengali year (e.g. "২০২৬") |
| drawPublishDate | string | dd-mm-yyyy |
| drawExpireDate | string | dd-mm-yyyy (+2 years from publish) |
| drawNumber | string | Draw identifier (e.g. "৯৮ তম") |
| drawIsValid | 0/1 | Default 1 |
| drawInsertDate | date | |
| drawUpdateDate | date | |
| drawInsertBy | string | userId |
| drawUpdateBy | string | userId |

**Constraints:**
- **Unique:** `drawMonth` + `drawYear`
- Every new draw publishes **3 months after** the current draw's publish date
- Draw expires **2 years** after publish date

---

### 3.3 Collection: `drawNumbers` (prefix: draw)

| Column | Type | Description |
|---|---|---|
| drawId | autoId | Firestore auto-generated |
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
| bondId | autoId | — | Firestore auto-generated |
| bondUserId | string | — | FK → users.userId |
| bondSerialNumber | string | — | English digits only (e.g. "94048576") — **unique per user** (validated across active & inactive) |
| bondSerialNumberSequence | string | — | Bengali prefix (e.g. "খ ঘ") — **mandatory** |
| bondLabelDay | string | — | Bengali day (e.g. "১০") |
| bondLabelMonth | string | — | Bengali month (e.g. "জানুয়ারী") |
| bondLabelYear | string | — | Bengali year (e.g. "১৯৯৯") |
| bondLabelDate | string | — | Auto-combined: "১০ জানুয়ারী ১৯৯৯" |
| bondLabelBankName | string | — | Name of bank (selected from searchable dropdown of 61 scheduled banks) |
| bondLabelBankLocation | string | — | Location (e.g. "রাজশাহী") |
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
| **Description** | Admin creates a new `drawMonthYear` entry (month, year, publish date, expire date, draw number) on `admin/draws.html`. Then adds draw numbers on `admin/draw-numbers.html` (scoped to a specific draw via `?drawId=` query param) with two tabs: |
| | **(Tab 1) PDF Upload:** Upload a Bangladesh Bank draw result PDF → pdf.js extracts Bengali text → converts Bengali digits to English digits (6-7 digits) + extracts Bengali prefix/series → **shows editable preview table** with all extracted data (each row: serialNumber, series, prizeTier, amount). Admin can edit any field, delete rows, then click **"Confirm"** to save to `drawNumbers`. |
| | **(Tab 2) Manual Input:** Three fields: **সিরিয়াল** (number text), **প্রাইজ** (prize tier dropdown), **টাকা** (amount number). **যোগ করুন** button adds to preview. Preview table shows only serial, prize, amount (no series column — series saved as empty string). Preview supports pagination (50/page). |
| | **Navigation:** `admin/draws.html` → "Add Numbers" button → `admin/draw-numbers.html?drawId=xxx`. After numbers saved, admin can also view saved numbers on `admin/draw-numbers-view.html?drawId=xxx` which has an edit button per row (modal with serial number, prize tier dropdown, amount; series field not shown). |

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
| | `bondDbId` auto-generated from location prefix. User can **view** (detail overlay), **edit** (modal with pre-filled data, keeps bondDbId), **reject** (opens reason modal, marks `bondIsActive=0` with `bondRejectReason`), and **delete** bonds. |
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

### FR-08: General User — Camera OCR Bond Serial Input
| ID | FR-08 |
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

### 5.2 General User Dashboard (3 Cards)

| Card | Calculation |
|---|---|
| **Total Active Bond** | COUNT(`userBonds` WHERE `bondIsActive = 1`) |
| **Pending to Match** | COUNT(`drawMonthYear` WHERE at least 1 **active** bond has no `drawBondMatchingHistory` entry for that draw) |
| **Total Win** | COUNT(`userBonds` WHERE `bondIsGotPrize = 1`) |

**Note:** Pending count only considers **active** bonds (`bondIsActive = 1`). Bonds that are already won, rejected, or inactive are excluded from pending calculation.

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

## 6. Non-Functional Requirements

| ID | Requirement |
|---|---|
| NFR-01 | **Zero Cost** — No paid APIs, hosting, or services |
| NFR-02 | **No Usage Limits** — Unlimited clicks, uploads, and matches |
| NFR-03 | **Mobile-friendly** — Responsive UI that works on Android Chrome |
| NFR-04 | **Multi-page structure** — 12 feature-wise HTML+JS pages under `admin/`, `general/`, and root. Shared logic in `common/`. All libraries downloaded locally under `js/lib/`. No CDN, no build tools, no npm. |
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

---

*End of BRS v3.4 — 2026-07-21*
