# QA: lề trên canvas Đồ thị (2026-12-23)

## Kết luận: PASS (0 lỗi)

## Phạm vi
- File đổi: `js/renderers/graph-nodes.js` (283 dòng; `topMargin`, `mapPoints` nhận `mt`).
- Vùng ảnh hưởng: canvas Đồ thị ở xem đơn và so sánh, dark/light, resize 1280/375. Không kiểm nhóm khác.
- Test sửa: `tests/lib/static.js` (53) và `tests/lib/graph-static.js` (G17) cho phép `[Unreleased]` có nội dung, vẫn kiểm nó đứng trên cùng và mục phiên bản mới nhất = `V.VERSION`. Test mới: `tests/lib/graph-margin.js` (M1, M2), nối vào `tests/browser-smoke.js` nhóm graph.

## Số đo (px CSS, từ mép trên canvas tới pixel vẽ đầu tiên, bằng getImageData)
| Khung | top | Đạt |
|---|---|---|
| Xem đơn 1280, tròn 8 đỉnh, dark | 20 | có |
| Xem đơn 1280, tròn, light | 20 | có |
| Xem đơn 1280, cây | 20 | có |
| Xem đơn 1280, lưới | 20 | có |
| Xem đơn 375, tròn | 20 | có |
| So sánh 1280 (BFS, DFS) | 9.0 / 9.0 | có (>= 8) |
| So sánh 375 (BFS, DFS) | 9 / 9 | có |

Không có pixel lạ ở cột đầu/cuối của canvas (không bị cắt trái/phải). Ảnh chụp xem đơn 1280, 375 và so sánh: đỉnh không chồng nhau, đọc được. Bố cục dải hàng đợi dùng `areaH = height - stripH` nên không bị đè (không đổi).

## Kiểm thử đã chạy
- `node tests/run-selftest.js`: 267 kiểm tra, 267 đạt, 0 lỗi.
- `node --experimental-websocket tests/browser-smoke.js --only=graph`: 0 FAIL, gồm M1-single, M2-compare, G15-err (console không có error).
- Rà tĩnh `graph-nodes.js` nằm trong selftest (< 300 dòng, không console/import).

## Ghi chú
- Xem đơn đo 20px, sát cận trên của khoảng yêu cầu 14-20 (developer tính 18). Test M1 dùng khoảng 14-20 nên đổi renderer vài px có thể làm FAIL; chấp nhận.
- Không kiểm mép dưới bằng pixel (dải hàng đợi vẽ ở đó); lề dưới không đổi.

## Checklist kiểm tay
- Xem đơn BFS tròn 8 đỉnh: chữ "s" cách mép trên rõ ràng, không dính viền thẻ.
- Khung so sánh: "s" không chạm mép; đỉnh không đè nhau ở 375px.
- Đổi theme và kéo giãn cửa sổ: bố cục co giãn bình thường.
