# Business Requirement Specification (BRS)

## Prize Bond Matching System — Bangladesh Bank Tk. 100 Prize Bond

| **Metadata** | |
|---|---|
| **Project Name** | Prize Bond Match System |
| **Version** | 1.0 |
| **Date** | 2026-07-04 |
| **Prepared By** | System Analyst |
| **Platform** | Web (Mobile-first, runs on Android browser) |
| **Tech Stack** | HTML5, CSS3, Vue.js 2.x, Bootstrap 4/5, Axios, pdf.js |
| **Data Store** | Google Sheets (via Google Apps Script REST API) |
| **License** | Free & Open — No usage limits |

---

## 1. Introduction

### 1.1 Purpose
The purpose of this system is to automate the matching of Bangladesh Bank Tk. 100 Prize Bond serial numbers against published draw results. The goal is to eliminate the tedious manual process of checking each bond one-by-one when new draw results are published.

### 1.2 Background
The user's father owns a large number of Tk. 100 prize bonds. Every time Bangladesh Bank publishes a new draw result (as a PDF), it becomes extremely laborious to manually check each bond serial against the prize list. The system will bridge this gap by:

- Allowing the father to maintain his bond serial numbers in a private Google Sheet.
- Allowing the user (admin) to upload/paste draw result numbers into another Google Sheet.
- Providing a one-click matching mechanism that instantly highlights winning bonds and their prize amounts.

### 1.3 Scope
- In-scope: Serial number management (admin & user), PDF-to-number extraction, matching logic, result display, Google Sheets integration via REST API.
- Out-of-scope: Payment processing, physical bond verification, multi-currency support, user authentication beyond basic access control.

---

## 2. System Architecture

```
┌─────────────────────────────────────────────────────┐
│                 Android Mobile Browser               │
│         (Single index.html — PWA-ready)              │
├─────────────────────────────────────────────────────┤
│  ┌─────────┐  ┌──────────┐  ┌────────┐  ┌────────┐ │
│  │ Bootstrap│  │ Vue.js 2 │  │ Axios  │  │ pdf.js │ │
│  │  (UI)    │  │ (Logic)  │  │ (HTTP) │  │ (PDF)  │ │
│  └─────────┘  └──────────┘  └────────┘  └────────┘ │
│                        │                              │
│                   HTTPS / REST                        │
│                        │                              │
├────────────────────────┼──────────────────────────────┤
│            Google Apps Script Web App                 │
│  ┌────────────────────┼──────────────────────────┐   │
│  │         Google Sheets API (SpreadsheetApp)    │   │
│  │  ┌─────────────────┴──────────────────┐      │   │
│  │  │  Admin Sheet (Draw Result Numbers)  │      │   │
│  │  │  User Sheet  (Bond Serial Numbers)  │      │   │
│  │  └────────────────────────────────────┘      │   │
│  └──────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────┘
```

### 2.1 Data Flow
1. User (father) adds his bond serial numbers → POST → User Google Sheet.
2. Admin (user) uploads PDF or pastes draw result → PDF parsed → numbers extracted → POST → Admin Google Sheet.
3. User clicks **"Match All"** → System fetches both sheets → Compares arrays → Returns matched numbers with prize tier.
4. Results displayed in a highlighted table.

---

## 3. Functional Requirements

### FR-01: Admin Number Management
| ID | FR-01 |
|---|---|
| **Title** | Admin Number Input & Management |
| **Description** | Admin can add, view, edit, and delete draw result serial numbers. |
| **Input Methods** | (a) Manual text input (one per line or comma-separated). (b) PDF upload — auto-extracts 6/7-digit numbers. |
| **Storage** | Google Sheet named **"AdminSheet"** with columns: `ID, SerialNumber, PrizeTier, Amount, DrawDate, AddedOn`. |
| **API** | `GET /admin/numbers`, `POST /admin/numbers`, `PUT /admin/numbers/:id`, `DELETE /admin/numbers/:id` |

### FR-02: User Number Management
| ID | FR-02 |
|---|---|
| **Title** | User (Father) Number Input & Management |
| **Description** | End-user can add, view, and delete his own prize bond serial numbers. |
| **Input Methods** | Manual text input (one per line or comma-separated). |
| **Storage** | Google Sheet named **"UserSheet"** with columns: `ID, SerialNumber, BondValue, AddedOn`. |
| **API** | `GET /user/numbers`, `POST /user/numbers`, `DELETE /user/numbers/:id` |

### FR-03: PDF to Number Converter
| ID | FR-03 |
|---|---|
| **Title** | PDF Text Extraction & Number Parsing |
| **Description** | Upload a PDF (draw result), extract all text using pdf.js, then apply regex to filter only valid 6-digit or 7-digit Bangladeshi prize bond serial numbers. |
| **Regex** | `\b\d{6}\b` or `\b\d{7}\b` (configurable). |
| **Preview** | Show extracted numbers in a modal before saving to AdminSheet. |

### FR-04: Matching Engine
| ID | FR-04 |
|---|---|
| **Title** | Serial Number Matching |
| **Description** | Compare every number in UserSheet against AdminSheet. For each match, display: matched number, prize tier, prize amount, and draw date. |
| **Logic** | `UserNumbers.filter(n => AdminNumbers.includes(n))` |
| **Prize Mapping** | |
| | **Match Position** | **Prize Tier** | **Amount (Tk.)** |
| | 1st Prize | 1st | 2,00,000 |
| | 2nd Prize (×2) | 2nd | 1,00,000 |
| | 3rd Prize (×4) | 3rd | 50,000 |
| | 4th Prize (×10) | 4th | 10,000 |
| | 5th Prize (×50) | 5th | 2,000 |
| | 6th Prize (×100) | 6th | 1,000 |
| | Last 2-digit | 7th | 200 |
| | Last 1-digit | 8th | 100 |
| *Note: Exact prize tier detection requires the admin to tag each number with a tier when adding.* |

### FR-05: Results Display
| ID | FR-05 |
|---|---|
| **Title** | Match Results View |
| **Description** | Show a clean, responsive table of all matched numbers with prize details. Highlight matched rows (e.g., green background). Show summary: total matched, total prize amount. |

### FR-06: Google Sheets CRUD via REST
| ID | FR-06 |
|---|---|
| **Title** | Google Sheets Integration |
| **Description** | A Google Apps Script Web App acts as a REST API bridge. It handles `doGet()` and `doPost()` to read/write Google Sheets. |
| **Endpoints** | |
| | `/exec?action=getAdmin` | Returns all admin numbers as JSON |
| | `/exec?action=getUser` | Returns all user numbers as JSON |
| | `/exec?action=addAdmin` | POST body with new admin number(s) |
| | `/exec?action=addUser` | POST body with new user number(s) |
| | `/exec?action=deleteAdmin` | POST body with ID to delete from admin |
| | `/exec?action=deleteUser` | POST body with ID to delete from user |
| | `/exec?action=updateAdmin` | POST body with ID + updated fields |
| **Auth** | Simple token-based or deploy as "Anyone" with app-level key. |

---

## 4. Non-Functional Requirements

| ID | Requirement |
|---|---|
| NFR-01 | **Zero Cost** — No paid APIs, hosting, or services. |
| NFR-02 | **No Usage Limits** — Unlimited clicks, uploads, and matches. |
| NFR-03 | **Mobile-friendly** — Responsive UI that works on Android Chrome. |
| NFR-04 | **Offline-capable** — Core UI loads from single HTML file; Google Sheets requires internet. |
| NFR-05 | **Performance** — Matching 10,000 numbers should complete in <3 seconds. |
| NFR-06 | **Data Privacy** — No third-party data storage. Data stays in user's own Google account. |
| NFR-07 | **Simplicity** — Single HTML file, no build tools, no npm, no compilation. |

---

## 5. User Interface (Wireframes)

### 5.1 Main Layout (Mobile-first)

```
┌─────────────────────────────────────┐
│  🇧🇩 Prize Bond Match System       │
│  ─────────────────────────────────  │
│  [Admin Panel] [My Bonds] [Match]  │  ← Tab Bar
├─────────────────────────────────────┤
│                                     │
│  ┌─────────────────────────────┐   │
│  │    Active Tab Content       │   │
│  │                             │   │
│  │  (Depends on selected tab)  │   │
│  │                             │   │
│  └─────────────────────────────┘   │
│                                     │
│  --- Summary Bar (on Match tab) ---│
│  Total Admin: 1,250  │             │
│  Total User: 542     │             │
│  Matched: 3          │             │
│  Total Prize: 3,51,200 Tk. │       │
└─────────────────────────────────────┘
```

### 5.2 Tabs
1. **Admin Tab** — Text area for pasting numbers, PDF upload button, number list table with delete.
2. **My Bonds Tab** — Text area for entering bond serials, number list table with delete.
3. **Match Tab** — "Match All" button, results table with prize tier & amount, summary.

---

## 6. Prize Bond Reference (Tk. 100)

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

## 7. Assumptions & Constraints

| # | Item |
|---|---|
| A1 | Admin and user share the same Google Apps Script deployment (single Gmail account for both sheets). |
| A2 | The user's father's device has internet access during matching. |
| A3 | PDF draw results are text-based (not scanned images). If scanned, OCR is out of scope. |
| A4 | Bond serial numbers are exactly 6 or 7 digits. |
| C1 | Google Apps Script has a daily quota (but sufficient for personal use). |
| C2 | No real-time sync — user must explicitly click "Match" to get latest data. |

---

## 8. Future Enhancements (Optional)

- Push notifications when new draw results are added.
- Support for Tk. 200, Tk. 500, Tk. 1000 prize bonds.
- OCR integration for scanned PDFs (Tesseract.js).
- Export match results to PDF/CSV.
- Multi-user support with Google OAuth authentication.

---

## 9. Success Criteria

- [ ] User can upload a PDF and extract numbers with ≥99% accuracy.
- [ ] Matching 5,000+ numbers completes in <5 seconds.
- [ ] UI is fully usable on a 6-inch Android screen.
- [ ] Total project cost: **BDT 0** (zero).
- [ ] Google Sheets updates reflect instantly on next match.

---

*End of BRS v1.0*
