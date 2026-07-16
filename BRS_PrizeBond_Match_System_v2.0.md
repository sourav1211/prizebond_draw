# Business Requirement Specification (BRS)

## Prize Bond Matching System — Bangladesh Bank Tk. 100 Prize Bond

| **Metadata** | |
|---|---|
| **Project Name** | Prize Bond Match System |
| **Version** | 2.0 |
| **Date** | 2026-07-09 |
| **Prepared By** | System Analyst |
| **Platform** | Web (Mobile-first, runs on any browser — Android, iOS, Desktop). Accessible via URL or local file. |
| **Tech Stack** | HTML5, CSS3, Vue.js 2.x, Bootstrap 4/5, Axios, pdf.js — all libraries downloaded locally (no CDN) |
| **Data Store** | Firebase Firestore |
| **Auth** | Custom userName/password (Firestore users collection) |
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
- In-scope: Multi-role login, user management (admin creates users), bond management, draw result PDF upload (Bengali), number extraction and parsing, matching engine, win tracking, encashment tracking, dashboard with drill-down.
- Out-of-scope: Payment processing, physical bond verification, multi-currency support, Firebase Authentication (simple custom auth).

---

## 2. System Architecture

```
┌─────────────────────────────────────────────────────┐
│                 Android Mobile Browser               │
│     ┌──────┐ ┌──────┐ ┌──────────────────────┐    │
│     │index │ │ css/ │ │ js/                  │    │
│     │.html │ │ *.css│ │ ├─ app.js            │    │
│     │      │ │      │ │ ├─ firebase-config.js│    │
│     │      │ │      │ │ └─ lib/ (local libs) │    │
│     └──────┘ └──────┘ └──────────────────────┘    │
│                        │                              │
│              Firebase SDK (REST via JS)               │
│                        │                              │
├────────────────────────┼──────────────────────────────┤
│                   Firebase Firestore                  │
│  ┌────────────────────┼──────────────────────────┐   │
│  │  Collections:                                 │   │
│  │  ┌─ users                                    │   │
│  │  ├─ drawMonthYear                            │   │
│  │  ├─ drawNumbers                              │   │
│  │  ├─ userBonds                                │   │
│  │  ├─ bondWonDetails                           │   │
│  │  └─ drawBondMatchingHistory                  │   │
│  └──────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────┘
```

### 2.1 Project File Structure

```
prizebond-draw/
├── index.html                     ← Main HTML entry point
├── css/
│   └── style.css                  ← Custom styles
├── js/
│   ├── app.js                     ← Main Vue.js application logic
│   ├── firebase-config.js         ← Firebase initialization & config
│   └── lib/                       ← Downloaded libraries (no CDN)
│       ├── vue.min.js             ← Vue.js 2.x
│       ├── bootstrap.min.css      ← Bootstrap 4/5 CSS
│       ├── bootstrap.min.js       ← Bootstrap JS
│       ├── jquery.min.js          ← Bootstrap dependency
│       ├── popper.min.js          ← Bootstrap dependency
│       ├── pdf.min.js             ← pdf.js for PDF parsing
│       └── pdf.worker.min.js      ← pdf.js web worker
├── scripts_firebase.txt           ← Firebase config reference
├── BRS_PrizeBond_Match_System_v1.0.md
├── BRS_PrizeBond_Match_System_v1.0.backup.md
├── BRS_PrizeBond_Match_System_v2.0.md
└── instructions.md
```

### 2.2 Key Design Decisions
| Decision | Reason |
|---|---|
| Firebase Firestore instead of Google Sheets | Real-time, scalable no-SQL, unlimited reads/writes on free tier, JSON-native structure |
| Custom auth (no Firebase Auth) | Simple — just check userName+password against `users` collection |
| Prefix naming for all fields | Clear ownership (bond*, draw*, won*, history*, user*) |
| `bondDbId` with location-sequential pattern | Father writes this number on physical bond for quick lookup |
| `drawBondMatchingHistory` table | Track which bonds have been matched against which draws — enables incremental matching |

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
| bondSerialNumber | string | — | English digits only (e.g. "94048576") |
| bondSerialNumberSequence | string | — | Bengali prefix (e.g. "খ ঘ") |
| bondLabelDay | string | — | Bengali day (e.g. "১০") |
| bondLabelMonth | string | — | Bengali month (e.g. "জানুয়ারী") |
| bondLabelYear | string | — | Bengali year (e.g. "১৯৯৯") |
| bondLabelDate | string | — | Auto-combined: "১০ জানুয়ারী ১৯৯৯" |
| bondLabelBankName | string | — | Name of bank |
| bondLabelBankLocation | string | — | Location (e.g. "রাজশাহী") |
| bondDbId | string | auto | Location-sequential ID (e.g. "RAJ00001") |
| bondOwnerEmail | string | — | Owner's email |
| bondOwnerName | string | — | Owner's name |
| bondIsActive | 0/1 | **1** | 0 = won or deactivated |
| bondIsGotPrize | 0/1 | **0** | 1 = matched with a draw number |
| bondDrawNumbersId | string | **""** | FK → drawNumbers.drawId when matched |
| bondIsEncashThePrize | 0/1 | **0** | 1 = prize money collected |
| bondCashEncashDate | string | **""** | dd-mm-yyyy when encashed |
| bondRejectReason | string | **""** | Reason for rejection by user |
| bondInsertDate | date | — | |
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

---

### 3.5 Collection: `bondWonDetails` (prefix: won)

| Column | Type | Default | Description |
|---|---|---|---|
| wonId | autoId | — | Firestore auto-generated |
| wonUserId | string | — | FK → users.userId |
| wonBondId | string | — | FK → userBonds.bondId |
| wonBondDbId | string | — | Copy from userBonds (for physical lookup) |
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

**Auto-seeded** on first load with Bengali alphabet characters.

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
| historyInsertDate | date | |
| historyInsertBy | string | userId |

**Purpose:** Records every bond that has been processed against a draw. Enables incremental matching — only new/unmatched bonds are checked on subsequent "Match All" clicks.

---

## 4. Functional Requirements

### FR-01: Login & Role-based Access
| ID | FR-01 |
|---|---|
| **Title** | Login & Role Routing |
| **Description** | App starts at login screen. User enters userName + password → system queries `users` collection WHERE `userName`. If match found, route to Admin UI or General User UI based on `userIsAdmin`. Invalid credentials show error. |
| **Post-login** | Admin sees 2-card dashboard. General user sees 3-card dashboard. |

### FR-02: Admin — User Management
| ID | FR-02 |
|---|---|
| **Title** | User CRUD (Admin only) |
| **Description** | Admin can create new users (admin or general), edit name/email/role, or delete users. New user is inserted into `users` collection. |

### FR-03: Admin — Draw Management
| ID | FR-03 |
|---|---|
| **Title** | Draw Month/Year & Number Entry |
| **Description** | Admin creates a new `drawMonthYear` entry (month, year, publish date, expire date, draw number). Then adds draw numbers via two tabs: |
| | **(Tab 1) PDF Upload:** Upload a Bangladesh Bank draw result PDF → pdf.js extracts Bengali text → converts Bengali digits to English digits (6-7 digits) + extracts Bengali prefix/series → **shows editable preview table** with all extracted data (each row: serialNumber, series, prizeTier, amount). Admin can edit any field, delete rows, then click **"Confirm"** to save to `drawNumbers`. |
| | **(Tab 2) Manual Input:** Two modes: **Single** (one text field + Add button) and **Multiple** (dynamic fields via "+ add more" button + "Add All" button). No series field in manual mode. Numbers added to the same preview table for final confirmation. |

### FR-04: General User — Bond Management
| ID | FR-04 |
|---|---|
| **Title** | Bond CRUD (General User) |
| **Description** | User can add new bonds (serial number, series/prefix, day/month/year in Bengali, bank name, location). `bondDbId` auto-generated. User can **view**, **edit**, **reject** (with required reason), and **delete** bonds. Rejected bonds are marked inactive with the rejection reason stored in `bondRejectReason`. |

### FR-05: Matching Engine
| ID | FR-05 |
|---|---|
| **Title** | Incremental Bond Matching |
| **Description** | User selects a `drawMonthYear` → clicks "Match All". System: |
| | 1. Fetches `userBonds` WHERE `bondIsActive = 1` |
| | 2. Excludes bonds already in `drawBondMatchingHistory` for this draw |
| | 3. For each unmatched bond, checks if `bondSerialNumber` matches any `drawSerialNumber` in this draw |
| | 4. Match → INSERT `bondWonDetails`, UPDATE `userBonds` (isActive=0, isGotPrize=1, bondDrawNumbersId=drawId) |
| | 5. Every checked bond → INSERT `drawBondMatchingHistory` |

### FR-06: Results & Encashment
| ID | FR-06 |
|---|---|
| **Title** | Win Tracking & Encashment |
| **Description** | User views matched bonds with prize tier, amount, and DbId. User can mark a win as "encashed" (updates `bondIsEncashThePrize=1`, `bondCashEncashDate=system date`) and updates `bondWonDetails.wonIsEncashed=1`, `wonEncashDate=system date`. |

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
| **Pending to Match** | COUNT(`drawMonthYear` WHERE at least 1 bond has no `drawBondMatchingHistory` entry for that draw) |
| **Total Win** | COUNT(`userBonds` WHERE `bondIsGotPrize = 1`) |

### 5.3 Pending Card — Drill-down (2 Levels)

**Level 1:** Click Pending card → table of all drawMonthYear entries:

| drawMonthYear | Draw Number | Total Draw Count | Total Bond Count | Pending Bond Count | Action |
|---|---|---|---|---|---|
| ০৩/২০২৬ | ৯৮ তম | 250 | 80 | 0 | Details |
| ০৬/২০২৬ | ৯৯ তম | 250 | 80 | 3 | Details |
| ০৯/২০২৬ | ১০০ তম | 300 | 80 | 4 | Details |

Every row shows a **Details** button (even 0 pending).

**Level 2:** Click Details → shows all user bonds with status per selected drawMonthYear:

| bondDbId | Serial Number | Sequence | Draw Status |
|---|---|---|---|
| RAJ00001 | ৯৪০৪৮৫৭৬ | খ ঘ | ✓ (in history) |
| DHA00001 | ০৩৯৪৮৫৭৬ | ক খ | ✗ (pending) |

---

## 6. Non-Functional Requirements

| ID | Requirement |
|---|---|
| NFR-01 | **Zero Cost** — No paid APIs, hosting, or services |
| NFR-02 | **No Usage Limits** — Unlimited clicks, uploads, and matches |
| NFR-03 | **Mobile-friendly** — Responsive UI that works on Android Chrome |
| NFR-04 | **Separate files** — index.html, css/style.css, js/app.js, js/firebase-config.js. All libraries downloaded locally under js/lib/. No CDN, no build tools, no npm. |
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
| A1 | PDF draw results are text-based (not scanned images). OCR is out of scope. |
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
- [ ] Pending card drill-down shows accurate draw/bond status.
- [ ] Encashment tracking works end-to-end.
- [ ] Admin dashboard shows user count and draw count.
- [ ] UI is fully usable on a 6-inch Android screen.
- [ ] Total project cost: **BDT 0** (zero).

---

*End of BRS v2.0*
