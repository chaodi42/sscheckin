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
