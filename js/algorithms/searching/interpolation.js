/* Interpolation Search: bản lặp, đoạn đóng [lo, hi]; kiểm tra hai cận bằng compare ba chiều, ô đã so được ghi nhớ, không so lại. */
(function (AS) {
  'use strict';

  const END_NF = function (x) { return 'Hoàn tất! Không tìm thấy x = ' + x + ' trong mảng (kết quả −1).'; };

  function* run(input) {
    const a = input.array;
    const x = input.target;
    const n = a.length;
    let lo = 0;
    let hi = n - 1;
    const known = {}; // chỉ số -> dấu của a[i] − x, với ô đã được compare
    if (n >= 1) {
      yield { type: 'range', line: 1, range: [0, n - 1], msg: 'Bắt đầu: tìm x = ' + x + ' trong a[0..' + (n - 1) + '] (' + n + ' phần tử)' };
    }
    const found = function (line, i) {
      return [
        { type: 'found', line: line, i: i, msg: 'Tìm thấy x = ' + x + ' tại a[' + i + '] → trả về ' + i },
        { type: 'done', line: null, msg: 'Hoàn tất! Tìm thấy x = ' + x + ' tại a[' + i + '].' }
      ];
    };
    const stop = function (line, why) {
      return [
        { type: 'notFound', line: line, msg: 'Không tìm thấy x = ' + x + ': ' + why + ' → trả về −1' },
        { type: 'done', line: null, msg: END_NF(x) }
      ];
    };
    while (lo <= hi) {
      const vLo = a[lo];
      // Dòng 3: cận trái
      if (known[lo] === undefined) {
        const h = 'Cận trái: so sánh a[' + lo + '] = ' + vLo + ' với x = ' + x + ': ';
        known[lo] = Math.sign(vLo - x);
        if (vLo === x) {
          yield { type: 'compare', line: 3, i: lo, msg: h + vLo + ' = ' + x + ' → tìm thấy' };
          yield* found(3, lo);
          return;
        }
        yield { type: 'compare', line: 3, i: lo, msg: vLo > x ? h + vLo + ' > ' + x + ' → x nhỏ hơn mọi phần tử trong vùng' : h + vLo + ' < ' + x + ' → x (nếu có) nằm bên phải a[' + lo + ']' };
      }
      // Dòng 4
      if (vLo > x) {
        yield* stop(4, 'a[' + lo + '] = ' + vLo + ' > ' + x + ', x nhỏ hơn mọi phần tử của a[' + lo + '..' + hi + ']');
        return;
      }
      const vHi = a[hi];
      // Dòng 5: cận phải (chỉ so khi chưa biết)
      if (known[hi] === undefined) {
        const h = 'Cận phải: so sánh a[' + hi + '] = ' + vHi + ' với x = ' + x + ': ';
        known[hi] = Math.sign(vHi - x);
        if (vHi === x) {
          yield { type: 'compare', line: 5, i: hi, msg: h + vHi + ' = ' + x + ' → tìm thấy' };
          yield* found(5, hi);
          return;
        }
        yield { type: 'compare', line: 5, i: hi, msg: vHi < x ? h + vHi + ' < ' + x + ' → x lớn hơn mọi phần tử trong vùng' : h + vHi + ' > ' + x + ' → x (nếu có) nằm giữa a[' + lo + '] và a[' + hi + '], nội suy vị trí' };
      }
      // Dòng 6
      if (vHi < x) {
        yield* stop(6, 'a[' + hi + '] = ' + vHi + ' < ' + x + ', x lớn hơn mọi phần tử của a[' + lo + '..' + hi + ']');
        return;
      }
      // Dòng 7: nội suy, luôn có a[lo] < x < a[hi] nên mẫu > 0
      const pos = lo + Math.floor((x - vLo) * (hi - lo) / (vHi - vLo));
      const H = 'pos = ' + lo + ' + ⌊(' + x + ' − ' + vLo + ') · (' + hi + ' − ' + lo + ') / (' + vHi + ' − ' + vLo + ')⌋ = ' + pos + '. ';
      if (pos === lo) {
        lo = pos + 1;
        yield { type: 'range', line: 11, range: [lo, hi], msg: H + 'Đã biết a[' + pos + '] = ' + vLo + ' < ' + x + ' (cận trái) → lo = ' + lo + ': vùng tìm kiếm còn a[' + lo + '..' + hi + '] (' + (hi - lo + 1) + ' phần tử)' };
        continue;
      }
      const v = a[pos];
      known[pos] = Math.sign(v - x);
      const head = H + 'So sánh a[' + pos + '] = ' + v + ' với x = ' + x + ': ';
      if (v === x) {
        yield { type: 'compare', line: 8, i: pos, msg: head + v + ' = ' + x + ' → tìm thấy' };
        yield* found(9, pos);
        return;
      }
      if (v < x) {
        yield { type: 'compare', line: 8, i: pos, msg: head + v + ' < ' + x + ' → bỏ a[' + lo + '..' + pos + '], tìm bên phải' };
        lo = pos + 1;
        yield { type: 'range', line: 11, range: [lo, hi], msg: 'lo = ' + lo + ': vùng tìm kiếm còn a[' + lo + '..' + hi + '] (' + (hi - lo + 1) + ' phần tử)' };
      } else {
        yield { type: 'compare', line: 8, i: pos, msg: head + v + ' > ' + x + ' → bỏ a[' + pos + '..' + hi + '], tìm bên trái' };
        hi = pos - 1;
        yield { type: 'range', line: 13, range: [lo, hi], msg: 'hi = ' + hi + ': vùng tìm kiếm còn a[' + lo + '..' + hi + '] (' + (hi - lo + 1) + ' phần tử)' };
      }
    }
    yield* stop(14, 'mảng rỗng');
  }

  AS.register({
    id: 'interpolation-search', category: 'searching', name: 'Interpolation Search',
    complexity: { best: 'O(1)', avg: 'O(log log n)', worst: 'O(n)', space: 'O(1)' },
    requiresSorted: true,
    description: 'Chỉ dùng được trên mảng đã sắp xếp. Thay vì luôn xét phần tử giữa, thuật toán đoán vị trí của x theo tỉ lệ giữa giá trị hai đầu vùng, giống như mở từ điển ở gần đúng trang cần tìm. Dữ liệu tăng đều thì thường chỉ cần vài lần đoán (trung bình O(log log n)); dữ liệu lệch có thể phải dò gần như từng phần tử (O(n)).',
    explain: {
      idea: 'Giống tìm nhà số 90 trên con phố đánh số từ 1 đến 100: bạn đi thẳng về gần cuối phố chứ không dừng ở giữa. Thuật toán đoán vị trí của x theo tỉ lệ khoảng cách giá trị giữa hai đầu vùng.',
      steps: [
        'Vùng tìm kiếm ban đầu là cả mảng: lo = 0, hi = n − 1.',
        'Kiểm tra hai đầu: a[lo] > x hoặc a[hi] < x thì x nằm ngoài vùng, trả về −1; bằng x thì tìm thấy.',
        'Đoán vị trí: pos = lo + ⌊(x − a[lo]) · (hi − lo) / (a[hi] − a[lo])⌋, tức x càng gần a[hi] thì pos càng gần hi.',
        'So a[pos] với x như Binary Search: bằng thì dừng, nhỏ hơn thì lo = pos + 1, lớn hơn thì hi = pos − 1.',
        'Ô nào đã so thì được ghi nhớ, không so lại lần hai.'
      ],
      pros: [
        'Dữ liệu tăng đều (như 10, 20, 30, …) thường chỉ cần vài lần đoán: trung bình O(log log n), nhanh hơn Binary.',
        'Không tốn thêm bộ nhớ (O(1)).'
      ],
      cons: [
        'Dữ liệu lệch (ví dụ nhiều số nhỏ, vài số rất lớn) khiến đoán sai liên tục, xấu nhất dò gần từng ô (O(n)).',
        'Mỗi lần đoán cần phép nhân, chia nên tốn công hơn một lần lấy ô giữa.',
        'Chỉ dùng được khi khóa là số (để tính tỉ lệ) và mảng đã sắp xếp.'
      ],
      whenToUse: 'Mảng số đã sắp xếp, lớn và phân bố khá đều, như mã số nhân viên cấp liên tiếp hay dữ liệu đo theo thời gian. Phân bố lệch thì Binary Search an toàn hơn.'
    },
    pseudocode: [
      'lo ← 0; hi ← n − 1',
      'trong khi lo ≤ hi:',
      '  nếu a[lo] = x: trả về lo',
      '  nếu a[lo] > x: trả về −1',
      '  nếu a[hi] = x: trả về hi',
      '  nếu a[hi] < x: trả về −1',
      '  pos ← lo + ⌊(x − a[lo]) · (hi − lo) / (a[hi] − a[lo])⌋',
      '  nếu a[pos] = x:',
      '    trả về pos',
      '  ngược lại nếu a[pos] < x:',
      '    lo ← pos + 1',
      '  ngược lại:',
      '    hi ← pos − 1',
      'trả về −1'
    ],
    run: run
  });
})(window.AlgoSim);
