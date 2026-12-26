// Deploy as Web App (Execute as: Me, Access: Anyone), then paste the /exec URL into js/config.js.
// Layout of each class sheet: row 1 totals, row 2 headers with class dates from H2 onward,
// students from row 3: A=ID, B=姓名, C=Name, D=性別, E=Email, F=電話, G=團契.
// The first (parent) sheet is never read or written.

var FIRST_DATE_COL = 8;  // H
var FIRST_STUDENT_ROW = 3;
var INFO_COLS = 7;       // A..G

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function getClassSheet_(code) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(String(code || '').trim());
  if (!sheet || sheet.getSheetId() === ss.getSheets()[0].getSheetId()) return null;
  return sheet;
}

function cellToDate_(v) {
  if (v instanceof Date) {
    return Utilities.formatDate(v, SpreadsheetApp.getActiveSpreadsheet().getSpreadsheetTimeZone(), 'yyyy-MM-dd');
  }
  var m = String(v || '').trim().match(/^(\d{4})[-\/](\d{1,2})[-\/](\d{1,2})$/);
  if (!m) return '';
  return m[1] + '-' + ('0' + m[2]).slice(-2) + '-' + ('0' + m[3]).slice(-2);
}

function readDates_(sheet) {
  var lastCol = sheet.getLastColumn();
  if (lastCol < FIRST_DATE_COL) return [];
  var vals = sheet.getRange(2, FIRST_DATE_COL, 1, lastCol - FIRST_DATE_COL + 1).getValues()[0];
  return vals.map(cellToDate_);
}

// Last row (>= 2) where any of columns A..G has content
function lastStudentRow_(sheet) {
  var last = sheet.getLastRow();
  if (last < FIRST_STUDENT_ROW) return FIRST_STUDENT_ROW - 1;
  var vals = sheet.getRange(FIRST_STUDENT_ROW, 1, last - FIRST_STUDENT_ROW + 1, INFO_COLS).getValues();
  for (var i = vals.length - 1; i >= 0; i--) {
    if (vals[i].some(function (c) { return String(c).trim() !== ''; })) return FIRST_STUDENT_ROW + i;
  }
  return FIRST_STUDENT_ROW - 1;
}

function doGet(e) {
  try {
    var sheet = getClassSheet_(e.parameter.class);
    if (!sheet) return json_({ success: false, message: '找不到班級分頁：' + (e.parameter.class || '') });

    var dates = readDates_(sheet);
    var lastRow = lastStudentRow_(sheet);
    var students = [];
    if (lastRow >= FIRST_STUDENT_ROW) {
      var lastCol = Math.max(sheet.getLastColumn(), FIRST_DATE_COL + dates.length - 1);
      var vals = sheet.getRange(FIRST_STUDENT_ROW, 1, lastRow - FIRST_STUDENT_ROW + 1, lastCol).getValues();
      vals.forEach(function (r, i) {
        if (!r.slice(0, INFO_COLS).some(function (c) { return String(c).trim() !== ''; })) return;
        var att = {};
        dates.forEach(function (d, k) {
          var v = r[FIRST_DATE_COL - 1 + k];
          if (d && v !== '' && v !== null) att[d] = v;
        });
        students.push({
          row: FIRST_STUDENT_ROW + i,
          id: r[0] === '' ? '' : String(r[0]),
          name: String(r[1]).trim(),
          englishName: String(r[2]).trim(),
          gender: String(r[3]).trim(),
          email: String(r[4]).trim(),
          phone: String(r[5]).trim(),
          group: String(r[6]).trim(),
          attendance: att
        });
      });
    }
    return json_({ success: true, code: sheet.getName(), dates: dates.filter(String), students: students });
  } catch (err) {
    return json_({ success: false, message: String(err) });
  }
}

function doPost(e) {
  var lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    var data = JSON.parse(e.postData.contents);
    var sheet = getClassSheet_(data.code);
    if (!sheet) return json_({ success: false, message: 'Unknown class' });

    // Dates that are not pre-set in row 2 are never saved
    var dateIdx = readDates_(sheet).indexOf(String(data.date || ''));
    if (dateIdx === -1) return json_({ success: false, message: 'Date not found in sheet; nothing saved' });
    var dateCol = FIRST_DATE_COL + dateIdx;

    var lastRow = lastStudentRow_(sheet);

    // Existing students: only rows that still look like students are updated
    (data.students || []).forEach(function (s) {
      var row = Number(s.row);
      if (row < FIRST_STUDENT_ROW || row > lastRow) return;
      sheet.getRange(row, dateCol).setValue(s.present ? 1 : 0);
    });

    // New students are appended below the existing ones with the next numeric ID
    var newStudents = data.newStudents || [];
    var assigned = [];
    if (newStudents.length) {
      var maxId = 0;
      if (lastRow >= FIRST_STUDENT_ROW) {
        sheet.getRange(FIRST_STUDENT_ROW, 1, lastRow - FIRST_STUDENT_ROW + 1, 1).getValues().forEach(function (r) {
          var n = parseInt(r[0], 10);
          if (!isNaN(n) && n > maxId) maxId = n;
        });
      }
      newStudents.forEach(function (s) {
        lastRow++;
        maxId++;
        assigned.push({ id: maxId, row: lastRow });
        sheet.getRange(lastRow, 1, 1, INFO_COLS).setValues([[
          maxId, s.name || '', s.englishName || '', s.gender || '', s.email || '', s.phone || '', s.group || ''
        ]]);
        sheet.getRange(lastRow, dateCol).setValue(s.present ? 1 : 0);
      });
    }
    return json_({ success: true, newStudents: assigned });
  } catch (err) {
    return json_({ success: false, message: String(err) });
  } finally {
    lock.releaseLock();
  }
}
