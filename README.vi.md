# Markdown Vista

[English](README.md)

Đọc, tra cứu và soạn Markdown ngay trong Orca. Plugin chạy hoàn toàn ngoại tuyến, có giao diện tiếng Việt và tiếng Anh.

## Tính năng

- **Xem trước** theo phong cách GitHub: tiêu đề, bảng, khối ghi chú, chú thích, mã emoji, front matter, HTML thường gặp trong README, công thức KaTeX và sơ đồ Mermaid.
- **Chia đôi** với khung soạn có tô màu, cuộn đồng bộ và thanh chia kéo được. Nếu agent sửa file khi bạn đang gõ, con trỏ và lịch sử hoàn tác vẫn giữ nguyên. Nhấp đúp vào bản xem để tới đúng dòng nguồn.
- **Thanh định dạng** phía trên khung soạn: tiêu đề, in đậm, danh sách, trích dẫn, liên kết, bảng, code và sơ đồ. Thanh này cho biết định dạng tại con trỏ và có thể ẩn đi.
- **Sơ đồ không nhấp nháy.** Khi bạn sửa sơ đồ Mermaid, bản vẽ gần nhất được giữ lại và dòng bị lỗi được chỉ rõ. Phóng to sơ đồ để lưu thành PNG hoặc SVG.
- **Checklist** tick được ngay trong bản xem trước, hoàn tác bằng Ctrl+Z.
- **Tìm kiếm** trong bản xem hoặc trong mã nguồn. Gõ không dấu vẫn tìm được chữ có dấu.
- **Mục lục** có ô tìm, thu gọn từng cấp và đánh dấu mục đang đọc. Viết `[TOC]` trên một dòng riêng để chèn mục lục. Sau khi bấm liên kết, nút **Quay lại** đưa bạn về chỗ vừa đọc. Cuối mục lục có số từ và thời gian đọc.
- **Đọc tập trung**, sáu bảng màu, gồm cả Nord và tương phản cao, hoặc theo màu của Orca. Chọn được phông không chân, có chân hoặc đơn cách, cỡ chữ, giãn dòng và độ rộng trang.
- **Khối code** có nút sao chép, ngắt dòng, thu gọn và số dòng.
- **Xuất** thành một file HTML kèm phông chữ, công thức và sơ đồ, nền sáng hoặc tối. Ảnh trực tuyến được giữ dưới dạng liên kết và tải khi mở trang. Mở trong trình duyệt để in hoặc lưu PDF. Cũng có thể chép tài liệu kèm định dạng để dán vào Word hoặc Google Docs.

## Cách dùng

Mở file `.md`, `.markdown`, `.mdown` hoặc `.mdx`, rồi chọn **Markdown Vista** trên thanh chuyển chế độ xem, cạnh Source. Markdown Vista nhớ bạn đang dùng chế độ chia đôi và mục lục hay không.

| Phím | Thao tác |
| --- | --- |
| Alt+1, Alt+2, Alt+3 | Xem trước, Chia đôi hoặc Đọc |
| Ctrl+F | Tìm kiếm |
| Enter, Shift+Enter | Kết quả sau hoặc trước |
| Ctrl+Z, Ctrl+Y | Hoàn tác hoặc làm lại |
| Alt+← | Quay lại chỗ vừa đọc |
| Ctrl+B, Ctrl+I, Ctrl+K | In đậm, in nghiêng hoặc chèn liên kết khi soạn |
| Tab, Shift+Tab | Lùi mục danh sách vào hoặc ra. Nhấn Esc rồi Tab để rời khung soạn |
| Esc | Đóng bảng đang mở hoặc thoát chế độ đọc |
| +, −, 0, phím mũi tên | Phóng to và di chuyển sơ đồ |
| ? | Xem tất cả phím tắt |

Trên macOS, dùng ⌘ thay cho Ctrl, ⌥ thay cho Alt và ⇧⌘Z để làm lại.

Giao diện tự theo ngôn ngữ của Orca. Để tự chọn, mở **Aa** → **Ngôn ngữ**. Các ngôn ngữ khác tiếng Việt sẽ dùng tiếng Anh. Thanh định dạng, số dòng và bố cục khung soạn nằm trong **Aa** → **Khung soạn**.

## Giới hạn từ Orca

- Orca luôn mở file `.md` bằng trình soạn của mình trước. Plugin không thể tự đặt làm mặc định.
- Plugin không được đọc file khác hay dùng mạng, nên ảnh cục bộ và ảnh trực tuyến hiện dưới dạng nhãn. Ảnh nhúng dạng dữ liệu PNG, JPEG, GIF hoặc WebP vẫn hiển thị.
- Không mở được liên kết đến file khác, nhưng có thể chép đường dẫn. Liên kết web mở trong trình duyệt.

Plugin không bao giờ chạy code trong tài liệu. Thành phần MDX hiện dưới dạng chữ.

## Quyền

Plugin nhận tài liệu bạn mở và gửi lại phần bạn chỉnh sửa. Quyền `storage:own` dùng để nhớ chế độ xem và tùy chọn giao diện. Plugin không chạy nền và không truy cập thư mục của bạn.

Cần Orca Desktop từ 1.4.248, có bật khung plugin cách ly.

## Giấy phép

[MIT](LICENSE). Thư viện và phông chữ đi kèm được liệt kê trong [THIRD-PARTY.txt](THIRD-PARTY.txt).
