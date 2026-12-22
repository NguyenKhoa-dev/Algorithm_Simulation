'use strict';
/* Bảng kỳ vọng chép từ docs/specs/v0.1.0-khung-du-an.md (§5.1, §5.2). */

const BUBBLE_INPUT = [5, 1, 4, 2, 8];
const BUBBLE_STEPS = [
  'range:1:r0,4', 'compare:4:0,1', 'swap:5:0,1', 'compare:4:1,2', 'swap:5:1,2', 'compare:4:2,3', 'swap:5:2,3',
  'compare:4:3,4', 'markSorted:7:i4', 'range:1:r0,3', 'compare:4:0,1', 'compare:4:1,2', 'swap:5:1,2',
  'compare:4:2,3', 'markSorted:7:i3', 'range:1:r0,2', 'compare:4:0,1', 'compare:4:1,2', 'markSorted:7:i2',
  'markSorted:9:r0,1', 'done:null:'
];
const BUBBLE_FINAL = { comparisons: 9, swaps: 4, writes: 8, accesses: 34 };

const QUICK_INPUT = [5, 2, 8, 1, 9, 3];
const QUICK_STEPS = [
  'range:1:r0,5', 'pivot:4:i2', 'swap:4:2,5', 'compare:7:0,5', 'compare:7:1,5', 'compare:7:2,5', 'compare:7:3,5',
  'compare:7:4,5', 'swap:10:4,5', 'markSorted:11:i4', 'range:1:r0,3', 'pivot:4:i1', 'swap:4:1,3', 'compare:7:0,3',
  'compare:7:1,3', 'swap:9:0,1', 'compare:7:2,3', 'swap:10:1,3', 'markSorted:11:i1', 'markSorted:3:i0',
  'range:1:r2,3', 'pivot:4:i2', 'swap:4:2,3', 'compare:7:2,3', 'swap:10:2,3', 'markSorted:11:i2',
  'markSorted:3:i3', 'markSorted:3:i5', 'done:null:'
];
const QUICK_FINAL = { comparisons: 9, swaps: 7, writes: 14, accesses: 46 };

const rep = function (v, n) { const a = []; for (let i = 0; i < n; i++) a.push(v); return a; };
const asc = function (n) { const a = []; for (let i = 1; i <= n; i++) a.push(i); return a; };
const desc = function (n) { return asc(n).reverse(); };

// [tên, input, tổng step, so sánh, hoán đổi]
const BUBBLE_EDGES = [
  ['[]', [], 1, 0, 0], ['[7]', [7], 2, 0, 0], ['[2,1]', [2, 1], 6, 1, 1], ['[5]x8', rep(5, 8), 11, 7, 0],
  ['1..200', asc(200), 203, 199, 0], ['200..1', desc(200), 40200, 19900, 19900], ['[5]x200', rep(5, 200), 203, 199, 0]
];
const QUICK_EDGES = [
  ['[]', [], 1, 0, 0], ['[7]', [7], 2, 0, 0], ['[2,1]', [2, 1], 7, 1, 1], ['[5]x8', rep(5, 8), 65, 28, 14],
  ['1..200', asc(200), 1862, 1153, 254], ['200..1', desc(200), 2394, 1225, 712], ['[5]x200', rep(5, 200), 20897, 19900, 398]
];

const BUBBLE_PSEUDO = [
  'với i từ 0 đến n − 2:', '  có_đổi ← sai', '  với j từ 0 đến n − 2 − i:', '    nếu a[j] > a[j + 1]:',
  '      hoán đổi a[j] và a[j + 1]', '      có_đổi ← đúng', '  a[n − 1 − i] đã đúng vị trí',
  '  nếu không có_đổi:', '    a[0..n − 2 − i] đã đúng vị trí; dừng', 'a[0] đã đúng vị trí'
];
const QUICK_PSEUDO = [
  'quickSort(a, lo, hi):', '  nếu lo > hi: trả về', '  nếu lo = hi: a[lo] đã đúng vị trí; trả về',
  '  mid ← ⌊(lo + hi) / 2⌋; hoán đổi a[mid] và a[hi]', '  pivot ← a[hi]; i ← lo − 1', '  với j từ lo đến hi − 1:',
  '    nếu a[j] < pivot:', '      i ← i + 1', '      nếu i ≠ j: hoán đổi a[i] và a[j]',
  '  nếu i + 1 ≠ hi: hoán đổi a[i + 1] và a[hi]', '  p ← i + 1; a[p] đã đúng vị trí',
  '  quickSort(a, lo, p − 1)', '  quickSort(a, p + 1, hi)'
];

// Bảng thử parseInput §4.5: [nhập, kết quả kỳ vọng]
const PARSE_CASES = [
  ['   ', { ok: false, error: 'Vui lòng nhập dãy số, ví dụ: 5, 3, 8, 1.' }],
  ['5, 3; 8  1', { ok: true, value: [5, 3, 8, 1] }],
  ['5, abc, 3', { ok: false, error: 'Giá trị "abc" không hợp lệ: chỉ chấp nhận số nguyên.' }],
  ['3.5 2', { ok: false, error: 'Giá trị "3.5" không hợp lệ: chỉ chấp nhận số nguyên.' }],
  ['-5 2', { ok: false, error: 'Giá trị "-5" nằm ngoài miền cho phép (0–999).' }],
  ['1000 2', { ok: false, error: 'Giá trị "1000" nằm ngoài miền cho phép (0–999).' }],
  ['7', { ok: false, error: 'Cần ít nhất 2 số (bạn đã nhập 1).' }],
  [rep(1, 201).join(' '), { ok: false, error: 'Tối đa 200 số (bạn đã nhập 201).' }],
  ['0 0 0', { ok: true, value: [0, 0, 0] }],
  ['007 5', { ok: true, value: [7, 5] }],
  ['+5 2', { ok: false, error: 'Giá trị "+5" không hợp lệ: chỉ chấp nhận số nguyên.' }],
  ['1e3 2', { ok: false, error: 'Giá trị "1e3" không hợp lệ: chỉ chấp nhận số nguyên.' }]
];

module.exports = {
  BUBBLE_INPUT, BUBBLE_STEPS, BUBBLE_FINAL, QUICK_INPUT, QUICK_STEPS, QUICK_FINAL,
  BUBBLE_EDGES, QUICK_EDGES, BUBBLE_PSEUDO, QUICK_PSEUDO, PARSE_CASES, rep, asc, desc
};
