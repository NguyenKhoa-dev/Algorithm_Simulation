# Quy ước chung nhóm Sắp xếp (dành cho Analyst)

Nguồn sự thật: `js/categories/sorting.js`, mẫu `js/algorithms/sorting/bubble.js`, `quick.js`. Các quyết định
đã chốt ở `docs/specs/v0.3.0-sap-xep-dot-1.md` §2.4, §3 (cách dùng `set`, khóa ngoài mảng) được tóm lại ở §5.
Spec thuật toán mới chỉ cần đọc file này + `sorting.js` + một thuật toán mẫu.

## 1. Step
Trường chung: `type`, `line` (nguyên, 1..`pseudocode.length`; riêng `done` có `line: null`), `msg` (tiếng Việt, không rỗng).
Step là object thuần, chỉ chứa số/chuỗi/`null` hoặc mảng 2 số `[lo, hi]`; không giữ tham chiếu tới mảng dữ liệu.

| type | Trường | Ý nghĩa | Hiệu ứng `applyStep` (màu) |
|---|---|---|---|
| `compare` | `i`, `j` ∈ [0, n−1] | so sánh hai vị trí | `compare = [i, j]` (màu "Đang so sánh") |
| `swap` | `i`, `j` ∈ [0, n−1], `i ≠ j` | hoán đổi hai phần tử | đổi `array[i]`↔`array[j]`; `swap = [i, j]`; pivot đi theo phần tử bị đổi |
| `set` | `i` ∈ [0, n−1], `value` (số); **không có `j`** | ghi `value` vào ô đích `i` | `array[i] = value`; `swap = [i]` (màu "Hoán đổi / ghi") |
| `read` | `i` ∈ [0, n−1]; **không có `j`, `value`, `range`** | đọc `a[i]` của mảng chính (đếm, lấy chữ số…), không so sánh, không ghi | `read = [i]` (màu "Đang đọc"); không đổi gì khác |
| `pivot` | `i` ∈ [0, n−1] hoặc `null` | đặt/xóa pivot | `pivot = i` (bền) |
| `markSorted` | **đúng một** trong `i` hoặc `range: [lo, hi]` (`lo ≤ hi`) | phần tử đã ở vị trí cuối cùng | bật `sorted[k]` (bền, không tắt); pivot nằm trong đó thì xóa |
| `range` | `range: [lo, hi]` hoặc `null` | đoạn đang xét | `range = …` (bền, làm mờ ngoài đoạn); **luôn xóa pivot** |
| `done` | (không) | kết thúc | `range = null`, `pivot = null`, `done = true` |

- `compare`/`swap`/`read` là **tạm thời**: mọi step đều xóa `compare`, `swap` và `read` trước khi áp.
- `read` (từ v0.5.0, `docs/specs/v0.5.0-buoc-doc.md`): chỉ cho pha đọc mảng chính mà không so sánh/ghi (Counting, Radix).
  Mỗi lần đọc một ô là một step. Đọc mảng phụ (mảng đếm, bucket, mảng tạm) không có step (§5). Thuật toán có `compare`
  thì không thêm `read` cho cùng lần đọc đó. Msg gợi ý: `Đọc a[{i}] = {v}: …` (nêu việc làm với giá trị, vd `đếm[{v}] tăng lên {c}`).
- Vì `range` xóa pivot, thứ tự đúng là `range` → `pivot` (như Quick).
- Thuật toán `run: function* (a)` sửa trực tiếp bản sao `a` song song với yield, sao cho áp tuần tự các step lên
  `initState(input)` ra đúng mảng thuật toán đang giữ. Tất định (không ngẫu nhiên). Không DOM, không hẹn giờ/async.
- Không `swap` khi `i === j`; không `set` ghi lại đúng giá trị vào đúng chỗ khi có thể tránh (vd chèn khóa tại chỗ).
- Mỗi chỉ số được `markSorted` **đúng một lần** (theo `i` hoặc trong `range`); không yield `range` rỗng (`lo > hi`).
  Chỉ đánh dấu khi phần tử đã ở **vị trí cuối cùng**; thuật toán không biết sớm (Insertion, Shell, Merge…) thì
  đánh dấu một lần ở cuối bằng `range: [0, n−1]`.
- Step cuối đúng một lần: `{ type: 'done', line: null, msg: 'Hoàn tất! Mảng đã được sắp xếp tăng dần.' }`.
- Phải chạy với `n = 0` (selfTest có ca "rỗng"): khi đó chỉ yield `done`. `n = 1`: một `markSorted` rồi `done`.

**Máy thực sự kiểm gì:**
- `validateStep` (mỗi step): miền chỉ số, `swap` có `i ≠ j`, `set` có `value` kiểu number, `read` có `i` hợp lệ và không có
  `j`/`value`/`range`, `markSorted` có đúng một trong `i`/`range`, `range` hợp lệ hoặc `null`; type lạ → lỗi. Không kiểm `line`, `msg`.
- `selftest.js`: `type ∈ stepTypes`, `msg` không rỗng, `line` trong phạm vi (hoặc `null` với `done`), step cuối là `done`
  và chỉ một `done`, tất định (chạy 2 lần `deepEqual`), không sửa input, tua/lùi nhất quán.
- `verify` (state cuối): mảng = `input` sắp tăng dần, mọi `sorted` true, `done === true`.
- **Không** máy nào trong selfTest kiểm "markSorted đúng một lần" hay "chỉ đánh dấu khi đã ở vị trí cuối": QA kiểm riêng.

## 2. Bộ đếm (core đếm theo `statKeys`, chỉ phụ thuộc `type`)
| type | So sánh | Hoán đổi | Ghi | Truy cập mảng |
|---|---|---|---|---|
| `compare` | +1 | | | +2 |
| `swap` | | +1 | +2 | +4 |
| `set` | | | +1 | +1 |
| `read` | | | | +1 |
| `pivot`, `markSorted`, `range`, `done` | | | | |

Đây là quy ước của nhóm, không phải đếm bộ nhớ thật: đọc vào biến tạm (khóa, mảng phụ) không có step nên không tính;
`compare` với khóa ngoài mảng vẫn +2 Truy cập. Spec phải ghi bộ đếm cuối cho ví dụ chạy tay.

## 3. Khai báo thuật toán
`AlgoSim.register({ id, category: 'sorting', name, complexity, stable, inPlace, description, pseudocode, run })`
- File `js/algorithms/sorting/<tên-ngắn>.js` (vd `bubble.js`); `id` dạng `<tên>-sort` (vd `bubble-sort`, `quick-sort`).
- `name`: tên tiếng Anh chuẩn ("Bubble Sort"). `description`: 2–3 câu tiếng Việt cho người học, nêu biến thể nếu có.
- `complexity`: chuỗi `{ best, avg, worst, space }`, ký hiệu `O(n)`, `O(n²)`, `O(n log n)`, `O(log n)`, `O(1)`, `O(n + k)`.
- `stable`, `inPlace`: boolean. `run`: generator function.
- `pseudocode`: 1–15 chuỗi, thụt 2 dấu cách mỗi cấp, không có số dòng (UI tự đánh). Từ khóa: `với i từ … đến …:`,
  `nếu …:`, `trong khi …:`, gán `←`, trừ `−` (U+2212), `⌊ ⌋`, `hoán đổi a[x] và a[y]`, `… đã đúng vị trí`,
  `trả về`, `dừng`. Spec ghi nguyên văn; developer chép nguyên văn.

## 4. Quy ước msg
- Câu ngắn, trần thuật, tiếng Việt; chỉ số dạng `a[3]`, đoạn dạng `a[0..7]`; ký hiệu `>`, `<`, `≤`, `≥`, `→`.
- Giá trị lấy **tại thời điểm yield** (với `swap` là giá trị trước khi đổi).
- Mẫu theo type (rút từ Bubble/Quick):
  - `range`: `Lượt {k}: duyệt đoạn a[{lo}..{hi}]` / `Xét đoạn a[{lo}..{hi}] gồm {m} phần tử`
  - `compare`: `So sánh a[{i}] = {x} và a[{j}] = {y}: {x} > {y} → cần hoán đổi` (nhánh còn lại `≤ … → giữ nguyên`);
    so với giá trị giữ riêng: `So sánh a[{j}] = {x} với pivot {p}: …` / `… với khóa {key}: …`
  - `swap`: `Hoán đổi {x} và {y}: <lý do ngắn>` hoặc `Hoán đổi a[{i}] = {x} và a[{j}] = {y}: …`
  - `set`: `Dịch {x} từ a[{j}] sang a[{i}]` / `Đặt khóa {key} vào a[{i}]` (nêu rõ ô đích và nguồn giá trị)
  - `pivot`: `Chọn phần tử giữa a[{i}] = {v} làm pivot`
  - `markSorted`: `… {v} đã về đúng vị trí {i}` / `a[{lo}..{hi}] đã có thứ tự …`
- msg nên mỗi nhánh một mẫu cố định để QA so nguyên văn được khi spec yêu cầu.

## 5. Quy ước khi đặc tả (đã chốt)
- **Thuật toán không đổi chỗ** (Insertion, Shell, Merge, Counting, Radix): ghi mảng chính bằng `set`, mỗi phép ghi
  một step, `i` = ô đích, `value` = giá trị ghi. Không mô phỏng ghi bằng `swap`.
- **Giá trị giữ ngoài mảng** (khóa, pivot đã lấy ra): `compare` vẫn phải dùng 2 chỉ số mảng hợp lệ; chọn ô liên quan
  trực quan nhất (vd ô trống sẽ chèn khóa) và msg ghi rõ giá trị đang giữ.
- **`range`**: dùng khi thuật toán làm việc trên một đoạn liên tục (lượt, đoạn đệ quy, dãy con). Không có đoạn rõ thì
  không bắt buộc; có thể yield `range: null` để bỏ làm mờ.
- **`pivot`**: chỉ dùng cho pivot thật (họ Quick). Không mượn để đánh dấu "nhỏ nhất hiện tại" hay phần tử khác.
- **Mảng phụ** (temp của Merge, mảng đếm của Counting, bucket của Radix), người dùng đã chốt: **chỉ hiện mảng chính**.
  Mảng phụ chỉ là biến cục bộ trong generator, không đưa vào state/step, không sửa `sorting.js`/renderer. Giá trị ghi
  ngược vào mảng chính bằng `set`; `msg` nêu rõ nguồn (vd `Ghi 5 từ nửa trái (L[0], mảng tạm) vào a[1]`). Đọc mảng phụ
  không có step nên không tính bộ đếm (§2). Mẫu áp dụng: `docs/specs/v0.4.0-merge-sort.md`.
- Không thêm `type` mới hay sửa `sorting.js` trong spec thuật toán; nếu thật sự cần, nêu thành câu hỏi mở (đụng `stepFilters`, renderer).

## 6. Mẫu spec một thuật toán (`docs/specs/<tên>.md`, ~100–200 dòng)
1. **Mục tiêu** (1–2 câu). 2. **Phạm vi** (file tạo, thẻ `<script>`, cái không làm).
3. **Đặc tả**: ý tưởng (2–3 câu); biến thể + lý do (1–3 câu); metadata (`id`, `name`, `complexity`, `stable`,
   `inPlace`, `description`); `pseudocode` nguyên văn (khối code, đánh số để tham chiếu).
4. **Ánh xạ step**: bảng `Dòng | Khi nào | type + i/j/value/range | msg mẫu`; dòng không yield ghi "(không yield)".
5. **Ví dụ chạy tay**: mảng 5 phần tử, 3–5 step đầu + step cuối, tổng số step và bộ đếm cuối.
6. **Ca biên**: chỉ điểm riêng (thoát sớm? swap/set thừa? số step với đã sắp xếp/đảo ngược/toàn trùng/1 phần tử).
7. **Tiêu chí nghiệm thu**: "Đạt mọi mục §7 của `_quy-uoc-sap-xep.md`" + các mục riêng đánh số.
8. **Câu hỏi mở**.

## 7. Tiêu chí nghiệm thu chung (mọi thuật toán sắp xếp)
- [ ] C1. `node tests/run-selftest.js` và `AlgoSim.selfTest()` PASS cho thuật toán (mọi ca của `test.inputs`, kể cả rỗng, 200 phần tử).
- [ ] C2. Mọi step thỏa §1: `type` hợp lệ, `line` trong `[1, pseudocode.length]` (hoặc `null` với `done`), `msg` không rỗng, trường đúng theo bảng.
- [ ] C3. Không `swap` có `i === j`; `set` không có `j`.
- [ ] C4. Mỗi chỉ số được `markSorted` đúng một lần; không `markSorted` với `range` rỗng.
- [ ] C5. Step cuối là `done` (`line: null`, msg nguyên văn §1), đúng một lần; state cuối: mảng tăng dần, mọi `sorted` true.
- [ ] C6. Tất định (2 lần chạy `deepEqual`); input gốc không bị sửa; tua/lùi nhất quán (selfTest).
- [ ] C7. Metadata (`id`, `name`, `complexity`, `stable`, `inPlace`) và `pseudocode` khớp nguyên văn spec, ≤ 15 dòng.
- [ ] C8. Ví dụ chạy tay và bảng ca biên trong spec khớp chính xác (type, line, i/j/value/range, tổng step, bộ đếm).
- [ ] C9. Bộ đếm cuối đúng theo §2 (tự suy ra từ số step mỗi type).
- [ ] C10. Không tràn ngăn xếp với 200 phần tử (đảo ngược, toàn trùng) nếu thuật toán đệ quy.
- [ ] C11. File < 300 dòng, comment tiếng Việt, không số phiên bản, không `console.log`/DOM/hẹn giờ/`import`/`export`;
      thêm đúng một thẻ `<script>` trong nhóm algorithms của `index.html`; trang tải không lỗi console.

## 8. Câu hỏi mở (chung, cần người dùng chốt trước khi đặc tả Merge/Counting/Radix)
1. **Đã chốt (người dùng):** chỉ hiện mảng chính, ghi ngược bằng `set`, không đổi `sorting.js`/renderer (xem §5).
   ~~Mảng phụ không hiển thị: chấp nhận chỉ hiện các `set` ghi ngược vào mảng chính hay mở rộng state/renderer để vẽ mảng phụ?~~
2. **Đã chốt (Analyst, spec Merge §3):** `compare` dùng `i = k` (ô đích sắp được ghi) và `j = r` (vị trí thật của phần tử
   đầu nửa phải, chưa bị ghi đè vì luôn `k < r`); msg ghi rõ giá trị `L[p]` của mảng tạm. Không dùng vị trí gốc của
   phần tử nửa trái vì ô đó có thể đã bị ghi đè.
3. **Đã chốt (người dùng):** thêm step `read` cho pha đọc mảng (màu "Đang đọc", Truy cập +1, bộ lọc "Đọc"; xem §1, §2 và
   `docs/specs/v0.5.0-buoc-doc.md`). Counting/Radix có So sánh = 0 là chấp nhận được.
   ~~Counting/Radix không so sánh: chấp nhận So sánh = 0 và chỉ có `set` (+ có thể `range`) không? Bước đếm/phân bucket
   (đọc mảng, không ghi) có cần step riêng để người học thấy không (hiện không có type "đọc")?~~
