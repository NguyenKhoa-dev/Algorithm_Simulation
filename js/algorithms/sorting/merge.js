/* Merge Sort (top-down): chia đôi đệ quy, trộn bằng mảng tạm L (chỉ nửa trái, không hiển thị) rồi ghi ngược bằng set. */
(function (AS) {
  'use strict';

  // Sắp xếp đoạn a[lo..hi]; mảng tạm L chỉ là biến cục bộ.
  function* sortRange(a, lo, hi) {
    if (lo >= hi) return;
    const mid = Math.floor((lo + hi) / 2);
    const m = hi - lo + 1;
    yield { type: 'range', line: 3, range: [lo, hi], msg: 'Chia đoạn a[' + lo + '..' + hi + '] (' + m + ' phần tử) tại mid = ' + mid + ': nửa trái a[' + lo + '..' + mid + '], nửa phải a[' + (mid + 1) + '..' + hi + ']' };
    yield* sortRange(a, lo, mid);
    yield* sortRange(a, mid + 1, hi);
    yield { type: 'range', line: 5, range: [lo, hi], msg: 'Trộn hai nửa đã có thứ tự a[' + lo + '..' + mid + '] và a[' + (mid + 1) + '..' + hi + ']: chép nửa trái ra mảng tạm L (' + (mid - lo + 1) + ' phần tử)' };
    const L = a.slice(lo, mid + 1);
    let p = 0;
    let r = mid + 1;
    let k = lo;
    while (p < L.length && r <= hi) {
      const x = L[p];
      const y = a[r];
      const left = x <= y;
      const v = left ? x : y;
      const keep = a[k] === v;
      const head = 'So sánh L[' + p + '] = ' + x + ' (nửa trái) với a[' + r + '] = ' + y + ' (nửa phải): ';
      const pick = left ? x + ' ≤ ' + y + ' → lấy ' + x + ' từ nửa trái cho a[' + k + ']' : x + ' > ' + y + ' → lấy ' + y + ' từ nửa phải cho a[' + k + ']';
      const tail = keep ? ', a[' + k + '] đã là ' + v + ' nên giữ nguyên' : '';
      yield { type: 'compare', line: 7, i: k, j: r, msg: head + pick + tail };
      if (!keep) {
        const msg = left ? 'Ghi ' + x + ' từ nửa trái (L[' + p + '], mảng tạm) vào a[' + k + ']' : 'Ghi ' + y + ' từ nửa phải (a[' + r + ']) vào a[' + k + ']';
        yield { type: 'set', line: 9, i: k, value: v, msg: msg };
        a[k] = v;
      }
      if (left) p++; else r++;
      k++;
    }
    while (p < L.length) {
      if (a[k] !== L[p]) {
        yield { type: 'set', line: 12, i: k, value: L[p], msg: 'Nửa phải đã hết: ghi ' + L[p] + ' từ nửa trái (L[' + p + '], mảng tạm) vào a[' + k + ']' };
        a[k] = L[p];
      }
      p++;
      k++;
    }
  }

  function* run(a) {
    const n = a.length;
    yield* sortRange(a, 0, n - 1);
    if (n >= 1) yield { type: 'markSorted', line: 14, range: [0, n - 1], msg: 'Đã trộn xong toàn bộ: a[0..' + (n - 1) + '] đã có thứ tự, mọi phần tử đã đúng vị trí' };
    yield { type: 'done', line: null, msg: 'Hoàn tất! Mảng đã được sắp xếp tăng dần.' };
  }

  AS.register({
    id: 'merge-sort', category: 'sorting', name: 'Merge Sort',
    complexity: { best: 'O(n log n)', avg: 'O(n log n)', worst: 'O(n log n)', space: 'O(n)' },
    stable: true, inPlace: false,
    description: 'Chia đôi mảng, sắp xếp đệ quy từng nửa rồi trộn hai nửa đã có thứ tự thành một bằng cách liên tục lấy phần tử nhỏ hơn ở đầu hai nửa. Bản này chép nửa trái ra mảng tạm (không hiển thị) rồi ghi ngược từng giá trị vào mảng chính; phần còn lại của nửa phải đã nằm đúng chỗ nên không cần ghi. Luôn O(n log n) và ổn định, đổi lại cần thêm bộ nhớ O(n).',
    explain: {
      idea: 'Giống gộp hai chồng bài kiểm tra đã xếp sẵn theo điểm: so tờ trên cùng của hai chồng, lấy tờ điểm thấp hơn đặt ra trước, lặp lại tới hết. Muốn có chồng đã xếp thì cứ chia đôi tới khi mỗi chồng chỉ còn một tờ, rồi gộp dần lên.',
      steps: [
        'Chia đoạn làm đôi tại điểm giữa, cho tới khi mỗi đoạn chỉ còn 1 phần tử.',
        'Sắp xếp xong nửa trái và nửa phải (bằng chính cách này), rồi mới trộn.',
        'Chép nửa trái ra mảng tạm L; nửa phải vẫn nằm yên trong mảng chính.',
        'So đầu L với đầu nửa phải, lấy số nhỏ hơn ghi vào ô tiếp theo; bằng nhau thì lấy bên trái.',
        'Nửa phải hết thì chép nốt phần còn lại của L; nửa trái hết thì phần phải đã đúng chỗ.'
      ],
      pros: [
        'Luôn O(n log n) dù dữ liệu thế nào, không có trường hợp xấu bất ngờ.',
        'Ổn định (hai giá trị bằng nhau giữ nguyên thứ tự ban đầu) nhờ ưu tiên lấy bên trái.',
        'Hợp với dữ liệu quá lớn phải đọc theo từng phần, như sắp xếp tệp trên đĩa.'
      ],
      cons: [
        'Cần thêm bộ nhớ O(n) cho mảng tạm, không sắp xếp tại chỗ.',
        'Với mảng nhỏ hoặc đã có thứ tự vẫn chia và trộn đầy đủ, chậm hơn Insertion Sort.'
      ],
      whenToUse: 'Dùng khi cần thời gian chắc chắn O(n log n) và phải giữ thứ tự các phần tử bằng nhau, ví dụ sắp danh sách sinh viên theo điểm mà vẫn giữ thứ tự theo tên đã có.'
    },
    pseudocode: [
      'mergeSort(a, lo, hi):',
      '  nếu lo ≥ hi: trả về',
      '  mid ← ⌊(lo + hi) / 2⌋',
      '  mergeSort(a, lo, mid); mergeSort(a, mid + 1, hi)',
      '  L ← bản sao a[lo..mid]; p ← 0; r ← mid + 1; k ← lo',
      '  trong khi p < |L| và r ≤ hi:',
      '    nếu L[p] ≤ a[r]: v ← L[p]; p ← p + 1',
      '    ngược lại: v ← a[r]; r ← r + 1',
      '    nếu a[k] ≠ v: a[k] ← v',
      '    k ← k + 1',
      '  trong khi p < |L|:',
      '    nếu a[k] ≠ L[p]: a[k] ← L[p]',
      '    p ← p + 1; k ← k + 1',
      'mergeSort(a, 0, n − 1); a[0..n − 1] đã đúng vị trí'
    ],
    run: run
  });
})(window.AlgoSim);
