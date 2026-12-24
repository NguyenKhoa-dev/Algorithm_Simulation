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
    explain: {
      idea: 'Giống cách bạn xếp bài khi bốc từng lá: tay trái giữ các lá đã xếp, mỗi lá mới bốc lên được so với các lá trên tay từ phải sang trái rồi chèn vào đúng khe. Các lá lớn hơn chỉ cần nhích sang phải nhường chỗ.',
      steps: [
        'Lấy phần tử tiếp theo làm khóa (giá trị đang cần chèn) và cất tạm ra ngoài.',
        'So khóa với các phần tử bên trái, đi dần từ phải sang trái.',
        'Phần tử nào lớn hơn khóa thì dịch sang phải một ô để chừa chỗ trống.',
        'Gặp phần tử nhỏ hơn hoặc bằng khóa (hoặc tới đầu mảng) thì đặt khóa vào ô trống.',
        'Đoạn bên trái luôn có thứ tự và dài thêm một ô sau mỗi lượt.'
      ],
      pros: [
        'Rất nhanh với mảng đã hoặc gần có thứ tự: tốt nhất chỉ O(n).',
        'Ổn định (giữ thứ tự các giá trị bằng nhau), tại chỗ, xử lý được dữ liệu đến dần từng phần tử.',
        'Với mảng nhỏ thường nhanh hơn cả các thuật toán O(n log n).'
      ],
      cons: [
        'Trung bình và xấu nhất O(n²); mảng đảo ngược phải dịch rất nhiều lần.',
        'Mỗi phần tử chỉ dịch được một ô mỗi bước nên số xa chỗ phải đi rất lâu.'
      ],
      whenToUse: 'Dùng cho mảng nhỏ (vài chục phần tử) hoặc dữ liệu gần như đã sắp xếp, ví dụ thêm vài phần tử mới vào danh sách đã có thứ tự. Nhiều thuật toán lai (ghép nhiều cách) dùng nó cho đoạn nhỏ.'
    },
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
