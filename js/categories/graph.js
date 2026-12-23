/* Nhóm Đồ thị: dữ liệu đầu vào (đồ thị + đỉnh bắt đầu + có hướng), state, bộ đếm, legend, bộ lọc. */
(function (AS) {
  'use strict';

  const G = AS.graphData;

  // ---------- Dữ liệu đầu vào ----------
  const inputSchema = {
    size: { label: 'Số đỉnh', min: G.MIN_N, max: G.MAX_N, step: 1, default: 8 },
    kinds: [
      { id: 'sparse', label: 'Thưa' }, { id: 'dense', label: 'Dày' }, { id: 'tree', label: 'Cây' },
      { id: 'grid', label: 'Lưới' }, { id: 'disconnected', label: 'Không liên thông' }, { id: 'dag', label: 'Phân tầng (DAG)' }
    ],
    defaultKind: 'sparse',
    manual: {
      label: 'Nhập tay', placeholder: 'VD: 0-1:4, 1-2:7, 2-3', inputMode: 'text',
      inputLabel: 'Nhập danh sách cạnh',
      inputHint: 'Cạnh dạng u-v hoặc u-v:w (w là trọng số nguyên 1–9, bỏ trống thì bằng 1), cách nhau bởi dấu phẩy; đỉnh từ 0 đến 15. ' +
        'Khi có hướng, u-v là cạnh u → v. Một số đứng riêng là đỉnh cô lập.'
    },
    target: {
      label: 'Đỉnh bắt đầu (s)', placeholder: 'VD: 0',
      hint: 'Số nguyên từ 0 đến n − 1. Thuật toán "Duyệt toàn đồ thị" không dùng ô này.',
      modes: [{ id: 'first', label: 'Đỉnh 0' }, { id: 'random', label: 'Ngẫu nhiên' }], defaultMode: 'first'
    },
    options: [{
      id: 'directed', label: 'Có hướng', type: 'toggle', default: false, hint: 'Bật: cạnh u-v chỉ đi từ u sang v',
      requiredOnHint: 'Cần bật "Có hướng"', requiredOffHint: 'Chỉ cho đồ thị vô hướng'
    }]
  };

  // ---------- State và applyStep ----------
  const TASKS = ['traverse', 'components', 'cycle', 'bipartite', 'topo-kahn', 'topo-dfs', 'mst-prim', 'mst-kruskal'];

  function copyEdges(list) { return list.map(function (e) { return e.slice(); }); }

  // algo (tùy chọn) cho biết phạm vi duyệt và bài toán; thiếu thì như thuật toán duyệt mặc định
  function initState(input, algo) {
    const n = input.n;
    const indeg = Array(n).fill(0);
    if (input.directed) input.edges.forEach(function (e) { indeg[e[1]]++; });
    return Object.assign({
      n: input.n, directed: input.directed, start: input.start,
      edges: copyEdges(input.edges), pos: copyEdges(input.pos),
      wholeGraph: !!(algo && algo.wholeGraph === true), task: TASKS.indexOf(algo && algo.task) >= 0 ? algo.task : 'traverse',
      order: [], orderOf: Array(n).fill(-1), parent: Array(n).fill(-1), depth: Array(n).fill(-1),
      comp: Array(n).fill(0), compCount: 0, popped: [], indeg: indeg, cycle: null,
      frontier: [], frontierKind: null, maxFrontier: 0, current: null, activeEdge: null,
      examined: input.edges.map(function () { return false; }), done: false, fault: null
    }, AS.graphMst.initFields(input, algo && algo.task));
  }

  function cloneState(s) {
    return Object.assign({
      n: s.n, directed: s.directed, start: s.start, edges: copyEdges(s.edges), pos: copyEdges(s.pos),
      wholeGraph: s.wholeGraph, task: s.task,
      order: s.order.slice(), orderOf: s.orderOf.slice(), parent: s.parent.slice(), depth: s.depth.slice(),
      comp: s.comp.slice(), compCount: s.compCount, popped: s.popped.slice(), indeg: s.indeg.slice(),
      cycle: s.cycle ? { u: s.cycle.u, v: s.cycle.v, nodes: s.cycle.nodes.slice() } : null,
      frontier: s.frontier.slice(), frontierKind: s.frontierKind, maxFrontier: s.maxFrontier, current: s.current,
      activeEdge: s.activeEdge ? s.activeEdge.slice() : null, examined: s.examined.slice(), done: s.done, fault: s.fault
    }, AS.graphMst.cloneFields(s));
  }

  function setFault(s, text) { if (s.fault === null) s.fault = text; }

  function applyVisit(s, step) {
    const v = step.v;
    const from = step.from == null ? null : step.from;
    if (s.orderOf[v] >= 0) setFault(s, 'visit: đỉnh ' + v + ' đã được thăm.');
    if (!s.wholeGraph && s.order.length === 0) {
      if (v !== s.start || from !== null) setFault(s, 'visit: đỉnh đầu tiên phải là đỉnh bắt đầu và không có cha.');
    } else if (from === null && !s.wholeGraph) setFault(s, 'visit: đỉnh ' + v + ' không có cha.');
    else if (from !== null && s.orderOf[from] < 0) setFault(s, 'visit: cha ' + from + ' của đỉnh ' + v + ' chưa được thăm.');
    if (s.task === 'topo-kahn' && s.indeg[v] !== 0) setFault(s, 'visit: đỉnh ' + v + ' còn bậc vào ' + s.indeg[v] + '.');
    s.orderOf[v] = s.order.length;
    s.order.push(v);
    s.parent[v] = from === null ? -1 : from;
    s.depth[v] = from === null || s.depth[from] < 0 ? 0 : s.depth[from] + 1;
    if (from === null) { s.compCount++; s.comp[v] = s.compCount; } else s.comp[v] = s.comp[from];
  }

  function applyPush(s, step) {
    if (s.frontierKind !== null && s.frontierKind !== step.ds) setFault(s, 'push: đổi cấu trúc dữ liệu giữa chừng.');
    s.frontierKind = step.ds;
    s.frontier.push(step.v);
    s.maxFrontier = Math.max(s.maxFrontier, s.frontier.length);
    if (step.ds === 'stack') s.current = step.v;
  }

  function applyPop(s, step) {
    if (s.frontier.length === 0) setFault(s, 'pop: hàng đợi/ngăn xếp đang rỗng.');
    if (step.ds !== s.frontierKind) setFault(s, 'pop: khác cấu trúc dữ liệu của push.');
    const stack = step.ds === 'stack';
    const removed = stack ? s.frontier.pop() : s.frontier.shift();
    if (removed !== step.v) setFault(s, 'pop: phần tử lấy ra không phải ' + step.v + '.');
    s.popped.push(step.v);
    s.current = stack ? (s.frontier.length ? s.frontier[s.frontier.length - 1] : null) : step.v;
  }

  function applyEdge(s, step) {
    s.activeEdge = [step.u, step.v];
    const k = G.edgeIndex(s.edges, s.directed, step.u, step.v);
    if (k >= 0) {
      if (s.directed && s.examined[k]) setFault(s, 'edge: cạnh ' + step.u + ' → ' + step.v + ' bị xét hai lần.');
      else if (s.directed) s.indeg[step.v]--;
      s.examined[k] = true;
    }
    if (step.u !== s.current || s.orderOf[step.u] < 0) setFault(s, 'edge: đỉnh ' + step.u + ' không phải đỉnh đang xét.');
  }

  // cycle: phải đứng ngay sau edge cùng cặp; nodes = [v, …, u] theo cây cha (tổ tiên chung gần nhất)
  function applyCycle(s, step, prev) {
    s.activeEdge = [step.u, step.v];
    if (!prev || prev[0] !== step.u || prev[1] !== step.v) setFault(s, 'cycle: không đứng ngay sau edge ' + step.u + ', ' + step.v + '.');
    if (step.u !== s.current) setFault(s, 'cycle: đỉnh ' + step.u + ' không phải đỉnh đang xét.');
    if (s.orderOf[step.v] < 0) setFault(s, 'cycle: đỉnh ' + step.v + ' chưa được thăm.');
    const nodes = G.cycleNodes(s.parent, step.u, step.v);
    if (nodes === null) setFault(s, 'cycle: hai đỉnh ' + step.u + ', ' + step.v + ' không cùng một cây.');
    s.cycle = { u: step.u, v: step.v, nodes: nodes || [] };
  }

  function applyStep(s, step) {
    const prev = s.activeEdge;
    s.activeEdge = null;
    if (s.cycle !== null && step.type !== 'done') setFault(s, 'sau cycle chỉ được là done.');
    if (AS.graphMst.apply(s, step, prev)) return; // accept/reject và luật riêng của bài toán cây khung
    switch (step.type) {
      case 'visit': applyVisit(s, step); break;
      case 'push': applyPush(s, step); break;
      case 'pop': applyPop(s, step); break;
      case 'edge': applyEdge(s, step); break;
      case 'cycle': applyCycle(s, step, prev); break;
      case 'done': s.done = true; s.current = null; break; // giữ order, parent, examined
    }
    AS.graphMst.after(s, step);
  }

  // ---------- Bộ đếm, legend, bộ lọc, thông tin ----------
  const statKeys = [
    { key: 'visits', label: 'Đỉnh đã thăm', dom: 'visits', inc: { visit: 1 } },
    { key: 'edges', label: 'Cạnh đã xét', dom: 'edges', inc: { edge: 1 } }
  ];

  // tag: mục chỉ hiện khi có thuật toán đang chọn khai báo legendTags chứa tag đó
  const legend = [
    { key: 'unvisited', label: 'Chưa thăm' }, { key: 'frontier', label: 'Trong hàng đợi / ngăn xếp' },
    { key: 'current', label: 'Đang xét' }, { key: 'finished', label: 'Đã xong', tag: 'finished' },
    { key: 'unreachable', label: 'Không tới được', tag: 'reach' }, { key: 'stuck', label: 'Kẹt do chu trình', tag: 'stuck' },
    { key: 'comp', label: 'Thành phần', tag: 'components' },
    { key: 'sideA', label: 'Phía A', tag: 'sides' }, { key: 'sideB', label: 'Phía B', tag: 'sides' },
    { key: 'activeEdge', label: 'Cạnh đang xét' }, { key: 'treeEdge', label: 'Cạnh cây duyệt', tag: 'tree' },
    { key: 'cycleEdge', label: 'Chu trình / cạnh xung đột', tag: 'cycle' },
    { key: 'mstEdge', label: 'Cạnh cây khung', tag: 'mst' }, { key: 'rejectedEdge', label: 'Cạnh bị loại', tag: 'mst' },
    { key: 'pqEdge', label: 'Cạnh trong hàng đợi ưu tiên', tag: 'pq' }, { key: 'weight', label: 'Trọng số (số trên cạnh)', tag: 'mst' },
    { key: 'start', label: 'Đỉnh bắt đầu (s)', tag: 'reach' }
  ];

  const stepFilters = [
    { id: 'visit', label: 'Thăm đỉnh', types: ['visit', 'done'] },
    { id: 'frontier', label: 'Hàng đợi / ngăn xếp', types: ['push', 'pop'] },
    { id: 'edge', label: 'Xét cạnh', types: ['edge'] },
    { id: 'cycle', label: 'Chu trình / xung đột', types: ['cycle'] },
    { id: 'mst', label: 'Nhận / loại cạnh', types: ['accept', 'reject'] }
  ];

  // Cột kết quả của bảng tổng kết (đọc state cuối)
  function maxDepth(s) {
    return s.order.reduce(function (m, v) { return Math.max(m, s.depth[v]); }, 0);
  }

  const noDepth = function (s) { return s.task === 'topo-kahn' || s.task === 'mst-kruskal'; }; // không có cây duyệt
  const noQueue = function (s) { return s.task === 'mst-kruskal'; };

  const resultColumn = [
    { label: 'Thứ tự thăm', text: function (s) { return noQueue(s) ? '—' : s.order.join(' → '); } },
    {
      label: 'Độ sâu cây',
      value: function (s) { return noDepth(s) ? -1 : maxDepth(s); },
      text: function (s) { return noDepth(s) ? '—' : String(maxDepth(s)); }
    },
    {
      label: 'Hàng chờ tối đa',
      value: function (s) { return noQueue(s) ? -1 : s.maxFrontier; },
      text: function (s) { return noQueue(s) ? '—' : String(s.maxFrontier); }
    },
    { label: 'Kết luận', text: AS.graphMsg.conclusion }
  ];

  AS.registerCategory({
    id: 'graph', name: 'Đồ thị', icon: 'network', renderer: 'graph-nodes', enabled: true,
    canvasLabel: 'Đồ thị mô phỏng thuật toán duyệt',
    inputSchema: inputSchema, createInput: G.createInput, parseInput: G.parseInput,
    parseTarget: G.parseTarget, pickTarget: G.pickTarget, makeInput: G.makeInput,
    sizeOf: function (data) { return data.n; },
    initState: initState, applyStep: applyStep, cloneState: cloneState,
    statKeys: statKeys, legend: legend,
    infoFields: [
      { key: 'shortestPath', label: 'Đường đi ngắn nhất', summary: true },
      { key: 'wholeGraph', label: 'Duyệt toàn đồ thị' },
      { key: 'weighted', label: 'Dùng trọng số' }
    ],
    resultColumn: resultColumn,
    stepTypes: ['visit', 'push', 'pop', 'edge', 'cycle', 'accept', 'reject', 'done'],
    stepFilters: stepFilters,
    test: AS.graphTest
  });
})(window.AlgoSim);
