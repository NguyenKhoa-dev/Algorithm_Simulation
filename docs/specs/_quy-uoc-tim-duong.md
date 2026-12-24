# Quy ước chung nhóm Tìm đường (dành cho Analyst)

Nguồn sự thật cấp nhóm: `docs/specs/v0.12.0-nhom-tim-duong.md` (dữ liệu, kiểu sinh, nhập tay, state, renderer, file) + mục "Bổ sung v0.13.0" cuối file đó;
khi đã hiện thực là `js/categories/grid-*.js`, `pathfinding.js`. Spec thuật toán tìm đường chỉ cần đọc file này (+ một thuật toán mẫu, vd
`js/algorithms/pathfinding/grid-bfs.js`). File này không lặp lại kiến trúc chung trong CLAUDE.md.

## 0. Bối cảnh đã chốt
- Thuật toán v0.12: `grid-bfs` (BFS), `dijkstra`, `astar` (A*). **v0.13.0:** `greedy-best-first` (Greedy Best-First, `priority: 'h'`), `grid-dfs`
  (DFS, `priority: 'lifo'`). Sau này: đi chéo, Bellman-Ford (mô hình khác, §1.5).
- Input của `run` (bản sao): `{ rows, cols, cost, start, goal }`. Ô = chỉ số `k = r·cols + c` (từ 0). `cost[k] = 0` là tường, `1..9` là chi phí
  **đi vào** ô. `start ≠ goal`, cả hai chi phí 1. Gọi tắt: S = `start`, E = `goal`.
- Ô kề: **chỉ** qua `AS.gridData.neighbors(input, u)` — 4 hướng, thứ tự cố định **trên → phải → dưới → trái**, đã bỏ tường và ô ngoài lưới;
  mỗi phần tử cho biết ô `v` và hướng `d` (0..3, tên qua `AS.gridMsg.dir(d)`). Không tự dựng danh sách kề khác.
- Chi phí bước `u → v`: `AS.gridData.stepCost(input, v, weighted)` = `cost[v]` nếu `weighted`, ngược lại `1`.
  **Thuật toán `weighted: false` không đọc `input.cost`** (chỉ gián tiếp qua `neighbors`).
- Heuristic: `h(v) = AS.gridData.manhattan(input, v, goal)` = `|Δr| + |Δc|` (chấp nhận được, nhất quán).
- **Dừng khi lấy E ra** (`close E` → `found`), không dừng lúc phát hiện E. Tìm thấy thì truy vết theo cha từ E về S.
- Trong mã giả và `msg`: ô bắt đầu `S`, đích `E`, ô đang duyệt `u`, ô kề `v`, hàng đợi `Q`, hàng đợi ưu tiên `PQ`, ngăn xếp `St` (msg: "ngăn xếp"),
  chi phí/số bước từ S `g[v]`, cha `cha[v]`, heuristic `h(v)`, khóa `f`. Toạ độ in `(r, c)` từ 0 (`AS.gridMsg.cell`).

### 0.1 Tập mở theo `priority` (v0.13.0: bảng thống nhất, nguồn sự thật cho state, tham chiếu, renderer)
Tập mở luôn là danh sách bản ghi `[f, g, seq, v]` (`seq` = thứ tự đưa vào, duy nhất). Cập nhật/mở lại một ô = đẩy bản ghi mới, **không** xóa bản ghi cũ;
bản ghi cũ bị bỏ khi lấy ra (step `skip`). Trường `priority` của thuật toán quyết định **cả ba** thứ: khóa lấy ra, `f` lưu gì, luật `open`.

| Thuật toán | `priority` / `weighted` | Khóa lấy ra (bản ghi đầu `open[0]`) | `f` lưu | Luật `open v` (không gốc; `v` luôn phải chưa duyệt) | `skip`? |
|---|---|---|---|---|---|
| BFS | `'g'` / `false` | `(f tăng, g giảm, seq tăng)` ≡ FIFO | `g` (số bước) | luật **cải thiện**: `g[v] = −1` hoặc `g mới < g[v]` (với BFS ⇔ `status[v] = 0`) | Không bao giờ |
| Dijkstra | `'g'` / `true` | `(f tăng, g giảm, seq tăng)` | `g` | luật **cải thiện** | Có trong mã giả, không xảy ra trên lưới 4 hướng chi phí-vào-ô |
| A\* | `'g+h'` / `true` | `(f tăng, g giảm, seq tăng)` | `g + h(v)` | luật **cải thiện** | Có |
| Greedy | `'h'` / `false` | `(f tăng, g giảm, seq tăng)` | `h(v)` | **chưa thăm**: `status[v] = 0` (không cập nhật) | Không bao giờ |
| DFS | `'lifo'` / `false` | `seq` **lớn nhất** (không bao giờ hòa) | `g` (độ sâu theo cha) | **chưa duyệt**: `status[v] ≠ 2` (ô đang ở St cũng mở lại, ghi đè `g`/`cha`, `g mới` không cần nhỏ hơn) | Có |

- Luật `open` là hàm của **riêng `priority`** (`'g'`, `'g+h'` → cải thiện; `'h'` → chưa thăm; `'lifo'` → chưa duyệt), không có cờ phụ. `grid-state.js`
  (luật `fault`) và `grid-ref.js` (`search`) cùng theo bảng này, mỗi bên tự viết mã (tham chiếu vẫn độc lập).
- State có **hai** luật lấy ra: khóa `(f, −g, seq)` cho `'g' | 'g+h' | 'h'`, và `seq` lớn nhất cho `'lifo'`. Hàng đợi FIFO của BFS trùng khóa thứ nhất.
- `heuristic === (priority === 'g+h' || priority === 'h')`. Renderer hiện `f` khi `priority ∈ {'g+h', 'h'}`, ngược lại hiện `g` (DFS có `f = g`
  nên hình không đổi).

### 0.2 Biến thể đã chốt
- **BFS**: đánh dấu khi **đưa vào hàng đợi**: `check` ô `status ≠ 0` ⇒ bỏ qua; không bao giờ có `skip`. `g` = số bước. Không tối ưu chi phí khi có ô > 1.
- **Dijkstra**: `check` ô đã duyệt ⇒ bỏ qua; `g mới = g[u] + cost[v]`, mở khi `g[v]` chưa có hoặc `g mới < g[v]`. Với chi phí-vào-ô 4 hướng
  **không bao giờ** có cải thiện ⇒ không `skip` (giữ dòng mã giả "nếu u đã duyệt: bỏ qua" cho đúng bản lazy tổng quát).
  Lưới toàn chi phí 1 ⇒ chuỗi step trùng BFS (khác `msg`).
- **A\***: như Dijkstra nhưng `f = g + h`; ô đã ở tập mở **có thể** được cải thiện ⇒ có `skip`. Không mở lại ô đã duyệt (h nhất quán).
- **Greedy** (v0.13.0): `f = h`, mở chỉ ô `status 0` như BFS, không cập nhật, `K = 0`; `weighted: false` (`g` = số bước, chỉ để ghi sổ và phá hòa
  "g lớn trước"); tie-break chung. E có `h = 0` nên ra ngay sau khi được mở. Không tối ưu (P1, P8, P12, P13 đắt hơn; P15 dài hơn).
- **DFS** (v0.13.0): lặp với ngăn xếp tường minh, **đánh dấu khi lấy ra**; mở mọi ô kề chưa duyệt (kể cả đang ở St: bản ghi mới lên đỉnh, ghi đè
  `g`/`cha`), có `skip`. `check` vẫn trên → phải → dưới → trái nên thứ tự đi tiếp thực tế là **trái → dưới → phải → trên** (LIFO tự nhiên, không đẩy ngược).
  `weighted: false`; `close` luôn mang `g = g[u]` (bản ghi mới nhất của ô ra trước), `skip` mang `g` của bản ghi cũ. Không tối ưu (P14).

## 1. Step
Trường chung `type`, `line` (1..`pseudocode.length`; `done` có `line: null`), `msg` (tiếng Việt, không rỗng). Chỉ số/`null`, **không** `i, j, value, range`.

| type | Trường (đủ và chỉ đủ) | Hiệu ứng `applyStep` |
|---|---|---|
| `open` | `v`, `from` (`null` với S), `g`, `f` | `status[v] = 1`, `g[v]`, `f[v]`, `parent[v] = from ?? -1`, chèn bản ghi `[f, g, seq, v]` vào `open` theo khóa §0.1, `seq++`; không gốc: `active = v` |
| `close` | `v`, `g` | bỏ `open[0]`, `status[v] = 2`, `order.push(v)`, `current = v`, `cursor = 0` |
| `skip` | `v`, `g` | bỏ `open[0]` (bản ghi cũ của ô đã duyệt), `current = null` |
| `check` | `u`, `v` | `cursor++`, `active = v`, `prevCheck = v` |
| `found` | `v` (= E), `g` | `outcome = 'found'` |
| `notFound` | (không) | `outcome = 'notFound'`, `current = null` |
| `path` | `v` | `path.push(v)`; `v ≠ S` ⇒ `pathCost += cost[v]` (chi phí thật, mọi thuật toán) |
| `done` | (không) | `done = true`, `current = null` |

Mọi step bắt đầu bằng xóa `active`, `prevCheck` (đã lưu `prevCheck` cũ để kiểm `open`).

### 1.1 Quy tắc chuỗi step
1. Step đầu là `open S` (`from: null`, `g: 0`, `f` theo `priority`). Không step "khởi tạo" nào khác; không `open` gốc nào khác.
2. Lặp khi tập mở khác rỗng: bản ghi đầu theo khóa §0.1 (`'lifo'`: `seq` lớn nhất) ra bằng **đúng một** step — `skip` nếu ô đã duyệt, ngược lại `close`.
3. Sau `close u`: `u = E` ⇒ **ngay sau** là `found E g`. Ngược lại **ngay sau** là `check u v` cho **mọi** `v` của `neighbors(u)` đúng thứ tự (kể cả ô
   đã duyệt, ô cha; msg nói lý do bỏ qua). Mỗi `check u v` dẫn tới mở thì `open v (from: u)` đứng **ngay sau** nó; tối đa một `open` mỗi `check`.
4. `open v` (không gốc) với `g mới = g[u] + stepCost(v)`, theo luật `open` của bảng §0.1: cải thiện (`'g'`, `'g+h'`; BFS thực tế là `status[v] = 0`);
   v0.13.0: Greedy (`'h'`) chỉ khi `status[v] = 0`; DFS (`'lifo'`) khi `status[v] ≠ 2`.
5. Tập mở rỗng mà chưa `found` ⇒ `notFound` rồi `done`.
6. Sau `found`: đúng `L` step `path` lần lượt `E, cha[E], …, S` (`L` = số ô trên đường, gồm S và E), rồi `done`. Truy vết không thêm step khác.
7. **Tổng step = `O + C + K + X + L + 2`** (`O` số `open`, `C` số `close`, `K` số `skip`, `X` số `check`; `L = 0` khi không tìm thấy). Luôn có
   `O = C + K + R` (`R` = bản ghi còn lại trong tập mở khi `found`; `notFound` ⇒ `R = 0`). Spec phải ghi tổng step cho ví dụ và ca biên.
8. Muốn thêm `type` mới: nêu thành câu hỏi mở (đụng `pathfinding.js`, `grid-state.js`, renderer, `stepFilters`, CSS chấm panel).

### 1.2 Ví dụ chuẩn P1 (dùng cho mọi spec)
Nhập tay `S5E/...` (2×3): ô `0=(0,0) S`, `1=(0,1)` chi phí 5, `2=(0,2) E`, `3=(1,0)`, `4=(1,1)`, `5=(1,2)`. Chi phí nhỏ nhất thật = 4.
- **BFS (21 step):** `open 0 (null,0,0)` `close 0` `check 0,1` `open 1 (0,1,1)` `check 0,3` `open 3 (0,1,1)` `close 1` `check 1,2` `open 2 (1,2,2)`
  `check 1,4` `open 4 (1,2,2)` `check 1,0` `close 3` `check 3,0` `check 3,4` `close 2` `found 2 (g 2)` `path 2` `path 1` `path 0` `done`.
  Bộ đếm 4 / 7 / 5; đường 3 ô, chi phí thật 6 ⇒ "Không tối ưu (nhỏ nhất 4)".
- **Dijkstra (27 step):** `open 0 (null,0,0)` `close 0` `check 0,1` `open 1 (0,5,5)` `check 0,3` `open 3 (0,1,1)` `close 3` `check 3,0` `check 3,4`
  `open 4 (3,2,2)` `close 4` `check 4,1` (7 ≥ 5, giữ nguyên) `check 4,5` `open 5 (4,3,3)` `check 4,3` `close 5` `check 5,2` `open 2 (5,4,4)` `check 5,4`
  `close 2` `found 2 (g 4)` `path 2` `path 5` `path 4` `path 3` `path 0` `done`. Bộ đếm 5 / 9 / 6; `R = 1` (bản ghi của ô 1); đường 5 ô, chi phí 4 ⇒ "Tối ưu".
- A* trên P1 cho cùng dãy `(type, v)` với Dijkstra nhưng `f` khác (spec A* tự kiểm và ghi đủ trường).
- v0.13.0: **Greedy** 18 step, 3 / 5 / 5, "Không tối ưu (nhỏ nhất 4)" (`v0.13.0-greedy-best-first.md` §5.1); **DFS** 28 step, 5 / 9 / 7, "Tối ưu"
  (`v0.13.0-grid-dfs.md` §5.1).

### 1.3 Luật `fault` của `applyStep` (ghi lỗi đầu tiên, vẫn áp tiếp)
- `open`: ô tường/ngoài lưới; ô đã duyệt; gốc mà không phải step đầu, `v ≠ S` hoặc `g ≠ 0`; không gốc mà `from ≠ current`, `prevCheck ≠ v`;
  `g ≠ g[from] + stepCost(v)`; `f` sai công thức `priority`; vi phạm luật `open` §0.1 (v0.13.0: luật theo `priority`):
  - `'g'`, `'g+h'`: không cải thiện (`g[v] ≠ -1` và `g ≥ g[v]`) → `open: g mới không nhỏ hơn g[v] hiện có.` (giữ nguyên chữ cũ);
  - `'h'`: `status[v] ≠ 0` → `open: với priority "h" chỉ được mở ô chưa thăm.`;
  - `'lifo'`: không có luật thêm (luật "ô đã duyệt" ở trên đã đủ).
- `close`/`skip`: tập mở rỗng; `current` chưa xét hết ô kề (`cursor < số ô kề`); `(v, g)` khác bản ghi `open[0]`; `close` ô đã duyệt; `skip` ô chưa duyệt.
- `check`: `current = null` hoặc `= E`; `u ≠ current`; `v ≠ neighbors(current)[cursor]`.
- Sau `close E` mà step kế không phải `found`; `found`: `v ≠ E`, `g ≠ g[E]`, step trước không phải `close E`.
- `notFound`: tập mở khác rỗng hoặc `current` chưa xét hết ô kề.
- `path`: `outcome ≠ 'found'`; `v ≠` (`path` rỗng ? E : `cha[path cuối]`); đã truy tới S rồi.
- Sau `found` chỉ được `path`/`done`; sau `notFound` chỉ được `done`; `done` khi `outcome = null` hoặc đường chưa truy tới S.

### 1.4 Máy thực sự kiểm gì
- `validateStep` (không trạng thái): đủ và chỉ đủ trường; chỉ số trong lưới, không phải tường; `open.from` là `null` (khi đó `v = S`, `g = 0`) hoặc ô kề 4 hướng
  của `v`; `check.u`, `check.v` kề nhau; `g`, `f` nguyên ≥ 0; `found.v = E`; type lạ → lỗi. Không kiểm `line`, `msg`. (Không đổi ở v0.13.0.)
- `applyStep`: §1.3.
- `verify` của nhóm (state cuối): `fault = null`, `done`; `outcome = 'found'` ⇔ E tới được (`AS.gridRef.reachable`); cây cha hợp lệ (ô có `status ≠ 0`
  khác S có cha là ô kề đã duyệt và `g[v] = g[cha] + stepCost(v)`); ô không tới được giữ `status 0`; `notFound` ⇒ tập mở rỗng và mọi ô tới được đã duyệt;
  `found` ⇒ `path` đi từ E về S theo cha, liên tục, không qua tường, `pathCost` đúng, `weighted` ⇒ `pathCost = g[E]`, không `weighted` ⇒ `path.length = g[E] + 1`.
  (Không đổi ở v0.13.0; DFS vẫn thỏa vì cha luôn là ô đã duyệt lúc mở và ô đã duyệt không bị ghi đè.)
- `verify` của thuật toán: so khớp chính xác tham chiếu `AS.gridRef.search(input, { priority, weighted })` (thứ tự `order`, `path`, số `open/check/skip`)
  **và** chứng nhận độc lập: `optimal: true` ⇒ `pathCost = AS.gridRef.minCost(input)`; BFS ⇒ `path.length − 1 = AS.gridRef.minMoves(input)`;
  v0.13.0: Greedy ⇒ mỗi ô vào PQ đúng một lần (`seq` = số ô `status ≠ 0`) và `f[v]` = Manhattan tự tính; DFS ⇒ cha của mỗi ô đã duyệt (≠ S) là
  ô kề **duyệt gần nhất** trước nó trong `order`, và kết luận có/không đường khớp `minMoves ≠ −1`.
- `AS.gridRef.search(g, { priority, weighted })`: `priority ∈ 'g' | 'g+h' | 'h' | 'lifo'`, mô phỏng đúng bảng §0.1 (khóa, luật `open`). **Không** có
  tùy chọn `openOnce` (v0.13.0, xem "Bổ sung v0.13.0" của spec nhóm).
- `selftest.js` (core): `type ∈ stepTypes`, `msg`, `line`, đúng một `done` ở cuối, tất định, không sửa input, tua/lùi nhất quán.
- **Không** máy nào kiểm: nội dung `msg`, "thuật toán `weighted: false` không đọc `cost`", vị trí dòng mã giả, ràng buộc `heuristic`/`priority`. QA kiểm theo §7.

### 1.5 Mở rộng
Đi chéo: thêm hướng vào `neighbors` qua `options` (spec đợt đó). Bellman-Ford không có tập mở: thêm type mới. Thêm giá trị `priority` mới = thêm một
hàng vào bảng §0.1 (khóa, `f`, luật `open`) và sửa đồng bộ `grid-state.js`, `grid-ref.js`, renderer nếu `f` khác `g`.

## 2. Bộ đếm (core đếm theo `statKeys`, chỉ phụ thuộc `type`)
| type | Ô đã duyệt | Ô kề đã xét | Lượt vào tập mở |
|---|---|---|---|
| `close` | +1 | | |
| `check` | | +1 | |
| `open` | | | +1 |
| `skip`, `found`, `notFound`, `path`, `done` | | | |

Cuối chuỗi: `C`, `X`, `O`. Chi phí, số ô trên đường, kết luận **không** là bộ đếm (cột bảng tổng kết, msg `done`).

## 3. Khai báo thuật toán
`AlgoSim.register({ id, category: 'pathfinding', name, complexity, weighted, optimal, heuristic, priority, legendTags, description, pseudocode, run, verify })`
- `name` tiếng Anh (+ ngoặc khi cần): "Breadth-First Search (BFS)", "Dijkstra", "A* (Manhattan)", "Greedy Best-First Search", "Depth-First Search (DFS)".
  `description` 2–3 câu tiếng Việt (cấu trúc tập mở, có bảo đảm chi phí nhỏ nhất không, vì sao).
- `complexity` theo `V = rows·cols` ô: vd `O(V)`, `O(V log V)`; best khác (gặp E sớm) thì giải thích trong spec.
- infoFields boolean: `weighted` (Dùng chi phí ô), `optimal` (Bảo đảm chi phí nhỏ nhất), `heuristic` (Dùng heuristic) — bảng §3 spec nhóm.
- `priority ∈ 'g' | 'g+h' | 'h' | 'lifo'` (v0.13.0 thêm `'lifo'`), phải khớp: **`heuristic === (priority === 'g+h' || priority === 'h')`**
  (v0.13.0, thay cho `heuristic === (priority !== 'g')`).
- `legendTags`: `['label-g']` khi `priority ∈ {'g', 'lifo'}`, `['label-f']` khi `'g+h'`, `['label-h']` khi `'h'` (v0.13.0).
- `run: function* (input)`: không sửa input; dùng `neighbors`, `stepCost`, `manhattan` của `AS.gridData`; tự giữ tập mở theo bảng §0.1.
- `pseudocode`: 1–15 dòng, thụt 2 dấu cách mỗi cấp, không số dòng. Từ khóa: `trong khi Q khác rỗng:` / `trong khi PQ khác rỗng:` / `trong khi St khác rỗng:`,
  `u ← lấy …`, `với mỗi ô kề v của u (trên, phải, dưới, trái):`, `nếu …:`, `ngược lại:`, `←`, `<`, `≥`, `g[v]`, `cha[v]`, `h(v)`.
  `found` và truy vết ở hai dòng riêng; một dòng truy vết (vd `truy vết từ E theo cha[] về S`) sinh cả `L` step `path`.

## 4. Quy ước msg (nguyên văn; `{c}` = `(r, c)`)
`AS.gridMsg` nhận `mode ∈ 'bfs' | 'dijkstra' | 'astar' | 'greedy' | 'dfs'` (v0.13.0 thêm `'greedy'`, `'dfs'`). Hai phần thay theo mode:
- `{Q}` (`queue(mode)`): `bfs` → `hàng đợi Q`; `dfs` → `ngăn xếp`; còn lại → `PQ`.
- `{hf}` (đuôi `hf(mode, h, f)`): `astar` → `, h = {h}, f = {f}`; `greedy` → `, h = {h}` (vì `f = h`); còn lại → rỗng.
- Nhóm "bước" (`found`, `done` tính bằng số bước): `bfs`, `greedy`, `dfs`. Nhóm "chi phí": `dijkstra`, `astar`.

| Mẫu | Nội dung |
|---|---|
| `open` gốc | `Bắt đầu: đưa S {c} vào {Q} với g = 0{hf}` |
| `check` | tiền tố `Xét ô kề bên {dir} {c}: ` + nhánh theo `kind` (bảng dưới) |
| `open` khác | mặc định `Đưa {c} vào {Q}: g = {g}, cha = {cCha}{hf}`; cải thiện (`dijkstra`, `astar`) `Cập nhật {c}: g = {g} (cũ {cũ}), cha = {cCha}; thêm bản ghi mới vào PQ{hf}`; `dfs` mới `Đẩy {c} lên đỉnh ngăn xếp: g = {g}, cha = {cCha}`; `dfs` mở lại `Đẩy lại {c} lên đỉnh ngăn xếp: g = {g} (cũ {cũ}), cha = {cCha}; bản ghi cũ nằm lại bên dưới` |
| `close` | `bfs` `Lấy {c} khỏi đầu hàng đợi (g = {g}), đánh dấu đã duyệt`; `dijkstra` `Lấy {c} có g nhỏ nhất khỏi PQ (g = {g}), đánh dấu đã duyệt`; `astar` `Lấy {c} có f nhỏ nhất khỏi PQ (f = {f}, g = {g}), đánh dấu đã duyệt`; `greedy` `Lấy {c} có h nhỏ nhất khỏi PQ (h = {f}, g = {g}), đánh dấu đã duyệt`; `dfs` `Lấy {c} khỏi đỉnh ngăn xếp (g = {g}), đánh dấu đã duyệt` |
| `skip` | mặc định `Lấy {c} khỏi PQ: bản ghi cũ (g = {g}), ô đã duyệt với g = {g[v]} → bỏ qua`; `dfs` `Lấy {c} khỏi đỉnh ngăn xếp: bản ghi cũ (g = {g}), ô đã duyệt với g = {g[v]} → bỏ qua` |
| `found` | "bước" `{c} là đích E → tìm thấy đường đi, {g} bước`; "chi phí" `{c} là đích E → tìm thấy đường đi, chi phí {g}` |
| `notFound` | `{Hàng đợi \| Ngăn xếp \| PQ} rỗng mà chưa tới E → không có đường đi từ S tới E` (`bfs` / `dfs` / còn lại) |
| `path` | ô E `Truy vết từ đích E {c} theo cha`; ô giữa `Truy vết: {c} thuộc đường đi`; ô S `Về tới S {c}: đường đi gồm {L} ô` |
| `done` | "bước" `Hoàn tất! Tìm thấy đường đi từ S tới E: {L−1} bước, {L} ô, đã duyệt {N} ô.`; "chi phí" `Hoàn tất! Tìm thấy đường đi từ S tới E: chi phí {C}, {L} ô, đã duyệt {N} ô.`; không có đường `Hoàn tất! Không có đường đi từ S tới E; đã duyệt {N} ô.` (`N = C`). Thuật toán không khẳng định "tối ưu". |

Nhánh `check` (`kind`):
| `kind` | `bfs` | `greedy` | `dfs` | `dijkstra`, `astar` |
|---|---|---|---|---|
| `closed` | `đã duyệt → bỏ qua` | như trái | như trái | như trái |
| `queued` | `đã có trong hàng đợi → bỏ qua` | `đã có trong PQ → bỏ qua` | `đã có trong ngăn xếp nhưng chưa duyệt → đẩy lại lên đỉnh` | (không dùng) |
| `fresh` | `chưa thăm → đưa vào hàng đợi` | `chưa thăm → đưa vào PQ` | `chưa thăm → đẩy vào ngăn xếp` | `chưa thăm, g mới = {gu} + {w} = {g} → cập nhật` |
| `improve` | — | — | — | `g mới = {gu} + {w} = {g} < {cũ} → cập nhật` |
| `keep` | — | — | — | `g mới = {gu} + {w} = {g} ≥ {cũ} → giữ nguyên` |

Mọi chuỗi của `bfs`, `dijkstra`, `astar` giữ nguyên chữ v0.12. Spec thuật toán ghi rõ dòng nào dùng nhánh nào.

## 5. Ca kiểm thử của nhóm (`test.inputs(rng, n)` → `[{ name, input }]`)
| Ca | Nhập tay / cách tạo | Mục đích | Tổng step đã biết (v0.12) | Greedy | DFS |
|---|---|---|---|---|---|
| P1 | `S5E/...` | ví dụ chuẩn, BFS không tối ưu | BFS 21, Dijkstra 27 | 18 | 28 |
| P2 | `SE` | S kề E | BFS 9 | 9 | 9 |
| P3 | `S#E` | không đường, S không có ô kề | BFS 4 | 4 | 4 |
| P4 | `S...E` | lưới 1 hàng | BFS 24 | 24 | 24 |
| P5 | `S/./././E` | lưới 1 cột | BFS 24 | 24 | 24 |
| P6 | 5×7 trống, S `(0,0)`, E `(4,6)` | nhiều đường cùng chi phí (tie-break) | — | 71 | 72 |
| P7 | `S...../...###/...#E#/...###` | E bị vây, duyệt hết vùng | — | — | — |
| P8 | `S98765432E/..........` | đủ chữ số 2–9; BFS đi hàng trên, Dijkstra/A* đi hàng dưới | — | 67 | 77 |
| P9 | `S.#.E/..#../.....` | tường chắn giữa | — | — | — |
| P10 | 25×41 trống, S `(0,0)`, E `(24,40)` | kích thước tối đa | — | — | — |
| P11 | `S.#E/..#.` | không đường, đủ ba nhánh `check` (spec `grid-bfs`) | BFS 18 | 18 | 20 (K = 1) |
| P12 | `S5./.5E/...` | đường tối ưu phải đi vòng; E vào PQ rồi ô khác cùng g duyệt trước (spec `dijkstra`) | Dijkstra 39 | 23 | 35 |
| P13 | `S2#E/...3` | A* sinh `skip`; Dijkstra trên ca này phải có K = 0 (spec `astar`) | A* 37 | 32 | 33 |
| **P14** (v0.13.0) | `SE/../..` (3×2) | DFS đi vòng hết lưới dù E kề S: "Không tối ưu (nhỏ nhất 1)"; bắt lỗi chọn sai đỉnh ngăn xếp (spec `grid-dfs` §5.2) | BFS 11 | 11 | 34 |
| **P15** (v0.13.0) | `.../.#./.#E/.#./S#./...` (6×3) | Greedy bị tường chữ U dụ đi lối trên: 8 bước so với 6 (spec `greedy-best-first` §5.2) | BFS 60, A* 48 | 46 | 36 |
| G | mỗi kind × size 9 và 41 (seed từ `rng`), thêm `n` ca: `kind = kinds[i mod 5]`, `size` lẻ ngẫu nhiên 9–41 | ngẫu nhiên | — | — | — |

Ghi chú v0.13.0: P14, P15 thêm vào `FIXED` của `grid-test.js` (sau P13), chạy cho **mọi** thuật toán nhóm. Số liệu tham khảo (tính tay, chỉ để đối chiếu,
không phải tiêu chí của thuật toán cũ): P14 Dijkstra/A* 11 step; P15 BFS 60 step (13 / 24 / 14, đường `12→15→16→17→14→11→8`), Dijkstra cùng dãy
`(type, v)` với BFS (lưới chi phí 1); P15 DFS 36 step (7 / 12 / 8, `R = 1`, cùng đường, "Tối ưu").

Spec thuật toán được đề xuất **thêm** ca (ghi chuỗi nhập tay + lý do), vd A* phải có ít nhất một ca sinh `skip`. Spec ghi tổng step + bộ đếm của
thuật toán mình cho P1–P5 và (nếu tính tay được) P6, P8.

## 6. Mẫu spec một thuật toán (`docs/specs/v<x.y.z>-<id>.md`, ~100–200 dòng)
1. **Mục tiêu**. 2. **Phạm vi** (file tạo, thẻ `<script>` theo spec nhóm §10, cái không làm).
3. **Đặc tả**: ý tưởng (2–3 câu); biến thể + lý do (tham chiếu §0); metadata (`id`, `name`, `complexity`, `weighted`, `optimal`, `heuristic`, `priority`,
   `legendTags`, `description`); `pseudocode` nguyên văn (khối code, đánh số để tham chiếu); `verify` (so khớp tham chiếu + chứng nhận §1.4).
4. **Ánh xạ step**: bảng `Dòng | Khi nào | type + trường | msg mẫu` (mọi nhánh của `check`); dòng không yield ghi "(không yield)".
5. **Ví dụ chạy tay**: P1 đầy đủ trường (hoặc 3–5 step đầu + quanh `skip` đầu tiên + 3 step cuối nếu dài), tổng step, bộ đếm, cột kết quả.
6. **Ca biên** (bảng ca → tổng step, 3 bộ đếm, chi phí / số ô / kết luận): P2–P5 bắt buộc; điểm riêng (vd Dijkstra ≡ BFS trên lưới chi phí 1, A* có `skip`).
7. **Tiêu chí nghiệm thu**: "Đạt mọi mục §7 của `_quy-uoc-tim-duong.md`" + mục riêng đánh số.
8. **Câu hỏi mở**. Nếu thuật toán cần đổi cấp nhóm (giá trị `priority` mới, mode msg, ca mới) thì thêm mục "Thay đổi cấp nhóm" trước câu hỏi mở.

## 7. Tiêu chí nghiệm thu chung (mọi thuật toán tìm đường)
- [ ] P1. `node tests/run-selftest.js` và `AlgoSim.selfTest()` PASS cho thuật toán (mọi ca §5), gồm `verify` nhóm và thuật toán.
- [ ] P2. Mọi step thỏa §1: `type` thuộc 8 type, đủ và chỉ đủ trường, `line` trong `[1, pseudocode.length]` (hoặc `null` với `done`), `msg` không rỗng.
- [ ] P3. Chuỗi step đúng §1.1: `open S` đầu tiên; sau mỗi `close` (không phải E) đủ `check` theo thứ tự trên → phải → dưới → trái; `open` ngay sau `check`
      cùng ô; `found` ngay sau `close E`; `path` từ E về S; đúng một `done` ở cuối.
- [ ] P4. Tập mở lấy ra đúng khóa bảng §0.1: `(f, −g, seq)` (BFS: FIFO); v0.13.0: `'lifo'` (DFS) lấy `seq` lớn nhất; luật `open` đúng `priority`;
      `skip` chỉ cho ô đã duyệt; `fault` luôn `null` ở mọi bước.
- [ ] P5. Kết quả bằng tham chiếu `AS.gridRef.search`; thuật toán `optimal` đạt `minCost`; BFS đạt `minMoves`.
- [ ] P6. Tổng step = `O + C + K + X + L + 2`; ví dụ P1 và bảng ca biên trong spec khớp chính xác (type, trường, line, tổng step, bộ đếm, cột kết quả).
- [ ] P7. Msg nguyên văn §4 (kể cả `done`) theo đúng mode; `weighted: false` không nhắc chi phí ô và không đọc `input.cost`.
- [ ] P8. Không sửa input; tất định; tua/lùi nhất quán.
- [ ] P9. Metadata §3 và `pseudocode` khớp nguyên văn spec, ≤ 15 dòng; `heuristic === (priority === 'g+h' || priority === 'h')` (v0.13.0); `legendTags` đúng §3.
- [ ] P10. Dòng tô sáng = `steps[k−1].line`; canvas đúng trạng thái ô, `current`, `active`, đường đi, số trên ô (`f` khi `priority ∈ {'g+h','h'}`, ngược lại `g`;
      spec nhóm §8 + Bổ sung v0.13.0); legend hiện đúng mục `cell-num-*` theo `legendTags`; panel đúng chấm/bộ lọc.
- [ ] P11. File < 300 dòng, comment tiếng Việt, không số phiên bản, không `console.log`/DOM/hẹn giờ/`import`/`export`; đúng một thẻ `<script>`; trang tải không lỗi console.
- [ ] P12. `verify` riêng có cả so khớp tham chiếu và chứng nhận độc lập; sửa tay một step (vd đổi thứ tự hai `check`) làm selfTest FAIL.
- [ ] P13. (v0.13.0, khi đợt có sửa `grid-*.js`) Chuỗi step của các thuật toán đã phát hành giữ nguyên trên mọi ca §5 (so `type`, trường, `line`, `msg`
      với bản trước khi sửa); P14, P15 PASS cho mọi thuật toán nhóm.
