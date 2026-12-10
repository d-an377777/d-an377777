import {games, level, quests} from './engine.mjs';

const landmarks = [
  {x: 0, y: 0, name: 'Nhà riêng', jp: '自宅', icon: '家', paint: 'rose', npc: '春 · Haru', line: 'おかえりなさい。庭を見てきたら？', vi: 'Về rồi à? Ra xem vườn nhé.', games: ['farm'], quest: 'garden'},
  {x: 2, y: 0, name: 'Công ty', jp: '会社', icon: '社', paint: 'violet', npc: '森課長 · Trưởng phòng Mori', line: '図面の版を確認してから、先方に送ってください。', vi: 'Hãy kiểm tra phiên bản bản vẽ rồi gửi cho đối tác.', games: ['office'], quest: 'shift'},
  {x: 4, y: 0, name: 'Nhà ga', jp: '駅', icon: '駅', paint: 'blue', npc: '駅員 · Nhân viên nhà ga', line: 'お急ぎの方は、向かい側のホームへどうぞ。', vi: 'Quý khách đang vội xin mời sang sân ga đối diện.', games: ['run'], quest: 'first'},
  {x: 0, y: 2, name: 'Combini', jp: 'コンビニ', icon: '店', paint: 'green', npc: '店員 · Nhân viên', line: '袋はご利用ですか。', vi: 'Quý khách có cần túi không?', vendor: true},
  {x: 2, y: 2, name: 'Đấu trường', jp: '闘技場', icon: '剣', paint: 'rose', npc: '蓮 · Ren', line: '準備ができたら、腕試しをしよう。', vi: 'Chuẩn bị xong thì vào thử sức nhé.', games: ['battle'], quest: 'arena'},
  {x: 4, y: 2, name: 'Nhà hàng', jp: '食堂', icon: '食', paint: 'amber', npc: '店主 · Chủ quán', line: '本日の定食は、焼き魚と味噌汁です。', vi: 'Suất cơm hôm nay có cá nướng và súp miso.', task: 'meal'},
  {x: 0, y: 4, name: 'Ngân hàng', jp: '銀行', icon: '銀', paint: 'blue', npc: '窓口係 · Giao dịch viên', line: '本人確認書類をお持ちですか。', vi: 'Bạn có mang giấy tờ xác minh danh tính không?', task: 'bank', unlock: 2},
  {x: 2, y: 4, name: 'Bệnh viện', jp: '病院', icon: '院', paint: 'green', npc: '受付 · Tiếp tân', line: '初診の方は、こちらの用紙にご記入ください。', vi: 'Nếu khám lần đầu, vui lòng điền vào mẫu này.', task: 'clinic', unlock: 2},
  {x: 4, y: 4, name: 'Công viên', jp: '公園', icon: '森', paint: 'green', npc: '佐藤さん · Bà Satō', line: 'この先に小さな池がありますよ。', vi: 'Đi tiếp phía này có một cái ao nhỏ đấy.', task: 'park'},
  {x: 0, y: 6, name: 'Khu mua sắm', jp: '商店街', icon: '商', paint: 'amber', npc: '鈴木さん · Anh Suzuki', line: 'この先の店では、庭の道具も売っています。', vi: 'Cửa hàng phía trước có bán cả dụng cụ làm vườn.', vendor: true, unlock: 3},
  {x: 2, y: 6, name: 'Khu giải trí', jp: '遊技場', icon: '遊', paint: 'violet', npc: '真央 · Mao', line: '自己ベストに挑戦してみない？', vi: 'Thử phá kỷ lục của mình xem?', games: ['tetris', 'rhythm', 'memory'], unlock: 2},
  {x: 4, y: 6, name: 'Văn phòng điều tra', jp: '探偵事務所', icon: '探', paint: 'blue', npc: '伊藤 · Itō', line: '思い込みより、記録を見てください。', vi: 'Hãy xem hồ sơ trước khi đưa ra giả định.', games: ['detective'], quest: 'patrol', unlock: 3},
];

export const errands = {
  meal: ['Gọi suất cơm', 'Khách không ăn được cá và muốn hỏi xem có món thay thế hay không.', ['魚の代わりに選べるものはありますか。', '魚をもう一皿お願いします。', '先にお会計をお願いします。'], '魚の代わりに đặt câu hỏi về món có thể thay cho cá.'],
  bank: ['Làm lại sổ', 'Bạn để quên sổ ngân hàng ở nhà và muốn hỏi có thể làm thủ tục ngay không.', ['通帳がなくても手続きできますか。', '忘れ物を届けに参りました。', '口座を解約しました。'], 'なくても hỏi liệu có làm thủ tục được dù thiếu sổ hay không.'],
  clinic: ['Hỏi ở quầy tiếp tân', 'Bạn đến khám lần đầu và chưa nhận được mẫu điền.', ['初めてなのですが、どの用紙に書けばいいですか。', '診察はもう終わりました。', '予約を全部取り消してください。'], 'どの用紙に書けばいいですか hỏi cần điền vào mẫu nào.'],
  park: ['Tìm đường ra ga', 'Bà Satō sắp về. Bạn muốn hỏi đi bộ từ công viên đến ga mất bao lâu.', ['ここから駅まで歩いて何分くらいですか。', '次の電車は何時に来ますか。', '駅から歩いて来ました。'], 'ここから駅まで và 何分くらい hỏi quãng thời gian đi bộ đúng hướng.'],
};

const cell = (x, y) => landmarks.find(l => l.x === x && l.y === y);
const locked = (place, state) => place?.unlock > level(state);

export function travel(state, x, y) {
  if (![x, y].every(Number.isInteger) || x < 0 || x > 4 || y < 0 || y > 6) return;
  const place = cell(x, y);
  if (locked(place, state)) return 'Mở khi lên cấp ' + place.unlock + '.';
  state.city = {x, y};
  if (place) state.visits[place.jp] = true;
  return '';
}

export function cityView(ctx) {
  const {state, button, esc} = ctx;
  const {x, y} = state.city;
  const place = cell(x, y);
  const tiles = Array.from({length: 35}, (_, i) => {
    const cx = i % 5, cy = Math.floor(i / 5), tile = cell(cx, cy);
    const current = x === cx && y === cy;
    return '<button type="button" data-action="tile" data-value="' + cx + ',' + cy + '" class="gc-tile ' +
      (tile?.paint || (cy % 2 ? 'road' : 'trees')) + '" aria-label="' + (tile?.name || 'Đường phố') +
      (locked(tile, state) ? ', cấp ' + tile.unlock : '') + '" aria-current="' + current + '">' +
      (tile ? '<strong lang="ja">' + tile.icon + '</strong><small>' + tile.name + '</small>' : '<span aria-hidden="true">' + (cy % 2 ? '·' : '♣') + '</span>') +
      (current ? '<span class="gc-player ' + esc(state.outfit) + '" aria-hidden="true"></span>' : '') +
      (locked(tile, state) ? '<em>Lv ' + tile.unlock + '</em>' : '') + '</button>';
  }).join('');
  let interaction = '<p>Chọn địa điểm trên bản đồ hoặc đi bằng các phím mũi tên.</p>';
  if (place) {
    const quest = quests[place.quest];
    interaction = '<h3>' + place.name + ' <small lang="ja">' + place.jp + '</small></h3><b>' + place.npc +
      '</b><p lang="ja">' + place.line + '</p><p>' + place.vi + '</p><div class="gc-actions">' +
      button('npc', '🔊 Nghe', place.line) +
      (place.games || []).map(id => button('game', games[id][0], id, 'primary')).join('') +
      (place.vendor ? button('page', 'Xem cửa hàng', 'shop') : '') +
      (quest ? typeof state.quests[place.quest] === 'undefined' ? button('quest', 'Nhận · ' + quest[0], place.quest) :
        '<span>' + (state.quests[place.quest] === 'done' ? '✓ Đã hoàn thành' : quest[1]) + '</span>' : '') +
      (place.task ? button('errand', state.quests[place.task] === 'done' ? 'Luyện lại hội thoại' : 'Trò chuyện', place.task) : '') +
      '</div>';
  }
  return '<div class="gc-city"><div><div class="gc-map" aria-label="Bản đồ thành phố">' + tiles +
    '</div><div class="gc-dpad" aria-label="Điều khiển di chuyển">' +
    [['←', '-1,0'], ['↑', '0,-1'], ['↓', '0,1'], ['→', '1,0']].map(([label, value]) => button('step', label, value)).join('') +
    '</div></div><article class="gc-panel">' + interaction + '</article></div>';
}
