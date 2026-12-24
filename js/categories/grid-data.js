/* Dữ liệu lưới ô vuông của nhóm Tìm đường (AlgoSim.gridData): hằng số, tọa độ, ô kề, chi phí bước, nhập tay. */
(function (AS) {
  'use strict';

  const MAX_ROWS = 25;
  const MAX_COLS = 41;
  // Bốn hướng cố định: trên, phải, dưới, trái (d = 0..3)
  const DIRS = [[-1, 0], [0, 1], [1, 0], [0, -1]];

  function rc(g, k) { return [Math.floor(k / g.cols), k % g.cols]; }

  function index(g, r, c) { return r * g.cols + c; }

  // Ô kề trong lưới và không phải tường, theo thứ tự trên → phải → dưới → trái; mỗi phần tử { v, d }
  function neighbors(g, k) {
    const p = rc(g, k);
    const list = [];
    for (let d = 0; d < 4; d++) {
      const r = p[0] + DIRS[d][0];
      const c = p[1] + DIRS[d][1];
      if (r < 0 || c < 0 || r >= g.rows || c >= g.cols) continue;
      const v = index(g, r, c);
      if (g.cost[v] > 0) list.push({ v: v, d: d });
    }
    return list;
  }

  // Chi phí đi vào ô v: cost[v] nếu thuật toán dùng chi phí, ngược lại 1
  function stepCost(g, v, weighted) { return weighted ? g.cost[v] : 1; }

  // Heuristic Manhattan giữa hai ô
  function manhattan(g, a, b) {
    const pa = rc(g, a);
    const pb = rc(g, b);
    return Math.abs(pa[0] - pb[0]) + Math.abs(pa[1] - pb[1]);
  }

  // Chèn bản ghi [f, g, seq, v] vào danh sách sắp theo (f tăng, g giảm, seq tăng)
  function pqInsert(list, rec) {
    let at = list.length;
    while (at > 0) {
      const o = list[at - 1];
      if ((rec[0] - o[0] || o[1] - rec[1] || rec[2] - o[2]) < 0) at--; else break;
    }
    list.splice(at, 0, rec);
  }

  // ---------- Nhập tay ----------
  const BAD = 'Hãy nhập lưới: mỗi hàng là một dãy ký tự, các hàng cách nhau bởi dấu /.';

  function fail(error) { return { ok: false, error: error }; }

  // Kiểm cấu trúc các hàng (rỗng, ký tự lạ, độ dài); trả lỗi đầu tiên hoặc null
  function checkRows(rows) {
    for (let i = 0; i < rows.length; i++) {
      if (rows[i].length === 0) return 'Hàng thứ ' + (i + 1) + ' đang trống.';
    }
    for (let i = 0; i < rows.length; i++) {
      const bad = rows[i].match(/[^SsEe#.1-9]/);
      if (bad) {
        return 'Ký tự "' + bad[0] + '" ở hàng thứ ' + (i + 1) + ' không hợp lệ. ' +
          'Chỉ dùng S, E, # (tường), . (ô trống) và chữ số 1–9 (chi phí).';
      }
    }
    for (let i = 0; i < rows.length; i++) {
      if (rows[i].length > MAX_COLS) return 'Mỗi hàng tối đa ' + MAX_COLS + ' ô (hàng thứ ' + (i + 1) + ' có ' + rows[i].length + ').';
    }
    for (let i = 1; i < rows.length; i++) {
      if (rows[i].length !== rows[0].length) {
        return 'Hàng thứ ' + (i + 1) + ' có ' + rows[i].length + ' ô, khác hàng thứ 1 (' + rows[0].length + ' ô). Mọi hàng phải dài bằng nhau.';
      }
    }
    return null;
  }

  function parseInput(text) {
    const norm = String(text).replace(/[\r\n]/g, '/').replace(/\s+/g, '').replace(/^\/+|\/+$/g, '');
    if (norm.length === 0) return fail(BAD);
    const rows = norm.split('/');
    if (rows.length > MAX_ROWS) return fail('Tối đa ' + MAX_ROWS + ' hàng (đang có ' + rows.length + ').');
    const err = checkRows(rows);
    if (err) return fail(err);
    const cols = rows[0].length;
    const flat = rows.join('');
    const starts = flat.replace(/[^Ss]/g, '').length;
    const goals = flat.replace(/[^Ee]/g, '').length;
    if (starts !== 1) return fail('Cần đúng một ô bắt đầu S (đang có ' + starts + ').');
    if (goals !== 1) return fail('Cần đúng một ô đích E (đang có ' + goals + ').');
    const cost = flat.split('').map(function (ch) {
      if (ch === '#') return 0;
      return /[2-9]/.test(ch) ? Number(ch) : 1;
    });
    const value = { rows: rows.length, cols: cols, cost: cost, start: flat.search(/[Ss]/), goal: flat.search(/[Ee]/) };
    const res = { ok: true, value: value };
    if (!AS.gridRef.reachable(value)[value.goal]) {
      res.note = 'Không có đường đi từ S tới E: các thuật toán sẽ duyệt hết vùng tới được rồi báo không tìm thấy.';
    }
    return res;
  }

  AS.gridData = {
    MAX_ROWS: MAX_ROWS, MAX_COLS: MAX_COLS, DIRS: DIRS, rc: rc, index: index, neighbors: neighbors,
    stepCost: stepCost, manhattan: manhattan, pqInsert: pqInsert, parseInput: parseInput
  };
})(window.AlgoSim);
