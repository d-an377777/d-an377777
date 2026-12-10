const driveAudio = JSON.parse($('bjt-drive-audio').textContent);
let driveCollection = 0;
let driveTrackNumber = 1;

function driveAudioView() {
  window.speechSynthesis?.cancel();
  const collection = driveAudio[driveCollection];
  const track = collection.tracks.find(item => item.number === driveTrackNumber) || collection.tracks[0];
  driveTrackNumber = track.number;
  const trackIndex = collection.tracks.indexOf(track);
  const record = () => S.driveAudio?.[track.id] || {};
  const count = () => collection.tracks.filter(item => S.driveAudio?.[item.id]?.done).length;
  const folderLink = 'https://drive.google.com/drive/folders/' + collection.id;
  const trackLink = 'https://drive.google.com/file/d/' + track.id + '/view';
  const audioLink = 'https://drive.usercontent.google.com/download?id=' + track.id + '&export=download';
  $('bjtMain').innerHTML = `
    <h2>Nghe BJT · ${driveAudio.length} bộ audio</h2>
    <p class="muted">Chọn bộ và track theo số in trong sách. Dùng sách tương ứng khi làm bài có hình, bảng hoặc đáp án.</p>
    <div class="card">
      <div class="row space">
        <label>Bộ audio <select id="bjtDriveCollection">${driveAudio.map((item, index) =>
          `<option value="${index}" ${index === driveCollection ? 'selected' : ''}>${esc(item.name)}</option>`).join('')}</select></label>
        <label>Track <select id="bjtDriveTrack">${collection.tracks.map(item =>
          `<option value="${item.number}" ${item === track ? 'selected' : ''}>Track ${item.number}${S.driveAudio?.[item.id]?.done ? ' ✓' : ''}</option>`).join('')}</select></label>
      </div>
      <div class="row space">
        <button type="button" id="bjtDrivePrev" ${trackIndex === 0 ? 'disabled' : ''}>Track trước</button>
        <button type="button" id="bjtDriveNext" ${trackIndex === collection.tracks.length - 1 ? 'disabled' : ''}>Track sau</button>
        <a href="${folderLink}" target="_blank" rel="noopener noreferrer">Mở cả bộ trên Drive ↗</a>
      </div>
      <h3>${esc(collection.name)} · Track ${track.number}</h3>
      ${collection.description ? `<p class="muted">${esc(collection.description)}</p>` : ''}
      ${collection.publisher ? `<p><a href="${esc(collection.publisher)}" target="_blank" rel="noopener noreferrer">Mục lục và tài liệu từ nhà xuất bản ↗</a></p>` : ''}
      <audio id="bjtDrivePlayer" controls preload="none" src="${audioLink}" style="width:100%"></audio>
      <div class="row space">
        <label>Tốc độ <select id="bjtDriveRate" aria-label="Tốc độ phát">
          <option value=".75">0,75×</option><option value=".9">0,9×</option><option value="1" selected>1×</option><option value="1.15">1,15×</option>
        </select></label>
        <a href="${trackLink}" target="_blank" rel="noopener noreferrer">Mở track trên Drive ↗</a>
      </div>
      <div class="row space">
        <button type="button" id="bjtDriveA">Đặt điểm A</button>
        <button type="button" id="bjtDriveB">Đặt B và lặp</button>
        <button type="button" id="bjtDriveClear">Tắt lặp đoạn</button>
      </div>
      <p id="bjtDriveStatus" class="muted" role="status"></p>
    </div>
    <div class="card">
      <h3>Luyện với track này</h3>
      <ul>
        ${collection.practice ? collection.practice.map(task => `<li>${esc(task)}</li>`).join('') : `<li>Lượt 1, xác định người nói, tình huống và việc cần làm.</li>
        <li>Lượt 2, ghi lại thời hạn, điều kiện hoặc từ khóa làm căn cứ.</li>
        <li>Lượt 3, dùng điểm A–B để lặp đoạn khó, chép rồi đọc đuổi theo audio.</li>`}
      </ul>
      <label for="bjtDriveNotes">Bản chép và ghi chú của bạn</label>
      <textarea id="bjtDriveNotes" rows="4" maxlength="4000" style="width:100%">${esc(record().notes)}</textarea>
      <div class="row space">
        <button type="button" id="bjtDriveSave">Lưu ghi chú</button>
        <button type="button" id="bjtDriveDone" aria-pressed="${Boolean(record().done)}">${record().done ? 'Bỏ đánh dấu đã luyện' : 'Đánh dấu đã luyện'}</button>
        <span id="bjtDriveProgress" role="status">${count()}/${collection.tracks.length} track đã luyện</span>
      </div>
    </div>`;

  const player = $('bjtDrivePlayer');
  const status = $('bjtDriveStatus');
  const notes = $('bjtDriveNotes');
  const progress = $('bjtDriveProgress');
  const done = $('bjtDriveDone');
  let a = null;
  let b = null;

  function updateRecord(changes) {
    S.driveAudio ||= {};
    S.driveAudio[track.id] = {...record(), ...changes};
    save();
  }
  function saveNotes() {
    if (notes.value !== (record().notes || '')) updateRecord({notes: notes.value});
  }
  function switchTrack(number, focus) {
    saveNotes();
    player.pause();
    driveTrackNumber = number;
    driveAudioView();
    const target = $(focus);
    (target.disabled ? $('bjtDriveTrack') : target).focus();
  }
  $('bjtDriveCollection').onchange = event => {
    driveCollection = Number(event.target.value);
    switchTrack(1, 'bjtDriveCollection');
  };
  $('bjtDriveTrack').onchange = event => switchTrack(Number(event.target.value), 'bjtDriveTrack');
  $('bjtDrivePrev').onclick = () => switchTrack(collection.tracks[trackIndex - 1].number, 'bjtDrivePrev');
  $('bjtDriveNext').onclick = () => switchTrack(collection.tracks[trackIndex + 1].number, 'bjtDriveNext');
  player.onerror = () => { status.textContent = 'Chưa phát được tại đây. Bạn có thể mở track trực tiếp trên Drive.'; };
  $('bjtDriveRate').onchange = event => { player.playbackRate = Number(event.target.value); };
  $('bjtDriveA').onclick = () => {
    a = player.currentTime;
    b = null;
    status.textContent = 'Điểm A ở ' + a.toFixed(1) + ' giây.';
  };
  $('bjtDriveB').onclick = () => {
    if (a === null || player.currentTime <= a + .5) {
      status.textContent = 'Đặt A trước, rồi chọn B cách A ít nhất nửa giây.';
      return;
    }
    b = player.currentTime;
    player.currentTime = a;
    status.textContent = 'Đang lặp từ ' + a.toFixed(1) + ' đến ' + b.toFixed(1) + ' giây.';
  };
  const repeat = () => { if (b !== null && player.currentTime >= b) player.currentTime = a; };
  player.ontimeupdate = repeat;
  player.onended = () => {
    if (b === null) return;
    player.currentTime = a;
    player.play().catch(() => {});
  };
  $('bjtDriveClear').onclick = () => {
    a = b = null;
    status.textContent = 'Đã tắt lặp đoạn.';
  };
  notes.onchange = saveNotes;
  $('bjtDriveSave').onclick = () => {
    saveNotes();
    toast('Đã lưu ghi chú.');
  };
  done.onclick = () => {
    const completed = !record().done;
    updateRecord({done: completed, notes: notes.value});
    done.setAttribute('aria-pressed', String(completed));
    done.textContent = completed ? 'Bỏ đánh dấu đã luyện' : 'Đánh dấu đã luyện';
    $('bjtDriveTrack').selectedOptions[0].textContent = 'Track ' + track.number + (completed ? ' ✓' : '');
    progress.textContent = count() + '/' + collection.tracks.length + ' track đã luyện';
  };
}
