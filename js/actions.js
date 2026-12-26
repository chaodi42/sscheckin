// js/actions.js
function toggleAttendance(index) {
    attendance[index] = !attendance[index];
    renderRoster();
    updateSummaryStats();
}

function markAllPresent() {
    if (confirm('📌 標記所有人今日出席？')) {
        students.forEach((_, idx) => { attendance[idx] = true; });
        renderRoster();
        updateSummaryStats();
    }
}

function resetAttendance() {
    if (confirm('⚠️ 重設今日所有出席記錄？')) {
        students.forEach((_, idx) => { attendance[idx] = false; });
        renderRoster();
        updateSummaryStats();
    }
}

function showModal() {
    document.getElementById('addStudentModal').classList.add('active');
}

function hideModal() {
    document.getElementById('addStudentModal').classList.remove('active');
}

function clearModalInputs() {
    ['studentName', 'studentEnglishName', 'studentEmail', 'studentPhone', 'studentGroup']
        .forEach(id => { document.getElementById(id).value = ''; });
    document.querySelector('input[name="gender"][value="F"]').checked = true;
    document.getElementById('markPresent').checked = true;
}

function addNewStudentFromModal() {
    const name = document.getElementById('studentName').value.trim();
    const englishName = document.getElementById('studentEnglishName').value.trim();
    if (!name && !englishName) {
        alert('請填寫學員姓名或英文名');
        return;
    }
    const email = document.getElementById('studentEmail').value.trim();
    const phone = document.getElementById('studentPhone').value.trim();
    const group = document.getElementById('studentGroup').value.trim();
    const genderEl = document.querySelector('input[name="gender"]:checked');
    const markNow = document.getElementById('markPresent').checked;

    if (students.some(s => (name && s.name === name) || (!name && englishName && s.englishName === englishName))) {
        alert('⚠️ 學員 "' + (name || englishName) + '" 已存在！');
        return;
    }

    // Provisional ID for display only; the server assigns the real ID when saving
    let maxId = 0;
    students.forEach(s => {
        const n = parseInt(s.id, 10);
        if (!isNaN(n) && n > maxId) maxId = n;
    });

    students.push({
        row: null,
        id: maxId + 1,
        name: name,
        englishName: englishName,
        gender: genderEl ? genderEl.value : '',
        email: email,
        phone: phone,
        group: group,
        temporary: true
    });
    attendance[students.length - 1] = markNow;

    renderRoster();
    updateSummaryStats();
    hideModal();
    clearModalInputs();
    alert('✨ 已加入 ' + (name || englishName) + ' ✨\n\n請點擊「保存」將資料儲存至 Google Sheets');
}

function deleteTemporaryStudent(index) {
    const student = students[index];
    if (!student.temporary) return;
    if (confirm('確定刪除「' + (student.name || student.englishName) + '」嗎？')) {
        students.splice(index, 1);
        const next = {};
        Object.keys(attendance).forEach(k => {
            const i = parseInt(k, 10);
            if (i < index) next[i] = attendance[k];
            else if (i > index) next[i - 1] = attendance[k];
        });
        attendance = next;
        renderRoster();
        updateSummaryStats();
    }
}
