'use strict';
/* Dữ liệu chép tay từ docs/specs/v0.8.0-exponential-search.md (§5 ví dụ, §6 ca biên) và v0.8.0-ternary-search.md (§6, §7).
   Cú pháp chuỗi: K<dòng>:<i> = compare, R<dòng>:<a>,<b> = range, F<dòng>:<i> = found, NF<dòng> = notFound.
   range đầu (dòng 1, khi n ≥ 1) và done thêm tự động. Mỗi ca: [tên, mảng, x, chuỗi, step, so sánh, kết quả]. */
const A14 = [2, 5, 8, 12, 16, 23, 38, 41, 45, 56, 61, 72, 80, 91];
const T13 = [3, 7, 11, 15, 19, 24, 30, 36, 42, 50, 57, 63, 71];
const lin = function (n) { const o = []; for (let i = 1; i <= n; i++) o.push(10 * i); return o; };
const rep = function (v, n) { return new Array(n).fill(v); };

const E_EDGE = [
  ['n=0', [], 5, 'NF15', 2, 0, -1], ['n=1 có', [5], 5, 'K2:0;F2:0', 4, 1, 0], ['n=1 lớn hơn', [5], 7, 'K2:0;NF15', 4, 1, -1], ['n=1 nhỏ hơn', [5], 3, 'K2:0;NF3', 4, 1, -1],
  ['n=2 cuối', [3, 8], 8, 'K2:0;K4:1;F6:1', 5, 2, 1], ['n=2 giữa', [3, 8], 5, 'K2:0;K4:1;NF15', 5, 2, -1], ['n=2 lớn hơn hết', [3, 8], 10, 'K2:0;K4:1;NF15', 5, 2, -1],
  ['x=a[0]', A14, 2, 'K2:0;F2:0', 4, 1, 0], ['x ở bound=4', A14, 16, 'K2:0;K4:1;R5:2,13;K4:2;R5:3,13;K4:4;F6:4', 9, 4, 4], ['x<a[0]', A14, 1, 'K2:0;NF3', 4, 1, -1],
  ['x giữa a[0],a[1]', A14, 3, 'K2:0;K4:1;NF15', 5, 2, -1],
  ['x>a[n-1], n=16', lin(16), 200, 'K2:0;K4:1;R5:2,15;K4:2;R5:3,15;K4:4;R5:5,15;K4:8;R5:9,15;K10:12;R12:13,15;K10:14;R12:15,15;K10:15;NF15', 17, 8, -1],
  ['x>a[n-1], n=14', A14, 99, 'K2:0;K4:1;R5:2,13;K4:2;R5:3,13;K4:4;R5:5,13;K4:8;R5:9,13;K10:11;R12:12,13;K10:12;R12:13,13;K10:13;NF15', 17, 8, -1],
  ['x>a[n-1], n=9', lin(9), 100, 'K2:0;K4:1;R5:2,8;K4:2;R5:3,8;K4:4;R5:5,8;K4:8;NF15', 11, 5, -1],
  ['toàn trùng có', rep(7, 5), 7, 'K2:0;F2:0', 4, 1, 0], ['toàn trùng nhỏ hơn', rep(7, 5), 5, 'K2:0;NF3', 4, 1, -1],
  ['toàn trùng lớn hơn', rep(7, 5), 9, 'K2:0;K4:1;R5:2,4;K4:2;R5:3,4;K4:4;NF15', 9, 4, -1],
  ['trùng, trúng ở bound', [1, 4, 4, 4, 4, 4, 9, 12], 4, 'K2:0;K4:1;F6:1', 5, 2, 1],
  ['trùng, không phải đầu', [1, 2, 3, 6, 6, 6, 6, 9], 6, 'K2:0;K4:1;R5:2,7;K4:2;R5:3,7;K4:4;F6:4', 9, 4, 4]
];
const R_EDGE = [
  ['n=0', [], 5, 'NF15', 2, 0, -1], ['n=1 có', [5], 5, 'K4:0;F5:0', 4, 1, 0], ['n=1 nhỏ hơn', [5], 3, 'K4:0;NF15', 4, 1, -1], ['n=1 lớn hơn', [5], 9, 'K4:0;NF15', 4, 1, -1],
  ['n=2 đầu', [4, 9], 4, 'K4:0;F5:0', 4, 1, 0], ['n=2 cuối', [4, 9], 9, 'K4:0;K9:1;F10:1', 5, 2, 1], ['n=2 giữa', [4, 9], 6, 'K4:0;K9:1;NF15', 5, 2, -1], ['n=2 x>max', [4, 9], 12, 'K4:0;K9:1;NF15', 5, 2, -1],
  ['n=3 đoạn giữa', [4, 9, 14], 9, 'K4:0;K9:2;R14:1,1;K4:1;F5:1', 7, 3, 1], ['n=3 sau mid1=mid2', [4, 9, 14], 10, 'K4:0;K9:2;R14:1,1;K4:1;NF15', 7, 3, -1],
  ['n=4 đầu', [4, 9, 14, 20], 4, 'K4:1;R7:0,0;K4:0;F5:0', 6, 2, 0], ['n=4 cuối', [4, 9, 14, 20], 20, 'K4:1;K9:2;R12:3,3;K4:3;F5:3', 7, 3, 3],
  ['n=4 giữa rỗng', [4, 9, 14, 20], 11, 'K4:1;K9:2;NF15', 5, 2, -1],
  ['x ở mid1 vòng đầu', T13, 19, 'K4:4;F5:4', 4, 1, 4], ['x ở mid2 vòng đầu', T13, 42, 'K4:4;K9:8;F10:8', 5, 2, 8],
  ['x ở đoạn giữa', T13, 30, 'K4:4;K9:8;R14:5,7;K4:5;K9:7;R14:6,6;K4:6;F5:6', 10, 5, 6],
  ['x=a[0]', T13, 3, 'K4:4;R7:0,3;K4:1;R7:0,0;K4:0;F5:0', 8, 3, 0], ['x=a[n-1]', T13, 71, 'K4:4;K9:8;R12:9,12;K4:10;K9:11;R12:12,12;K4:12;F5:12', 10, 5, 12],
  ['x<a[0]', T13, 1, 'K4:4;R7:0,3;K4:1;R7:0,0;K4:0;NF15', 8, 3, -1], ['x>a[n-1]', T13, 80, 'K4:4;K9:8;R12:9,12;K4:10;K9:11;R12:12,12;K4:12;NF15', 10, 5, -1],
  ['toàn trùng có', rep(5, 5), 5, 'K4:1;F5:1', 4, 1, 1], ['toàn trùng lớn hơn', rep(5, 5), 7, 'K4:1;K9:3;R12:4,4;K4:4;NF15', 7, 3, -1],
  ['toàn trùng nhỏ hơn', rep(5, 5), 2, 'K4:1;R7:0,0;K4:0;NF15', 6, 2, -1], ['nhiều bản trùng', [1, 2, 3, 4, 7, 7, 7, 7, 9, 9], 7, 'K4:3;K9:6;F10:6', 5, 2, 6]
];
// Ví dụ chạy tay: [tên, mảng, x, số compare, [[type, line, trường, msg], ...]]; trường: '' | 'i6' | 'r0,9'
const E_EX = [
  ['Exp A', A14, 41, 7, [
    ['range', 1, 'r0,13', 'Bắt đầu: tìm x = 41 trong a[0..13] (14 phần tử)'],
    ['compare', 2, 'i0', 'So sánh a[0] = 2 với x = 41: 2 < 41 → x (nếu có) nằm bên phải a[0], bắt đầu nhân đôi từ bound = 1'],
    ['compare', 4, 'i1', 'bound = 1. So sánh a[1] = 5 với x = 41: 5 < 41 → nhân đôi bound'],
    ['range', 5, 'r2,13', 'bound = 2: vùng tìm kiếm còn a[2..13] (12 phần tử)'],
    ['compare', 4, 'i2', 'bound = 2. So sánh a[2] = 8 với x = 41: 8 < 41 → nhân đôi bound'],
    ['range', 5, 'r3,13', 'bound = 4: vùng tìm kiếm còn a[3..13] (11 phần tử)'],
    ['compare', 4, 'i4', 'bound = 4. So sánh a[4] = 16 với x = 41: 16 < 41 → nhân đôi bound'],
    ['range', 5, 'r5,13', 'bound = 8: vùng tìm kiếm còn a[5..13] (9 phần tử)'],
    ['compare', 4, 'i8', 'bound = 8. So sánh a[8] = 45 với x = 41: 45 > 41 → dừng nhân đôi'],
    ['range', 7, 'r5,7', 'lo = 5; hi = 7: tìm nhị phân trong a[5..7] (3 phần tử)'],
    ['compare', 10, 'i6', 'mid = ⌊(5 + 7) / 2⌋ = 6. So sánh a[6] = 38 với x = 41: 38 < 41 → bỏ a[5..6], tìm bên phải'],
    ['range', 12, 'r7,7', 'lo = 7: vùng tìm kiếm còn a[7..7] (1 phần tử)'],
    ['compare', 10, 'i7', 'mid = ⌊(7 + 7) / 2⌋ = 7. So sánh a[7] = 41 với x = 41: 41 = 41 → tìm thấy'],
    ['found', 10, 'i7', 'Tìm thấy x = 41 tại a[7] → trả về 7'],
    ['done', null, '', 'Hoàn tất! Tìm thấy x = 41 tại a[7].']]],
  ['Exp B', A14, 85, 8, [
    ['range', 1, 'r0,13', 'Bắt đầu: tìm x = 85 trong a[0..13] (14 phần tử)'],
    ['compare', 2, 'i0', 'So sánh a[0] = 2 với x = 85: 2 < 85 → x (nếu có) nằm bên phải a[0], bắt đầu nhân đôi từ bound = 1'],
    ['compare', 4, 'i1', 'bound = 1. So sánh a[1] = 5 với x = 85: 5 < 85 → nhân đôi bound'],
    ['range', 5, 'r2,13', 'bound = 2: vùng tìm kiếm còn a[2..13] (12 phần tử)'],
    ['compare', 4, 'i2', 'bound = 2. So sánh a[2] = 8 với x = 85: 8 < 85 → nhân đôi bound'],
    ['range', 5, 'r3,13', 'bound = 4: vùng tìm kiếm còn a[3..13] (11 phần tử)'],
    ['compare', 4, 'i4', 'bound = 4. So sánh a[4] = 16 với x = 85: 16 < 85 → nhân đôi bound'],
    ['range', 5, 'r5,13', 'bound = 8: vùng tìm kiếm còn a[5..13] (9 phần tử)'],
    ['compare', 4, 'i8', 'bound = 8. So sánh a[8] = 45 với x = 85: 45 < 85 → nhân đôi bound'],
    ['range', 5, 'r9,13', 'bound = 16: vùng tìm kiếm còn a[9..13] (5 phần tử); bound ≥ n nên dừng nhân đôi, tìm nhị phân trong vùng này'],
    ['compare', 10, 'i11', 'mid = ⌊(9 + 13) / 2⌋ = 11. So sánh a[11] = 72 với x = 85: 72 < 85 → bỏ a[9..11], tìm bên phải'],
    ['range', 12, 'r12,13', 'lo = 12: vùng tìm kiếm còn a[12..13] (2 phần tử)'],
    ['compare', 10, 'i12', 'mid = ⌊(12 + 13) / 2⌋ = 12. So sánh a[12] = 80 với x = 85: 80 < 85 → bỏ a[12..12], tìm bên phải'],
    ['range', 12, 'r13,13', 'lo = 13: vùng tìm kiếm còn a[13..13] (1 phần tử)'],
    ['compare', 10, 'i13', 'mid = ⌊(13 + 13) / 2⌋ = 13. So sánh a[13] = 91 với x = 85: 91 > 85 → bỏ a[13..13], tìm bên trái'],
    ['notFound', 15, '', 'Không tìm thấy x = 85: lo = 13 > hi = 12, vùng tìm kiếm rỗng → trả về −1'],
    ['done', null, '', 'Hoàn tất! Không tìm thấy x = 85 trong mảng (kết quả −1).']]]
];
const R_EX = [
  ['Ter A', T13, 36, 4, [
    ['range', 1, 'r0,12', 'Bắt đầu: tìm x = 36 trong a[0..12] (13 phần tử)'],
    ['compare', 4, 'i4', 'd = ⌊(12 − 0) / 3⌋ = 4, mid1 = 4, mid2 = 8. So sánh a[4] = 19 với x = 36: 19 < 36 → bỏ a[0..4], so tiếp với a[8]'],
    ['compare', 9, 'i8', 'So sánh a[8] = 42 với x = 36: 42 > 36 → bỏ a[8..12], tìm đoạn giữa'],
    ['range', 14, 'r5,7', 'lo = 5, hi = 7: vùng tìm kiếm còn a[5..7] (3 phần tử)'],
    ['compare', 4, 'i5', 'd = ⌊(7 − 5) / 3⌋ = 0, mid1 = 5, mid2 = 7. So sánh a[5] = 24 với x = 36: 24 < 36 → bỏ a[5..5], so tiếp với a[7]'],
    ['compare', 9, 'i7', 'So sánh a[7] = 36 với x = 36: 36 = 36 → tìm thấy'],
    ['found', 10, 'i7', 'Tìm thấy x = 36 tại a[7] → trả về 7'],
    ['done', null, '', 'Hoàn tất! Tìm thấy x = 36 tại a[7].']]],
  ['Ter B', T13, 16, 4, [
    ['range', 1, 'r0,12', 'Bắt đầu: tìm x = 16 trong a[0..12] (13 phần tử)'],
    ['compare', 4, 'i4', 'd = ⌊(12 − 0) / 3⌋ = 4, mid1 = 4, mid2 = 8. So sánh a[4] = 19 với x = 16: 19 > 16 → bỏ a[4..12], tìm đoạn đầu'],
    ['range', 7, 'r0,3', 'hi = 3: vùng tìm kiếm còn a[0..3] (4 phần tử)'],
    ['compare', 4, 'i1', 'd = ⌊(3 − 0) / 3⌋ = 1, mid1 = 1, mid2 = 2. So sánh a[1] = 7 với x = 16: 7 < 16 → bỏ a[0..1], so tiếp với a[2]'],
    ['compare', 9, 'i2', 'So sánh a[2] = 11 với x = 16: 11 < 16 → bỏ a[0..2], tìm đoạn cuối'],
    ['range', 12, 'r3,3', 'lo = 3: vùng tìm kiếm còn a[3..3] (1 phần tử)'],
    ['compare', 4, 'i3', 'd = ⌊(3 − 3) / 3⌋ = 0, mid1 = 3, mid2 = 3. So sánh a[3] = 15 với x = 16: 15 < 16 → bỏ a[3]; mid1 = mid2 nên không so a[mid2] nữa'],
    ['notFound', 15, '', 'Không tìm thấy x = 16: lo = 4 > hi = 3, vùng tìm kiếm rỗng → trả về −1'],
    ['done', null, '', 'Hoàn tất! Không tìm thấy x = 16 trong mảng (kết quả −1).']]]
];
module.exports = { A14, T13, E_EDGE, R_EDGE, E_EX, R_EX };
