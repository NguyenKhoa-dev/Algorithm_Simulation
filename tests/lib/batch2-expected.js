'use strict';
/* Bảng kỳ vọng chép từ docs/specs/v0.4.0-merge-sort.md và v0.4.0-heap-sort.md (§3-§6). Chữ ký: type:line:tham-số; set kèm "=value". */
const X = require('./expected');

const MERGE_PSEUDO = [
  'mergeSort(a, lo, hi):', '  nếu lo ≥ hi: trả về', '  mid ← ⌊(lo + hi) / 2⌋', '  mergeSort(a, lo, mid); mergeSort(a, mid + 1, hi)',
  '  L ← bản sao a[lo..mid]; p ← 0; r ← mid + 1; k ← lo', '  trong khi p < |L| và r ≤ hi:', '    nếu L[p] ≤ a[r]: v ← L[p]; p ← p + 1',
  '    ngược lại: v ← a[r]; r ← r + 1', '    nếu a[k] ≠ v: a[k] ← v', '    k ← k + 1', '  trong khi p < |L|:', '    nếu a[k] ≠ L[p]: a[k] ← L[p]', '    p ← p + 1; k ← k + 1',
  'mergeSort(a, 0, n − 1); a[0..n − 1] đã đúng vị trí'
];
const HEAP_PSEUDO = [
  'với i từ ⌊n/2⌋ − 1 lùi về 0:', '  vun đống(i, n − 1)', 'với end từ n − 1 lùi về 1:', '  hoán đổi a[0] và a[end]', '  a[end] đã đúng vị trí',
  '  vun đống(0, end − 1)', 'a[0] đã đúng vị trí', 'vun đống(k, last):', '  trong khi 2k + 1 ≤ last:', '    c ← 2k + 1',
  '    nếu c + 1 ≤ last và a[c + 1] > a[c]: c ← c + 1', '    nếu a[c] ≤ a[k]: dừng', '    hoán đổi a[k] và a[c]', '    k ← c'
];
const META = {
  'merge-sort': { name: 'Merge Sort', c: { best: 'O(n log n)', avg: 'O(n log n)', worst: 'O(n log n)', space: 'O(n)' }, stable: true, inPlace: false, lines: 14, pseudo: MERGE_PSEUDO,
    desc: 'Chia đôi mảng, sắp xếp đệ quy từng nửa rồi trộn hai nửa đã có thứ tự thành một bằng cách liên tục lấy phần tử nhỏ hơn ở đầu hai nửa. Bản này chép nửa trái ra mảng tạm (không hiển thị) rồi ghi ngược từng giá trị vào mảng chính; phần còn lại của nửa phải đã nằm đúng chỗ nên không cần ghi. Luôn O(n log n) và ổn định, đổi lại cần thêm bộ nhớ O(n).' },
  'heap-sort': { name: 'Heap Sort', c: { best: 'O(n log n)', avg: 'O(n log n)', worst: 'O(n log n)', space: 'O(1)' }, stable: false, inPlace: true, lines: 14, pseudo: HEAP_PSEUDO,
    desc: 'Sắp lại mảng thành max-heap (cây nhị phân trong mảng, mỗi cha lớn hơn hoặc bằng các con) để phần tử lớn nhất nằm ở gốc a[0]. Sau đó lặp lại: hoán đổi gốc với phần tử cuối vùng heap, phần tử này đã đúng vị trí, rồi vun đống lại phần còn lại. Luôn O(n log n), tại chỗ, nhưng không ổn định vì các phép hoán đổi xa.' }
};
const NEW_IDS = ['merge-sort', 'heap-sort'];

// Merge §5: [5,2,4,1,3], 26 step (chữ ký đầy đủ suy từ phần tóm tắt #8-#24 của spec)
const MERGE_INPUT = [5, 2, 4, 1, 3];
const MERGE_STEPS = ['range:3:r0,4', 'range:3:r0,2', 'range:3:r0,1', 'range:5:r0,1', 'compare:7:0,1', 'set:9:i0=2', 'set:12:i1=5',
  'range:5:r0,2', 'compare:7:0,2', 'compare:7:1,2', 'set:9:i1=4', 'set:12:i2=5',
  'range:3:r3,4', 'range:5:r3,4', 'compare:7:3,4',
  'range:5:r0,4', 'compare:7:0,3', 'set:9:i0=1', 'compare:7:1,4', 'set:9:i1=2', 'compare:7:2,4', 'set:9:i2=3', 'set:12:i3=4', 'set:12:i4=5',
  'markSorted:14:r0,4', 'done:null:'];
const MERGE_MSGS = {
  1: 'Chia đoạn a[0..4] (5 phần tử) tại mid = 2: nửa trái a[0..2], nửa phải a[3..4]',
  2: 'Chia đoạn a[0..2] (3 phần tử) tại mid = 1: nửa trái a[0..1], nửa phải a[2..2]',
  3: 'Chia đoạn a[0..1] (2 phần tử) tại mid = 0: nửa trái a[0..0], nửa phải a[1..1]',
  4: 'Trộn hai nửa đã có thứ tự a[0..0] và a[1..1]: chép nửa trái ra mảng tạm L (1 phần tử)',
  5: 'So sánh L[0] = 5 (nửa trái) với a[1] = 2 (nửa phải): 5 > 2 → lấy 2 từ nửa phải cho a[0]',
  6: 'Ghi 2 từ nửa phải (a[1]) vào a[0]',
  7: 'Nửa phải đã hết: ghi 5 từ nửa trái (L[0], mảng tạm) vào a[1]',
  9: 'So sánh L[0] = 2 (nửa trái) với a[2] = 4 (nửa phải): 2 ≤ 4 → lấy 2 từ nửa trái cho a[0], a[0] đã là 2 nên giữ nguyên',
  25: 'Đã trộn xong toàn bộ: a[0..4] đã có thứ tự, mọi phần tử đã đúng vị trí',
  26: 'Hoàn tất! Mảng đã được sắp xếp tăng dần.'
};
// §6.1: [3,3,1] (và [2,2,1] với 3 thay bằng 2), 10 step
const REGRESSION_STEPS = ['range:3:r0,2', 'range:3:r0,1', 'range:5:r0,1', 'compare:7:0,1', 'range:5:r0,2', 'compare:7:0,2', 'set:9:i0=1', 'set:12:i2=3', 'markSorted:14:r0,2', 'done:null:'];
const REGRESSION_MSGS = {
  1: 'Chia đoạn a[0..2] (3 phần tử) tại mid = 1: nửa trái a[0..1], nửa phải a[2..2]',
  2: 'Chia đoạn a[0..1] (2 phần tử) tại mid = 0: nửa trái a[0..0], nửa phải a[1..1]',
  3: 'Trộn hai nửa đã có thứ tự a[0..0] và a[1..1]: chép nửa trái ra mảng tạm L (1 phần tử)',
  4: 'So sánh L[0] = 3 (nửa trái) với a[1] = 3 (nửa phải): 3 ≤ 3 → lấy 3 từ nửa trái cho a[0], a[0] đã là 3 nên giữ nguyên',
  5: 'Trộn hai nửa đã có thứ tự a[0..1] và a[2..2]: chép nửa trái ra mảng tạm L (2 phần tử)',
  6: 'So sánh L[0] = 3 (nửa trái) với a[2] = 1 (nửa phải): 3 > 1 → lấy 1 từ nửa phải cho a[0]',
  7: 'Ghi 1 từ nửa phải (a[2]) vào a[0]',
  8: 'Nửa phải đã hết: ghi 3 từ nửa trái (L[1], mảng tạm) vào a[2]',
  9: 'Đã trộn xong toàn bộ: a[0..2] đã có thứ tự, mọi phần tử đã đúng vị trí',
  10: 'Hoàn tất! Mảng đã được sắp xếp tăng dần.'
};
const MERGE_FINAL = { comparisons: 7, swaps: 0, writes: 9, accesses: 23 };

// Merge §6: [tên, input, tổng step, C, S, So sánh, Hoán đổi, Ghi, Truy cập]
const MERGE_EDGES = [['[]', [], 1, 0, 0, 0, 0, 0, 0], ['[7]', [7], 2, 0, 0, 0, 0, 0, 0], ['[1,2]', [1, 2], 5, 1, 0, 1, 0, 0, 2],
  ['[2,1]', [2, 1], 7, 1, 2, 1, 0, 2, 4], ['1..5', X.asc(5), 17, 7, 0, 7, 0, 0, 14], ['[5]x5', X.rep(5, 5), 17, 7, 0, 7, 0, 0, 14],
  ['5..1', X.desc(5), 27, 5, 12, 5, 0, 12, 22],
  ['[3,3,1]', [3, 3, 1], 10, 2, 2, 2, 0, 2, 6], ['[2,2,1]', [2, 2, 1], 10, 2, 2, 2, 0, 2, 6]];

// Heap §5: bảng chữ ký chắc chắn từ spec (số thứ tự step 1-based -> chữ ký), input [4,1,3,5,2]
const HEAP_INPUT = [4, 1, 3, 5, 2];
const HEAP_SIGS = { 1: 'range:1:r0,4', 2: 'compare:11:4,3', 3: 'compare:12:3,1', 4: 'swap:13:1,3', 5: 'compare:11:2,1',
  10: 'swap:4:0,4', 11: 'markSorted:5:i4', 12: 'range:6:r0,3', 19: 'range:6:r0,2', 25: 'range:6:r0,1', 30: 'range:6:r0,0', 31: 'markSorted:7:i0', 32: 'done:null:' };
const HEAP_MSGS = {
  1: 'Giai đoạn 1: xây max-heap trên a[0..4]',
  2: 'So sánh hai con a[4] = 2 và a[3] = 5: 2 ≤ 5 → con lớn hơn là a[3]',
  3: 'So sánh con lớn a[3] = 5 với cha a[1] = 1: 5 > 1 → cần hoán đổi',
  4: 'Hoán đổi cha a[1] = 1 và con a[3] = 5: đẩy 1 xuống',
  31: 'Còn lại a[0] = 1: đã đúng vị trí 0',
  32: 'Hoàn tất! Mảng đã được sắp xếp tăng dần.'
};
const HEAP_FINAL = { comparisons: 12, swaps: 9, writes: 18, accesses: 60 };
// Heap §6: [tên, input, tổng step, compare, swap, writes, truy cập]
const HEAP_EDGES = [['[]', [], 1, 0, 0, 0, 0], ['[7]', [7], 2, 0, 0, 0, 0], ['[1,2]', [1, 2], 8, 1, 2, 4, 10], ['[2,1]', [2, 1], 7, 1, 1, 2, 6],
  ['1..5', X.asc(5), 33, 12, 10, 20, 64], ['5..1', X.desc(5), 29, 10, 8, 16, 52], ['[5]x10', X.rep(5, 10), 54, 24, 9, 18, 84]];

module.exports = { NEW_IDS, META, MERGE_INPUT, MERGE_STEPS, MERGE_MSGS, MERGE_FINAL, MERGE_EDGES, REGRESSION_STEPS, REGRESSION_MSGS, HEAP_INPUT, HEAP_SIGS, HEAP_MSGS, HEAP_FINAL, HEAP_EDGES };
