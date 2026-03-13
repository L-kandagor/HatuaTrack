const COLORS = ['#e07b39', '#5baa6e', '#5b8fd4', '#d46b8f', '#a06bc4', '#d4a020', '#3aabab', '#c45a5a'];
        const ICONS = ['🐾', '🦴', '🎾', '🐶', '🌟', '💪', '📚', '🏃', '🎯', '💧', '🌙', '🎨', '🏅', '🐕', '🌈'];
        const FREQS = ['Daily', 'Weekdays', 'Weekends', '3× / week', 'Weekly'];
        const CATS = ['Health', 'Learning', 'Career', 'Finance', 'Creative', 'Social'];
        const DAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];
        const MOODS = [
            { dog: '😴', label: 'Sleepy pup', min: 0 },
            { dog: '🐶', label: 'Curious pup', min: 50 },
            { dog: '🐕', label: 'Happy doggo', min: 150 },
            { dog: '🦮', label: 'Good boy!', min: 300 },
            { dog: '🐩', label: 'Champion pup!', min: 600 },
        ];

        let state = (() => {
            try { const s = localStorage.getItem('hatua-v1'); return s ? JSON.parse(s) : fresh(); }
            catch { return fresh(); }
        })();

        function fresh() { return { goals: [], habits: [], logs: {}, nextId: 1 }; }
        function save() { localStorage.setItem('hatua-v1', JSON.stringify(state)); }
        function uid() { return state.nextId++; }

        function today() { return new Date().toISOString().split('T')[0]; }

        function weekDates() {
            const d = new Date(), sun = d.getDate() - d.getDay();
            return Array.from({ length: 7 }, (_, i) => { const x = new Date(d); x.setDate(sun + i); return x.toISOString().split('T')[0]; });
        }

        function daysLeft(ds) {
            if (!ds) return null;
            return Math.ceil((new Date(ds + 'T00:00:00') - new Date()) / 86400000);
        }

        function calcStreak(id) {
            const s = new Set(state.logs[id] || []); let n = 0; const d = new Date();
            for (let i = 0; i < 3650; i++) { if (!s.has(d.toISOString().split('T')[0])) break; n++; d.setDate(d.getDate() - 1); }
            return n;
        }

        function rate30(id) {
            const s = new Set(state.logs[id] || []); const d = new Date(); let n = 0;
            for (let i = 0; i < 30; i++) { if (s.has(d.toISOString().split('T')[0])) n++; d.setDate(d.getDate() - 1); }
            return Math.round(n / 30 * 100);
        }

        function todayPct() {
            if (!state.habits.length) return 0;
            const t = today(), done = state.habits.filter(h => (state.logs[h.id] || []).includes(t)).length;
            return Math.round(done / state.habits.length * 100);
        }

        function bestStreak() { return state.habits.reduce((b, h) => Math.max(b, calcStreak(h.id)), 0); }

        function calcXP() {
            let xp = 0;
            state.habits.forEach(h => { xp += (state.logs[h.id] || []).length * 10; xp += calcStreak(h.id) * 5; });
            state.goals.forEach(g => { xp += g.target > 0 ? Math.floor(g.current / g.target * 100) : 0; });
            return xp;
        }

        function getMood(xp) { return [...MOODS].reverse().find(m => xp >= m.min) || MOODS[0]; }

        let selColor = COLORS[0], selIcon = ICONS[0], modalMode = null;

        function renderAll() {
            const xp = calcXP(), mood = getMood(xp), lvl = Math.floor(xp / 100) + 1, xm = xp % 100;
            document.getElementById('mood-dog').textContent = mood.dog;
            document.getElementById('mood-label').textContent = mood.label;
            document.getElementById('xp-fill').style.width = xm + '%';
            document.getElementById('xp-num').textContent = 'Lv.' + lvl;
            document.getElementById('s-goals').textContent = state.goals.length;
            document.getElementById('s-habits').textContent = state.habits.length;
            document.getElementById('s-streak').textContent = bestStreak();
            document.getElementById('s-today').textContent = todayPct() + '%';
            renderGoals(); renderHabits();
        }

        function renderGoals() {
            const g = document.getElementById('goals-grid');
            if (!state.goals.length) {
                g.innerHTML = `<div class="empty" style="grid-column:1/-1">
      <div class="empty-icon">🎾</div>
      <div class="empty-title">No tricks yet!</div>
      <div class="empty-sub">Every good pup starts with one trick. Add yours!</div>
    </div>`; return;
            }
            g.innerHTML = state.goals.map(goal => {
                const pct = goal.target > 0 ? Math.min(100, Math.round(goal.current / goal.target * 100)) : 0;
                const dl = daysLeft(goal.deadline);
                const dlColor = dl === null ? '' : dl < 3 ? '#e05252' : dl < 7 ? 'var(--accent)' : 'var(--muted)';
                return `<div class="goal-card">
      <div class="goal-top-bar" style="background:${goal.color}"></div>
      <button class="del-btn" onclick="delGoal(${goal.id})">✕</button>
      <div class="goal-title">${x(goal.title)}</div>
      ${goal.desc ? `<div class="goal-desc">${x(goal.desc)}</div>` : ''}
      <div class="hp-area">
        <div class="hp-row">
          <span class="hp-label">Progress</span>
          <span class="hp-val" style="color:${goal.color}">${goal.current} / ${goal.target} ${x(goal.unit || '')}</span>
        </div>
        <div class="hp-track">
          <div class="hp-fill" style="width:${pct}%;background:${goal.color}"></div>
        </div>
      </div>
      <div class="stepper">
        <button class="step-btn" onclick="gDelta(${goal.id},-1)">−</button>
        <div class="step-val">${pct}% done</div>
        <button class="step-btn" onclick="gDelta(${goal.id},1)">+</button>
      </div>
      <div class="goal-chips">
        ${goal.category ? `<span class="chip" style="color:var(--blue);border-color:var(--blue)">${x(goal.category)}</span>` : ''}
        ${dl !== null ? `<span class="chip" style="color:${dlColor};border-color:${dlColor}">${dl < 0 ? 'Overdue' : dl + 'd left'}</span>` : ''}
        ${pct >= 100 ? `<span class="chip" style="color:var(--green);border-color:var(--green)">✓ Learned!</span>` : ''}
      </div>
    </div>`;
            }).join('');
        }

        function renderHabits() {
            const l = document.getElementById('habits-list');
            if (!state.habits.length) {
                l.innerHTML = `<div class="empty">
      <div class="empty-icon">🦴</div>
      <div class="empty-title">No walks yet!</div>
      <div class="empty-sub">A pup needs daily walks. Add your first habit!</div>
    </div>`; return;
            }
            const wk = weekDates(), t = today();
            l.innerHTML = state.habits.map(h => {
                const logs = new Set(state.logs[h.id] || []);
                const s = calcStreak(h.id);
                const se = s === 0 ? '💤' : s < 3 ? '🐾' : s < 7 ? '🔥' : s < 14 ? '⭐' : '🏆';
                const dots = wk.map((ds, i) => {
                    const done = logs.has(ds), isT = ds === t;
                    return `<div class="wd ${done ? 'done' : ''} ${isT ? 'today' : ''}" onclick="toggleLog(${h.id},'${ds}')">
        <span class="wd-l">${DAYS[i]}</span>
        <span class="wd-c">${done ? '✓' : '·'}</span>
      </div>`;
                }).join('');
                return `<div class="habit-row">
      <div class="h-icon" style="background:${h.color}18;border-color:${h.color}50">${h.icon}</div>
      <div class="h-mid">
        <div class="h-name">${x(h.title)}</div>
        <div class="h-freq">${h.freq}</div>
        <div class="week-dots">${dots}</div>
      </div>
      <div class="h-right">
        <div class="streak-emoji">${se}</div>
        <div class="streak-num" style="color:${s > 0 ? h.color : 'var(--muted)'}">${s}</div>
        <div class="streak-lbl">streak</div>
      </div>
      <button class="del-btn" onclick="delHabit(${h.id})">✕</button>
    </div>`;
            }).join('');
        }

        function renderReview() {
            const d = new Date(), y = d.getFullYear(), m = d.getMonth(), t = today();
            const allHit = new Set(Object.values(state.logs).flat());
            const first = new Date(y, m, 1).getDay(), dim = new Date(y, m + 1, 0).getDate();
            let cal = DAYS.map(dl => `<div class="cal-lbl">${dl}</div>`).join('');
            for (let i = 0; i < first; i++) cal += `<div class="cal-d blank"></div>`;
            for (let i = 1; i <= dim; i++) {
                const ds = `${y}-${String(m + 1).padStart(2, '0')}-${String(i).padStart(2, '0')}`;
                const cls = [allHit.has(ds) ? 'hit' : '', ds === t ? 'now' : ''].filter(Boolean).join(' ');
                cal += `<div class="cal-d ${cls}">${i}</div>`;
            }
            document.getElementById('cal-wrap').innerHTML = `<div class="cal">${cal}</div>`;
            const rw = document.getElementById('rates-wrap');
            if (!state.habits.length) { rw.innerHTML = `<div style="color:var(--muted);font-size:13px;font-weight:600">No walks tracked yet!</div>`; return; }
            rw.innerHTML = state.habits.map(h => {
                const r = rate30(h.id);
                return `<div class="rate-item">
      <div class="rate-head">
        <div class="rate-name">${h.icon} ${x(h.title)}</div>
        <div class="rate-pct">${r}%</div>
      </div>
      <div class="rate-bg"><div class="rate-bar" style="width:${r}%;background:${h.color}"></div></div>
    </div>`;
            }).join('');
        }

        function gDelta(id, d) {
            const g = state.goals.find(g => g.id === id); if (!g) return;
            const was = g.current >= g.target;
            g.current = Math.max(0, Math.min(g.target, g.current + d));
            save(); renderAll();
            if (!was && g.current >= g.target) toast('🏆 Trick mastered! Woof woof!');
        }

        function toggleLog(id, ds) {
            if (!state.logs[id]) state.logs[id] = [];
            const i = state.logs[id].indexOf(ds);
            if (i === -1) {
                state.logs[id].push(ds);
                const s = calcStreak(id);
                if (s === 7) toast('🔥 7-day streak! You\'re a legend!');
                else if (s === 3) toast('⭐ 3-day streak! Good pup!');
                else toast('🐾 Walk logged! Good dog!');
            } else { state.logs[id].splice(i, 1); }
            save(); renderAll();
        }

        function delGoal(id) { state.goals = state.goals.filter(g => g.id !== id); save(); renderAll(); }
        function delHabit(id) { state.habits = state.habits.filter(h => h.id !== id); delete state.logs[id]; save(); renderAll(); }

        function openModal(mode) {
            modalMode = mode; selColor = COLORS[0]; selIcon = ICONS[0];
            document.getElementById('overlay').classList.add('open');
            const cp = COLORS.map((c, i) => `<div class="cpix ${i === 0 ? 'sel' : ''}" style="background:${c}" onclick="pColor(this,'${c}')"></div>`).join('');
            if (mode === 'goal') {
                document.getElementById('modal-title').textContent = '🎾 New Trick to Learn';
                document.getElementById('modal-body').innerHTML = `
      <div class="fg"><label class="fl">Goal Name</label><input class="fi" id="f-t" placeholder="e.g. Read 12 books this year"/></div>
      <div class="fg"><label class="fl">Why it matters</label><textarea class="fta" id="f-d" placeholder="Because..."></textarea></div>
      <div class="two-col">
        <div class="fg"><label class="fl">Target</label><input class="fi" id="f-n" type="number" min="1" value="10"/></div>
        <div class="fg"><label class="fl">Unit</label><input class="fi" id="f-u" placeholder="books, km, hrs..."/></div>
      </div>
      <div class="two-col">
        <div class="fg"><label class="fl">Category</label><select class="fs" id="f-c"><option value="">None</option>${CATS.map(c => `<option>${c}</option>`).join('')}</select></div>
        <div class="fg"><label class="fl">Deadline</label><input class="fi" id="f-dl" type="date"/></div>
      </div>
      <div class="fg"><label class="fl">Colour</label><div class="color-grid">${cp}</div></div>`;
            } else {
                document.getElementById('modal-title').textContent = '🦴 New Daily Walk';
                document.getElementById('modal-body').innerHTML = `
      <div class="fg"><label class="fl">Habit Name</label><input class="fi" id="f-t" placeholder="e.g. Morning run, Read 20 pages..."/></div>
      <div class="fg"><label class="fl">How often?</label><select class="fs" id="f-fr">${FREQS.map(f => `<option>${f}</option>`).join('')}</select></div>
      <div class="fg"><label class="fl">Icon</label><div class="icon-grid">${ICONS.map((ic, i) => `<div class="icon-opt ${i === 0 ? 'sel' : ''}" onclick="pIcon(this,'${ic}')">${ic}</div>`).join('')}</div></div>
      <div class="fg"><label class="fl">Colour</label><div class="color-grid">${cp}</div></div>`;
            }
        }

        function pColor(el, c) { document.querySelectorAll('.cpix').forEach(d => d.classList.remove('sel')); el.classList.add('sel'); selColor = c; }
        function pIcon(el, ic) { document.querySelectorAll('.icon-opt').forEach(d => d.classList.remove('sel')); el.classList.add('sel'); selIcon = ic; }
        function closeModal() { document.getElementById('overlay').classList.remove('open'); }

        function saveItem() {
            const t = (document.getElementById('f-t')?.value || '').trim();
            if (!t) { toast('🐶 Please enter a name!'); return; }
            if (modalMode === 'goal') {
                state.goals.push({
                    id: uid(), title: t, desc: document.getElementById('f-d')?.value.trim() || '',
                    target: parseInt(document.getElementById('f-n')?.value) || 1, current: 0,
                    unit: document.getElementById('f-u')?.value.trim() || '',
                    category: document.getElementById('f-c')?.value || '',
                    deadline: document.getElementById('f-dl')?.value || '', color: selColor
                });
                toast('🎾 New trick added! Let\'s go!');
            } else {
                const h = { id: uid(), title: t, freq: document.getElementById('f-fr')?.value || 'Daily', icon: selIcon, color: selColor };
                state.habits.push(h); state.logs[h.id] = [];
                toast('🦴 Walk added! See you tomorrow!');
            }
            save(); closeModal(); renderAll();
        }

        function switchTab(t) {
            document.querySelectorAll('.tab').forEach(b => b.classList.remove('active'));
            document.querySelectorAll('.panel').forEach(p => p.classList.remove('active'));
            document.querySelector(`[onclick="switchTab('${t}')"]`).classList.add('active');
            document.getElementById('panel-' + t).classList.add('active');
            if (t === 'review') renderReview();
        }

        let _tt;
        function toast(msg) {
            const el = document.getElementById('toast'); el.textContent = msg;
            el.classList.add('show'); clearTimeout(_tt);
            _tt = setTimeout(() => el.classList.remove('show'), 2400);
        }

        function x(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }

        document.getElementById('overlay').addEventListener('click', function (e) { if (e.target === this) closeModal(); });
        renderAll();