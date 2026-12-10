# Đồng bộ tiến độ để ôn cùng trợ lý

Độc lập với tính năng **Đồng bộ Google Sheets** cũ. Bản tóm tắt chỉ chứa số liệu Study Lab của BJT và N2, cùng điểm theo dạng câu của bài thử BJT gần nhất. Không gửi sổ tay, nội dung câu hỏi, đáp án, clip, nhạc hoặc mã sao lưu cũ. Không thay thế dữ liệu học. Website không nhận bản ghi từ Google, và Google Script không công bố dữ liệu đã ghi.

## Cấu hình một lần

1. Tạo một Google Sheet trong **My Drive** của mình, kiểm tra **Quyền truy cập chung → Hạn chế** và không chia sẻ link công khai.
2. Từ Sheet mở **Tiện ích mở rộng → Apps Script**. Dán `Code.gs` từ thư mục này vào dự án mới, không dán đè lên script sao lưu cũ. Lưu rồi chạy `setupBabySync` một lần (hoặc tải lại Sheet và chọn menu **NIHONGO AURORA → Thiết lập / xem mã ghép**). Google có thể yêu cầu cho phép script dùng Google Sheets; mã chỉ mở ID của bảng tính đã thiết lập.
3. Ở script chọn **Deploy → New deployment → Web app**. Chạy với tư cách chính mình; mục truy cập endpoint chọn **Anyone**. Điều này chỉ mở địa chỉ nhận, **không công khai bảng tính**. Script chỉ ghi sau khi kiểm tra chữ ký bằng mã ghép; không có chức năng đọc/trả về bản ghi. Nếu tài khoản không cho triển khai kiểu này, không đổi quyền của Sheet.
4. Trong Vercel đặt `AURORA_PROGRESS_GOOGLE_EXEC` thành URL `/exec`, và biến môi trường bí mật `AURORA_PROGRESS_PAIRING_KEY` thành mã ghép, chỉ cho môi trường cần sử dụng. Không bỏ mã vào repo, ảnh, chat hoặc URL. Triển khai lại.
5. Mở đúng trang web đang có tiến độ, bấm **Ôn cùng trợ lý**, kiểm tra bản tóm tắt, nhập mã ghép và bấm **Bật chia sẻ & đồng bộ**. Đợi thông báo thành công và kiểm tra hai dòng BJT J2 / JLPT N2 trong Sheet. Lặp bước 5 trên thiết bị khác nếu cần. Mỗi thiết bị có hai dòng riêng; không ghi đè máy khác.
6. Chia sẻ **đường dẫn Sheet trong chat riêng với trợ lý** (không gửi mã). Trợ lý đọc tóm tắt bằng quyền Google Drive đã kết nối. Bấm **Ngừng chia sẻ trên máy này** để ngừng gửi. Dữ liệu đã gửi vẫn nằm trong Sheet và có thể xoá ở đó.

Đoạn đồng bộ chạy khi mở web, có mạng. Với dữ liệu đã học trước đó, lần đầu gửi trực tiếp từ trình duyệt đang lưu tiến độ. Không nên đổi địa chỉ website chỉ để đồng bộ.
