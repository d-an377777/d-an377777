const question = (id, prompt, options, reasons, detail = {}) => ({
  id, uid: 'town:' + id, origin: 'town', text: prompt, options, answer: 0,
  kind: 'office', level: 'BJT', note: reasons[0], reasons, ...detail,
});

const office = [
  {
    id: 'cad', title: 'Bản vẽ trước giờ gia công', role: 'CAD · Sản xuất',
    nodes: {
      start: question('cad-a', 'Bạn phát hiện bản vẽ gửi xuống xưởng là Rev.B. Rev.C đã được duyệt và thay đổi đường kính lỗ. Nói gì trước với trưởng ca?',
        ['恐れ入りますが、加工をいったん止めていただけますか。図面の版を確認します。', '新しい図面もあるので、どちらかで進めてください。', '加工が終わったら、図面の違いをお伝えします。'],
        ['Xin tạm dừng rồi xác minh phiên bản giúp tránh gia công sai và cho trưởng ca một hành động cụ thể.', 'Để xưởng tự chọn khi phiên bản đang mâu thuẫn khiến mẻ sản xuất có thể sai.', 'Báo sau khi gia công sẽ không giúp ngăn sai sót của mẻ hiện tại.'],
        {next: ['release', 'recover', 'recover']}),
      release: question('cad-b', 'Trưởng ca đã dừng máy. Viết email gửi bản Rev.C và hướng dẫn xử lý bản cũ.',
        ['最新版のRev.Cを添付いたします。お手数ですが、Rev.Bは破棄してください。', '添付しました。前のも必要なら使ってください。', '前の図面は廃棄されたと思いますので、ご確認は不要です。'],
        ['Nêu rõ bản đính kèm và cách xử lý bản cũ. お手数ですが làm dịu yêu cầu.', 'Dùng lại bản cũ có thể tạo hai chuẩn gia công song song.', 'Suy đoán bản cũ đã hủy bỏ và bỏ xác nhận gây rủi ro tái sử dụng.'],
        {next: ['report', 'recover', 'recover']}),
      recover: question('cad-c', 'Xưởng hỏi một chi tiết đã cắt theo Rev.B có dùng được không. Bạn chưa đo lại.',
        ['現物を確認しますので、結果が出るまでその部品は分けて保管してください。', 'たぶん使えますから、そのまま次の工程へ進めてください。', '確認せずに廃棄してください。'],
        ['Cách ly chi tiết và kiểm tra thực tế trước khi quyết định dùng hay bỏ.', '“Có lẽ dùng được” không phải căn cứ để chuyển công đoạn.', 'Yêu cầu loại bỏ trước khi đánh giá có thể gây lãng phí và bỏ qua quy trình.'],
        {next: ['report', 'report', 'report']}),
      report: question('cad-d', 'Trong cuộc họp 15 giờ, quản lý hỏi mức ảnh hưởng. Đã xác nhận hai chi tiết, kiểm tra phần còn lại trước 16 giờ.',
        ['現時点で対象は2点です。残りは16時までに確認し、改めてご報告します。', '全部確認できました。影響はありません。', '何点かありますが、報告の時刻は決めていません。'],
        ['Nêu phần đã biết và thời điểm cập nhật. ご報告します là cách hạ mình phù hợp.', 'Không được kết luận toàn bộ đã an toàn khi chưa kiểm xong.', 'Thiếu cả số liệu đã biết và thời điểm xử lý tiếp.']),
    },
  },
  {
    id: 'customer', title: 'Cuộc gọi về lô hàng lỗi', role: 'Điện thoại · Khiếu nại · Thương lượng',
    nodes: {
      start: question('client-a', 'Khách gọi báo nhận ba chi tiết sai quy cách. Bạn chưa rõ mã lô.',
        ['ご迷惑をおかけし、申し訳ございません。ロット番号をお伺いしてもよろしいでしょうか。', 'それは製造部の責任です。そちらに直接電話してください。', '原因は分かりませんが、御社の保管方法に問題があると思います。'],
        ['Ghi nhận bất tiện và hỏi mã lô lịch sự để kiểm tra.', 'Chuyển trách nhiệm trước khi hỗ trợ khách làm gián đoạn xử lý.', 'Chưa có dữ kiện để quy trách nhiệm cho khách.'],
        {next: ['promise', 'recover', 'recover'], kind: 'keigo'}),
      recover: question('client-b', 'Khách bực vì bị chuyển máy nhiều lần. Bạn cần giữ đầu mối trao đổi.',
        ['私が窓口となり、確認のうえ本日中に折り返しいたします。', '別の部署に聞いてください。私には関係ありません。', '確認はできませんので、明日また電話してください。'],
        ['Xác nhận mình là đầu mối và đưa thời điểm gọi lại cụ thể.', 'Từ chối trách nhiệm giao tiếp làm khách phải trình bày lại.', 'Đẩy việc gọi lại cho khách và không cam kết kiểm tra.'],
        {next: ['promise', 'promise', 'promise'], kind: 'keigo'}),
      promise: question('client-c', 'Khách muốn nhận đủ vào sáng mai. Kho xác nhận có thể gửi ba chi tiết vào chiều mai.',
        ['明日の午前中は難しいのですが、午後の発送でしたら可能です。代替案としていかがでしょうか。', '午前中に届くと思います。確認はしません。', '無理です。以上です。'],
        ['Giải thích giới hạn và phân biệt rõ gửi chiều với giao đến tay.', 'Hứa giao sáng khi chưa có căn cứ sẽ tạo kỳ vọng sai.', 'Từ chối cụt lủn, bỏ qua phương án thực hiện được.'],
        {kind: 'keigo'}),
    },
  },
  {
    id: 'leave', title: 'Xin nghỉ trước buổi họp', role: 'Xin nghỉ · Bàn giao',
    nodes: {
      start: question('leave-a', 'Bạn cần xin nghỉ thứ Sáu tới. Thứ Sáu có cuộc họp do bạn chuẩn bị tài liệu.',
        ['来週の金曜日に休暇をいただきたいのですが、よろしいでしょうか。資料は木曜日までに共有します。', '金曜は来ません。会議の資料はそのうち送ります。', '金曜日に休ませてあげます。資料もいりません。'],
        ['Xin phép trước và báo kế hoạch bàn giao tài liệu với mốc rõ ràng.', 'Tự thông báo nghỉ và bỏ mốc bàn giao khiến nhóm khó sắp xếp.', '休ませてあげます có nghĩa là cho người khác nghỉ, sai vai giao tiếp.'],
        {next: ['handover', 'handover', 'handover'], kind: 'keigo'}),
      handover: question('leave-b', 'Đồng nghiệp nhận trình bày thay nhưng chưa nhận đường dẫn bản chốt.',
        ['ありがとうございます。確定版のリンクをお送りします。不明点があれば、木曜日までにご連絡ください。', '共有フォルダにあるものならどれでもいいです。', '資料は金曜日以降に送ります。'],
        ['Cảm ơn, chỉ rõ bản chốt và thời hạn trao đổi trước khi nghỉ.', 'Có thể chọn nhầm bản nháp trong thư mục dùng chung.', 'Đến sau ngày họp mới gửi thì tài liệu không còn phục vụ buổi họp.']),
    },
  },
];

const detective = [{
  id: 'shop', title: 'Bưu kiện biến mất ở phố mua sắm',
  clues: [
    ['Email giao nhận', '10:10に商店街の受付へ荷物を届けました。受取人の欄には「青木」と記入されています。'],
    ['Tin nhắn của Aoki', '私は午前中ずっと駅前店にいました。受付にいたのは、代わりに入った青木遥です。'],
    ['Lời khai của Haruka', '濡れないように、荷物を受付の下から二階の資料室へ移しました。メモを書くのを忘れました。', true],
  ],
  questions: [
    question('case-shop-a', 'Bưu kiện đang ở đâu?', ['二階の資料室', '駅前店', '受付の下'], ['Haruka nói đã chuyển kiện hàng lên phòng tài liệu tầng hai để tránh ướt.'], {kind: 'reading'}),
    question('case-shop-b', 'Vì sao tên “Aoki” ở sổ khiến mọi người hiểu nhầm?', ['同じ名字の別の人が担当していたから', '配達員が受取人の名前を空欄にしたから', '駅前店で荷物を受け取ったから'],
      ['Aoki ở cửa hàng trước ga, còn Aoki Haruka thay ca quầy lễ tân. Hai người cùng họ.'], {kind: 'reading'}),
  ],
}, {
  id: 'print', title: 'Lệnh in bị ghi đè',
  clues: [
    ['Nhật ký máy in', '13:00 A3図面・通常／13:02 A4見積書・優先／13:04 A3図面・用紙切れ'],
    ['Quy định của quầy in', '優先ジョブは、印刷が始まっていない通常ジョブより先に処理されます。'],
    ['Cuộc gọi nội bộ', '見積書は出ましたが、A3の給紙トレイが空です。紙を補充すれば、図面は続きから出ます。', true],
  ],
  questions: [
    question('case-print-a', 'Điều gì xảy ra với bản vẽ?', ['A3用紙がなく、印刷が止まった。', '見積書に上書きされて消えた。', 'A4で印刷が完了した。'],
      ['Nhật ký ghi 用紙切れ lúc 13:04, và cuộc gọi xác nhận khay A3 hết giấy.'], {kind: 'reading'}),
    question('case-print-b', 'Vì sao bản báo giá ra trước?', ['優先ジョブだったから。', '図面より先に登録したから。', 'A3の図面を取り消したから。'],
      ['Bản báo giá vào hàng đợi sau nhưng được đánh dấu 優先. Quy định cho phép xử lý trước.'], {kind: 'reading'}),
  ],
}, {
  id: 'key', title: 'Chìa khóa phòng cộng đồng',
  clues: [
    ['Sổ bàn giao', '鍵は通常、管理室で受け取ります。管理室が閉まっている場合は、北口の警備室へ。'],
    ['Mail đổi ca', '本日の管理室は16時までです。北口の警備室は18時まで開いています。'],
    ['Tin nhắn thoại', 'いまは午後五時です。南口に着きましたが、こちらでは鍵を預かっていないそうです。', true],
  ],
  questions: [
    question('case-key-a', 'Lúc 17 giờ nên đến đâu lấy chìa khóa?', ['北口の警備室', '管理室', '南口の警備室'],
      ['Phòng quản lý đã đóng lúc 16 giờ. Sổ bàn giao chỉ đến phòng bảo vệ ở cửa bắc khi phòng quản lý đóng.'], {kind: 'reading'}),
    question('case-key-b', 'Phòng bảo vệ cửa bắc còn mở bao lâu?', ['あと一時間', 'あと二時間', 'もう閉まっている'],
      ['Tin thoại cho biết hiện là 17 giờ. Email ghi phòng bảo vệ cửa bắc mở đến 18 giờ.'], {kind: 'reading'}),
  ],
}];

const pairData = {
  synonym: [
    ['N2', '依頼', '頼み'], ['N2', '欠点', '短所'], ['N2', 'おおよそ', 'だいたい'],
    ['N2', '慎重', '用心深い'], ['N2', 'わずか', 'ほんの少し'], ['N2', '急激に', '急に'],
    ['N2', '反省する', '振り返って考える'], ['N2', '交代する', '入れ替わる'], ['N2', '延期する', '先延ばしにする'],
  ],
  antonym: [
    ['N2', '増加', '減少'], ['N2', '賛成', '反対'], ['N2', '積極的', '消極的'],
    ['N2', '拡大', '縮小'], ['N2', '人工', '天然'], ['N2', '継続', '中断'],
    ['N2', '具体的', '抽象的'], ['N2', '複雑', '単純'], ['N2', '肯定', '否定'],
  ],
  keigo: [
    ['BJT', '拝見する', '見る'], ['BJT', '申し上げる', '言う'], ['BJT', '召し上がる', '食べる'],
    ['BJT', 'ご存じだ', '知っている'], ['BJT', 'お目にかかる', '会う'], ['BJT', '差し上げる', 'あげる'],
    ['BJT', 'お休みになる', '休む'], ['BJT', 'お待ちになる', '待つ'], ['BJT', 'なさる', 'する'],
  ],
};

export const stories = {office, detective};
export const pairTypes = {reading: 'Kanji ↔ Hiragana', meaning: 'Nhật ↔ Việt', synonym: 'Gần nghĩa', antonym: 'Trái nghĩa', keigo: 'Kính ngữ ↔ Thông thường'};
export const alternativePairs = Object.fromEntries(Object.entries(pairData).map(([kind, rows]) => [kind, rows.map(([level, a, b]) => ({
  a, b, item: {uid: 'relation:' + kind + ':' + a, origin: kind === 'keigo' ? 'keigo' : 'relation',
    kind, level, text: a, meaning: b, note: pairTypes[kind]},
}))]));
export const originalItems = [...office.flatMap(s => Object.values(s.nodes)), ...detective.flatMap(s => s.questions),
  ...Object.values(alternativePairs).flat().map(pair => pair.item)];
