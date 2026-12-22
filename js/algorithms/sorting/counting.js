/* Counting Sort (bản ổn định): mảng đếm C và mảng tạm B là biến cục bộ, không hiển thị; không so sánh phần tử. */
(function (AS) {
  'use strict';

  function* run(a) {
    const n = a.length;
    if (n === 1) {
      yield { type: 'markSorted', line: 2, i: 0, msg: 'Mảng chỉ có 1 phần tử: a[0] = ' + a[0] + ' đã đúng vị trí' };
    } else if (n >= 2) {
      // Pha 1: tìm max (chỉ đọc)
      let k = a[0];
      for (let i = 0; i < n; i++) {
        if (a[i] > k) k = a[i];
        let msg = 'Tìm max: đọc a[' + i + '] = ' + a[i] + ', max hiện tại = ' + k;
        if (i === n - 1) msg += ' → k = ' + k + ', tạo mảng đếm C[0..' + k + '] toàn 0';
        yield { type: 'read', line: 3, i: i, msg: msg };
      }
      const C = [];
      for (let v = 0; v <= k; v++) C.push(0);
      // Pha 2: đếm
      for (let i = 0; i < n; i++) {
        C[a[i]]++;
        yield { type: 'read', line: 5, i: i, msg: 'Đếm: đọc a[' + i + '] = ' + a[i] + ' → C[' + a[i] + '] = ' + C[a[i]] };
      }
      // Pha 3: cộng dồn
      for (let v = 1; v <= k; v++) C[v] += C[v - 1];
      yield { type: 'range', line: 6, range: [0, n - 1], msg: 'Cộng dồn mảng đếm C[0..' + k + ']: giờ C[v] là số phần tử ≤ v, cho biết giá trị v kết thúc ở đâu trong mảng kết quả (C[' + k + '] = ' + n + ')' };
      // Pha 4: duyệt phải sang trái, đặt vào B
      const B = [];
      for (let i = n - 1; i >= 0; i--) {
        const x = a[i];
        C[x]--;
        B[C[x]] = x;
        yield { type: 'read', line: 10, i: i, msg: 'Đọc a[' + i + '] = ' + x + ': giảm C[' + x + '] còn ' + C[x] + ' → đặt ' + x + ' vào B[' + C[x] + '] (mảng tạm)' };
      }
      // Pha 5: chép B về a, bỏ ghi trùng
      for (let i = 0; i < n; i++) {
        if (a[i] !== B[i]) {
          yield { type: 'set', line: 12, i: i, value: B[i], msg: 'Chép B[' + i + '] = ' + B[i] + ' (mảng tạm) vào a[' + i + ']' };
          a[i] = B[i];
          yield { type: 'markSorted', line: 13, i: i, msg: 'a[' + i + '] = ' + B[i] + ' đã đúng vị trí' };
        } else {
          yield { type: 'markSorted', line: 13, i: i, msg: 'a[' + i + '] đã là ' + B[i] + ' (bằng B[' + i + ']) nên giữ nguyên; ' + B[i] + ' đã đúng vị trí' };
        }
      }
    }
    yield { type: 'done', line: null, msg: 'Hoàn tất! Mảng đã được sắp xếp tăng dần.' };
  }

  AS.register({
    id: 'counting-sort', category: 'sorting', name: 'Counting Sort',
    complexity: { best: 'O(n + k)', avg: 'O(n + k)', worst: 'O(n + k)', space: 'O(n + k)' },
    stable: true, inPlace: false,
    description: 'Không so sánh phần tử nào: đếm số lần xuất hiện của mỗi giá trị vào mảng đếm C, cộng dồn để biết vị trí cuối của từng giá trị, rồi duyệt mảng từ phải sang trái đặt mỗi phần tử vào đúng chỗ trong mảng tạm B và chép B về mảng chính. Mảng C và B không hiển thị; bạn sẽ thấy các lượt đọc rồi các lượt ghi. Chạy O(n + k) với k là giá trị lớn nhất, ổn định, đổi lại cần thêm bộ nhớ O(n + k).',
    pseudocode: [
      'countingSort(a):',
      '  nếu n ≤ 1: a đã đúng vị trí; trả về',
      '  k ← max(a[0..n − 1])',
      '  C ← mảng k + 1 số 0',
      '  với i từ 0 đến n − 1: C[a[i]] ← C[a[i]] + 1',
      '  với v từ 1 đến k: C[v] ← C[v] + C[v − 1]',
      '  B ← mảng tạm n ô',
      '  với i từ n − 1 về 0:',
      '    C[a[i]] ← C[a[i]] − 1',
      '    B[C[a[i]]] ← a[i]',
      '  với i từ 0 đến n − 1:',
      '    nếu a[i] ≠ B[i]: a[i] ← B[i]',
      '    a[i] đã đúng vị trí'
    ],
    run: run
  });
})(window.AlgoSim);
