# Quy ước chung nhóm Đồ thị (dành cho Analyst)

Nguồn sự thật cấp nhóm: `docs/specs/v0.9.0-nhom-do-thi.md` (dữ liệu đầu vào, renderer nền) + `docs/specs/v0.10.0-do-thi-dot-1.md` (giao kèo
`requires`/legend tag/`initState(input, algo)`, step `cycle`, state mới, kiểu `dag`, `AS.graphRef`, renderer theo `task`); khi đã hiện thực là
`js/categories/graph.js`, `graph-data.js`, `graph-gen.js`, `graph-ref.js`. Spec thuật toán đồ thị chỉ cần đọc file này (+ một thuật toán mẫu:
`js/algorithms/graph/bfs.js` cho hàng đợi, `dfs.js` cho ngăn xếp lời gọi). File này không lặp lại kiến trúc chung trong CLAUDE.md.

## 0. Bối cảnh đã chốt
- Thuật toán: v0.9 BFS (`bfs`), DFS (`dfs`); v0.10 `connected-components`, `cycle-detection`, `bipartite-check`, `topo-kahn`, `topo-dfs`.
  Dijkstra/A* thuộc nhóm Tìm đường; Prim/Kruskal, liên thông mạnh để đợt sau.
- Input của `run` (bản sao): `{ n, edges, directed, start, pos, layout }`.
  - `1 ≤ n ≤ 16`, đỉnh `0..n−1`; `start` (gọi là **`s`**) ∈ `[0, n−1]`.
  - `edges`: mảng `[u, v]` **đã chuẩn hóa và sắp tăng theo (u, v)**: có hướng → cạnh u → v, không trùng; vô hướng → `u < v`, không trùng.
    Không khuyên. Có thể rỗng. `pos`, `layout` chỉ để vẽ — thuật toán **không** đọc.
- **Danh sách kề**: `AS.graphData.neighbors(input)` → `number[][]`, mỗi danh sách **tăng dần** (vô hướng: mỗi cạnh vào cả hai đầu).
  Mọi thuật toán duyệt kề **theo thứ tự tăng dần** ⇒ tất định, khớp tham chiếu. Không tự dựng danh sách kề khác.
- **Hai phạm vi duyệt** (trường thuật toán `wholeGraph`, infoField "Duyệt toàn đồ thị"):
  - `wholeGraph: false` (BFS, DFS): **chỉ thành phần tới được từ `s`**; đỉnh không tới được giữ "chưa thăm" (khung cuối: "Không tới được").
  - `wholeGraph: true` (5 thuật toán v0.10): vòng ngoài `x = 0, 1, …, n−1` (tăng dần), đỉnh chưa thăm mở cây mới; Kahn: mọi đỉnh bậc vào 0 tăng dần.
    **Không đọc `input.start`**; đổi `s` không đổi step nào.
- **Điều kiện áp dụng** (`requires`, giao kèo tổng quát): `{ directed: true }` (Kahn, tô-pô DFS), `{ directed: false }` (thành phần liên thông,
  hai phía); vắng = cả hai chế độ. Thuật toán không hợp bị làm mờ trong danh sách; generator được giả định input luôn thỏa `requires`.
- Biến thể đã chốt ở cấp nhóm:
  - **BFS**: đánh dấu khi **đưa vào hàng đợi**; thứ tự thăm = thứ tự vào hàng đợi. Thành phần liên thông và hai phía dùng đúng khung này + vòng ngoài.
  - **DFS**: bản **đệ quy** (ngăn xếp khung mô phỏng trong generator); ngăn xếp hiển thị = các lời gọi đang mở; thứ tự thăm = tiền thứ tự.
    Phát hiện chu trình và tô-pô DFS dùng khung này + vòng ngoài. Màu trắng/xám/đen = chưa thăm / trong ngăn xếp / đã `pop`.
  - **Dừng sớm**: gặp chu trình/xung đột đầu tiên → `cycle` rồi `done` (không `pop` dọn ngăn xếp/hàng đợi).
  - **Kahn**: bậc vào có sẵn trong state từ bước 0 (dòng "tính bậc vào" không yield); hàng đợi FIFO.
- Trong mã giả và `msg`: đỉnh bắt đầu `s`, vòng ngoài `x`, đỉnh đang xét `u`, đỉnh kề `v`, hàng đợi `Q`, ngăn xếp `S`, cha `cha[v]`, kết quả tô-pô `L`,
  bậc vào `indeg[v]`, phía `phía[v]`, nhãn thành phần `c`.

## 1. Step
Trường chung `type`, `line` (1..`pseudocode.length`; riêng `done` có `line: null`), `msg` (tiếng Việt, không rỗng).
Step là object thuần, chỉ số/chuỗi/`null`. **Không** dùng `i`, `j`, `value`, `range`.

| type | Trường (đủ và chỉ đủ) | Ý nghĩa | Hiệu ứng `applyStep` |
|---|---|---|---|
| `visit` | `v`; `from` (`null` với gốc, không thì đỉnh cha) | đánh dấu `v` đã thăm, `cha[v] = from` | `order.push(v)`, `parent[v]`, `depth[v]` (gốc 0); gốc: `compCount++`, `comp[v] = compCount`; con: `comp[v] = comp[from]` |
| `push` | `v`; `ds ∈ 'queue' \| 'stack'` | đưa `v` vào cuối Q / lên đỉnh S | `frontier.push(v)`; `stack` → `current = v` |
| `pop` | `v`; `ds` | lấy `v` khỏi đầu Q / đỉnh S | `popped.push(v)`; queue: `current = v`; stack: `current` = đỉnh S mới hoặc `null` |
| `edge` | `u`, `v` (cạnh `u → v` có thật; vô hướng: một trong hai chiều) | xét cạnh từ đỉnh hiện tại `u` tới `v` | `activeEdge = [u, v]` (tạm), `examined[k] = true`; có hướng: `indeg[v]−−` |
| `cycle` | `u`, `v` | cạnh vừa xét khép một chu trình (hai phía: xung đột ⇒ chu trình lẻ) | `cycle = { u, v, nodes }` (LCA trên cây cha, `nodes = [v, …, u]`), `activeEdge = [u, v]` |
| `done` | (không) | kết thúc | `done = true`, `current = null` |

`current` không có trường riêng: queue → đỉnh vừa `pop`; stack → đỉnh trên cùng S. Mọi step xóa `activeEdge` trước khi áp (riêng `cycle` đọc
`activeEdge` cũ để kiểm). Những gì suy ra được thì **không** thêm type: phía A/B = `depth` chẵn/lẻ; giảm bậc vào = `edge`; xuất tô-pô = `pop`
(Kahn: thứ tự `pop`; DFS: đảo ngược); thành phần = `visit` gốc.

Quy tắc chuỗi step:
1. Một thuật toán chỉ dùng **một** `ds` (queue: BFS, CC, hai phía, Kahn; stack: DFS, chu trình, tô-pô DFS).
2. Mỗi đỉnh được thăm có **đúng một** `visit`, **đúng một** `push`, **tối đa một** `pop` (đúng một khi không có `cycle`); `visit v` và `push v`
   **đứng liền nhau** (queue: `visit` rồi `push`; stack: `push` rồi `visit`). Đỉnh không được thăm không có `visit/push/pop`.
3. `wholeGraph: false`: step đầu thuộc cặp `visit s`/`push s` (`from: null`), không gốc nào khác. `wholeGraph: true`: gốc (`from: null`) là đỉnh
   chưa thăm nhỏ nhất ở vòng ngoài (Kahn: các nguồn tăng dần, tất cả trước `pop` đầu tiên). Không có step "khởi tạo" nào khác.
4. Mỗi lần đọc một phần tử danh sách kề của `u` là **đúng một** `edge u v`, kể cả khi bỏ qua (msg nói lý do). `edge` chỉ khi `u` là `current`.
   Có hướng: mỗi cạnh bị xét tối đa một lần.
5. `edge u v` dẫn tới thăm thì cặp `visit v`/`push v` (`from = u`) đứng **ngay sau** nó. Dẫn tới chu trình/xung đột thì `cycle u v` đứng ngay sau.
6. `cycle`: tối đa một lần, **ngay sau** `edge u v` cùng `(u, v)`, **ngay trước** `done`. Không có `cycle` ⇒ kết thúc với `frontier` rỗng.
   Rồi đúng một `done` (msg §4). Không step ghi/sửa input; tất định; không DOM/hẹn giờ/async.
7. Tổng step = `2·V + P + E + C + 1` (`V` số `visit`, `P` số `pop`, `E` số `edge`, `C` số `cycle`); không `cycle` ⇒ `3·V + E + 1`.
   BFS/DFS: `V = V_r` đỉnh tới được. Spec phải ghi tổng step cho ví dụ và ca biên.
8. Muốn thêm `type` mới: nêu thành câu hỏi mở, không tự thêm (đụng `graph.js`, renderer, `stepFilters`, CSS chấm panel).

Ví dụ chuỗi type (không phải spec, chưa có `line`): vô hướng `n = 4`, cạnh `0-1, 0-2, 1-3`, `s = 0`.
- BFS (19 step): `visit 0` `push 0` `pop 0` `edge 0,1` `visit 1` `push 1` `edge 0,2` `visit 2` `push 2` `pop 1` `edge 1,0` `edge 1,3`
  `visit 3` `push 3` `pop 2` `edge 2,0` `pop 3` `edge 3,1` `done`.
- DFS (19 step): `push 0` `visit 0` `edge 0,1` `push 1` `visit 1` `edge 1,0` `edge 1,3` `push 3` `visit 3` `edge 3,1` `pop 3` `pop 1`
  `edge 0,2` `push 2` `visit 2` `edge 2,0` `pop 2` `pop 0` `done`.
- Phát hiện chu trình trên `0-1, 0-2, 1-3, 2-3` (16 step trên ví dụ U của spec đợt): `… edge 2,0` `cycle 2,0` `done`, `nodes = [0, 1, 3, 2]`.

**State** (`initState(input, algo)`, xem spec v0.10 §4.4): trường v0.9 (`order, orderOf, parent, depth, frontier, frontierKind, maxFrontier,
current, activeEdge, examined, done, fault`) + `wholeGraph`, `task` (từ `algo`), `comp`, `compCount`, `popped`, `indeg` (có hướng: bậc vào còn lại), `cycle`.

**Máy thực sự kiểm gì:**
- `validateStep` (không trạng thái): miền chỉ số; `visit.from` là `null` hoặc đỉnh ≠ `v` có cạnh `from → v`; `ds` hợp lệ; `edge`/`cycle` là cạnh có thật
  (đúng chiều khi có hướng); không trường thừa; type lạ → lỗi. Không kiểm `line`, `msg`.
- `applyStep` ghi `state.fault` (lỗi đầu tiên): `visit` lặp đỉnh / (`!wholeGraph`) gốc khác `s` hoặc gốc thứ hai / `from` chưa thăm /
  (Kahn) `indeg[v] ≠ 0`; `push` đổi `ds`; `pop` rỗng hoặc sai phần tử; `edge` khi `u ≠ current`, `u` chưa thăm, cạnh có hướng xét lần hai;
  `cycle` không ngay sau `edge` cùng cặp, `u ≠ current`, `v` chưa thăm, khác cây; mọi step khác `done` sau `cycle`.
- `verify` của nhóm: `!wholeGraph` → như v0.9 (tập thăm = tập tới được, cây cha, `depth`, `frontier` rỗng, cạnh đã xét = cạnh có đuôi tới được).
  `wholeGraph` → cây cha hợp lệ với nhiều gốc; không `cycle` ⇒ `frontier` rỗng, mọi cạnh của đỉnh đã thăm đã xét, thăm đủ `n` (trừ Kahn);
  cạnh đã xét ⇒ đuôi đã thăm; có `cycle` ⇒ `AS.graphRef.cycleCertificate` hợp lệ.
- `verify` của thuật toán: so khớp chính xác tham chiếu (`AS.graphData.traverse` cho BFS/DFS; `AS.graphRef.forest/kahn` cho v0.10, tiền tố khi dừng sớm)
  **và** chứng nhận độc lập (thứ tự tô-pô hợp lệ, chu trình hợp lệ, tô màu hợp lệ, đỉnh kẹt có cạnh vào từ đỉnh kẹt…) — bảng §5 spec đợt.
- `selftest.js` (core): `type ∈ stepTypes`, `msg` không rỗng, `line` hợp lệ, đúng một `done` ở cuối, tất định, không sửa input, tua/lùi nhất quán;
  chỉ chạy ca có `options` thỏa `requires`.
- **Không** máy nào kiểm: "`visit`/`push` liền nhau", vị trí `cycle` so với `edge` ngoài luật fault, msg, độc lập với `s`. QA kiểm theo §7.

## 2. Bộ đếm (core đếm theo `statKeys`, chỉ phụ thuộc `type`)
| type | Đỉnh đã thăm | Cạnh đã xét |
|---|---|---|
| `visit` | +1 | |
| `edge` | | +1 |
| `push`, `pop`, `cycle`, `done` | | |

Cuối chuỗi: Đỉnh đã thăm = `V`, Cạnh đã xét = `E`. Bộ đếm "Bước" do core thêm.

## 3. Khai báo thuật toán
`AlgoSim.register({ id, category: 'graph', name, complexity, shortestPath, wholeGraph, task?, requires?, legendTags, description, pseudocode, run, verify })`
- `name`: tiếng Anh + cách làm trong ngoặc, vd "Breadth-First Search (BFS)", "Topological Sort (Kahn)". `description`: 2–3 câu tiếng Việt cho người học
  (nêu cấu trúc dữ liệu dùng, kết luận thuật toán trả lời).
- `complexity`: `{ best, avg, worst, space }`, ký hiệu `O(V + E)`, `O(V)`; nếu best khác (vd dừng sớm) thì giải thích trong spec.
- `shortestPath` (infoField "Đường đi ngắn nhất"): BFS `true`, còn lại `false`. `wholeGraph` (infoField "Duyệt toàn đồ thị"): BFS/DFS `false`, v0.10 `true`.
  Nhóm Đồ thị **không** dùng `stable`, `inPlace`, `requiresSorted`.
- `task` ∈ `'traverse' | 'components' | 'cycle' | 'bipartite' | 'topo-kahn' | 'topo-dfs'` (vắng = `traverse`): renderer và cột "Kết luận" đọc qua state.
- `requires`: `{ directed: boolean }` khi chỉ hợp một chế độ. `legendTags`: tag legend cần hiện (`finished`, `reach`, `stuck`, `components`, `sides`, `tree`, `cycle`).
- `run: function* (input)`: không sửa `input`; dùng `AS.graphData.neighbors(input)`; `wholeGraph` thì không đọc `input.start`.
- `verify: function (input, finalState) { … }` → `null` hoặc chuỗi lỗi tiếng Việt (§1 "Máy thực sự kiểm gì").
- `pseudocode`: 1–15 chuỗi, thụt 2 dấu cách mỗi cấp, không số dòng. Từ khóa: `với mỗi v kề u (tăng dần):`, `với mỗi x = 0..n−1:`, `nếu …:`,
  `ngược lại:`, `trong khi Q khác rỗng:`, `hàm DFS(u):`, gán `←`, `≠`. Spec ghi nguyên văn; developer chép nguyên văn.
  Mỗi dòng sinh step phải tách được (một dòng sinh hai step cũng được, vd "đẩy u lên S; đánh dấu u").

## 4. Quy ước msg
- Câu ngắn; cạnh vô hướng `u – v` (U+2013), có hướng `u → v`; danh sách `[1, 3, 4]`, rỗng `[]`; tập `{0, 1}`, rỗng `{}`. Giá trị lấy tại thời điểm yield.
- Helper `AS.graphMsg`: `list`, `visit`, `edge`, `done` (BFS/DFS) + `arrow`, `set`, `cycleText`, `conclusion` và các hàm chuỗi kết luận (spec đợt §4.9).
- BFS/DFS (`wholeGraph: false`), mỗi nhánh một mẫu cố định:
  - `visit` gốc: `Bắt đầu từ đỉnh s = {s}: đánh dấu đã thăm (thứ tự 1)`; khác: `Đánh dấu đỉnh {v} đã thăm (thứ tự {k}), cha của {v} là {from}`.
  - `push` queue: `Thêm {v} vào cuối hàng đợi: Q = [{…}]`; stack: `Gọi DFS({v}): đẩy {v} lên ngăn xếp: S = [{…}]` (đáy → đỉnh).
  - `pop` queue: `Lấy {v} khỏi đầu hàng đợi, xét các đỉnh kề của {v}: Q = [{…}]`;
    stack: `Đỉnh {v} đã xét hết đỉnh kề → quay lui, lấy {v} khỏi ngăn xếp: S = [{…}]`.
  - `edge`: `Xét cạnh {u} – {v}: đỉnh {v} chưa thăm → thăm {v}` / `Xét cạnh {u} – {v}: đỉnh {v} đã thăm → bỏ qua` (có hướng dùng `→`).
  - `done`: `Hoàn tất! Đã thăm cả {n} đỉnh theo thứ tự: {o}.` / `Hoàn tất! Đã thăm {k}/{n} đỉnh theo thứ tự: {o}. Không tới được từ đỉnh {s}: {…}.`
- Thuật toán `wholeGraph`: spec tự đặt mẫu cho từng nhánh (gốc mới, mỗi lý do bỏ qua cạnh, `cycle`…), **không** nhắc `s`, không dùng `M.visit` gốc/`M.done`.
  `done` nguyên văn: `Hoàn tất! {Kết luận}.` với `{Kết luận}` đúng bảng §4.5 spec đợt (cùng chữ với cột "Kết luận"). Msg `cycle` phải chứa `cycleText`.

## 5. Quy ước khi đặc tả
- Spec thuật toán ghi rõ dòng mã giả cho từng type (mọi nhánh của `edge`) và vị trí cặp `visit`/`push` theo §1.2.
- `current` sau mỗi step phải khớp ý mã giả: queue xét kề của đỉnh vừa lấy ra; stack xét kề của đỉnh trên cùng S.
- Không đổi `graph*.js`, renderer, giao kèo trong spec thuật toán; cần gì thêm thì nêu câu hỏi mở.

## 6. Mẫu spec một thuật toán (`docs/specs/v<phiên bản>-<id>.md`, ~100–200 dòng)
1. **Mục tiêu**. 2. **Phạm vi** (file tạo, thẻ `<script>` theo thứ tự trong spec đợt, cái không làm).
3. **Đặc tả**: ý tưởng (2–3 câu); biến thể + lý do (tham chiếu §0); metadata (`id`, `name`, `complexity`, `shortestPath`, `wholeGraph`, `task`,
   `requires`, `legendTags`, `description`); `pseudocode` nguyên văn (khối code, đánh số để tham chiếu); hàm `verify` (so khớp tham chiếu + chứng nhận).
4. **Ánh xạ step**: bảng `Dòng | Khi nào | type + trường | msg mẫu`; dòng không yield ghi "(không yield)".
5. **Ví dụ chạy tay**: ví dụ chuẩn của spec đợt (U/U' cho vô hướng, D/D' cho có hướng; thuật toán cả hai chế độ làm cả hai): 3–5 step đầu + các step
   quanh `cycle` (nếu có) + step cuối, tổng step, bộ đếm cuối, kết luận; BFS/DFS dùng `0-1, 0-2, 1-3, 2-3, 3-4`, `s = 0`.
6. **Ca biên** (bảng: ca → tổng step, Đỉnh đã thăm, Cạnh đã xét, kết luận/thứ tự): `n = 1`; không cạnh; đường thẳng; chu trình chẵn/lẻ; K4;
   không liên thông (tính chất chỉ ở thành phần cuối); có hướng: hai chiều `0↔1`, DAG nhiều nguồn, chu trình không tới được từ 0; cạnh nhập
   lộn xộn (chứng minh duyệt kề tăng dần); với `wholeGraph`: hai giá trị `s` khác nhau cho cùng chuỗi step. Chỉ ca hợp `requires`.
7. **Tiêu chí nghiệm thu**: "Đạt mọi mục §7 của `_quy-uoc-do-thi.md`" + các mục riêng đánh số.
8. **Câu hỏi mở**.

## 7. Tiêu chí nghiệm thu chung (mọi thuật toán đồ thị)
- [ ] D1. `node tests/run-selftest.js` và `AlgoSim.selfTest()` PASS cho thuật toán (mọi ca của `test.inputs` thỏa `requires`, n = 1 và 16), gồm `verify` nhóm và thuật toán.
- [ ] D2. Mọi step thỏa §1: `type ∈ {visit, push, pop, edge, cycle, done}`, đủ và chỉ đủ trường, `line` trong `[1, pseudocode.length]` (hoặc `null` với `done`), `msg` không rỗng.
- [ ] D3. Một `ds` đúng thuật toán; mỗi đỉnh được thăm đúng một `visit`/`push`, tối đa một `pop` (đúng một khi không `cycle`), `visit`–`push` liền nhau theo §1.2; gốc đúng §1.3.
- [ ] D4. Số `edge` đúng spec; mỗi `edge` có `u` = đỉnh đang xét; `edge` dẫn tới thăm đứng ngay trước cặp `visit`/`push` với `from = u`; có hướng không xét cạnh hai lần.
- [ ] D5. Kết quả bằng tham chiếu (duyệt kề tăng dần); ca "cạnh nhập lộn xộn" cho cùng kết quả với cạnh đã sắp.
- [ ] D6. Step cuối `done` (`line: null`), msg nguyên văn §4; tổng step = `2·V + P + E + C + 1`.
- [ ] D7. Không sửa input; tất định; tua/lùi nhất quán; `fault` luôn `null` ở mọi bước.
- [ ] D8. Metadata §3 và `pseudocode` khớp nguyên văn spec, ≤ 15 dòng.
- [ ] D9. Ví dụ chạy tay và bảng ca biên trong spec khớp chính xác (type, trường, line, tổng step, bộ đếm, kết luận).
- [ ] D10. Bộ đếm cuối: Đỉnh đã thăm = `V`, Cạnh đã xét = `E` (§2).
- [ ] D11. Dòng tô sáng = `steps[k−1].line`; canvas đúng theo `task` (spec đợt §4.11); panel "Tất cả các bước" đúng chấm/bộ lọc.
- [ ] D12. File < 300 dòng, comment tiếng Việt, không số phiên bản, không `console.log`/DOM/hẹn giờ/`import`/`export`; đúng một thẻ `<script>`; trang tải không lỗi console.
- [ ] D13. `wholeGraph: true`: mọi giá trị `s` cho chuỗi step giống hệt; không vẽ vòng `s`.
- [ ] D14. `cycle` (nếu có): tối đa một, ngay sau `edge` cùng `(u, v)`, ngay trước `done`; `nodes` đúng LCA; msg chứa chu trình.
- [ ] D15. `requires` đúng spec: thuật toán mờ kèm gợi ý đúng ở chế độ không hợp; `legendTags` làm legend hiện đúng mục.
- [ ] D16. `verify` riêng có cả so khớp tham chiếu và chứng nhận độc lập; sửa tay một step (vd đảo hai đỉnh kề) làm selfTest FAIL.
