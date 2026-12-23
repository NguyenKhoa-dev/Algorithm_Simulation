# Quy ước chung nhóm Đồ thị (dành cho Analyst)

Nguồn sự thật cấp nhóm: `docs/specs/v0.9.0-nhom-do-thi.md` (dữ liệu đầu vào, state, renderer, thay đổi core/ui) và khi đã hiện thực là
`js/categories/graph.js` + `js/categories/graph-data.js`. Spec thuật toán đồ thị chỉ cần đọc file này (+ một thuật toán mẫu, vd
`js/algorithms/searching/binary.js`, để xem cách viết generator). File này không lặp lại kiến trúc chung trong CLAUDE.md.

## 0. Bối cảnh đã chốt
- Đợt đầu: BFS (`bfs`), DFS (`dfs`). File `js/algorithms/graph/bfs.js`, `dfs.js`. Dijkstra/A* thuộc nhóm Tìm đường; Prim/Kruskal/tôpô để đợt sau.
- Input của `run` (bản sao): `{ n, edges, directed, start, pos, layout }`.
  - `1 ≤ n ≤ 16`, đỉnh `0..n−1`; `start` (gọi là **`s`**) ∈ `[0, n−1]`.
  - `edges`: mảng `[u, v]` **đã chuẩn hóa và sắp tăng theo (u, v)**: có hướng → cạnh u → v, không trùng; vô hướng → `u < v`, không trùng.
    Không khuyên. Có thể rỗng. `pos`, `layout` chỉ để vẽ — thuật toán **không** đọc.
- **Danh sách kề**: lấy bằng `AS.graphData.neighbors(input)` → `number[][]`, mỗi danh sách **tăng dần** (vô hướng: mỗi cạnh vào cả hai đầu).
  Mọi thuật toán duyệt kề **theo thứ tự tăng dần** ⇒ kết quả tất định, khớp tham chiếu. Không tự dựng danh sách kề khác.
- **Chỉ duyệt thành phần tới được từ `s`**; đỉnh không tới được giữ "chưa thăm" (renderer tô "Không tới được" ở khung cuối).
- Biến thể đã chốt ở cấp nhóm (vì `verify` so với tham chiếu `AS.graphData.traverse`):
  - **BFS**: đánh dấu đã thăm **khi đưa vào hàng đợi** (mỗi đỉnh vào hàng đợi đúng một lần); thứ tự thăm = thứ tự vào hàng đợi.
  - **DFS**: bản **đệ quy**, sinh bằng ngăn xếp lời gọi mô phỏng trong generator (không đệ quy JS thật cũng được, miễn chuỗi step đúng);
    ngăn xếp hiển thị = các lời gọi đang mở (đường đi từ `s` tới đỉnh hiện tại); thứ tự thăm = tiền thứ tự.
- Trong mã giả và `msg`: đỉnh bắt đầu `s`, đỉnh đang xét `u`, đỉnh kề `v`, hàng đợi `Q`, ngăn xếp `S`, cha `cha[v]`.

## 1. Step
Trường chung `type`, `line` (1..`pseudocode.length`; riêng `done` có `line: null`), `msg` (tiếng Việt, không rỗng).
Step là object thuần, chỉ số/chuỗi/`null`. **Không** dùng `i`, `j`, `value`, `range`.

| type | Trường (đủ và chỉ đủ) | Ý nghĩa | Hiệu ứng `applyStep` |
|---|---|---|---|
| `visit` | `v`; `from` (`null` với gốc, không thì đỉnh cha) | đánh dấu `v` đã thăm, ghi thứ tự thăm, `cha[v] = from` | `order.push(v)`, `parent[v]`, `depth[v] = depth[from] + 1` (gốc 0); cạnh `from → v` thành cạnh cây |
| `push` | `v`; `ds ∈ 'queue' \| 'stack'` | đưa `v` vào cuối hàng đợi / lên đỉnh ngăn xếp | `frontier.push(v)`; `ds = 'stack'` → `current = v` |
| `pop` | `v`; `ds` | lấy `v` khỏi đầu hàng đợi / đỉnh ngăn xếp | queue: bỏ phần tử đầu, `current = v`; stack: bỏ phần tử cuối, `current` = đỉnh ngăn xếp mới (hoặc `null`) |
| `edge` | `u`, `v` (cạnh `u → v` có trong input; vô hướng: theo một trong hai chiều) | xét cạnh từ đỉnh hiện tại `u` tới `v` (kiểm tra `v` đã thăm chưa) | `activeEdge = [u, v]` (tạm thời), `examined[cạnh] = true` (bền) |
| `done` | (không) | kết thúc | `done = true`, `current = null`; giữ `order`, `parent`, `examined` |

`current` (đỉnh đang xét) **không** có trường riêng: queue → đỉnh vừa `pop`; stack → đỉnh trên cùng ngăn xếp. Mọi step xóa `activeEdge` trước khi áp.

Quy tắc chuỗi step (mọi thuật toán duyệt):
1. Một thuật toán chỉ dùng **một** `ds` trong toàn bộ chuỗi (BFS `'queue'`, DFS `'stack'`).
2. Mỗi đỉnh tới được có **đúng một** `visit`, **đúng một** `push`, **đúng một** `pop`; `visit v` và `push v` **đứng liền nhau**
   (BFS: `visit` rồi `push` — dòng "đánh dấu" trước dòng "thêm vào Q"; DFS: `push` rồi `visit` — gọi `DFS(v)` rồi "đánh dấu v").
   Đỉnh không tới được không xuất hiện trong step nào.
3. Step đầu tiên thuộc cặp `visit s` / `push s` (`from: null`). Không có step "khởi tạo" nào khác.
4. Mỗi lần đọc một phần tử danh sách kề của `u` là **đúng một** `edge u v`, kể cả khi `v` đã thăm (msg nói "bỏ qua"). Tổng số `edge` =
   tổng bậc ra của các đỉnh tới được (vô hướng: `2 ×` số cạnh của thành phần chứa `s`). `edge` chỉ xuất hiện khi `u` là `current`.
5. `edge u v` dẫn tới thăm thì cặp `visit v`/`push v` (với `from = u`) đứng **ngay sau** nó.
6. Kết thúc: `frontier` rỗng, rồi đúng một `done` (msg §4). Không step ghi/sửa input; tất định; không DOM/hẹn giờ/async.
7. Hệ quả: tổng step = `3·V_r + E_r + 1` (`V_r` đỉnh tới được, `E_r` số `edge`) cho cả BFS và DFS. Spec phải ghi tổng step cho ví dụ và ca biên.
8. Muốn thêm `type` mới (vd `finish`, trọng số): nêu thành câu hỏi mở, không tự thêm (đụng `graph.js`, renderer, `stepFilters`, CSS chấm panel).

Ví dụ minh họa chuỗi type (không phải spec, chưa có `line`): vô hướng `n = 4`, cạnh `0-1, 0-2, 1-3`, `s = 0`.
- BFS (19 step): `visit 0` `push 0` `pop 0` `edge 0,1` `visit 1` `push 1` `edge 0,2` `visit 2` `push 2` `pop 1` `edge 1,0` `edge 1,3`
  `visit 3` `push 3` `pop 2` `edge 2,0` `pop 3` `edge 3,1` `done`. Thứ tự 0, 1, 2, 3; độ sâu cây 2; hàng chờ tối đa 2.
- DFS (19 step): `push 0` `visit 0` `edge 0,1` `push 1` `visit 1` `edge 1,0` `edge 1,3` `push 3` `visit 3` `edge 3,1` `pop 3` `pop 1`
  `edge 0,2` `push 2` `visit 2` `edge 2,0` `pop 2` `pop 0` `done`. Thứ tự 0, 1, 3, 2; độ sâu cây 2; hàng chờ tối đa 3.

**Máy thực sự kiểm gì:**
- `validateStep` (không trạng thái): miền chỉ số; `visit.from` là `null` hoặc đỉnh ≠ `v` có cạnh `from → v`; `ds` hợp lệ; `edge` là cạnh có thật
  (đúng chiều khi có hướng); không trường thừa; type lạ → lỗi. Không kiểm `line`, `msg`.
- `applyStep` ghi `state.fault` (lỗi bất nhất đầu tiên): `visit` lặp đỉnh / gốc khác `s` / `from` chưa thăm; `push` đổi `ds`; `pop` khi rỗng hoặc
  `v` không phải phần tử đầu (queue) / cuối (stack); `edge` khi `u ≠ current` hoặc `u` chưa thăm.
- `verify` của nhóm (state cuối): `done`, `fault === null`, tập thăm = tập tới được, cây cha hợp lệ, `depth` đúng, `frontier` rỗng, mọi cạnh có đuôi
  tới được đã xét và không cạnh nào khác bị xét.
- `verify` của thuật toán (trường `verify` khi `register`): `order` và `parent` **bằng đúng** `AS.graphData.traverse(input, 'bfs' | 'dfs')`.
- `selftest.js` (core): `type ∈ stepTypes`, `msg` không rỗng, `line` hợp lệ, đúng một `done` ở cuối, tất định, không sửa input, tua/lùi nhất quán.
- **Không** máy nào kiểm: "`visit`/`push` liền nhau", "`edge` dẫn tới thăm đứng ngay trước cặp đó", msg. QA kiểm theo §7.

## 2. Bộ đếm (core đếm theo `statKeys`, chỉ phụ thuộc `type`)
| type | Đỉnh đã thăm | Cạnh đã xét |
|---|---|---|
| `visit` | +1 | |
| `edge` | | +1 |
| `push`, `pop`, `done` | | |

Cuối chuỗi: Đỉnh đã thăm = `V_r`, Cạnh đã xét = `E_r`. Bộ đếm "Bước" do core thêm.

## 3. Khai báo thuật toán
`AlgoSim.register({ id, category: 'graph', name, complexity, shortestPath, description, pseudocode, run, verify })`
- `name`: "Breadth-First Search (BFS)", "Depth-First Search (DFS)". `description`: 2–3 câu tiếng Việt cho người học (nêu cấu trúc dữ liệu dùng).
- `complexity`: `{ best, avg, worst, space }`, ký hiệu `O(V + E)`, `O(V)`; nếu best khác thì giải thích trong spec.
- `shortestPath` (boolean, infoField của nhóm, nhãn "Đường đi ngắn nhất"): cây duyệt có cho đường đi ít cạnh nhất từ `s` không (BFS `true`, DFS `false`).
  Nhóm Đồ thị **không** dùng `stable`, `inPlace`, `requiresSorted`.
- `run: function* (input)`: không sửa `input`; dùng `AS.graphData.neighbors(input)`.
- `verify: function (input, finalState) { … }` → `null` hoặc chuỗi lỗi tiếng Việt; so với `AS.graphData.traverse(input, '<bfs|dfs>')`
  (trả `{ order, parent }`, `parent[s] = −1`, đỉnh chưa thăm `−1`).
- `pseudocode`: 1–15 chuỗi, thụt 2 dấu cách mỗi cấp, không số dòng. Từ khóa: `với mỗi v kề u (tăng dần):`, `nếu …:`, `ngược lại:`,
  `trong khi Q khác rỗng:`, `hàm DFS(u):`, gán `←`, `≠`. Spec ghi nguyên văn; developer chép nguyên văn.
  Mỗi dòng sinh step phải tách được (vd dòng "đánh dấu v" và dòng "thêm v vào Q" là hai dòng nếu muốn tô sáng riêng; một dòng sinh hai step cũng được).

## 4. Quy ước msg
- Câu ngắn; cạnh vô hướng viết `u – v` (gạch ngang dài U+2013), có hướng `u → v`; danh sách `[1, 3, 4]`, rỗng `[]`. Giá trị lấy tại thời điểm yield.
- Mẫu theo type (thay `Q`/`S` và "hàng đợi"/"ngăn xếp" theo `ds`; mỗi nhánh một mẫu cố định để QA so nguyên văn):
  - `visit` gốc: `Bắt đầu từ đỉnh s = {s}: đánh dấu đã thăm (thứ tự 1)`;
    khác: `Đánh dấu đỉnh {v} đã thăm (thứ tự {k}), cha của {v} là {from}`.
  - `push` queue: `Thêm {v} vào cuối hàng đợi: Q = [{…}]`; stack: `Gọi DFS({v}): đẩy {v} lên ngăn xếp: S = [{…}]` (đáy → đỉnh).
  - `pop` queue: `Lấy {v} khỏi đầu hàng đợi, xét các đỉnh kề của {v}: Q = [{…}]`;
    stack: `Đỉnh {v} đã xét hết đỉnh kề → quay lui, lấy {v} khỏi ngăn xếp: S = [{…}]`.
  - `edge`: `Xét cạnh {u} – {v}: đỉnh {v} chưa thăm → thăm {v}` / `Xét cạnh {u} – {v}: đỉnh {v} đã thăm → bỏ qua` (có hướng dùng `→`).
- `done` nguyên văn:
  - thăm đủ: `Hoàn tất! Đã thăm cả {n} đỉnh theo thứ tự: {o}.`
  - thiếu: `Hoàn tất! Đã thăm {k}/{n} đỉnh theo thứ tự: {o}. Không tới được từ đỉnh {s}: {danh sách tăng dần, cách nhau ", "}.`
  - `{o}` = thứ tự thăm nối bằng ` → `.

## 5. Quy ước khi đặc tả
- Spec thuật toán ghi rõ dòng mã giả cho từng type (kể cả hai nhánh của `edge`) và vị trí của cặp `visit`/`push` theo §1.2.
- `current` sau mỗi step phải khớp ý mã giả: BFS xét kề của đỉnh vừa lấy ra; DFS xét kề của đỉnh trên cùng ngăn xếp.
- Không đổi `graph.js`, `graph-data.js`, renderer trong spec thuật toán; cần gì thêm thì nêu câu hỏi mở.

## 6. Mẫu spec một thuật toán (`docs/specs/v0.9.0-<id>.md`, ~100–200 dòng)
1. **Mục tiêu**. 2. **Phạm vi** (file tạo, thẻ `<script>` trong nhóm algorithms sau các thuật toán tìm kiếm, cái không làm).
3. **Đặc tả**: ý tưởng (2–3 câu); biến thể + lý do (tham chiếu §0); metadata (`id`, `name`, `complexity`, `shortestPath`, `description`);
   `pseudocode` nguyên văn (khối code, đánh số để tham chiếu); hàm `verify`.
4. **Ánh xạ step**: bảng `Dòng | Khi nào | type + trường | msg mẫu`; dòng không yield ghi "(không yield)".
5. **Ví dụ chạy tay**: đồ thị vô hướng 5 đỉnh có chu trình (vd `0-1, 0-2, 1-3, 2-3, 3-4`, `s = 0`): 3–5 step đầu + step cuối, tổng step,
   bộ đếm cuối, thứ tự thăm, độ sâu cây, hàng chờ tối đa; thêm một dòng cho bản có hướng cùng cạnh.
6. **Ca biên** (bảng: ca → tổng step, Đỉnh đã thăm, Cạnh đã xét, thứ tự thăm): `n = 1`; `s` cô lập; đường thẳng từ đầu và từ giữa;
   chu trình; sao từ lá; đồ thị đầy đủ K4; không liên thông; có hướng với `s` không có cạnh ra; có hướng chu trình; cạnh nhập lộn xộn
   (chứng minh duyệt kề tăng dần).
7. **Tiêu chí nghiệm thu**: "Đạt mọi mục §7 của `_quy-uoc-do-thi.md`" + các mục riêng đánh số.
8. **Câu hỏi mở**.

## 7. Tiêu chí nghiệm thu chung (mọi thuật toán đồ thị)
- [ ] D1. `node tests/run-selftest.js` và `AlgoSim.selfTest()` PASS cho thuật toán (mọi ca của `test.inputs`, cả vô hướng và có hướng, n = 1 và 16), gồm `verify` của nhóm và của thuật toán.
- [ ] D2. Mọi step thỏa §1: `type ∈ {visit, push, pop, edge, done}`, đủ và chỉ đủ trường, `line` trong `[1, pseudocode.length]` (hoặc `null` với `done`), `msg` không rỗng.
- [ ] D3. Một `ds` duy nhất đúng thuật toán; mỗi đỉnh tới được đúng một `visit`/`push`/`pop`, `visit`–`push` liền nhau theo thứ tự §1.2; đỉnh không tới được không có step.
- [ ] D4. Số `edge` = tổng bậc ra của đỉnh tới được; mỗi `edge` có `u` = đỉnh đang xét; `edge` dẫn tới thăm đứng ngay trước cặp `visit`/`push` với `from = u`.
- [ ] D5. Thứ tự thăm và cây cha bằng tham chiếu (duyệt kề tăng dần); ca "cạnh nhập lộn xộn" cho cùng kết quả với cạnh đã sắp.
- [ ] D6. Step cuối `done` (`line: null`), msg nguyên văn §4 theo nhánh; tổng step = `3·V_r + E_r + 1`.
- [ ] D7. Không sửa input; tất định; tua/lùi nhất quán; `fault` luôn `null` ở mọi bước.
- [ ] D8. Metadata (`id`, `name`, `category: 'graph'`, `complexity`, `shortestPath`, `description`, `verify`) và `pseudocode` khớp nguyên văn spec, ≤ 15 dòng.
- [ ] D9. Ví dụ chạy tay và bảng ca biên trong spec khớp chính xác (type, trường, line, tổng step, bộ đếm, thứ tự thăm).
- [ ] D10. Bộ đếm cuối: Đỉnh đã thăm = `V_r`, Cạnh đã xét = `E_r` (§2).
- [ ] D11. Dòng tô sáng = `steps[k−1].line`; canvas hiện đúng đỉnh đang xét, hàng đợi/ngăn xếp, cạnh cây; panel "Tất cả các bước" đúng chấm/bộ lọc.
- [ ] D12. File < 300 dòng, comment tiếng Việt, không số phiên bản, không `console.log`/DOM/hẹn giờ/`import`/`export`; đúng một thẻ `<script>`; trang tải không lỗi console.
