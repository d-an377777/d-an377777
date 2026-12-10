import {SAVE, games, level, loadSave, outfits, quests, shop} from './engine.mjs';
import {createStudy, skillNames} from './study.mjs';
import {originalItems} from './stories.mjs';
import {cityView, travel} from './world.mjs';
import {
  activityView, advance, answer, clockLimit, clueAction, createSession, currentQuestion, farmAction, selectionView, turnCard,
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
};
const achievements = [
  ['Người đi dạo', 'Ghé 6 địa điểm', s => Object.keys(s.visits).length >= 6],
  ['Không lỡ nhịp', 'Combo 5 ở bất kỳ game nào', s => Object.values(s.records).some(r => r.combo >= 5)],
  ['Người giữ phố', 'Thắng một boss', s => s.completions.battle >= 3],
  ['Thu hoạch đầu mùa', 'Thu hoạch một cây', s => s.harvests > 0],
  ['Hồ sơ đã đóng', 'Giải một vụ án', s => s.completions.detective > 0],
];
let dialog, state, study, content, status, opener, timer, lastTick, lastWrite;
let sounds, nextBeat = 0, previousBeat = 0, musicOn = false, beatStep = 0, speaking = false, utterance;
let styles;
let labLoad;

const OPEN_KEY = 'aurora_game_open';
const ctx = {get state() {return state;}, get study() {return study;}, button, esc, speak, inBeat};

function persist() {
  if (window.AURORA_IMPORTING) return;
  try {
    localStorage.setItem(SAVE, JSON.stringify(state));
    lastWrite = performance.now();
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
    const action = button('game', current && !current.done ? 'Tiếp tục' : 'Mở', id, id === 'life' ? 'primary' : '');
    return '<article class="gc-game"><span class="gc-kanji" aria-hidden="true">' + icon + '</span><div><small>' + location +
      '</small><h3>' + title + '</h3><p>' + detail + '</p>' + action + '</div></article>';
  }).join('');
  return '<div class="gc-game-grid">' + gameCards + '</div>';
}

function profileView() {
  const selected = state.outfit;
  const outfitRows = Object.entries(outfits).map(([id, [name, price]]) => {
    const owned = state.owned.includes(id);
    return '<div class="gc-item"><span class="gc-player ' + id + '" aria-hidden="true"></span><strong>' + name +
      '</strong>' + button(owned ? 'outfit' : 'buy', id === selected ? 'Đang mặc' : owned ? 'Đổi trang phục' : price + ' xu',
        id, '', id === selected || !owned && state.coins < price) + '</div>';
  }).join('');
  const gear = Object.entries(shop).filter(([id]) => state.owned.includes(id)).map(([id, [name]]) =>
    '<div class="gc-item"><strong>' + name + '</strong>' + (['blade', 'charm'].includes(id)
      ? button('equip', state.equipped.includes(id) ? 'Tháo' : 'Trang bị', id) : '<small>Đang sử dụng</small>') + '</div>').join('');
  return '<div class="gc-columns"><section class="gc-panel"><h3>Ngoại hình</h3>' + outfitRows +
    '</section><section class="gc-panel"><h3>Túi đồ</h3>' + (gear || '<p>Vật phẩm mua trong cửa hàng sẽ xuất hiện ở đây.</p>') +
    '</section><section class="gc-panel"><h3>Thành tựu</h3><ul>' + achievements.map(([title, detail, earned]) =>
      '<li><b>' + (earned(state) ? '✓ ' : '') + title + '</b> · ' + detail + '</li>').join('') + '</ul></section></div>';
}

function shopView() {
  return '<div class="gc-columns">' + Object.entries(shop).map(([id, [name, price, detail]]) => {
    const owned = state.owned.includes(id);
    return '<article class="gc-panel"><h3>' + name + '</h3><p>' + detail + '</p>' +
      button('buy', owned ? 'Đã có' : 'Mua · ' + price + ' xu', id, 'primary', owned || state.coins < price) + '</article>';
  }).join('') + '</div>';
}

function questView() {
  return '<div class="gc-columns">' + Object.entries(quests).map(([id, [title, description, , target, reward]], i) => {
    const progress = state.quests[id];
    return '<article class="gc-panel"><small>' + (i < 2 ? 'Nhiệm vụ chính' : 'Nhiệm vụ phụ') + '</small><h3>' +
      title + '</h3><p>' + description + '</p><p>' + reward +
      ' xu · ' + (progress === 'done' ? '✓ Đã hoàn thành' : (Number(progress) || 0) + '/' + target) + '</p>' +
      (progress == null ? '<small>Gặp người giao việc tại địa điểm tương ứng trên bản đồ.</small>' : '') + '</article>';
  }).join('') + '</div>';
}

function recordsView() {
  return '<div class="gc-columns"><article class="gc-panel"><h3>Kỹ năng</h3><div class="gc-stats">' +
    Object.entries(skillNames).map(([key, title]) => {
      const stat = state.skills[key] || {correct: 0, total: 0};
      return '<p><b>' + title + '</b><span>' + (Number(stat.correct) || 0) + '/' + (Number(stat.total) || 0) + '</span></p>';
    }).join('') + '</div></article><article class="gc-panel"><h3>Kỷ lục cá nhân</h3><div class="gc-stats">' +
    Object.entries(games).filter(([id]) => id !== 'life').map(([id, [title]]) => {
      const record = state.records[id] || {};
      return '<p><b>' + title + '</b><span>' + (Number(record.score) || 0) + ' điểm · combo ' + (Number(record.combo) || 0) + '</span></p>';
    }).join('') + '</div></article></div>';
}

function settingsView() {
  const labels = {track: 'Kho học', jlpt: 'Cấp JLPT', bjt: 'Mức luyện BJT', scope: 'Phạm vi'};
  const selects = Object.entries(settings).map(([key, values]) =>
    '<label>' + labels[key] + '<select data-setting="' + key + '">' + Object.entries(values).map(([id, name]) =>
      '<option value="' + id + '"' + (state.settings[key] === id ? ' selected' : '') + '>' + name +
      '</option>').join('') + '</select></label>').join('');
  return '<article class="gc-panel gc-settings">' + selects +
    '<p>Mức BJT dùng để chọn độ khó luyện gần đúng từ kho hiện có.</p>' +
    '<label>Giọng đọc <input type="range" data-setting="voice" min="0" max="1" step=".05" value="' + esc(state.settings.voice) + '"></label>' +
    '<label>Nhạc và hiệu ứng <input type="range" data-setting="music" min="0" max="1" step=".05" value="' + esc(state.settings.music) + '"></label>' +
    '<p>Bộ lọc kho học áp dụng từ lượt tiếp theo. Hội thoại và vụ án sử dụng kịch bản riêng.</p></article>';
}

const pages = {
  hub: ['Game Center', hubView], life: ['Japan Life RPG', () => cityView(ctx)], profile: ['Nhân vật', profileView],
  shop: ['Cửa hàng', shopView], quests: ['Nhiệm vụ', questView], records: ['Thống kê', recordsView], settings: ['Cài đặt', settingsView],
};

function render(focus = false) {
  const active = state.active;
  const model = pages[active];
  const s = session();
  const title = model?.[0] || games[active]?.[0] || 'Hội thoại trong phố';
  dialog.querySelector('#gc-title').textContent = title;
  dialog.querySelector('.gc-profile').innerHTML = '<b>Cấp ' + level(state) + '</b><progress aria-label="Kinh nghiệm đến cấp tiếp theo" max="100" value="' +
    state.xp % 100 + '"></progress><b>' + state.coins + ' xu</b>';
  for (const tab of dialog.querySelectorAll('.gc-nav button')) {
    tab.setAttribute('aria-current', String(tab.dataset.value === active));
  }
  content.innerHTML = (active === 'hub' ? '<div class="gc-hero"><div class="gc-sun" aria-hidden="true"></div><div class="gc-roofs" aria-hidden="true"></div><div class="gc-hero-copy"><span lang="ja">オーロラの街</span><h3>Thành phố Aurora</h3><p>Mỗi con phố là một cách luyện tiếng Nhật.</p>' + button('page', 'Vào thành phố →', 'life', 'primary') + '</div></div>' : '') +
    (model ? model[1]() : ((active === 'errand' ? button('page', '← Về bản đồ', 'life') : button('page', '← Game Center', 'hub')) +
      (s && !s.done && active !== 'farm' && active !== 'errand' ? button('restart', 'Chơi lại', active, 'gc-reset') : '') +
      (s ? activityView(ctx, s) : selectionView(ctx, active))));
  lastTick = performance.now();
  updateClock(s, 0);
  if (focus) {
    dialog.scrollTop = 0;
    dialog.querySelector('#gc-title').focus({preventScroll: true});
  }
}

function stopVoice() {
  const active = utterance;
  utterance = null;
  speaking = false;
  if (active) window.speechSynthesis?.cancel();
}

function speak(sentence) {
  if (!sentence) return;
  if (!window.speechSynthesis || !window.SpeechSynthesisUtterance) {
    notice('Trình duyệt chưa hỗ trợ giọng đọc tiếng Nhật.');
    return;
  }
  if (Number(state.settings.voice) <= 0) {
    notice('Âm lượng giọng đọc đang tắt. Chỉnh trong Cài đặt.');
    return;
  }
  const voices = speechSynthesis.getVoices();
  const japanese = voices.find(v => /^ja(?:-|$)/i.test(v.lang) && v.localService) || voices.find(v => /^ja(?:-|$)/i.test(v.lang));
  if (voices.length && !japanese) {
    notice('Thiết bị chưa có giọng tiếng Nhật. Hãy thêm giọng Nhật trong cài đặt thiết bị.');
    return;
  }
  speechSynthesis.cancel();
  const line = new SpeechSynthesisUtterance(sentence);
  line.lang = 'ja-JP';
  if (japanese) line.voice = japanese;
  line.rate = .88;
  line.volume = Number(state.settings.voice);
  utterance = line;
  speaking = true;
  line.onend = line.onerror = event => {
    if (utterance !== line) return;
    const failed = event.type === 'error' && !['interrupted', 'canceled'].includes(event.error);
    speaking = false;
    utterance = null;
    if (failed) notice('Không phát được giọng Nhật trên thiết bị này.');
  };
  speechSynthesis.speak(line);
}

function audioContext() {
  const Audio = window.AudioContext || window.webkitAudioContext;
  if (Audio) sounds ||= new Audio();
  return sounds;
}

function toggleBeat() {
  if (musicOn) {
    musicOn = false;
    notice('Đã tắt nhạc nhịp.');
    return;
  }
  try {
    if (!audioContext()) return notice('Trình duyệt chưa hỗ trợ âm thanh nhịp.');
    sounds.resume().catch(() => {
      musicOn = false;
      notice('Chạm lại để bật nhạc nhịp.');
    });
    musicOn = true;
    nextBeat = performance.now();
    beatStep = 0;
    notice('Đã bật nhạc nhịp.');
  } catch {
    notice('Chưa bật được âm thanh nhịp.');
  }
}

function beat(now) {
  if (!musicOn || state.active !== 'rhythm' || now < nextBeat) return;
  previousBeat = now;
  nextBeat = now + 500;
  const node = content.querySelector('[data-beat]');
  node?.animate?.([{transform: 'scale(1.32)'}, {transform: 'scale(1)'}], {duration: 280});
  if (!speaking) tone([330, 392, 440, 392, 294, 349, 392, 349][beatStep++ % 8], .25);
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
  if (ok === undefined || speaking || Number(state.settings.music) <= 0) return;
  try {
    audioContext()?.resume().then(() => tone(ok ? 659 : 196, .13)).catch(() => {});
  } catch {}
}

function inBeat() {
  return musicOn && Math.min(performance.now() - previousBeat, nextBeat - performance.now()) < 140;
}

function silence() {
  musicOn = false;
  sounds?.suspend().catch(() => {});
  stopVoice();
}

function updateClock(s, delta) {
  if (!s || s.revealed || s.done || s.id === 'run' && s.practice) return;
  const limit = clockLimit(s);
  if (!limit) return;
  s.remaining = Math.max(0, (s.remaining ?? limit) - delta);
  const clock = content.querySelector('[data-clock]');
  if (clock) clock.value = s.remaining / limit * 100;
  const falling = content.querySelector('[data-falling]');
  if (falling) {
    const distance = (5 - s.stack[s.column]) / 6 * (1 - s.remaining / limit);
    falling.style.top = distance * 100 + '%';
  }
  if (s.remaining === 0) {
    answer(ctx, s, -1);
    render();
    persist();
  }
}

function tick() {
  const now = performance.now();
  if (!dialog.open || document.hidden) return;
  const elapsed = Math.min(500, now - lastTick);
  lastTick = now;
  const s = session();
  updateClock(s, elapsed);
  if (s && !s.revealed && !s.done && clockLimit(s) && !s.practice && now - lastWrite > 900) persist();
  beat(now);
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

function purchase(id) {
  const item = shop[id] || outfits[id];
  if (!item || state.owned.includes(id) || item[1] > state.coins) return;
  state.coins -= item[1];
  state.owned.push(id);
  if (outfits[id]) state.outfit = id;
  if (['blade', 'charm'].includes(id)) state.equipped.push(id);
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
    if (value === 'farm' && !state.sessions.farm) return start(value);
    return page(value);
  }
  if (action === 'start') return start(state.active, value);
  if (action === 'errand') return start('errand', value);
  if (action === 'restart') {
    if (s && !s.done && !window.confirm('Bắt đầu lượt mới và bỏ lượt đang chơi?')) return;
    delete state.sessions[value];
    silence();
    render(true);
    persist();
    return;
  }
  if (action === 'npc') return speak(value);
  if (action === 'voice') return speak(currentQuestion(ctx, s)?.audio);
  if (action === 'beat') return toggleBeat();
  switch (action) {
    case 'tile':
    case 'step': {
      let [x, y] = value.split(',').map(Number);
      if (action === 'step') {
        x += state.city.x;
        y += state.city.y;
      }
      notice(travel(state, x, y));
      break;
    }
    case 'quest':
      if (quests[value] && state.quests[value] == null) state.quests[value] = 0;
      break;
    case 'buy': purchase(value); break;
    case 'outfit':
      if (state.owned.includes(value) && outfits[value]) state.outfit = value;
      break;
    case 'equip':
      if (['blade', 'charm'].includes(value) && state.owned.includes(value)) {
        state.equipped = state.equipped.includes(value) ? state.equipped.filter(id => id !== value) : [...state.equipped, value];
      }
      break;
    case 'move': s.move = value; break;
    case 'answer':
      playFeedback(answer(ctx, s, Number(value)));
      stopVoice();
      break;
    case 'next':
      advance(ctx, s);
      break;
    case 'column': s.column = Math.max(0, Math.min(4, s.column + Number(value))); break;
    case 'card': turnCard(ctx, s, Number(value)); break;
    case 'flip': s.opened = []; break;
    case 'farm': notice(farmAction(ctx, s, value)); break;
    case 'clue':
    case 'transcript': clueAction(ctx, s, Number(value), action === 'transcript'); break;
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
  if (state.active === 'life') {
    const steps = {ArrowUp: '0,-1', ArrowDown: '0,1', ArrowLeft: '-1,0', ArrowRight: '1,0'};
    if (steps[event.key]) selector = '[data-action="step"][data-value="' + steps[event.key] + '"]';
  }
  if (state.active === 'tetris' && ['ArrowLeft', 'ArrowRight'].includes(event.key)) {
    selector = '[data-action="column"][data-value="' + (event.key === 'ArrowLeft' ? -1 : 1) + '"]';
  }
  const target = selector && content.querySelector(selector + ':enabled');
  if (target) {
    event.preventDefault();
    target.click();
  }
}

function change(event) {
  const el = event.target, key = el.dataset.setting;
  if (!key) return;
  if (key === 'practice') state.settings[key] = el.checked;
  else if (key === 'voice' || key === 'music') state.settings[key] = Number(el.value);
  else state.settings[key] = el.value;
  persist();
}

function setup() {
  dialog = document.createElement('dialog');
  dialog.className = 'gc';
  dialog.setAttribute('aria-labelledby', 'gc-title');
  dialog.innerHTML = '<header class="gc-top"><div><small>NIHONGO AURORA</small><h2 id="gc-title" tabindex="-1"></h2></div>' +
    '<button type="button" class="gc-close" data-action="close" aria-label="Đóng Game Center">×</button>' +
    '<div class="gc-profile"></div><nav class="gc-nav" aria-label="Game Center">' +
    [['hub', 'Trò chơi'], ['life', 'Thành phố'], ['profile', 'Nhân vật'], ['quests', 'Nhiệm vụ'], ['shop', 'Cửa hàng'],
      ['records', 'Thống kê'], ['settings', 'Cài đặt']].map(([id, label]) => button('page', label, id)).join('') +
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
    clearInterval(timer);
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
    } else {
      lastTick = performance.now();
    }
  });
}

export async function openGameCenter() {
  styles ||= new Promise((resolve, reject) => {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = '/game-center/game.css';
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
  if (!pages[state.active] && !games[state.active] && state.active !== 'errand') state.active = 'hub';
  opener = document.activeElement;
  notice(lab ? '' : 'Chưa tải được kho Study Lab. Có thể chơi với kho học chính.');
  dialog.showModal();
  try {sessionStorage.setItem(OPEN_KEY, '1');} catch {}
  render(true);
  timer = setInterval(tick, 80);
}
