# Quy ước chung nhóm Tìm kiếm (dành cho Analyst)

Nguồn sự thật cấp nhóm: `docs/specs/v0.6.0-nhom-tim-kiem.md` (state, renderer, thay đổi core/ui) và khi đã hiện thực là
`js/categories/searching.js`. Spec thuật toán tìm kiếm chỉ cần đọc file này (+ `js/categories/sorting.js` hoặc một thuật
toán sắp xếp nếu cần xem cách viết generator). File này không lặp lại kiến trúc chung trong CLAUDE.md.

## 0. Bối cảnh đã chốt (người dùng)
- Đợt đầu: Linear Search (`linear-search`), Binary Search (`binary-search`).
- Mọi thuật toán nhận **cùng một mảng đã sắp xếp tăng (không giảm)**, kể cả Linear, để so sánh công bằng.
- Input của `run`: `{ array: number[], target: number }` (bản sao). `array` không giảm, `0 ≤ n ≤ 200`, phần tử là số nguyên
  0–999, có thể trùng. `target` là số nguyên 0–999, có thể có hoặc không có trong mảng.
- Trong mã giả và `msg`, giá trị cần tìm gọi là **`x`**.

## 1. Step
Trường chung: `type`, `line` (nguyên, 1..`pseudocode.length`; riêng `done` có `line: null`), `msg` (tiếng Việt, không rỗng).
Step là object thuần, chỉ chứa số/chuỗi/`null` hoặc mảng 2 số `[lo, hi]`.

| type | Trường | Ý nghĩa | Hiệu ứng `applyStep` |
|---|---|---|---|
| `range` | `range: [lo, hi]`, `0 ≤ lo ≤ hi ≤ n−1` (**không** `null`, không rỗng); không `i/j/value` | vùng tìm kiếm hiện tại (còn có thể chứa `x`) | `range = [lo, hi]` (bền). Ô ngoài vùng hiển thị "Đã loại" |
| `compare` | `i` ∈ [0, n−1]; **không** `j`, `value`, `range` | đọc `a[i]` và so với `x` (một lần so sánh **ba chiều**: `<`, `=`, `>`) | `compare = [i]` (tạm thời); `checked[i] = true` (bền: sau bước này ô `i` hiển thị "Đã loại" nếu không phải kết quả) |
| `found` | `i` ∈ [0, n−1] với `a[i] = x`; không `j/value/range` | kết luận: tìm thấy tại `i` | `result = i` (ô `i` màu "Tìm thấy") |
| `notFound` | (không trường nào ngoài type/line/msg) | kết luận: `x` không có trong mảng | `result = −1` (mọi ô hiển thị "Đã loại") |
| `done` | (không) | kết thúc | `done = true`. **Không** xóa `range`, `checked`, `result` (khung cuối giữ nguyên kết quả) |

Quy tắc chuỗi step (mọi thuật toán):
1. `n ≥ 1`: step đầu tiên là `range: [0, n−1]` (dòng khởi tạo vùng/vòng lặp của mã giả). `n = 0`: chỉ `notFound` rồi `done`.
2. Mỗi lần đọc một ô và đối chiếu với `x` là **đúng một** `compare`, kể cả khi mã giả viết hai điều kiện
   (`nếu a[mid] = x … ngược lại nếu a[mid] < x …`). Kết quả so sánh ghi trong `msg`. Không yield hai `compare` liên tiếp cho cùng ô.
3. `range` chỉ yield khi vùng **thu hẹp** và vùng mới **không rỗng**. Vùng thành rỗng (`lo > hi`) thì không yield `range`,
   đi thẳng tới `notFound` (msg nêu `lo`, `hi`). Không yield `range` trùng vùng hiện tại.
4. `found` đứng **ngay sau** `compare` cùng chỉ số `i` cho kết quả bằng. Mỗi chuỗi step có **đúng một** trong `found`/`notFound`,
   và nó là step kề trước `done`. Không có step nào khác giữa chúng.
5. Step cuối đúng một lần, msg nguyên văn theo nhánh:
   - tìm thấy: `Hoàn tất! Tìm thấy x = {x} tại a[{i}].`
   - không thấy: `Hoàn tất! Không tìm thấy x = {x} trong mảng (kết quả −1).`
6. Không có step ghi (`set`, `swap`, …): thuật toán **không sửa** `array`. Tất định, không ngẫu nhiên, không DOM/hẹn giờ/async.
7. Không dùng `range` để mô phỏng con trỏ duyệt tuần tự (Linear **không** thu hẹp vùng mỗi phần tử; ô đã xét tự hiện
   "Đã loại" nhờ `checked`). `range` dành cho thuật toán loại cả một đoạn (Binary, và sau này Jump/Interpolation/Exponential).
8. Muốn thêm `type` mới (vd `probe`, `read` cho Interpolation): nêu thành câu hỏi mở, không tự thêm (đụng `searching.js`,
   renderer, `stepFilters`, CSS chấm panel).

Ví dụ minh họa chuỗi type (không phải spec, chưa có `line`): Binary trên `[3, 8, 15, 21, 30]`, `x = 21`:
`range [0,4]` → `compare 2` (15 < 21) → `range [3,4]` → `compare 3` (21 = 21) → `found 3` → `done`.

**Máy thực sự kiểm gì:**
- `validateStep`: miền chỉ số; `compare` có `i` hợp lệ và không có `j/value/range`; `range` là `[lo, hi]` hợp lệ, không rỗng;
  `found` có `i` hợp lệ **và** `array[i] === target`; `notFound` không có `i/j/value/range` **và** `target` thật sự không có
  trong `array`; type lạ → lỗi. Không kiểm `line`, `msg`.
- `selftest.js` (core, chung): `type ∈ stepTypes`, `msg` không rỗng, `line` hợp lệ (`null` với `done`), step cuối là `done`
  và chỉ một `done`, tất định, không sửa input, tua/lùi nhất quán.
- `verify` (state cuối): `done === true`; `array`/`target` không đổi; `result !== null`; `result ≥ 0` thì `array[result] === target`
  và `checked[result] === true` (đã thật sự so sánh ô đó); `result === −1` thì `target` không có trong mảng.
- **Không** máy nào kiểm: "đúng một `found`/`notFound`", "`found` ngay sau `compare` cùng `i`", "`range` chỉ thu hẹp",
  "Linear trả về vị trí đầu tiên". QA kiểm riêng theo tiêu chí §7.

## 2. Bộ đếm (core đếm theo `statKeys`, chỉ phụ thuộc `type`)
| type | So sánh | Truy cập mảng |
|---|---|---|
| `compare` | +1 | +1 |
| `range`, `found`, `notFound`, `done` | | |

- Một `compare` = một lần đọc `a[i]` (Truy cập +1) và một lần so sánh ba chiều với `x` (So sánh +1); `x` giữ trong biến, không tính.
- Ở đợt này hai bộ đếm luôn bằng nhau; giữ cả hai để nhất quán với nhóm Sắp xếp và sẵn cho thuật toán đọc mảng mà không
  so sánh (vd Interpolation đọc `a[lo]`, `a[hi]` để nội suy) — xem câu hỏi mở của spec nhóm.
- Spec thuật toán phải ghi **tổng step** và bộ đếm cuối cho ví dụ chạy tay và cho từng ca biên trong bảng.

## 3. Khai báo thuật toán
`AlgoSim.register({ id, category: 'searching', name, complexity, requiresSorted, description, pseudocode, run })`
- File `js/algorithms/searching/<tên-ngắn>.js` (`linear.js`, `binary.js`); `id` dạng `<tên>-search`
  (id thuật toán là **toàn cục** trong registry, hậu tố `-search` tránh trùng với nhóm khác).
- `name`: tên tiếng Anh chuẩn ("Linear Search", "Binary Search"). `description`: 2–3 câu tiếng Việt cho người học.
- `complexity`: `{ best, avg, worst, space }`, ký hiệu `O(1)`, `O(log n)`, `O(n)`.
- `requiresSorted` (boolean, trường thông tin của nhóm, khai báo qua `infoFields`): thuật toán có **đòi hỏi** mảng đã
  sắp xếp để đúng hay không (Linear `false`, Binary `true`). Nhóm Tìm kiếm **không** dùng `stable`/`inPlace`; không khai báo.
- `run: function* (input)`: đọc `input.array`, `input.target`; không sửa chúng.
- `pseudocode`: 1–15 chuỗi, thụt 2 dấu cách mỗi cấp, không số dòng. Từ khóa: `với i từ … đến …:`, `nếu …:`,
  `ngược lại nếu …:`, `ngược lại:`, `trong khi …:`, gán `←`, `−` (U+2212), `≠`, `≤`, `⌊ ⌋`, `trả về i`, `trả về −1`.
  Biến: `a`, `n`, `x`, `i`, `lo`, `hi`, `mid`. Spec ghi nguyên văn; developer chép nguyên văn.

## 4. Quy ước msg
- Câu ngắn, tiếng Việt; chỉ số dạng `a[3]`, đoạn dạng `a[0..7]`; ký hiệu `<`, `>`, `=`, `≠`, `→`. Giá trị lấy tại thời điểm yield.
- Mẫu theo type:
  - `range` (đầu): `Bắt đầu: tìm x = {x} trong a[0..{n−1}] ({n} phần tử)`;
    (thu hẹp): `Vùng tìm kiếm còn a[{lo}..{hi}] ({m} phần tử)` (có thể thêm lý do ngắn).
  - `compare`: `So sánh a[{i}] = {v} với x = {x}: {v} = {x} → tìm thấy` /
    `… {v} ≠ {x} → xét phần tử kế tiếp` (Linear) / `… {v} < {x} → bỏ a[{lo}..{i}], tìm bên phải` /
    `… {v} > {x} → bỏ a[{i}..{hi}], tìm bên trái` (Binary). Binary nên nêu cách tính mid ở đầu câu:
    `mid = ⌊({lo} + {hi}) / 2⌋ = {mid}. So sánh …`.
  - `found`: `Tìm thấy x = {x} tại a[{i}] → trả về {i}`.
  - `notFound`: `Không tìm thấy x = {x}: {lý do} → trả về −1` (vd `đã xét hết {n} phần tử`, `lo = {lo} > hi = {hi}, vùng tìm kiếm rỗng`,
    `mảng rỗng`).
- Mỗi nhánh một mẫu cố định để QA so nguyên văn được.

## 5. Quy ước khi đặc tả (đã chốt)
- **Giá trị trùng:** nhóm chấp nhận **mọi** chỉ số `i` có `a[i] = x`. Spec thuật toán phải nói rõ chỉ số trả về
  (Linear cổ điển: vị trí đầu tiên; Binary cổ điển: ô `mid` đầu tiên trúng, không nhất thiết là vị trí đầu). Biến thể
  "tìm vị trí đầu/cuối" (lower bound) là thuật toán khác, không gộp vào `binary-search`.
- **Linear trên mảng đã sắp xếp:** đề xuất dùng bản cổ điển (không dừng sớm khi `a[i] > x`) để đúng với `requiresSorted: false`
  và độ phức tạp sách giáo khoa; nếu spec Linear chọn khác thì nêu trong câu hỏi mở.
- **Mảng phụ/biến:** `lo`, `hi`, `mid`, `i` chỉ là biến trong generator; hiển thị qua `range` và `compare`.
- Không sửa `searching.js`/renderer trong spec thuật toán.

## 6. Mẫu spec một thuật toán (`docs/specs/v0.6.0-<id>.md`, ~100–200 dòng)
1. **Mục tiêu**. 2. **Phạm vi** (file tạo, thẻ `<script>` trong nhóm algorithms, cái không làm).
3. **Đặc tả**: ý tưởng (2–3 câu); biến thể + lý do; metadata (`id`, `name`, `complexity`, `requiresSorted`, `description`);
   `pseudocode` nguyên văn (khối code, đánh số để tham chiếu).
4. **Ánh xạ step**: bảng `Dòng | Khi nào | type + i/range | msg mẫu`; dòng không yield ghi "(không yield)".
5. **Ví dụ chạy tay**: mảng 5 phần tử, một ca **có** và một ca **không có** `x`; mỗi ca 3–5 step đầu + step cuối, tổng số step,
   bộ đếm cuối.
6. **Ca biên** (bảng: ca → số step, So sánh, kết quả): `n = 0`, `n = 1` có/không, `x` ở đầu, ở cuối, nhỏ hơn mọi phần tử,
   lớn hơn mọi phần tử, nằm giữa hai phần tử, toàn trùng có/không, nhiều bản trùng của `x` (chỉ số trả về).
7. **Tiêu chí nghiệm thu**: "Đạt mọi mục §7 của `_quy-uoc-tim-kiem.md`" + các mục riêng đánh số.
8. **Câu hỏi mở**.

## 7. Tiêu chí nghiệm thu chung (mọi thuật toán tìm kiếm)
- [ ] T1. `node tests/run-selftest.js` và `AlgoSim.selfTest()` PASS cho thuật toán (mọi ca của `test.inputs`, kể cả rỗng, 200 phần tử).
- [ ] T2. Mọi step thỏa §1: `type ∈ {range, compare, found, notFound, done}`, `line` trong `[1, pseudocode.length]`
      (hoặc `null` với `done`), `msg` không rỗng, đúng trường theo bảng (không có trường thừa `j`, `value`).
- [ ] T3. `n ≥ 1`: step 1 là `range [0, n−1]`; `n = 0`: đúng 2 step `notFound`, `done`.
- [ ] T4. Đúng một `found` hoặc `notFound`, là step kề trước `done`; `found.i` bằng `i` của `compare` ngay trước nó và `a[i] = x`.
- [ ] T5. Mỗi `range` sau step đầu là đoạn con **thực sự nhỏ hơn** của `range` trước, không rỗng; không có `range` sau `found`/`notFound`.
- [ ] T6. Step cuối `done` (`line: null`), msg nguyên văn §1.5 theo nhánh; state cuối có `result` đúng (verify PASS).
- [ ] T7. Không có step ghi; `input.array`/`target` không đổi; tất định; tua/lùi nhất quán (selfTest).
- [ ] T8. Metadata (`id`, `name`, `category: 'searching'`, `complexity`, `requiresSorted`, `description`) và `pseudocode`
      khớp nguyên văn spec, ≤ 15 dòng; không khai báo `stable`/`inPlace`.
- [ ] T9. Ví dụ chạy tay và bảng ca biên trong spec khớp chính xác (type, line, i/range, tổng step, So sánh, kết quả).
- [ ] T10. Bộ đếm cuối: So sánh = Truy cập mảng = số `compare` (§2).
- [ ] T11. Dòng tô sáng trên UI = `steps[k−1].line`; panel "Tất cả các bước" hiển thị đúng chấm/bộ lọc cho mọi type.
- [ ] T12. File < 300 dòng, comment tiếng Việt, không số phiên bản, không `console.log`/DOM/hẹn giờ/`import`/`export`;
      đúng một thẻ `<script>` trong nhóm algorithms của `index.html` (sau các thuật toán sắp xếp); trang tải không lỗi console.
