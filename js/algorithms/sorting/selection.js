/* Selection Sort: chọn phần tử nhỏ nhất của đoạn chưa sắp xếp, chỉ hoán đổi khi m ≠ i. */
(function (AS) {
  'use strict';

  function* run(a) {
    const n = a.length;
    for (let i = 0; i <= n - 2; i++) {
      yield { type: 'range', line: 1, range: [i, n - 1], msg: 'Lượt ' + (i + 1) + ': tìm phần tử nhỏ nhất trong a[' + i + '..' + (n - 1) + ']' };
      let m = i;
      for (let j = i + 1; j < n; j++) {
        const x = a[j];
        const y = a[m];
        const head = 'So sánh a[' + j + '] = ' + x + ' với nhỏ nhất hiện tại a[' + m + '] = ' + y + ': ';
        if (x < y) {
          yield { type: 'compare', line: 4, i: j, j: m, msg: head + x + ' < ' + y + ' → nhỏ nhất mới là a[' + j + ']' };
          m = j;
        } else {
          yield { type: 'compare', line: 4, i: j, j: m, msg: head + x + ' ≥ ' + y + ' → giữ nguyên' };
        }
      }
      let msg;
      if (m !== i) {
        const vi = a[i];
        const vm = a[m];
        yield { type: 'swap', line: 6, i: i, j: m, msg: 'Đưa nhỏ nhất ' + vm + ' về vị trí ' + i + ': hoán đổi a[' + i + '] = ' + vi + ' và a[' + m + '] = ' + vm };
        a[i] = vm;
        a[m] = vi;
        msg = 'Hết lượt ' + (i + 1) + ': ' + a[i] + ' là nhỏ nhất của a[' + i + '..' + (n - 1) + '] → đã đúng vị trí ' + i;
      } else {
        msg = 'Hết lượt ' + (i + 1) + ': a[' + i + '] = ' + a[i] + ' đã là nhỏ nhất, không cần hoán đổi → đã đúng vị trí ' + i;
      }
      yield { type: 'markSorted', line: 7, i: i, msg: msg };
    }
    if (n >= 1) yield { type: 'markSorted', line: 8, i: n - 1, msg: 'Còn lại a[' + (n - 1) + '] = ' + a[n - 1] + ': đã đúng vị trí' };
    yield { type: 'done', line: null, msg: 'Hoàn tất! Mảng đã được sắp xếp tăng dần.' };
  }

  AS.register({
    id: 'selection-sort', category: 'sorting', name: 'Selection Sort',
    complexity: { best: 'O(n²)', avg: 'O(n²)', worst: 'O(n²)', space: 'O(1)' },
    stable: false, inPlace: true,
    description: 'Mỗi lượt tìm phần tử nhỏ nhất trong đoạn chưa sắp xếp rồi hoán đổi nó về đầu đoạn, nên phần đã sắp xếp bên trái dài thêm một phần tử. Số phép so sánh luôn là n(n−1)/2 bất kể dữ liệu, nhưng số phép hoán đổi không quá n − 1. Không ổn định vì phép hoán đổi xa có thể đảo thứ tự hai phần tử bằng nhau.',
    explain: {
      idea: 'Giống xếp hàng theo chiều cao: mỗi lượt nhìn khắp những bạn chưa xếp, chọn bạn thấp nhất rồi mời đứng vào chỗ tiếp theo ở đầu hàng. Sau mỗi lượt, phần đã xếp bên trái dài thêm một người.',
      steps: [
        'Coi phần tử đầu tiên của đoạn chưa xếp là nhỏ nhất tạm thời.',
        'So từng phần tử phía sau với số nhỏ nhất tạm thời, gặp số nhỏ hơn thì ghi nhớ vị trí mới.',
        'Hết đoạn, hoán đổi số nhỏ nhất về đầu đoạn (bỏ qua nếu nó đã ở đầu).',
        'Đầu đoạn đã đúng vị trí; đoạn chưa xếp ngắn đi một ô, lặp lại tới cuối.'
      ],
      pros: [
        'Rất ít phép hoán đổi: tối đa n − 1 lần, hữu ích khi việc ghi dữ liệu tốn kém.',
        'Đơn giản, tại chỗ (không cần mảng phụ), mã chỉ vài dòng.'
      ],
      cons: [
        'Luôn O(n²) so sánh, kể cả khi mảng đã sắp xếp sẵn (không có dừng sớm).',
        'Không ổn định (hai giá trị bằng nhau có thể bị đảo thứ tự) do hoán đổi xa.'
      ],
      whenToUse: 'Dùng cho mảng nhỏ khi muốn hạn chế số lần ghi vào bộ nhớ, hoặc để học ý tưởng “chọn phần tử nhỏ nhất”. Không hợp với mảng lớn hay mảng gần có thứ tự.'
    },
    pseudocode: [
      'với i từ 0 đến n − 2:',
      '  m ← i',
      '  với j từ i + 1 đến n − 1:',
      '    nếu a[j] < a[m]:',
      '      m ← j',
      '  nếu m ≠ i: hoán đổi a[i] và a[m]',
      '  a[i] đã đúng vị trí',
      'a[n − 1] đã đúng vị trí'
    ],
    run: run
  });
})(window.AlgoSim);
