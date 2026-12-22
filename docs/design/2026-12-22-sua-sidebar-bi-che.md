# Sửa lỗi: mục cuối sidebar bị thanh điều khiển che

## Nguyên nhân (đã xác nhận)
- Desktop (>= 1024px): `#sidebar` sticky, cao `100vh - 96px`, cuộn riêng; đáy vùng cuộn nằm dưới `#control-bar` (fixed, z 20) và sidebar chỉ có `p-4` nên mục cuối không cuộn lên khỏi thanh. `#main-area` đã có chỗ chừa, sidebar thì chưa.
- < 1024px: drawer `fixed; top:0; bottom:0; z-index:40` nằm TRÊN thanh điều khiển (z 20) và backdrop (z 30) -> không bị che; chỉ cần vùng an toàn đáy.
- `#step-panel` đã dùng `bottom: var(--ctrl-h)` nên kết thúc phía trên thanh điều khiển 1 hàng; mobile thì panel toàn màn hình z 50, phủ lên thanh. Không cần sửa.

## Cách sửa (`css/controls.css`)
- Biến mới `--ctrl-clear: 7.5rem`, dùng chung cho `#main-area` (giá trị cũ, hành vi không đổi) và `#sidebar`.
- `#sidebar { padding-bottom: calc(1rem + env(safe-area-inset-bottom)) }`; từ 1024px: `calc(var(--ctrl-clear) + env(safe-area-inset-bottom))`. Selector id thắng class `p-4` của Tailwind. Không phụ thuộc số thuật toán.

## Tiêu chí cho QA
- B1: cuộn sidebar xuống cuối ở 1280px, 1024px: mục Radix Sort hiện trọn, cách mép trên thanh điều khiển >= 16px.
- B2: tương tự ở 768px và 375px (mở drawer, cuộn hết): mục cuối hiện trọn, không bị che.
- B3: không xuất hiện cuộn ngang ở sidebar/trang.
- B4: `#main-area` không đổi (padding-bottom vẫn 7.5rem).
- B5: drawer mobile mở/đóng bình thường (nút mở, nút X, backdrop).
- B6: panel "Tất cả các bước" không đổi, dòng cuối hiện trọn ở desktop.

## Rủi ro
- Thanh điều khiển xuống 2 hàng ở khoảng 640-1023px cao hơn 7.5rem là không xảy ra ở desktop (>= 1024px, nơi sidebar bị che); nếu sau này thanh cao hơn 7.5rem ở lg thì tăng `--ctrl-clear`.
