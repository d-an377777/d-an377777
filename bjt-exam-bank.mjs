// Original practice items. These do not reproduce the official sample questions.
const scenes = [
  ['Quầy tiếp nhận hàng', '📦 📦 → 📋 🔢', 'Một nhân viên đếm các kiện rồi đối chiếu số lượng trên phiếu giao.', '納品書を見ながら荷物の数を確認しています。', '会議の出席者に資料を配っています。', '受付で来客に入館証を渡しています。', '商品の価格を電話で問い合わせています。', '納品書 là phiếu giao hàng, 数を確認する là đối chiếu số lượng.'],
  ['Cuộc gọi đến công ty', '☎️ → ✍️ 🗒️', 'Một nhân viên đang nghe điện thoại và ghi tên, số gọi lại lên tờ giấy.', '電話を受けながら伝言をメモしています。', '録音を聞いて会議録を作っています。', '荷物を受け取って伝票に署名しています。', '社内の電話番号を掲示しています。', '伝言をメモする là ghi lại lời nhắn.'],
  ['Bảng lịch làm việc', '👥 → 🗓️ ✏️', 'Hai nhân viên cùng chỉ vào hai mốc giờ trên lịch và sửa thời điểm buổi họp.', '予定表を見ながら会議の時間を調整しています。', '請求書を見ながら金額を訂正しています。', '参加者に会議の資料を郵送しています。', '工事の進み具合を電話で報告しています。', '時間を調整する vừa có thể dời sớm vừa có thể dời muộn.'],
  ['Quầy lễ tân tòa nhà', '👤 ➡️ 🪪 → 🏢', 'Khách đến tòa nhà đưa giấy tờ ra, nhân viên xác nhận rồi trao thẻ ra vào.', '受付で本人確認をして入館証を渡しています。', '退館する人から鍵を回収しています。', '予約のない客に書類を郵送しています。', '担当者が会議室から資料を持ち出しています。', '入館証 là thẻ vào tòa nhà. 退館 chỉ lúc rời tòa nhà.'],
  ['Phòng họp trực tuyến', '💻 🎤 → ✅', 'Một người nói thử vào micro, đồng nghiệp nhìn màn hình và ra hiệu đã nghe rõ.', '会議を始める前に音声が届くか確認しています。', '会議の途中で資料を印刷しています。', '終了後に会議室の机を片付けています。', '参加費が入金されたかを確認しています。', '音声が届くか là có nhận được âm thanh hay không.'],
];

const context = [
  ['Hỗ trợ khách hàng', '画面：問い合わせ番号／担当者／対応状況', 'A：同じ内容の電話が二件入っています。B：先ほど更新した画面が開けないそうです。戻せるか技術担当に聞いてもらえますか。', '二人は何について話していますか。', '画面の更新後に起きた不具合への対応|電話番号の変更手続き|顧客データの保存期間|新しい担当者の採用', '画面が開けない và 戻せるか gợi ý xử lý sự cố sau cập nhật.'],
  ['Khu xuất hàng', '表示：発送口／保留棚／検品台', 'A：この箱、ラベルの住所が注文票と違います。B：確認が取れるまで発送口には置かず、保留棚に移してください。', '二人が扱っている問題は何ですか。', '荷物の送り先に食い違いがある|箱の中の商品が足りない|配送業者がまだ来ていない|注文商品の代金が未払いである', '住所が注文票と違います nêu sự khác nhau về địa chỉ.'],
  ['Bảng phân công', '掲示：受付担当／案内担当／片付け担当', 'A：受付の佐藤さんが急に休みになりました。B：案内には二人いるので、開始までは一人を受付に回します。', 'どんな調整をしていますか。', '欠勤に伴う担当の振り替え|会場の収容人数の変更|開始時刻の延期|受付に来る客の人数確認', '受付に回す là điều người qua quầy tiếp nhận.'],
  ['Phòng kế toán', '机上：領収書／交通費申請書／承認欄', 'A：金額は合っていますが、承認欄が空白ですね。B：では、締め切りまでに課長に確認してもらいます。', '何が問題になっていますか。', '申請に必要な承認がまだない|交通費が計算より少ない|領収書が紛失した|締め切りがすでに過ぎた', '承認欄が空白 nghĩa là phần duyệt còn trống.'],
  ['Quầy trưng bày', '掲示：展示品／試用機／販売用在庫', 'A：試用機の電源が入りません。B：展示品は触れない決まりなので、予備の試用機を出します。', '二人がしようとしていることは何ですか。', '体験用の機器を交換する|展示品を販売用に変更する|店の営業時間を短くする|商品の価格を上げる', '予備の試用機を出す là đưa máy dùng thử dự phòng ra thay.'],
];

const combined = [
  ['Hạn trả thiết bị', '貸出表\nプロジェクター：金曜17時まで\nマイク：木曜12時まで\n延長：窓口で事前申請', '会場の片付けが金曜の正午までかかります。プロジェクターはその後ですぐ返せますが、マイクも片付けまで使います。', '何を手配しますか。', 'マイクだけ延長を申請する|両方とも延長を申請する|プロジェクターだけ延長する|どちらも木曜までに返す', 'Máy chiếu còn hạn tới 17 giờ thứ Sáu. Micro hết hạn trưa thứ Năm nên chỉ gia hạn micro.'],
  ['Điều chỉnh xe đưa đón', '運行表\nA便 8:20・東口\nB便 8:40・南口\nC便 9:10・東口\n会場集合 9:00', '本日は東口が工事中です。A便は南口から同じ時刻に出ます。B便は運休で、C便は予定どおりです。', '集合に間に合うためにはどうしますか。', '8時20分に南口から乗る|8時40分に南口から乗る|8時20分に東口から乗る|9時10分に東口から乗る', 'A đổi điểm đón và giữ giờ. B ngừng chạy, C xuất phát sau giờ tập trung.'],
  ['Sửa quy định đổi hàng', '案内\n通常：購入から7日以内、未使用品のみ\n破損品：事前連絡が必要', '今週購入された商品には、包装の不具合が見つかりました。その不具合の場合に限って、開封済みでも交換を受け付けます。窓口に来る前にお電話ください。', '包装に不具合があり、開封した客は何をしますか。', '先に電話して交換を相談する|開封したため交換を諦める|未開封の商品を購入し直す|事前連絡なしに窓口へ行く', 'に限って cho ngoại lệ riêng với lỗi bao bì. Vẫn cần gọi trước.'],
  ['Kế hoạch chuyển văn phòng', '移転表\n机：火曜搬出\n書類：水曜搬出\nサーバー：木曜搬出', '水曜の午前に監査が入ります。書類は午後に移します。机は予定のままで、サーバーは金曜に延期してください。', '水曜の午後に移すのは何ですか。', '書類|机|サーバー|書類とサーバー', '書類 chuyển sang chiều cùng ngày. サーバー hoãn đến thứ Sáu.'],
  ['Duyệt báo giá', '手続き\n10万円未満：課長承認\n10万円以上：部長承認\n追加費用は合算', '本体は九万八千円ですが、設置費が三千円かかります。今回は設置も依頼してください。', '誰の承認が必要ですか。', '部長|課長|設置担当者|承認は不要', '98.000 + 3.000 = 101.000 yên, vượt ngưỡng 100.000.'],
  ['Đổi hạn gửi bản in', '進行表\n原稿：火曜正午\n校正：水曜\n入稿：木曜17時', '印刷会社から連絡があり、木曜の入稿は午後三時までになりました。校正は水曜の予定で構いません。', '変更後の入稿期限はいつですか。', '木曜15時|木曜17時|水曜15時|火曜正午', '入稿 là gửi bản cuối cho nhà in. Mốc cũ 17 giờ đổi thành 15 giờ cùng ngày.'],
];

export const examQuestions = [
  ...scenes.map(([title, visual, doc, correct, ...rest], index) => {
    const explanation = rest.pop();
    return {id: 'exam-scene-' + (index + 1), kind: 'listen', bjtSection: 'scene', title, visual, doc,
      text: '場面に合う説明はどれですか。', ask: '場面に合う説明を選んでください。', options: [correct, ...rest], explanation, spoken: true};
  }),
  ...[['context', context], ['combined', combined]].flatMap(([section, items]) => items.map(
    ([title, doc, text, ask, options, explanation], index) => ({
      id: 'exam-' + section + '-' + (index + 1), kind: 'choudoku', bjtSection: section,
      title, doc, text, ask, options: options.split('|'), explanation,
    }))),
].map(q => ({
  ...q, answer: 0, chapter: -1, source: null,
  reasons: [q.explanation, '', '', ''],
}));

const workplaceVocabulary = [
  ['Gửi lại phụ lục', '添付ファイルが開けないとのことなので、別の形式で（　）します。', '再送|返却|再発行|回収', '再送 là gửi lại dữ liệu đã gửi. 再発行 là phát hành lại chứng từ.'],
  ['Báo giá tạm tính', 'この金額は概算です。正式な金額は仕様が（　）してからお知らせします。', '確定|確保|確認|拡大', '仕様が確定する nghĩa là thông số được chốt. 確保 là giữ đủ nguồn lực.'],
  ['Phân ca dự phòng', '急な欠勤に備えて、代わりに入れる人員を（　）しておきます。', '確保|保留|廃止|削減', '人員を確保する là bố trí sẵn đủ nhân lực.'],
  ['Giữ việc để xét sau', '条件がまだそろっていないため、この案件は次回まで（　）とします。', '保留|採用|施行|廃棄', '保留 nghĩa là tạm giữ quyết định để xem xét sau.'],
  ['Thu tiền riêng', '会場費には機材代が含まれておらず、マイクの利用料は（　）かかります。', '別途|一律|一括|随時', '別途 là tính riêng. 一律 là cùng mức cho tất cả.'],
  ['Xác nhận nhận hàng', '数量と品質に問題がないことを確認し、（　）が済んでから支払いに進みます。', '検収|見積もり|請求|発注', '検収 là kiểm nhận hàng theo điều kiện đặt mua.'],
  ['Điều chỉnh lịch sớm hơn', '納品を金曜日から水曜日に（　）できないか、先方に確認してください。', '前倒し|先送り|棚上げ|差し戻し', '前倒し là đẩy lịch lên sớm. 先送り là lùi lại.'],
  ['Rút thông báo', '誤った条件を掲載したため、先ほどの案内を（　）、訂正版を掲載します。', '取り下げて|引き継いで|立ち上げて|繰り上げて', '取り下げる là rút nội dung đã công bố. 繰り上げる là dời sớm.'],
  ['Chuyển cho người duyệt lại', '金額欄の記入漏れがあるため、申請書を担当者に（　）。', '差し戻します|受け取ります|差し上げます|見送ります', '差し戻す là trả về để bổ sung hoặc sửa trước khi xét lại.'],
  ['Bù chênh lệch', '実際の支出が前払い額を下回ったので、（　）を経理に返しました。', '差額|定額|上限|概算', '差額 là phần chênh lệch giữa số đã ứng và số thực chi.'],
];
for (const [index, [title, text, options, reason]] of workplaceVocabulary.entries()) {
  examQuestions.push({
    id: 'exam-language-' + (index + 1), kind: 'pattern', bjtSection: 'language', title, text,
    ask: '（　）に入る最もよいものを選んでください。', options: options.split('|'), answer: 0,
    chapter: -1, source: null, translation: reason, reasons: ['', '', '', ''],
  });
}
