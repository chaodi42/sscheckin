// js/api.js
// Global state for the class page
let classCode = '';
let className = '';
let classDates = [];
let todayKey = '';
let students = [];
let attendance = {};
let isSaving = false;

function formatLocalDate(d) {
    const pad = n => String(n).padStart(2, '0');
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
}

function isClassDay() {
    return classDates.indexOf(todayKey) !== -1;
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

// Load the class name from the parent sheet (read-only)
async function loadClassName() {
    try {
        const classes = await fetchClasses();
        const found = classes.find(c => c.code === classCode);
        className = found && found.name ? found.name : classCode;
    } catch (e) {
        className = classCode;
    }
}

// Load students and class dates of this class' sheet via Apps Script
async function loadClassData() {
    setSyncStatus('syncing', '🔄 同步中...');
    const container = document.getElementById('studentList');
    container.innerHTML = '<li class="loading-spinner">📖 載入學員資料中...</li>';

    try {
        const url = CONFIG.API_URL + (CONFIG.API_URL.indexOf('?') === -1 ? '?' : '&') +
            'class=' + encodeURIComponent(classCode);
        const response = await fetch(url, { cache: 'no-store' });
        if (!response.ok) throw new Error('HTTP ' + response.status);
        const result = await response.json();
        if (!result.success) throw new Error(result.message || '無法載入資料');

        classDates = result.dates || [];
        students = (result.students || []).map(s => ({
            row: s.row,
            id: s.id,
            name: s.name || '',
            englishName: s.englishName || '',
            gender: s.gender || '',
            email: s.email || '',
            phone: s.phone || '',
            group: s.group || '',
            present: !!(s.attendance && String(s.attendance[todayKey]) === '1'),
            temporary: false
        }));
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
        mode: 'no-cors',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify(payload)
    }).then(() => {
        setSaveButton('✅ 儲存成功!', '#27ae60', true);
        // Reload so newly added students get their real IDs from the sheet
        setTimeout(async () => {
            await loadClassData();
            setSaveButton('💾 保存', '', false);
            isSaving = false;
        }, 2000);
    }).catch((error) => {
        console.error('Save failed:', error);
        setSyncStatus('error', '❌ 儲存失敗');
        setSaveButton('⚠️ 儲存失敗，請重試', '#e74c3c', false);
        setTimeout(() => setSaveButton('💾 保存', '', false), 3000);
        isSaving = false;
    });
}
