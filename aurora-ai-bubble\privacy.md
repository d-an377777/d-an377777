# Riêng tư — AURORA AI Bubble

- Phụ đề, ghi chú và thẻ học được lưu trong `localStorage` của NIHONGO AURORA trên thiết bị.
- Extension chỉ đọc caption đang hiển thị; không ghi âm hoặc lấy audio track.
- Dịch MyMemory mặc định tắt. Khi bạn bấm đồng ý, từng câu Nhật được gửi qua HTTPS đến `api.mymemory.translated.net`. Tên video, URL, âm thanh và lịch sử không được gửi bởi yêu cầu dịch.
- Gói chuyển câu từ extension sang Aurora đi trong URL fragment; trình duyệt không gửi fragment kèm HTTP request và ứng dụng xoá nó khỏi thanh địa chỉ sau khi nhập.
- Không có AI API, API key, cloud sync hoặc thanh toán được kích hoạt.
- Xoá dữ liệu bằng cách xoá câu/thẻ trong sổ tay, hoặc xoá dữ liệu trang Aurora trong cài đặt Safari. Hãy xuất JSON trước nếu cần bản sao.
