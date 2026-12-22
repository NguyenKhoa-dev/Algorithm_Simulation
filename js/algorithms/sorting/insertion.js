/* Insertion Sort: giữ khóa trong biến, dịch phần tử lớn hơn sang phải bằng step set, rồi chèn khóa. */
(function (AS) {
  'use strict';

  function* run(a) {
    const n = a.length;
    for (let i = 1; i <= n - 1; i++) {
      const key = a[i];
      let j = i - 1;
      yield { type: 'range', line: 1, range: [0, i], msg: 'Lượt ' + i + ': lấy khóa = a[' + i + '] = ' + key + ', chèn vào đoạn đã có thứ tự a[0..' + (i - 1) + ']' };
      while (j >= 0) {
        const x = a[j];
        const head = 'So sánh a[' + j + '] = ' + x + ' với khóa ' + key + ': ';
        if (x > key) {
          yield { type: 'compare', line: 3, i: j, j: j + 1, msg: head + x + ' > ' + key + ' → dịch ' + x + ' sang phải' };
          a[j + 1] = x;
          yield { type: 'set', line: 4, i: j + 1, value: x, msg: 'Dịch ' + x + ' từ a[' + j + '] sang a[' + (j + 1) + ']' };
          j--;
        } else {
          const tail = j === i - 1 ? ' → khóa đã đúng chỗ, giữ nguyên' : ' → dừng, chèn khóa vào a[' + (j + 1) + ']';
          yield { type: 'compare', line: 3, i: j, j: j + 1, msg: head + x + ' ≤ ' + key + tail };
          break;
        }
      }
      if (j + 1 !== i) {
        a[j + 1] = key;
        const msg = j < 0 ? 'Đã tới đầu mảng: đặt khóa ' + key + ' vào a[0]' : 'Đặt khóa ' + key + ' vào a[' + (j + 1) + ']';
        yield { type: 'set', line: 5, i: j + 1, value: key, msg: msg };
      }
    }
    if (n >= 1) yield { type: 'markSorted', line: 6, range: [0, n - 1], msg: 'Đã xử lý hết: a[0..' + (n - 1) + '] đã có thứ tự, mọi phần tử đã đúng vị trí' };
    yield { type: 'done', line: null, msg: 'Hoàn tất! Mảng đã được sắp xếp tăng dần.' };
  }

  AS.register({
    id: 'insertion-sort', category: 'sorting', name: 'Insertion Sort',
    complexity: { best: 'O(n)', avg: 'O(n²)', worst: 'O(n²)', space: 'O(1)' },
    stable: true, inPlace: true,
    description: 'Duyệt từ trái sang phải, lấy từng phần tử làm khóa rồi dịch các phần tử lớn hơn khóa trong đoạn bên trái sang phải một ô để chèn khóa vào đúng chỗ, giống cách xếp bài trên tay. Rất nhanh với dữ liệu đã hoặc gần sắp xếp (O(n) khi đã sắp xếp). Bản này dịch phần tử bằng phép ghi nên không có phép hoán đổi nào.',
    pseudocode: [
      'với i từ 1 đến n − 1:',
      '  khóa ← a[i]; j ← i − 1',
      '  trong khi j ≥ 0 và a[j] > khóa:',
      '    a[j + 1] ← a[j]; j ← j − 1',
      '  nếu j + 1 ≠ i: a[j + 1] ← khóa',
      'a[0..n − 1] đã đúng vị trí'
    ],
    run: run
  });
})(window.AlgoSim);
