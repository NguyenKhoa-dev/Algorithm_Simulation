# Mô phỏng thuật toán

Phiên bản: 0.13.0 (xem [CHANGELOG.md](CHANGELOG.md))

Web app mô phỏng từng bước hoạt động của các thuật toán, có giải thích tiếng Việt, tô sáng mã giả
và so sánh nhiều thuật toán trên cùng một bộ dữ liệu. Hiện có bốn nhóm: **Sắp xếp**, **Tìm kiếm**, **Đồ thị** và **Tìm đường**.
Chỉ dùng HTML, CSS, JavaScript thuần (Tailwind, Lucide, Google Fonts qua CDN), không cần bước build.

## Cách chạy
Nhấp đúp `index.html` để mở bằng trình duyệt (Chrome, Edge, Firefox bản mới). Cần Internet để tải CDN.

## Tính năng
- Tab nhóm thuật toán (Sắp xếp, Tìm kiếm, Đồ thị và Tìm đường; nhóm chưa làm hiện tab "Sắp ra mắt").
- Dữ liệu đầu vào: kích thước 5–200, 4 kiểu (ngẫu nhiên, gần sắp xếp, đảo ngược, ít giá trị khác nhau), nhập tay có kiểm tra.
- Nhóm Tìm kiếm: mảng luôn sắp xếp tăng (nhập tay tự sắp xếp và báo), 3 kiểu dữ liệu, ô "Giá trị cần tìm (x)" với nút "Có trong mảng" / "Không có trong mảng"; so sánh theo tổng số bước, bảng tổng kết có cột "Kết quả".
- Nhóm Đồ thị: 4–16 đỉnh, 6 kiểu đồ thị tự sinh (thưa, dày, cây, lưới, không liên thông, phân tầng DAG) hoặc nhập danh sách cạnh `0-1, 1-2` (thêm trọng số `0-1:5`, bỏ trống thì bằng 1; mọi đồ thị có trọng số nguyên 1–9 vẽ trên cạnh), ô "Đỉnh bắt đầu (s)" với nút "Đỉnh 0" / "Ngẫu nhiên", công tắc "Có hướng" (mặc định vô hướng); canvas vẽ đồ thị kèm dải hàng đợi / ngăn xếp; bảng tổng kết có cột "Thứ tự thăm", "Độ sâu cây", "Hàng chờ tối đa", "Kết luận". Thuật toán không hợp với chế độ "Có hướng" hiện mờ kèm lý do; đổi công tắc làm thuật toán đang chọn hết hợp thì tự bỏ chọn và báo.
- Nhóm Tìm đường: lưới ô vuông (số cột lẻ 9–41, hàng tự tính), 5 kiểu (trống, tường ngẫu nhiên, mê cung, địa hình có chi phí, không có đường) hoặc nhập tay một dòng `S..#/.#../...E` (hàng cách nhau bởi `/`, `#` tường, chữ số 2–9 chi phí, tối đa 25×41); di chuyển 4 hướng; canvas lưới tô ô trống/tường/chi phí cao/tập mở/đã duyệt/đường đi kèm số g hoặc f; bảng tổng kết có cột "Chi phí đường đi", "Số ô trên đường", "Kết luận".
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

### Nhóm Tìm kiếm
| Thuật toán | Độ phức tạp TB | Cần mảng sắp xếp |
|---|---|---|
| Linear Search (bản cổ điển, trả về vị trí đầu tiên) | O(n) | Không |
| Binary Search (bản lặp, đoạn đóng) | O(log n) | Có |
| Jump Search (khối ⌊√n⌋, so phần tử cuối khối) | O(√n) | Có |
| Interpolation Search (bản lặp, nội suy theo giá trị hai đầu) | O(log log n) trung bình, O(n) xấu nhất | Có |
| Exponential Search (nhân đôi bound rồi tìm nhị phân trong đoạn) | O(log n) | Có |
| Ternary Search (hai điểm chia ba đoạn, so mid2 khi cần) | O(log n) | Có |

### Nhóm Đồ thị
| Thuật toán | Độ phức tạp TB | Đường đi ngắn nhất |
|---|---|---|
| Breadth-First Search (BFS, hàng đợi, đánh dấu khi đưa vào hàng đợi) | O(V + E) | Có |
| Depth-First Search (DFS, bản đệ quy, ngăn xếp lời gọi) | O(V + E) | Không |
| Connected Components (BFS, chỉ vô hướng) | O(V + E) | Không |
| Cycle Detection (DFS, cả hai chế độ, dừng ở chu trình đầu tiên) | O(V + E) | Không |
| Bipartite Check (BFS, chỉ vô hướng, dừng ở xung đột đầu tiên) | O(V + E) | Không |
| Topological Sort (Kahn, hàng đợi bậc vào 0, chỉ có hướng) | O(V + E) | Không |
| Topological Sort (DFS, ba màu, chỉ có hướng) | O(V + E) | Không |
| Minimum Spanning Tree (Prim, hàng đợi ưu tiên, rừng khung khi không liên thông, chỉ vô hướng) | O(E log E) | Không |
| Minimum Spanning Tree (Kruskal, sắp cạnh + union-find, dừng khi đủ n − 1 cạnh, chỉ vô hướng) | O(E log E) | Không |

BFS và DFS chỉ duyệt thành phần liên thông chứa đỉnh bắt đầu; bảy thuật toán còn lại duyệt toàn đồ thị (không dùng đỉnh bắt đầu). Bảy thuật toán đầu bỏ qua trọng số; Prim và Kruskal dùng trọng số (cột "Dùng trọng số" trong thẻ thông tin). Danh sách kề luôn duyệt theo thứ tự tăng dần.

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
js/categories/  sorting.js, searching.js, graph-gen.js, graph-data.js, graph-ref.js, graph-msg.js, graph-mst.js, graph-cases.js, graph-test.js, graph.js,
                grid-data.js, grid-gen.js, grid-ref.js, grid-msg.js, grid-state.js, grid-test.js, pathfinding.js, upcoming.js (nhóm "Sắp ra mắt", hiện rỗng)
js/renderers/   array-bars.js, array-search.js, graph-strip.js, graph-strip-mst.js, graph-layout.js, graph-style.js, graph-weights.js, graph-nodes.js, grid-style.js, grid-cells.js
js/algorithms/sorting/  bubble.js, quick.js, cocktail.js, selection.js, insertion.js, shell.js, merge.js, heap.js, counting.js, radix.js
js/algorithms/searching/  linear.js, binary.js, jump.js, interpolation.js, exponential.js, ternary.js
js/algorithms/graph/  bfs.js, dfs.js, connected-components.js, cycle-detection.js, bipartite-check.js, topo-kahn.js, topo-dfs.js, prim.js, kruskal.js
js/algorithms/pathfinding/  grid-bfs.js, dijkstra.js, astar.js, greedy-best-first.js, grid-dfs.js
js/ui/          view-utils, controls, input-extras, sidebar, step-model, virtual-list, step-panel, single-view, compare-view
js/app.js
tests/          công cụ kiểm thử (QA)
docs/           specs, design, qa
```
Kiến trúc "ghi bước rồi phát lại": thuật toán là `function*` sinh các step, app thu hết step trước,
Player/Clock phát lại, renderer của nhóm vẽ trạng thái. Chi tiết xem `CLAUDE.md` và `docs/specs/`.
### Nhóm Tìm đường
| Thuật toán | Độ phức tạp TB | Bảo đảm chi phí nhỏ nhất |
|---|---|---|
| Breadth-First Search (BFS, hàng đợi, bỏ qua chi phí ô, ít ô nhất) | O(V) | Không |
| Dijkstra (hàng đợi ưu tiên lazy theo g) | O(V log V) | Có |
| A* (Manhattan, hàng đợi ưu tiên lazy theo f = g + h) | O(V log V) | Có |
| Greedy Best-First Search (hàng đợi ưu tiên theo h, mỗi ô vào một lần) | O(V log V) | Không |
| Depth-First Search (DFS, ngăn xếp, đi sâu rồi quay lui) | O(V) | Không |

V = số ô. Cả năm dừng khi lấy ô đích E ra khỏi tập mở; trên lưới toàn chi phí 1, BFS và Dijkstra cho cùng số bước (hòa hạng).


## Thêm thuật toán
1. Tạo `js/algorithms/<nhóm>/<tên>.js`, gọi `AlgoSim.register({ id, category, name, complexity, <trường thông tin do `infoFields` của nhóm quy định>, description, pseudocode, run: function* (input) {...} })`.
2. Thêm một thẻ `<script>` vào `index.html` (sau các thuật toán hiện có, trước `js/ui/`).

Trường thông tin do nhóm khai báo qua `infoFields`: Sắp xếp dùng `stable`, `inPlace`; Tìm kiếm dùng `requiresSorted`; Đồ thị dùng `shortestPath`, `wholeGraph`, `weighted`; Tìm đường dùng `weighted`, `optimal`, `heuristic` (kèm `priority`). Thuật toán có thể khai báo thêm `verify(input, finalState)` để selfTest kiểm kết quả riêng.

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
