// js/api.js
// Global state for the class page
let classCode = '';
let className = '';
let classDates = [];
let todayCol = -1;
const FIRST_DATE_COL = 7; // column H
let todayKey = '';
let students = [];
let attendance = {};
let isSaving = false;

function formatLocalDate(d) {
    const pad = n => String(n).padStart(2, '0');
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
}

function isClassDay() {
    return todayCol !== -1;
}

function sortStudents() {
    students.sort((a, b) => {
        const idA = parseInt(a.id, 10);
        const idB = parseInt(b.id, 10);
        if (isNaN(idA) && isNaN(idB)) return 0;
        if (isNaN(idA)) return 1;
        if (isNaN(idB)) return -1;
        return idA - idB;
    });
}

// Load the class name from the parent sheet (read-only); returns false if the code is not a listed class
async function loadClassName() {
    try {
        const classes = await fetchClasses();
        const found = classes.find(c => c.code === classCode);
        if (!found) return false;
        className = found.name || classCode;
    } catch (e) {
        className = classCode;
    }
    return true;
}

// "1/10" or "1/10/2027" -> true if it is today
function dateLabelIsToday(label) {
    const m = String(label || '').trim().match(/^(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?$/);
    if (!m) return false;
    const now = new Date();
    if (Number(m[1]) !== now.getMonth() + 1 || Number(m[2]) !== now.getDate()) return false;
    if (!m[3]) return true;
    const y = Number(m[3]);
    return y === now.getFullYear() || y === now.getFullYear() % 100;
}

// Load students and class dates from this class' own tab (published CSV)
async function loadClassData() {
    setSyncStatus('syncing', '🔄 同步中...');
    const container = document.getElementById('studentList');
    container.innerHTML = '<li class="loading-spinner">📖 載入學員資料中...</li>';

    try {
        const rows = await fetchTabRows(classCode);
        if (!rows) throw new Error('找不到班級分頁「' + classCode + '」');

        // Row 2 holds the class dates from column H; students start at row 3
        const header = rows[1] || [];
        classDates = [];
        todayCol = -1;
        for (let c = FIRST_DATE_COL; c < header.length; c++) {
            if (!header[c]) continue;
            classDates.push(header[c]);
            if (dateLabelIsToday(header[c])) todayCol = c;
        }

        students = [];
        rows.slice(2).forEach((r, i) => {
            const get = k => (r[k] || '').trim();
            if (![0, 1, 2, 3, 4, 5, 6].some(k => get(k) !== '')) return;
            students.push({
                row: i + 3,
                id: get(0),
                name: get(1),
                englishName: get(2),
                gender: get(3),
                email: get(4),
                phone: get(5),
                group: get(6),
                present: todayCol >= 0 && get(todayCol) === '1',
                temporary: false
            });
        });
        sortStudents();
        attendance = {};
        students.forEach((s, i) => { attendance[i] = s.present; });

        setSyncStatus('synced', '✅ 已同步 (' + students.length + '位學員)');
        updateDateWarning();
        renderRoster();
        updateSummaryStats();
    } catch (error) {
        console.error('Failed to load data:', error);
        setSyncStatus('error', '❌ 載入失敗');
        container.innerHTML = '<li class="error-message">⚠️ 無法載入資料: ' + error.message + '</li>';
        students = [];
        attendance = {};
        updateSummaryStats();
    }
}

function setSaveButton(text, color, disabled) {
    const btn = document.getElementById('saveAttendanceBtn');
    btn.textContent = text;
    btn.style.backgroundColor = color || '';
    btn.disabled = !!disabled;
}

// Save today's attendance; the server ignores the request if today is not a pre-set class date
function saveAttendance() {
    if (isSaving) return;
    if (!isClassDay()) {
        alert('⚠️ 今天不是本班的上課日期，無法儲存出席記錄。');
        return;
    }
    if (!CONFIG.API_URL || CONFIG.API_URL.indexOf('http') !== 0) {
        alert('⚠️ 尚未設定儲存服務（js/config.js 的 API_URL）。');
        return;
    }
    if (students.length === 0) {
        alert('⚠️ 沒有學員資料可以儲存！');
        return;
    }

    isSaving = true;
    setSaveButton('⏳ 儲存中...', '', true);
    setSyncStatus('syncing', '🔄 儲存中...');

    const payload = {
        code: classCode,
        date: todayKey,
        students: students.map((s, i) => ({ s, i })).filter(x => !x.s.temporary).map(x => ({
            row: x.s.row,
            id: x.s.id,
            present: !!attendance[x.i]
        })),
        newStudents: students.map((s, i) => ({ s, i })).filter(x => x.s.temporary).map(x => ({
            name: x.s.name,
            englishName: x.s.englishName,
            gender: x.s.gender,
            email: x.s.email,
            phone: x.s.phone,
            group: x.s.group,
            present: !!attendance[x.i]
        }))
    };

    fetch(CONFIG.API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify(payload)
    }).then(response => response.json()).then(result => {
        if (!result.success) throw new Error(result.message || '儲存失敗');

        // Adopt the IDs/rows assigned by the server instead of reloading (published data can lag)
        const assigned = result.newStudents || [];
        let k = 0;
        students.forEach(s => {
            if (!s.temporary) return;
            const a = assigned[k++];
            if (a) { s.id = a.id; s.row = a.row; }
            s.temporary = false;
        });
        renderRoster();
        updateSummaryStats();
        setSyncStatus('synced', '✅ 已儲存');
        setSaveButton('✅ 儲存成功!', '#27ae60', true);
        setTimeout(() => {
            setSaveButton('💾 保存', '', false);
            isSaving = false;
        }, 2000);
    }).catch((error) => {
        console.error('Save failed:', error);
        setSyncStatus('error', '❌ 儲存失敗');
        setSaveButton('⚠️ 儲存失敗，請重試', '#e74c3c', false);
        alert('儲存失敗，資料尚未儲存，請稍後重試。\n' + error.message);
        setTimeout(() => setSaveButton('💾 保存', '', false), 3000);
        isSaving = false;
    });
}
