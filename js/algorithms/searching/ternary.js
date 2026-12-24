/* Ternary Search: bản lặp trên mảng đã sắp xếp, hai điểm mid1, mid2 chia vùng thành ba đoạn; chỉ so mid2 khi cần. */
(function (AS) {
  'use strict';

  // Tạo step range kèm số phần tử
  function rng(line, lo, hi, prefix) {
    return { type: 'range', line: line, range: [lo, hi], msg: prefix + ': vùng tìm kiếm còn a[' + lo + '..' + hi + '] (' + (hi - lo + 1) + ' phần tử)' };
  }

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
      const d = Math.floor((hi - lo) / 3);
      const mid1 = lo + d;
      const mid2 = hi - d;
      const v = a[mid1];
      const h1 = 'd = ⌊(' + hi + ' − ' + lo + ') / 3⌋ = ' + d + ', mid1 = ' + mid1 + ', mid2 = ' + mid2 + '. So sánh a[' + mid1 + '] = ' + v + ' với x = ' + x + ': ';
      if (v === x) {
        yield { type: 'compare', line: 4, i: mid1, msg: h1 + v + ' = ' + x + ' → tìm thấy' };
        yield* found(5, mid1);
        return;
      }
      if (v > x) {
        yield { type: 'compare', line: 4, i: mid1, msg: h1 + v + ' > ' + x + ' → bỏ a[' + mid1 + '..' + hi + '], tìm đoạn đầu' };
        hi = mid1 - 1;
        if (lo <= hi) yield rng(7, lo, hi, 'hi = ' + hi);
        continue;
      }
      if (mid1 === mid2) {
        yield { type: 'compare', line: 4, i: mid1, msg: h1 + v + ' < ' + x + ' → bỏ a[' + mid1 + ']; mid1 = mid2 nên không so a[mid2] nữa' };
        lo = mid1 + 1;
        continue;
      }
      yield { type: 'compare', line: 4, i: mid1, msg: h1 + v + ' < ' + x + ' → bỏ a[' + lo + '..' + mid1 + '], so tiếp với a[' + mid2 + ']' };
      const w = a[mid2];
      const h2 = 'So sánh a[' + mid2 + '] = ' + w + ' với x = ' + x + ': ';
      if (w === x) {
        yield { type: 'compare', line: 9, i: mid2, msg: h2 + w + ' = ' + x + ' → tìm thấy' };
        yield* found(10, mid2);
        return;
      }
      if (w < x) {
        yield { type: 'compare', line: 9, i: mid2, msg: h2 + w + ' < ' + x + ' → bỏ a[' + lo + '..' + mid2 + '], tìm đoạn cuối' };
        lo = mid2 + 1;
        if (lo <= hi) yield rng(12, lo, hi, 'lo = ' + lo);
      } else {
        yield { type: 'compare', line: 9, i: mid2, msg: h2 + w + ' > ' + x + ' → bỏ a[' + mid2 + '..' + hi + '], tìm đoạn giữa' };
        lo = mid1 + 1;
        hi = mid2 - 1;
        if (lo <= hi) yield rng(14, lo, hi, 'lo = ' + lo + ', hi = ' + hi);
      }
    }
    const why = n === 0 ? 'mảng rỗng' : 'lo = ' + lo + ' > hi = ' + hi + ', vùng tìm kiếm rỗng';
    yield { type: 'notFound', line: 15, msg: 'Không tìm thấy x = ' + x + ': ' + why + ' → trả về −1' };
    yield { type: 'done', line: null, msg: 'Hoàn tất! Không tìm thấy x = ' + x + ' trong mảng (kết quả −1).' };

    // Hai step kết thúc khi tìm thấy
    function* found(line, i) {
      yield { type: 'found', line: line, i: i, msg: 'Tìm thấy x = ' + x + ' tại a[' + i + '] → trả về ' + i };
      yield { type: 'done', line: null, msg: 'Hoàn tất! Tìm thấy x = ' + x + ' tại a[' + i + '].' };
    }
  }

  AS.register({
    id: 'ternary-search', category: 'searching', name: 'Ternary Search',
    complexity: { best: 'O(1)', avg: 'O(log n)', worst: 'O(log n)', space: 'O(1)' },
    requiresSorted: true,
    description: 'Chỉ dùng được trên mảng đã sắp xếp. Hai điểm mid1, mid2 chia vùng đang xét thành ba đoạn: so x với a[mid1] trước, rồi nếu cần với a[mid2], để giữ lại đúng một đoạn. Mỗi vòng loại khoảng 2/3 vùng nhưng tốn tới 2 lần so sánh, nên số lần so sánh xấu nhất (khoảng 2·log₃ n ≈ 1,26·log₂ n, tức 10 lần với 200 phần tử) nhiều hơn Binary Search (8 lần).',
    explain: {
      idea: 'Giống chia một xấp bài đã xếp theo số thành ba chồng, nhìn lá ở hai chỗ chia để biết lá cần tìm nằm ở chồng nào, rồi chỉ giữ chồng đó. Cắt làm ba nghe nhanh hơn cắt đôi, nhưng mỗi vòng có thể tốn hai lần so.',
      steps: [
        'Tính d = ⌊(hi − lo) / 3⌋, đặt mid1 = lo + d và mid2 = hi − d để chia vùng thành ba đoạn.',
        'So x với a[mid1] trước: bằng thì tìm thấy; a[mid1] > x thì chỉ giữ đoạn đầu (hi = mid1 − 1).',
        'Nếu a[mid1] < x mới so tiếp với a[mid2] (khi mid1 = mid2 thì bỏ qua vì ô đó vừa so xong).',
        'a[mid2] = x thì tìm thấy; a[mid2] < x giữ đoạn cuối; a[mid2] > x giữ đoạn giữa.',
        'Lặp tới khi vùng rỗng (lo > hi) thì trả về −1.'
      ],
      pros: [
        'Mỗi vòng loại được khoảng 2/3 vùng, nên số vòng lặp ít hơn Binary Search.',
        'Không tốn thêm bộ nhớ (O(1)); ý tưởng chia ba còn dùng để tìm đỉnh của dãy tăng rồi giảm.'
      ],
      cons: [
        'Tổng số lần so sánh xấu nhất lại nhiều hơn Binary Search (10 so với 8 lần với 200 phần tử).',
        'Cần mảng đã sắp xếp; mã phức tạp hơn Binary Search mà không nhanh hơn.'
      ],
      whenToUse: 'Trên mảng đã sắp xếp nên dùng Binary Search; Ternary chủ yếu để học và so sánh. Chia ba thật sự hữu ích khi tìm điểm cao nhất của một dãy tăng rồi giảm.'
    },
    pseudocode: [
      'lo ← 0; hi ← n − 1',
      'trong khi lo ≤ hi:',
      '  d ← ⌊(hi − lo) / 3⌋; mid1 ← lo + d; mid2 ← hi − d',
      '  nếu a[mid1] = x:',
      '    trả về mid1',
      '  ngược lại nếu a[mid1] > x:',
      '    hi ← mid1 − 1',
      '  ngược lại nếu mid1 = mid2: lo ← mid1 + 1',
      '  ngược lại nếu a[mid2] = x:',
      '    trả về mid2',
      '  ngược lại nếu a[mid2] < x:',
      '    lo ← mid2 + 1',
      '  ngược lại:',
      '    lo ← mid1 + 1; hi ← mid2 − 1',
      'trả về −1'
    ],
    run: run
  });
})(window.AlgoSim);
