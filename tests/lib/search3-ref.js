'use strict';
/* Mô hình tham chiếu độc lập cho Exponential và Ternary Search, viết lại từ docs/specs/v0.8.0-exponential-search.md §3-§4 và
   v0.8.0-ternary-search.md §3-§4 (không chép từ mã nguồn). Trả về mảng step { type, line, i?, range?, msg }.
   Mỗi mô hình dựng bằng một "bộ ghi" đơn giản: rec.cmp / rec.rng / rec.found / rec.nf. */
function recorder(a, x) {
  const out = [];
  const n = a.length;
  const r = {
    out: out,
    start: function () { out.push({ type: 'range', line: 1, range: [0, n - 1], msg: 'Bắt đầu: tìm x = ' + x + ' trong a[0..' + (n - 1) + '] (' + n + ' phần tử)' }); },
    cmp: function (line, i, text) { out.push({ type: 'compare', line: line, i: i, msg: text }); },
    rng: function (line, lo, hi, lead, tail) {
      out.push({ type: 'range', line: line, range: [lo, hi], msg: lead + 'vùng tìm kiếm còn a[' + lo + '..' + hi + '] (' + (hi - lo + 1) + ' phần tử)' + (tail || '') });
    },
    found: function (line, i) {
      out.push({ type: 'found', line: line, i: i, msg: 'Tìm thấy x = ' + x + ' tại a[' + i + '] → trả về ' + i });
      out.push({ type: 'done', line: null, msg: 'Hoàn tất! Tìm thấy x = ' + x + ' tại a[' + i + '].' });
      return out;
    },
    nf: function (line, why) {
      out.push({ type: 'notFound', line: line, msg: 'Không tìm thấy x = ' + x + ': ' + why + ' → trả về −1' });
      out.push({ type: 'done', line: null, msg: 'Hoàn tất! Không tìm thấy x = ' + x + ' trong mảng (kết quả −1).' });
      return out;
    }
  };
  return r;
}
const rel = function (v, x) { return v < x ? '<' : v > x ? '>' : '='; };

function exponential(a, x) {
  const n = a.length, R = recorder(a, x);
  if (n === 0) return R.nf(15, 'mảng rỗng');
  R.start();
  const tail0 = { '=': ' → tìm thấy', '>': ' → x nhỏ hơn mọi phần tử', '<': ' → x (nếu có) nằm bên phải a[0], bắt đầu nhân đôi từ bound = 1' };
  R.cmp(2, 0, 'So sánh a[0] = ' + a[0] + ' với x = ' + x + ': ' + a[0] + ' ' + rel(a[0], x) + ' ' + x + tail0[rel(a[0], x)]);
  if (a[0] === x) return R.found(2, 0);
  if (a[0] > x) return R.nf(3, 'a[0] = ' + a[0] + ' > ' + x + ', x nhỏ hơn mọi phần tử');
  let b = 1;
  let broke = false;
  while (b < n) {
    const t = { '<': ' → nhân đôi bound', '=': ' → tìm thấy', '>': ' → dừng nhân đôi' }[rel(a[b], x)];
    R.cmp(4, b, 'bound = ' + b + '. So sánh a[' + b + '] = ' + a[b] + ' với x = ' + x + ': ' + a[b] + ' ' + rel(a[b], x) + ' ' + x + t);
    if (a[b] === x) return R.found(6, b);
    if (a[b] > x) { broke = true; break; }
    if (b + 1 <= n - 1) R.rng(5, b + 1, n - 1, 'bound = ' + 2 * b + ': ', 2 * b >= n ? '; bound ≥ n nên dừng nhân đôi, tìm nhị phân trong vùng này' : '');
    b *= 2;
  }
  let lo = (b >> 1) + 1, hi = Math.min(b, n) - 1;
  if (broke && lo <= hi) R.out.push({ type: 'range', line: 7, range: [lo, hi], msg: 'lo = ' + lo + '; hi = ' + hi + ': tìm nhị phân trong a[' + lo + '..' + hi + '] (' + (hi - lo + 1) + ' phần tử)' });
  while (lo <= hi) {
    const mid = (lo + hi) >> 1, v = a[mid];
    const t = { '=': ' → tìm thấy', '<': ' → bỏ a[' + lo + '..' + mid + '], tìm bên phải', '>': ' → bỏ a[' + mid + '..' + hi + '], tìm bên trái' }[rel(v, x)];
    R.cmp(10, mid, 'mid = ⌊(' + lo + ' + ' + hi + ') / 2⌋ = ' + mid + '. So sánh a[' + mid + '] = ' + v + ' với x = ' + x + ': ' + v + ' ' + rel(v, x) + ' ' + x + t);
    if (v === x) return R.found(10, mid);
    if (v < x) { lo = mid + 1; if (lo <= hi) R.rng(12, lo, hi, 'lo = ' + lo + ': '); } else { hi = mid - 1; if (lo <= hi) R.rng(14, lo, hi, 'hi = ' + hi + ': '); }
  }
  return R.nf(15, 'lo = ' + lo + ' > hi = ' + hi + ', vùng tìm kiếm rỗng');
}

function ternary(a, x) {
  const n = a.length, R = recorder(a, x);
  if (n === 0) return R.nf(15, 'mảng rỗng');
  R.start();
  let lo = 0, hi = n - 1;
  while (lo <= hi) {
    const d = Math.floor((hi - lo) / 3), m1 = lo + d, m2 = hi - d, v = a[m1];
    const H1 = 'd = ⌊(' + hi + ' − ' + lo + ') / 3⌋ = ' + d + ', mid1 = ' + m1 + ', mid2 = ' + m2 + '. So sánh a[' + m1 + '] = ' + v + ' với x = ' + x + ': ' + v + ' ' + rel(v, x) + ' ' + x;
    if (v === x) { R.cmp(4, m1, H1 + ' → tìm thấy'); return R.found(5, m1); }
    if (v > x) {
      R.cmp(4, m1, H1 + ' → bỏ a[' + m1 + '..' + hi + '], tìm đoạn đầu');
      hi = m1 - 1;
      if (lo <= hi) R.rng(7, lo, hi, 'hi = ' + hi + ': ');
      continue;
    }
    if (m1 === m2) { R.cmp(4, m1, H1 + ' → bỏ a[' + m1 + ']; mid1 = mid2 nên không so a[mid2] nữa'); lo = m1 + 1; continue; }
    R.cmp(4, m1, H1 + ' → bỏ a[' + lo + '..' + m1 + '], so tiếp với a[' + m2 + ']');
    const w = a[m2];
    const H2 = 'So sánh a[' + m2 + '] = ' + w + ' với x = ' + x + ': ' + w + ' ' + rel(w, x) + ' ' + x;
    if (w === x) { R.cmp(9, m2, H2 + ' → tìm thấy'); return R.found(10, m2); }
    if (w < x) {
      R.cmp(9, m2, H2 + ' → bỏ a[' + lo + '..' + m2 + '], tìm đoạn cuối');
      lo = m2 + 1;
      if (lo <= hi) R.rng(12, lo, hi, 'lo = ' + lo + ': ');
    } else {
      R.cmp(9, m2, H2 + ' → bỏ a[' + m2 + '..' + hi + '], tìm đoạn giữa');
      lo = m1 + 1; hi = m2 - 1;
      if (lo <= hi) R.rng(14, lo, hi, 'lo = ' + lo + ', hi = ' + hi + ': ');
    }
  }
  return R.nf(15, 'lo = ' + lo + ' > hi = ' + hi + ', vùng tìm kiếm rỗng');
}

// Cận cứng số compare của Ternary (spec §5): Cmax(0)=0, Cmax(1)=1, Cmax(m)=2+Cmax(⌊m/3⌋)
function ternaryCmax(m) { return m === 0 ? 0 : m === 1 ? 1 : 2 + ternaryCmax(Math.floor(m / 3)); }
// Dạng đóng spec §5
function ternaryClosed(n) { let k = 0; while (Math.pow(3, k + 1) <= n) k++; return n < 2 * Math.pow(3, k) ? 2 * k + 1 : 2 * k + 2; }
// Cận Exponential spec §4: n=1 → 1; n≥2 → 2·⌊log₂(n−1)⌋ + 2
function expCmax(n) { return n === 1 ? 1 : 2 * Math.floor(Math.log2(n - 1)) + 2; }

module.exports = { exponential, ternary, ternaryCmax, ternaryClosed, expCmax };
