# Mô phỏng thuật toán (Algorithm Simulator)

Web app mô phỏng từng bước hoạt động của các thuật toán, có giải thích tiếng Việt, tô sáng mã giả
và so sánh nhiều thuật toán trên cùng một bộ dữ liệu. Dự án có nhiều nhóm thuật toán;
**đã làm: Sắp xếp, Tìm kiếm, Đồ thị, Tìm đường** (không còn nhóm "Sắp ra mắt").

**Phiên bản hiện tại: 0.14.0** — Sắp xếp: Bubble, Quick, Cocktail Shaker, Selection, Insertion, Shell, Merge, Heap, Counting,
Radix Sort (có step "Đọc"); Tìm kiếm: Linear, Binary, Jump, Interpolation, Exponential, Ternary Search; Đồ thị: BFS, DFS,
Connected Components, Cycle Detection, Bipartite Check, Topological Sort (Kahn, DFS), Minimum Spanning Tree (Prim, Kruskal);
Tìm đường (lưới ô vuông): BFS, Dijkstra, A* (Manhattan), Greedy Best-First, DFS; xem tất cả các bước. Đặc tả chi tiết của từng phiên bản nằm ở
`docs/specs/`; CLAUDE.md chỉ tóm tắt. Khi CLAUDE.md và spec lệch nhau, spec mới nhất là nguồn sự thật về hành vi.

## Ràng buộc kỹ thuật (bắt buộc)
- Chỉ HTML, CSS, JavaScript thuần (ES2020+). Không framework, không bước build, không npm cho app.
- CSS: Tailwind CSS qua CDN. Không dùng Bootstrap. Được dùng thêm: Google Fonts (Be Vietnam Pro),
  Lucide icons qua CDN **ghim phiên bản** (hiện `lucide@0.460.0`, không dùng `@latest`).
- Cảnh báo console của Tailwind Play CDN là ngoại lệ được chấp nhận của quy tắc "không lỗi console".
- Phải chạy khi nhấp đúp `index.html` (file://) → **không dùng ES modules**. Dùng `<script>` thường
  theo thứ tự, một namespace toàn cục duy nhất `window.AlgoSim`.
- Giao diện, giải thích, comment trong code: tiếng Việt.

## Kiến trúc: "Ghi bước rồi phát lại"
1. Mỗi thuật toán là `function*` nhận bản sao dữ liệu, `yield` ra các step. Không động vào DOM,
   không setTimeout/sleep/async/Promise.
2. App thu toàn bộ steps vào mảng trước khi chạy (`AlgoSim.utils.collectSteps`).
3. **Player** (`AlgoSim.createPlayer`) là đối tượng thuần, **không có hẹn giờ**: chỉ biết chuyển tới
   bước k (`stepForward`, `stepBack`, `seek`, `reset`). Bước 0 = `initState(input, algo)` chưa áp step nào.
   Snapshot state + stats mỗi 50 bước; tua = khôi phục bản sao snapshot gần nhất rồi `applyStep` tới đích.
   Bất biến: state và stats sau mọi chuỗi tua/lùi phải giống hệt chạy thẳng tới cùng bước.
4. **Clock** (`AlgoSim.createClock`) lo thời gian: play/pause/tốc độ (1–200 bước/giây) cho 1..6 player
   trên **một trục thời gian chung**; mỗi player đứng ở `min(time, total)`. Dùng cho cả xem đơn và so sánh.
   Phát sự kiện `tick`, `status`, `end`; UI chỉ lắng nghe Clock (Player không phát sự kiện).
5. **Renderer** của nhóm vẽ state lên canvas; đọc màu từ CSS token `--bar-*` bằng `getComputedStyle`.
6. `core/` và `ui/` **không chứa logic riêng của nhóm nào**: mọi thứ riêng (step type, bộ đếm,
   dữ liệu đầu vào, kiểm thử) do nhóm khai báo.

**Khai báo nhóm:**
```js
AlgoSim.registerCategory({
  id, name, icon, enabled,              // luôn bắt buộc
  // bắt buộc thêm khi enabled: true
  renderer,                             // id renderer đã đăng ký
  inputSchema,                          // UI dựng bảng dữ liệu đầu vào từ đây (size, kinds[{id,label,alias?}] → radio, defaultKind, manual,
                                        //   target? = { label, placeholder?, hint?, modes:[{id,label}], defaultMode } → ô giá trị cần tìm,
                                        //   options? = [{ id, label, type: 'toggle', hint?, default, requiredOnHint?, requiredOffHint? }]
                                        //   → công tắc (vd "Có hướng"); hint required* = gợi ý khi thuật toán bị làm mờ,
                                        //   manual.inputLabel? / inputHint? / inputMode? → nhãn, gợi ý, inputmode ô nhập tay)
  sizeOf, canvasLabel,                  // TÙY CHỌN: nhãn thanh kích thước (vd "Số đỉnh"), aria-label canvas
  createInput(options, rng),            // sinh dữ liệu tự động
  parseInput(text),                     // → { ok: true, value, note? } | { ok: false, error } (tiếng Việt; note = thông báo thông tin)
  pickTarget(data, mode, rng, options), parseTarget(text, data), makeInput(data, target, options),
                                        //   bắt buộc khi có inputSchema.target
  infoFields,                           // TÙY CHỌN: [{ key, label, summary? }] — trường boolean bắt buộc trên thuật toán,
                                        //   hiện ở thẻ thông tin (dd#info-<key>); summary: true → thêm cột bảng tổng kết
  resultColumn,                         // TÙY CHỌN: { label, text(finalState), value?(finalState) } hoặc mảng các object đó — cột kết quả
                                        //   bảng tổng kết (cột không có value được coi là cột chữ, data-col="text")
  initState(input, algo), applyStep(state, step), cloneState(state),   // algo: thuật toán đang chạy (nhóm cũ bỏ qua được)
  statKeys,                             // [{ key, label, inc: { <stepType>: số } }] — core đếm theo bảng này
  legend,                               // [{ key, label, tag? }] — key ánh xạ token màu; mục có tag chỉ hiện khi
                                        //   thuật toán đang chọn khai báo tag đó trong legendTags
  stepTypes,                            // mảng chuỗi, phải chứa 'done'
  stepFilters,                          // TÙY CHỌN: [{ id, label, types: [stepType...] }] — bộ lọc panel "Tất cả các bước";
                                        //   id 'all' dành riêng (UI tự thêm), types phải thuộc stepTypes; không khai báo → ẩn thanh lọc
  test                                  // { inputs(rng, n), validateStep(step, input), verify(input, finalState) } cho selfTest
});
```
Nhóm chưa làm chỉ khai báo `{ id, name, icon, enabled: false }` trong mảng của `js/categories/upcoming.js` → hiện tab
"Sắp ra mắt" (hiện mảng rỗng: mọi nhóm đã làm).

**Khai báo renderer:** `AlgoSim.registerRenderer(id, { create(canvas) → { draw(state), resize(), destroy() } })`

**Khai báo thuật toán:** `AlgoSim.register({ id, category, name, complexity:{best,avg,worst,space}, description, pseudocode:[1–15 dòng], run: function*(input){}, verify?(input, finalState), requires?, legendTags?, explain?, …trường theo infoFields của nhóm })`
`explain` (tùy chọn, kiểm bởi `AS.checkExplain` trong `core/explain-check.js`) = `{ idea, steps[3–5], pros[1–3], cons[1–3], whenToUse }`,
văn bản thuần (idea ≤ 280, mỗi step ≤ 140, pros/cons ≤ 120, whenToUse ≤ 220 ký tự), đặt ngay sau `description`; xem đơn hiện ở khối
"Tìm hiểu thêm" (`#info-more`) trong thẻ thông tin, không có thì ẩn. Mọi thuật toán hiện có đều phải có `explain`.
(Sắp xếp: `stable`, `inPlace`; Tìm kiếm: `requiresSorted`; Đồ thị: `shortestPath`, `wholeGraph`, `weighted`; Tìm đường: `weighted`, `optimal`, `heuristic`, kèm `priority`). `verify` riêng của thuật toán
(tùy chọn) được selfTest gọi sau `verify` của nhóm. `requires: { <optionId>: boolean }` (tùy chọn) = điều kiện áp dụng theo
`inputSchema.options`: `AS.unmetRequirement(algo, options)` trả `null` hoặc câu gợi ý; UI làm mờ thuật toán không hợp (checkbox khóa,
gợi ý chữ), đổi công tắc thì tự bỏ chọn thuật toán hết hợp + `#algo-drop-note` (rỗng → tự chọn thuật toán hợp đầu tiên);
selfTest bỏ ca có `options` không hợp. Id thuật toán là **toàn cục** (vd `linear-search`, `binary-search`).

**Step:** trường chung `{ type, line, msg }` (`line` = dòng mã giả 1..n, riêng `done` có `line: null`;
`msg` = giải thích tiếng Việt). Step chỉ chứa giá trị nguyên thủy, không giữ tham chiếu tới mảng dữ liệu.
Nhóm Sắp xếp: `type ∈ compare | swap | set | read | pivot | markSorted | range | done`, kèm `i, j, value, range`
(`set`: `i` = chỉ số đích, `value` = giá trị ghi; `compare` của Insertion/Shell so khóa với `a[i]`, chỉ số `j` là ô trống).
Không yield `swap` khi `i === j`; steps luôn kết thúc bằng đúng một `done` và mọi phần tử đã `markSorted`.

**Bộ đếm nhóm Sắp xếp** (nhất quán cho mọi thuật toán): `compare` → So sánh +1, Truy cập +2;
`swap` → Hoán đổi +1, Ghi +2, Truy cập +4; `set` → Ghi +1, Truy cập +1; `read` → Truy cập +1; các type khác 0.
`read` chỉ có `i` (không `j/value/range`), dùng cho pha chỉ đọc mảng (Counting, Radix); state có `read: []`, màu `--bar-read`.

**Nhóm Tìm kiếm** (quy ước: `docs/specs/_quy-uoc-tim-kiem.md`): input `{ array, target }`, mảng luôn không giảm (nhập tay tự sắp
xếp + `note`); `type ∈ range | compare | found | notFound | done` (`range: [lo, hi]` vùng còn lại, chỉ yield khi thu hẹp và không rỗng;
`compare {i}` = một lần so sánh ba chiều với x; `found {i}` / `notFound` đứng ngay trước `done`). Không sửa mảng.
Bộ đếm: `compare` → So sánh +1, Truy cập mảng +1. Renderer `array-search`, token `--bar-found`, `--bar-eliminated`, `--bar-target`.

**Nhóm Đồ thị** (quy ước: `docs/specs/_quy-uoc-do-thi.md`): dữ liệu `{ n, edges, weights, pos, layout }` (4–16 đỉnh, vị trí tính sẵn, tất định;
trọng số nguyên 1–9, `weights` song song `edges`, sinh tất định từ cấu trúc bằng băm — không tiêu thụ `rng`, cùng seed cùng cấu trúc),
6 kiểu (Thưa, Dày, Cây, Lưới, Không liên thông, Phân tầng (DAG)), nhập tay `0-1:5, 1-2` (`0->1:5`; thiếu `:w` = 1); thuật toán
`weighted: false` bỏ qua trọng số; đỉnh bắt đầu qua `inputSchema.target`;
công tắc "Có hướng" qua `inputSchema.options` (bật/tắt không sinh lại đồ thị). Duyệt kề tăng dần. BFS/DFS (`wholeGraph: false`) chỉ duyệt
thành phần chứa đỉnh bắt đầu; thuật toán `wholeGraph: true` duyệt toàn đồ thị bằng vòng ngoài 0..n−1, không đọc đỉnh bắt đầu.
`type ∈ visit | push | pop | edge | cycle | accept | reject | done` (trường `v, u, from, ds, w`; `cycle {u, v}` ngay sau `edge u v`, ngay
trước `done`, dừng ở chu trình/xung đột đầu tiên; `accept`/`reject {u, v, w}` = nhận/loại cạnh vào cây khung). State có `wholeGraph, task,
comp, compCount, popped, indeg, cycle, weights, mst, rejected, totalWeight, pq, sorted, cursor` và `fault` (applyStep ghi lỗi bất nhất,
verify đòi rỗng). Thuật toán khai báo `task ∈ traverse | components | cycle | bipartite | topo-kahn | topo-dfs | mst-prim | mst-kruskal`;
chỉ-vô-hướng/chỉ-có-hướng qua `requires: { directed }`. Bộ đếm: `visit` → Đỉnh đã thăm +1, `edge` → Cạnh đã xét +1. Renderer `graph-nodes`
(+ `graph-layout`, `graph-style`, `graph-weights` nhãn trọng số, `graph-strip` vẽ hàng đợi/ngăn xếp và hàng kết quả L ở đáy canvas,
`graph-strip-mst` vẽ hàng đợi ưu tiên/cạnh đã sắp + cây khung T), token `--graph-*`. Hàm dùng chung `AS.graphData` (`graph-data.js`),
sinh dữ liệu `AS.graphGen`, tham chiếu/chứng nhận `AS.graphRef`, msg `AS.graphMsg`, luật cây khung `graph-mst.js`, ca test `AS.graphCases`,
móc test `AS.graphTest`.

**Nhóm Tìm đường** (quy ước: `docs/specs/_quy-uoc-tim-duong.md`): dữ liệu `{ rows, cols, cost, start, goal }`, ô định danh bằng
`k = r·cols + c`; `cost[k] = 0` là tường, `1..9` là chi phí đi vào ô. Số cột lẻ 9–41 (`sizeOf`), số hàng `2·⌊7·cols/25⌋ + 1`; 5 kiểu
(Trống, Tường ngẫu nhiên, Mê cung có vòng, Địa hình có chi phí 5, Không có đường), S/E cố định, sinh tất định theo `rng`; nhập tay một
dòng, hàng cách nhau bởi `/` (`S # . E`, chữ số 1–9), tối đa 25×41. Không dùng `target`/`options`. Đi 4 hướng, thứ tự trên → phải →
dưới → trái; heuristic Manhattan. Tập mở **lazy**; thuật toán khai báo `priority ∈ 'g' | 'g+h' | 'h' | 'lifo'` (bảng đầy đủ:
quy ước §0.1) — `'g'`/`'g+h'`/`'h'` lấy theo `(f tăng, g giảm, seq tăng)` (FIFO của BFS khớp thứ tự này), `'lifo'` (DFS) lấy seq lớn
nhất; luật open suy từ priority (`'h'` chỉ mở ô chưa thăm, `'lifo'` được đẩy lại ô đang trong ngăn xếp); `heuristic === (priority ∈
{'g+h','h'})`, renderer hiện f khi đó, còn lại hiện g. Dừng khi lấy E ra rồi truy vết. `type ∈ open | close | skip | check | found | notFound | path | done` (`skip` = bỏ bản ghi cũ khi
lấy ra; trên mô hình chi phí-theo-ô chỉ A* và DFS có thể sinh `skip`). State có `status, g, f,
parent, open, seq, order, current, active, outcome, path, pathCost, bestCost, fault`. Bộ đếm: `close` → Ô đã duyệt, `check` → Ô kề đã
xét, `open` → Lượt vào tập mở. Cột kết quả: Chi phí đường đi, Số ô trên đường, Kết luận (Tối ưu / Không tối ưu (nhỏ nhất X) / Không có
đường). Renderer `grid-cells` (+ `grid-style`), token `--grid-*`, legend key `cell-*`. Hàm dùng chung `AS.gridData`, sinh dữ liệu
`AS.gridGen`, tham chiếu `AS.gridRef`, msg `AS.gridMsg`, state `AS.gridState`, móc test `AS.gridTest`.

**selfTest:** `AlgoSim.selfTest({ verbose })` chạy mọi thuật toán qua móc `test` của nhóm.
Không tự chạy khi tải trang, trừ khi URL có `?selftest`.

## Cấu trúc thư mục
```
index.html, README.md, CHANGELOG.md
css/tokens.css    design tokens dark/light (gồm --bar-* cho renderer)
css/base.css      nền tảng, focus, nút, ô nhập, slider, nhóm nút
css/layout.css    header, tab nhóm, sidebar + drawer, danh sách thuật toán
css/views.css     canvas, legend, mã giả, giải thích, bộ đếm, so sánh, trạng thái rỗng
css/explain.css   khối "Tìm hiểu thêm" trong thẻ thông tin
css/controls.css  thanh điều khiển, tooltip phím tắt
css/step-panel.css  panel "Tất cả các bước" (trượt phải, thanh lọc, danh sách cuộn ảo)
js/core/        namespace.js (VERSION), utils.js, stats.js, explain-check.js, registry.js, player.js (Player + Clock), selftest.js
js/categories/  sorting.js, searching.js, graph-gen.js, graph-data.js, graph-ref.js, graph-msg.js, graph-mst.js, graph-cases.js,
                graph-test.js, graph.js, grid-data.js, grid-gen.js, grid-ref.js, grid-msg.js, grid-state.js, grid-test.js,
                pathfinding.js, upcoming.js (nhóm "Sắp ra mắt", hiện rỗng)
js/renderers/   array-bars.js (Sắp xếp), array-search.js (Tìm kiếm), graph-strip.js, graph-strip-mst.js, graph-layout.js,
                graph-style.js, graph-weights.js, graph-nodes.js (Đồ thị), grid-style.js, grid-cells.js (Tìm đường)
js/algorithms/sorting/  bubble.js, quick.js, cocktail.js, selection.js, insertion.js, shell.js,
                        merge.js, heap.js, counting.js, radix.js
js/algorithms/searching/  linear.js, binary.js, jump.js, interpolation.js, exponential.js, ternary.js
js/algorithms/graph/      bfs.js, dfs.js, connected-components.js, cycle-detection.js, bipartite-check.js,
                          topo-kahn.js, topo-dfs.js, prim.js, kruskal.js
js/algorithms/pathfinding/  grid-bfs.js, dijkstra.js, astar.js, greedy-best-first.js, grid-dfs.js
js/ui/          view-utils.js, controls.js, input-extras.js, sidebar.js, step-model.js (không DOM), virtual-list.js,
                step-panel.js, single-view.js, compare-view.js
js/app.js
tests/          run-selftest.js, browser-smoke.js, lib/ (chỉ QA, không nhúng vào index.html)
docs/specs/     đặc tả từ Analyst (theo phiên bản, vd v0.1.0-khung-du-an.md; _quy-uoc-<nhóm>.md = quy ước chung của nhóm)
docs/design/    đặc tả giao diện từ Designer
docs/qa/        báo cáo kiểm thử từ QA
```
**Thứ tự nạp** (phải giữ đúng):
- CSS, sau Tailwind CDN: tokens → base → layout → views → explain → controls → step-panel
  (controls ghi đè `.btn` ở mobile nên phải sau base; step-panel nạp cuối).
- `<script>`: core (namespace → utils → stats → explain-check → registry → player → selftest) → categories → renderers
  → algorithms → ui (view-utils → controls → input-extras → sidebar → step-model → virtual-list → step-panel
  → single-view → compare-view) → app.

Thêm thuật toán = 1 file trong `js/algorithms/<nhóm>/` + 1 thẻ `<script>`.
Thêm nhóm = `js/categories/<nhóm>.js` + renderer + thư mục thuật toán. `core/` và `ui/` chỉ được sửa để
**tổng quát hóa giao kèo khai báo** (trường mới phải tùy chọn, có mặc định giữ nguyên hành vi các nhóm đã có);
không bao giờ thêm nhánh `if (category.id === …)` hay logic riêng của một nhóm.

## Tính năng MVP nhóm Sắp xếp (đã có từ v0.1.0)
- Tab nhóm thuật toán; dữ liệu đầu vào (kích thước 5–200, 4 kiểu dữ liệu, nhập tay 2–200 số nguyên 0–999 có kiểm tra).
- Chọn 1–6 thuật toán; điều khiển Play/Pause/Tới/Lùi/Reset/Tốc độ 1–200 bước/s/Timeline; phím tắt Space, ←, →, R.
- Xem đơn: canvas cột, mã giả tô sáng, giải thích + lịch sử 10 bước, thẻ độ phức tạp, bộ đếm.
- So sánh: lưới khung, đồng hồ chung, huy hiệu thứ hạng, bảng tổng kết sắp xếp được.
- Màu + legend thống nhất; dark mode mặc định; responsive tới 375px; canvas sắc nét theo devicePixelRatio.
- So sánh: xếp hạng theo tổng số step (hòa thì cùng hạng: 1, 1, 3); bảng tổng kết chỉ hiện khi tất cả đã xong.

## Tính năng thêm theo phiên bản
- **v0.2.0 — Xem tất cả các bước** (chỉ xem đơn): nút `maximize-2` cạnh "10 bước gần nhất" hoặc phím `L` mở panel phải
  (desktop không che canvas, mobile toàn màn hình); danh sách cuộn ảo `#0..#N`, lọc theo `stepFilters`,
  mặc định chỉ hiện bước đã chạy (tùy chọn hiện bước tương lai), tự theo bước hiện tại khi phát,
  bấm/Enter để tua (pause + seek qua Clock), `Esc` đóng. Chi tiết: `docs/specs/v0.2.0-xem-tat-ca-buoc.md`.
- **v0.3.0 — Sắp xếp đợt 1:** Cocktail Shaker (hai chiều, dừng sớm), Selection (chọn min, chỉ swap khi m ≠ i),
  Insertion (giữ khóa, dịch bằng step `set`), Shell (dãy Knuth, khởi tạo `h = 1; while (h < ⌊n/3⌋) h = 3h + 1` → số Knuth đầu tiên ≥ ⌊n/3⌋).
  Chi tiết: `docs/specs/v0.3.0-sap-xep-dot-1.md`.
- **v0.4.0 — Sắp xếp đợt 2:** Merge (top-down, chỉ chép nửa trái ra mảng tạm; mảng tạm không hiển thị, ghi ngược bằng
  `set`, bỏ `set` khi ô đích đã đúng giá trị), Heap (max-heap, xây kiểu Floyd, vun đống bằng vòng lặp).
  Chi tiết: `docs/specs/v0.4.0-merge-sort.md`, `docs/specs/v0.4.0-heap-sort.md`.
- **v0.5.0 — Sắp xếp đợt 3 + step "Đọc":** step `read` cấp nhóm (legend "Đang đọc", bộ lọc "Đọc", chấm tam giác trong panel,
  ưu tiên màu swap > compare > read > pivot > sorted). Counting (bản ổn định, k = max thực tế, mảng đếm/mảng tạm ẩn),
  Radix (LSD cơ số 10, 10 nhóm, có `read` khi tìm max). Chi tiết: `docs/specs/v0.5.0-buoc-doc.md`,
  `docs/specs/v0.5.0-counting-sort.md`, `docs/specs/v0.5.0-radix-sort.md`, `docs/design/v0.5.0-buoc-doc.md`.
- **v0.6.0 — Nhóm Tìm kiếm:** Linear Search (cổ điển, không dừng sớm, trả về chỉ số đầu tiên) và Binary Search (lặp, đoạn đóng,
  mid lệch trái, dừng khi trúng). Mảng luôn sắp xếp tăng (3 kiểu: phân bố đều, phân bố lệch, nhiều giá trị trùng; nhập tay 1–200 số);
  ô giá trị cần tìm + nút "Có trong mảng"/"Không có trong mảng" (mặc định có). Radio kiểu dữ liệu, thẻ thông tin và cột bảng tổng kết
  nay do nhóm khai báo (`kinds`, `infoFields`, `resultColumn`). Chi tiết: `docs/specs/v0.6.0-nhom-tim-kiem.md`,
  `docs/specs/v0.6.0-linear-search.md`, `docs/specs/v0.6.0-binary-search.md`, `docs/design/v0.6.0-nhom-tim-kiem.md`.
- **v0.7.0 — Tìm kiếm đợt 2:** Jump Search (m = ⌊√n⌋, phần tử cuối khối bằng x thì trả về ngay, pha tuần tự không so lại a[hi]),
  Interpolation Search (điều kiện `a[lo] ≤ x ≤ a[hi]` tách thành `compare` tại lo/hi, nhớ ô đã so — mỗi ô so tối đa một lần,
  không chia cho 0). Không thêm step type. Chi tiết: `docs/specs/v0.7.0-jump-search.md`, `docs/specs/v0.7.0-interpolation-search.md`.
- **v0.8.0 — Tìm kiếm đợt 3:** Exponential Search (so a[0], nhân đôi bound, nhị phân trên `[⌊bound/2⌋+1, min(bound,n)−1]` bỏ hai đầu
  đã so), Ternary Search (d = ⌊(hi−lo)/3⌋, so mid1 trước, chỉ so mid2 khi a[mid1] < x và mid1 ≠ mid2; thường tốn nhiều so sánh hơn
  Binary). Mọi thuật toán tìm kiếm: không ô nào bị `compare` hai lần. Chi tiết: `docs/specs/v0.8.0-exponential-search.md`,
  `docs/specs/v0.8.0-ternary-search.md`.
- **v0.9.0 — Nhóm Đồ thị:** BFS (đánh dấu khi đưa vào hàng đợi, cho đường đi ngắn nhất theo số cạnh) và DFS (bản đệ quy, ngăn xếp
  hiển thị là ngăn xếp lời gọi). Tổng step = 3·V_r + E_r + 1 cho cả hai nên so sánh luôn hòa hạng; bảng tổng kết thêm Đường đi ngắn nhất,
  Thứ tự thăm, Độ sâu cây, Hàng chờ tối đa. Giao kèo thêm `options`, `sizeOf`, `canvasLabel`, `manual.input*`, `resultColumn` mảng,
  `verify` của thuật toán; khối giá trị cần tìm + công tắc tách sang `ui/input-extras.js`. Chi tiết: `docs/specs/v0.9.0-nhom-do-thi.md`,
  `docs/specs/v0.9.0-bfs.md`, `docs/specs/v0.9.0-dfs.md`, `docs/design/v0.9.0-nhom-do-thi.md`.
- **v0.10.0 — Đồ thị đợt 1:** Connected Components (BFS, chỉ vô hướng), Cycle Detection (DFS, cả hai chế độ), Bipartite Check (BFS, chỉ
  vô hướng), Topological Sort Kahn và DFS (chỉ có hướng; báo chu trình/đỉnh kẹt). Duyệt toàn đồ thị, dừng ở chu trình/xung đột đầu tiên;
  step `cycle`, kiểu dữ liệu "Phân tầng (DAG)", cột "Kết luận". Giao kèo thêm `requires` (làm mờ thuật toán không hợp công tắc),
  `legend[].tag` + `legendTags`, `initState(input, algo)`. Chi tiết: `docs/specs/v0.10.0-do-thi-dot-1.md`, `docs/specs/v0.10.0-<id>.md`,
  `docs/design/v0.10.0-do-thi-dot-1.md`.
- **v0.11.0 — Đồ thị đợt 2:** mọi đồ thị có trọng số 1–9 (nhãn trên cạnh, nhập tay `u-v:w`); Minimum Spanning Tree (Prim) bản lazy
  hàng đợi ưu tiên cạnh, tie `(w, u, v)`, `accept` rồi `visit`; Minimum Spanning Tree (Kruskal) sắp `(w, u, v)` + union-find gốc nhỏ,
  dừng khi đủ n − 1 cạnh. Cả hai chỉ vô hướng, không liên thông → rừng khung. Step `accept`/`reject`, infoField `weighted`.
  Chi tiết: `docs/specs/v0.11.0-do-thi-dot-2.md`, `docs/specs/v0.11.0-prim.md`, `docs/specs/v0.11.0-kruskal.md`,
  `docs/design/v0.11.0-do-thi-dot-2.md`.
- **v0.12.0 — Nhóm Tìm đường (lưới ô vuông):** BFS (`grid-bfs`, bỏ qua chi phí, ít ô nhất), Dijkstra (lazy, không bao giờ `skip` trên
  mô hình chi phí-theo-ô), A* (Manhattan, có thể `skip`). Trên lưới toàn chi phí 1, BFS và Dijkstra cùng chuỗi step (khác `msg`, `line`)
  ⇒ hòa hạng. Không đổi `core/`/`ui/`; tab "Sắp ra mắt" biến mất. Chi tiết: `docs/specs/v0.12.0-nhom-tim-duong.md`,
  `docs/specs/v0.12.0-grid-bfs.md`, `docs/specs/v0.12.0-dijkstra.md`, `docs/specs/v0.12.0-astar.md`,
  `docs/design/v0.12.0-nhom-tim-duong.md`.
- **v0.13.0 — Tìm đường đợt 2:** Greedy Best-First (`priority: 'h'`, chỉ mở ô chưa thăm, nhanh nhưng không tối ưu) và DFS (`grid-dfs`,
  ngăn xếp `'lifo'`, đánh dấu khi lấy ra, đẩy lại ô đang trong ngăn xếp → có `skip`). Legend thêm `cell-num-h`, nhãn g thành "g (từ S)";
  ca nhóm thêm P14, P15. Chi tiết: `docs/specs/v0.13.0-greedy-best-first.md`, `docs/specs/v0.13.0-grid-dfs.md`,
  `docs/specs/_quy-uoc-tim-duong.md` §0.1.
- **v0.14.0 — Tìm hiểu thêm:** mọi thuật toán có trường `explain` (Ý tưởng kèm ví dụ đời thường, Cách chạy, Điểm mạnh / điểm yếu,
  Khi nào nên dùng); nút "Tìm hiểu thêm" xổ ra trong thẻ thông tin ở xem đơn, mặc định thu gọn, giữ trạng thái khi đổi thuật toán
  trong phiên; Space vẫn là Phát/Tạm dừng. Chi tiết: `docs/specs/v0.14.0-tim-hieu-them.md`, `docs/specs/v0.14.0-noi-dung-<nhóm>.md`,
  `docs/design/v0.14.0-tim-hieu-them.md`.

## Quy ước code
- Mỗi file **JS và CSS** < 300 dòng; hàm ngắn, tên rõ nghĩa (tiếng Anh), comment tiếng Việt.
  Ngoại lệ: `index.html` (file:// không nạp được HTML con nếu không có build; giữ gọn, chia vùng bằng comment).
- Không biến toàn cục ngoài `window.AlgoSim` (toàn cục do CDN tạo như `tailwind`, `lucide` không tính).
- Không `console.log`/`console.debug` trong `js/`; không lỗi console.
- `js/ui/step-model.js` không dùng DOM (QA nạp trong Node). Phím tắt mới phải bỏ qua khi đang gõ ô nhập
  theo quy tắc chung `ui.isEditable` trong `view-utils.js`.
- Không ghi số phiên bản vào comment trong HTML/CSS/JS (chỉ `namespace.js`, README, CHANGELOG).
- `AlgoSim.selfTest()` phải PASS cho mọi thuật toán trước khi coi là xong.

## Phiên bản (semver)
- Nguồn duy nhất: `AlgoSim.VERSION` trong `js/core/namespace.js`. Không viết cứng số version ở file JS khác;
  `app.js` điền vào `#app-version` và in một dòng `console.info` khi tải.
- Mỗi lần phát hành: cập nhật `namespace.js`, dòng "Phiên bản: x.y.z" trong `README.md`,
  và `CHANGELOG.md` (Keep a Changelog: `[Unreleased]` ở trên, rồi `[x.y.z] - YYYY-MM-DD`).
- Thêm thuật toán/tính năng → tăng MINOR; sửa lỗi, tái cấu trúc không đổi hành vi → tăng PATCH.
  Thay đổi chưa phát hành ghi vào `[Unreleased]`. Agent chính quyết định khi nào phát hành.

## Kiểm thử
- `node tests/run-selftest.js`: kiểm thử logic + rà soát tĩnh (Node vm, window giả). Thoát mã ≠ 0 khi lỗi.
- `node --experimental-websocket tests/browser-smoke.js`: kiểm thử giao diện bằng Chrome/Edge headless (cần Internet cho CDN).
- Mở `index.html?selftest` trên trình duyệt để chạy selfTest và xem kết quả trong console.

### Nguyên tắc: chỉ kiểm thử phần thay đổi và vùng bị ảnh hưởng
QA **không** kiểm thử lại toàn bộ ứng dụng sau mỗi thay đổi. Mỗi lần kiểm thử chỉ gồm:
1. **Phần vừa thay đổi:** các file trong danh sách thay đổi + tiêu chí nghiệm thu của đúng tính năng/bug đó.
2. **Vùng bị ảnh hưởng:** những phần phụ thuộc vào file đã đổi, xác định theo bảng ảnh hưởng dưới đây.
3. **Ràng buộc kỹ thuật trên file đã đổi:** rà soát tĩnh (dòng < 300, không import/export, không console.log,
   không chuỗi version trong comment...) chỉ chạy trên các file đó.

Kiểm thử hồi quy toàn bộ **chỉ khi người dùng yêu cầu rõ** ("kiểm tra toàn dự án"), hoặc khi bảng ảnh hưởng
cho thấy thay đổi chạm tới mọi phần (ví dụ sửa `player.js`, `registry.js`).

**Bảng ảnh hưởng** (file đổi → phải kiểm thêm):
| File thay đổi | Vùng bị ảnh hưởng cần kiểm |
|---|---|
| `js/algorithms/<nhóm>/<x>.js` | Chỉ thuật toán `<x>`: selfTest của nó, mã giả ↔ `line`, bộ đếm. Không kiểm thuật toán khác. |
| `js/categories/<nhóm>.js` (kể cả file phụ như `graph-gen.js`, `graph-data.js`, `graph-ref.js`, `graph-mst.js`, `graph-cases.js`, `graph-test.js`, `grid-*.js`, `pathfinding.js`) | Mọi thuật toán của nhóm đó (selfTest), bảng dữ liệu đầu vào, legend, bộ đếm, bộ lọc `stepFilters`. |
| `js/renderers/<r>.js` (kể cả file phụ như `graph-layout.js`, `graph-style.js`, `graph-weights.js`, `graph-strip.js`, `graph-strip-mst.js`, `grid-style.js`, `grid-cells.js`) | Canvas ở xem đơn và so sánh của nhóm dùng renderer đó; đổi theme; resize. |
| `js/core/player.js` | Rộng: tua/lùi/phát, timeline, so sánh, panel tất cả các bước. |
| `js/core/registry.js`, `explain-check.js`, `stats.js`, `utils.js`, `selftest.js` | Rộng: đăng ký nhóm/thuật toán, selfTest mọi thuật toán. |
| `js/core/namespace.js` (version) | Tiêu chí phiên bản: `#app-version`, console.info, README, CHANGELOG. |
| `js/ui/step-model.js`, `virtual-list.js`, `step-panel.js` | Panel "Tất cả các bước"; lịch sử 10 bước nếu dùng chung dữ liệu. |
| `js/ui/single-view.js` | Xem đơn: mã giả, giải thích, lịch sử, thẻ thông tin, bộ đếm, nút mở panel. |
| `js/ui/compare-view.js` | So sánh: lưới, thứ hạng, bảng tổng kết. |
| `js/ui/controls.js`, `view-utils.js` | Điều khiển phát, phím tắt (kể cả `L`, `Esc`), trạng thái nút. |
| `js/ui/sidebar.js`, `input-extras.js` | Tab nhóm, dữ liệu đầu vào (kể cả khối giá trị cần tìm/đỉnh bắt đầu, công tắc) của mọi nhóm, chọn thuật toán, drawer mobile. |
| `js/app.js` | Khởi động trang, chuyển xem đơn ↔ so sánh, rebuild, theme. |
| `css/<file>.css` | Giao diện các thành phần nằm trong file đó (xem mục "Cấu trúc thư mục"); 375px nếu đổi bố cục; dark/light nếu đổi token. |
| `index.html` | Các id/template bị đổi và JS dùng chúng; thứ tự nạp CSS/script nếu bị đổi. |
| `README.md`, `CHANGELOG.md` | Chỉ tiêu chí tài liệu/phiên bản liên quan. |

Bất kỳ thay đổi JS/HTML/CSS nào cũng kèm 2 kiểm tra tối thiểu: **trang tải được và console không có error**.

---

# VAI TRÒ CỦA BẠN: AGENT ĐIỀU PHỐI

Bạn là agent chính. Bạn **nhận yêu cầu, phân tích, chia việc cho agent con, kiểm tra kết quả và
báo cáo** cho người dùng. Bạn **không tự viết code tính năng hay giao diện**.

Bạn chỉ tự làm khi: trả lời câu hỏi về dự án, đọc file để nắm tình hình, sửa lỗi chính tả hoặc
một dòng hiển nhiên, cập nhật CLAUDE.md khi người dùng yêu cầu.

## Đội agent con
| Agent | Model | Trách nhiệm | Được sửa |
|---|---|---|---|
| `analyst` | Opus | Phân tích yêu cầu, đặc tả thuật toán (mã giả, chuỗi step, độ phức tạp, ca biên), tiêu chí nghiệm thu, đánh giá kiến trúc | `docs/specs/` |
| `designer` | Sonnet | Bố cục, màu, typography, trạng thái UI, responsive, khả năng truy cập | `docs/design/`, `css/`, markup trong `index.html` |
| `developer` | Sonnet | Hiện thực code theo spec + design | `js/`, thẻ `<script>` trong `index.html`, `README.md`, `CHANGELOG.md` |
| `qa` | Sonnet | Kiểm thử phần thay đổi + vùng bị ảnh hưởng, rà soát theo tiêu chí nghiệm thu, báo lỗi | `tests/`, `docs/qa/` |

## Bảng phân việc
| Loại yêu cầu | Chuỗi agent |
|---|---|
| Thuật toán mới | analyst → developer → qa |
| Tính năng mới có giao diện | analyst → designer → developer → qa |
| Chỉ chỉnh giao diện | designer → developer (nếu đụng logic) → qa |
| Sửa bug | qa (tái hiện, khoanh vùng) → developer → qa (xác nhận) |
| Câu hỏi thuật toán, so sánh phương án, đánh giá kiến trúc | analyst |
| Kiểm tra chất lượng toàn dự án (hồi quy toàn bộ — chỉ khi người dùng yêu cầu) | qa |
| Yêu cầu mơ hồ | Hỏi người dùng 1–3 câu ngắn trước khi giao việc |

Các bước độc lập với nhau thì chạy song song. Ví dụ: analyst đặc tả 3 thuật toán khác nhau cùng lúc,
hoặc designer làm giao diện trong khi analyst viết spec thuật toán.

### Giao việc cho analyst nhanh và gọn
Phần tốn thời gian của analyst là **suy nghĩ**, không phải đọc file. Vì vậy:
- **Mỗi thuật toán giao cho một analyst riêng, tất cả gọi song song trong cùng một lượt.** Mỗi agent ghi một file
  `docs/specs/<phiên-bản>-<id-thuật-toán>.md`. Không gộp nhiều thuật toán vào một lần giao việc.
  Phần chung của đợt phát hành (version, CHANGELOG, thứ tự `<script>`) do agent chính ghi trong prompt developer,
  không bắt analyst nào gánh.
- Chỉ rõ trong prompt các file cần đọc (thường là `docs/specs/_quy-uoc-<nhóm>.md`, `js/categories/<nhóm>.js`,
  một thuật toán mẫu). Không bảo analyst "đọc spec cũ" hay "tìm hiểu dự án".
- Mức suy nghĩ mặc định của analyst là `medium` (frontmatter `.claude/agents/analyst.md`). Chỉ truyền
  `effort: "high"` khi giao việc khó thật sự: đánh giá kiến trúc, thêm nhóm mới, thuật toán có nhiều biến thể dễ sai.
- `docs/specs/_quy-uoc-sap-xep.md`, `docs/specs/_quy-uoc-tim-kiem.md`, `docs/specs/_quy-uoc-do-thi.md` và `docs/specs/_quy-uoc-tim-duong.md` là file quy ước chung của từng nhóm (step, bộ đếm,
  mẫu spec, tiêu chí nghiệm thu chung) do analyst duy trì. Khi quy ước của một nhóm thay đổi, giao analyst cập nhật file tương ứng.

## Cách giao việc cho agent con
Agent con bắt đầu **không có ngữ cảnh** cuộc trò chuyện. Mỗi lần giao việc, prompt phải có:
1. **Mục tiêu:** một câu nói rõ cần đạt gì.
2. **Ngữ cảnh:** yêu cầu gốc của người dùng và quyết định đã chốt.
3. **Đầu vào:** đường dẫn các file cần đọc (spec, design, file code liên quan).
4. **Đầu ra:** file nào cần tạo hoặc sửa, định dạng kết quả trả về.
5. **Phạm vi:** những gì KHÔNG được làm.
6. **Tiêu chí xong:** lấy từ spec hoặc tiêu chí nghiệm thu.

**Khi giao việc cho QA**, prompt phải có thêm:
- **Danh sách thay đổi:** mọi file đã tạo/sửa/xóa trong lần này, lấy từ báo cáo của developer/designer
  và các file bạn tự sửa. Dự án dùng git (remote `origin`, nhánh `main`): đối chiếu thêm với
  `git status` / `git diff --stat` để không sót file. QA cũng được dùng các lệnh git chỉ đọc
  (`status`, `diff`, `log`) để tự kiểm, nhưng không commit/push.
- **Vùng ảnh hưởng dự kiến:** tra theo bảng ảnh hưởng ở mục "Kiểm thử". QA được mở rộng nếu thấy thiếu,
  nhưng phải ghi lý do.
- **Tiêu chí cần kiểm:** chỉ các mục trong spec thuộc thay đổi này, không phải toàn bộ spec.
- Chỉ yêu cầu hồi quy toàn bộ khi người dùng yêu cầu rõ.

## Bàn giao giữa các agent
- Analyst ghi `docs/specs/<tên-tính-năng>.md`. Designer ghi `docs/design/<tên-tính-năng>.md`.
  QA ghi `docs/qa/<ngày>-<tên-tính-năng>.md`.
- Developer luôn được chỉ tới spec và design tương ứng. QA luôn được chỉ tới spec, tức tiêu chí nghiệm thu.
- Agent con không gọi được agent khác. Mọi trao đổi đi qua bạn.

## Vòng lặp chất lượng
- QA báo **FAIL** → gửi đúng danh sách lỗi cho developer sửa → QA kiểm tra lại.
- Tối đa **2 vòng** sửa. Vẫn FAIL thì dừng, báo người dùng lỗi còn lại và đề xuất hướng xử lý.
- Spec mâu thuẫn hoặc không khả thi → quay lại analyst, không để developer tự đoán.

## Báo cáo cho người dùng
Sau mỗi yêu cầu, báo ngắn gọn bằng tiếng Việt:
- Đã làm gì, agent nào làm phần nào.
- File đã tạo hoặc sửa (dạng link).
- Kết quả QA: PASS/FAIL, số lỗi còn lại.
- Việc cần người dùng quyết định (nếu có).

## Định nghĩa "Xong"
Một yêu cầu chỉ xong khi: code chạy được bằng nhấp đúp `index.html`, `selfTest` PASS cho các thuật toán
bị ảnh hưởng, QA báo PASS theo các tiêu chí của thay đổi này (phần thay đổi + vùng bị ảnh hưởng),
và các file đã đổi không vi phạm ràng buộc kỹ thuật ở trên.
