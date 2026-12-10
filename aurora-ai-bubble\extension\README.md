# Cài đặt Safari extension (iOS)

Đây là mã nguồn extension dùng Safari Web Extensions. Trên iPhone, Safari extension phải được đóng gói trong một ứng dụng iOS; không thể cài riêng thư mục này hoặc cài trực tiếp từ trang web.

## Cài đặt để phát triển

1. Trên Mac có Xcode, chọn **File → New → Project → Safari Extension App**, đặt tên `AuroraBubble`.
2. Chọn iOS app host và Safari Web Extension target. Giữ bundle identifiers do Xcode tạo.
3. Thay nội dung `Resources/manifest.json`, `popup.html`, `popup.css`, `popup.js`, `background.js` bằng file cùng tên tại thư mục này; thêm `content.js` vào extension target.
4. Đổi host `https://nihongo-nihongo6.vercel.app/ai-bubble/*` trong manifest nếu site Aurora dùng domain khác.
5. Build trên iPhone hoặc simulator. Mở app host một lần; vào **Cài đặt → Safari → Tiện ích mở rộng** và bật AURORA. Khi xem video trong Safari, chọn **aA → Quản lý tiện ích mở rộng** để cấp quyền cho trang đó.

Safari/iOS yêu cầu host app và quyền người dùng theo từng website. Chưa có file Xcode/IPA được ký trong repository vì môi trường này không có Xcode, iPhone simulator hay chứng chỉ Apple để build và kiểm thử trên thiết bị.

## MVP hoạt động

- Bong bóng thu gọn, kéo thả, bám cạnh, đổi độ trong suốt và mở bảng điều khiển.
- Đọc caption YouTube đang hiển thị và cue phụ đề của HTML `<video>` khi trang cho phép truy cập.
- Đổi hiển thị Nhật/Việt; phát lại câu bằng giọng đọc của iOS.
- Gửi một câu sang sổ tay Aurora. Câu được chuyển qua URL fragment và fragment được xoá sau khi nhập.
- Dịch một câu bằng MyMemory chỉ sau thao tác đồng ý; câu gửi qua HTTPS, tối đa 450 byte mỗi dòng và chặn ở 3.800 ký tự/ngày trong extension. Dịch tự động mặc định tắt.

## Giới hạn thật

- Không nhận dạng âm thanh khi video không có phụ đề; không thu âm thanh của ứng dụng khác.
- Không hiện trên ứng dụng YouTube/Netflix/TikTok riêng. Bong bóng chỉ nằm trong tab Safari nơi extension được cấp quyền.
- DRM, video trong iframe khác origin, trang chặn extension và livestream không có captions có thể không đọc được.
- Dịch máy là translation memory/MT, không phải AI hiểu ngữ cảnh; cần rà lại kính ngữ, tiếng lóng và chủ thể bị lược.
- Extension chưa được đóng gói App Store; cần Mac/Xcode và kiểm thử thiết bị để hoàn tất phân phối.
