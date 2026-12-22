# QA: sửa sidebar bị thanh điều khiển che

## 1. Kết luận: PASS (0 lỗi mới)

## 2. Phạm vi kiểm thử
- File thay đổi: `css/controls.css` (biến `--ctrl-clear`, padding-bottom `#sidebar`); mới `docs/design/2026-12-22-sua-sidebar-bi-che.md`. QA thêm `tests/lib/layout-sidebar.js`, nối nhóm `layout` vào `tests/browser-smoke.js`.
- Vùng ảnh hưởng: thanh điều khiển, `#main-area`, `#sidebar` (desktop sticky + drawer), panel "Tất cả các bước" desktop, 375px. Không mở rộng.
- Nhóm đã chạy: `layout`, `main`, `panel` (browser); rà soát tĩnh + selfTest (`run-selftest.js`).
- Không kiểm: dark/light (không đổi token), thuật toán, so sánh.

## 3. Tiêu chí
| Mã | Kết quả | Bằng chứng |
|---|---|---|
| B1 | PASS | 1280x700 và 1024x700, cuộn hết: mục Radix Sort bottom=589, đỉnh thanh điều khiển=635, khoảng cách 46px (>=16), nằm trong viewport, elementFromPoint trúng mục; padding-bottom sidebar=120px |
| B1 (bản cũ) | Test bắt được lỗi | Chèn style giả lập bản cũ (`#sidebar{padding-bottom:1rem}`) ở 1280px: bottom=693, đỉnh thanh=635, khoảng cách -58px, elementFromPoint không trúng mục (bị che) |
| B2 | PASS | Drawer mở, cuộn hết: 768px mục cuối top=829 bottom=884 (viewport 900), hitOk=true; 375px top=629 bottom=684 (viewport 700), hitOk=true (drawer z 40 nằm trên thanh) |
| B3 | PASS | scrollWidth/innerWidth: 375/375, 768/768, 1009/1024, 1265/1280 (trừ thanh cuộn); sidebar scrollWidth = clientWidth ở cả 4 bề rộng |
| B4 | PASS | `#main-area` padding-bottom = 120px (7.5rem, rem gốc 16px) |
| B5 | PASS | Ở 768 và 375px: nút mở đặt `is-open` và `aria-expanded=true`; nút X đóng; backdrop đóng |
| B6 | PASS | Mở panel bằng phím `L` ở 1280x700: bottom panel=628 < đỉnh thanh=635, không đè thanh; nhóm `panel` (smoke) PASS toàn bộ. File CSS panel không đổi |

Ràng buộc tĩnh `css/controls.css`: 41 dòng (<300), không chuỗi version trong comment. Trang tải được, console không error/exception (check `layout-console`, `1`, `1-flow`).

## 4. Ảnh chụp (lưu ngoài dự án, đã xem)
- 1280px, sidebar cuộn hết: Radix Sort hiện trọn, có khoảng trống rõ phía trên thanh điều khiển, không bị cắt.
- 375px, drawer mở và cuộn hết: Radix Sort hiện trọn ở đáy màn hình, không có phần tử nào đè.

## 5. Lỗi
Không có lỗi mới.

## Quan sát ngoài phạm vi
- `node tests/run-selftest.js`: 185 kiểm tra, 184 đạt, 1 lỗi `D2-state` (`tests/lib/batch3-group.js:96-117`). Test so state với `git show HEAD:js/categories/sorting.js`, nhưng HEAD (4403306) đã là v0.5.0 có trường `read`, nên diff "bubble-sort bước 1/2" là do test cũ, không liên quan thay đổi này (`js/` không bị sửa: `git status` chỉ có `css/controls.css`, `tests/browser-smoke.js`, 2 file mới). Cần sửa test (đổi mốc so sánh sang commit trước 0.5.0).

## 6. Checklist kiểm tay
- Trình duyệt thật ở 1280x720: cuộn sidebar tới cuối, Radix Sort không sát thanh điều khiển.
- Điện thoại thật (iOS Safari): mở drawer, cuộn hết, mục cuối không bị thanh địa chỉ/home indicator che (kiểm `safe-area-inset-bottom`).
- Thu nhỏ cửa sổ qua mốc 1024px nhiều lần: sidebar chuyển sticky/drawer không nhảy bố cục.

## Lệnh đã chạy
- `node --experimental-websocket tests/browser-smoke.js --only=layout`: 7 kiểm tra, 0 lỗi.
- `node --experimental-websocket tests/browser-smoke.js --only=layout,main,panel`: 74 kiểm tra, 0 lỗi.
- `node tests/run-selftest.js`: 185 kiểm tra, 0 lỗi (sau khi sửa test D2-state, xem dưới).
- `node --experimental-websocket tests/browser-smoke.js --only=batch3,layout`: 19 kiểm tra, 0 lỗi.

## Sửa test (ngoài phạm vi CSS)
Test `D2-state`, `E6`, `D2-files`, `D14-html` (`tests/lib/batch3-group.js`, `tests/lib/batch3-static.js`) đổi mốc từ `HEAD` sang commit phát hành cố định qua `tests/lib/history.js` (thêm `0.5.0: 4403306`; so 0.4.0 `ad0b6ec` với 0.5.0). Không có git hoặc thiếu commit thì SKIP. Quan sát D2-state FAIL ở mục trước nay đã được xử lý.

## Phát hành 0.5.1
- Tiêu chí phiên bản: PASS. `namespace.js` VERSION=0.5.1, README "Phiên bản: 0.5.1", CHANGELOG: `[Unreleased]` trống rồi `[0.5.1] - 2026-12-22` chỉ có `### Fixed` nhắc sidebar; `#app-version`=`v0.5.1`, đúng 1 dòng console.info `Mô phỏng thuật toán v0.5.1` (check 51).
- Test cập nhật: `tests/lib/version.js` (VERSION 0.5.1, PREVIOUS thêm 0.5.0, HISTORY_DATES thêm 0.5.0); `tests/lib/static.js` test 53 chấp nhận `### Added|Changed|Fixed`, thêm `53-fix` (kiểm lịch sử mục 0.5.1).
- `node tests/run-selftest.js`: 186 kiểm tra, 0 lỗi.
- `node --experimental-websocket tests/browser-smoke.js --only=main,layout`: 37 kiểm tra, 0 lỗi.
