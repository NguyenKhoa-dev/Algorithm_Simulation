/* Radix Sort (LSD, cơ số 10): 10 nhóm là mảng phụ không hiển thị; không so sánh phần tử, ghi ngược bằng set. */
(function (AS) {
  'use strict';

  const DIGIT_NAMES = { 1: 'đơn vị', 10: 'chục', 100: 'trăm' };

  function* run(a) {
    const n = a.length;
    if (n >= 2) {
      // Tìm max (chỉ đọc)
      let max = a[0];
      let d = 1;
      for (let i = 0; i < n; i++) {
        if (a[i] > max) max = a[i];
        let msg = 'Tìm max: đọc a[' + i + '] = ' + a[i] + ', max hiện tại = ' + max;
        if (i === n - 1) {
          d = String(max).length;
          msg += ' → max = ' + max + ' có ' + d + ' chữ số, cần ' + d + ' lượt';
        }
        yield { type: 'read', line: 2, i: i, msg: msg };
      }
      let exp = 1;
      for (let pass = 1; pass <= d; pass++) {
        const name = DIGIT_NAMES[exp];
        const head = pass === 1 ? 'Lượt 1/' + d + ' (max = ' + max + ' có ' + d + ' chữ số)' : 'Lượt ' + pass + '/' + d;
        yield { type: 'range', line: 4, range: [0, n - 1], msg: head + ': xét chữ số hàng ' + name + ' (exp = ' + exp + ')' };
        const buckets = [];
        for (let c = 0; c < 10; c++) buckets.push([]);
        for (let i = 0; i < n; i++) {
          const c = Math.floor(a[i] / exp) % 10;
          yield { type: 'read', line: 7, i: i, msg: 'Phân nhóm: đọc a[' + i + '] = ' + a[i] + ', chữ số hàng ' + name + ' = ' + c + ' → nhóm ' + c };
          buckets[c].push(a[i]);
        }
        let k = 0;
        for (let c = 0; c < 10; c++) {
          for (let t = 0; t < buckets[c].length; t++) {
            const v = buckets[c][t];
            if (a[k] !== v) {
              yield { type: 'set', line: 12, i: k, value: v, msg: 'Chép ' + v + ' từ nhóm ' + c + ' (mảng phụ) vào a[' + k + ']' };
              a[k] = v;
            }
            k++;
          }
        }
        exp *= 10;
      }
    }
    if (n >= 1) yield { type: 'markSorted', line: 15, range: [0, n - 1], msg: 'Đã xong lượt cuối: a[0..' + (n - 1) + '] đã có thứ tự, mọi phần tử đã đúng vị trí' };
    yield { type: 'done', line: null, msg: 'Hoàn tất! Mảng đã được sắp xếp tăng dần.' };
  }

  AS.register({
    id: 'radix-sort', category: 'sorting', name: 'Radix Sort',
    complexity: { best: 'O(d·(n + k))', avg: 'O(d·(n + k))', worst: 'O(d·(n + k))', space: 'O(n + k)' },
    stable: true, inPlace: false,
    description: 'Sắp xếp không so sánh: lần lượt xét từng chữ số từ hàng đơn vị lên hàng cao nhất, chia các số vào 10 nhóm 0–9 theo chữ số đó (giữ thứ tự xuất hiện) rồi ghi lại mảng theo thứ tự nhóm. Bản này dùng cơ số 10, kiểu LSD; các nhóm là mảng phụ không hiển thị. Ký hiệu: d là số chữ số của phần tử lớn nhất (bằng số lượt), k = 10 là cơ số (số nhóm; khác Counting Sort, nơi k là giá trị lớn nhất). Mỗi lượt O(n + k) nên tổng O(d·(n + k)); ổn định nhưng cần thêm bộ nhớ O(n + k) cho các nhóm.',
    explain: {
      idea: 'Giống bưu điện chia thư theo mã bưu chính: đầu tiên chia vào 10 ngăn theo chữ số cuối, gom lại theo thứ tự ngăn, rồi chia tiếp theo chữ số hàng chục, hàng trăm. Sau lượt chữ số cao nhất, mọi số đã đúng thứ tự.',
      steps: [
        'Đọc cả mảng tìm số lớn nhất; số lượt d bằng số chữ số của nó (ví dụ max = 950 thì d = 3).',
        'Xét chữ số hàng đơn vị: đọc từng số từ trái sang phải, bỏ vào nhóm 0–9 theo chữ số đó (cơ số k = 10 nên có 10 nhóm).',
        'Gom lại mảng theo thứ tự nhóm 0 đến 9, trong mỗi nhóm giữ nguyên thứ tự đã bỏ vào.',
        'Lặp lại với hàng chục, hàng trăm; nhờ giữ thứ tự trong nhóm, kết quả lượt trước không bị phá.',
        'Xong lượt hàng cao nhất thì mảng đã có thứ tự.'
      ],
      pros: [
        'Không so sánh phần tử nào; chạy O(d·(n + k)), với d nhỏ thì gần như tuyến tính (tỉ lệ với n).',
        'Ổn định (hai giá trị bằng nhau giữ nguyên thứ tự ban đầu).',
        'Không cần mảng đếm khổng lồ như Counting Sort khi giá trị lớn, chỉ 10 nhóm.'
      ],
      cons: [
        'Cần thêm bộ nhớ O(n + k) cho k = 10 nhóm chứa đủ n phần tử.',
        'Chỉ hợp với dữ liệu chia được thành chữ số như số nguyên không âm hay chuỗi cùng độ dài.',
        'Chỉ một số có nhiều chữ số cũng làm mọi phần tử phải đi thêm lượt.'
      ],
      whenToUse: 'Dùng khi sắp nhiều số nguyên không âm có ít chữ số, ví dụ mã sinh viên, số điện thoại, mã bưu chính, nhất là khi giá trị quá rộng để dùng Counting Sort.'
    },
    pseudocode: [
      'radixSort(a):',
      '  max ← max(a[0..n − 1]) (bỏ qua nếu n ≤ 1)',
      '  d ← số chữ số của max (d ← 0 nếu n ≤ 1); exp ← 1',
      '  với lượt từ 1 đến d:',
      '    tạo 10 nhóm rỗng B[0..9]',
      '    với i từ 0 đến n − 1:',
      '      c ← ⌊a[i] / exp⌋ mod 10',
      '      thêm a[i] vào cuối B[c]',
      '    k ← 0',
      '    với c từ 0 đến 9:',
      '      với mỗi v trong B[c] theo thứ tự đã thêm:',
      '        nếu a[k] ≠ v: a[k] ← v',
      '        k ← k + 1',
      '    exp ← exp × 10',
      '  nếu n ≥ 1: a[0..n − 1] đã đúng vị trí'
    ],
    run: run
  });
})(window.AlgoSim);
