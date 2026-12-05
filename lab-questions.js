const labGroups = {
  bjt: [
    ['Nghe hiểu', [['scene', 'Nhận biết bối cảnh'], ['reply', 'Chọn lời đáp'], ['listen', 'Nghe tổng hợp']]],
    ['Nghe và đọc', [['context', 'Xác định tình huống'], ['document', 'Nghe kèm tài liệu'], ['combined', 'Nghe–đọc tổng hợp']]],
    ['Đọc hiểu', [['grammar', 'Từ vựng và ngữ pháp'], ['expression', 'Hiểu hàm ý'], ['reading', 'Đọc tổng hợp']]]
  ],
  n2: [
    ['Ngôn ngữ', [['grammar', 'Từ vựng và ngữ pháp']]],
    ['Đọc hiểu', [['reading', 'Đọc và suy luận']]],
    ['Nghe hiểu', [['listen', 'Nắm thông tin và ý chính']]]
  ]
};

// Bối cảnh và câu hỏi gốc. Mỗi dòng có bốn lựa chọn, đáp án đứng đầu và được xáo trộn khi làm bài.
const labRows = {
  bjt: `scene|Trao đổi tại bàn kiểm tra|Hai nhân viên nhìn bản vẽ cạnh một chi tiết kim loại. Một người đang đo chi tiết bằng thước cặp.||場面に合う説明はどれですか。|図面を見ながら部品の寸法を測っています。|納品書と箱の数を照合しています。|部品を組み立てて動作を確認しています。|傷のある箇所を写真に撮っています。|Thước cặp và bản vẽ là dấu hiệu của 寸法を測る, đo kích thước. 照合 là đối chiếu, còn 動作 là trạng thái vận hành.
scene|Đón khách đến họp|Một nhân viên đứng cạnh thang máy, cầm bảng có tên công ty khách. Hai vị khách đến gần, nhìn vào bảng.||場面に合う説明はどれですか。|社員が来訪者を出迎えています。|社員が来訪者を見送っています。|来訪者が入館証を返却しています。|来訪者が荷物を預けています。|出迎える là ra đón khi khách đến. 見送る là tiễn khách lúc ra về.
reply|Xin xác nhận lịch||取引先の方からです。「恐れ入りますが、納品日を一日早めていただくことは可能でしょうか。」|どの返答が最も適切ですか。|社内で調整できるか確認し、本日中にご連絡いたします。|承知しました。手配は確認せず、予定どおり進めます。|納品日を早めていただき、ありがとうございます。|日程の件でしたら、すでに納品しております。|Khách hỏi có thể giao sớm hay không. Câu đúng cam kết kiểm tra nội bộ và báo trong ngày, phù hợp khi chưa biết có đổi lịch được.
reply|Gọi gặp người phụ trách||電話でお客様が「設計の森さんをお願いできますか」と言いました。森さんは会議中です。|どの返答が最も適切ですか。|森はただいま会議中です。戻り次第、折り返すよう申し伝えます。|森様は会議にいらっしゃいますので、お待ち申し上げます。|森にお伝えくださいますよう、お願いいたします。|会議が終わり次第、そちらから必ず電話してください。|Khi nói với khách về người trong công ty mình, dùng 森. 申し伝える là cách khiêm nhường khi nói sẽ chuyển lời.
listen|Bản vẽ trước khi gia công||先ほど送った図面ですが、寸法の修正が一か所抜けていました。正しい版を午後一時までに送ります。材料の準備は進めて構いませんが、加工は改訂版の確認後に始めてください。|先に進めてもよい作業は何ですか。|材料を準備すること|旧版に従って加工すること|改訂版を送ること|寸法を修正すること|進めて構いません cho phép chuẩn bị vật liệu. 加工 phải đợi đến sau 改訂版の確認.
listen|Chốt việc sau họp||皆さん、次回の会議は予定どおり木曜です。見積書の再提出は金曜までですが、部長の確認に半日かかります。修正案を担当している方は、水曜の正午までに私に送ってください。|修正案の担当者はいつまでに送りますか。|水曜の正午まで|木曜の会議まで|金曜の午前中まで|金曜の終業まで|Câu hỏi hỏi hạn gửi 修正案. 木曜 là lịch họp, 金曜 là hạn nộp lại báo giá.
context|Cuộc gọi từ kho|Thông tin trên màn hình: 入庫 40箱・検品済み 35箱・出荷待ち 35箱|残りの五箱は外装が破れているため、検品が終わるまでは出荷に回さないでください。|担当者が伝えていることは何ですか。|未検品の五箱は出荷を保留すること|検品済みの三十五箱も返品すること|四十箱すべてを先に出荷すること|出荷先に外装の交換を依頼すること|40 trừ 35 còn 5 thùng. 出荷に回さない yêu cầu giữ lại, chưa đưa sang khâu xuất hàng.
context|Thay đổi phòng họp|Lịch đã gửi: 14:00・第2会議室・来客3名|第二会議室の設備が故障しました。時間はそのままで、会場だけ第三会議室に変更します。来客には受付で新しい場所をご案内ください。|受付でするべきことは何ですか。|お客様を第三会議室に案内する|お客様に開始の延期を伝える|第二会議室で設備の修理を待つ|お客様に参加者数の変更を知らせる|時間はそのまま và 会場だけ xác định chỉ đổi địa điểm.
document|Chọn lô giao hàng|Phương án giao hàng\nA｜火曜午前・20個\nB｜火曜午後・30個\nC｜水曜午前・50個\nD｜水曜午後・50個|火曜の午前中に、検査用として二十個だけ必要です。残りは水曜以降でも構いません。|先に手配するのはどれですか。|A|B|C|D|Điều kiện bắt buộc là 20 chiếc vào sáng thứ Ba. C và D đủ số lượng lớn hơn nhưng đến sau hạn cần mẫu.
document|Đặt lịch kiểm tra|Khung giờ trống\nA｜月曜 10時・検査室1\nB｜月曜 15時・検査室2\nC｜火曜 10時・検査室1\nD｜火曜 15時・検査室2|検査室二には必要な測定器がありません。月曜は準備が間に合わないので、火曜にしてください。|どの枠を予約しますか。|C|A|B|D|Lọc theo hai điều kiện, thứ Ba và phòng 1. 準備が間に合わない nghĩa là không kịp chuẩn bị.
combined|Lắp máy và chạy thử|Lịch\n月曜：搬入\n火曜：設置\n水曜：試運転\n木曜：引き渡し|搬入と設置は予定どおりです。ただし検査員が水曜に来られません。試運転は翌日にずらし、引き渡しはその次の日にしてください。|引き渡しはいつになりますか。|金曜|火曜|水曜|木曜|Chạy thử chuyển từ thứ Tư sang thứ Năm. その次の日 tính từ ngày chạy thử mới, nên bàn giao thứ Sáu.
combined|Chọn người đi hiện trường|Lịch nhân sự\n林：午前のみ・資格あり\n井上：午後のみ・資格なし\n加藤：午後のみ・資格あり\n中村：終日・資格なし|現場の立ち入りは午後二時からです。今回は資格を持つ社員が必ず一人同行する必要があります。|同行者として条件を満たすのは誰ですか。|加藤|林|井上|中村|Cần có mặt buổi chiều và có chứng chỉ. 林 có chứng chỉ nhưng chỉ rảnh buổi sáng.
grammar|Điều kiện trước khi đặt hàng|部長の承認を得た（　）、正式に発注します。||（　）に入る表現はどれですか。|上で|ところで|ばかりに|一方で|Vた＋上で nghĩa là thực hiện bước sau khi đã xong bước trước. 承認を得る là nhận phê duyệt.
grammar|Xin phép kiểm tra|（　）、最新版をもう一度お送りいただけますか。||取引先への依頼に適切な表現はどれですか。|お手数をおかけしますが|お言葉に甘えまして|ご無沙汰しておりますので|お先に失礼いたしますが|お手数をおかけしますが mở lời khi nhờ người khác làm thêm một việc. お言葉に甘えて dùng khi nhận lời đề nghị giúp đỡ.
expression|Phản hồi báo giá|ご提案の条件につきましては、現状のままではお受けいたしかねます。数量を見直していただけるようでしたら、改めて検討いたします。||相手の意向は何ですか。|今の条件は受けられないが、数量が変われば再検討する|数量を問わず今回の提案を受け入れる|すぐに発注するため見積書を待っている|今後は一切提案を受け付けない|いたしかねます là lời từ chối lịch sự. ようでしたら đặt điều kiện để xem xét lại.
expression|Tạm dừng xử lý|こちらから改めてご案内するまで、申請の提出はお控えください。すでに提出された分については、個別にご連絡します。||未提出の人はどうすればよいですか。|案内があるまで提出を待つ|全員すぐに申し込む|申請書を削除して連絡する|提出済みの人と一緒に再提出する|お控えください yêu cầu tạm tránh một hành động. まで chỉ mốc phải đợi.
reading|Thông báo kiểm tra bản sửa đổi|【設計部より】\n火曜から改訂版Bを使用してください。月曜までに加工を終えた部品は再加工せず、そのまま検査へ回してください。ただし、旧版で加工を開始し、月曜までに終わらなかったものは、加工を止めて設計部に連絡してください。||旧版で加工を始め、火曜になっても作業中の部品はどうしますか。|加工を中止し、設計部に連絡する|加工を続けてから検査に回す|改訂版を見て直ちに再加工する|加工済みの部品と一緒に廃棄する|Ngoại lệ bắt đầu bằng ただし. Trường hợp đã làm xong và đang dang dở được xử lý khác nhau.
reading|Cuộc họp với nhà cung cấp|来週の訪問について、三名分の入館申請を受け付けました。身分証を受付にご提示ください。駐車場は工事中につき、車でお越しの場合は近隣の有料駐車場をご利用ください。資料は当日、お一人につき一部ずつお渡しします。||訪問者が事前に知っておくべきことは何ですか。|入館時に身分証を提示する必要がある|車で来れば構内に駐車できる|三人で資料一部を持参する|入館申請を当日にやり直す|ご提示ください yêu cầu xuất trình giấy tờ. につき trong 工事中につき nêu lý do, còn 一人につき nghĩa là mỗi người.`,
  n2: `grammar|Điều kiện mang tính nguyên tắc|慣れていない作業だからといって、安全確認を省く（　）。||（　）に入る表現はどれですか。|わけにはいかない|に違いない|にすぎない|ところだった|Vる＋わけにはいかない diễn tả không thể làm vì trách nhiệm hoặc chuẩn mực. からといって nêu lý do bị bác bỏ.
grammar|Kết quả chưa như mong đợi|新しい方法を試した（　）、作業時間はほとんど変わらなかった。||（　）に入る表現はどれですか。|ものの|ことから|に先立って|に応じて|Vた＋ものの nêu sự tương phản giữa hành động thử cách mới và kết quả.
grammar|Xác định căn cứ|利用者への調査結果（　）、サービスの内容を見直すことにした。||（　）に入る表現はどれですか。|に基づいて|にわたって|を問わず|に反して|に基づいて nêu căn cứ ra quyết định. にわたって nói về phạm vi thời gian hoặc không gian.
reading|Điều kiện đăng ký|市の講座は先着順です。ただし、前回と同じ内容を受講した方は、受付開始の一週間後から申し込めます。受付開始日は5月10日です。||前回、同じ内容を受講した人はいつから申し込めますか。|5月17日から|5月10日から|5月3日から|前回の受講者は申し込めない|ただし giới thiệu điều kiện riêng. Một tuần sau 10/5 là 17/5.
reading|Đánh giá hiệu quả|この店では、売れ残りを減らすため、夕方の値引きを早めた。廃棄は減った一方で、通常価格で買う人も減った。店長は、値引き時刻だけでなく、陳列する商品の量も見直す必要があると考えている。||店長は何を考えていますか。|値引きの時刻に加え、並べる量も見直すべきだ|廃棄が減ったので対策を終えるべきだ|商品量を変えず、値引きをやめるべきだ|早い時間の値引きが売上を必ず増やす|だけでなく…も là bổ sung. Câu cuối cho biết quan điểm của người quản lý.
reading|Khác nhau giữa hai thông báo|【図書室】返却期限を延ばすには、期限までに窓口へ連絡してください。ただし予約が入っている本は延長できません。返却のみの場合は、閉館後でも入口の箱が利用できます。||閉館後にできることは何ですか。|入口の箱に本を返す|窓口で延長を申し込む|予約のある本を延長する|箱を使って本を借りる|返却のみ tách riêng việc trả sách với thủ tục gia hạn, vốn cần liên hệ quầy.
listen|Đổi giờ xuất phát||明日の見学会は九時に駅前で集合する予定でしたが、駅前の工事でバスが止められません。集合時刻は変えずに、市役所の正面玄関前に集まってください。|明日はどこに集合しますか。|市役所の正面玄関前|駅前のバス停|駅前の工事現場|見学先の正面玄関前|時刻は変えずに nghĩa là giữ nguyên giờ. Nơi tập trung mới được nói sau đó.
listen|Thứ tự việc cần làm||コピー機の紙はもう補充しました。資料を印刷する前に、田中さんから届いた修正を反映してください。部数は前回と同じで構いません。|印刷の前に何をしますか。|修正内容を反映する|紙を補充する|印刷部数を変える|田中さんに完成版を渡す|もう補充しました báo việc đã xong. Vる前に chỉ yêu cầu phải áp dụng chỉnh sửa trước khi in.
listen|Chọn dịch vụ||このプランなら月額料金は安いですが、途中で解約すると手数料がかかります。出張が終わる来月までしか使わないので、料金が少し高くても、いつでも解約できる方を選びます。|話し手が重視していることは何ですか。|自由に解約できること|月額料金が最も安いこと|来月から利用できること|出張先で申し込めること|少し高くても cho thấy người nói chấp nhận trả hơn để ưu tiên hủy linh hoạt.`
};

const labBank = Object.fromEntries(Object.entries(labRows).map(([track, rows]) => [
  track,
  rows.split(/\n(?=[a-z]+\|)/).map((row, index) => {
    const [category, title, document, audio, question, ...answers] = row.split('|');
    const explanation = answers.pop();
    return {id: track + '-' + (index + 1), category, title, document, audio, question, answers, explanation};
  })
]));
