// js/main.js
document.addEventListener('DOMContentLoaded', initializeApp);

async function initializeApp() {
    const today = new Date();
    todayKey = formatLocalDate(today);
    document.getElementById('currentDate').innerText = today.toLocaleDateString('zh-HK', {
        year: 'numeric', month: 'long', day: 'numeric', weekday: 'long'
    });

    classCode = (new URLSearchParams(window.location.search).get('code') || '').trim();
    if (!classCode) {
        document.getElementById('studentList').innerHTML =
            '<li class="error-message">⚠️ 未指定班級，請從首頁選擇班級</li>';
        setSyncStatus('error', '❌ 未指定班級');
        return;
    }

    document.getElementById('markAllBtn').onclick = markAllPresent;
    document.getElementById('resetAttendanceBtn').onclick = resetAttendance;
    document.getElementById('saveAttendanceBtn').onclick = saveAttendance;
    document.getElementById('openModalBtn').onclick = showModal;
    document.getElementById('closeModalBtn').onclick = hideModal;
    document.getElementById('confirmAddBtn').onclick = addNewStudentFromModal;
    window.onclick = function (e) {
        if (e.target === document.getElementById('addStudentModal')) hideModal();
    };

    if (!(await loadClassName())) {
        document.getElementById('studentList').innerHTML =
            '<li class="error-message">⚠️ 找不到班級「' + classCode + '」</li>';
        setSyncStatus('error', '❌ 找不到班級');
        return;
    }
    const title = className + '簽到系統';
    document.title = title;
    document.getElementById('pageTitle').textContent = '✝️ ' + title;

    await loadClassData();
}
