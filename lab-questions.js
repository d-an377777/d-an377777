const labGroups = {
  bjt: [
    ['Nghe hiểu', [['scene', 'Nhận biết bối cảnh'], ['reply', 'Chọn lời đáp'], ['listen', 'Nghe tổng hợp']]],
    ['Nghe và đọc', [['context', 'Xác định tình huống'], ['document', 'Nghe kèm tài liệu'], ['combined', 'Nghe–đọc tổng hợp']]],
    ['Đọc hiểu', [['grammar', 'Ngữ pháp trọng điểm'], ['vocab', 'Từ vựng kinh doanh'], ['expression', 'Hiểu hàm ý'], ['reading', 'Đọc tổng hợp']]]
  ],
  n2: [
    ['Ngôn ngữ', [['grammar', 'Từ vựng và ngữ pháp']]],
    ['Đọc hiểu', [['reading', 'Đọc và suy luận']]],
    ['Nghe hiểu', [['listen', 'Nắm thông tin và ý chính']]]
  ]
};

// Mỗi tình huống có ba bài luyện với mục tiêu khác nhau.
const businessCases = [
  {
    id: 'visitor', title: 'Đón đoàn khách',
    scene: 'Nhân viên ở quầy lễ tân nhận danh thiếp bằng hai tay. Khách vừa tự giới thiệu.',
    sceneOptions: ['受付で名刺を受け取っています。','出口で客を見送っています。','荷物の個数を数えています。','電話で予約を取り消しています。'],
    request: '予定より早く着いたのですが、こちらで待っていてもよろしいでしょうか。',
    replies: ['はい、こちらにお掛けになってお待ちください。','はい、私がそちらに伺ってもよろしいでしょうか。','では、先ほどの予約を取り消しておきました。','お待たせいたしました。私が受付に戻ってまいります。'],
    audio: '応接室は十時まで使用中です。先にお客様を一階の待合スペースへご案内してください。部長には私から到着を知らせます。',
    question: '聞き手はまず何をしますか。',
    options: ['来客を待合スペースに案内する','部長に電話する','応接室の予約を変更する','十時まで受付で待つ'],
    notes: ['受け取る là nhận. 見送る là tiễn khách.','こちらにお掛けになって mời khách ngồi một cách lịch sự.','先に chỉ việc cần làm trước. 私から cho biết người nói sẽ tự báo cho trưởng bộ phận.']
  },
  {
    id: 'outage', title: 'Thông báo gián đoạn dịch vụ',
    scene: 'Hai nhân viên nhìn một bảng thông báo dán cạnh máy bán vé. Một người chỉ vào giờ mở lại trên bảng.',
    sceneOptions: ['案内に書かれた再開時刻を確認しています。','券売機で切符を払い戻しています。','新しい切符を印刷しています。','駅員に忘れ物を届けています。'],
    request: 'オンラインで注文しようとするとエラーが出ます。電話でも注文できますか。',
    replies: ['はい。ご希望の商品番号をお知らせいただけますか。','はい。商品の受け取りは明日までお控えください。','かしこまりました。注文の取り消しですね。','承知しました。オンラインでのご注文をお待ちしております。'],
    audio: '受注システムの復旧は午後三時の見込みです。それまでは電話で注文を受け付け、内容を共有表に記録してください。復旧後、私がまとめて入力します。',
    question: '復旧まで、担当者は何をしますか。',
    options: ['電話注文を受け、共有表に記録する','復旧まで注文をすべて断る','注文を受けたらシステムに直接入力する','三時から電話注文を始める'],
    notes: ['再開時刻 là thời điểm hoạt động trở lại.','Khách hỏi cách đặt qua điện thoại. Câu phù hợp xác nhận rồi xin mã sản phẩm.','それまで chỉ thời gian đến khi hệ thống phục hồi. 共有表 là bảng dùng chung.']
  },
  {
    id: 'expense', title: 'Hoàn ứng chi phí',
    scene: 'Một nhân viên xếp nhiều hóa đơn cạnh biểu mẫu và cộng số tiền bằng máy tính cầm tay.',
    sceneOptions: ['領収書を見ながら支出を合計しています。','資料を人数分コピーしています。','会議室の空き状況を調べています。','商品の在庫を数えています。'],
    request: '出張先のホテルの領収書をなくしてしまいました。どうすればいいでしょうか。',
    replies: ['まずホテルに領収書を再発行できるかご確認ください。','領収書の金額をこちらで変更しておきます。','ホテルの予約を取り消しておきます。','精算が済んでから領収書をお受け取りください。'],
    audio: '今月分の精算は金曜の正午が締め切りです。領収書がそろわない場合は、先に経理へ連絡し、そろった分だけ申請してください。',
    question: '書類がそろわない人はまず何をしますか。',
    options: ['経理に連絡する','金曜まで何もせず待つ','出張の予約を変更する','領収書の代わりに予定表を送る'],
    notes: ['領収書 là chứng từ xác nhận đã nhận tiền.','再発行 là cấp lại. Hãy hỏi khách sạn có cấp lại được không.','先に経理へ連絡 là liên hệ kế toán trước. そろった分だけ là chỉ nộp phần đã đủ.']
  },
  {
    id: 'training', title: 'Sắp xếp đào tạo nội bộ',
    scene: 'Một nhóm nhỏ xem giảng viên thao tác trên màn hình. Một học viên giơ tay.',
    sceneOptions: ['受講者が講師に質問しようとしています。','面接官が応募書類を返却しています。','来店客がレジで支払っています。','社員が備品を棚に並べています。'],
    request: '研修当日は外出する予定です。別の日程に振り替えてもらえますか。',
    replies: ['空きがある日程を確認して、候補をお送りします。','今日の外出を申請しておきました。','研修に申し込んでいただき、ありがとうございました。','空席があっても、出席した日程は変更できません。'],
    audio: '午後の研修は講師の到着が遅れるため、開始を三十分繰り下げます。終了時刻は変えず、自己紹介を省略して時間を確保します。',
    question: '研修の進め方はどう変わりますか。',
    options: ['開始を遅らせ、自己紹介を省く','開始も終了も三十分遅らせる','講師の説明を中止する','開始時刻を変えず、休憩を省く'],
    notes: ['質問しようとしています diễn tả sắp hoặc đang định đặt câu hỏi.','振り替える là đổi sang lịch khác. Trước tiên cần kiểm tra lịch còn trống.','繰り下げる là dời muộn hơn. 終了時刻は変えず cho biết giờ kết thúc giữ nguyên.']
  }
];

const documentCases = [
  ['support', 'Ca trực hỗ trợ', '窓口当番\n青木：9～12時\n小川：12～15時\n木村：15～18時', '小川さんが午後一時まで外出します。十二時から一時までの間は、青木さんが続けて窓口を担当してください。', '十二時半の担当者は誰ですか。', '青木さん|小川さん|木村さん|担当者はいない', 'Thông báo miệng thay một phần lịch gốc. Khoảng 12–13 giờ do Aoki trực.', '【窓口から】昼休み中も通常どおり受け付けますが、証明書の即日発行は午後一時からです。申請書のお預かりは可能です。', '十二時半にできることは何ですか。', '申請書を預ける|その場で証明書を受け取る|午後一時まで窓口に入れない|電話で証明書を発行してもらう', 'お預かりは可能です nói có thể nhận đơn. Việc cấp ngay chỉ bắt đầu lúc 13 giờ.'],
  ['shipping', 'Chọn dịch vụ giao hàng', '配送方法\nA：水曜午前・常温\nB：水曜午後・冷蔵\nC：木曜午前・冷蔵\nD：木曜午後・冷凍', '商品は冷蔵便でお願いします。木曜の朝には使うので、水曜中に着くように手配してください。', 'どの配送方法が適切ですか。', 'B|A|C|D', '水曜中 và 冷蔵 là hai điều kiện cùng lúc. Phương án B đáp ứng cả hai.', '納品先の受け入れ時間は平日の午後のみです。ただし、事前に連絡をいただければ、水曜に限り午前中も受け入れます。', '水曜の午前中に届けるには何が必要ですか。', '事前に連絡する|当日、午後まで待つ|平日以外に変更する|午前中に連絡せず持ち込む', '水曜に限り giới hạn ngoại lệ vào thứ Tư. 事前に連絡 là điều kiện.'],
  ['conference', 'Đăng ký hội thảo', '会場一覧\n梅：20席・マイクなし\n竹：35席・マイクあり\n松：50席・マイクなし\n桜：80席・マイクあり', '参加予定は三十名に増えました。質疑応答でマイクを使います。条件を満たす中で、最も小さい会場を予約してください。', 'どの会場を予約しますか。', '竹|梅|松|桜', 'Cần tối thiểu 30 ghế và có micro, sau đó chọn phòng nhỏ nhất đạt yêu cầu.', 'キャンセル待ちの方には、空席が出た時点で順に連絡します。連絡後、翌日正午までに回答がなければ、次の方にご案内します。', '案内を受けた人は何に注意すべきですか。', '翌日の正午までに回答する|空席が出る前に支払う|当日までに会場へ連絡する|次の人から案内が来るまで待つ', '翌日正午まで là hạn phản hồi. Qua hạn, suất được chuyển cho người kế tiếp.'],
  ['repair', 'Lịch bảo trì', '作業予定\n月：点検\n火：部品交換\n水：動作確認\n木：利用再開', '部品の到着が水曜の朝になります。点検は予定どおり、交換と動作確認はそれぞれ一日ずつ後ろにずらします。再開は確認の翌日です。', '利用再開は何曜日ですか。', '金曜|火曜|水曜|木曜', 'Kiểm tra hoạt động chuyển từ thứ Tư sang thứ Năm. 再開は確認の翌日 nên mở lại thứ Sáu.', '作業中は入口側のエレベーターが停止します。搬入用エレベーターは係員が操作しますので、ご利用の際は受付にお声がけください。', '大きな荷物を運ぶ人はどうしますか。', '受付で係員に知らせる|入口側の機器を自分で動かす|作業が終わるまで外で待つ|搬入用の機器を無断で使う', '搬入用 vẫn dùng được với nhân viên vận hành. お声がけください là hãy báo cho quầy.']
];

const n2Cases = [
  ['bike', 'Chỗ gửi xe đạp', '駅前の駐輪場は予約制になった。導入直後は混雑が減ったものの、予約したまま利用しない人が増え、実際には空きがあるのに利用できない状況が生じた。管理者は、利用直前まで予約を取り消せる仕組みを検討している。', '管理者が解決したい問題は何か。', '空いている場所を別の人が利用できないこと|予約をしない人が減っていること|管理者が混雑を確認できないこと|駅の利用者が駐輪場を知らないこと', '空きがあるのに cho biết điểm nghịch lý. Vấn đề là suất đã giữ nhưng bị bỏ trống.', '明日から駐輪場の入口が変わります。出口は今までと同じです。朝の混雑を避けるため、なるべく駅の南側からお越しください。', '何が変更されますか。', '入口の位置|出口の位置|利用料金|営業時間', '入口が変わります là thông tin chính. 南側から là gợi ý đường đi.'],
  ['books', 'Thói quen đọc sách', '短い要約は本を選ぶ手掛かりになる。ただ、要約だけを読む習慣がつくと、筆者が結論に至るまでにどんな例を選び、何に反論したかが見えにくくなる。私が要約を使うのは、読み終わった後で自分の理解を確かめるときだ。', '筆者は要約を主に何に使っているか。', '読後に理解を確かめるため|本を読む時間をなくすため|筆者が選んだ例を探すため|反論を覚えずに済ませるため', 'Đọc câu cuối để phân biệt quan điểm của tác giả và công dụng chung ở đầu đoạn.', 'その本、店頭にはもうありません。注文すれば来週届きますが、お急ぎでしたら、駅前の支店に一冊だけ残っています。取り置きをお願いしましょうか。', '店員は何を提案していますか。', '支店に本を取り置いてもらうこと|店頭に届くまで待つこと|在庫を取り寄せて返品すること|注文済みの本を取り消すこと', '取り置き là giữ riêng hàng cho khách đến lấy.'],
  ['garden', 'Vườn cộng đồng', '地域の共同菜園では、作物の持ち帰りを自由にしていたが、初めて参加する人は遠慮して、ほとんど持ち帰らなかった。そこで収穫物を人数分に小分けしたところ、新しい参加者も持ち帰るようになった。ルールを変えなくても、受け取りやすい形にすることはできる。', '小分けにした結果、どうなったか。', '新しい参加者も作物を持ち帰るようになった|作物を持ち帰ることが禁止された|参加者全員が栽培をやめた|新しい参加者だけが当番になった', 'したところ đánh dấu kết quả của việc thử chia phần.', '雨が強ければ作業は中止ですが、今日は午後から弱まる見込みです。午前の作業は取りやめ、午後二時に現地で始めます。長靴は各自で用意してください。', '今日の作業はどうなりますか。', '午後二時に現地で始まる|一日中中止になる|午前中だけ行われる|長靴が届いてから始まる', '取りやめ áp dụng riêng buổi sáng. Buổi chiều bắt đầu lúc 14 giờ.'],
  ['remote', 'Học từ xa', 'オンライン講座では、録画で復習できるようにした結果、欠席は増えたが、課題の提出率は高くなった。講師は出席率だけで学習状況を判断せず、受講者がどのように教材を使っているかも見る必要があると考えている。', '講師の考えに合うのはどれか。', '出席以外の学び方にも目を向けるべきだ|録画は課題の妨げになるので削除すべきだ|出席率だけで成果を評価すべきだ|欠席した人の課題は受け取らない方がよい', 'だけで…判断せず và も見る cho biết cần xem thêm cách học.', '昨日の動画は前半だけ音声が入っていないことが分かりました。後半はそのまま使えます。前半の代わりに資料の三ページまでを読んでおいてください。', '授業までに何をすればよいですか。', '資料の三ページまで読む|後半の動画の音声を直す|資料を全部印刷する|動画を最初から撮り直す', '前半の代わりに nêu việc thay thế đoạn đầu của video.']
];

const studyNotes = {
  bjt: `Tiếp nhận đơn|承る|うけたまわる|Tiếp nhận một cách khiêm nhường|ご注文を承りました。|Chúng tôi đã tiếp nhận đơn hàng.|Trong dịch vụ, 承る dùng cho hành động tiếp nhận của phía mình.
Xin khách chờ|お掛けになる|おかけになる|Ngồi (tôn kính)|こちらにお掛けになってお待ちください。|Xin mời ngồi chờ ở đây.|お＋gốc Vます＋になる nâng hành động của khách.
Khôi phục dịch vụ|復旧|ふっきゅう|Khôi phục hoạt động|復旧の見込みが立ち次第、お知らせします。|Chúng tôi sẽ báo ngay khi có dự kiến khôi phục.|Vます bỏ ます＋次第. 見込み là dự kiến, chưa chắc chắn.
Đặt lại lịch|振り替える|ふりかえる|Chuyển sang suất khác|受講日を翌週に振り替えていただけますか。|Quý vị có thể chuyển ngày học của tôi sang tuần tới không?|Dùng cho việc chuyển một suất đã có sang thời điểm khác.
Cấp lại chứng từ|再発行|さいはっこう|Cấp lại|領収書の再発行をお願いできますか。|Tôi có thể nhờ cấp lại biên lai được không?|領収書 xác nhận đã nhận tiền. 請求書 yêu cầu thanh toán.
Nêu giới hạn|〜に限り|にかぎり|Chỉ riêng trong phạm vi|水曜日に限り、午前中の搬入も可能です。|Riêng thứ Tư, có thể chuyển hàng vào cả buổi sáng.|N＋に限り giới hạn ngoại lệ trong thông báo.
Xin thông tin|お知らせいただけますか|おしらせいただけますか|Quý vị có thể cho biết được không?|差し支えなければ、ご連絡先をお知らせいただけますか。|Nếu tiện, quý vị có thể cho tôi biết thông tin liên hệ được không?|差し支えなければ làm mềm lời hỏi khi thông tin có thể riêng tư.
Hẹn thông báo|追って|おって|Sau đó, trong một thông báo tiếp theo|詳細は追ってメールにてご案内します。|Chúng tôi sẽ gửi chi tiết qua email sau.|にて chỉ phương tiện trong văn phong trang trọng.
Báo thời hạn|締め切り|しめきり|Hạn chót|申請の締め切りは正午です。|Hạn chót nộp đơn là chính ngọ.|Phân biệt 締め切り của thủ tục với 納期 của giao hàng.
Phản hồi yêu cầu|あいにく|あいにく|Tiếc là, không may|あいにく、午後の枠はすべて埋まっております。|Tiếc là tất cả khung giờ buổi chiều đã kín.|Thường mở đầu khi báo tin bất tiện cho khách.
Vắng mặt|不在|ふざい|Vắng mặt|担当者が不在のため、代理でご連絡しました。|Tôi liên lạc thay vì người phụ trách vắng mặt.|代理で là thay mặt. ため nêu nguyên nhân.
Tạm hoãn|見送る|みおくる|Hoãn hoặc bỏ qua một đề xuất|今回は新規契約を見送る方針です。|Lần này, chúng tôi dự định chưa ký hợp đồng mới.|Khi chủ ngữ bàn chính sách và đối tượng là 契約, nghĩa là chưa tiến hành.
Thỏa thuận|取り決め|とりきめ|Điều đã thỏa thuận|取り決めに従い、月末までに報告書を提出してください。|Vui lòng nộp báo cáo trước cuối tháng theo thỏa thuận.|N＋に従い diễn tả tuân theo căn cứ hoặc quy định.
Phát sinh chi phí|別途|べっと|Riêng, tách riêng|送料は別途申し受けます。|Chúng tôi thu phí vận chuyển riêng.|申し受けます là lối trang trọng dùng khi thu một khoản tiền.
Báo hủy|やむを得ず|やむをえず|Bất đắc dĩ|設備の故障により、やむを得ず受付を中止します。|Do thiết bị hỏng, chúng tôi buộc phải dừng tiếp nhận.|により chỉ nguyên nhân trong thông báo.
Khi bắt đầu thủ tục|〜にあたり|にあたり|Nhân dịp bắt đầu việc quan trọng|ご契約にあたり、本人確認書類をご用意ください。|Khi ký hợp đồng, vui lòng chuẩn bị giấy tờ xác minh danh tính.|N hoặc Vる＋にあたり, trang trọng hơn とき.`,
  n2: `Kết quả tương phản|〜ものの|ものの|Tuy… nhưng|資料を集めたものの、結論は出なかった。|Tuy đã thu thập tài liệu, tôi vẫn chưa rút ra kết luận.|V thể thường＋ものの. Nêu kết quả trái kỳ vọng.
Giả định nhượng bộ|〜にしても|にしても|Ngay cả nếu|参加するにしても、今すぐ返事はできない。|Ngay cả nếu tham gia, tôi cũng chưa thể trả lời ngay.|V thể thường＋にしても. Đưa giả định rồi nêu điều vẫn đúng.
Bất chấp|〜を問わず|をとわず|Không phân biệt|経験の有無を問わず応募できます。|Có thể ứng tuyển dù có kinh nghiệm hay không.|N＋を問わず. Hữu ích khi điều kiện không phụ thuộc một tiêu chí.
Vì lý do|〜ことから|ことから|Từ thực tế… nên|水が豊富なことから、この地域では農業が盛んだ。|Vì nguồn nước dồi dào nên vùng này phát triển nông nghiệp.|Dùng sự kiện làm căn cứ cho kết luận, tên gọi hoặc hành động.
Nhất quyết tránh|〜まい|まい|Quyết không, có lẽ không|同じ失敗は二度と繰り返すまいと決めた。|Tôi quyết không lặp lại sai lầm ấy lần nữa.|Vる＋まい. Trong mẫu まいと決めた, đây là ý chí phủ định.
Bắt buộc do hoàn cảnh|〜ざるを得ない|ざるをえない|Đành phải|大雪で、出発を延期せざるを得なかった。|Vì tuyết lớn, chúng tôi đành phải hoãn khởi hành.|Vない bỏ ない＋ざるを得ない. する chuyển thành せざるを得ない.
Phạm vi thời gian|〜にわたって|にわたって|Suốt, trải khắp|調査は半年にわたって行われた。|Cuộc khảo sát diễn ra suốt nửa năm.|N＋にわたって nhấn mạnh quãng thời gian hoặc phạm vi.
Hệ quả thay đổi|〜につれて|につれて|Càng… càng, theo đà|日が暮れるにつれて、風が強くなった。|Trời càng tối thì gió càng mạnh.|Vる＋につれて. Hai diễn biến thay đổi cùng chiều hoặc song song.
Giới hạn đánh giá|〜にすぎない|にすぎない|Chỉ là|これは一つの仮説にすぎない。|Đây chỉ là một giả thuyết.|N＋にすぎない hạ mức đánh giá hoặc khẳng định.
Do sơ suất|うっかり|うっかり|Lỡ, sơ ý|うっかり鍵を家に置いてきた。|Tôi sơ ý để quên chìa khóa ở nhà.|Thường dùng cho lỗi vô ý. わざと chỉ việc cố ý.
Làm rõ|明らかにする|あきらかにする|Làm sáng tỏ|調査で事故の原因を明らかにした。|Cuộc điều tra đã làm rõ nguyên nhân tai nạn.|明らかになる là tự trở nên rõ ràng. にする chỉ tác động chủ động.
Tần suất giảm|めったに|めったに|Hiếm khi|この時間にはめったに電話がかかってこない。|Hiếm khi có điện thoại gọi đến vào giờ này.|めったに thường đi với phủ định.
Bỏ qua khác biệt|〜はともかく|はともかく|Tạm gác… sang một bên|値段はともかく、この機種は操作しやすい。|Tạm gác giá cả, mẫu máy này dễ thao tác.|N＋はともかく gác tiêu chí A để nói tiêu chí B.
Khả năng xảy ra|〜おそれがある|おそれがある|Có nguy cơ|強風で電車が止まるおそれがある。|Có nguy cơ tàu ngừng chạy vì gió mạnh.|Vる hoặc Nの＋おそれがある, thường gặp trong thông báo.
Nêu ngoại lệ|〜を除いて|をのぞいて|Trừ ra|日曜日を除いて、毎日営業しています。|Chúng tôi mở cửa mỗi ngày trừ Chủ nhật.|N＋を除いて chỉ phần loại khỏi phạm vi.
Điều kiện cần|〜ないことには|ないことには|Nếu chưa… thì chưa thể|実物を見ないことには判断できない。|Nếu chưa xem tận mắt thì chưa thể đánh giá.|Vない＋ことには. Vế sau thường phủ định hoặc nêu điều chưa xác định.`
};

const auroraCurriculum = {data: {}, lessons: {}, listening: {}};
const labBank = {bjt: [], n2: []};

function addLabQuestion(track, id, category, title, document, audio, question, options, explanation) {
  const answers = typeof options === 'string' ? options.split('|') : options;
  labBank[track].push({id: track + '-renewal-' + id, category, title, document, audio, question, answers, explanation, meaningOptions: id.startsWith('meaning-')});
}

for (const {id, title, scene, sceneOptions, request, replies, audio, question, options, notes} of businessCases) {
  addLabQuestion('bjt', id + '-scene', 'scene', title, scene, '', '場面に合う説明はどれですか。', sceneOptions, notes[0]);
  addLabQuestion('bjt', id + '-reply', 'reply', title, '', request, 'どう答えるのが適切ですか。', replies, notes[1]);
  addLabQuestion('bjt', id + '-listen', 'listen', title, '', audio, question, options, notes[2]);
}
for (const [index, row] of documentCases.entries()) {
  const [id, title, document, audio, question, options, note, reading, readingQuestion, readingOptions, readingNote] = row;
  const category = ['context', 'document', 'document', 'combined'][index];
  addLabQuestion('bjt', id + '-listen', category, title, document, audio, question, options, note);
  addLabQuestion('bjt', id + '-read', index % 2 ? 'expression' : 'reading', title, reading, '', readingQuestion, readingOptions, readingNote);
}
for (const [id, title, reading, readingQuestion, readingOptions, readingNote, audio, audioQuestion, audioOptions, audioNote] of n2Cases) {
  addLabQuestion('n2', id + '-read', 'reading', title, reading, '', readingQuestion, readingOptions, readingNote);
  addLabQuestion('n2', id + '-listen', 'listen', title, '', audio, audioQuestion, audioOptions, audioNote);
}
for (const [track, content] of Object.entries(studyNotes)) {
  const rows = content.split('\n').map(line => line.split('|'));
  auroraCurriculum.data[track] = rows.map(([, term, kana, meaning, example, translation]) => [term, kana, meaning, example || '', translation || '']);
  auroraCurriculum.lessons[track] = rows.map(([title, , , , example, translation, note]) => [title, example, translation, note]);
  for (const [index, [title, term, , meaning, example, translation, note]] of rows.entries()) {
    const distractors = [1, 5, 11].map(offset => rows[(index + offset) % rows.length][3]);
    addLabQuestion(track, 'meaning-' + (index + 1), 'grammar', title, example, '',
      '«' + term + '» diễn đạt ý gì trong câu này?', [meaning, ...distractors], translation + ' ' + note);
  }
  auroraCurriculum.listening[track] = labBank[track]
    .filter(item => item.audio && item.category === 'listen')
    .map(({audio, question, answers, explanation, title}) => [audio, question, answers, explanation, title]);
}

const clozeNotes = {
  bjt: `Thông báo khi có kết quả|確認が取れ（　）、折り返しお電話いたします。|次第|最中に|きり|一方で|確認が取れ次第 là ngay khi xác nhận được. Gắn 次第 vào gốc Vます.
Cung cấp giấy tờ|お申し込み（　）、本人確認書類のご提示をお願いします。|にあたり|に限らず|に反して|にかけて|N＋にあたり nêu thời điểm bắt đầu thủ tục.
Hỏi lịch của cấp trên|部長は明日の説明会に（　）か。|いらっしゃいます|参ります|伺います|拝見します|いらっしゃる là tôn kính ngữ của 行く. 参る và 伺う là khiêm nhường ngữ.
Yêu cầu giữ kín|発表前につき、本資料の社外への共有は（　）ください。|お控え|お預かり|お求め|お引き取り|お控えください là lời yêu cầu tránh làm việc gì một cách lịch sự.
Ngoại lệ trong thông báo|本日（　）、受付時間を一時間延長いたします。|に限り|にわたり|を問わず|に反し|本日に限り giới hạn việc kéo dài giờ tiếp nhận vào hôm nay.
Xác nhận từ phía mình|内容を確認の（　）、結果をご報告いたします。|上|末|最中|際|確認の上 là sau khi kiểm tra. N＋の上 dùng với danh từ chỉ hành động trong văn phong công việc.
Thông báo dừng phục vụ|設備の故障（　）、午後の受付を中止いたします。|に伴い|に比べ|に反し|に限り|に伴い thể hiện việc dừng tiếp nhận phát sinh cùng sự cố.
Đề nghị xem tài liệu|添付のご案内を（　）いただけますでしょうか。|ご覧|拝見|閲覧され|見られて|ご覧いただく là nhờ đối phương xem. 拝見 dùng khi phía mình xem.`,
  n2: `Kết quả trái kỳ vọng|新しい方法を試した（　）、時間は短くならなかった。|ものの|ついでに|たびに|ばかりに|ものの nối hai vế tương phản. Đã thử cách mới nhưng thời gian không giảm.
Hoàn cảnh bắt buộc|会場が使えなくなり、日程を変更（　）。|せざるを得なかった|したにすぎなかった|してもかまわなかった|しないことになった|せざるを得ない là dạng riêng của する, diễn tả đành phải làm.
Diễn biến song song|町の人口が増える（　）、通勤電車も混むようになった。|につれて|に反して|に先立って|を除いて|につれて nối hai thay đổi diễn ra song song.
Điều kiện chưa đủ|担当者に会って事情を聞か（　）、何とも言えない。|ないことには|なかったばかりに|ないまでも|ないものなら|Vないことには đi với kết quả chưa thể làm hoặc chưa thể đánh giá.
Giới hạn nhận định|その数字は予測（　）。実際の結果は来月分かる。|にすぎない|をもとにした|にかかわらなかった|を余儀なくされた|にすぎない hạ mức khẳng định. Con số chỉ là dự báo.
Không phụ thuộc tiêu chí|国籍（　）、この講座には誰でも申し込める。|を問わず|に沿って|に際して|に応じて|を問わず cho biết tiêu chí quốc tịch không hạn chế việc tham gia.
Gác một tiêu chí|色（　）、持ちやすさで選ぶならこちらのほうがいい。|はともかく|に加えて|に限って|をはじめ|はともかく tạm gác màu sắc để so sánh theo độ dễ cầm.
Dự báo bất lợi|このまま雨が続けば、川の水があふれる（　）。|おそれがある|ことにしている|わけにはいかない|にあたらない|Vる＋おそれがある nêu nguy cơ bất lợi có thể xảy ra.`
};

for (const [track, content] of Object.entries(clozeNotes)) {
  for (const [index, row] of content.split('\n').entries()) {
    const [title, example, ...answers] = row.split('|');
    const explanation = answers.pop();
    addLabQuestion(track, 'cloze-' + (index + 1), 'grammar', title, example, '',
      '（　）に入る表現はどれですか。', answers, explanation);
  }
}


// Original BJT lessons informed by the learner's supplied study materials.
const bjtExpansion = `Quyết định ngân sách|予算を組む|よさんをくむ|Lập ngân sách|来年度の予算は部門ごとに組み直します。|Ngân sách năm tài chính tới sẽ được lập lại theo từng bộ phận.|組む đi với 予算 để nói lập kế hoạch ngân sách.
Quyết toán chi phí|経費を精算する|けいひをせいさんする|Quyết toán chi phí|出張から戻ったら、交通費を精算してください。|Sau chuyến công tác, vui lòng quyết toán chi phí đi lại.|経費 là chi phí công việc; 料金 là phí dịch vụ.
Doanh số giảm|売上が落ち込む|うりあげがおちこむ|Doanh thu sụt giảm|主力商品の売上が前月より落ち込んでいます。|Doanh thu sản phẩm chủ lực giảm so với tháng trước.|落ち込む thường nói chỉ số hoặc doanh số giảm đáng kể.
Lợi nhuận gộp|粗利益|あらりえき|Lợi nhuận gộp|仕入れ値を見直した結果、粗利益が改善しました。|Sau khi xem lại giá nhập, lợi nhuận gộp được cải thiện.|粗利益 là chênh lệch bán hàng và giá vốn trước các chi phí khác.
Dòng tiền|資金繰り|しきんぐり|Khả năng cân đối tiền vào và ra|資金繰りを改善するため、入金予定を確認します。|Để cải thiện dòng tiền, chúng tôi kiểm tra lịch dự kiến thu.|資金繰り nhấn mạnh việc cân đối tiền vào và tiền ra.
Hạn thanh toán|支払期限|しはらいきげん|Hạn thanh toán|請求書に記載された支払期限をご確認ください。|Vui lòng kiểm tra hạn thanh toán ghi trên hóa đơn.|支払期限 là ngày cần trả; 納期 là hạn giao hàng.
Nhận đơn hàng|受注する|じゅちゅうする|Nhận đơn hàng|今週は海外からの受注が増えています。|Tuần này số đơn nhận từ nước ngoài đang tăng.|受注 là phía bán nhận đơn; 発注 là phía mua đặt hàng.
Đặt hàng|発注する|はっちゅうする|Đặt mua hàng|在庫を確認してから必要な数量を発注します。|Sau khi kiểm tra tồn kho, chúng tôi sẽ đặt số lượng cần thiết.|発注する diễn tả bên mua yêu cầu cung cấp hàng.
Tồn kho|在庫を抱える|ざいこをかかえる|Phải gánh lượng hàng tồn|需要を読み違えると、在庫を抱えることになります。|Nếu dự đoán sai nhu cầu, ta sẽ phải ôm hàng tồn.|抱える gợi ý đang phải gánh lượng tồn kho đáng kể.
Giao hàng|納品する|のうひんする|Giao hàng theo đơn|検品が終わり次第、倉庫へ納品します。|Ngay sau khi kiểm hàng xong, chúng tôi sẽ giao vào kho.|納品 dùng trong quan hệ cung ứng; 配達 thường nói giao đến người nhận.
Kịp hạn giao|納期に間に合う|のうきにまにあう|Kịp hạn giao|部品が届けば、金曜の納期に間に合います。|Nếu linh kiện đến, chúng tôi sẽ kịp hạn giao thứ Sáu.|Nに間に合う là kịp mốc thời gian đã định.
Kiểm tra hàng|検品する|けんぴんする|Kiểm tra hàng hóa|出荷前に担当者が全商品を検品します。|Nhân viên phụ trách kiểm tra hàng trước khi xuất kho.|検品 kiểm tra hàng thực tế trước khi giao nhận.
Bản báo giá|見積書|みつもりしょ|Bản ước tính giá|比較しやすいよう、項目別の見積書をご用意します。|Để dễ so sánh, chúng tôi chuẩn bị báo giá theo hạng mục.|見積書 là tài liệu ước tính giá trước giao dịch.
Ký kết hợp đồng|契約を締結する|けいやくをていけつする|Chính thức ký hợp đồng|条件を確認した上で、来月契約を締結します。|Sau khi xác nhận điều kiện, tháng tới chúng tôi sẽ ký hợp đồng.|締結する là cách trang trọng nói chính thức ký kết.
Gia hạn hợp đồng|契約を更新する|けいやくをこうしんする|Gia hạn hợp đồng|双方が合意すれば、契約を一年間更新できます。|Nếu hai bên đồng ý, hợp đồng có thể gia hạn một năm.|更新する là gia hạn hoặc cập nhật; 延長する nhấn mạnh kéo dài thời hạn.
Đàm phán|条件を交渉する|じょうけんをこうしょうする|Thương lượng điều kiện|納期と価格について先方と交渉しています。|Chúng tôi đang thương lượng với đối tác về hạn giao và giá.|交渉する là trao đổi để điều chỉnh điều kiện giữa hai bên.
Đối tác giao dịch|取引先|とりひきさき|Khách hàng hoặc nhà cung cấp|新しい取引先には、会社案内を先に送ります。|Chúng tôi sẽ gửi giới thiệu công ty trước cho đối tác mới.|取引先 gồm công ty hoặc người có giao dịch với mình.
Dự kiến nhu cầu|需要を見込む|じゅようをみこむ|Dự đoán nhu cầu|新生活の時期には家具の需要を見込めます。|Có thể dự đoán nhu cầu đồ nội thất tăng vào mùa chuyển nhà.|見込む là dự kiến dựa trên dấu hiệu hoặc dữ liệu.
Nghiên cứu thị trường|市場調査|しじょうちょうさ|Khảo sát thị trường|発売前に市場調査を行い、購入理由を分析します。|Trước khi ra mắt, chúng tôi khảo sát thị trường và phân tích lý do mua.|市場調査 thu thập thông tin khách hàng và đối thủ.
Xử lý khiếu nại|苦情に対応する|くじょうにたいおうする|Tiếp nhận và xử lý phàn nàn|担当者が事実を確認してから苦情に対応します。|Người phụ trách xác minh sự việc trước khi xử lý khiếu nại.|苦情 là phàn nàn; 対応する là tiếp nhận và xử lý.
Trân trọng xin lỗi|お詫び申し上げる|おわびもうしあげる|Chân thành xin lỗi|納品の遅れにつきまして、深くお詫び申し上げます。|Chúng tôi chân thành xin lỗi về việc giao hàng chậm.|Cụm trang trọng dùng với khách hàng và đối tác.
Ngăn tái diễn|再発防止策|さいはつぼうしさく|Biện pháp tránh sự cố lặp lại|原因を共有し、再発防止策を各部署で実施します。|Chúng tôi chia sẻ nguyên nhân và triển khai cách ngăn tái diễn.|再発防止策 tập trung ngăn lỗi cũ quay lại.
Báo cáo tiến độ|進捗を報告する|しんちょくをほうこくする|Cập nhật mức độ công việc|遅れが判明した時点で、進捗を報告してください。|Hãy báo cáo tiến độ ngay khi phát hiện chậm trễ.|進捗 là mức độ công việc đã tiến triển.
Phân công nhiệm vụ|担当を割り振る|たんとうをわりふる|Chia người phụ trách|会議後、案件ごとに担当を割り振ります。|Sau cuộc họp, chúng tôi chia người phụ trách theo từng việc.|割り振る là phân chia nhiệm vụ cho nhiều người.
Xin phê duyệt|承認を得る|しょうにんをえる|Nhận chấp thuận chính thức|追加費用が発生するため、部長の承認を得てください。|Vì phát sinh chi phí bổ sung, hãy xin trưởng bộ phận phê duyệt.|承認 là chấp thuận chính thức của người có thẩm quyền.
Quy trình nội bộ|稟議を回す|りんぎをまわす|Chuyển phiếu xin quyết định|購入前に稟議を回し、関係部署の意見を集めます。|Trước khi mua, chúng tôi chuyển phiếu để lấy ý kiến các phòng ban.|稟議 là quy trình xin quyết định nội bộ bằng văn bản.
Bàn giao công việc|引き継ぎを行う|ひきつぎをおこなう|Bàn giao trách nhiệm|休暇に入る前に、顧客対応の引き継ぎを行います。|Trước kỳ nghỉ, tôi sẽ bàn giao việc chăm sóc khách hàng.|引き継ぎ giúp công việc tiếp tục liền mạch khi đổi người.
Đào tạo nội bộ|研修を実施する|けんしゅうをじっしする|Tổ chức khóa huấn luyện|来週、個人情報の扱いに関する研修を実施します。|Tuần tới chúng tôi tổ chức đào tạo cách xử lý thông tin cá nhân.|実施する thường gặp trong thông báo chính thức.
Giảm giờ làm thêm|残業を削減する|ざんぎょうをさくげんする|Cắt giảm làm thêm giờ|手順を整理して、残業を削減する方針です。|Chúng tôi định sắp xếp lại quy trình để giảm giờ làm thêm.|削減する là cắt giảm có kế hoạch.
Xác định nguyên nhân|原因を特定する|げんいんをとくていする|Tìm ra nguyên nhân cụ thể|記録を分析して、停止の原因を特定しました。|Chúng tôi phân tích nhật ký và tìm ra nguyên nhân máy dừng.|特定する là xác định cụ thể sau khi điều tra.
Ưu tiên công việc|優先順位をつける|ゆうせんじゅんいをつける|Sắp xếp việc trước sau|締め切りが近い案件から優先順位をつけます。|Chúng tôi ưu tiên các việc có hạn gần nhất.|優先順位 là thứ tự cần làm.
Gia hạn thời hạn|期限を延長する|きげんをえんちょうする|Kéo dài hạn hoàn thành|追加資料が必要なため、提出期限を三日延長しました。|Vì cần tài liệu bổ sung, chúng tôi đã gia hạn nộp ba ngày.|期限 là hạn làm việc; 納期 là mốc giao hàng.
Từ trước|あらかじめ|あらかじめ|Trước thời điểm cần thiết|変更がある場合は、あらかじめ担当者へご連絡ください。|Nếu có thay đổi, vui lòng báo trước cho người phụ trách.|あらかじめ thường gặp trong hướng dẫn và quy trình.
Đáp ứng yêu cầu|ご要望に応じる|ごようぼうにおうじる|Thay đổi theo yêu cầu|可能な範囲で、お客様のご要望に応じます。|Trong phạm vi có thể, chúng tôi sẽ đáp ứng yêu cầu của khách.|Nに応じる là điều chỉnh theo yêu cầu hoặc điều kiện.
Dựa trên tài liệu|資料に基づく|しりょうにもとづく|Lấy tài liệu làm căn cứ|資料に基づいて、費用の見通しを説明します。|Chúng tôi giải thích dự báo chi phí dựa trên tài liệu.|Nに基づく là dựa trên căn cứ hoặc dữ liệu.
Ngoại lệ|例外として扱う|れいがいとしてあつかう|Xử lý ngoài quy tắc chung|今回は緊急性を考慮し、例外として扱います。|Xét tính cấp bách, lần này chúng tôi xử lý ngoại lệ.|例外として nêu trường hợp không theo thông lệ.
Phát sinh kèm theo|変更に伴う|へんこうにともなう|Đi kèm một thay đổi|営業時間の変更に伴う影響を事前に確認します。|Chúng tôi kiểm tra trước ảnh hưởng đi kèm việc đổi giờ.|Nに伴う＋N diễn tả hệ quả gắn với sự kiện.
Xin ý kiến|ご意見を伺う|ごいけんをうかがう|Khiêm nhường ngữ của xin nghe ý kiến|試作品をご覧いただき、ご意見を伺えれば幸いです。|Mong được nghe ý kiến của quý vị sau khi xem mẫu thử.|伺う là khiêm nhường ngữ khi xin nghe hoặc hỏi.
Nối máy|おつなぎする|おつなぎする|Chuyển cuộc gọi|担当部署へおつなぎしますので、少々お待ちください。|Tôi sẽ chuyển máy đến bộ phận phụ trách, xin vui lòng chờ.|お＋động từ＋する tạo cách nói khiêm nhường lịch sự.
Xác nhận cho chắc|念のため確認する|ねんのためかくにんする|Kiểm tra để phòng nhầm lẫn|行き違いを防ぐため、納品日を念のため確認します。|Để tránh hiểu lầm, tôi xin xác nhận lại ngày giao hàng.|念のため cho biết kiểm tra thêm nhằm phòng sai sót.
Triển khai hệ thống|導入を検討する|どうにゅうをけんとうする|Xem xét đưa vào sử dụng|費用対効果を比べて、新システムの導入を検討します。|Sau khi so chi phí và hiệu quả, chúng tôi xem xét triển khai hệ thống mới.|導入する là đưa hệ thống hoặc quy trình vào dùng.
Xử lý lần lượt|順次対応する|じゅんじたいおうする|Giải quyết theo thứ tự|受付番号の順に、問い合わせへ順次対応します。|Chúng tôi lần lượt xử lý yêu cầu theo số tiếp nhận.|順次 nghĩa là theo thứ tự, lần lượt.
Đang xem xét|検討中|けんとうちゅう|Chưa quyết định, đang phân tích|来期の販売地域は現在検討中です。|Khu vực bán hàng kỳ tới hiện vẫn đang xem xét.|中 gắn sau danh từ hành động để nói việc đang diễn ra.
Triển khai nhanh|速やかに実施する|すみやかにじっしする|Thực hiện không chậm trễ|承認を受けたら、変更を速やかに実施します。|Sau khi được duyệt, chúng tôi sẽ nhanh chóng triển khai thay đổi.|速やかに thường dùng trong chỉ thị hoặc cam kết.
Bất khả kháng|やむを得ない事情|やむをえないじじょう|Lý do không thể tránh|やむを得ない事情により、説明会の日程を変更します。|Do hoàn cảnh bất khả kháng, chúng tôi đổi lịch giới thiệu.|Cụm thường dùng để giải thích thay đổi ngoài dự kiến.`.split('\n').map(row => row.split('|'));
const bjtMeaningPool = bjtExpansion.map(row => row[3]);
for (const [index, [title, term, reading, meaning, example, translation, note]] of bjtExpansion.entries()) {
  auroraCurriculum.data.bjt.push([term, reading, meaning, example, translation]);
  auroraCurriculum.lessons.bjt.push([title, example, translation, note]);
  const distractors = [7, 19, 31].map(offset => bjtMeaningPool[(index + offset) % bjtMeaningPool.length]).filter(value => value !== meaning);
  addLabQuestion('bjt', 'meaning-expansion-' + (index + 1), 'vocab', title, example, '',
    'Từ hoặc cụm 「' + term + '」 phù hợp nhất với nghĩa nào?', [meaning, ...distractors], translation + ' ' + note);
}
