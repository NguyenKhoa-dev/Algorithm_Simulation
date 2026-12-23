/* Binary Search: bản lặp, đoạn đóng [lo, hi], so sánh ba chiều với phần tử giữa, dừng ngay khi trúng. */
(function (AS) {
  'use strict';

  function* run(input) {
    const a = input.array;
    const x = input.target;
    const n = a.length;
    let lo = 0;
    let hi = n - 1;
    if (n >= 1) {
      yield { type: 'range', line: 1, range: [0, n - 1], msg: 'Bắt đầu: tìm x = ' + x + ' trong a[0..' + (n - 1) + '] (' + n + ' phần tử)' };
    }
    while (lo <= hi) {
      const mid = Math.floor((lo + hi) / 2);
      const v = a[mid];
      const head = 'mid = ⌊(' + lo + ' + ' + hi + ') / 2⌋ = ' + mid + '. So sánh a[' + mid + '] = ' + v + ' với x = ' + x + ': ';
      if (v === x) {
        yield { type: 'compare', line: 4, i: mid, msg: head + v + ' = ' + x + ' → tìm thấy' };
        yield { type: 'found', line: 5, i: mid, msg: 'Tìm thấy x = ' + x + ' tại a[' + mid + '] → trả về ' + mid };
        yield { type: 'done', line: null, msg: 'Hoàn tất! Tìm thấy x = ' + x + ' tại a[' + mid + '].' };
        return;
      }
      if (v < x) {
        yield { type: 'compare', line: 4, i: mid, msg: head + v + ' < ' + x + ' → bỏ a[' + lo + '..' + mid + '], tìm bên phải' };
        lo = mid + 1;
        if (lo <= hi) yield { type: 'range', line: 7, range: [lo, hi], msg: 'lo = ' + lo + ': vùng tìm kiếm còn a[' + lo + '..' + hi + '] (' + (hi - lo + 1) + ' phần tử)' };
      } else {
        yield { type: 'compare', line: 4, i: mid, msg: head + v + ' > ' + x + ' → bỏ a[' + mid + '..' + hi + '], tìm bên trái' };
        hi = mid - 1;
        if (lo <= hi) yield { type: 'range', line: 9, range: [lo, hi], msg: 'hi = ' + hi + ': vùng tìm kiếm còn a[' + lo + '..' + hi + '] (' + (hi - lo + 1) + ' phần tử)' };
      }
    }
    const why = n === 0 ? 'mảng rỗng' : 'lo = ' + lo + ' > hi = ' + hi + ', vùng tìm kiếm rỗng';
    yield { type: 'notFound', line: 10, msg: 'Không tìm thấy x = ' + x + ': ' + why + ' → trả về −1' };
    yield { type: 'done', line: null, msg: 'Hoàn tất! Không tìm thấy x = ' + x + ' trong mảng (kết quả −1).' };
  }

  AS.register({
    id: 'binary-search', category: 'searching', name: 'Binary Search',
    complexity: { best: 'O(1)', avg: 'O(log n)', worst: 'O(log n)', space: 'O(1)' },
    requiresSorted: true,
    description: 'Chỉ dùng được trên mảng đã sắp xếp. Mỗi lần so sánh x với phần tử ở giữa vùng đang xét: bằng thì tìm thấy, nhỏ hơn x thì bỏ nửa trái, lớn hơn x thì bỏ nửa phải. Vì mỗi bước loại khoảng một nửa vùng nên chỉ cần tối đa ⌊log₂ n⌋ + 1 lần so sánh (khoảng 8 lần với 200 phần tử).',
    pseudocode: [
      'lo ← 0; hi ← n − 1',
      'trong khi lo ≤ hi:',
      '  mid ← ⌊(lo + hi) / 2⌋',
      '  nếu a[mid] = x:',
      '    trả về mid',
      '  ngược lại nếu a[mid] < x:',
      '    lo ← mid + 1',
      '  ngược lại:',
      '    hi ← mid − 1',
      'trả về −1'
    ],
    run: run
  });
})(window.AlgoSim);
