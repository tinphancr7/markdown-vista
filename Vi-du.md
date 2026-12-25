# Sổ tay Markdown

Đây là **Markdown Vista**. Dùng `Aa` để đổi giao diện hoặc chọn **Chia đôi** để vừa viết vừa xem trước.

> [!TIP]
> Bấm **Mục lục** để nhảy giữa các phần. Gõ `[TOC]` trên một dòng riêng để chèn mục lục vào bài.

## Lịch đọc sách

| Tên sách | Thể loại | Số trang | Trạng thái |
| --- | --- | ---: | --- |
| Dế Mèn phiêu lưu ký | Truyện dài | 144 | Đã đọc |
| Mắt biếc | Tiểu thuyết | 304 | ==Đang đọc== |
| Đất rừng phương Nam | Phiêu lưu | 336 | Chưa đọc |

## Tính thời gian đọc

Nếu mỗi ngày đọc $r$ trang, số ngày để đọc hết $n$ trang là $\lceil n/r \rceil$.

```typescript
function soNgay(trang: number, moiNgay = 20) {
  return Math.ceil(trang / moiNgay)
}

console.log(soNgay(304)) // 16
```

## Sơ đồ Mermaid

```mermaid
flowchart LR
  A[Chọn sách] --> B[Đọc mỗi ngày]
  B --> C{Đọc xong?}
  C -->|Chưa| B
  C -->|Rồi| D[Ghi cảm nhận]
```

## Công thức KaTeX

$$
\sum_{k=1}^{n} k = \frac{n(n+1)}{2}
$$

## Ghi chú

- [x] Chọn sách tháng này
- [ ] Viết cảm nhận ngắn[^1]
- [ ] Xem lại [lịch đọc](#lịch-đọc-sách)

Định dạng nhanh với ~~gạch ngang~~, ==tô sáng==, H~2~O và x^2^.

[^1]: Chọn một chi tiết đáng nhớ và giải thích vì sao bạn thích nó.
