
// ===== データ管理 =====
const isElectron = typeof window.electronAPI !== 'undefined';
let saveTimeout = null;
let allData = {};

async function loadAllData() {
  if (isElectron) {
    const result = await window.electronAPI.loadData();
    if (result.success && result.data) {
      allData = result.data;
      // 各ストアに反映
      Object.keys(allData).forEach(k => {
        try { localStorage.setItem(k, JSON.stringify(allData[k])); } catch(e) {}
      });
    }
  }
}

function scheduleSave() {
  setSaveDot('saving');
  clearTimeout(saveTimeout);
  saveTimeout = setTimeout(async () => {
    // localStorageから全データ収集
    const data = {};
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      try { data[k] = JSON.parse(localStorage.getItem(k)); } catch(e) {}
    }
    if (isElectron) {
      await window.electronAPI.saveData(data);
    }
    setSaveDot('saved');
  }, 1500);
}

function setSaveDot(state) {
  const dot = document.getElementById('save-dot');
  const label = document.getElementById('save-label');
  if (!dot) return;
  dot.className = 'save-dot ' + state;
  label.textContent = state === 'saving' ? '保存中...' : '保存済み';
}

const origSetItem = localStorage.setItem.bind(localStorage);
localStorage.setItem = function(k, v) {
  origSetItem(k, v);
  scheduleSave();
};

async function backupData() {
  const data = {};
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    try { data[k] = JSON.parse(localStorage.getItem(k)); } catch(e) {}
  }
  const json = JSON.stringify(data, null, 2);
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const date = new Date().toLocaleDateString('ja').replace(/\//g, '-');
  a.href = url; a.download = `himeno-backup-${date}.json`; a.click();
  URL.revokeObjectURL(url);
  toast('バックアップを保存しました');
}

function importData() {
  const input = document.createElement('input');
  input.type = 'file'; input.accept = '.json';
  input.onchange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const data = JSON.parse(ev.target.result);
        Object.keys(data).forEach(k => localStorage.setItem(k, JSON.stringify(data[k])));
        toast('インポートしました。再読み込みします...');
        setTimeout(() => location.reload(), 1500);
      } catch(err) { toast('インポートに失敗しました', true); }
    };
    reader.readAsText(file);
  };
  input.click();
}

async function showDataPath() {
  if (isElectron) {
    const path = await window.electronAPI.getDataPath();
    document.getElementById('data-path-display').textContent = '保存先: ' + path;
  } else {
    document.getElementById('data-path-display').textContent = 'ブラウザのローカルストレージに保存されています';
  }
}

// バックアップトリガー（トレイから）
if (isElectron) {
  window.electronAPI.onTriggerBackup(() => backupData());
}

// ===== 共通 =====
const ld = k => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch { return null; } };
const sv = (k, v) => localStorage.setItem(k, JSON.stringify(v));
const CAT_COLORS = { '音楽': ['#2a1a0a','#d4a060'], '映像': ['#0a1020','#70a0d8'], 'イラスト': ['#1a0a20','#b080d8'], 'ボイス': ['#1a0a14','#d070a0'], 'サイト': ['#0a1a12','#60b880'], 'SNS': ['#1a1a0a','#b8b050'], 'その他': ['#181818','#888080'] };
const CAT_EMBED_COLOR = { '音楽': 0xd4a060, '映像': 0x70a0d8, 'イラスト': 0xb080d8, 'ボイス': 0xd070a0, 'サイト': 0x60b880, 'SNS': 0xb8b050, 'その他': 0x888080 };
const CAT_EMOJI = { '音楽':'🎵','映像':'🎬','イラスト':'🖋','ボイス':'🎙','サイト':'🌐','SNS':'📢','その他':'📌' };
const STATUS_LABEL = { todo:'未着手', wip:'作業中', check:'確認待ち', ok:'完了' };
const STATUS_EMOJI = { todo:'⬜', wip:'🟣', check:'🟡', ok:'🟢' };
const HOLIDAYS = new Set(['2025-01-01','2025-01-13','2025-02-11','2025-02-23','2025-03-20','2025-04-29','2025-05-03','2025-05-04','2025-05-05','2025-05-06','2025-07-21','2025-08-11','2025-09-15','2025-09-23','2025-10-13','2025-11-03','2025-11-23','2026-01-01','2026-01-12','2026-02-11','2026-02-23','2026-03-20','2026-04-29','2026-05-03','2026-05-04','2026-05-05','2026-07-20','2026-08-11','2026-09-21','2026-09-23','2026-10-12','2026-11-03','2026-11-23']);

function toast(msg, err=false) {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.style.borderColor = err ? 'var(--red3)' : 'var(--border2)';
  t.style.color = err ? '#e05050' : 'var(--text2)';
  t.classList.add('show');
  setTimeout(() => t.classList.remove('show'), 3000);
  if (isElectron && !err) window.electronAPI.sendNotification('Project:姫野', msg);
}

function openModal(id) { document.getElementById(id).style.display = 'flex'; }
function closeModal(id) { document.getElementById(id).style.display = 'none'; }
document.querySelectorAll('.modal-wrap').forEach(el => { el.addEventListener('click', e => { if (e.target === el) el.style.display = 'none'; }); });

function switchPage(id, btn) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
  document.getElementById('page-' + id).classList.add('active');
  btn.classList.add('active');
  if (id === 'dashboard') { renderCal(); renderKanban(); renderGraph(); }
  if (id === 'conte') renderConte();
  if (id === 'staff') renderStaff();
  if (id === 'series') renderSeriesList();
  if (id === 'palette') renderPalette();
  if (id === 'links') renderLinks();
  if (id === 'ideas') renderIdeas();
  if (id === 'bgm') renderMoodMatrix();
  if (id === 'routine') renderRoutine();
  if (id === 'settings') { loadSettings(); renderQuoteList(); }
}

// ===== タイトルバー時計 =====
function updateTitlebarClock() {
  const n = new Date();
  document.getElementById('titlebar-clock').textContent =
    `${String(n.getHours()).padStart(2,'0')}:${String(n.getMinutes()).padStart(2,'0')}`;
}
updateTitlebarClock(); setInterval(updateTitlebarClock, 10000);

// ===== デイカウンター =====
(function() {
  const start = new Date('2024-06-29');
  const diff = Math.floor((new Date() - start) / 86400000);
  document.getElementById('day-counter-bar').textContent = `初投稿から ${diff.toLocaleString()} 日目`;
})();

// ===== 世界時計 =====
function updateWorldClocks() {
  const zones = [{ id:'jp', tz:'Asia/Tokyo', did:'wc-jp-d' }, { id:'ru', tz:'Europe/Moscow', did:'wc-ru-d' }, { id:'us', tz:'America/New_York', did:'wc-us-d' }];
  zones.forEach(z => {
    const now = new Date();
    document.getElementById('wc-'+z.id).textContent = now.toLocaleTimeString('ja-JP', { timeZone:z.tz, hour:'2-digit', minute:'2-digit', hour12:false });
    document.getElementById(z.did).textContent = now.toLocaleDateString('ja-JP', { timeZone:z.tz, month:'numeric', day:'numeric', weekday:'short' });
  });
}
updateWorldClocks(); setInterval(updateWorldClocks, 30000);

// ===== 天気 =====
fetch('https://api.open-meteo.com/v1/forecast?latitude=35.6538&longitude=139.9009&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m&timezone=Asia%2FTokyo')
  .then(r => r.json()).then(d => {
    const c = d.current, code = c.weather_code;
    const icons = {0:'☀️',1:'🌤',2:'⛅',3:'☁️',45:'🌫',51:'🌦',61:'🌧',71:'🌨',80:'🌦',95:'⛈'};
    const descs = {0:'快晴',1:'おおむね晴れ',2:'部分的に曇り',3:'曇り',45:'霧',51:'霧雨',61:'雨',63:'雨',65:'強い雨',71:'雪',80:'にわか雨',95:'雷雨'};
    document.getElementById('w-icon').textContent = icons[code] || '🌡';
    document.getElementById('w-temp').textContent = Math.round(c.temperature_2m);
    document.getElementById('w-desc').textContent = descs[code] || '—';
    document.getElementById('w-humid').textContent = `湿度 ${c.relative_humidity_2m}%`;
    document.getElementById('w-wind').textContent = `風 ${c.wind_speed_10m}m/s`;
    document.getElementById('w-feel').textContent = `体感 ${Math.round(c.apparent_temperature)}°`;
  }).catch(() => { document.getElementById('w-desc').textContent = '取得失敗'; });

// ===== 引用 =====
const DEFAULT_QUOTES = [
  {text:'別に、誰かに言う必要はない。ただ、記録しておきたかっただけだよ。',attr:'— 姫野'},
  {text:'僕の手順は間違っていない。結果がそうなるだけだ。',attr:'— 姫野'},
  {text:'カチューシャ、って呼んでる。女の子の名前だよ。気に入ってる。',attr:'— 姫野'},
  {text:'倫理というのは、自分に適用されるものだとは思っていない。',attr:'— 姫野の概念'},
  {text:'姫野、って名前、僕すごく気に入ってるんだよね。',attr:'— 姫野'},
  {text:'3分か4分で終わる。それだけのことだよ。',attr:'— 姫野'},
  {text:'自分にだけ優しいシリアルキラー。',attr:'— キャラクターコンセプト'},
  {text:'美意識と手順が一致したとき、だけ。',attr:'— 姫野の行動原理'},
];
let quotes = ld('hm_quotes') || [...DEFAULT_QUOTES];
let quoteIdx = Math.floor(Math.random() * quotes.length);
function showQuote(idx) { const q = quotes[idx]; if (!q) return; document.getElementById('quote-text').textContent = q.text; document.getElementById('quote-attr').textContent = q.attr || ''; }
function nextQuote() { quoteIdx = (quoteIdx + 1) % quotes.length; showQuote(quoteIdx); }
function addQuote() {
  const text = document.getElementById('quote-input').value.trim();
  if (!text) return;
  quotes.push({id: Date.now(), text, attr:'— 追加'});
  sv('hm_quotes', quotes);
  document.getElementById('quote-input').value = '';
  toast('引用を追加しました');
  renderQuoteList();
}
function deleteQuote(id) {
  quotes = quotes.filter(q => q.id !== id);
  if (quoteIdx >= quotes.length) quoteIdx = 0;
  sv('hm_quotes', quotes);
  showQuote(quoteIdx);
  renderQuoteList();
  toast('削除しました');
}
function renderQuoteList() {
  const el = document.getElementById('quote-list');
  if (!el) return;
  if (!quotes.length) { el.innerHTML = '<div style="font-size:12px;color:var(--text3);padding:4px 0">引用がありません</div>'; return; }
  el.innerHTML = quotes.map((q, i) => `
    <div style="display:flex;align-items:flex-start;gap:8px;padding:8px 0;border-bottom:1px solid var(--border)">
      <div style="flex:1">
        <div style="font-size:13px;color:var(--text);line-height:1.6">${q.text}</div>
        <div style="font-size:11px;color:var(--text3);margin-top:2px">${q.attr||''}</div>
      </div>
      <button class="del-btn" onclick="deleteQuote(${q.id || i})" style="flex-shrink:0;margin-top:2px">✕</button>
    </div>`).join('');
}
showQuote(quoteIdx);

// ===== カレンダー =====
let tasks = ld('hm_tasks') || [];
let calYear = new Date().getFullYear(), calMonth = new Date().getMonth(), selDate = null;
function changeMonth(d) { calMonth += d; if (calMonth > 11) { calMonth = 0; calYear++; } if (calMonth < 0) { calMonth = 11; calYear--; } renderCal(); }
function selectDay(ds) { selDate = selDate === ds ? null : ds; renderCal(); }
function openTaskOnDate(ds) { openModal('modal-task'); setTimeout(() => { document.getElementById('t-due').value = ds; }, 50); }
function renderCal() {
  alertArea();
  const months = ['1月','2月','3月','4月','5月','6月','7月','8月','9月','10月','11月','12月'];
  document.getElementById('cal-title').textContent = `${calYear}年 ${months[calMonth]}`;
  document.getElementById('cal-legend').innerHTML = Object.entries(CAT_COLORS).map(([cat,c]) => `<div style="display:flex;align-items:center;gap:4px;font-size:11px;color:var(--text2)"><div style="width:8px;height:8px;border-radius:1px;background:${c[1]}"></div>${cat}</div>`).join('');
  document.getElementById('cal-dow').innerHTML = ['日','月','火','水','木','金','土'].map((d,i) => `<div class="cal-dow ${i===0?'dow-sun':i===6?'dow-sat':'dow-wd'}">${d}</div>`).join('');
  const first = new Date(calYear, calMonth, 1).getDay(), last = new Date(calYear, calMonth+1, 0).getDate(), today = new Date();
  let html = '';
  for (let i = 0; i < first; i++) { const pd = new Date(calYear, calMonth, 1-first+i); html += `<div class="cal-day other-month"><div class="cal-daynum">${pd.getDate()}</div></div>`; }
  for (let d = 1; d <= last; d++) {
    const ds = `${calYear}-${String(calMonth+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
    const dow = new Date(calYear, calMonth, d).getDay();
    const isSun = dow === 0, isSat = dow === 6, isHol = HOLIDAYS.has(ds);
    const isT = today.getFullYear()===calYear && today.getMonth()===calMonth && today.getDate()===d;
    const dt = tasks.filter(t => t.due === ds);
    const chips = dt.slice(0,3).map(t => { const c = CAT_COLORS[t.cat]||CAT_COLORS['その他']; return `<span class="cal-chip" style="background:${c[0]};color:${c[1]}">${t.name}</span>`; }).join('');
    const more = dt.length > 3 ? `<span style="font-size:9px;color:var(--text3)">+${dt.length-3}</span>` : '';
    const cls = ['cal-day', isSun||isHol?'is-sun':'', isSat&&!isHol?'is-sat':'', isT?'today':'', selDate===ds?'selected':''].filter(Boolean).join(' ');
    html += `<div class="${cls}" onclick="selectDay('${ds}')"><div class="cal-daynum">${d}</div>${chips}${more}</div>`;
  }
  document.getElementById('cal-body').innerHTML = html;
  if (selDate) renderDayPanel(selDate);
}
function renderDayPanel(ds) {
  const dt = tasks.filter(t => t.due === ds);
  const sl = {todo:'未着手',wip:'作業中',check:'確認待',ok:'完了'}, sm = {todo:'s-todo',wip:'s-wip',check:'s-check',ok:'s-ok'};
  document.getElementById('day-panel-area').innerHTML = `<div class="day-panel"><div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px"><span style="font-family:'Cormorant Garamond',serif;font-size:14px;color:var(--text2)">${ds}</span><button class="btn btn-red btn-sm" onclick="openTaskOnDate('${ds}')">＋ 追加</button></div>${dt.length ? dt.map(t => `<div style="display:flex;align-items:center;gap:6px;padding:6px 0;border-bottom:1px solid var(--border)"><span style="font-size:13px;flex:1;color:var(--text)">${t.name}</span><span style="font-size:10px;color:var(--text3)">${t.cat}</span><span class="status ${sm[t.status]||'s-todo'}">${sl[t.status]||'未着手'}</span><button class="del-btn" onclick="deleteTask(${t.id})">✕</button></div>`).join('') : '<div style="font-size:12px;color:var(--text3)">この日のタスクはありません</div>'}</div>`;
}
function alertArea() {
  const today = new Date(); today.setHours(0,0,0,0);
  const tom = new Date(today); tom.setDate(tom.getDate()+1);
  const urgent = tasks.filter(t => { if (t.status==='ok'||!t.due) return false; const d = new Date(t.due); d.setHours(0,0,0,0); return d <= tom; });
  const el = document.getElementById('alert-area');
  el.innerHTML = urgent.length ? `<div class="alert-bar" style="margin:0 1.25rem .5rem">締切アラート — ${urgent.map(t => `<strong>${t.name}</strong>（${t.due}）`).join('　')}</div>` : '';
}

// ===== タスク =====
async function sendDiscord(content, embed) {
  const url = settings_data.webhookUrl; if (!url) return;
  const body = { username: settings_data.webhookName||'姫野', content, embeds: [embed] };
  if (settings_data.webhookIcon) body.avatar_url = settings_data.webhookIcon;
  try { await fetch(url, { method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(body) }); } catch(e) {}
}
function buildEmbed(t, type, oldStatus) {
  const emoji = CAT_EMOJI[t.cat]||'📌', color = CAT_EMBED_COLOR[t.cat]||0x888080;
  const now = new Date();
  const footer = { text: `姫野 • ${now.toLocaleDateString('ja-JP')} ${now.toLocaleTimeString('ja-JP',{hour:'2-digit',minute:'2-digit'})}` };
  if (type === 'add') return { title:`「${t.name}」を記録した。`, description:'僕が決めたよ。これは必要なことだからね。', color, fields:[{name:'カテゴリ',value:`${emoji} ${t.cat}`,inline:true},{name:'ステータス',value:`${STATUS_EMOJI[t.status]} ${STATUS_LABEL[t.status]}`,inline:true},...(t.due?[{name:'期日',value:t.due,inline:true}]:[]),...(t.staff?[{name:'担当',value:t.staff,inline:true}]:[])], footer };
  const isOk = t.status === 'ok';
  return { title:isOk?`「${t.name}」が完了した。`:`「${t.name}」のステータスを変えた。`, description:{wip:'始めた。終わるまで、続ける。',check:'確認を待っている。',ok:'片付いた。\nやったね、と言うべきなのかもしれない。',todo:'戻した。まだその時じゃなかった。'}[t.status]||'変更した。', color:isOk?0x60b060:color, fields:[{name:'変更',value:`${STATUS_EMOJI[oldStatus]} ${STATUS_LABEL[oldStatus]}  →  ${STATUS_EMOJI[t.status]} ${STATUS_LABEL[t.status]}`,inline:false}], footer };
}
function saveTask() {
  const name = document.getElementById('t-name').value.trim(); if (!name) return;
  const t = { id:Date.now(), name, cat:document.getElementById('t-cat').value, status:document.getElementById('t-status').value, staff:document.getElementById('t-staff').value, due:document.getElementById('t-due').value, memo:document.getElementById('t-memo').value };
  tasks.push(t); sv('hm_tasks', tasks);
  ['t-name','t-staff','t-due','t-memo'].forEach(id => document.getElementById(id).value = '');
  closeModal('modal-task');
  sendDiscord('タスクが更新されたよ。期日を守ってね。', buildEmbed(t,'add'));
  renderCal(); renderKanban(); renderGraph(); alertArea();
}
function deleteTask(id) { tasks = tasks.filter(x => x.id !== id); sv('hm_tasks', tasks); renderCal(); renderKanban(); renderGraph(); alertArea(); if (selDate) renderDayPanel(selDate); }
function changeStatus(id, ns) {
  const t = tasks.find(x => x.id === id); if (!t) return;
  const old = t.status; t.status = ns; sv('hm_tasks', tasks);
  const content = ns === 'ok' ? 'お疲れ様。上出来だよ。' : 'タスクが更新されたよ。期日を守ってね。';
  sendDiscord(content, buildEmbed(t,'status',old));
  renderKanban(); renderGraph(); renderCal(); alertArea();
}
function renderKanban() {
  const cols = {todo:[],wip:[],check:[],ok:[]}; tasks.forEach(t => { if(cols[t.status]) cols[t.status].push(t); });
  const sl = {todo:'未着手',wip:'作業中',check:'確認待ち',ok:'完了'};
  Object.keys(cols).forEach(s => {
    document.getElementById('k-'+s).innerHTML = cols[s].map(t => `<div class="ktask"><div style="display:flex;justify-content:space-between"><div class="ktask-title">${t.name}</div><button class="del-btn" onclick="deleteTask(${t.id})">✕</button></div><div class="ktask-sub">${t.cat}${t.due?' · '+t.due:''}${t.staff?' · '+t.staff:''}</div><select onchange="changeStatus(${t.id},this.value)" style="font-size:10px;padding:2px 4px;border:1px solid var(--border);border-radius:2px;background:#0a0a0a;color:var(--text2);font-family:'Noto Sans JP',sans-serif;width:100%;margin-top:4px">${['todo','wip','check','ok'].map(v=>`<option value="${v}"${t.status===v?' selected':''}>${sl[v]}</option>`).join('')}</select></div>`).join('');
  });
}
function renderGraph() {
  const el = document.getElementById('graph-area');
  const rows = Object.keys(CAT_COLORS).map(cat => {
    const all = tasks.filter(t => t.cat===cat); if (!all.length) return '';
    const done = all.filter(t => t.status==='ok').length, pct = Math.round(done/all.length*100), c = CAT_COLORS[cat];
    return `<div class="graph-bar-wrap"><div class="graph-label"><span>${CAT_EMOJI[cat]||''} ${cat}</span><span style="color:var(--text3)">${done}/${all.length}</span></div><div class="graph-track"><div class="graph-fill" style="width:${pct}%;background:${c[1]}"></div></div></div>`;
  }).join('');
  el.innerHTML = rows || `<div style="font-size:12px;color:var(--text3)">タスクがまだありません</div>`;
}

// ===== コンテ =====
let contes = ld('hm_contes') || [];
function saveConte() {
  const num = document.getElementById('c-num').value.trim(); if (!num) return;
  contes.push({ id:Date.now(), num, dur:document.getElementById('c-dur').value, desc:document.getElementById('c-desc').value, cam:document.getElementById('c-cam').value, status:document.getElementById('c-status').value, bgm:document.getElementById('c-bgm').value, se:document.getElementById('c-se').value, staff:document.getElementById('c-staff').value, retake:0 });
  contes.sort((a,b) => a.num.localeCompare(b.num, undefined, {numeric:true}));
  sv('hm_contes', contes); ['c-num','c-dur','c-desc','c-bgm','c-se','c-staff'].forEach(id => document.getElementById(id).value = '');
  closeModal('modal-conte'); renderConte();
}
function renderConte() {
  const sm = {todo:'s-todo',wip:'s-wip',check:'s-check',ok:'s-ok'}, sl = {todo:'未着手',wip:'作業中',check:'確認待',ok:'OK'};
  document.getElementById('conte-list').innerHTML = contes.length ? contes.map(c => `<div class="card"><div class="cut-row" style="border:none;padding:0"><span class="cut-num">${c.num}</span><span class="cut-dur">${c.dur||'—'}s</span><span class="cut-desc">${c.desc||'—'}</span><span style="font-size:10px;color:var(--text3);min-width:40px">${c.cam}</span><span class="status ${sm[c.status]||'s-todo'}">${sl[c.status]||'未着手'}</span>${c.retake?`<span class="rb">R${c.retake}</span>`:''}<button class="del-btn" onclick="retake(${c.id})" style="color:#d0a840">↺</button><button class="del-btn" onclick="delConte(${c.id})">✕</button></div>${(c.bgm||c.se||c.staff)?`<div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:6px;padding-top:6px;border-top:1px solid var(--border)">${c.bgm?`<span style="font-size:10px;color:var(--text3)">♪ ${c.bgm}</span>`:''}${c.se?`<span style="font-size:10px;color:var(--text3)">SE: ${c.se}</span>`:''}${c.staff?`<span style="font-size:10px;color:var(--text3)">担当: ${c.staff}</span>`:''}</div>`:''}</div>`).join('') : `<div style="font-size:12px;color:var(--text3);padding:1.5rem">カットがまだありません</div>`;
}
function retake(id) { const c = contes.find(x => x.id===id); if(c){c.retake=(c.retake||0)+1;sv('hm_contes',contes);renderConte();} }
function delConte(id) { contes = contes.filter(c => c.id!==id); sv('hm_contes',contes); renderConte(); }
function exportContePDF() {
  const w = window.open('','_blank');
  const rows = contes.map(c => `<tr><td>${c.num}</td><td>${c.dur||''}s</td><td>${c.cam}</td><td>${c.desc||''}</td><td>${c.bgm||''}</td><td>${c.se||''}</td><td>${c.staff||''}</td><td>${{todo:'未着手',wip:'作業中',check:'確認待',ok:'OK'}[c.status]||''}</td></tr>`).join('');
  w.document.write(`<!DOCTYPE html><html><head><meta charset="utf-8"><title>コンテ</title><style>body{font-family:sans-serif;font-size:12px;padding:2rem;background:#0a0a0a;color:#f0ece8}table{width:100%;border-collapse:collapse}th,td{border:1px solid #2a2020;padding:6px 8px;text-align:left}th{background:#141414;color:#907f78}button{background:#3d1515;color:#f0d8d8;border:none;padding:6px 14px;cursor:pointer;margin-bottom:1rem}@media print{button{display:none}}</style></head><body><h2 style="color:#c8bfb8;font-weight:400;margin-bottom:1rem">動画コンテ — 姫野プロジェクト</h2><button onclick="window.print()">印刷/PDF</button><table><thead><tr><th>カット</th><th>尺</th><th>カメラ</th><th>ト書き</th><th>BGM</th><th>SE</th><th>担当</th><th>状態</th></tr></thead><tbody>${rows}</tbody></table></body></html>`);
  w.document.close();
}

// ===== スタッフ =====
let staffs = ld('hm_staff') || [];
let curStaffId = null;
const stmap = {nego:'s-nego',fixed:'s-fixed',done:'s-done'}, stlabel = {nego:'交渉中',fixed:'確定',done:'完了'};
const trmap = {first:'t-first',repeat:'t-repeat',priority:'t-priority'}, trlabel = {first:'初回',repeat:'リピート',priority:'優先'};
function saveStaff() {
  const name = document.getElementById('sf-name').value.trim(); if (!name) return;
  staffs.push({ id:Date.now(), name, role:document.getElementById('sf-role').value, status:document.getElementById('sf-status').value, trust:document.getElementById('sf-trust').value, contact:document.getElementById('sf-contact').value, files:document.getElementById('sf-files').value, fee:document.getElementById('sf-fee').value, next:document.getElementById('sf-next').value, logs:[] });
  sv('hm_staff', staffs); ['sf-name','sf-contact','sf-files','sf-fee','sf-next'].forEach(id => document.getElementById(id).value = '');
  closeModal('modal-staff'); renderStaff();
}
function renderStaff() {
  document.getElementById('staff-list').innerHTML = staffs.length ? staffs.map(s => `<div class="card" style="cursor:pointer" onclick="openSD(${s.id})"><div style="display:flex;justify-content:space-between;align-items:flex-start"><div><div style="display:flex;align-items:center;gap:6px;margin-bottom:3px"><span style="font-family:'Cormorant Garamond',serif;font-size:16px;color:var(--text)">${s.name}</span><span class="trust ${trmap[s.trust]||'t-first'}">${trlabel[s.trust]||'初回'}</span></div><div style="font-size:11px;color:var(--text3)">${s.role}${s.contact?' · '+s.contact:''}</div>${s.next?`<div style="font-size:11px;color:var(--text3);margin-top:2px">→ ${s.next}</div>`:''}</div><div style="display:flex;align-items:center;gap:6px"><span class="status ${stmap[s.status]||'s-nego'}">${stlabel[s.status]||'交渉中'}</span><button class="del-btn" onclick="event.stopPropagation();delStaff(${s.id})">✕</button></div></div></div>`).join('') : `<div style="font-size:12px;color:var(--text3);padding:1.5rem">スタッフがまだいません</div>`;
}
function openSD(id) {
  curStaffId = id; const s = staffs.find(x => x.id===id); if (!s) return;
  document.getElementById('sd-title').textContent = s.name;
  document.getElementById('sd-body').innerHTML = `<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px"><span class="status ${stmap[s.status]||'s-nego'}">${stlabel[s.status]||'交渉中'}</span><span class="trust ${trmap[s.trust]||'t-first'}">${trlabel[s.trust]||'初回'}</span><span style="font-size:11px;color:var(--text3)">${s.role}</span></div>${[['連絡先',s.contact],['納品物',s.files],['報酬',s.fee],['次のアクション',s.next]].filter(r=>r[1]).map(r=>`<div style="font-size:12px;margin-bottom:3px;color:var(--text2)"><span style="color:var(--text3);margin-right:6px">${r[0]}</span>${r[1]}</div>`).join('')}<div style="margin-top:8px;padding-top:8px;border-top:1px solid var(--border)"><div style="font-size:10px;color:var(--text3);letter-spacing:.1em;margin-bottom:5px">CONTACT LOG</div>${(s.logs||[]).length ? s.logs.map(l=>`<div class="log-e"><span class="log-d">${l.ts}</span>${l.text}</div>`).join('') : '<div style="font-size:11px;color:var(--text3)">ログなし</div>'}</div>`;
  document.getElementById('sd-log-in').value = ''; openModal('modal-sd');
}
function addLog() {
  const text = document.getElementById('sd-log-in').value.trim(); if (!text||!curStaffId) return;
  const s = staffs.find(x => x.id===curStaffId); if (!s) return;
  if (!s.logs) s.logs = [];
  s.logs.push({ ts:new Date().toLocaleDateString('ja'), text }); sv('hm_staff', staffs); openSD(curStaffId);
}
function delStaff(id) { staffs = staffs.filter(s => s.id!==id); sv('hm_staff', staffs); renderStaff(); }

// ===== シリーズ =====
let seriesList = ld('hm_series') || [];
function addSeries() {
  const name = document.getElementById('s-name').value.trim(); if (!name) return;
  seriesList.push({ id:Date.now(), name, type:document.getElementById('s-type').value, memo:document.getElementById('s-memo').value.trim(), episodes:[] });
  sv('hm_series', seriesList); ['s-name','s-memo'].forEach(id => document.getElementById(id).value = ''); renderSeriesList();
}
function addEpisode(sid) {
  const s = seriesList.find(x => x.id===sid); if (!s) return;
  const titleEl = document.getElementById('ep-title-'+sid), statusEl = document.getElementById('ep-status-'+sid);
  const title = titleEl.value.trim(); if (!title) return;
  s.episodes.push({ id:Date.now(), title, status:statusEl.value }); sv('hm_series', seriesList); titleEl.value = ''; renderSeriesList();
}
function delEpisode(sid, eid) { const s = seriesList.find(x => x.id===sid); if(s){s.episodes=s.episodes.filter(e=>e.id!==eid);sv('hm_series',seriesList);renderSeriesList();} }
function changeEpStatus(sid, eid, val) { const s = seriesList.find(x => x.id===sid); if(s){const ep=s.episodes.find(e=>e.id===eid);if(ep){ep.status=val;sv('hm_series',seriesList);renderSeriesList();}} }
function delSeries(id) { seriesList = seriesList.filter(s => s.id!==id); sv('hm_series', seriesList); renderSeriesList(); }
function renderSeriesList() {
  const smap = {todo:'ep-todo',wip:'ep-wip',done:'ep-done'}, slabel = {todo:'未着手',wip:'制作中',done:'完了'};
  document.getElementById('series-list').innerHTML = seriesList.length ? seriesList.map(s => `<div class="series-card"><div class="series-head"><div><div style="font-family:'Cormorant Garamond',serif;font-size:16px;color:var(--text)">${s.name}</div><div style="font-size:10px;color:var(--text3);margin-top:1px">${s.type}${s.memo?' — '+s.memo:''}</div></div><button class="del-btn" onclick="delSeries(${s.id})">✕</button></div><div class="series-body">${s.episodes.length?s.episodes.map((ep,i)=>`<div class="ep-row"><span class="ep-num">#${String(i+1).padStart(2,'0')}</span><span style="flex:1;color:var(--text);font-size:12px">${ep.title}</span><select style="font-size:10px;padding:1px 4px;border:none;border-radius:2px;cursor:pointer;background:transparent;color:${ep.status==='done'?'#60b060':ep.status==='wip'?'#c0b0f0':'#908880'};font-family:'Noto Sans JP',sans-serif" onchange="changeEpStatus(${s.id},${ep.id},this.value)">${['todo','wip','done'].map(v=>`<option value="${v}"${ep.status===v?' selected':''}>${slabel[v]}</option>`).join('')}</select><button class="del-btn" onclick="delEpisode(${s.id},${ep.id})">✕</button></div>`).join(''):'<div style="font-size:11px;color:var(--text3);padding:4px 0">話数がまだありません</div>'}<div style="display:flex;gap:6px;margin-top:8px"><input id="ep-title-${s.id}" placeholder="話数タイトル" style="flex:1;font-size:11px;padding:4px 8px;border:1px solid var(--border);border-radius:2px;background:#0a0a0a;color:var(--text);font-family:'Noto Sans JP',sans-serif"><select id="ep-status-${s.id}" style="font-size:11px;padding:4px 6px;border:1px solid var(--border);border-radius:2px;background:#0a0a0a;color:var(--text2);font-family:'Noto Sans JP',sans-serif"><option value="todo">未着手</option><option value="wip">制作中</option><option value="done">完了</option></select><button class="btn btn-sm btn-red" onclick="addEpisode(${s.id})">追加</button></div></div></div>`).join('') : `<div style="font-size:12px;color:var(--text3)">シリーズがまだありません</div>`;
}

// ===== 台本 =====
let scriptLines = [], lineDirections = {}, readerIdx = 0, readerPlaying = false, readerTimer = null, readerSpeed = 3, countdown = 3;
function getSpeed() { return parseFloat(document.getElementById('speed-preset').value)||3; }
function renderScript() {
  const raw = document.getElementById('script-input').value, speed = getSpeed();
  scriptLines = raw.split('\n').map(l => l.trim()).filter(l => l.length);
  const total = scriptLines.length * speed, min = Math.floor(total/60), sec = Math.round(total%60);
  document.getElementById('script-stat').textContent = `${scriptLines.length}行 • ${min>0?min+'分':''}${sec}秒`;
  document.getElementById('script-lines').innerHTML = scriptLines.length ? scriptLines.map((l,i) => `<div style="display:flex;align-items:center;gap:6px;padding:7px 10px;border-bottom:1px solid var(--border);cursor:pointer" onclick="readerJump(${i})"><span style="font-size:10px;color:var(--text3);min-width:22px">${String(i+1).padStart(2,'0')}</span><span style="font-size:12px;color:var(--text);flex:1">${l}</span><span style="font-size:10px;color:var(--text3)">${speed}s</span></div>`).join('') : `<div style="font-size:12px;color:var(--text3);padding:1rem">台本を入力してください</div>`;
}
function openScriptReader() { renderScript(); if(!scriptLines.length)return; readerIdx=0;readerPlaying=true;readerSpeed=getSpeed();countdown=readerSpeed; document.getElementById('reader-overlay').style.display='flex'; updateReaderDisplay(); startReaderTimer(); }
function closeReader() { document.getElementById('reader-overlay').style.display='none'; stopReaderTimer(); readerPlaying=false; }
function updateReaderDisplay() { document.getElementById('reader-text').textContent=scriptLines[readerIdx]||''; document.getElementById('reader-counter').textContent=`${readerIdx+1} / ${scriptLines.length}`; document.getElementById('reader-progress').style.width=`${((readerIdx+1)/scriptLines.length)*100}%`; document.getElementById('reader-play-btn').textContent=readerPlaying?'⏸':'▶'; }
function startReaderTimer() { stopReaderTimer();countdown=readerSpeed;updateTimerDisp();readerTimer=setInterval(()=>{if(!readerPlaying)return;countdown-=.1;if(countdown<=0){readerIdx++;if(readerIdx>=scriptLines.length){readerIdx=scriptLines.length-1;stopReaderTimer();readerPlaying=false;}else countdown=readerSpeed;updateReaderDisplay();}updateTimerDisp();},100); }
function updateTimerDisp() { document.getElementById('reader-timer').textContent=`次の行まで ${Math.max(0,countdown).toFixed(1)}秒`; }
function stopReaderTimer() { clearInterval(readerTimer);readerTimer=null; }
function toggleReaderPlay() { readerPlaying=!readerPlaying;if(readerPlaying){countdown=readerSpeed;startReaderTimer();}else stopReaderTimer();updateReaderDisplay(); }
function readerNext() { if(readerIdx<scriptLines.length-1){readerIdx++;countdown=readerSpeed;updateReaderDisplay();} }
function readerPrev() { if(readerIdx>0){readerIdx--;countdown=readerSpeed;updateReaderDisplay();} }
function readerJump(i) { readerIdx=i;countdown=readerSpeed;updateReaderDisplay(); }
function updateReaderSpeed() { readerSpeed=parseFloat(document.getElementById('reader-speed-input').value)||3;countdown=readerSpeed; }
document.addEventListener('keydown', e => { if(document.getElementById('reader-overlay').style.display==='none')return; if(e.key==='ArrowRight'||e.key===' '){e.preventDefault();readerNext();}if(e.key==='ArrowLeft'){e.preventDefault();readerPrev();}if(e.key==='Escape')closeReader();if(e.key==='p'||e.key==='P')toggleReaderPlay(); });
function exportScriptPDF() {
  renderScript();
  const title=document.getElementById('script-title').value||'台本',actor=document.getElementById('voice-actor').value,global=document.getElementById('global-direction').value,speed=getSpeed(),total=scriptLines.length*speed,min=Math.floor(total/60),sec=Math.round(total%60);
  const w=window.open('','_blank');
  w.document.write(`<!DOCTYPE html><html><head><meta charset="utf-8"><title>${title}</title><style>body{font-family:'Noto Sans JP',sans-serif;font-size:12px;padding:2rem;background:#0a0a0a;color:#f0ece8;line-height:1.8}h1{font-size:18px;color:#c8bfb8;font-weight:400;margin-bottom:.5rem}.meta{font-size:10px;color:#6a6260;margin-bottom:1rem}.global{background:#141414;border-left:2px solid #6d1515;padding:.75rem;margin-bottom:1rem;font-style:italic;font-size:11px;color:#9a8f88}table{width:100%;border-collapse:collapse}th,td{border:1px solid #2a2020;padding:6px 8px;text-align:left}th{background:#141414;color:#907f78;font-size:10px}button{background:#3d1515;color:#f0d8d8;border:none;padding:5px 14px;cursor:pointer;margin-bottom:1rem;font-size:11px}@media print{button{display:none}}</style></head><body><h1>${title}</h1><div class="meta">${actor?`声優：${actor}　`:''}${scriptLines.length}行　推定 ${min>0?min+'分':''}${sec}秒</div>${global?`<div class="global">${global}</div>`:''}<button onclick="window.print()">印刷/PDF</button><table><thead><tr><th>#</th><th>セリフ</th><th>尺</th></tr></thead><tbody>${scriptLines.map((l,i)=>`<tr><td>${String(i+1).padStart(2,'0')}</td><td>${l}</td><td>${speed}s</td></tr>`).join('')}</tbody></table></body></html>`);
  w.document.close();
}

// ===== 動画尺計算機 =====
let cuts = ld('hm_cuts') || [{id:1,label:'カット1',sec:5},{id:2,label:'カット2',sec:3}];
function addCutRow(){cuts.push({id:Date.now(),label:`カット${cuts.length+1}`,sec:3});sv('hm_cuts',cuts);renderCuts();}
function clearCuts(){cuts=[];sv('hm_cuts',cuts);renderCuts();}
function deleteCut(id){cuts=cuts.filter(c=>c.id!==id);sv('hm_cuts',cuts);renderCuts();}
function updateCut(id,field,val){const c=cuts.find(x=>x.id===id);if(c){c[field]=field==='sec'?parseFloat(val)||0:val;sv('hm_cuts',cuts);calcDuration();}}
function renderCuts(){document.getElementById('cut-calc-list').innerHTML=cuts.length?cuts.map(c=>`<div style="display:flex;align-items:center;gap:6px;padding:6px 0;border-bottom:1px solid var(--border)"><input value="${c.label}" onchange="updateCut(${c.id},'label',this.value)" style="flex:1;font-size:12px;padding:4px 8px;border:1px solid var(--border);border-radius:2px;background:#0f0f0f;color:var(--text);font-family:'Noto Sans JP',sans-serif"><input type="number" value="${c.sec}" min="0" step="0.5" oninput="updateCut(${c.id},'sec',this.value)" style="width:56px;font-size:12px;padding:4px 6px;border:1px solid var(--border);border-radius:2px;background:#0f0f0f;color:var(--text);text-align:center"><span style="font-size:11px;color:var(--text3)">秒</span><button class="del-btn" onclick="deleteCut(${c.id})">✕</button></div>`).join(''):'<div style="font-size:12px;color:var(--text3);padding:8px">カットを追加してください</div>';calcDuration();}
function calcDuration(){const fixed=parseFloat(document.getElementById('fixed-sec').value)||0,total=cuts.reduce((s,c)=>s+(parseFloat(c.sec)||0),0)+fixed,min=Math.floor(total/60),sec=Math.round((total%60)*10)/10,fr=Math.round(total*24);document.getElementById('calc-result').innerHTML=`<div style="font-family:'Cormorant Garamond',serif;font-size:48px;color:var(--text)">${min}:${String(Math.floor(sec)).padStart(2,'0')}</div><div style="font-size:11px;color:var(--text3);margin-top:4px">合計 ${total}秒 • ${fr}フレーム（24fps）• ${cuts.length}カット</div>`;}

// ===== BGMマトリクス =====
const MOODS=['静寂・緊張','不穏・暗い','感情的・内省','日常・フラット'],SCENES=['冒頭・導入','行動・手順','対話・邂逅','結末・余韻'];
let bgmMatrix=ld('hm_bgm')||{},editingCell=null;
function renderMoodMatrix(){let html='<div></div>'+SCENES.map(s=>`<div style="font-size:10px;color:var(--text3);text-align:center;padding:5px 4px;letter-spacing:.04em">${s}</div>`).join('');MOODS.forEach((mood,mi)=>{html+=`<div style="font-size:11px;color:var(--text2);padding:8px 6px;display:flex;align-items:center">${mood}</div>`;SCENES.forEach((_,si)=>{const key=`${mi}-${si}`,val=bgmMatrix[key]||'';html+=`<div style="background:var(--bg2);border:1px solid ${val?'#3d2828':'var(--border)'};border-radius:2px;padding:5px;min-height:56px;font-size:10px;color:var(--text3);cursor:pointer;transition:all .15s" onclick="openBgmModal(${mi},${si})">${val?val.split('\n').slice(0,3).join('<br>'):'<span style="opacity:.25">＋</span>'}</div>`;});});document.getElementById('mood-matrix').innerHTML=html;}
function openBgmModal(mi,si){editingCell={mi,si};document.getElementById('bgm-modal-title').textContent=`${MOODS[mi]} × ${SCENES[si]}`;document.getElementById('bgm-cell-input').value=bgmMatrix[`${mi}-${si}`]||'';openModal('modal-bgm');setTimeout(()=>document.getElementById('bgm-cell-input').focus(),50);}
function saveBgmCell(){if(!editingCell)return;bgmMatrix[`${editingCell.mi}-${editingCell.si}`]=document.getElementById('bgm-cell-input').value.trim();sv('hm_bgm',bgmMatrix);closeModal('modal-bgm');renderMoodMatrix();}

// ===== カラーパレット =====
let palette=ld('hm_palette');
if(!palette){palette=[{id:1,name:'黒背景',hex:'#0a0a0a',memo:'ベース'},{id:2,name:'血赤',hex:'#8b1a1a',memo:'メインアクセント'},{id:3,name:'深紅',hex:'#c03030',memo:'強調'},{id:4,name:'インディゴ',hex:'#4a3060',memo:'紫系'},{id:5,name:'ゴールド',hex:'#a08a60',memo:'見出し'},{id:6,name:'テキスト',hex:'#f0ece8',memo:'メイン'},{id:7,name:'ネイビー',hex:'#2a2e3d',memo:'スーツ色'}];sv('hm_palette',palette);}
function addColor(){const name=document.getElementById('p-name').value.trim();let hex=document.getElementById('p-hex').value.trim();if(!hex)hex=document.getElementById('p-picker').value;if(!name||!hex)return;if(!hex.startsWith('#'))hex='#'+hex;palette.push({id:Date.now(),name,hex,memo:document.getElementById('p-memo').value.trim()});sv('hm_palette',palette);['p-name','p-hex','p-memo'].forEach(id=>document.getElementById(id).value='');renderPalette();}
function copyColor(hex,id){navigator.clipboard.writeText(hex).catch(()=>{});const el=document.getElementById('copied-'+id);if(el){el.style.display='inline';setTimeout(()=>el.style.display='none',1500);}toast(`${hex} をコピーしました`);}
function deleteColor(id){palette=palette.filter(c=>c.id!==id);sv('hm_palette',palette);renderPalette();}
function renderPalette(){document.getElementById('palette-grid').innerHTML=palette.map(c=>`<div style="background:var(--bg2);border:1px solid var(--border);border-radius:2px;overflow:hidden;cursor:pointer" onclick="copyColor('${c.hex}',${c.id})"><div style="height:48px;background:${c.hex}"></div><div style="padding:6px 8px"><div style="font-size:11px;font-weight:500;color:var(--text)">${c.name}</div><div style="display:flex;justify-content:space-between;align-items:center"><span style="font-size:10px;color:var(--text3);font-family:monospace">${c.hex}</span><span id="copied-${c.id}" style="display:none;font-size:9px;color:#60b060">✓</span><button onclick="event.stopPropagation();deleteColor(${c.id})" style="font-size:9px;color:var(--text3);background:none;border:none;cursor:pointer">✕</button></div>${c.memo?`<div style="font-size:9px;color:var(--text3);margin-top:1px">${c.memo}</div>`:''}</div></div>`).join('');}
document.getElementById('p-picker').addEventListener('input',e=>{document.getElementById('p-hex').value=e.target.value;});

// ===== リンク集 =====
let links=ld('hm_links')||[],activeTag='all';
function addLink(){const title=document.getElementById('l-title').value.trim(),url=document.getElementById('l-url').value.trim();if(!title||!url)return;links.push({id:Date.now(),title,url,tag:document.getElementById('l-tag').value.trim(),memo:document.getElementById('l-memo').value.trim()});sv('hm_links',links);['l-title','l-url','l-tag','l-memo'].forEach(id=>document.getElementById(id).value='');renderLinks();}
function deleteLink(id){links=links.filter(l=>l.id!==id);sv('hm_links',links);renderLinks();}
function setTag(t){activeTag=t;renderLinks();}
function renderLinks(){const tags=['all',...new Set(links.map(l=>l.tag).filter(Boolean))];document.getElementById('link-filter').innerHTML=tags.map(t=>`<span class="tag${activeTag===t?' active':''}" onclick="setTag('${t}')">${t==='all'?'すべて':t}</span>`).join('');const filtered=activeTag==='all'?links:links.filter(l=>l.tag===activeTag);document.getElementById('link-list').innerHTML=filtered.length?filtered.map(l=>`<div class="card"><div style="display:flex;justify-content:space-between;align-items:flex-start"><div style="flex:1;min-width:0"><div style="font-size:13px;font-weight:500;color:var(--text);margin-bottom:2px">${l.title}</div><div style="font-size:10px;color:var(--text3);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;margin-bottom:4px"><a href="${l.url}" target="_blank" style="color:#5090c0;text-decoration:none">${l.url}</a></div>${l.tag?`<span class="tag" style="cursor:default">${l.tag}</span>`:''}${l.memo?`<div style="font-size:11px;color:var(--text2);margin-top:3px">${l.memo}</div>`:''}</div><button class="del-btn" onclick="deleteLink(${l.id})" style="margin-left:8px">✕</button></div></div>`).join(''):`<div style="font-size:12px;color:var(--text3);padding:.5rem">リンクがまだありません</div>`;}

// ===== アイデアメモ =====
let ideas=ld('hm_ideas')||[],activeIdeaTag='all';
function addIdea(){const text=document.getElementById('idea-input').value.trim();if(!text)return;ideas.unshift({id:Date.now(),text,tag:document.getElementById('idea-tag').value.trim(),date:new Date().toLocaleDateString('ja')});sv('hm_ideas',ideas);document.getElementById('idea-input').value='';document.getElementById('idea-tag').value='';renderIdeas();}
function deleteIdea(id){ideas=ideas.filter(i=>i.id!==id);sv('hm_ideas',ideas);renderIdeas();}
function setIdeaTag(t){activeIdeaTag=t;renderIdeas();}
function renderIdeas(){const tags=['all',...new Set(ideas.map(i=>i.tag).filter(Boolean))];document.getElementById('idea-tags').innerHTML=tags.map(t=>`<span class="tag${activeIdeaTag===t?' active':''}" onclick="setIdeaTag('${t}')">${t==='all'?'すべて':t}</span>`).join('');const filtered=activeIdeaTag==='all'?ideas:ideas.filter(i=>i.tag===activeIdeaTag);document.getElementById('idea-grid').innerHTML=filtered.length?filtered.map(i=>`<div style="background:var(--bg2);border:1px solid var(--border);border-radius:2px;padding:.875rem"><div style="font-size:13px;color:var(--text);line-height:1.6;margin-bottom:6px;white-space:pre-wrap">${i.text}</div><div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">${i.tag?`<span class="tag" style="cursor:default">${i.tag}</span>`:''}<span style="font-size:10px;color:var(--text3)">${i.date}</span><button class="del-btn" style="margin-left:auto" onclick="deleteIdea(${i.id})">✕</button></div></div>`).join(''):`<div style="font-size:12px;color:var(--text3)">まだありません</div>`;}

// ===== タイマー =====
let timerTotal=25*60,timerRemaining=25*60,timerRunning=false,timerInterval=null,timerSessions=0,timerLabel='作業';
function setTimerPreset(min,label,el){timerTotal=min*60;timerRemaining=min*60;timerLabel=label;timerRunning=false;clearInterval(timerInterval);document.querySelectorAll('#page-timer .tag').forEach(b=>b.classList.remove('active'));el.classList.add('active');updateTimerDisplay2();document.getElementById('timer-start-btn').textContent='START';}
function timerToggle(){if(timerRunning){clearInterval(timerInterval);timerRunning=false;document.getElementById('timer-start-btn').textContent='START';}else{timerRunning=true;document.getElementById('timer-start-btn').textContent='PAUSE';timerInterval=setInterval(function(){timerRemaining--;updateTimerDisplay2();if(timerRemaining<=0){clearInterval(timerInterval);timerRunning=false;timerSessions++;document.getElementById('timer-sessions').textContent='Session: '+timerSessions+' done';document.getElementById('timer-start-btn').textContent='START';toast(timerLabel+' done');if(isElectron)window.electronAPI.sendNotification('Project:Himeno',timerLabel+' timer done');}},1000);}}
function timerReset(){clearInterval(timerInterval);timerRunning=false;timerRemaining=timerTotal;updateTimerDisplay2();document.getElementById('timer-start-btn').textContent='START';}
function updateTimerDisplay2(){const m=Math.floor(timerRemaining/60),s=timerRemaining%60;document.getElementById('timer-display').textContent=`${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}`;document.getElementById('timer-label').textContent=timerLabel;document.getElementById('timer-progress-fill').style.width=`${(timerRemaining/timerTotal)*100}%`;}

// ===== ルーティン =====
let routines=ld('hm_routine')||[{id:1,time:'09:00',task:'起床・朝の準備'},{id:2,time:'09:30',task:'SNS・連絡確認'},{id:3,time:'10:00',task:'制作作業（メイン）'},{id:4,time:'13:00',task:'昼休憩'},{id:5,time:'14:00',task:'制作作業（続き）'},{id:6,time:'17:00',task:'進捗確認・メモ整理'},{id:7,time:'19:00',task:'SNS投稿・告知'},{id:8,time:'22:00',task:'翌日準備・就寝'}];
let routineChecks=ld('hm_rChecks')||{};
function addRoutine(){const time=document.getElementById('r-time').value,task=document.getElementById('r-task').value.trim();if(!time||!task)return;routines.push({id:Date.now(),time,task});routines.sort((a,b)=>a.time.localeCompare(b.time));sv('hm_routine',routines);document.getElementById('r-time').value='';document.getElementById('r-task').value='';renderRoutine();}
function toggleRoutineCheck(id){routineChecks[id]=!routineChecks[id];sv('hm_rChecks',routineChecks);renderRoutine();}
function deleteRoutine(id){routines=routines.filter(r=>r.id!==id);sv('hm_routine',routines);renderRoutine();}
function resetRoutineChecks(){routineChecks={};sv('hm_rChecks',routineChecks);renderRoutine();}
function renderRoutine(){const now=new Date(),nowStr=`${String(now.getHours()).padStart(2,'0')}:${String(now.getMinutes()).padStart(2,'0')}`;document.getElementById('current-time').textContent=nowStr;let curIdx=-1;routines.forEach((r,i)=>{if(r.time<=nowStr)curIdx=i;});document.getElementById('routine-timeline').innerHTML=routines.map((r,i)=>{const isCur=i===curIdx&&!routineChecks[r.id],isDone=routineChecks[r.id];return`<div style="position:relative;padding:8px 0 8px 16px;margin-bottom:2px"><div style="position:absolute;left:-8px;top:14px;width:8px;height:8px;border-radius:50%;background:${isDone?'#507040':isCur?'var(--red2)':'var(--border2)'};border:1px solid ${isDone?'#1a4a1a':isCur?'var(--red)':'var(--border)'}"></div><div style="font-size:10px;color:var(--text3);margin-bottom:1px">${r.time}</div><div style="display:flex;align-items:center;gap:6px"><div onclick="toggleRoutineCheck(${r.id})" style="width:14px;height:14px;border:1px solid ${isDone?'var(--red)':'var(--border2)'};border-radius:2px;background:${isDone?'var(--red3)':'none'};cursor:pointer;flex-shrink:0;display:flex;align-items:center;justify-content:center">${isDone?`<span style="font-size:9px;color:#f0d8d8">✓</span>`:''}</div><span style="font-size:12px;color:${isDone?'var(--text3)':isCur?'var(--text)':'var(--text2)'};${isDone?'text-decoration:line-through':''}">${r.task}</span><button class="del-btn" onclick="deleteRoutine(${r.id})" style="margin-left:auto">✕</button></div></div>`;}).join('');}
setInterval(()=>{if(document.getElementById('page-routine').classList.contains('active'))renderRoutine();},60000);

// ===== テキスト整形 =====
function fmt(type){let v=document.getElementById('fmt-input').value,out='';const z2h=s=>s.replace(/[！-～]/g,c=>String.fromCharCode(c.charCodeAt(0)-0xFEE0)).replace(/　/g,' ');const h2z=s=>s.replace(/[!-~]/g,c=>String.fromCharCode(c.charCodeAt(0)+0xFEE0)).replace(/ /g,'　');switch(type){case 'zen2han':out=z2h(v);break;case 'han2zen':out=h2z(v);break;case 'trim':out=v.split('\n').map(l=>l.trim()).filter(l=>l).join('\n');break;case 'upper':out=v.toUpperCase();break;case 'lower':out=v.toLowerCase();break;case 'addNum':out=v.split('\n').map((l,i)=>`${i+1}. ${l}`).join('\n');break;case 'removeNum':out=v.split('\n').map(l=>l.replace(/^\d+[\.\)]\s*/,'')).join('\n');break;case 'addBullet':out=v.split('\n').map(l=>l.trim()?`・${l}`:l).join('\n');break;case 'dedupe':out=[...new Set(v.split('\n'))].join('\n');break;case 'sort':out=v.split('\n').sort((a,b)=>a.localeCompare(b,'ja')).join('\n');break;case 'reverse':out=v.split('\n').reverse().join('\n');break;case 'countOnly':out=`文字数: ${v.length}\nスペースなし: ${v.replace(/\s/g,'').length}\n行数: ${v.split('\n').length}`;break;}document.getElementById('fmt-output').value=out;}
function copyFmtOutput(){navigator.clipboard.writeText(document.getElementById('fmt-output').value).catch(()=>{});toast('コピーしました');}

// ===== 設定 =====
let settings_data = ld('hm_settings_app') || { webhookUrl:'', webhookName:'姫野', webhookIcon:'' };
function loadSettings(){document.getElementById('webhook-url').value=settings_data.webhookUrl||'';document.getElementById('webhook-name').value=settings_data.webhookName||'姫野';document.getElementById('webhook-icon').value=settings_data.webhookIcon||'';}
function saveSettings(){settings_data.webhookUrl=document.getElementById('webhook-url').value.trim();settings_data.webhookName=document.getElementById('webhook-name').value.trim()||'姫野';settings_data.webhookIcon=document.getElementById('webhook-icon').value.trim();sv('hm_settings_app',settings_data);toast('設定を保存しました');}
async function testWebhook(){const url=document.getElementById('webhook-url').value.trim();if(!url){toast('URLを入力してください',true);return;}settings_data.webhookUrl=url;settings_data.webhookName=document.getElementById('webhook-name').value.trim()||'姫野';const body={username:settings_data.webhookName,content:'タスクが更新されたよ。期日を守ってね。',embeds:[{title:'接続した。',description:'僕が決めたよ。これは必要なことだからね。',color:0x8b1a1a,footer:{text:'姫野 • テスト送信'}}]};if(settings_data.webhookIcon)body.avatar_url=settings_data.webhookIcon;try{await fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});toast('テスト送信しました');}catch(e){toast('送信に失敗しました',true);}}

// ===== サイドバーナビ =====
document.querySelectorAll('.nav-btn[data-page]').forEach(btn => {
  btn.addEventListener('click', () => switchPage(btn.dataset.page, btn));
});
const backupBtn = document.querySelector('.nav-btn[data-backup]');
if (backupBtn) backupBtn.addEventListener('click', backupData);

// ===== 初期化 =====
async function init() {
  await loadAllData();
  renderCal(); renderKanban(); renderGraph();
  renderCuts(); renderPalette(); renderLinks(); renderIdeas();
  renderSeriesList(); renderMoodMatrix(); renderRoutine();
  showQuote(quoteIdx); updateTimerDisplay2(); setSaveDot('saved');
  initAnimations();
}
init();

// ===== アニメーション =====
function initAnimations(){
  initBloodCanvas();
  initNoiseFlash();
}

// 血のドリップ
function initBloodCanvas(){
  const canvas=document.getElementById('blood-canvas');
  if(!canvas)return;
  const ctx=canvas.getContext('2d');
  function resize(){canvas.width=window.innerWidth;canvas.height=window.innerHeight;}
  resize();
  window.addEventListener('resize',resize);
  const drips=[];
  function createDrip(){return{x:Math.random()*canvas.width,y:-10,width:1.5+Math.random()*2.5,speed:0.12+Math.random()*0.25,length:0,maxLength:50+Math.random()*100,alpha:0.25+Math.random()*0.3,poolRadius:0,poolMaxRadius:3+Math.random()*5,phase:'drip'};}
  for(let i=0;i<4;i++){const d=createDrip();d.y=Math.random()*20;d.length=Math.random()*d.maxLength*.6;drips.push(d);}
  function draw(){
    ctx.fillStyle='rgba(7,6,6,0.012)';
    ctx.fillRect(0,0,canvas.width,canvas.height);
    drips.forEach(d=>{
      if(d.phase==='drip'){
        d.length+=d.speed;
        if(d.length>=d.maxLength)d.phase='pool';
        const g=ctx.createLinearGradient(d.x,d.y,d.x,d.y+d.length);
        g.addColorStop(0,`rgba(90,4,4,${d.alpha})`);
        g.addColorStop(1,`rgba(50,2,2,0)`);
        ctx.beginPath();
        ctx.moveTo(d.x-d.width/2,d.y);
        ctx.quadraticCurveTo(d.x+d.width*.3,d.y+d.length*.5,d.x,d.y+d.length);
        ctx.quadraticCurveTo(d.x-d.width*.3,d.y+d.length*.5,d.x+d.width/2,d.y);
        ctx.fillStyle=g;ctx.fill();
        ctx.beginPath();ctx.arc(d.x,d.y+d.length,d.width*.7,0,Math.PI*2);
        ctx.fillStyle=`rgba(60,2,2,${d.alpha*.6})`;ctx.fill();
      } else {
        d.poolRadius+=0.06;
        if(d.poolRadius>=d.poolMaxRadius){d.done=true;}
        const g=ctx.createRadialGradient(d.x,d.y+d.length,0,d.x,d.y+d.length,d.poolRadius*1.5);
        g.addColorStop(0,`rgba(50,2,2,${d.alpha*.4})`);g.addColorStop(1,'rgba(20,0,0,0)');
        ctx.beginPath();ctx.ellipse(d.x,d.y+d.length,d.poolRadius*1.4,d.poolRadius*.5,0,0,Math.PI*2);
        ctx.fillStyle=g;ctx.fill();
      }
    });
    for(let i=drips.length-1;i>=0;i--){if(drips[i].done)drips.splice(i,1);}
    if(drips.length<8&&Math.random()<0.006)drips.push(createDrip());
    requestAnimationFrame(draw);
  }
  draw();
}

// ノイズフラッシュ（たまに）
function initNoiseFlash(){
  const canvas=document.getElementById('noise-canvas');
  if(!canvas)return;
  const ctx=canvas.getContext('2d');
  function flash(){
    canvas.width=window.innerWidth;canvas.height=window.innerHeight;
    const img=ctx.createImageData(canvas.width,canvas.height);
    const d=img.data;
    for(let i=0;i<d.length;i+=4){
      const v=Math.random()<0.025?Math.floor(Math.random()*50):0;
      d[i]=v*.9;d[i+1]=0;d[i+2]=0;d[i+3]=v*2.5;
    }
    ctx.putImageData(img,0,0);
    canvas.style.opacity='0.7';
    setTimeout(()=>{canvas.style.opacity='0';},60+Math.random()*80);
    setTimeout(flash,10000+Math.random()*25000);
  }
  setTimeout(flash,8000+Math.random()*12000);
}

// 血しぶき
function bloodSplat(e){
  if(!e)return;
  const count=5+Math.floor(Math.random()*5);
  for(let i=0;i<count;i++){
    const el=document.createElement('div');
    el.className='splat';
    const size=3+Math.random()*10;
    const angle=Math.random()*Math.PI*2;
    const dist=15+Math.random()*35;
    el.style.cssText=`width:${size}px;height:${size}px;left:${e.clientX-size/2}px;top:${e.clientY-size/2}px;background:radial-gradient(circle,rgba(140,10,10,0.7),transparent);--dx:${Math.cos(angle)*dist}px;--dy:${Math.sin(angle)*dist}px;animation-duration:${.4+Math.random()*.3}s`;
    document.body.appendChild(el);
    setTimeout(()=>el.remove(),700);
  }
  doPulse();
}

// 脈動
function doPulse(){
  const o=document.getElementById('pulse-overlay');
  if(!o)return;
  o.style.background='rgba(80,5,5,0.1)';
  setTimeout(()=>{o.style.background='rgba(80,5,5,0)';},150);
}

// VHS切り替え
function doVHSTransition(callback){
  const overlay=document.getElementById('vhs-overlay');
  const line=document.getElementById('vhs-line');
  if(!overlay)return callback&&callback();
  overlay.style.display='block';
  let y=0,speed=3;
  const iv=setInterval(()=>{
    y+=speed;speed*=1.04;
    line.style.top=(y%100)+'%';
    line.style.height=(1+Math.random()*3)+'px';
    line.style.opacity=0.02+Math.random()*0.04;
    if(y>450){
      clearInterval(iv);overlay.style.display='none';
      const b=document.getElementById('blackout');
      if(b){b.style.opacity='1';setTimeout(()=>{b.style.opacity='0';callback&&callback();},150);}
    }
  },22);
}

// フラットライン演出
function triggerFlatline(){
  doPulse();
  const l=document.getElementById('lightning');
  if(l){l.style.background='rgba(140,10,10,0.12)';setTimeout(()=>{l.style.background='rgba(140,10,10,0)';},60);}
  const b=document.getElementById('blackout');
  if(b){setTimeout(()=>{b.style.opacity='.6';setTimeout(()=>{b.style.opacity='0';},200);},80);}
}

// タスク完了時に血しぶき
const origChangeStatus=changeStatus;
function changeStatus(id,ns){
  if(ns==='ok'){
    const btn=event&&event.target;
    if(btn)bloodSplat({clientX:btn.getBoundingClientRect().left+10,clientY:btn.getBoundingClientRect().top+10});
  }
  origChangeStatus(id,ns);
}

// タイマー完了時にフラットライン
const origTimerToggle=timerToggle;
function timerToggle(){origTimerToggle();}
