// js/render.js
function setSyncStatus(status, text) {
    const el = document.getElementById('syncStatus');
    if (el) {
        el.className = 'sync-status ' + status;
        el.textContent = text;
    }
}

function updateDateWarning() {
    const el = document.getElementById('dateWarning');
    const saveBtn = document.getElementById('saveAttendanceBtn');
    if (isClassDay()) {
        el.style.display = 'none';
        if (!isSaving) saveBtn.disabled = false;
    } else {
        el.style.display = 'block';
        el.textContent = '⚠️ 今天（' + todayKey + '）不是本班預設的上課日期，出席記錄將不會被儲存。';
        saveBtn.disabled = true;
    }
}

// Missing fields never break the layout: fall back to placeholders
function renderRoster() {
    const container = document.getElementById('studentList');
    if (!container) return;

    if (!students.length) {
        container.innerHTML = '<li style="text-align:center;padding:30px;">📭 尚無學員，請新增或檢查資料</li>';
        return;
    }

    container.innerHTML = '';
    students.forEach((student, idx) => {
        const li = document.createElement('li');
        li.className = 'student-item';
        if (attendance[idx]) li.className += ' present';
        if (student.temporary) li.className += ' temporary';

        const infoDiv = document.createElement('div');
        infoDiv.className = 'student-info';

        const nameDiv = document.createElement('div');
        nameDiv.className = 'student-name';
        const idStr = student.id !== undefined && student.id !== null ? String(student.id).trim() : '';
        const names = [student.name, student.englishName].filter(n => n && String(n).trim());
        const nameStr = names.length ? names.join(' ') : '（未填姓名）';
        nameDiv.textContent = idStr ? (idStr + '. ' + nameStr) : nameStr;

        if (student.temporary) {
            const badge = document.createElement('span');
            badge.className = 'student-badge';
            badge.textContent = '新增';
            nameDiv.appendChild(badge);
        }
        infoDiv.appendChild(nameDiv);

        if (student.email) {
            const emailDiv = document.createElement('div');
            emailDiv.className = 'student-email';
            emailDiv.textContent = student.email;
            infoDiv.appendChild(emailDiv);
        }
        const meta = [student.group, student.phone].filter(Boolean).join(' ・ ');
        if (meta) {
            const metaDiv = document.createElement('div');
            metaDiv.className = 'student-meta';
            metaDiv.textContent = meta;
            infoDiv.appendChild(metaDiv);
        }

        const checkWrapper = document.createElement('div');
        checkWrapper.className = 'attendance-checkbox';
        const cb = document.createElement('input');
        cb.type = 'checkbox';
        cb.checked = !!attendance[idx];
        cb.addEventListener('change', () => toggleAttendance(idx));
        checkWrapper.appendChild(cb);

        li.appendChild(infoDiv);
        li.appendChild(checkWrapper);

        if (student.temporary) {
            const delBtn = document.createElement('span');
            delBtn.className = 'delete-student';
            delBtn.textContent = '✖';
            delBtn.title = '刪除此學員';
            delBtn.addEventListener('click', () => deleteTemporaryStudent(idx));
            li.appendChild(delBtn);
        }
        container.appendChild(li);
    });
}

function updateSummaryStats() {
    let present = 0;
    for (const key in attendance) {
        if (attendance[key] === true) present++;
    }
    document.getElementById('presentCount').innerText = present;
    document.getElementById('totalStudents').innerText = students.length;
}
