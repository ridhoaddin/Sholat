/* ═══════════════════════════════════════════════════════
   HABIT TRACKER SHOLAT — app.js
   ═══════════════════════════════════════════════════════ */

const WAKTU = ['subuh','dzuhur','ashar','maghrib','isya'];
const WAKTU_ICON = { subuh:'🌙', dzuhur:'☀️', ashar:'🌤️', maghrib:'🌅', isya:'🌃' };
const MONTHS_ID = ['Januari','Februari','Maret','April','Mei','Juni',
                   'Juli','Agustus','September','Oktober','November','Desember'];
const DAYS_ID = ['Minggu','Senin','Selasa','Rabu','Kamis','Jumat','Sabtu'];
const DAYS_SHORT = ['Min','Sen','Sel','Rab','Kam','Jum','Sab'];

const QUOTES = [
  { arabic:'إِنَّ الصَّلَاةَ كَانَتْ عَلَى الْمُؤْمِنِينَ كِتَابًا مَوْقُوتًا', text:'Sesungguhnya sholat adalah kewajiban yang telah ditentukan waktunya atas orang-orang beriman.', ref:'QS. An-Nisa: 103' },
  { arabic:'حَافِظُوا عَلَى الصَّلَوَاتِ وَالصَّلَاةِ الْوُسْطَىٰ', text:'Peliharalah semua sholat dan sholat wustha (Ashar). Dan laksanakanlah (sholat) karena Allah dengan khusyuk.', ref:'QS. Al-Baqarah: 238' },
  { arabic:'', text:'Amalan yang pertama kali dihisab dari seorang hamba pada hari kiamat adalah sholat.', ref:'HR. Ahmad, Abu Dawud, An-Nasa\'i, At-Tirmidzi, Ibnu Majah' },
  { arabic:'', text:'Sebaik-baik amalan adalah sholat pada waktunya, kemudian berbakti kepada orang tua, kemudian jihad di jalan Allah.', ref:'HR. Bukhari & Muslim' },
  { arabic:'', text:'Sholat adalah tiang agama. Barang siapa mendirikannya, maka ia telah menegakkan agama. Barang siapa merobohkannya, maka ia telah merobohkan agama.', ref:'HR. Baihaqi' },
  { arabic:'', text:'Jadikanlah sholat dan sabar sebagai penolongmu. Sesungguhnya Allah beserta orang-orang yang sabar.', ref:'QS. Al-Baqarah: 153' },
];

// ── State ──────────────────────────────────────────────
let currentYear  = new Date().getFullYear();
let currentMonth = new Date().getMonth(); // 0-indexed
const today = new Date();

// Storage helpers
function storageKey(y, m, d) { return `sholat_${y}_${m+1}_${d}`; }
function getData(y, m, d)    { return JSON.parse(localStorage.getItem(storageKey(y,m,d)) || '{}'); }
function setData(y, m, d, obj) { localStorage.setItem(storageKey(y,m,d), JSON.stringify(obj)); }
function getNoteKey(y, m, d) { return `note_${y}_${m+1}_${d}`; }
function getNote(y, m, d)    { return localStorage.getItem(getNoteKey(y,m,d)) || ''; }
function setNote(y, m, d, v) { localStorage.setItem(getNoteKey(y,m,d), v); }
function getTargetData()     { return JSON.parse(localStorage.getItem('targets') || '{}'); }
function setTargetData(obj)  { localStorage.setItem('targets', JSON.stringify(obj)); }

function totalForDay(y, m, d) {
  const data = getData(y, m, d);
  return WAKTU.filter(w => data[w]).length;
}

function getDaysInMonth(y, m) { return new Date(y, m+1, 0).getDate(); }
function getFirstDayOfMonth(y, m) { return new Date(y, m, 1).getDay(); } // 0=Sun

// ── Sidebar toggle ─────────────────────────────────────
function toggleSidebar() {
  const sb = document.getElementById('sidebar');
  let overlay = document.getElementById('overlay');
  if (!overlay) {
    overlay = document.createElement('div');
    overlay.className = 'overlay'; overlay.id = 'overlay';
    overlay.onclick = toggleSidebar;
    document.body.appendChild(overlay);
  }
  sb.classList.toggle('open');
  overlay.classList.toggle('show');
}

// ── View navigation ────────────────────────────────────
function showView(name) {
  document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
  document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
  document.getElementById('view-' + name).classList.add('active');
  document.getElementById('nav-' + name).classList.add('active');
  if (name === 'dashboard') renderDashboard();
  if (name === 'tracker')   renderTracker();
  if (name === 'stats')     renderStats();
  if (name === 'target')    renderTarget();
  // close sidebar on mobile
  const sb = document.getElementById('sidebar');
  if (sb.classList.contains('open')) toggleSidebar();
}

function changeMonth(delta) {
  currentMonth += delta;
  if (currentMonth > 11) { currentMonth = 0;  currentYear++; }
  if (currentMonth < 0)  { currentMonth = 11; currentYear--; }
  const active = document.querySelector('.view.active');
  if (active.id === 'view-dashboard') renderDashboard();
  if (active.id === 'view-tracker')   renderTracker();
}

// ── Today quick-fill ───────────────────────────────────
function toggleToday(waktu) {
  const y = today.getFullYear(), m = today.getMonth(), d = today.getDate();
  const data = getData(y, m, d);
  data[waktu] = !data[waktu];
  setData(y, m, d, data);
  renderTodayCard();
  if (currentMonth === m && currentYear === y) {
    renderCalendar();
    renderStatCards();
    renderBarChart();
  }
  updateStreak();
  // sync tracker row if visible
  const cb = document.getElementById(`cb_${y}_${m}_${d}_${waktu}`);
  if (cb) cb.checked = !!data[waktu];
  updateTrackerRow(y, m, d);
}

function renderTodayCard() {
  const y = today.getFullYear(), m = today.getMonth(), d = today.getDate();
  const data = getData(y, m, d);
  const total = WAKTU.filter(w => data[w]).length;

  document.getElementById('today-total-badge').textContent = `${total} / 5`;
  document.getElementById('today-progress-fill').style.width = `${(total/5)*100}%`;

  WAKTU.forEach(w => {
    const btn = document.querySelector(`.sholat-pill[data-waktu="${w}"]`);
    if (btn) btn.classList.toggle('done', !!data[w]);
  });
  document.getElementById('today-label').textContent =
    `${DAYS_ID[today.getDay()]}, ${today.getDate()} ${MONTHS_ID[today.getMonth()]} ${today.getFullYear()}`;
}

// ── DASHBOARD ─────────────────────────────────────────
function renderDashboard() {
  const label = `${MONTHS_ID[currentMonth]} ${currentYear}`;
  document.getElementById('month-display').textContent = label;
  renderTodayCard();
  renderStatCards();
  renderCalendar();
  renderBarChart();
}

function renderStatCards() {
  const days = getDaysInMonth(currentYear, currentMonth);
  let total = 0, complete = 0;
  for (let d = 1; d <= days; d++) total += totalForDay(currentYear, currentMonth, d);
  for (let d = 1; d <= days; d++) if (totalForDay(currentYear, currentMonth, d) === 5) complete++;
  const pct = days > 0 ? Math.round((complete / days) * 100) : 0;
  const streak = calcStreak();

  document.getElementById('stat-total').textContent    = total;
  document.getElementById('stat-complete').textContent = complete;
  document.getElementById('stat-pct').textContent      = pct + '%';
  document.getElementById('stat-streak').textContent   = streak;
  document.getElementById('sidebar-streak').textContent= streak;
}

function calcStreak() {
  let streak = 0;
  let d = new Date(today);
  while (true) {
    const t = totalForDay(d.getFullYear(), d.getMonth(), d.getDate());
    if (t === 5) { streak++; d.setDate(d.getDate()-1); }
    else break;
  }
  return streak;
}

function updateStreak() {
  const streak = calcStreak();
  document.getElementById('stat-streak').textContent     = streak;
  document.getElementById('sidebar-streak').textContent  = streak;
}

function renderCalendar() {
  const grid = document.getElementById('calendar-grid');
  grid.innerHTML = '';
  // Day headers Sun–Sat
  DAYS_SHORT.forEach(ds => {
    const h = document.createElement('div');
    h.className = 'cal-day-header'; h.textContent = ds;
    grid.appendChild(h);
  });
  const firstDay = getFirstDayOfMonth(currentYear, currentMonth);
  const days = getDaysInMonth(currentYear, currentMonth);
  // Empty cells
  for (let i = 0; i < firstDay; i++) {
    const e = document.createElement('div'); e.className = 'cal-day empty';
    grid.appendChild(e);
  }
  for (let d = 1; d <= days; d++) {
    const total = totalForDay(currentYear, currentMonth, d);
    const isToday = (currentYear === today.getFullYear() &&
                     currentMonth === today.getMonth() && d === today.getDate());
    const div = document.createElement('div');
    let cls = 'cal-day ';
    if (total === 5)    cls += 'full';
    else if (total >= 3) cls += 'partial';
    else if (total > 0)  cls += 'low';
    else cls += 'none';
    if (isToday) cls += ' today-marker';
    div.className = cls;
    div.innerHTML = `<span>${d}</span><div class="cal-dots">${WAKTU.map((_,i)=>{
      const data = getData(currentYear, currentMonth, d);
      return `<div class="cal-dot${data[WAKTU[i]]?' done':''}"></div>`;
    }).join('')}</div>`;
    div.title = `${d} ${MONTHS_ID[currentMonth]}: ${total}/5 sholat`;
    grid.appendChild(div);
  }
}

function renderBarChart() {
  const chart  = document.getElementById('bar-chart');
  const labels = document.getElementById('bar-labels');
  chart.innerHTML = ''; labels.innerHTML = '';
  const days = getDaysInMonth(currentYear, currentMonth);
  const numWeeks = Math.ceil((getFirstDayOfMonth(currentYear, currentMonth) + days) / 7);
  let max = 0;
  const weekData = [];
  for (let w = 0; w < numWeeks; w++) {
    let sum = 0, cnt = 0;
    for (let d = 1; d <= days; d++) {
      const date = new Date(currentYear, currentMonth, d);
      const weekIdx = Math.floor((getFirstDayOfMonth(currentYear, currentMonth) + d - 1) / 7);
      if (weekIdx === w) { sum += totalForDay(currentYear, currentMonth, d); cnt++; }
    }
    weekData.push({ sum, cnt });
    if (sum > max) max = sum;
  }
  const isCurrentMonth = (currentYear === today.getFullYear() && currentMonth === today.getMonth());
  const currentWeek = isCurrentMonth ? Math.floor((getFirstDayOfMonth(currentYear, currentMonth) + today.getDate() - 1) / 7) : -1;

  weekData.forEach((wd, i) => {
    const wrap = document.createElement('div'); wrap.className = 'bar-wrap';
    const bar  = document.createElement('div');
    bar.className = 'bar' + (i === currentWeek ? ' active-week' : '');
    bar.style.height = max > 0 ? `${(wd.sum/max)*100}%` : '4px';
    const val = document.createElement('div'); val.className = 'bar-val'; val.textContent = wd.sum;
    wrap.appendChild(val); wrap.appendChild(bar);
    chart.appendChild(wrap);
    const lbl = document.createElement('div'); lbl.className = 'bar-label-item';
    lbl.textContent = `Mgg ${i+1}`; labels.appendChild(lbl);
  });
}

// ── TRACKER ───────────────────────────────────────────
function renderTracker() {
  document.getElementById('month-display-2').textContent = `${MONTHS_ID[currentMonth]} ${currentYear}`;
  const tbody = document.getElementById('tracker-body');
  tbody.innerHTML = '';
  const days = getDaysInMonth(currentYear, currentMonth);

  for (let d = 1; d <= days; d++) {
    const date = new Date(currentYear, currentMonth, d);
    const dayIdx = date.getDay();
    const dayName = DAYS_ID[dayIdx];
    const isToday = (currentYear === today.getFullYear() &&
                     currentMonth === today.getMonth() && d === today.getDate());
    const isFriday = dayIdx === 5;
    const data = getData(currentYear, currentMonth, d);
    const total = WAKTU.filter(w => data[w]).length;

    const tr = document.createElement('tr');
    tr.id = `row_${currentYear}_${currentMonth}_${d}`;
    tr.className = (isToday ? 'row-today ' : '') +
      (total===5 ? 'row-full' : total>=3 ? 'row-partial' : total>0 ? 'row-low' : '');
    if (isFriday) tr.classList.add('day-jumat');

    // Date cell
    const tdDate = document.createElement('td');
    tdDate.innerHTML = `<strong>${d}</strong><br><span class="day-name">${dayName}</span>`;
    tr.appendChild(tdDate);

    // Day name (hidden on wider as it's in date cell, but keep for mobile)
    const tdDay = document.createElement('td');
    tdDay.textContent = dayName;
    tdDay.style.display = 'none'; // already in date cell
    tr.appendChild(tdDay);

    // Sholat checkboxes
    WAKTU.forEach(w => {
      const td = document.createElement('td'); td.className = 'check-cell';
      const cbId = `cb_${currentYear}_${currentMonth}_${d}_${w}`;
      const cb = document.createElement('input');
      cb.type = 'checkbox'; cb.id = cbId; cb.checked = !!data[w];
      cb.addEventListener('change', () => {
        const dt = getData(currentYear, currentMonth, d);
        dt[w] = cb.checked; setData(currentYear, currentMonth, d, dt);
        updateTrackerRow(currentYear, currentMonth, d);
        renderStatCards(); renderCalendar(); renderBarChart(); updateStreak();
        if (isToday) renderTodayCard();
      });
      const lbl = document.createElement('label');
      lbl.htmlFor = cbId; lbl.className = 'check-label'; lbl.textContent = '✓';
      td.appendChild(cb); td.appendChild(lbl); tr.appendChild(td);
    });

    // Total
    const tdTotal = document.createElement('td');
    tdTotal.innerHTML = `<span class="total-badge total-${total}">${total}</span>`;
    tr.appendChild(tdTotal);

    // Note
    const tdNote = document.createElement('td');
    const noteInput = document.createElement('input');
    noteInput.className = 'note-input'; noteInput.type = 'text';
    noteInput.placeholder = 'Catatan...';
    noteInput.value = getNote(currentYear, currentMonth, d);
    noteInput.addEventListener('change', () => setNote(currentYear, currentMonth, d, noteInput.value));
    tdNote.appendChild(noteInput); tr.appendChild(tdNote);

    tbody.appendChild(tr);
  }
}

function updateTrackerRow(y, m, d) {
  const tr = document.getElementById(`row_${y}_${m}_${d}`);
  if (!tr) return;
  const data = getData(y, m, d);
  const total = WAKTU.filter(w => data[w]).length;
  const isToday = (y === today.getFullYear() && m === today.getMonth() && d === today.getDate());
  tr.className = (isToday ? 'row-today ' : '') +
    (total===5 ? 'row-full' : total>=3 ? 'row-partial' : total>0 ? 'row-low' : '');
  const badge = tr.querySelector('.total-badge');
  if (badge) { badge.className = `total-badge total-${total}`; badge.textContent = total; }
}

// ── STATS ─────────────────────────────────────────────
function renderStats() {
  document.getElementById('year-label').textContent = today.getFullYear();
  renderSholatBars();
  renderYearGrid();
  renderBestDay();
}

function renderSholatBars() {
  const container = document.getElementById('sholat-bars');
  container.innerHTML = '';
  const days = getDaysInMonth(currentYear, currentMonth);
  WAKTU.forEach(w => {
    let count = 0;
    for (let d = 1; d <= days; d++) {
      const data = getData(currentYear, currentMonth, d);
      if (data[w]) count++;
    }
    const pct = days > 0 ? Math.round((count/days)*100) : 0;
    const row = document.createElement('div'); row.className = 'sholat-bar-row';
    row.innerHTML = `
      <div class="sholat-bar-label">${WAKTU_ICON[w]} ${w.charAt(0).toUpperCase()+w.slice(1)}</div>
      <div class="sholat-bar-track"><div class="sholat-bar-fill" style="width:${pct}%"></div></div>
      <div class="sholat-bar-pct">${pct}%</div>`;
    container.appendChild(row);
  });
}

function renderYearGrid() {
  const grid = document.getElementById('year-grid');
  const lbls = document.getElementById('month-labels');
  grid.innerHTML = ''; lbls.innerHTML = '';
  const y = today.getFullYear();
  MONTHS_ID.forEach((mn, mi) => {
    const col = document.createElement('div'); col.className = 'month-col';
    const days = getDaysInMonth(y, mi);
    for (let d = 1; d <= days; d++) {
      const t = totalForDay(y, mi, d);
      const cell = document.createElement('div');
      cell.className = 'month-cell' + (t===5?' m-full': t>=3?' m-partial': t>0?' m-low':'');
      cell.title = `${d} ${mn}: ${t}/5`;
      col.appendChild(cell);
    }
    grid.appendChild(col);
    const lbl = document.createElement('div'); lbl.className = 'month-label-item';
    lbl.textContent = mn.slice(0,3); lbls.appendChild(lbl);
  });
}

function renderBestDay() {
  const dayCounts = Array(7).fill(0), dayTotals = Array(7).fill(0);
  const sholatCounts = Object.fromEntries(WAKTU.map(w => [w,0]));
  const y = today.getFullYear();
  for (let mi = 0; mi < 12; mi++) {
    const days = getDaysInMonth(y, mi);
    for (let d = 1; d <= days; d++) {
      const data = getData(y, mi, d);
      const dayIdx = new Date(y, mi, d).getDay();
      const t = WAKTU.filter(w => data[w]).length;
      dayCounts[dayIdx]++; dayTotals[dayIdx] += t;
      WAKTU.forEach(w => { if (data[w]) sholatCounts[w]++; });
    }
  }
  const avgByDay = dayCounts.map((c,i) => c > 0 ? dayTotals[i]/c : 0);
  const bestDayIdx = avgByDay.indexOf(Math.max(...avgByDay));
  const bestWaktu  = WAKTU.reduce((a,b) => sholatCounts[a] >= sholatCounts[b] ? a : b);
  document.getElementById('best-day').textContent = DAYS_ID[bestDayIdx] || '—';
  document.getElementById('best-sholat').textContent =
    bestWaktu ? `${WAKTU_ICON[bestWaktu]} ${bestWaktu.charAt(0).toUpperCase()+bestWaktu.slice(1)}` : '—';
}

// ── TARGET ────────────────────────────────────────────
function renderTarget() {
  const t = getTargetData();
  document.getElementById('target-bulan').value = t.bulan || '';
  document.getElementById('target-tahun').value = t.tahun || '';
  document.getElementById('target-niat').value  = t.niat  || '';
  renderQuotes();
}

function saveTarget() {
  setTargetData({
    bulan: document.getElementById('target-bulan').value,
    tahun: document.getElementById('target-tahun').value,
    niat:  document.getElementById('target-niat').value,
  });
}

function renderQuotes() {
  const grid = document.getElementById('quotes-grid');
  grid.innerHTML = '';
  QUOTES.forEach(q => {
    const card = document.createElement('div'); card.className = 'quote-card';
    card.innerHTML = `
      ${q.arabic ? `<div class="quote-arabic">${q.arabic}</div>` : ''}
      <div class="quote-text">"${q.text}"</div>
      <div class="quote-ref">${q.ref}</div>`;
    grid.appendChild(card);
  });
}

// ── INIT ──────────────────────────────────────────────
function init() {
  renderDashboard();
}

document.addEventListener('DOMContentLoaded', init);
