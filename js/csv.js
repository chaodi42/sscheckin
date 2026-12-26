// js/csv.js
// Parse CSV text into an array of rows (arrays of strings); handles quotes, escaped quotes, commas and newlines in quotes
function parseCSVRows(text) {
    text = text.replace(/^\uFEFF/, '');
    const rows = [];
    let row = [];
    let cur = '';
    let inQuotes = false;
    for (let i = 0; i < text.length; i++) {
        const ch = text[i];
        if (inQuotes) {
            if (ch === '"') {
                if (text[i + 1] === '"') { cur += '"'; i++; }
                else inQuotes = false;
            } else {
                cur += ch;
            }
        } else if (ch === '"') {
            inQuotes = true;
        } else if (ch === ',') {
            row.push(cur.trim()); cur = '';
        } else if (ch === '\n' || ch === '\r') {
            if (ch === '\r' && text[i + 1] === '\n') i++;
            row.push(cur.trim()); cur = '';
            rows.push(row); row = [];
        } else {
            cur += ch;
        }
    }
    if (cur !== '' || row.length) { row.push(cur.trim()); rows.push(row); }
    return rows;
}

// Parent sheet: header in row 1, then class code (col A), class name (col B), room (col C)
async function fetchClasses() {
    const response = await fetch(CONFIG.PARENT_CSV_URL, { cache: 'no-store' });
    if (!response.ok) throw new Error('HTTP ' + response.status);
    const rows = parseCSVRows(await response.text());
    return rows.slice(1)
        .filter(r => r[0] && r[0].trim() !== '')
        .map(r => ({ code: r[0].trim(), name: (r[1] || '').trim(), room: (r[2] || '').trim() }));
}

// Map of tab name -> gid, read from the published spreadsheet page (the tab names are the class codes)
async function fetchTabGids() {
    const pubhtmlUrl = CONFIG.PARENT_CSV_URL.replace(/\/pub\?.*$/, '/pubhtml');
    const response = await fetch(pubhtmlUrl, { cache: 'no-store' });
    if (!response.ok) throw new Error('HTTP ' + response.status);
    const html = await response.text();
    const tabs = {};
    const re = /items\.push\(\{name:\s*"((?:[^"\\]|\\.)*)"[^}]*?gid:\s*"(\d+)"/g;
    let m;
    while ((m = re.exec(html)) !== null) {
        tabs[JSON.parse('"' + m[1] + '"')] = m[2];
    }
    return tabs;
}

// Raw rows of one class tab, or null if the tab does not exist
async function fetchTabRows(code) {
    const tabs = await fetchTabGids();
    if (!Object.prototype.hasOwnProperty.call(tabs, code)) return null;
    const url = CONFIG.PARENT_CSV_URL + '&gid=' + tabs[code] + '&single=true';
    const response = await fetch(url, { cache: 'no-store' });
    if (!response.ok) throw new Error('HTTP ' + response.status);
    return parseCSVRows(await response.text());
}
