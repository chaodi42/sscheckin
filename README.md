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
