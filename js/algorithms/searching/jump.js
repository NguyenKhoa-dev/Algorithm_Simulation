/* Jump Search: nhảy từng khối m = ⌊√n⌋, so phần tử cuối khối ba chiều, rồi quét tuần tự trong khối có thể chứa x. */
(function (AS) {
  'use strict';

  function notFound(line, msg) { return { type: 'notFound', line: line, msg: 'Không tìm thấy x = ' + msg + ' → trả về −1' }; }

  function* run(input) {
    const a = input.array;
    const x = input.target;
    const n = a.length;
    const m = Math.floor(Math.sqrt(n));
    const last = n - 1;
    let lo = 0;
    if (n >= 1) {
      yield { type: 'range', line: 1, range: [0, last], msg: 'Bắt đầu: tìm x = ' + x + ' trong a[0..' + last + '] (' + n + ' phần tử), bước nhảy m = ⌊√' + n + '⌋ = ' + m };
    }
    while (lo < n) {
      const hi = Math.min(lo + m, n) - 1;
      const v = a[hi];
      const head = 'Khối a[' + lo + '..' + hi + ']: so sánh phần tử cuối a[' + hi + '] = ' + v + ' với x = ' + x + ': ';
      if (v === x) {
        yield { type: 'compare', line: 4, i: hi, msg: head + v + ' = ' + x + ' → tìm thấy' };
        yield { type: 'found', line: 5, i: hi, msg: 'Tìm thấy x = ' + x + ' tại a[' + hi + '] → trả về ' + hi };
        yield { type: 'done', line: null, msg: 'Hoàn tất! Tìm thấy x = ' + x + ' tại a[' + hi + '].' };
        return;
      }
      if (v < x) {
        yield { type: 'compare', line: 4, i: hi, msg: head + v + ' < ' + x + ' → bỏ cả khối a[' + lo + '..' + hi + ']' };
        lo = hi + 1;
        if (lo <= last) yield { type: 'range', line: 7, range: [lo, last], msg: 'Nhảy tới khối mới: lo = ' + lo + ', vùng tìm kiếm còn a[' + lo + '..' + last + '] (' + (n - lo) + ' phần tử)' };
        continue;
      }
      yield { type: 'compare', line: 4, i: hi, msg: head + v + ' > ' + x + ' → bỏ a[' + hi + '..' + last + '], x chỉ có thể nằm trước a[' + hi + '] trong khối này' };
      if (lo >= hi) {
        yield notFound(14, x + ': a[' + hi + '] = ' + v + ' > x và khối không còn phần tử nào trước nó');
        break;
      }
      yield { type: 'range', line: 9, range: [lo, hi - 1], msg: 'Tìm tuần tự từ đầu khối: vùng tìm kiếm còn a[' + lo + '..' + (hi - 1) + '] (' + (hi - lo) + ' phần tử)' };
      for (let i = lo; i < hi; i++) {
        const w = a[i];
        const h2 = 'Tìm tuần tự: so sánh a[' + i + '] = ' + w + ' với x = ' + x + ': ';
        if (w === x) {
          yield { type: 'compare', line: 10, i: i, msg: h2 + w + ' = ' + x + ' → tìm thấy' };
          yield { type: 'found', line: 11, i: i, msg: 'Tìm thấy x = ' + x + ' tại a[' + i + '] → trả về ' + i };
          yield { type: 'done', line: null, msg: 'Hoàn tất! Tìm thấy x = ' + x + ' tại a[' + i + '].' };
          return;
        }
        if (w > x) {
          yield { type: 'compare', line: 10, i: i, msg: h2 + w + ' > ' + x + ' → x không thể nằm phía sau' };
          yield notFound(13, x + ': a[' + i + '] = ' + w + ' > x, các phần tử phía sau đều > x');
          yield { type: 'done', line: null, msg: 'Hoàn tất! Không tìm thấy x = ' + x + ' trong mảng (kết quả −1).' };
          return;
        }
        yield { type: 'compare', line: 10, i: i, msg: h2 + w + ' < ' + x + ' → xét phần tử kế tiếp' };
      }
      yield notFound(14, x + ': đã xét hết a[' + lo + '..' + (hi - 1) + '] đều < x, còn a[' + hi + '] = ' + v + ' > x');
      break;
    }
    if (lo >= n) {
      const why = n === 0 ? 'mảng rỗng' : 'a[' + last + '] = ' + a[last] + ' < x, đã nhảy qua hết các khối';
      yield notFound(15, x + ': ' + why);
    }
    yield { type: 'done', line: null, msg: 'Hoàn tất! Không tìm thấy x = ' + x + ' trong mảng (kết quả −1).' };
  }

  AS.register({
    id: 'jump-search', category: 'searching', name: 'Jump Search',
    complexity: { best: 'O(1)', avg: 'O(√n)', worst: 'O(√n)', space: 'O(1)' },
    requiresSorted: true,
    description: 'Chỉ dùng được trên mảng đã sắp xếp. Chia mảng thành các khối m = ⌊√n⌋ phần tử, nhảy từng khối và so x với phần tử cuối khối; gặp khối có phần tử cuối ≥ x thì tìm tuần tự trong khối đó. Cần tối đa ⌊n/m⌋ + m − 1 lần so sánh (27 lần với 200 phần tử), nằm giữa Linear Search và Binary Search.',
    explain: {
      idea: 'Giống tìm một trang trong cuốn sách dày: lật nhanh mỗi lần vài chục trang, thấy đã vượt quá trang cần tìm thì quay lại lật từng trang trong đoạn vừa qua. Kết hợp nhảy xa với dò kỹ.',
      steps: [
        'Chọn bước nhảy m = ⌊√n⌋, ví dụ n = 200 thì m = 14. Mảng được chia thành các khối m ô.',
        'Xét ô cuối mỗi khối: bằng x thì tìm thấy; nhỏ hơn x thì bỏ cả khối, nhảy sang khối sau.',
        'Gặp khối có ô cuối lớn hơn x: x chỉ có thể nằm trong khối này, phía trước ô cuối.',
        'Dò tuần tự từ đầu khối: gặp x thì trả về, gặp ô lớn hơn x thì dừng và kết luận không có.',
        'Nhảy qua hết mọi khối mà ô cuối vẫn nhỏ hơn x: x lớn hơn cả mảng, trả về −1.'
      ],
      pros: [
        'Nhanh hơn Linear Search nhiều: 200 phần tử tối đa 27 lần so sánh thay vì 200 (O(√n)).',
        'Chỉ quay lại đúng một lần và tối đa một khối, hợp khi việc lùi lại trong dữ liệu tốn kém.',
        'Dễ hiểu, dễ cài: chỉ cần phép cộng và một lần lấy căn bậc hai.'
      ],
      cons: [
        'Chậm hơn Binary Search (27 so với 8 lần so sánh với 200 phần tử).',
        'Cần mảng đã sắp xếp.'
      ],
      whenToUse: 'Mảng đã sắp xếp mà lùi lại tốn kém hơn đi tới, hoặc khi muốn một cách tìm đơn giản hơn Binary Search nhưng vẫn nhanh hơn hẳn Linear Search.'
    },
    pseudocode: [
      'm ← ⌊√n⌋; lo ← 0',
      'trong khi lo < n:',
      '  hi ← min(lo + m, n) − 1',
      '  nếu a[hi] = x:',
      '    trả về hi',
      '  ngược lại nếu a[hi] < x:',
      '    lo ← hi + 1',
      '  ngược lại:',
      '    với i từ lo đến hi − 1:',
      '      nếu a[i] = x:',
      '        trả về i',
      '      nếu a[i] > x:',
      '        trả về −1',
      '    trả về −1',
      'trả về −1'
    ],
    run: run
  });
})(window.AlgoSim);
