/* Shell Sort: sắp xếp chèn có khoảng cách h theo dãy Knuth (1, 4, 13, 40, 121...). */
(function (AS) {
  'use strict';

  function* run(a) {
    const n = a.length;
    // Khởi tạo h: số Knuth đầu tiên ≥ ⌊n/3⌋ (vòng lặp dừng khi h ≥ ⌊n/3⌋, vd n = 30 → h = 13)
    let h = 1;
    while (h < Math.floor(n / 3)) h = 3 * h + 1;
    while (h >= 1) {
      for (let i = h; i <= n - 1; i++) {
        const key = a[i];
        let j = i - h;
        const prefix = i === h ? 'Khoảng cách mới h = ' + h + '. ' : '';
        const body = h === 1
          ? 'h = 1: lấy khóa a[' + i + '] = ' + key + ', chèn vào đoạn a[0..' + (i - 1) + '] (sắp xếp chèn thông thường)'
          : 'h = ' + h + ': lấy khóa a[' + i + '] = ' + key + ', chèn vào dãy con các phần tử cách nhau ' + h + ' vị trí, từ a[' + (i % h) + '] đến a[' + (i - h) + ']';
        yield { type: 'range', line: 4, range: [i % h, i], msg: prefix + body };
        while (j >= 0) {
          const x = a[j];
          const head = 'So sánh a[' + j + '] = ' + x + ' với khóa ' + key + ': ';
          if (x > key) {
            yield { type: 'compare', line: 6, i: j, j: j + h, msg: head + x + ' > ' + key + ' → dịch ' + x + ' sang a[' + (j + h) + ']' };
            a[j + h] = x;
            yield { type: 'set', line: 7, i: j + h, value: x, msg: 'Dịch ' + x + ' từ a[' + j + '] sang a[' + (j + h) + '] (cách ' + h + ' vị trí)' };
            j -= h;
          } else {
            const tail = j === i - h ? ' → khóa đã đúng chỗ trong dãy con, giữ nguyên' : ' → dừng, chèn khóa vào a[' + (j + h) + ']';
            yield { type: 'compare', line: 6, i: j, j: j + h, msg: head + x + ' ≤ ' + key + tail };
            break;
          }
        }
        if (j + h !== i) {
          a[j + h] = key;
          const msg = j < 0 ? 'Đã tới đầu dãy con: đặt khóa ' + key + ' vào a[' + (j + h) + ']' : 'Đặt khóa ' + key + ' vào a[' + (j + h) + ']';
          yield { type: 'set', line: 8, i: j + h, value: key, msg: msg };
        }
      }
      h = Math.floor(h / 3);
    }
    if (n >= 1) yield { type: 'markSorted', line: 10, range: [0, n - 1], msg: 'Đã xử lý hết: a[0..' + (n - 1) + '] đã có thứ tự, mọi phần tử đã đúng vị trí' };
    yield { type: 'done', line: null, msg: 'Hoàn tất! Mảng đã được sắp xếp tăng dần.' };
  }

  AS.register({
    id: 'shell-sort', category: 'sorting', name: 'Shell Sort',
    complexity: { best: 'O(n log n)', avg: 'O(n√n)', worst: 'O(n√n)', space: 'O(1)' },
    stable: false, inPlace: true,
    description: 'Cải tiến của Insertion Sort: sắp xếp chèn các dãy con gồm những phần tử cách nhau h vị trí, với h giảm dần theo dãy Knuth (…, 121, 40, 13, 4, 1). Khoảng cách lớn giúp phần tử đi xa chỉ bằng vài bước; lượt cuối h = 1 là sắp xếp chèn thông thường trên mảng đã gần có thứ tự nên rất nhanh. Không ổn định vì các phần tử bằng nhau có thể nằm ở những dãy con khác nhau.',
    explain: {
      idea: 'Giống sắp lại tủ sách lộn xộn: trước tiên chỉnh thô những cuốn cách xa nhau để chúng về gần đúng khu vực, rồi thu hẹp khoảng cách và chỉnh dần cho tới khi xếp từng cuốn kề nhau. Lượt cuối làm rất ít việc vì mảng đã gần có thứ tự.',
      steps: [
        'Tính h: bắt đầu từ 1, nhân 3 cộng 1 (1, 4, 13, 40, …) cho tới khi h không còn nhỏ hơn ⌊n/3⌋.',
        'Sắp xếp chèn từng dãy con gồm các phần tử cách nhau đúng h vị trí.',
        'Nhờ bước nhảy h, một phần tử có thể đi xa nhiều ô chỉ trong một lần dịch.',
        'Giảm h ← ⌊h/3⌋ (…, 13, 4, 1) và lặp lại sắp xếp chèn với khoảng cách mới.',
        'Lượt cuối h = 1 là sắp xếp chèn thường trên mảng gần có thứ tự nên rất nhanh.'
      ],
      pros: [
        'Nhanh hơn hẳn Insertion Sort với mảng lớn, xấu nhất chỉ O(n√n).',
        'Tại chỗ (không cần mảng phụ), không đệ quy, mã ngắn gọn.'
      ],
      cons: [
        'Không ổn định (hai giá trị bằng nhau có thể bị đảo thứ tự) vì nằm ở các dãy con khác nhau.',
        'Tốc độ phụ thuộc dãy khoảng cách và khó phân tích chính xác.'
      ],
      whenToUse: 'Dùng khi cần một thuật toán tại chỗ, đơn giản mà nhanh hơn nhiều so với O(n²) cho mảng cỡ vừa, ví dụ trên thiết bị ít bộ nhớ, không muốn dùng đệ quy.'
    },
    pseudocode: [
      'h ← 1',
      'trong khi h < ⌊n / 3⌋: h ← 3h + 1',
      'trong khi h ≥ 1:',
      '  với i từ h đến n − 1:',
      '    khóa ← a[i]; j ← i − h',
      '    trong khi j ≥ 0 và a[j] > khóa:',
      '      a[j + h] ← a[j]; j ← j − h',
      '    nếu j + h ≠ i: a[j + h] ← khóa',
      '  h ← ⌊h / 3⌋',
      'a[0..n − 1] đã đúng vị trí'
    ],
    run: run
  });
})(window.AlgoSim);
