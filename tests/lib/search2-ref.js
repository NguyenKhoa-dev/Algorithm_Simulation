'use strict';
/* Mô hình tham chiếu độc lập cho Jump và Interpolation Search, viết lại từ docs/specs/v0.7.0-jump-search.md §3-§4 và
   v0.7.0-interpolation-search.md §3-§4 (không chép từ mã nguồn). Trả về mảng step { type, line, i?, range?, msg }.
   Thêm classicInterp: bản kinh điển (a[lo] <= x <= a[hi], pos = lo khi hai đầu bằng nhau) để so dãy vị trí đoán. */
const start = function (a, x, extra) { return { type: 'range', line: 1, range: [0, a.length - 1], msg: 'Bắt đầu: tìm x = ' + x + ' trong a[0..' + (a.length - 1) + '] (' + a.length + ' phần tử)' + (extra || '') }; };
const finish = function (out, x, pos) {
  out.push(pos >= 0
    ? { type: 'done', line: null, msg: 'Hoàn tất! Tìm thấy x = ' + x + ' tại a[' + pos + '].' }
    : { type: 'done', line: null, msg: 'Hoàn tất! Không tìm thấy x = ' + x + ' trong mảng (kết quả −1).' });
  return out;
};
const nf = function (line, x, why) { return { type: 'notFound', line: line, msg: 'Không tìm thấy x = ' + x + ': ' + why + ' → trả về −1' }; };
const fd = function (line, x, i) { return { type: 'found', line: line, i: i, msg: 'Tìm thấy x = ' + x + ' tại a[' + i + '] → trả về ' + i }; };

function jump(a, x) {
  const n = a.length, out = [];
  if (n === 0) { out.push(nf(15, x, 'mảng rỗng')); return finish(out, x, -1); }
  const m = Math.floor(Math.sqrt(n));
  out.push(start(a, x, ', bước nhảy m = ⌊√' + n + '⌋ = ' + m));
  let lo = 0;
  for (;;) {
    if (lo >= n) { out.push(nf(15, x, 'a[' + (n - 1) + '] = ' + a[n - 1] + ' < x, đã nhảy qua hết các khối')); return finish(out, x, -1); }
    const hi = Math.min(lo + m, n) - 1, v = a[hi];
    const pre = 'Khối a[' + lo + '..' + hi + ']: so sánh phần tử cuối a[' + hi + '] = ' + v + ' với x = ' + x + ': ';
    if (v === x) { out.push({ type: 'compare', line: 4, i: hi, msg: pre + v + ' = ' + x + ' → tìm thấy' }, fd(5, x, hi)); return finish(out, x, hi); }
    if (v < x) {
      out.push({ type: 'compare', line: 4, i: hi, msg: pre + v + ' < ' + x + ' → bỏ cả khối a[' + lo + '..' + hi + ']' });
      lo = hi + 1;
      if (lo <= n - 1) out.push({ type: 'range', line: 7, range: [lo, n - 1], msg: 'Nhảy tới khối mới: lo = ' + lo + ', vùng tìm kiếm còn a[' + lo + '..' + (n - 1) + '] (' + (n - lo) + ' phần tử)' });
      continue;
    }
    out.push({ type: 'compare', line: 4, i: hi, msg: pre + v + ' > ' + x + ' → bỏ a[' + hi + '..' + (n - 1) + '], x chỉ có thể nằm trước a[' + hi + '] trong khối này' });
    if (lo === hi) { out.push(nf(14, x, 'a[' + hi + '] = ' + v + ' > x và khối không còn phần tử nào trước nó')); return finish(out, x, -1); }
    out.push({ type: 'range', line: 9, range: [lo, hi - 1], msg: 'Tìm tuần tự từ đầu khối: vùng tìm kiếm còn a[' + lo + '..' + (hi - 1) + '] (' + (hi - lo) + ' phần tử)' });
    for (let i = lo; i < hi; i++) {
      const p2 = 'Tìm tuần tự: so sánh a[' + i + '] = ' + a[i] + ' với x = ' + x + ': ';
      if (a[i] === x) { out.push({ type: 'compare', line: 10, i: i, msg: p2 + a[i] + ' = ' + x + ' → tìm thấy' }, fd(11, x, i)); return finish(out, x, i); }
      if (a[i] > x) { out.push({ type: 'compare', line: 10, i: i, msg: p2 + a[i] + ' > ' + x + ' → x không thể nằm phía sau' }, nf(13, x, 'a[' + i + '] = ' + a[i] + ' > x, các phần tử phía sau đều > x')); return finish(out, x, -1); }
      out.push({ type: 'compare', line: 10, i: i, msg: p2 + a[i] + ' < ' + x + ' → xét phần tử kế tiếp' });
    }
    out.push(nf(14, x, 'đã xét hết a[' + lo + '..' + (hi - 1) + '] đều < x, còn a[' + hi + '] = ' + v + ' > x'));
    return finish(out, x, -1);
  }
}

function interp(a, x) {
  const n = a.length, out = [];
  if (n === 0) { out.push(nf(14, x, 'mảng rỗng')); return finish(out, x, -1); }
  out.push(start(a, x));
  const seen = new Set();
  let lo = 0, hi = n - 1;
  for (;;) {
    if (!seen.has(lo)) {
      seen.add(lo);
      const p = 'Cận trái: so sánh a[' + lo + '] = ' + a[lo] + ' với x = ' + x + ': ';
      const tail = a[lo] === x ? ' = ' + x + ' → tìm thấy' : a[lo] > x ? ' > ' + x + ' → x nhỏ hơn mọi phần tử trong vùng' : ' < ' + x + ' → x (nếu có) nằm bên phải a[' + lo + ']';
      out.push({ type: 'compare', line: 3, i: lo, msg: p + a[lo] + tail });
      if (a[lo] === x) { out.push(fd(3, x, lo)); return finish(out, x, lo); }
    }
    if (a[lo] > x) { out.push(nf(4, x, 'a[' + lo + '] = ' + a[lo] + ' > ' + x + ', x nhỏ hơn mọi phần tử của a[' + lo + '..' + hi + ']')); return finish(out, x, -1); }
    if (!seen.has(hi)) {
      seen.add(hi);
      const p = 'Cận phải: so sánh a[' + hi + '] = ' + a[hi] + ' với x = ' + x + ': ';
      const tail = a[hi] === x ? ' = ' + x + ' → tìm thấy' : a[hi] < x ? ' < ' + x + ' → x lớn hơn mọi phần tử trong vùng' : ' > ' + x + ' → x (nếu có) nằm giữa a[' + lo + '] và a[' + hi + '], nội suy vị trí';
      out.push({ type: 'compare', line: 5, i: hi, msg: p + a[hi] + tail });
      if (a[hi] === x) { out.push(fd(5, x, hi)); return finish(out, x, hi); }
    }
    if (a[hi] < x) { out.push(nf(6, x, 'a[' + hi + '] = ' + a[hi] + ' < ' + x + ', x lớn hơn mọi phần tử của a[' + lo + '..' + hi + ']')); return finish(out, x, -1); }
    const pos = lo + Math.floor(((x - a[lo]) * (hi - lo)) / (a[hi] - a[lo]));
    const H = 'pos = ' + lo + ' + ⌊(' + x + ' − ' + a[lo] + ') · (' + hi + ' − ' + lo + ') / (' + a[hi] + ' − ' + a[lo] + ')⌋ = ' + pos + '. ';
    if (pos === lo) {
      out.push({ type: 'range', line: 11, range: [pos + 1, hi], msg: H + 'Đã biết a[' + pos + '] = ' + a[lo] + ' < ' + x + ' (cận trái) → lo = ' + (pos + 1) + ': vùng tìm kiếm còn a[' + (pos + 1) + '..' + hi + '] (' + (hi - pos) + ' phần tử)' });
      lo = pos + 1;
      continue;
    }
    seen.add(pos);
    const p = H + 'So sánh a[' + pos + '] = ' + a[pos] + ' với x = ' + x + ': ';
    if (a[pos] === x) { out.push({ type: 'compare', line: 8, i: pos, msg: p + a[pos] + ' = ' + x + ' → tìm thấy' }, fd(9, x, pos)); return finish(out, x, pos); }
    if (a[pos] < x) {
      out.push({ type: 'compare', line: 8, i: pos, msg: p + a[pos] + ' < ' + x + ' → bỏ a[' + lo + '..' + pos + '], tìm bên phải' });
      lo = pos + 1;
      out.push({ type: 'range', line: 11, range: [lo, hi], msg: 'lo = ' + lo + ': vùng tìm kiếm còn a[' + lo + '..' + hi + '] (' + (hi - lo + 1) + ' phần tử)' });
    } else {
      out.push({ type: 'compare', line: 8, i: pos, msg: p + a[pos] + ' > ' + x + ' → bỏ a[' + pos + '..' + hi + '], tìm bên trái' });
      hi = pos - 1;
      out.push({ type: 'range', line: 13, range: [lo, hi], msg: 'hi = ' + hi + ': vùng tìm kiếm còn a[' + lo + '..' + hi + '] (' + (hi - lo + 1) + ' phần tử)' });
    }
  }
}

// Bản kinh điển: trả về { guesses: [pos...], result }
function classicInterp(a, x) {
  let lo = 0, hi = a.length - 1;
  const guesses = [];
  while (lo <= hi && x >= a[lo] && x <= a[hi]) {
    const pos = a[hi] === a[lo] ? lo : lo + Math.floor(((x - a[lo]) * (hi - lo)) / (a[hi] - a[lo]));
    guesses.push({ pos: pos, lo: lo, hi: hi });
    if (a[pos] === x) return { guesses: guesses, result: pos };
    if (a[pos] < x) lo = pos + 1; else hi = pos - 1;
  }
  return { guesses: guesses, result: -1 };
}

module.exports = { jump, interp, classicInterp };
