// js/home.js
document.addEventListener('DOMContentLoaded', async function () {
    const container = document.getElementById('classList');
    try {
        const classes = await fetchClasses();
        if (!classes.length) {
            container.innerHTML = '<div class="error-message">📭 尚未有班級資料</div>';
            return;
        }
        container.innerHTML = '';
        classes.forEach(c => {
            const a = document.createElement('a');
            a.className = 'class-card';
            a.href = 'class.html?code=' + encodeURIComponent(c.code);
            const title = document.createElement('div');
            title.className = 'class-name';
            title.textContent = c.name || c.code;
            const meta = document.createElement('div');
            meta.className = 'class-meta';
            meta.textContent = c.code + (c.room ? ' ・ 課室：' + c.room : '');
            a.appendChild(title);
            a.appendChild(meta);
            container.appendChild(a);
        });
    } catch (e) {
        container.innerHTML = '<div class="error-message">⚠️ 無法載入班級資料：' + e.message + '</div>';
    }
});
