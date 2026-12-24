/* State và applyStep của nhóm Tìm đường (AlgoSim.gridState). Ghi lỗi bất nhất đầu tiên vào state.fault rồi vẫn áp tiếp. */
(function (AS) {
  'use strict';

  const D = AS.gridData;
  const PRIORITIES = ['g', 'g+h', 'h', 'lifo'];

  function initState(input, algo) {
    const n = input.rows * input.cols;
    return {
      rows: input.rows, cols: input.cols, start: input.start, goal: input.goal, cost: input.cost.slice(),
      weighted: !!(algo && algo.weighted === true),
      priority: algo && PRIORITIES.indexOf(algo.priority) >= 0 ? algo.priority : 'g',
      status: new Array(n).fill(0), g: new Array(n).fill(-1), f: new Array(n).fill(-1), parent: new Array(n).fill(-1),
      open: [], seq: 0, order: [], current: null, active: null, prevCheck: null, cursor: 0,
      outcome: null, path: [], pathCost: 0, bestCost: AS.gridRef.minCost(input), done: false, fault: null
    };
  }

  // cost dùng chung tham chiếu vì không ai ghi
  function cloneState(s) {
    return Object.assign({}, s, {
      status: s.status.slice(), g: s.g.slice(), f: s.f.slice(), parent: s.parent.slice(),
      open: s.open.map(function (r) { return r.slice(); }), order: s.order.slice(), path: s.path.slice()
    });
  }

  function setFault(s, text) { if (s.fault === null) s.fault = text; }

  function inGrid(s, v) { return Number.isInteger(v) && v >= 0 && v < s.rows * s.cols; }

  // Khóa ưu tiên mong đợi của f theo priority
  function wantF(s, v, g) {
    const h = D.manhattan(s, v, s.goal);
    return s.priority === 'h' ? h : s.priority === 'g+h' ? g + h : g;
  }

  // Chèn bản ghi giữ thứ tự (f tăng, g giảm, seq tăng); 'lifo': bản ghi mới nhất luôn ở đầu
  function insertRec(s, rec) {
    if (s.priority === 'lifo') { s.open.unshift(rec); return; }
    let at = s.open.length;
    while (at > 0) {
      const o = s.open[at - 1];
      if ((rec[0] - o[0] || o[1] - rec[1] || rec[2] - o[2]) < 0) at--; else break;
    }
    s.open.splice(at, 0, rec);
  }

  // Luật mở ô theo priority: 'g'/'g+h' phải cải thiện g; 'h' chỉ mở ô chưa thăm; 'lifo' không có luật thêm
  function openRule(s, v, g) {
    if (s.priority === 'h') {
      if (s.status[v] !== 0) setFault(s, 'open: với priority "h" chỉ được mở ô chưa thăm.');
    } else if (s.priority !== 'lifo' && s.g[v] !== -1 && g >= s.g[v]) {
      setFault(s, 'open: g mới không nhỏ hơn g[' + v + '] hiện có.');
    }
  }

  function applyOpen(s, step) {
    const v = step.v;
    const from = step.from === null ? null : step.from;
    if (!inGrid(s, v) || s.cost[v] <= 0) setFault(s, 'open: ô ' + v + ' là tường hoặc ngoài lưới.');
    else if (s.status[v] === 2) setFault(s, 'open: ô ' + v + ' đã duyệt, không được mở lại.');
    if (from === null) {
      if (s.seq !== 0 || v !== s.start || step.g !== 0) setFault(s, 'open: bước gốc phải là step đầu, v = S và g = 0.');
    } else {
      if (s.seq === 0) setFault(s, 'open: step đầu phải là bước gốc (from = null).');
      if (from !== s.current) setFault(s, 'open: from không phải ô đang duyệt.');
      if (s.prevCheck !== v) setFault(s, 'open: không đứng ngay sau check của ô ' + v + '.');
      if (inGrid(s, from) && step.g !== s.g[from] + D.stepCost(s, v, s.weighted)) setFault(s, 'open: g không bằng g[from] + chi phí bước.');
      if (inGrid(s, v)) openRule(s, v, step.g);
    }
    if (inGrid(s, v) && step.f !== wantF(s, v, step.g)) setFault(s, 'open: f sai công thức của priority "' + s.priority + '".');
    if (!inGrid(s, v)) return;
    s.status[v] = 1;
    s.g[v] = step.g;
    s.f[v] = step.f;
    s.parent[v] = from === null ? -1 : from;
    insertRec(s, [step.f, step.g, s.seq, v]);
    s.seq++;
    if (from !== null) s.active = v;
  }

  // Ô đang duyệt phải xét đủ ô kề trước khi lấy bản ghi tiếp theo
  function unfinished(s) {
    return s.current !== null && s.current !== s.goal && s.cursor < D.neighbors(s, s.current).length;
  }

  function applyTake(s, step) {
    const isClose = step.type === 'close';
    if (s.open.length === 0) setFault(s, step.type + ': tập mở đang rỗng.');
    if (unfinished(s)) setFault(s, step.type + ': ô đang duyệt chưa xét hết ô kề.');
    const head = s.open.shift();
    if (head && (head[3] !== step.v || head[1] !== step.g)) setFault(s, step.type + ': (v, g) khác bản ghi nhỏ nhất của tập mở.');
    if (!inGrid(s, step.v)) return;
    if (isClose && s.status[step.v] === 2) setFault(s, 'close: ô ' + step.v + ' đã duyệt.');
    if (!isClose && s.status[step.v] !== 2) setFault(s, 'skip: ô ' + step.v + ' chưa duyệt, không phải bản ghi cũ.');
    if (isClose) {
      s.status[step.v] = 2;
      s.order.push(step.v);
      s.current = step.v;
      s.cursor = 0;
    } else {
      s.current = null;
    }
  }

  function applyCheck(s, step) {
    if (s.current === null || s.current === s.goal) { setFault(s, 'check: không có ô đang duyệt cần xét ô kề.'); return; }
    if (step.u !== s.current) setFault(s, 'check: u không phải ô đang duyệt.');
    const nb = D.neighbors(s, s.current)[s.cursor];
    if (!nb || nb.v !== step.v) setFault(s, 'check: v không phải ô kề kế tiếp theo thứ tự trên, phải, dưới, trái.');
    s.cursor++;
    s.active = step.v;
    s.prevCheck = step.v;
  }

  function applyPath(s, step) {
    const last = s.path.length ? s.path[s.path.length - 1] : null;
    if (s.outcome !== 'found') setFault(s, 'path: chưa tìm thấy đường đi.');
    else if (last === s.start) setFault(s, 'path: đã truy vết tới S rồi.');
    else if (step.v !== (last === null ? s.goal : s.parent[last])) setFault(s, 'path: ô không phải cha của ô trước trên đường truy vết.');
    s.path.push(step.v);
    if (inGrid(s, step.v) && step.v !== s.start) s.pathCost += s.cost[step.v];
  }

  // Luật thứ tự chung: sau close E phải found; sau found chỉ path/done; sau notFound chỉ done
  function checkOrder(s, type) {
    if (s.current === s.goal && s.outcome === null && type !== 'found') setFault(s, type + ': sau close E phải là found.');
    if (s.outcome === 'found' && type !== 'path' && type !== 'done') setFault(s, type + ': sau found chỉ được path hoặc done.');
    if (s.outcome === 'notFound' && type !== 'done') setFault(s, type + ': sau notFound chỉ được done.');
  }

  function applyStep(s, step) {
    s.active = null; // prevCheck giữ giá trị của step liền trước cho tới cuối hàm
    checkOrder(s, step.type);
    switch (step.type) {
      case 'open': applyOpen(s, step); break;
      case 'close': case 'skip': applyTake(s, step); break;
      case 'check': applyCheck(s, step); break;
      case 'found':
        if (step.v !== s.goal || step.g !== s.g[s.goal] || s.current !== s.goal) setFault(s, 'found: phải ngay sau close E, v = E và g = g[E].');
        s.outcome = 'found';
        break;
      case 'notFound':
        if (s.open.length !== 0 || unfinished(s)) setFault(s, 'notFound: tập mở chưa rỗng hoặc còn ô kề chưa xét.');
        s.outcome = 'notFound';
        s.current = null;
        break;
      case 'path': applyPath(s, step); break;
      case 'done':
        if (s.outcome === null || (s.outcome === 'found' && s.path[s.path.length - 1] !== s.start)) setFault(s, 'done: chưa kết luận hoặc chưa truy vết tới S.');
        s.done = true;
        s.current = null;
        break;
    }
    if (step.type !== 'check') s.prevCheck = null;
  }

  AS.gridState = { initState: initState, applyStep: applyStep, cloneState: cloneState };
})(window.AlgoSim);
