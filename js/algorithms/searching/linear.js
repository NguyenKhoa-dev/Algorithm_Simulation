/* Linear Search: duyệt lần lượt từng ô, so sánh với x; bản cổ điển (không dừng sớm theo thứ tự). */
(function (AS) {
  'use strict';

  function* run(input) {
    const a = input.array;
    const x = input.target;
    const n = a.length;
    if (n >= 1) {
      yield { type: 'range', line: 1, range: [0, n - 1], msg: 'Bắt đầu: tìm x = ' + x + ' trong a[0..' + (n - 1) + '] (' + n + ' phần tử)' };
    }
    for (let i = 0; i < n; i++) {
      const v = a[i];
      const head = 'So sánh a[' + i + '] = ' + v + ' với x = ' + x + ': ';
      if (v === x) {
        yield { type: 'compare', line: 2, i: i, msg: head + v + ' = ' + x + ' → tìm thấy' };
        yield { type: 'found', line: 3, i: i, msg: 'Tìm thấy x = ' + x + ' tại a[' + i + '] → trả về ' + i };
        yield { type: 'done', line: null, msg: 'Hoàn tất! Tìm thấy x = ' + x + ' tại a[' + i + '].' };
        return;
      }
      const tail = i < n - 1 ? 'xét phần tử kế tiếp' : 'đã xét hết mảng';
      yield { type: 'compare', line: 2, i: i, msg: head + v + ' ≠ ' + x + ' → ' + tail };
    }
    const why = n === 0 ? 'mảng rỗng' : 'đã xét hết ' + n + ' phần tử';
    yield { type: 'notFound', line: 4, msg: 'Không tìm thấy x = ' + x + ': ' + why + ' → trả về −1' };
    yield { type: 'done', line: null, msg: 'Hoàn tất! Không tìm thấy x = ' + x + ' trong mảng (kết quả −1).' };
  }

  AS.register({
    id: 'linear-search', category: 'searching', name: 'Linear Search',
    complexity: { best: 'O(1)', avg: 'O(n)', worst: 'O(n)', space: 'O(1)' },
    requiresSorted: false,
    description: 'Duyệt lần lượt từng phần tử từ đầu mảng và so sánh với x cho tới khi gặp phần tử bằng x hoặc đi hết mảng. Không cần mảng đã sắp xếp: ở đây mảng tình cờ đã sắp nhưng thuật toán không tận dụng điều đó. Nếu x xuất hiện nhiều lần, trả về vị trí đầu tiên.',
    pseudocode: [
      'với i từ 0 đến n − 1:',
      '  nếu a[i] = x:',
      '    trả về i',
      'trả về −1'
    ],
    run: run
  });
})(window.AlgoSim);
