/* Exponential Search: nhân đôi bound để khoanh đoạn chứa x, rồi tìm nhị phân trong đoạn (không so lại ô đã so). */
(function (AS) {
  'use strict';

  // Tạo step range kèm số phần tử
  function rng(line, lo, hi, prefix, suffix) {
    return { type: 'range', line: line, range: [lo, hi], msg: prefix + 'vùng tìm kiếm còn a[' + lo + '..' + hi + '] (' + (hi - lo + 1) + ' phần tử)' + (suffix || '') };
  }

  function* run(input) {
    const a = input.array;
    const x = input.target;
    const n = a.length;
    if (n === 0) {
      yield { type: 'notFound', line: 15, msg: 'Không tìm thấy x = ' + x + ': mảng rỗng → trả về −1' };
      yield { type: 'done', line: null, msg: 'Hoàn tất! Không tìm thấy x = ' + x + ' trong mảng (kết quả −1).' };
      return;
    }
    const foundSteps = function* (line, i) {
      yield { type: 'found', line: line, i: i, msg: 'Tìm thấy x = ' + x + ' tại a[' + i + '] → trả về ' + i };
      yield { type: 'done', line: null, msg: 'Hoàn tất! Tìm thấy x = ' + x + ' tại a[' + i + '].' };
    };
    yield { type: 'range', line: 1, range: [0, n - 1], msg: 'Bắt đầu: tìm x = ' + x + ' trong a[0..' + (n - 1) + '] (' + n + ' phần tử)' };

    // Dòng 2-3: so a[0] ba chiều
    const v0 = a[0];
    const h0 = 'So sánh a[0] = ' + v0 + ' với x = ' + x + ': ';
    if (v0 === x) {
      yield { type: 'compare', line: 2, i: 0, msg: h0 + v0 + ' = ' + x + ' → tìm thấy' };
      yield* foundSteps(2, 0);
      return;
    }
    if (v0 > x) {
      yield { type: 'compare', line: 2, i: 0, msg: h0 + v0 + ' > ' + x + ' → x nhỏ hơn mọi phần tử' };
      yield { type: 'notFound', line: 3, msg: 'Không tìm thấy x = ' + x + ': a[0] = ' + v0 + ' > ' + x + ', x nhỏ hơn mọi phần tử → trả về −1' };
      yield { type: 'done', line: null, msg: 'Hoàn tất! Không tìm thấy x = ' + x + ' trong mảng (kết quả −1).' };
      return;
    }
    yield { type: 'compare', line: 2, i: 0, msg: h0 + v0 + ' < ' + x + ' → x (nếu có) nằm bên phải a[0], bắt đầu nhân đôi từ bound = 1' };

    // Dòng 4-5: nhân đôi bound
    let bound = 1;
    let stoppedByGreater = false;
    while (bound < n) {
      const v = a[bound];
      const head = 'bound = ' + bound + '. So sánh a[' + bound + '] = ' + v + ' với x = ' + x + ': ';
      if (v === x) {
        yield { type: 'compare', line: 4, i: bound, msg: head + v + ' = ' + x + ' → tìm thấy' };
        yield* foundSteps(6, bound);
        return;
      }
      if (v > x) {
        yield { type: 'compare', line: 4, i: bound, msg: head + v + ' > ' + x + ' → dừng nhân đôi' };
        stoppedByGreater = true;
        break;
      }
      yield { type: 'compare', line: 4, i: bound, msg: head + v + ' < ' + x + ' → nhân đôi bound' };
      const old = bound;
      bound = 2 * bound;
      if (old + 1 <= n - 1) {
        const tail = bound >= n ? '; bound ≥ n nên dừng nhân đôi, tìm nhị phân trong vùng này' : '';
        yield rng(5, old + 1, n - 1, 'bound = ' + bound + ': ', tail);
      }
    }

    // Dòng 7: đoạn nhị phân loại trừ hai đầu đã so
    let lo = Math.floor(bound / 2) + 1;
    let hi = Math.min(bound, n) - 1;
    if (lo <= hi && stoppedByGreater) {
      yield { type: 'range', line: 7, range: [lo, hi], msg: 'lo = ' + lo + '; hi = ' + hi + ': tìm nhị phân trong a[' + lo + '..' + hi + '] (' + (hi - lo + 1) + ' phần tử)' };
    }

    // Dòng 8-14: nhị phân như Binary
    while (lo <= hi) {
      const mid = Math.floor((lo + hi) / 2);
      const v = a[mid];
      const head = 'mid = ⌊(' + lo + ' + ' + hi + ') / 2⌋ = ' + mid + '. So sánh a[' + mid + '] = ' + v + ' với x = ' + x + ': ';
      if (v === x) {
        yield { type: 'compare', line: 10, i: mid, msg: head + v + ' = ' + x + ' → tìm thấy' };
        yield* foundSteps(10, mid);
        return;
      }
      if (v < x) {
        yield { type: 'compare', line: 10, i: mid, msg: head + v + ' < ' + x + ' → bỏ a[' + lo + '..' + mid + '], tìm bên phải' };
        lo = mid + 1;
        if (lo <= hi) yield rng(12, lo, hi, 'lo = ' + lo + ': ');
      } else {
        yield { type: 'compare', line: 10, i: mid, msg: head + v + ' > ' + x + ' → bỏ a[' + mid + '..' + hi + '], tìm bên trái' };
        hi = mid - 1;
        if (lo <= hi) yield rng(14, lo, hi, 'hi = ' + hi + ': ');
      }
    }
    yield { type: 'notFound', line: 15, msg: 'Không tìm thấy x = ' + x + ': lo = ' + lo + ' > hi = ' + hi + ', vùng tìm kiếm rỗng → trả về −1' };
    yield { type: 'done', line: null, msg: 'Hoàn tất! Không tìm thấy x = ' + x + ' trong mảng (kết quả −1).' };
  }

  AS.register({
    id: 'exponential-search', category: 'searching', name: 'Exponential Search',
    complexity: { best: 'O(1)', avg: 'O(log n)', worst: 'O(log n)', space: 'O(1)' },
    requiresSorted: true,
    description: 'Chỉ dùng được trên mảng đã sắp xếp. Xét lần lượt a[1], a[2], a[4], a[8], … (nhân đôi vị trí) cho tới khi gặp phần tử không nhỏ hơn x hoặc vượt cuối mảng, rồi tìm nhị phân trong đoạn giữa hai lần nhảy cuối. Số lần so sánh cỡ O(log i) với i là vị trí của x, nên rất nhanh khi x nằm gần đầu mảng.',
    explain: {
      idea: 'Giống tìm một số nhà trên con phố rất dài: bạn nhìn nhà thứ 1, 2, 4, 8, 16… (mỗi lần gấp đôi), thấy số nhà vượt quá thì biết nhà cần tìm nằm trong quãng vừa nhảy, rồi chia đôi quãng đó để tìm.',
      steps: [
        'So a[0] với x: bằng thì tìm thấy; lớn hơn thì x nhỏ hơn cả mảng, trả về −1.',
        'Bắt đầu bound = 1, gấp đôi bound (1, 2, 4, 8, …) chừng nào a[bound] còn nhỏ hơn x.',
        'Dừng khi a[bound] ≥ x hoặc bound vượt cuối mảng; nếu a[bound] = x thì tìm thấy luôn.',
        'Tìm nhị phân (như Binary Search) trong đoạn ⌊bound/2⌋ + 1 tới min(bound, n) − 1, bỏ hai đầu đã so.'
      ],
      pros: [
        'Rất nhanh khi x nằm gần đầu mảng: số lần so sánh cỡ O(log i), với i là vị trí của x.',
        'Dùng được cả khi không biết trước độ dài dữ liệu (danh sách rất dài, đọc dần).',
        'Xấu nhất vẫn O(log n), cùng bậc với Binary Search.'
      ],
      cons: [
        'Khi x nằm gần cuối, tốn thêm vài lần so ở pha gấp đôi nên thường chậm hơn Binary Search một chút.',
        'Cần mảng đã sắp xếp; mã dài hơn Binary Search vì có hai pha.'
      ],
      whenToUse: 'Mảng đã sắp xếp rất dài hoặc không biết trước độ dài, và x thường nằm gần đầu mảng. Nếu x có thể ở bất kỳ đâu thì dùng Binary Search là đủ.'
    },
    pseudocode: [
      'bound ← 1',
      'nếu a[0] = x: trả về 0',
      'nếu a[0] > x: trả về −1',
      'trong khi bound < n và a[bound] < x:',
      '  bound ← 2 · bound',
      'nếu bound < n và a[bound] = x: trả về bound',
      'lo ← ⌊bound / 2⌋ + 1; hi ← min(bound, n) − 1',
      'trong khi lo ≤ hi:',
      '  mid ← ⌊(lo + hi) / 2⌋',
      '  nếu a[mid] = x: trả về mid',
      '  ngược lại nếu a[mid] < x:',
      '    lo ← mid + 1',
      '  ngược lại:',
      '    hi ← mid − 1',
      'trả về −1'
    ],
    run: run
  });
})(window.AlgoSim);
