/* Quick Sort: phân hoạch Lomuto, pivot là phần tử giữa đoạn (đưa về cuối trước khi phân hoạch). */
(function (AS) {
  'use strict';

  function* run(a) {
    // Sắp xếp đoạn đóng [lo, hi]
    function* qs(lo, hi) {
      if (lo > hi) return;
      if (lo === hi) {
        yield { type: 'markSorted', line: 3, i: lo, msg: 'Đoạn a[' + lo + '..' + lo + '] chỉ có 1 phần tử: ' + a[lo] + ' đã đúng vị trí ' + lo };
        return;
      }
      yield { type: 'range', line: 1, range: [lo, hi], msg: 'Xét đoạn a[' + lo + '..' + hi + '] gồm ' + (hi - lo + 1) + ' phần tử' };
      const mid = Math.floor((lo + hi) / 2);
      yield { type: 'pivot', line: 4, i: mid, msg: 'Chọn phần tử giữa a[' + mid + '] = ' + a[mid] + ' làm pivot' };
      yield { type: 'swap', line: 4, i: mid, j: hi, msg: 'Đưa pivot ' + a[mid] + ' về cuối đoạn: hoán đổi a[' + mid + '] và a[' + hi + ']' };
      swap(mid, hi);
      const p = a[hi];
      let i = lo - 1;
      for (let j = lo; j < hi; j++) {
        const x = a[j];
        const head = 'So sánh a[' + j + '] = ' + x + ' với pivot ' + p + ': ';
        if (x < p) {
          i++;
          yield { type: 'compare', line: 7, i: j, j: hi, msg: head + x + ' < ' + p + ' → tăng i lên ' + i };
          if (i !== j) {
            yield { type: 'swap', line: 9, i: i, j: j, msg: 'Hoán đổi a[' + i + '] = ' + a[i] + ' và a[' + j + '] = ' + a[j] + ': đưa ' + a[j] + ' vào vùng nhỏ hơn pivot' };
            swap(i, j);
          }
        } else {
          yield { type: 'compare', line: 7, i: j, j: hi, msg: head + x + ' ≥ ' + p + ' → bỏ qua' };
        }
      }
      const pi = i + 1;
      if (pi !== hi) {
        yield { type: 'swap', line: 10, i: pi, j: hi, msg: 'Đưa pivot ' + p + ' vào vị trí ' + pi + ': hoán đổi a[' + pi + '] và a[' + hi + ']' };
        swap(pi, hi);
      }
      yield { type: 'markSorted', line: 11, i: pi, msg: 'Pivot ' + p + ' đã đúng vị trí ' + pi + ': bên trái nhỏ hơn, bên phải lớn hơn hoặc bằng' };
      yield* qs(lo, pi - 1);
      yield* qs(pi + 1, hi);
    }

    function swap(x, y) { const t = a[x]; a[x] = a[y]; a[y] = t; }

    yield* qs(0, a.length - 1);
    yield { type: 'done', line: null, msg: 'Hoàn tất! Mảng đã được sắp xếp tăng dần.' };
  }

  AS.register({
    id: 'quick-sort', category: 'sorting', name: 'Quick Sort',
    complexity: { best: 'O(n log n)', avg: 'O(n log n)', worst: 'O(n²)', space: 'O(log n) – O(n)' },
    stable: false, inPlace: true,
    description: 'Chọn một phần tử làm pivot, phân hoạch đoạn sao cho các phần tử nhỏ hơn pivot nằm bên trái và phần còn lại nằm bên phải, khi đó pivot đã ở đúng vị trí. Lặp lại đệ quy cho hai nửa. Bản này dùng phân hoạch Lomuto với pivot là phần tử giữa đoạn. Trung bình tốn O(n log n) thời gian và O(log n) bộ nhớ cho đệ quy; xấu nhất O(n²) thời gian và O(n) bộ nhớ khi pivot liên tục chia đoạn quá lệch, ví dụ mảng có rất nhiều giá trị trùng (các phần tử bằng pivot đều dồn sang bên phải).',
    explain: {
      idea: 'Giống chia lớp theo chiều cao: chọn một bạn làm mốc (pivot), ai thấp hơn đứng sang trái, còn lại đứng sang phải. Bạn mốc đã đứng đúng chỗ; cứ làm tiếp như vậy với từng nhóm nhỏ cho tới khi mỗi nhóm chỉ còn một người.',
      steps: [
        'Chọn phần tử giữa đoạn làm pivot (phần tử mốc) và đổi nó về cuối đoạn.',
        'Duyệt đoạn từ trái sang phải; gặp số nhỏ hơn pivot thì đưa vào vùng bên trái.',
        'Đổi pivot vào ngay sau vùng nhỏ hơn: lúc này pivot đã đúng vị trí cuối cùng.',
        'Gọi lại Quick Sort cho phần bên trái và phần bên phải của pivot.',
        'Đoạn rỗng hoặc chỉ còn 1 phần tử thì đã xong, không cần làm gì thêm.'
      ],
      pros: [
        'Trung bình O(n log n) và thường là thuật toán nhanh nhất trong thực tế.',
        'Sắp xếp tại chỗ, chỉ tốn thêm bộ nhớ cho các lời gọi đệ quy (thường O(log n), xấu nhất O(n)).',
        'Chọn pivot ở giữa nên mảng đã sắp xếp hoặc đảo ngược vẫn chạy nhanh.'
      ],
      cons: [
        'Xấu nhất O(n²) khi pivot liên tục chia đoạn quá lệch, như mảng toàn giá trị trùng.',
        'Không ổn định (hai giá trị bằng nhau có thể bị đảo thứ tự).'
      ],
      whenToUse: 'Lựa chọn mặc định tốt cho mảng lớn, ngẫu nhiên khi cần sắp xếp nhanh mà không cần giữ thứ tự các phần tử bằng nhau. Tránh dùng bản này khi dữ liệu có rất nhiều giá trị trùng.'
    },
    pseudocode: [
      'quickSort(a, lo, hi):',
      '  nếu lo > hi: trả về',
      '  nếu lo = hi: a[lo] đã đúng vị trí; trả về',
      '  mid ← ⌊(lo + hi) / 2⌋; hoán đổi a[mid] và a[hi]',
      '  pivot ← a[hi]; i ← lo − 1',
      '  với j từ lo đến hi − 1:',
      '    nếu a[j] < pivot:',
      '      i ← i + 1',
      '      nếu i ≠ j: hoán đổi a[i] và a[j]',
      '  nếu i + 1 ≠ hi: hoán đổi a[i + 1] và a[hi]',
      '  p ← i + 1; a[p] đã đúng vị trí',
      '  quickSort(a, lo, p − 1)',
      '  quickSort(a, p + 1, hi)'
    ],
    run: run
  });
})(window.AlgoSim);
