'use strict';
/* Dữ liệu chép tay từ docs/specs/v0.7.0-jump-search.md và v0.7.0-interpolation-search.md (§5 ví dụ, §6 ca biên).
   Cú pháp chuỗi: K<dòng>:<i> = compare, R<dòng>:<a>,<b> = range, F<dòng>:<i> = found, NF<dòng> = notFound.
   range đầu (dòng 1, khi n ≥ 1) và done được thêm tự động. Mỗi ca: [tên, mảng, x, chuỗi, step, so sánh, kết quả]. */
const A10 = [2, 5, 9, 14, 20, 27, 33, 41, 48, 56];
const U = [10, 20, 30, 40, 50, 60, 70, 80, 90, 100];
const rep = function (v, n) { return new Array(n).fill(v); };
const J_EDGE = [
  ['n=0', [], 5, 'NF15', 2, 0, -1], ['n=1 có', [5], 5, 'K4:0;F5:0', 4, 1, 0], ['n=1 x lớn', [5], 7, 'K4:0;NF15', 4, 1, -1], ['n=1 x nhỏ', [5], 3, 'K4:0;NF14', 4, 1, -1],
  ['n=2 cuối', [3, 8], 8, 'K4:0;R7:1,1;K4:1;F5:1', 6, 2, 1], ['n=2 giữa', [3, 8], 5, 'K4:0;R7:1,1;K4:1;NF14', 6, 2, -1],
  ['n=3 cuối', [3, 8, 15], 15, 'K4:0;R7:1,2;K4:1;R7:2,2;K4:2;F5:2', 8, 3, 2], ['n=3 x>mọi', [3, 8, 15], 20, 'K4:0;R7:1,2;K4:1;R7:2,2;K4:2;NF15', 8, 3, -1],
  ['n=4 đầu', [3, 8, 15, 21], 3, 'K4:1;R9:0,0;K10:0;F11:0', 6, 2, 0], ['n=4 cuối', [3, 8, 15, 21], 21, 'K4:1;R7:2,3;K4:3;F5:3', 6, 2, 3],
  ['n=4 giữa khối 2', [3, 8, 15, 21], 15, 'K4:1;R7:2,3;K4:3;R9:2,2;K10:2;F11:2', 8, 3, 2], ['n=4 x<mọi', [3, 8, 15, 21], 1, 'K4:1;R9:0,0;K10:0;NF13', 6, 2, -1],
  ['n=4 x>mọi', [3, 8, 15, 21], 30, 'K4:1;R7:2,3;K4:3;NF15', 6, 2, -1], ['n=5 cuối', [3, 8, 15, 21, 30], 30, 'K4:1;R7:2,4;K4:3;R7:4,4;K4:4;F5:4', 8, 3, 4],
  ['x cuối khối', A10, 27, 'K4:2;R7:3,9;K4:5;F5:5', 6, 2, 5], ['x đầu khối', A10, 14, 'K4:2;R7:3,9;K4:5;R9:3,4;K10:3;F11:3', 8, 3, 3],
  ['x giữa khối', A10, 20, 'K4:2;R7:3,9;K4:5;R9:3,4;K10:3;K10:4;F11:4', 9, 4, 4],
  ['x cuối mảng', A10, 56, 'K4:2;R7:3,9;K4:5;R7:6,9;K4:8;R7:9,9;K4:9;F5:9', 10, 4, 9], ['x<a[0]', A10, 1, 'K4:2;R9:0,1;K10:0;NF13', 6, 2, -1],
  ['x>a[n-1]', A10, 60, 'K4:2;R7:3,9;K4:5;R7:6,9;K4:8;R7:9,9;K4:9;NF15', 10, 4, -1],
  ['x giữa hai khối', A10, 30, 'K4:2;R7:3,9;K4:5;R7:6,9;K4:8;R9:6,7;K10:6;NF13', 10, 4, -1],
  ['x trước khối 1 phần tử', A10, 50, 'K4:2;R7:3,9;K4:5;R7:6,9;K4:8;R7:9,9;K4:9;NF14', 10, 4, -1],
  ['xấu nhất không thấy', A10, 46, 'K4:2;R7:3,9;K4:5;R7:6,9;K4:8;R9:6,7;K10:6;K10:7;NF14', 11, 5, -1],
  ['toàn trùng có', rep(7, 9), 7, 'K4:2;F5:2', 4, 1, 2], ['toàn trùng x nhỏ', rep(7, 9), 5, 'K4:2;R9:0,1;K10:0;NF13', 6, 2, -1],
  ['toàn trùng x lớn', rep(7, 9), 9, 'K4:2;R7:3,8;K4:5;R7:6,8;K4:8;NF15', 8, 3, -1],
  ['trùng vắt ranh giới', [1, 7, 7, 7, 7, 9, 10, 12, 15], 7, 'K4:2;F5:2', 4, 1, 2],
  ['trùng trong khối', [1, 4, 5, 7, 7, 9, 10, 12, 15], 7, 'K4:2;R7:3,8;K4:5;R9:3,4;K10:3;F11:3', 8, 3, 3]
];
const I_EDGE = [
  ['n=0', [], 5, 'NF14', 2, 0, -1], ['n=1 có', [7], 7, 'K3:0;F3:0', 4, 1, 0], ['n=1 x lớn', [7], 9, 'K3:0;NF6', 4, 1, -1], ['n=1 x nhỏ', [7], 3, 'K3:0;NF4', 4, 1, -1],
  ['x<a[0]', U, 5, 'K3:0;NF4', 4, 1, -1], ['x>a[n-1]', U, 105, 'K3:0;K5:9;NF6', 5, 2, -1], ['x đầu', U, 10, 'K3:0;F3:0', 4, 1, 0], ['x cuối', U, 100, 'K3:0;K5:9;F5:9', 5, 2, 9],
  ['đều 1 lần đoán (Ca A)', U, 70, 'K3:0;K5:9;K8:6;F9:6', 6, 3, 6], ['đều không có (Ca B)', U, 65, 'K3:0;K5:9;K8:5;R11:6,9;K3:6;NF4', 8, 4, -1],
  ['dừng nhờ ô đã biết', [3, 8, 15, 21, 30], 25, 'K3:0;K5:4;K8:3;R11:4,4;NF4', 7, 3, -1],
  ['toàn trùng bằng', rep(7, 5), 7, 'K3:0;F3:0', 4, 1, 0], ['toàn trùng lớn hơn', rep(7, 5), 9, 'K3:0;K5:4;NF6', 5, 2, -1], ['toàn trùng nhỏ hơn', rep(7, 5), 5, 'K3:0;NF4', 4, 1, -1],
  ['nhiều bản trùng', [1, 3, 3, 3, 3, 7, 9], 3, 'K3:0;K5:6;K8:1;F9:1', 6, 3, 1], ['trùng ở đầu', [4, 4, 4, 9, 12], 4, 'K3:0;F3:0', 4, 1, 0],
  ['lệch bò từng ô', [1, 2, 3, 4, 100], 4, 'K3:0;K5:4;R11:1,4;K3:1;R11:2,4;K3:2;R11:3,4;K3:3;F3:3', 11, 5, 3],
  ['dày phải thu hẹp trái', [1, 50, 52, 54, 56], 51, 'K3:0;K5:4;K8:3;R13:0,2;K5:2;K8:1;R11:2,2;NF4', 10, 5, -1],
  ['Ca C', [1, 2, 4, 8, 16, 32, 64, 128], 32, 'K3:0;K5:7;K8:1;R11:2,7;K3:2;K8:3;R11:4,7;K3:4;R11:5,7;K3:5;F3:5', 13, 7, 5]
];
// Ví dụ §5: [type, line, trường, msg]; trường: '' | 'i6' | 'r0,9'
const J_EX = [
  ['Jump A', A10, 41, 5, [
    ['range', 1, 'r0,9', 'Bắt đầu: tìm x = 41 trong a[0..9] (10 phần tử), bước nhảy m = ⌊√10⌋ = 3'],
    ['compare', 4, 'i2', 'Khối a[0..2]: so sánh phần tử cuối a[2] = 9 với x = 41: 9 < 41 → bỏ cả khối a[0..2]'],
    ['range', 7, 'r3,9', 'Nhảy tới khối mới: lo = 3, vùng tìm kiếm còn a[3..9] (7 phần tử)'],
    ['compare', 4, 'i5', 'Khối a[3..5]: so sánh phần tử cuối a[5] = 27 với x = 41: 27 < 41 → bỏ cả khối a[3..5]'],
    ['range', 7, 'r6,9', 'Nhảy tới khối mới: lo = 6, vùng tìm kiếm còn a[6..9] (4 phần tử)'],
    ['compare', 4, 'i8', 'Khối a[6..8]: so sánh phần tử cuối a[8] = 48 với x = 41: 48 > 41 → bỏ a[8..9], x chỉ có thể nằm trước a[8] trong khối này'],
    ['range', 9, 'r6,7', 'Tìm tuần tự từ đầu khối: vùng tìm kiếm còn a[6..7] (2 phần tử)'],
    ['compare', 10, 'i6', 'Tìm tuần tự: so sánh a[6] = 33 với x = 41: 33 < 41 → xét phần tử kế tiếp'],
    ['compare', 10, 'i7', 'Tìm tuần tự: so sánh a[7] = 41 với x = 41: 41 = 41 → tìm thấy'],
    ['found', 11, 'i7', 'Tìm thấy x = 41 tại a[7] → trả về 7'],
    ['done', null, '', 'Hoàn tất! Tìm thấy x = 41 tại a[7].']]],
  ['Jump B', [4, 7, 12, 18, 23, 29, 35, 40, 46], 25, 4, [
    ['range', 1, 'r0,8', 'Bắt đầu: tìm x = 25 trong a[0..8] (9 phần tử), bước nhảy m = ⌊√9⌋ = 3'],
    ['compare', 4, 'i2', 'Khối a[0..2]: so sánh phần tử cuối a[2] = 12 với x = 25: 12 < 25 → bỏ cả khối a[0..2]'],
    ['range', 7, 'r3,8', 'Nhảy tới khối mới: lo = 3, vùng tìm kiếm còn a[3..8] (6 phần tử)'],
    ['compare', 4, 'i5', 'Khối a[3..5]: so sánh phần tử cuối a[5] = 29 với x = 25: 29 > 25 → bỏ a[5..8], x chỉ có thể nằm trước a[5] trong khối này'],
    ['range', 9, 'r3,4', 'Tìm tuần tự từ đầu khối: vùng tìm kiếm còn a[3..4] (2 phần tử)'],
    ['compare', 10, 'i3', 'Tìm tuần tự: so sánh a[3] = 18 với x = 25: 18 < 25 → xét phần tử kế tiếp'],
    ['compare', 10, 'i4', 'Tìm tuần tự: so sánh a[4] = 23 với x = 25: 23 < 25 → xét phần tử kế tiếp'],
    ['notFound', 14, '', 'Không tìm thấy x = 25: đã xét hết a[3..4] đều < x, còn a[5] = 29 > x → trả về −1'],
    ['done', null, '', 'Hoàn tất! Không tìm thấy x = 25 trong mảng (kết quả −1).']]]
];
const I_EX = [
  ['Interp A', U, 70, 3, [
    ['range', 1, 'r0,9', 'Bắt đầu: tìm x = 70 trong a[0..9] (10 phần tử)'],
    ['compare', 3, 'i0', 'Cận trái: so sánh a[0] = 10 với x = 70: 10 < 70 → x (nếu có) nằm bên phải a[0]'],
    ['compare', 5, 'i9', 'Cận phải: so sánh a[9] = 100 với x = 70: 100 > 70 → x (nếu có) nằm giữa a[0] và a[9], nội suy vị trí'],
    ['compare', 8, 'i6', 'pos = 0 + ⌊(70 − 10) · (9 − 0) / (100 − 10)⌋ = 6. So sánh a[6] = 70 với x = 70: 70 = 70 → tìm thấy'],
    ['found', 9, 'i6', 'Tìm thấy x = 70 tại a[6] → trả về 6'],
    ['done', null, '', 'Hoàn tất! Tìm thấy x = 70 tại a[6].']]],
  ['Interp B', U, 65, 4, [
    ['range', 1, 'r0,9', 'Bắt đầu: tìm x = 65 trong a[0..9] (10 phần tử)'],
    ['compare', 3, 'i0', 'Cận trái: so sánh a[0] = 10 với x = 65: 10 < 65 → x (nếu có) nằm bên phải a[0]'],
    ['compare', 5, 'i9', 'Cận phải: so sánh a[9] = 100 với x = 65: 100 > 65 → x (nếu có) nằm giữa a[0] và a[9], nội suy vị trí'],
    ['compare', 8, 'i5', 'pos = 0 + ⌊(65 − 10) · (9 − 0) / (100 − 10)⌋ = 5. So sánh a[5] = 60 với x = 65: 60 < 65 → bỏ a[0..5], tìm bên phải'],
    ['range', 11, 'r6,9', 'lo = 6: vùng tìm kiếm còn a[6..9] (4 phần tử)'],
    ['compare', 3, 'i6', 'Cận trái: so sánh a[6] = 70 với x = 65: 70 > 65 → x nhỏ hơn mọi phần tử trong vùng'],
    ['notFound', 4, '', 'Không tìm thấy x = 65: a[6] = 70 > 65, x nhỏ hơn mọi phần tử của a[6..9] → trả về −1'],
    ['done', null, '', 'Hoàn tất! Không tìm thấy x = 65 trong mảng (kết quả −1).']]],
  ['Interp C', [1, 2, 4, 8, 16, 32, 64, 128], 32, 7, [
    ['range', 1, 'r0,7', 'Bắt đầu: tìm x = 32 trong a[0..7] (8 phần tử)'],
    ['compare', 3, 'i0', 'Cận trái: so sánh a[0] = 1 với x = 32: 1 < 32 → x (nếu có) nằm bên phải a[0]'],
    ['compare', 5, 'i7', 'Cận phải: so sánh a[7] = 128 với x = 32: 128 > 32 → x (nếu có) nằm giữa a[0] và a[7], nội suy vị trí'],
    ['compare', 8, 'i1', 'pos = 0 + ⌊(32 − 1) · (7 − 0) / (128 − 1)⌋ = 1. So sánh a[1] = 2 với x = 32: 2 < 32 → bỏ a[0..1], tìm bên phải'],
    ['range', 11, 'r2,7', 'lo = 2: vùng tìm kiếm còn a[2..7] (6 phần tử)'],
    ['compare', 3, 'i2', 'Cận trái: so sánh a[2] = 4 với x = 32: 4 < 32 → x (nếu có) nằm bên phải a[2]'],
    ['compare', 8, 'i3', 'pos = 2 + ⌊(32 − 4) · (7 − 2) / (128 − 4)⌋ = 3. So sánh a[3] = 8 với x = 32: 8 < 32 → bỏ a[2..3], tìm bên phải'],
    ['range', 11, 'r4,7', 'lo = 4: vùng tìm kiếm còn a[4..7] (4 phần tử)'],
    ['compare', 3, 'i4', 'Cận trái: so sánh a[4] = 16 với x = 32: 16 < 32 → x (nếu có) nằm bên phải a[4]'],
    ['range', 11, 'r5,7', 'pos = 4 + ⌊(32 − 16) · (7 − 4) / (128 − 16)⌋ = 4. Đã biết a[4] = 16 < 32 (cận trái) → lo = 5: vùng tìm kiếm còn a[5..7] (3 phần tử)'],
    ['compare', 3, 'i5', 'Cận trái: so sánh a[5] = 32 với x = 32: 32 = 32 → tìm thấy'],
    ['found', 3, 'i5', 'Tìm thấy x = 32 tại a[5] → trả về 5'],
    ['done', null, '', 'Hoàn tất! Tìm thấy x = 32 tại a[5].']]]
];

module.exports = { J_EDGE, I_EDGE, J_EX, I_EX };
