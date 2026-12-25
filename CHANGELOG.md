# Changelog
Mọi thay đổi đáng chú ý của dự án được ghi tại đây. Định dạng theo Keep a Changelog, phiên bản theo Semantic Versioning.

## [Unreleased]

## [0.14.1] - 2026-12-24
### Fixed
- Thông tin độ phức tạp của 3 thuật toán cho khớp với code đang chạy và ký hiệu nhất quán: Prim ghi O(E²) (hàng đợi ưu tiên là mảng sắp xếp; O(E log E) khi dùng heap nêu trong mô tả), Quick Sort ghi bộ nhớ O(log n) – O(n), Radix Sort thống nhất ký hiệu d, k và bộ nhớ O(n + k). Không đổi hành vi thuật toán.

## [0.14.0] - 2026-12-24
### Added
- Mục "Tìm hiểu thêm" trong thẻ thông tin ở xem đơn cho cả 30 thuật toán: Ý tưởng kèm ví dụ đời thường, Cách chạy, Điểm mạnh / điểm yếu, Khi nào nên dùng. Mặc định thu gọn, giữ trạng thái mở/đóng khi đổi thuật toán trong phiên.
- Trường `explain` tùy chọn trong `AS.register`, được kiểm bởi `AS.checkExplain` (`js/core/explain-check.js`); thêm `css/explain.css`.

### Changed
- Sửa comment khởi tạo h trong Shell Sort cho đúng hành vi (không đổi code).

## [0.13.1] - 2026-12-24
### Fixed
- Lỗi console `Cannot read properties of null (reading 'steps')` khi panel "Tất cả các bước" đã mở rồi đóng (cuộn > 0), chuyển sang so sánh hoặc bỏ chọn hết rồi đổi kích thước cửa sổ: `fillRow` bỏ qua khi không còn nguồn, `detach` đưa danh sách về rỗng.
- Nhãn kích thước lệch slider và dữ liệu sau nhập tay (dưới min hoặc lệch bước): slider được kẹp và làm tròn theo step; "Tạo mới", đổi kiểu, kéo slider luôn đồng bộ nhãn với kích thước dữ liệu sinh ra.
- Tương phản màu lưới Tìm đường: `--grid-cost-mark` (dark, light) và `--grid-path` (dark).

## [0.13.0] - 2026-12-24
### Added
- Nhóm Tìm đường đợt 2: Greedy Best-First Search (`greedy-best-first`, hàng đợi ưu tiên theo h, mỗi ô vào một lần, không bảo đảm đường ngắn nhất) và Depth-First Search (`grid-dfs`, ngăn xếp, đánh dấu khi lấy ra, có `skip`).
- Mục legend "Số trên ô: h (Manhattan tới E)" (`cell-num-h`); hai ca kiểm thử nhóm P14 `SE/../..` và P15 `.../.#./.#E/.#./S#./...`.

### Changed
- `priority` thêm `'lifo'` (DFS) và luật mở ô theo `priority` (`'h'` chỉ mở ô chưa thăm); `AS.gridMsg` thêm mode `greedy`, `dfs`; renderer hiện f khi `priority` là `g+h` hoặc `h`, ngược lại hiện g.
- Nhãn legend `cell-num-g` đổi thành "Số trên ô: g (từ S)"; chuỗi step của BFS, Dijkstra, A* không đổi; `core/` và `ui/` không đổi.

## [0.12.0] - 2026-12-24
### Added
- Nhóm Tìm đường trên lưới ô vuông (4 hướng, tường, ô chi phí 2–9): BFS (`grid-bfs`, bỏ qua chi phí), Dijkstra, A* (Manhattan); cả ba dừng khi lấy E ra khỏi tập mở.
- Dữ liệu: số cột lẻ 9–41, hàng tự tính; 5 kiểu (Trống, Tường ngẫu nhiên, Mê cung có vòng, Địa hình có chi phí, Không có đường); nhập tay một dòng với `/` ngăn hàng (`S`, `E`, `#`, `.`, chữ số 1–9, tối đa 25×41) kèm lỗi và ghi chú không có đường.
- Step `open`, `close`, `skip`, `check`, `found`, `notFound`, `path`; bộ đếm "Ô đã duyệt", "Ô kề đã xét", "Lượt vào tập mở"; bộ lọc "Duyệt ô", "Tập mở", "Xét ô kề", "Kết quả"; thẻ thông tin "Dùng chi phí ô", "Bảo đảm chi phí nhỏ nhất", "Dùng heuristic"; cột bảng tổng kết "Chi phí đường đi", "Số ô trên đường", "Kết luận".
- Renderer `grid-cells` (`AS.gridStyle`) vẽ lưới, tập mở/đã duyệt, đường đi nối tâm ô, số g hoặc f, dấu X khi không có đường.
- `AS.gridData`, `AS.gridGen`, `AS.gridRef`, `AS.gridMsg`, `AS.gridState`, `AS.gridTest`.

### Changed
- `upcoming.js` không còn nhóm nào (không còn tab "Sắp ra mắt"); `core/` và `ui/` không đổi.

## [0.11.0] - 2026-12-23
### Added
- Trọng số cạnh cho nhóm Đồ thị: mọi đồ thị có trọng số nguyên 1–9 (mảng `weights` song song `edges`, sinh tất định từ cấu trúc đồ thị, không tiêu thụ luồng ngẫu nhiên); nhập tay `0-1:5` (thiếu `:w` thì bằng 1) kèm thông báo lỗi và ghi chú trùng cạnh khác trọng số; nhãn số trên cạnh ở mọi thuật toán.
- Minimum Spanning Tree (Prim, hàng đợi ưu tiên bản lazy, tie-break `(w, u, v)`) và Minimum Spanning Tree (Kruskal, sắp cạnh + union-find, dừng khi đủ n − 1 cạnh); đồ thị không liên thông cho rừng khung; chỉ đồ thị vô hướng.
- Step `accept`, `reject` (trường `u, v, w`); bộ lọc "Nhận / loại cạnh"; thẻ thông tin "Dùng trọng số"; legend "Cạnh cây khung", "Cạnh bị loại", "Cạnh trong hàng đợi ưu tiên", "Trọng số" (chỉ hiện khi chọn Prim/Kruskal).
- Renderer: dải đáy hai hàng (hàng đợi ưu tiên hoặc danh sách cạnh đã sắp, và cây khung T kèm tổng trọng số), màu tập union-find cho Kruskal.
- `AS.graphMst`, `AS.graphWeights`, `AS.graphStripMst`; `AS.graphData.weightOf/weightsFor`; `AS.graphMsg.mst/wedge/edgeText/pqText`; `AS.graphRef.prim/kruskal/msfWeight/mstCertificate`.

### Changed
- 7 thuật toán Đồ thị cũ thêm `weighted: false` (chuỗi step không đổi, bỏ qua trọng số).
- State nhóm Đồ thị thêm `weights, mst, rejected, totalWeight, pq, sorted, cursor`; `core/` và `ui/` không đổi.

## [0.10.0] - 2026-12-23
### Added
- Nhóm Đồ thị đợt 1: Connected Components (BFS), Cycle Detection (DFS), Bipartite Check (BFS), Topological Sort (Kahn), Topological Sort (DFS); duyệt toàn đồ thị, dừng sớm ở chu trình/xung đột đầu tiên.
- Kiểu dữ liệu "Phân tầng (DAG)"; step `cycle`; bộ lọc "Chu trình / xung đột"; cột "Kết luận" trong bảng tổng kết; thẻ thông tin "Duyệt toàn đồ thị".
- Giao kèo `requires` (điều kiện áp dụng theo tùy chọn của nhóm): thuật toán không hợp chế độ "Có hướng" hiện mờ kèm lý do; đổi công tắc thì tự bỏ chọn thuật toán không hợp, báo bằng thông báo và tự chọn thuật toán hợp đầu tiên nếu không còn gì.
- Legend lọc theo thuật toán đang chọn (`legend[].tag`, `legendTags`); renderer vẽ theo bài toán (màu thành phần, phía A/B, cạnh chu trình, đỉnh kẹt, hàng kết quả L).
- `AS.unmetRequirement`, `AS.graphGen`, `AS.graphRef`, `AS.graphCases`.

### Changed
- `initState(input, algo)` nhận thêm thuật toán (nhóm không dùng thì bỏ qua); selfTest bỏ ca có tùy chọn không thỏa `requires`.
- Tách `graph-data.js` thành `graph-gen.js` + `graph-data.js` + `graph-ref.js`, tách renderer Đồ thị thành `graph-layout.js`, `graph-style.js`, `graph-nodes.js`. BFS/DFS giữ nguyên chuỗi step.

## [0.9.1] - 2026-12-23
### Fixed
- Canvas Đồ thị: thêm khoảng cách phía trên để đỉnh và nhãn "s" của đỉnh bắt đầu không sát mép.

## [0.9.0] - 2026-12-23
### Added
- Nhóm Đồ thị với BFS (hàng đợi) và DFS (đệ quy, ngăn xếp): đồ thị tự sinh (thưa, dày, cây, lưới, không liên thông, 4–16 đỉnh) hoặc nhập danh sách cạnh, đỉnh bắt đầu (nút "Đỉnh 0" / "Ngẫu nhiên" hoặc nhập số).
- Công tắc "Có hướng" (mặc định vô hướng) đổi kiểu đồ thị mà không sinh lại dữ liệu và không đổi vị trí đỉnh.
- Renderer `graph-nodes` (đỉnh, cạnh cây, mũi tên, cung hai chiều, vòng đỉnh bắt đầu) và dải hàng đợi / ngăn xếp ở đáy canvas.
- Bộ đếm "Đỉnh đã thăm", "Cạnh đã xét"; bảng tổng kết 10 cột (thứ tự thăm, độ sâu cây, hàng chờ tối đa).

### Changed
- Tổng quát hóa core/ui theo khai báo nhóm (trường đều tùy chọn): `inputSchema.options` (công tắc), `makeInput(data, target, options)`, `parseTarget(text, data)`, `pickTarget(..., options)`, `sizeOf`, `canvasLabel`, `manual.inputLabel/inputHint/inputMode`, `resultColumn` nhận mảng cột, thuật toán có `verify` riêng cho selfTest. Khối giá trị cần tìm tách sang `js/ui/input-extras.js`. Sắp xếp và Tìm kiếm giữ nguyên hành vi.

## [0.8.0] - 2026-12-23
### Added
- Thuật toán Exponential Search (nhân đôi bound để khoanh đoạn chứa x, rồi tìm nhị phân; không so lại ô đã so).
- Thuật toán Ternary Search (hai điểm mid1, mid2 chia vùng thành ba đoạn; chỉ so mid2 khi a[mid1] < x).

## [0.7.0] - 2026-12-23
### Added
- Thuật toán Jump Search (khối ⌊√n⌋, so phần tử cuối khối rồi quét tuần tự trong khối).
- Thuật toán Interpolation Search (bản lặp, nội suy vị trí theo giá trị hai đầu vùng, ô đã so được ghi nhớ).

## [0.6.0] - 2026-12-22
### Added
- Nhóm Tìm kiếm với Linear Search và Binary Search; mảng luôn sắp xếp tăng (nhập tay tự sắp xếp kèm thông báo).
- Renderer `array-search` (cột đã loại dạng rỗng, ô tìm thấy, vùng tìm kiếm, đường x nét đứt).
- Ô "Giá trị cần tìm (x)" với nút "Có trong mảng" / "Không có trong mảng".

### Changed
- Tổng quát hóa core/ui theo khai báo nhóm: radio kiểu dữ liệu, thẻ thông tin thuật toán (`infoFields`), cột bảng tổng kết (`infoFields`, `resultColumn`) và ô giá trị cần tìm do nhóm khai báo; nhóm Sắp xếp giữ nguyên hành vi.

## [0.5.1] - 2026-12-22
### Fixed
- Mục cuối của danh sách thuật toán trong sidebar bị thanh điều khiển che trên màn hình rộng (từ 1024px); sidebar giờ chừa chỗ cho thanh điều khiển.

## [0.5.0] - 2026-12-22
### Added
- Thuật toán Counting Sort (bản ổn định; mảng đếm và mảng tạm không hiển thị).
- Thuật toán Radix Sort (LSD cơ số 10, 10 nhóm không hiển thị).
- Loại bước "Đọc" cho nhóm Sắp xếp (màu riêng, legend "Đang đọc", bộ lọc "Đọc", Truy cập mảng +1).

## [0.4.0] - 2026-12-22
### Added
- Thuật toán Merge Sort (top-down, chỉ chép nửa trái ra mảng tạm, ghi ngược bằng `set`).
- Thuật toán Heap Sort (max-heap, xây heap kiểu Floyd, vun đống bằng vòng lặp).

## [0.3.0] - 2026-12-22
### Added
- Thuật toán Cocktail Shaker Sort (hai chiều, dừng sớm, thu hẹp hai biên).
- Thuật toán Selection Sort (chọn phần tử nhỏ nhất, chỉ hoán đổi khi cần).
- Thuật toán Insertion Sort (giữ khóa, dịch phần tử bằng phép ghi).
- Thuật toán Shell Sort (dãy khoảng cách Knuth 1, 4, 13, 40, 121).

## [0.2.0] - 2026-12-22
### Added
- Xem tất cả các bước (chế độ xem đơn): nút phóng to cạnh "10 bước gần nhất" mở panel bên phải; cuộn ảo chịu được hàng chục nghìn bước; lọc theo loại bước; tùy chọn hiện cả bước chưa chạy; bấm một bước để tua tới bước đó; tự theo bước hiện tại kèm nút "Về bước hiện tại".
- Phím tắt L (bật/tắt panel), Esc (đóng panel).
- Trường tùy chọn `stepFilters` trong khai báo nhóm; nhóm Sắp xếp khai báo 4 bộ lọc: So sánh, Hoán đổi / ghi, Đúng vị trí, Pivot / đoạn.
### Changed
- Tách `css/style.css` thành 5 file `tokens`, `base`, `layout`, `views`, `controls` (mỗi file < 300 dòng); giao diện không đổi.
- Thêm `css/step-panel.css` (nạp sau cùng) cho panel mới.
### Fixed
- Chế độ xem đơn bị cuộn ngang trên màn hình 375px (cột lưới chứa mã giả không co được).

## [0.1.0] - 2026-12-22
### Added
- Khung dự án: core (registry, player, clock, stats, utils, selfTest), nhóm Sắp xếp, renderer cột.
- Thuật toán Bubble Sort (dừng sớm) và Quick Sort (Lomuto, pivot giữa).
- Xem đơn: mã giả tô sáng, giải thích tiếng Việt, lịch sử 10 bước, bộ đếm.
- So sánh tối đa 6 thuật toán với đồng hồ chung, thứ hạng và bảng tổng kết.
- Dữ liệu đầu vào 4 kiểu + nhập tay có kiểm tra; phím tắt Space, ←, →, R.
