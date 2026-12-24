/* Bubble Sort: có cờ dừng sớm và thu hẹp biên sau mỗi lượt. */
(function (AS) {
  'use strict';

  function* run(a) {
    const n = a.length;
    for (let i = 0; i <= n - 2; i++) {
      const end = n - 1 - i;
      yield { type: 'range', line: 1, range: [0, end], msg: 'Lượt ' + (i + 1) + ': duyệt đoạn a[0..' + end + ']' };
      let swapped = false;
      for (let j = 0; j < end; j++) {
        const x = a[j];
        const y = a[j + 1];
        const head = 'So sánh a[' + j + '] = ' + x + ' và a[' + (j + 1) + '] = ' + y + ': ';
        if (x > y) {
          yield { type: 'compare', line: 4, i: j, j: j + 1, msg: head + x + ' > ' + y + ' → cần hoán đổi' };
          a[j] = y;
          a[j + 1] = x;
          swapped = true;
          yield { type: 'swap', line: 5, i: j, j: j + 1, msg: 'Hoán đổi ' + x + ' và ' + y + ': phần tử lớn hơn nổi dần về bên phải' };
        } else {
          yield { type: 'compare', line: 4, i: j, j: j + 1, msg: head + x + ' ≤ ' + y + ' → giữ nguyên' };
        }
      }
      yield { type: 'markSorted', line: 7, i: end, msg: 'Hết lượt ' + (i + 1) + ': ' + a[end] + ' đã về đúng vị trí ' + end };
      if (!swapped) {
        yield {
          type: 'markSorted', line: 9, range: [0, end - 1],
          msg: 'Lượt ' + (i + 1) + ' không có hoán đổi nào → a[0..' + (end - 1) + '] đã có thứ tự, dừng sớm'
        };
        yield { type: 'done', line: null, msg: 'Hoàn tất! Mảng đã được sắp xếp tăng dần.' };
        return;
      }
    }
    if (n >= 1) yield { type: 'markSorted', line: 10, i: 0, msg: 'Còn lại a[0] = ' + a[0] + ': đã đúng vị trí' };
    yield { type: 'done', line: null, msg: 'Hoàn tất! Mảng đã được sắp xếp tăng dần.' };
  }

  AS.register({
    id: 'bubble-sort', category: 'sorting', name: 'Bubble Sort',
    complexity: { best: 'O(n)', avg: 'O(n²)', worst: 'O(n²)', space: 'O(1)' },
    stable: true, inPlace: true,
    description: 'Duyệt mảng nhiều lượt, mỗi lần so sánh hai phần tử kề nhau và hoán đổi nếu sai thứ tự. Sau mỗi lượt, phần tử lớn nhất của đoạn chưa sắp xếp "nổi" về cuối. Nếu một lượt không có hoán đổi nào thì mảng đã sắp xếp và thuật toán dừng sớm.',
    explain: {
      idea: 'Giống một hàng người đứng lộn xộn: bạn đi dọc hàng, hễ hai người đứng cạnh nhau mà người trước cao hơn thì cho đổi chỗ. Sau mỗi lượt đi, người cao nhất còn lại “nổi” dần về cuối hàng như bọt khí nổi lên mặt nước.',
      steps: [
        'Đi từ đầu đến cuối đoạn chưa xếp, so sánh từng cặp hai phần tử kề nhau.',
        'Nếu phần tử bên trái lớn hơn bên phải thì hoán đổi hai phần tử đó.',
        'Hết một lượt, phần tử lớn nhất của đoạn đã về cuối; đoạn cần xét ngắn đi một ô.',
        'Nếu cả lượt không có hoán đổi nào thì mảng đã có thứ tự: dừng sớm.',
        'Nếu không dừng sớm, lặp lại tới khi chỉ còn a[0], phần tử này tự đúng vị trí.'
      ],
      pros: [
        'Rất dễ hiểu và dễ cài đặt, chỉ cần hai vòng lặp và phép đổi chỗ.',
        'Ổn định (hai giá trị bằng nhau giữ nguyên thứ tự ban đầu) và không cần thêm bộ nhớ.',
        'Nhờ dừng sớm, mảng đã sắp xếp chỉ cần một lượt duyệt: O(n).'
      ],
      cons: [
        'Chậm với dữ liệu lớn: trung bình và xấu nhất O(n²) phép so sánh.',
        'Tốn rất nhiều phép hoán đổi, mỗi lần phần tử chỉ dịch được một ô.',
        'Phần tử nhỏ nằm cuối mảng phải mất nhiều lượt mới về được đầu.'
      ],
      whenToUse: 'Dùng để học nhập môn về sắp xếp, hoặc kiểm tra nhanh một mảng nhỏ gần như đã có thứ tự. Với dữ liệu thật cỡ lớn nên chọn Merge, Quick hoặc Heap Sort.'
    },
    pseudocode: [
      'với i từ 0 đến n − 2:',
      '  có_đổi ← sai',
      '  với j từ 0 đến n − 2 − i:',
      '    nếu a[j] > a[j + 1]:',
      '      hoán đổi a[j] và a[j + 1]',
      '      có_đổi ← đúng',
      '  a[n − 1 − i] đã đúng vị trí',
      '  nếu không có_đổi:',
      '    a[0..n − 2 − i] đã đúng vị trí; dừng',
      'a[0] đã đúng vị trí'
    ],
    run: run
  });
})(window.AlgoSim);
