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