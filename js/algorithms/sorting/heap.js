/* Heap Sort: max-heap xây kiểu Floyd, vun đống (sift-down) bằng vòng lặp, rút gốc về cuối vùng heap. */
(function (AS) {
  'use strict';

  // Vun đống nút k trong vùng a[0..last].
  function* siftDown(a, k, last) {
    while (2 * k + 1 <= last) {
      let c = 2 * k + 1;
      if (c + 1 <= last) {
        const x = a[c + 1];
        const y = a[c];
        const head = 'So sánh hai con a[' + (c + 1) + '] = ' + x + ' và a[' + c + '] = ' + y + ': ';
        if (x > y) {
          yield { type: 'compare', line: 11, i: c + 1, j: c, msg: head + x + ' > ' + y + ' → con lớn hơn là a[' + (c + 1) + ']' };
          c = c + 1;
        } else {
          yield { type: 'compare', line: 11, i: c + 1, j: c, msg: head + x + ' ≤ ' + y + ' → con lớn hơn là a[' + c + ']' };
        }
      }
      const x = a[c];
      const y = a[k];
      const head = 'So sánh con lớn a[' + c + '] = ' + x + ' với cha a[' + k + '] = ' + y + ': ';
      if (x <= y) {
        yield { type: 'compare', line: 12, i: c, j: k, msg: head + x + ' ≤ ' + y + ' → heap đúng tại a[' + k + '], dừng' };
        return;
      }
      yield { type: 'compare', line: 12, i: c, j: k, msg: head + x + ' > ' + y + ' → cần hoán đổi' };
      yield { type: 'swap', line: 13, i: k, j: c, msg: 'Hoán đổi cha a[' + k + '] = ' + y + ' và con a[' + c + '] = ' + x + ': đẩy ' + y + ' xuống' };
      a[k] = x;
      a[c] = y;
      k = c;
    }
  }

  function* run(a) {
    const n = a.length;
    if (n >= 2) {
      yield { type: 'range', line: 1, range: [0, n - 1], msg: 'Giai đoạn 1: xây max-heap trên a[0..' + (n - 1) + ']' };
      for (let i = Math.floor(n / 2) - 1; i >= 0; i--) yield* siftDown(a, i, n - 1);
    }
    for (let end = n - 1; end >= 1; end--) {
      const x = a[0];
      const y = a[end];
      yield { type: 'swap', line: 4, i: 0, j: end, msg: 'Đưa lớn nhất a[0] = ' + x + ' về cuối vùng heap: hoán đổi với a[' + end + '] = ' + y };
      a[0] = y;
      a[end] = x;
      yield { type: 'markSorted', line: 5, i: end, msg: x + ' đã về đúng vị trí ' + end };
      yield { type: 'range', line: 6, range: [0, end - 1], msg: 'Vùng heap thu hẹp còn a[0..' + (end - 1) + ']: vun đống lại từ gốc' };
      yield* siftDown(a, 0, end - 1);
    }
    if (n >= 1) yield { type: 'markSorted', line: 7, i: 0, msg: 'Còn lại a[0] = ' + a[0] + ': đã đúng vị trí 0' };
    yield { type: 'done', line: null, msg: 'Hoàn tất! Mảng đã được sắp xếp tăng dần.' };
  }

  AS.register({
    id: 'heap-sort', category: 'sorting', name: 'Heap Sort',
    complexity: { best: 'O(n log n)', avg: 'O(n log n)', worst: 'O(n log n)', space: 'O(1)' },
    stable: false, inPlace: true,
    description: 'Sắp lại mảng thành max-heap (cây nhị phân trong mảng, mỗi cha lớn hơn hoặc bằng các con) để phần tử lớn nhất nằm ở gốc a[0]. Sau đó lặp lại: hoán đổi gốc với phần tử cuối vùng heap, phần tử này đã đúng vị trí, rồi vun đống lại phần còn lại. Luôn O(n log n), tại chỗ, nhưng không ổn định vì các phép hoán đổi xa.',
    explain: {
      idea: 'Giống một giải đấu loại: mỗi nhóm nhỏ chọn ra người mạnh nhất đứng trên, và người mạnh nhất cả giải đứng ở đỉnh. Lấy nhà vô địch ra xếp cuối hàng, cho người khác lên đỉnh rồi đấu lại để tìm vô địch mới, cứ thế tới hết.',
      steps: [
        'Coi mảng là cây nhị phân: con của a[k] là a[2k + 1] và a[2k + 2].',
        'Xây max-heap (cây mà cha luôn ≥ con) từ dưới lên: vun đống từ nút ⌊n/2⌋ − 1 lùi về gốc.',
        'Vun đống: so cha với con lớn hơn, nếu con lớn hơn thì đổi chỗ và đi tiếp xuống dưới.',
        'Đổi gốc a[0] (số lớn nhất) với ô cuối vùng heap; ô cuối đã đúng vị trí.',
        'Thu vùng heap lại một ô, vun đống lại từ gốc và lặp tới khi còn a[0].'
      ],
      pros: [
        'Luôn O(n log n) kể cả trường hợp xấu nhất, không phụ thuộc pivot như Quick Sort.',
        'Tại chỗ, chỉ cần O(1) bộ nhớ thêm, không đệ quy.'
      ],
      cons: [
        'Không ổn định (hai giá trị bằng nhau có thể bị đảo thứ tự) vì hoán đổi xa.',
        'Trong thực tế thường chậm hơn Quick Sort do nhảy lung tung trong mảng.',
        'Mảng đã sắp xếp vẫn tốn trọn O(n log n), không được lợi gì.'
      ],
      whenToUse: 'Dùng khi cần đảm bảo O(n log n) mà không được tốn thêm bộ nhớ. Ý tưởng heap cũng là nền tảng của hàng đợi ưu tiên, ví dụ luôn lấy việc gấp nhất ra trước.'
    },
    pseudocode: [
      'với i từ ⌊n/2⌋ − 1 lùi về 0:',
      '  vun đống(i, n − 1)',
      'với end từ n − 1 lùi về 1:',
      '  hoán đổi a[0] và a[end]',
      '  a[end] đã đúng vị trí',
      '  vun đống(0, end − 1)',
      'a[0] đã đúng vị trí',
      'vun đống(k, last):',
      '  trong khi 2k + 1 ≤ last:',
      '    c ← 2k + 1',
      '    nếu c + 1 ≤ last và a[c + 1] > a[c]: c ← c + 1',
      '    nếu a[c] ≤ a[k]: dừng',
      '    hoán đổi a[k] và a[c]',
      '    k ← c'
    ],
    run: run
  });
})(window.AlgoSim);
