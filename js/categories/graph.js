/* Nhóm Đồ thị: dữ liệu đầu vào (đồ thị + đỉnh bắt đầu + có hướng), state, bộ đếm, legend, bộ lọc. */
(function (AS) {
  'use strict';

  const G = AS.graphData;

  // ---------- Dữ liệu đầu vào ----------
  const inputSchema = {
    size: { label: 'Số đỉnh', min: G.MIN_N, max: G.MAX_N, step: 1, default: 8 },
    kinds: [
      { id: 'sparse', label: 'Thưa' }, { id: 'dense', label: 'Dày' }, { id: 'tree', label: 'Cây' },
      { id: 'grid', label: 'Lưới' }, { id: 'disconnected', label: 'Không liên thông' }
    ],
    defaultKind: 'sparse',
    manual: {
      label: 'Nhập tay', placeholder: 'VD: 0-1, 1-2, 2-3', inputMode: 'text',
      inputLabel: 'Nhập danh sách cạnh',
      inputHint: 'Cạnh dạng u-v, cách nhau bởi dấu phẩy; đỉnh từ 0 đến 15. Khi có hướng, u-v là cạnh u → v. Một số đứng riêng là đỉnh cô lập.'
    },
    target: {
      label: 'Đỉnh bắt đầu (s)', placeholder: 'VD: 0', hint: 'Số nguyên từ 0 đến n − 1 (n = số đỉnh)',
      modes: [{ id: 'first', label: 'Đỉnh 0' }, { id: 'random', label: 'Ngẫu nhiên' }], defaultMode: 'first'
    },
    options: [{ id: 'directed', label: 'Có hướng', type: 'toggle', default: false, hint: 'Bật: cạnh u-v chỉ đi từ u sang v' }]
  };

  // ---------- State và applyStep ----------
  function initState(input) {
    const n = input.n;
    return {
      n: n, directed: input.directed, start: input.start,
      edges: input.edges.map(function (e) { return e.slice(); }), pos: input.pos.map(function (p) { return p.slice(); }),
      order: [], orderOf: Array(n).fill(-1), parent: Array(n).fill(-1), depth: Array(n).fill(-1),
      frontier: [], frontierKind: null, maxFrontier: 0, current: null, activeEdge: null,
      examined: input.edges.map(function () { return false; }), done: false, fault: null
    };
  }

  function cloneState(s) {
    return {
      n: s.n, directed: s.directed, start: s.start,
      edges: s.edges.map(function (e) { return e.slice(); }), pos: s.pos.map(function (p) { return p.slice(); }),
      order: s.order.slice(), orderOf: s.orderOf.slice(), parent: s.parent.slice(), depth: s.depth.slice(),
      frontier: s.frontier.slice(), frontierKind: s.frontierKind, maxFrontier: s.maxFrontier, current: s.current,
      activeEdge: s.activeEdge ? s.activeEdge.slice() : null, examined: s.examined.slice(), done: s.done, fault: s.fault
    };
  }

  function setFault(s, text) { if (s.fault === null) s.fault = text; }

  function applyVisit(s, step) {
    const v = step.v;
    const from = step.from == null ? null : step.from;
    if (s.orderOf[v] >= 0) setFault(s, 'visit: đỉnh ' + v + ' đã được thăm.');
    if (s.order.length === 0) {
      if (v !== s.start || from !== null) setFault(s, 'visit: đỉnh đầu tiên phải là đỉnh bắt đầu và không có cha.');
    } else if (from === null) setFault(s, 'visit: đỉnh ' + v + ' không có cha.');
    else if (s.orderOf[from] < 0) setFault(s, 'visit: cha ' + from + ' của đỉnh ' + v + ' chưa được thăm.');
    s.orderOf[v] = s.order.length;
    s.order.push(v);
    s.parent[v] = from === null ? -1 : from;
    s.depth[v] = from === null || s.depth[from] < 0 ? 0 : s.depth[from] + 1;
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
    s.current = stack ? (s.frontier.length ? s.frontier[s.frontier.length - 1] : null) : step.v;
  }

  function applyEdge(s, step) {
    s.activeEdge = [step.u, step.v];
    const k = G.edgeIndex(s.edges, s.directed, step.u, step.v);
    if (k >= 0) s.examined[k] = true;
    if (step.u !== s.current || s.orderOf[step.u] < 0) setFault(s, 'edge: đỉnh ' + step.u + ' không phải đỉnh đang xét.');
  }

  function applyStep(s, step) {
    s.activeEdge = null;
    switch (step.type) {
      case 'visit': applyVisit(s, step); break;
      case 'push': applyPush(s, step); break;
      case 'pop': applyPop(s, step); break;
      case 'edge': applyEdge(s, step); break;
      case 'done': s.done = true; s.current = null; break; // giữ order, parent, examined
    }
  }

  // ---------- Bộ đếm, legend, bộ lọc, thông tin ----------
  const statKeys = [
    { key: 'visits', label: 'Đỉnh đã thăm', dom: 'visits', inc: { visit: 1 } },
    { key: 'edges', label: 'Cạnh đã xét', dom: 'edges', inc: { edge: 1 } }
  ];

  const legend = [
    { key: 'unvisited', label: 'Chưa thăm' }, { key: 'frontier', label: 'Trong hàng đợi / ngăn xếp' },
    { key: 'current', label: 'Đang xét' }, { key: 'finished', label: 'Đã xong' },
    { key: 'unreachable', label: 'Không tới được' }, { key: 'activeEdge', label: 'Cạnh đang xét' },
    { key: 'treeEdge', label: 'Cạnh cây duyệt' }, { key: 'start', label: 'Đỉnh bắt đầu (s)' }
  ];

  const stepFilters = [
    { id: 'visit', label: 'Thăm đỉnh', types: ['visit', 'done'] },
    { id: 'frontier', label: 'Hàng đợi / ngăn xếp', types: ['push', 'pop'] },
    { id: 'edge', label: 'Xét cạnh', types: ['edge'] }
  ];

  // Cột kết quả của bảng tổng kết (đọc state cuối)
  function maxDepth(s) {
    return s.order.reduce(function (m, v) { return Math.max(m, s.depth[v]); }, 0);
  }

  const resultColumn = [
    { label: 'Thứ tự thăm', text: function (s) { return s.order.join(' → '); } },
    { label: 'Độ sâu cây', value: maxDepth, text: function (s) { return String(maxDepth(s)); } },
    { label: 'Hàng chờ tối đa', value: function (s) { return s.maxFrontier; }, text: function (s) { return String(s.maxFrontier); } }
  ];

  AS.registerCategory({
    id: 'graph', name: 'Đồ thị', icon: 'network', renderer: 'graph-nodes', enabled: true,
    canvasLabel: 'Đồ thị mô phỏng thuật toán duyệt',
    inputSchema: inputSchema, createInput: G.createInput, parseInput: G.parseInput,
    parseTarget: G.parseTarget, pickTarget: G.pickTarget, makeInput: G.makeInput,
    sizeOf: function (data) { return data.n; },
    initState: initState, applyStep: applyStep, cloneState: cloneState,
    statKeys: statKeys, legend: legend,
    infoFields: [{ key: 'shortestPath', label: 'Đường đi ngắn nhất', summary: true }],
    resultColumn: resultColumn,
    stepTypes: ['visit', 'push', 'pop', 'edge', 'done'],
    stepFilters: stepFilters,
    test: AS.graphTest
  });
})(window.AlgoSim);
