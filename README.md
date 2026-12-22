# Mô phỏng thuật toán

Phiên bản: 0.5.1 (xem [CHANGELOG.md](CHANGELOG.md))

Web app mô phỏng từng bước hoạt động của các thuật toán, có giải thích tiếng Việt, tô sáng mã giả
và so sánh nhiều thuật toán trên cùng một bộ dữ liệu. Giai đoạn hiện tại: nhóm **Sắp xếp**.
Chỉ dùng HTML, CSS, JavaScript thuần (Tailwind, Lucide, Google Fonts qua CDN), không cần bước build.

## Cách chạy
Nhấp đúp `index.html` để mở bằng trình duyệt (Chrome, Edge, Firefox bản mới). Cần Internet để tải CDN.

## Tính năng
- Tab nhóm thuật toán (Sắp xếp đang dùng; Tìm kiếm, Đồ thị, Tìm đường: sắp ra mắt).
- Dữ liệu đầu vào: kích thước 5–200, 4 kiểu (ngẫu nhiên, gần sắp xếp, đảo ngược, ít giá trị khác nhau), nhập tay có kiểm tra.
- Chọn 1–6 thuật toán. Xem đơn: canvas cột, mã giả tô sáng, giải thích và lịch sử 10 bước, thẻ độ phức tạp, bộ đếm.
- So sánh: lưới khung, đồng hồ chung, huy hiệu thứ hạng, bảng tổng kết.
- Xem tất cả các bước (xem đơn): nút phóng to cạnh "10 bước gần nhất" mở panel bên phải (không che canvas), danh sách cuộn ảo chịu được hàng chục nghìn bước, lọc theo loại bước (do nhóm khai báo), tùy chọn hiện cả bước chưa chạy, bấm một bước để tua tới đó, nút "Về bước hiện tại".
- Điều khiển Play/Pause/Tới/Lùi/Reset, tốc độ 1–200 bước/giây, timeline; giao diện tối/sáng; responsive tới 375px.

## Thuật toán hiện có
| Thuật toán | Độ phức tạp TB | Ổn định |
|---|---|---|
| Bubble Sort (dừng sớm) | O(n²) | Có |
| Quick Sort (Lomuto, pivot giữa) | O(n log n) | Không |
| Cocktail Shaker Sort (hai chiều, dừng sớm) | O(n²) | Có |
| Selection Sort | O(n²) | Không |
| Insertion Sort (dịch bằng phép ghi) | O(n²) | Có |
| Shell Sort (dãy Knuth 1, 4, 13, 40, 121) | O(n√n) | Không |
| Merge Sort (top-down, mảng tạm không hiển thị) | O(n log n) | Có |
| Heap Sort (max-heap) | O(n log n) | Không |
| Counting Sort (bản ổn định, mảng đếm/mảng tạm không hiển thị) | O(n + k) | Có |
| Radix Sort (LSD cơ số 10, 10 nhóm không hiển thị) | O(d·(n + k)) | Có |

## Phím tắt
| Phím | Hành động |
|---|---|
| Space | Phát / Tạm dừng |
| ← | Lùi 1 bước |
| → | Tới 1 bước |
| R | Reset |
| L | Bật/tắt danh sách tất cả các bước (chỉ ở xem đơn) |
| Esc | Đóng danh sách tất cả các bước |

Phím tắt không hoạt động khi đang gõ trong ô nhập hoặc kéo thanh trượt.

## Cấu trúc thư mục
```
index.html, README.md, CHANGELOG.md
css/            tokens, base, layout, views, controls, step-panel (nạp theo đúng thứ tự này)
js/core/        namespace, utils, stats, registry, player (Player + Clock), selftest
js/categories/  sorting.js, upcoming.js (nhóm "Sắp ra mắt")
js/renderers/   array-bars.js
js/algorithms/sorting/  bubble.js, quick.js, cocktail.js, selection.js, insertion.js, shell.js, merge.js, heap.js, counting.js, radix.js
js/ui/          view-utils, controls, sidebar, step-model, virtual-list, step-panel, single-view, compare-view
js/app.js
tests/          công cụ kiểm thử (QA)
docs/           specs, design, qa
```
Kiến trúc "ghi bước rồi phát lại": thuật toán là `function*` sinh các step, app thu hết step trước,
Player/Clock phát lại, renderer của nhóm vẽ trạng thái. Chi tiết xem `CLAUDE.md` và `docs/specs/`.

## Thêm thuật toán
1. Tạo `js/algorithms/<nhóm>/<tên>.js`, gọi `AlgoSim.register({ id, category, name, complexity, stable, inPlace, description, pseudocode, run: function* (input) {...} })`.
2. Thêm một thẻ `<script>` vào `index.html` (sau các thuật toán hiện có, trước `js/ui/`).

Mỗi step có `type`, `line` (dòng mã giả) và `msg` (giải thích tiếng Việt).

Khai báo nhóm có thêm trường tùy chọn `stepFilters: [{ id, label, types: [...] }]` để panel "Tất cả các bước" lọc theo loại bước (mỗi `types` phải thuộc `stepTypes` của nhóm).

## Kiểm thử
- Trong console trình duyệt: `AlgoSim.selfTest()`.
- Mở `index.html?selftest` để tự chạy selfTest khi tải trang.
- Dòng lệnh: `node tests/run-selftest.js` (logic + rà soát tĩnh, do QA cung cấp).
- Giao diện: `node --experimental-websocket tests/browser-smoke.js` (Chrome/Edge headless, cần Internet).

## Phiên bản
Theo Semantic Versioning `MAJOR.MINOR.PATCH`: MAJOR (hoặc MINOR trong giai đoạn 0.x) khi đổi interface;
MINOR khi thêm thuật toán/nhóm/tính năng; PATCH khi sửa lỗi hoặc chỉnh giao diện nhỏ.
Khi tăng phiên bản, sửa đồng thời `AlgoSim.VERSION` trong `js/core/namespace.js` (nguồn duy nhất),
dòng "Phiên bản" trong README.md, và thêm mục mới trong CHANGELOG.md.
