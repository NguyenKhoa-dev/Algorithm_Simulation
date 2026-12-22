'use strict';
/* Bảng kỳ vọng chép từ docs/specs/v0.3.0-sap-xep-dot-1.md (§4-§7). Chữ ký: type:line:tham-số; step set kèm "=value". */
const X = require('./expected');

const IDS = ['bubble-sort', 'quick-sort', 'cocktail-sort', 'selection-sort', 'insertion-sort', 'shell-sort'];
const NEW_IDS = IDS.slice(2);

const META = {
  'cocktail-sort': { name: 'Cocktail Shaker Sort', c: { best: 'O(n)', avg: 'O(n²)', worst: 'O(n²)', space: 'O(1)' }, stable: true, lines: 15 },
  'selection-sort': { name: 'Selection Sort', c: { best: 'O(n²)', avg: 'O(n²)', worst: 'O(n²)', space: 'O(1)' }, stable: false, lines: 8 },
  'insertion-sort': { name: 'Insertion Sort', c: { best: 'O(n)', avg: 'O(n²)', worst: 'O(n²)', space: 'O(1)' }, stable: true, lines: 6 },
  'shell-sort': { name: 'Shell Sort', c: { best: 'O(n log n)', avg: 'O(n√n)', worst: 'O(n√n)', space: 'O(1)' }, stable: false, lines: 10 }
};

const PSEUDO = {
  'cocktail-sort': [
    'lo ← 0; hi ← n − 1', 'trong khi lo < hi:', '  có_đổi ← sai', '  với j từ lo đến hi − 1:   (lượt đi →)', '    nếu a[j] > a[j + 1]:',
    '      hoán đổi a[j] và a[j + 1]; có_đổi ← đúng', '  a[hi] đã đúng vị trí; hi ← hi − 1', '  nếu không có_đổi hoặc lo = hi: thoát lặp',
    '  có_đổi ← sai', '  với j từ hi − 1 xuống lo:   (lượt về ←)', '    nếu a[j] > a[j + 1]:', '      hoán đổi a[j] và a[j + 1]; có_đổi ← đúng',
    '  a[lo] đã đúng vị trí; lo ← lo + 1', '  nếu không có_đổi: thoát lặp', 'a[lo..hi] đã đúng vị trí'
  ],
  'selection-sort': [
    'với i từ 0 đến n − 2:', '  m ← i', '  với j từ i + 1 đến n − 1:', '    nếu a[j] < a[m]:', '      m ← j',
    '  nếu m ≠ i: hoán đổi a[i] và a[m]', '  a[i] đã đúng vị trí', 'a[n − 1] đã đúng vị trí'
  ],
  'insertion-sort': [
    'với i từ 1 đến n − 1:', '  khóa ← a[i]; j ← i − 1', '  trong khi j ≥ 0 và a[j] > khóa:', '    a[j + 1] ← a[j]; j ← j − 1',
    '  nếu j + 1 ≠ i: a[j + 1] ← khóa', 'a[0..n − 1] đã đúng vị trí'
  ],
  'shell-sort': [
    'h ← 1', 'trong khi h < ⌊n / 3⌋: h ← 3h + 1', 'trong khi h ≥ 1:', '  với i từ h đến n − 1:', '    khóa ← a[i]; j ← i − h',
    '    trong khi j ≥ 0 và a[j] > khóa:', '      a[j + h] ← a[j]; j ← j − h', '    nếu j + h ≠ i: a[j + h] ← khóa', '  h ← ⌊h / 3⌋',
    'a[0..n − 1] đã đúng vị trí'
  ]
};

// Ví dụ chạy tay: [id, tên, input, mảng chữ ký]
const EXAMPLES = [
  ['cocktail-sort', '[2,3,4,5,1]', [2, 3, 4, 5, 1], ['range:4:r0,4', 'compare:5:0,1', 'compare:5:1,2', 'compare:5:2,3', 'compare:5:3,4', 'swap:6:3,4',
    'markSorted:7:i4', 'range:10:r0,3', 'compare:11:2,3', 'swap:12:2,3', 'compare:11:1,2', 'swap:12:1,2', 'compare:11:0,1', 'swap:12:0,1',
    'markSorted:13:i0', 'range:4:r1,3', 'compare:5:1,2', 'compare:5:2,3', 'markSorted:7:i3', 'markSorted:15:r1,2', 'done:null:']],
  ['cocktail-sort', '[3,1,2]', [3, 1, 2], ['range:4:r0,2', 'compare:5:0,1', 'swap:6:0,1', 'compare:5:1,2', 'swap:6:1,2', 'markSorted:7:i2',
    'range:10:r0,1', 'compare:11:0,1', 'markSorted:13:i0', 'markSorted:15:r1,1', 'done:null:']],
  ['cocktail-sort', '[2,3,1]', [2, 3, 1], ['range:4:r0,2', 'compare:5:0,1', 'compare:5:1,2', 'swap:6:1,2', 'markSorted:7:i2', 'range:10:r0,1',
    'compare:11:0,1', 'swap:12:0,1', 'markSorted:13:i0', 'markSorted:15:r1,1', 'done:null:']],
  ['selection-sort', '[4,2,5,1,3]', [4, 2, 5, 1, 3], ['range:1:r0,4', 'compare:4:1,0', 'compare:4:2,1', 'compare:4:3,1', 'compare:4:4,3', 'swap:6:0,3',
    'markSorted:7:i0', 'range:1:r1,4', 'compare:4:2,1', 'compare:4:3,1', 'compare:4:4,1', 'markSorted:7:i1', 'range:1:r2,4', 'compare:4:3,2',
    'compare:4:4,3', 'swap:6:2,4', 'markSorted:7:i2', 'range:1:r3,4', 'compare:4:4,3', 'markSorted:7:i3', 'markSorted:8:i4', 'done:null:']],
  ['insertion-sort', '[5,2,4,6,1,3]', [5, 2, 4, 6, 1, 3], ['range:1:r0,1', 'compare:3:0,1', 'set:4:i1=5', 'set:5:i0=2', 'range:1:r0,2', 'compare:3:1,2',
    'set:4:i2=5', 'compare:3:0,1', 'set:5:i1=4', 'range:1:r0,3', 'compare:3:2,3', 'range:1:r0,4', 'compare:3:3,4', 'set:4:i4=6', 'compare:3:2,3',
    'set:4:i3=5', 'compare:3:1,2', 'set:4:i2=4', 'compare:3:0,1', 'set:4:i1=2', 'set:5:i0=1', 'range:1:r0,5', 'compare:3:4,5', 'set:4:i5=6',
    'compare:3:3,4', 'set:4:i4=5', 'compare:3:2,3', 'set:4:i3=4', 'compare:3:1,2', 'set:5:i2=3', 'markSorted:6:r0,5', 'done:null:']],
  ['shell-sort', '[8,3,6,1,5,2]', [8, 3, 6, 1, 5, 2], ['range:4:r0,4', 'compare:6:0,4', 'set:7:i4=8', 'set:8:i0=5', 'range:4:r1,5', 'compare:6:1,5',
    'set:7:i5=3', 'set:8:i1=2', 'range:4:r0,1', 'compare:6:0,1', 'set:7:i1=5', 'set:8:i0=2', 'range:4:r0,2', 'compare:6:1,2', 'range:4:r0,3',
    'compare:6:2,3', 'set:7:i3=6', 'compare:6:1,2', 'set:7:i2=5', 'compare:6:0,1', 'set:7:i1=2', 'set:8:i0=1', 'range:4:r0,4', 'compare:6:3,4',
    'range:4:r0,5', 'compare:6:4,5', 'set:7:i5=8', 'compare:6:3,4', 'set:7:i4=6', 'compare:6:2,3', 'set:7:i3=5', 'compare:6:1,2', 'set:8:i2=3',
    'markSorted:10:r0,5', 'done:null:']]
];

// Bộ đếm cuối của ví dụ chính (S2)
const FINALS = {
  'cocktail-sort': { input: [2, 3, 4, 5, 1], comparisons: 9, swaps: 4, writes: 8, accesses: 34 },
  'selection-sort': { input: [4, 2, 5, 1, 3], comparisons: 10, swaps: 2, writes: 4, accesses: 28 },
  'insertion-sort': { input: [5, 2, 4, 6, 1, 3], comparisons: 12, swaps: 0, writes: 13, accesses: 37 },
  'shell-sort': { input: [8, 3, 6, 1, 5, 2], comparisons: 12, swaps: 0, writes: 14, accesses: 38 }
};

const r = X.rep; const a = X.asc; const d = X.desc;
// [tên, input, tổng step, so sánh, hoán đổi, số set]
const EDGES = {
  'cocktail-sort': [['[]', [], 1, 0, 0, 0], ['[7]', [7], 2, 0, 0, 0], ['[1,2]', [1, 2], 5, 1, 0, 0], ['[2,1]', [2, 1], 6, 1, 1, 0],
    ['[5]x8', r(5, 8), 11, 7, 0, 0], ['1..20', a(20), 23, 19, 0, 0], ['20..1', d(20), 420, 190, 190, 0], ['1..200', a(200), 203, 199, 0, 0],
    ['200..1', d(200), 40200, 19900, 19900, 0], ['[5]x200', r(5, 200), 203, 199, 0, 0]],
  'selection-sort': [['[]', [], 1, 0, 0, 0], ['[7]', [7], 2, 0, 0, 0], ['[1,2]', [1, 2], 5, 1, 0, 0], ['[2,1]', [2, 1], 6, 1, 1, 0],
    ['[5]x8', r(5, 8), 44, 28, 0, 0], ['1..20', a(20), 230, 190, 0, 0], ['20..1', d(20), 240, 190, 10, 0], ['1..200', a(200), 20300, 19900, 0, 0],
    ['200..1', d(200), 20400, 19900, 100, 0], ['[5]x200', r(5, 200), 20300, 19900, 0, 0], ['[2,2,1]', [2, 2, 1], 10, 3, 1, 0]],
  'insertion-sort': [['[]', [], 1, 0, 0, 0], ['[7]', [7], 2, 0, 0, 0], ['[1,2]', [1, 2], 4, 1, 0, 0], ['[2,1]', [2, 1], 6, 1, 0, 2],
    ['[5]x8', r(5, 8), 16, 7, 0, 0], ['1..20', a(20), 40, 19, 0, 0], ['20..1', d(20), 420, 190, 0, 209], ['1..200', a(200), 400, 199, 0, 0],
    ['200..1', d(200), 40200, 19900, 0, 20099], ['[5]x200', r(5, 200), 400, 199, 0, 0]],
  'shell-sort': [['[]', [], 1, 0, 0, 0], ['[7]', [7], 2, 0, 0, 0], ['[1,2]', [1, 2], 4, 1, 0, 0], ['[2,1]', [2, 1], 6, 1, 0, 2],
    ['[5]x8', r(5, 8), 24, 11, 0, 0], ['1..20', a(20), 86, 42, 0, 0], ['20..1', d(20), 160, 60, 0, 56], ['1..200', a(200), 1644, 821, 0, 0],
    ['[5]x200', r(5, 200), 1644, 821, 0, 0]]
};

// Dãy h của Shell theo n (bảng §7.2)
function gaps(n) {
  if (n <= 5) return [1];
  if (n <= 14) return [4, 1];
  if (n <= 41) return [13, 4, 1];
  if (n <= 122) return [40, 13, 4, 1];
  return [121, 40, 13, 4, 1];
}

module.exports = { IDS, NEW_IDS, META, PSEUDO, EXAMPLES, FINALS, EDGES, gaps };
