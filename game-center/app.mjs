import {SAVE, games, loadSave} from './engine.mjs';
import {createStudy, skillNames} from './study.mjs';
import {originalItems} from './stories.mjs';
import {
  activityView, advance, answer, createSession, selectionView, turnCard,
} from './activities.mjs';

const esc = text => String(text ?? '').replace(/[&<>"']/g, ch => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[ch]));

function button(action, title, value = '', style = '', disabled = false) {
  return '<button type="button" data-action="' + action + '" data-value="' + esc(value) +
    '" class="' + style + '"' + (disabled ? ' disabled' : '') + '>' + esc(title) + '</button>';
}

const settings = {
  track: {both: 'BJT + JLPT', bjt: 'BJT', jlpt: 'JLPT'},
  bjt: {J5: 'J5', J4: 'J4', J3: 'J3', J2: 'J2', J1: 'J1', 'J1+': 'J1+', all: 'Mọi mức BJT'},
  jlpt: {N5: 'N5', N4: 'N4', N3: 'N3', N2: 'N2', N1: 'N1', all: 'Mọi mức JLPT'},
  scope: {all: 'Đến hạn + khám phá', review: 'Đã học', new: 'Khám phá từ mới'},
  matchPairs: {4: '4 cặp', 6: '6 cặp', 8: '8 cặp', 10: '10 cặp', 12: '12 cặp'},
};
let dialog, state, study, content, status, opener;
let sounds;
let styles;
let labLoad;

const OPEN_KEY = 'aurora_game_open';

function speak(text) {
  if (!text || !window.speechSynthesis || typeof SpeechSynthesisUtterance === 'undefined') return;
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = 'ja-JP';
  window.speechSynthesis.speak(utterance);
}

const ctx = {get state() {return state;}, get study() {return study;}, button, esc, speak};

function persist() {
  if (window.AURORA_IMPORTING) return;
  try {
    localStorage.setItem(SAVE, JSON.stringify(state));
  } catch {
    notice('Bộ nhớ trình duyệt không lưu được tiến độ Game Center.');
  }
}

function session() {
  return state.sessions[state.active];
}

function notice(text = '') {
  status.textContent = text;
}

function hubView() {
  const gameCards = Object.entries(games).map(([id, [title, icon, detail, location]]) => {
    const current = state.sessions[id];
    const action = button('game', current && !current.done ? 'Tiếp tục' : 'Chơi', id, 'primary');
    return '<article class="gc-game"><span class="gc-kanji" aria-hidden="true">' + icon + '</span><div><small>' + location +
      '</small><h3>' + title + '</h3><p>' + detail + '</p>' + action + '</div></article>';
  }).join('');
  return '<section class="gc-hub-intro"><small>ÔN TẬP TỪ KHO ĐANG HỌC</small><h3>Chọn cách ôn hôm nay</h3><p>Blast giúp nhớ nhanh qua câu hỏi. Match giúp nối từ Nhật với cách đọc và nghĩa. Kết quả được gửi vào lịch ôn tập.</p></section><div class="gc-game-grid">' + gameCards + '</div>';
}

function recordsView() {
  return '<div class="gc-columns"><article class="gc-panel"><h3>Kỹ năng</h3><div class="gc-stats">' +
    Object.entries(skillNames).map(([key, title]) => {
      const stat = state.skills[key] || {correct: 0, total: 0};
      return '<p><b>' + title + '</b><span>' + (Number(stat.correct) || 0) + '/' + (Number(stat.total) || 0) + '</span></p>';
    }).join('') + '</div></article><article class="gc-panel"><h3>Kỷ lục cá nhân</h3><div class="gc-stats">' +
    Object.entries(games).map(([id, [title]]) => {
      const record = state.records[id] || {};
      const detail = id === 'memory' && record.bestTime ? 'Kỷ lục ' + Math.round(record.bestTime / 1000) + ' giây · chính xác ' + (record.bestAccuracy || 0) + '%' : (Number(record.score) || 0) + ' điểm · combo ' + (Number(record.combo) || 0);
      return '<p><b>' + title + '</b><span>' + detail + '</span></p>';
    }).join('') + '</div></article></div>';
}

function settingsView() {
  const labels = {track: 'Kho học', jlpt: 'Cấp JLPT', bjt: 'Mức luyện BJT', scope: 'Phạm vi', matchPairs: 'Độ khó Match'};
  const selects = Object.entries(settings).map(([key, values]) =>
    '<label>' + labels[key] + '<select data-setting="' + key + '">' + Object.entries(values).map(([id, name]) =>
      '<option value="' + id + '"' + (state.settings[key] === id ? ' selected' : '') + '>' + name +
      '</option>').join('') + '</select></label>').join('');
  return '<article class="gc-panel gc-settings">' + selects +
    '<p>Đáp án sai sẽ quay lại một lần trong Blast. Một lượt đúng không tự đánh dấu mục từ đã thuộc.</p>' +
    '<label>Âm lượng hiệu ứng <input type="range" data-setting="music" min="0" max="1" step=".05" value="' + esc(state.settings.music) + '"></label>' +
    '<p>Bộ lọc kho học áp dụng từ lượt tiếp theo.</p></article>';
}

const pages = {
  hub: ['Blast & Match', hubView], records: ['Kết quả', recordsView], settings: ['Cài đặt học', settingsView],
};

function render(focus = false) {
  const active = state.active;
  const model = pages[active];
  const s = session();
  const title = model?.[0] || games[active]?.[0] || 'Blast & Match';
  dialog.querySelector('#gc-title').textContent = title;
  for (const tab of dialog.querySelectorAll('.gc-nav button')) {
    tab.setAttribute('aria-current', String(tab.dataset.value === active));
  }
  content.innerHTML = (model ? model[1]() : ((button('page', '← Hai trò chơi', 'hub')) +
      (s && !s.done ? button('restart', 'Bắt đầu lượt mới', active, 'gc-reset') : '') +
      (s ? activityView(ctx, s) : selectionView(ctx, active))));
  if (focus) {
    dialog.scrollTop = 0;
    dialog.querySelector('#gc-title').focus({preventScroll: true});
  }
}

function audioContext() {
  const Audio = window.AudioContext || window.webkitAudioContext;
  if (Audio) sounds ||= new Audio();
  return sounds;
}

function tone(frequency, duration) {
  if (Number(state.settings.music) <= 0 || sounds?.state !== 'running') return;
  const tone = sounds.createOscillator();
  const envelope = sounds.createGain();
  const t = sounds.currentTime;
  tone.type = 'sine';
  tone.frequency.value = frequency;
  envelope.gain.setValueAtTime(0.0001, t);
  envelope.gain.exponentialRampToValueAtTime(Math.max(.001, Number(state.settings.music) * .14), t + .025);
  envelope.gain.exponentialRampToValueAtTime(.0001, t + duration - .01);
  tone.connect(envelope).connect(sounds.destination);
  tone.start(t);
  tone.stop(t + duration);
}

function playFeedback(ok) {
  if (ok === undefined || Number(state.settings.music) <= 0) return;
  try {
    audioContext()?.resume().then(() => tone(ok ? 659 : 196, .13)).catch(() => {});
  } catch {}
}

function silence() {
  sounds?.suspend().catch(() => {});
}

function page(id) {
  if (id !== state.active) silence();
  state.active = id;
  render(true);
  persist();
}

function start(id, value) {
  const next = createSession(ctx, id, value);
  if (!next) {
    notice('Chưa có đủ mục để luyện với lựa chọn này. Hãy đổi kho học hoặc phạm vi trong Cài đặt.');
    return;
  }
  state.sessions[id] = next;
  page(id);
}

function select(button) {
  const action = button.dataset.action, value = button.dataset.value;
  const s = session();
  notice();
  if (action === 'close') {
    persist();
    dialog.close();
    return;
  }
  if (action === 'page') return page(value);
  if (action === 'game') {
    if (!state.sessions[value] || state.sessions[value].done) return start(value);
    return page(value);
  }
  if (action === 'start') return start(state.active, value);
  if (action === 'restart') {
    if (s && !s.done && !window.confirm('Bắt đầu lượt mới và bỏ lượt đang chơi?')) return;
    delete state.sessions[value];
    silence();
    render(true);
    persist();
    return;
  }
  switch (action) {
    case 'answer':
      playFeedback(answer(ctx, s, Number(value)));
      break;
    case 'next':
      advance(ctx, s);
      break;
    case 'card': turnCard(ctx, s, Number(value)); break;
    case 'flip': s.opened = []; s.mismatch = false; break;
    default: return;
  }
  render();
  persist();
  if (action === 'answer') content.querySelector('[data-action="next"]')?.focus({preventScroll: true});
  else if (action === 'next') content.querySelector('[data-action="answer"]:enabled,[data-action="restart"]')?.focus({preventScroll: true});
  else [...content.querySelectorAll('button')].find(b =>
    b.dataset.action === action && b.dataset.value === value && !b.disabled)?.focus({preventScroll: true});
}

function keys(event) {
  if (/INPUT|SELECT|TEXTAREA/.test(event.target.tagName) || event.altKey || event.metaKey || event.ctrlKey) return;
  let selector;
  if (/^[1-4]$/.test(event.key)) selector = '[data-action="answer"][data-value="' + (Number(event.key) - 1) + '"]';
  const target = selector && content.querySelector(selector + ':enabled');
  if (target) {
    event.preventDefault();
    target.click();
  }
}

function change(event) {
  const el = event.target, key = el.dataset.setting;
  if (!key) return;
  if (key === 'music') state.settings[key] = Number(el.value);
  else state.settings[key] = el.value;
  persist();
}

function setup() {
  dialog = document.createElement('dialog');
  dialog.className = 'gc';
  dialog.setAttribute('aria-labelledby', 'gc-title');
  dialog.innerHTML = '<header class="gc-top"><div><small>NIHONGO AURORA</small><h2 id="gc-title" tabindex="-1"></h2></div>' +
    '<button type="button" class="gc-close" data-action="close" aria-label="Đóng Game Center">×</button>' +
    '<nav class="gc-nav" aria-label="Game Center">' +
      [['hub', 'Blast & Match'], ['records', 'Kết quả'], ['settings', 'Cài đặt']].map(([id, label]) => button('page', label, id)).join('') +
    '</nav></header><p class="gc-status" role="status"></p><div class="gc-content"></div>';
  document.body.append(dialog);
  content = dialog.querySelector('.gc-content');
  status = dialog.querySelector('.gc-status');
  dialog.addEventListener('click', event => {
    const b = event.target.closest('button[data-action]');
    if (b && !b.disabled) select(b);
  });
  dialog.addEventListener('keydown', keys);
  dialog.addEventListener('change', change);
  dialog.addEventListener('cancel', persist);
  dialog.addEventListener('close', () => {
    try {sessionStorage.removeItem(OPEN_KEY);} catch {}
    silence();
    opener?.focus();
  });
  window.addEventListener('pagehide', () => {
    if (dialog.open) persist();
  });
  window.addEventListener('storage', event => {
    if (event.key !== SAVE || !dialog.open) return;
    state = loadSave(localStorage);
    render();
  });
  document.addEventListener('visibilitychange', () => {
    if (!dialog.open) return;
    if (document.hidden) {
      persist();
      silence();
    }
  });
}

export async function openGameCenter() {
  styles ||= new Promise((resolve, reject) => {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = '/game-center/game.css?v=20261211-1';
    link.onload = resolve;
    link.onerror = () => {
      styles = undefined;
      link.remove();
      reject(Error('Game Center stylesheet could not load'));
    };
    document.head.append(link);
  });
  await styles;
  labLoad ||= fetch('/game-center/study-lab.json')
    .then(response => response.ok ? response.json() : undefined)
    .catch(() => undefined);
  const lab = await labLoad;
  study = createStudy(window, document, originalItems, lab);
  if (!lab) labLoad = undefined;
  if (!dialog) setup();
  if (dialog.open) return;
  state = loadSave(localStorage);
  if (!pages[state.active] && !games[state.active]) state.active = 'hub';
  opener = document.activeElement;
  notice(lab ? '' : 'Chưa tải được kho Study Lab. Có thể chơi với kho học chính.');
  dialog.showModal();
  try {sessionStorage.setItem(OPEN_KEY, '1');} catch {}
  render(true);
}

