/* Sinh lưới tự động cho nhóm Tìm đường (AlgoSim.gridGen): 5 kiểu, tất định theo rng. */
(function (AS) {
  'use strict';

  const MIN_COLS = 9;
  const MAX_COLS = 41;
  const DR = [[-2, 0], [0, 2], [2, 0], [0, -2]];

  // Kích thước và vị trí S, E (chỉ dùng số nguyên)
  function layout(size) {
    let cols = Math.floor(Number(size) || 21);
    if (cols % 2 === 0) cols--;
    cols = Math.min(MAX_COLS, Math.max(MIN_COLS, cols));
    const rows = 2 * Math.floor(7 * cols / 25) + 1;
    const rS = 2 * Math.floor(Math.floor(rows / 2) / 2);
    const cS = 2 * Math.floor(Math.floor(cols / 4) / 2);
    const cE = cols - 1 - cS;
    return { rows: rows, cols: cols, rS: rS, cS: cS, cE: cE, start: rS * cols + cS, goal: rS * cols + cE };
  }

  function shuffle(list, rng) {
    for (let i = list.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      const t = list[i];
      list[i] = list[j];
      list[j] = t;
    }
    return list;
  }

  // Mỗi ô (trừ S, E) là tường với xác suất p
  function scatterWalls(L, cost, p, rng) {
    for (let k = 0; k < cost.length; k++) {
      cost[k] = k !== L.start && k !== L.goal && rng() < p ? 0 : 1;
    }
  }

  function walls(L, cost, rng) {
    for (let attempt = 0; attempt < 10; attempt++) {
      scatterWalls(L, cost, 0.30, rng);
      if (AS.gridRef.reachable(Object.assign({ cost: cost }, L))[L.goal]) return;
    }
    for (let c = L.cS; c <= L.cE; c++) cost[L.rS * L.cols + c] = 1; // phá tường trên hàng của S
  }

  // Mê cung: phòng ở ô (chẵn, chẵn), DFS ngẫu nhiên phá tường giữa hai phòng, rồi phá thêm để có vòng
  function maze(L, cost, rng) {
    cost.fill(0);
    for (let r = 0; r < L.rows; r += 2) for (let c = 0; c < L.cols; c += 2) cost[r * L.cols + c] = 1;
    const seen = {};
    const stack = [[0, 0]];
    seen[0] = true;
    while (stack.length) {
      const top = stack[stack.length - 1];
      const opts = shuffle([0, 1, 2, 3], rng).filter(function (d) {
        const r = top[0] + DR[d][0];
        const c = top[1] + DR[d][1];
        return r >= 0 && c >= 0 && r < L.rows && c < L.cols && !seen[r * L.cols + c];
      });
      if (opts.length === 0) { stack.pop(); continue; }
      const nr = top[0] + DR[opts[0]][0];
      const nc = top[1] + DR[opts[0]][1];
      cost[(top[0] + nr) / 2 * L.cols + (top[1] + nc) / 2] = 1;
      seen[nr * L.cols + nc] = true;
      stack.push([nr, nc]);
    }
    const rooms = ((L.rows + 1) / 2) * ((L.cols + 1) / 2);
    const between = [];
    for (let k = 0; k < cost.length; k++) {
      const r = Math.floor(k / L.cols);
      const c = k % L.cols;
      if ((r + c) % 2 === 1 && cost[k] === 0) between.push(k);
    }
    for (let i = Math.min(Math.floor(rooms / 12), between.length); i > 0; i--) {
      const pick = Math.floor(rng() * between.length);
      cost[between[pick]] = 1;
      between.splice(pick, 1);
    }
  }

  // Các "vũng" chi phí 5: vũng đầu nằm giữa S và E
  function terrain(L, cost, rng) {
    cost.fill(1);
    const rho = Math.max(1.5, L.rows / 4);
    const pools = [[L.rS, (L.cols - 1) / 2, rho]];
    for (let i = Math.floor(L.cols / 7); i > 0; i--) {
      pools.push([Math.floor(rng() * L.rows), Math.floor(rng() * L.cols), 1.5 + rng() * (rho - 1.5)]);
    }
    pools.forEach(function (p) {
      for (let r = 0; r < L.rows; r++) {
        for (let c = 0; c < L.cols; c++) {
          const k = r * L.cols + c;
          if (k !== L.start && k !== L.goal && (r - p[0]) * (r - p[0]) + (c - p[1]) * (c - p[1]) <= p[2] * p[2]) cost[k] = 5;
        }
      }
    });
  }

  // Tường rải rác rồi chắn cả cột giữa: không bao giờ có đường
  function blocked(L, cost, rng) {
    scatterWalls(L, cost, 0.20, rng);
    const mid = (L.cols - 1) / 2;
    for (let r = 0; r < L.rows; r++) cost[r * L.cols + mid] = 0;
  }

  const KINDS = {
    empty: function (L, cost) { cost.fill(1); },
    walls: walls, maze: maze, terrain: terrain, blocked: blocked
  };

  function createInput(opts, rng) {
    const o = opts || {};
    const rand = rng || Math.random;
    const L = layout(o.size);
    const cost = new Array(L.rows * L.cols).fill(1);
    (KINDS[o.kind] || KINDS.walls)(L, cost, rand);
    cost[L.start] = 1;
    cost[L.goal] = 1;
    return { rows: L.rows, cols: L.cols, cost: cost, start: L.start, goal: L.goal };
  }

  AS.gridGen = { createInput: createInput, layout: layout };
})(window.AlgoSim);
