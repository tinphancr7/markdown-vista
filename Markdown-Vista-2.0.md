# Markdown Vista 2.0

Chọn **Chia đôi** để viết và xem kết quả ngay trong một tab. Khi muốn đọc liền mạch, bấm **Đọc** rồi nhấn `Esc` để trở về.

> [!TIP]
> Mở **Mục lục**, gõ `so do` và nhấn Enter. Bạn có thể tìm tiêu đề tiếng Việt mà không cần gõ dấu.

## Tùy chỉnh góc đọc

Trong **Aa**, chọn giao diện và cỡ chữ phù hợp. Thử **Giấy ngà** để đọc truyện hoặc **Theo Orca** để đổi màu cùng ứng dụng.

| Thao tác | Cách dùng |
| --- | --- |
| Chia lại hai khung | Kéo vạch ngăn, nhấp đúp để chia đều |
| Chép liên kết | Di chuột vào tiêu đề và bấm biểu tượng mắt xích |
| Xem bài khi ngoại tuyến | Chọn **Xuất HTML** để lưu một bản độc lập |

## Sơ đồ hành trình

Bấm vào sơ đồ để mở rộng. Dùng con lăn để phóng to, kéo để di chuyển và nhấn `0` để xem vừa khung.

```mermaid
flowchart LR
  A[Ghi ý tưởng] --> B[Viết bản nháp]
  B --> C[Đọc lại]
  C --> D[Xuất HTML]
```

## Ước tính thời gian đọc

Một bài có $n$ từ, đọc với tốc độ $v$ từ mỗi phút, sẽ mất khoảng $\lceil n/v \rceil$ phút.

```typescript
function thoiGianDoc(soTu: number, tocDo = 200) {
  return Math.ceil(soTu / tocDo)
}

console.log(thoiGianDoc(1250)) // 7 phút
```

<details>
<summary>Thử ngắt dòng và thu gọn code</summary>

Di chuột lên ba nút trong thanh đầu khối code để xem chức năng. Bạn có thể bật số dòng trong **Aa**.

</details>

## Trước khi chia sẻ

- [x] Kiểm tra các dấu trong “Mắt biếc”, “Đà Lạt”, “chuyện kể”.
- [ ] Xem lại [sơ đồ](#sơ-đồ-hành-trình).
- [ ] Lưu bản HTML để đọc trên trình duyệt.
