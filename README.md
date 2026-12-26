# sscheckin
CBCGB Sunday School Checkin System — attendance check-in for multiple classes, stored in Google Sheets.

- `index.html` — home page; lists classes from the parent sheet (published CSV, columns A=code, B=name, C=room).
- `class.html?code=SK001` — check-in page for one class; title is `<class name>簽到系統`.
- Students and dates are read from each class tab via the published spreadsheet (tab list from `pubhtml`, then `pub?gid=…&output=csv`). A class with no tab (e.g. CC100) has no attendance page.
- `apps-script/Code.gs` — Google Apps Script web app used only for saving (`doPost`; never touches the first/parent tab).
  Deploy it as a Web App (Execute as: Me, Access: Anyone) and paste the `/exec` URL into `js/config.js` (`API_URL`).

Class tab layout: row 2 holds class dates from `H2`; students start at row 3 (A=ID, B=姓名, C=Name, D=性別, E=Email, F=電話, G=團契);
attendance is `1`/`0`. Saving on a date not present in row 2 is ignored. New students are appended with the next ID.

Run locally: `python3 -m http.server` and open http://localhost:8000.

## User Guide for Teachers

### Open your class page
1. Open the check-in website. The home page lists all Sunday School classes.
2. Tap your class. Classes marked 「尚未開放簽到」 are not open for check-in yet.
3. Your class page opens, titled with your class name followed by 簽到系統. Today's date and your student list appear automatically.

To switch classes, tap **← 返回班級列表** at the top.

### Record attendance
1. Find each student in the list and tick the checkbox on the right for those who are present. The row turns green.
2. The counter at the bottom (e.g. `3/4 出席`) shows how many are present out of the total.
3. Tap **💾 保存** when done. When it shows 「✅ 儲存成功!」 the attendance is saved, and the list refreshes.

> ## ⚠️ **IMPORTANT — PLEASE BE PATIENT!** ⚠️
> ### 🛑 **Do NOT close or leave the page until you see 「✅ 儲存成功!」**
> ### ⏳ **Saving to the central place takes some time. Please wait patiently — it may take a few seconds.**

Shortcuts:
- **全體出席** marks everyone present (you will be asked to confirm).
- **重設** clears all of today's ticks (you will be asked to confirm).

You can tick or untick students and save again at any time on the same day; the latest save is what is kept.

### Add a new student
1. Tap **➕ 加入新學員**.
2. Fill in what you know. At least a Chinese name or an English name is required; the other fields are optional. Choose 姊妹 or 弟兄.
3. Leave 「立即標記為出席」 ticked if the student is here today, then tap **加入**.
4. The new student appears in the list marked 「新增」. **Remember to tap 💾 保存** — new students are only recorded after saving.
5. Added a student by mistake? Before saving, tap the **✖** next to their name to remove them.

### Good to know
- **Class days only:** attendance can only be saved on your class's scheduled dates. On any other day a yellow notice appears and the Save button is disabled.
- **Missing information:** if a student has no name or contact details recorded, they still appear in the list; blank details are simply not shown.
- **Status indicator** (next to the date): ✅ 已同步 means the list is up to date; 🔄 means it is loading or saving; ❌ means something went wrong.
- **If loading fails:** check your internet connection and refresh the page.
- **If saving fails:** tap Save again. If it keeps failing, contact the administrator.
- Please do not refresh or close the page while it shows 「儲存中...」.
- Student information is for Sunday School ministry use only and must be kept confidential.

## Design Document

### Overview
A static website (plain HTML/CSS/JavaScript, no build step, hosted on GitHub Pages) plus a small Google Apps Script. Google Sheets is the only data store.

```
Browser (index.html / class.html)
   ├─ READ  ──> published spreadsheet (pubhtml + CSV)      read-only, no auth
   └─ WRITE ──> Apps Script web app (doPost) ──> Google Sheet
```

### Project structure
| Path | Purpose |
|---|---|
| `index.html` | Home page: list of classes |
| `class.html` | Attendance page for one class, selected by `?code=<class code>` |
| `css/style.css` | All styles (light blue / light green theme) |
| `js/config.js` | `PARENT_CSV_URL` (published CSV) and `API_URL` (Apps Script `/exec` URL) |
| `js/csv.js` | CSV parser, class list loader, tab-name→gid lookup, per-tab CSV loader |
| `js/home.js` | Renders the class cards on the home page |
| `js/api.js` | Class page state, loading class data, date matching, saving |
| `js/render.js` | Renders the roster, summary counts, and the "not a class day" warning |
| `js/actions.js` | UI actions: toggle/mark all/reset, add-student modal, remove a newly added student |
| `js/main.js` | Class page start-up: reads the code, validates the class, sets the title, wires buttons |
| `apps-script/Code.gs` | Server side; deployed separately inside the spreadsheet |

Scripts are loaded with a `?v=N` query string; bump `N` in the HTML to force browsers to drop cached copies.

### Spreadsheet data model
- **First tab (parent sheet):** row 1 is a header; each following row has class code (col A), class name (col B), room (col C). The app only reads it and never writes to it.
- **Class tabs:** the tab name equals the class code.
  - Row 1: totals (formulas, untouched).
  - Row 2: headers; `A..G` = ID, 姓名, Name, 性別, Email, 電話, 團契; class dates start at `H2`, one column per class.
  - Row 3 onward: one student per row. Attendance cell: `1` = present, `0` = absent, blank = not recorded.
- A class listed in the parent sheet without a tab (e.g. CC100) has no attendance page.

### Read flow
1. The spreadsheet is published to the web. The page fetches `.../pub?output=csv` (first tab) to build the class list.
2. To find a tab, it fetches `.../pubhtml` (CORS-enabled) and extracts `name`/`gid` pairs from the page's tab list.
3. It fetches `.../pub?output=csv&gid=<gid>&single=true` for the class tab and parses it: row 2 gives the dates, rows 3+ give students (a row counts as a student if any of columns A–G has content).
4. Published CSV shows dates as `M/D` (no year), so "today" is matched by month and day (a year, if present, must also match). The matching column also supplies today's existing attendance, so reopening the page shows what was already saved.
5. Students are sorted by numeric ID; missing fields are tolerated (placeholder name, blank details omitted).

Published data can lag the live sheet by a short time, so a reload right after saving may briefly show older data.

### Write flow (`doPost` in Apps Script)
The browser sends `POST` with `Content-Type: text/plain` (avoids a CORS preflight) and reads the JSON reply (`{success, message, newStudents:[{id,row}]}`). The page only shows "saved" when `success` is true, and then adopts the IDs/rows assigned by the server (it does not reload, because published data can lag). Any failure (network, access denied, date not found) is shown to the user.

Payload:
```json
{
  "code": "SK001",
  "date": "2027-01-10",
  "students": [{ "row": 3, "id": "1", "present": true }],
  "newStudents": [{ "name": "", "englishName": "", "gender": "F", "email": "", "phone": "", "group": "", "present": true }]
}
```

Server rules:
- The tab must exist and must not be the first (parent) tab.
- `date` must equal one of the dates in row 2 (compared as `yyyy-MM-dd` in the spreadsheet time zone). If not, nothing is saved.
- Existing students: `1`/`0` is written to the date column of the given row, only if the row is within the student range.
- New students are appended after the last student row; the ID is `max numeric ID + 1` (assigned by the server, the browser's ID is display-only), columns A–G are filled and the date cell is set to `1`/`0`.
- A script lock serializes concurrent saves so IDs and rows do not collide.

### Client-side safeguards
- Save is disabled when today is not one of the class dates.
- Save is blocked if `API_URL` is not configured, if a save is already running, or if there are no students.
- Duplicate names are rejected when adding a student; a newly added student can be removed until saved.
- All text is inserted with `textContent` (no HTML injection from sheet data).

### Deployment
- **Site:** push to the `main` branch; GitHub Pages serves the static files.
- **Apps Script:** paste `Code.gs` into the spreadsheet's Apps Script editor; deploy as a Web App (Execute as: Me, Access: Anyone); put the `/exec` URL in `js/config.js`. After editing the script, create a new version of the same deployment so the URL does not change.

### Known limitations
- The web app URL is public; anyone with it can submit attendance. It only writes to existing class tabs and pre-set dates.
- The `doGet` function in `Code.gs` is not used by the site.
