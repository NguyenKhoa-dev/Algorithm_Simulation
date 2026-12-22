/* Cocktail Shaker Sort: Bubble Sort hai chiều, dừng sớm theo từng lượt, thu hẹp mỗi biên 1 ô. */
(function (AS) {
  'use strict';

  // Một lần so sánh a[j], a[j+1]; hoán đổi nếu sai thứ tự. Trả về true nếu có hoán đổi.
  function* pass(a, j, line, swapMsg) {
    const x = a[j];
    const y = a[j + 1];
    const head = 'So sánh a[' + j + '] = ' + x + ' và a[' + (j + 1) + '] = ' + y + ': ';
    if (x > y) {
      yield { type: 'compare', line: line, i: j, j: j + 1, msg: head + x + ' > ' + y + ' → cần hoán đổi' };
      a[j] = y;
      a[j + 1] = x;
      yield { type: 'swap', line: line + 1, i: j, j: j + 1, msg: 'Hoán đổi ' + x + ' và ' + y + ': ' + swapMsg };
      return true;
    }
    yield { type: 'compare', line: line, i: j, j: j + 1, msg: head + x + ' ≤ ' + y + ' → giữ nguyên' };
    return false;
  }

  function* run(a) {
    const n = a.length;
    let lo = 0;
    let hi = n - 1;
    let k = 0;
    let reason = 'c';
    while (lo < hi) {
      k++;
      // Lượt đi (trái → phải)
      let swapped = false;
      yield { type: 'range', line: 4, range: [lo, hi], msg: 'Vòng ' + k + ', lượt đi: duyệt a[' + lo + '..' + hi + '] từ trái sang phải' };
      for (let j = lo; j < hi; j++) {
        if (yield* pass(a, j, 5, 'phần tử lớn hơn nổi dần về bên phải')) swapped = true;
      }
      yield { type: 'markSorted', line: 7, i: hi, msg: 'Hết lượt đi vòng ' + k + ': ' + a[hi] + ' đã về đúng vị trí ' + hi };
      hi--;
      if (!swapped) { reason = 'a'; break; }
      if (lo === hi) { reason = 'c'; break; }
      // Lượt về (phải → trái)
      swapped = false;
      yield { type: 'range', line: 10, range: [lo, hi], msg: 'Vòng ' + k + ', lượt về: duyệt a[' + lo + '..' + hi + '] từ phải sang trái' };
      for (let j = hi - 1; j >= lo; j--) {
        if (yield* pass(a, j, 11, 'phần tử nhỏ hơn chìm dần về bên trái')) swapped = true;
      }
      yield { type: 'markSorted', line: 13, i: lo, msg: 'Hết lượt về vòng ' + k + ': ' + a[lo] + ' đã về đúng vị trí ' + lo };
      lo++;
      if (!swapped) { reason = 'b'; break; }
    }
    if (lo <= hi) {
      let msg;
      if (reason === 'a') msg = 'Lượt đi vòng ' + k + ' không có hoán đổi nào → a[' + lo + '..' + hi + '] đã có thứ tự, dừng sớm';
      else if (reason === 'b') msg = 'Lượt về vòng ' + k + ' không có hoán đổi nào → a[' + lo + '..' + hi + '] đã có thứ tự, dừng sớm';
      else msg = 'Chỉ còn a[' + lo + '] = ' + a[lo] + ': đã đúng vị trí';
      yield { type: 'markSorted', line: 15, range: [lo, hi], msg: msg };
    }
    yield { type: 'done', line: null, msg: 'Hoàn tất! Mảng đã được sắp xếp tăng dần.' };
  }

  AS.register({
    id: 'cocktail-sort', category: 'sorting', name: 'Cocktail Shaker Sort',
    complexity: { best: 'O(n)', avg: 'O(n²)', worst: 'O(n²)', space: 'O(1)' },
    stable: true, inPlace: true,
    description: 'Biến thể hai chiều của Bubble Sort: mỗi vòng gồm một lượt đi từ trái sang phải đẩy phần tử lớn nhất về cuối, rồi một lượt về từ phải sang trái kéo phần tử nhỏ nhất về đầu; hai biên thu hẹp dần. Nhờ lượt về, phần tử nhỏ nằm gần cuối mảng được đưa về đầu nhanh hơn Bubble Sort. Thuật toán dừng sớm khi một lượt không có hoán đổi nào.',
    pseudocode: [
      'lo ← 0; hi ← n − 1',
      'trong khi lo < hi:',
      '  có_đổi ← sai',
      '  với j từ lo đến hi − 1:   (lượt đi →)',
      '    nếu a[j] > a[j + 1]:',
      '      hoán đổi a[j] và a[j + 1]; có_đổi ← đúng',
      '  a[hi] đã đúng vị trí; hi ← hi − 1',
      '  nếu không có_đổi hoặc lo = hi: thoát lặp',
      '  có_đổi ← sai',
      '  với j từ hi − 1 xuống lo:   (lượt về ←)',
      '    nếu a[j] > a[j + 1]:',
      '      hoán đổi a[j] và a[j + 1]; có_đổi ← đúng',
      '  a[lo] đã đúng vị trí; lo ← lo + 1',
      '  nếu không có_đổi: thoát lặp',
      'a[lo..hi] đã đúng vị trí'
    ],
    run: run
  });
})(window.AlgoSim);
