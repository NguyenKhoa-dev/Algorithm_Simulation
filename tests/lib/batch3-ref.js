'use strict';
/* Mô hình tham chiếu độc lập cho Counting Sort và Radix Sort, viết lại từ docs/specs/v0.5.0-counting-sort.md §4 và
   v0.5.0-radix-sort.md §4 (không chép từ mã nguồn). Trả về mảng step { type, line, i?, value?, range?, msg }. */
const DONE = { type: 'done', line: null, msg: 'Hoàn tất! Mảng đã được sắp xếp tăng dần.' };

function counting(input) {
  const a = input.slice(), n = a.length, out = [];
  if (n === 1) out.push({ type: 'markSorted', line: 2, i: 0, msg: 'Mảng chỉ có 1 phần tử: a[0] = ' + a[0] + ' đã đúng vị trí' });
  if (n >= 2) {
    const k = Math.max.apply(null, a);
    let m = -1;
    a.forEach(function (x, i) {
      m = Math.max(m, x);
      out.push({ type: 'read', line: 3, i: i, msg: 'Tìm max: đọc a[' + i + '] = ' + x + ', max hiện tại = ' + m + (i === n - 1 ? ' → k = ' + m + ', tạo mảng đếm C[0..' + m + '] toàn 0' : '') });
    });
    const C = new Array(k + 1).fill(0);
    a.forEach(function (x, i) { C[x]++; out.push({ type: 'read', line: 5, i: i, msg: 'Đếm: đọc a[' + i + '] = ' + x + ' → C[' + x + '] = ' + C[x] }); });
    for (let v = 1; v <= k; v++) C[v] += C[v - 1];
    out.push({ type: 'range', line: 6, range: [0, n - 1], msg: 'Cộng dồn mảng đếm C[0..' + k + ']: giờ C[v] là số phần tử ≤ v, cho biết giá trị v kết thúc ở đâu trong mảng kết quả (C[' + k + '] = ' + n + ')' });
    const B = new Array(n);
    for (let i = n - 1; i >= 0; i--) {
      C[a[i]]--;
      B[C[a[i]]] = a[i];
      out.push({ type: 'read', line: 10, i: i, msg: 'Đọc a[' + i + '] = ' + a[i] + ': giảm C[' + a[i] + '] còn ' + C[a[i]] + ' → đặt ' + a[i] + ' vào B[' + C[a[i]] + '] (mảng tạm)' });
    }
    for (let i = 0; i < n; i++) {
      if (a[i] !== B[i]) {
        out.push({ type: 'set', line: 12, i: i, value: B[i], msg: 'Chép B[' + i + '] = ' + B[i] + ' (mảng tạm) vào a[' + i + ']' });
        a[i] = B[i];
        out.push({ type: 'markSorted', line: 13, i: i, msg: 'a[' + i + '] = ' + B[i] + ' đã đúng vị trí' });
      } else out.push({ type: 'markSorted', line: 13, i: i, msg: 'a[' + i + '] đã là ' + B[i] + ' (bằng B[' + i + ']) nên giữ nguyên; ' + B[i] + ' đã đúng vị trí' });
    }
  }
  out.push(DONE);
  return out;
}

const NAMES = { 1: 'đơn vị', 10: 'chục', 100: 'trăm' };

function radix(input) {
  const a = input.slice(), n = a.length, out = [];
  if (n >= 2) {
    const max = Math.max.apply(null, a);
    const d = String(max).length;
    let m = -1;
    a.forEach(function (x, i) {
      m = Math.max(m, x);
      out.push({ type: 'read', line: 2, i: i, msg: 'Tìm max: đọc a[' + i + '] = ' + x + ', max hiện tại = ' + m + (i === n - 1 ? ' → max = ' + m + ' có ' + d + ' chữ số, cần ' + d + ' lượt' : '') });
    });
    for (let pass = 1, exp = 1; pass <= d; pass++, exp *= 10) {
      const head = pass === 1 ? 'Lượt 1/' + d + ' (max = ' + max + ' có ' + d + ' chữ số)' : 'Lượt ' + pass + '/' + d;
      out.push({ type: 'range', line: 4, range: [0, n - 1], msg: head + ': xét chữ số hàng ' + NAMES[exp] + ' (exp = ' + exp + ')' });
      const B = [[], [], [], [], [], [], [], [], [], []];
      a.forEach(function (x, i) {
        const c = Math.floor(x / exp) % 10;
        out.push({ type: 'read', line: 7, i: i, msg: 'Phân nhóm: đọc a[' + i + '] = ' + x + ', chữ số hàng ' + NAMES[exp] + ' = ' + c + ' → nhóm ' + c });
        B[c].push(x);
      });
      let k = 0;
      B.forEach(function (bk, c) {
        bk.forEach(function (v) {
          if (a[k] !== v) { out.push({ type: 'set', line: 12, i: k, value: v, msg: 'Chép ' + v + ' từ nhóm ' + c + ' (mảng phụ) vào a[' + k + ']' }); a[k] = v; }
          k++;
        });
      });
    }
  }
  if (n >= 1) out.push({ type: 'markSorted', line: 15, range: [0, n - 1], msg: 'Đã xong lượt cuối: a[0..' + (n - 1) + '] đã có thứ tự, mọi phần tử đã đúng vị trí' });
  out.push(DONE);
  return out;
}

module.exports = { counting: counting, radix: radix };
