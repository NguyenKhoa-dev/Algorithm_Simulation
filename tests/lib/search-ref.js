'use strict';
/* Mô hình tham chiếu độc lập cho Linear/Binary Search, viết lại từ docs/specs/v0.6.0-linear-search.md §4 và
   v0.6.0-binary-search.md §4 (không chép từ mã nguồn). Trả về mảng step { type, line, i?, range?, msg }. */
function tail(a, x, found, i) {
  return found
    ? [{ type: 'found', line: found, i: i, msg: 'Tìm thấy x = ' + x + ' tại a[' + i + '] → trả về ' + i },
      { type: 'done', line: null, msg: 'Hoàn tất! Tìm thấy x = ' + x + ' tại a[' + i + '].' }]
    : [];
}
const start = function (a, x) { return { type: 'range', line: 1, range: [0, a.length - 1], msg: 'Bắt đầu: tìm x = ' + x + ' trong a[0..' + (a.length - 1) + '] (' + a.length + ' phần tử)' }; };
const doneNo = function (x) { return { type: 'done', line: null, msg: 'Hoàn tất! Không tìm thấy x = ' + x + ' trong mảng (kết quả −1).' }; };

function linear(a, x) {
  const n = a.length, out = [];
  if (n >= 1) out.push(start(a, x));
  for (let i = 0; i < n; i++) {
    const h = 'So sánh a[' + i + '] = ' + a[i] + ' với x = ' + x + ': ';
    if (a[i] === x) {
      out.push({ type: 'compare', line: 2, i: i, msg: h + a[i] + ' = ' + x + ' → tìm thấy' });
      return out.concat(tail(a, x, 3, i));
    }
    out.push({ type: 'compare', line: 2, i: i, msg: h + a[i] + ' ≠ ' + x + ' → ' + (i === n - 1 ? 'đã xét hết mảng' : 'xét phần tử kế tiếp') });
  }
  out.push({ type: 'notFound', line: 4, msg: 'Không tìm thấy x = ' + x + ': ' + (n === 0 ? 'mảng rỗng' : 'đã xét hết ' + n + ' phần tử') + ' → trả về −1' });
  out.push(doneNo(x));
  return out;
}

function binary(a, x) {
  const n = a.length, out = [];
  if (n >= 1) out.push(start(a, x));
  let lo = 0, hi = n - 1;
  while (lo <= hi) {
    const mid = (lo + hi - ((lo + hi) % 2)) / 2;
    const h = 'mid = ⌊(' + lo + ' + ' + hi + ') / 2⌋ = ' + mid + '. So sánh a[' + mid + '] = ' + a[mid] + ' với x = ' + x + ': ';
    if (a[mid] === x) {
      out.push({ type: 'compare', line: 4, i: mid, msg: h + a[mid] + ' = ' + x + ' → tìm thấy' });
      return out.concat(tail(a, x, 5, mid));
    }
    if (a[mid] < x) {
      out.push({ type: 'compare', line: 4, i: mid, msg: h + a[mid] + ' < ' + x + ' → bỏ a[' + lo + '..' + mid + '], tìm bên phải' });
      lo = mid + 1;
      if (lo <= hi) out.push({ type: 'range', line: 7, range: [lo, hi], msg: 'lo = ' + lo + ': vùng tìm kiếm còn a[' + lo + '..' + hi + '] (' + (hi - lo + 1) + ' phần tử)' });
    } else {
      out.push({ type: 'compare', line: 4, i: mid, msg: h + a[mid] + ' > ' + x + ' → bỏ a[' + mid + '..' + hi + '], tìm bên trái' });
      hi = mid - 1;
      if (lo <= hi) out.push({ type: 'range', line: 9, range: [lo, hi], msg: 'hi = ' + hi + ': vùng tìm kiếm còn a[' + lo + '..' + hi + '] (' + (hi - lo + 1) + ' phần tử)' });
    }
  }
  out.push({ type: 'notFound', line: 10, msg: 'Không tìm thấy x = ' + x + ': ' + (n === 0 ? 'mảng rỗng' : 'lo = ' + lo + ' > hi = ' + hi + ', vùng tìm kiếm rỗng') + ' → trả về −1' });
  out.push(doneNo(x));
  return out;
}

module.exports = { linear, binary };
