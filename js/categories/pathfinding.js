/* Nhóm Tìm đường (lưới ô vuông): dữ liệu đầu vào, bộ đếm, legend, bộ lọc, thông tin, cột kết quả. */
(function (AS) {
  'use strict';

  const inputSchema = {
    size: { label: 'Số cột', min: 9, max: 41, step: 2, default: 21 },
    kinds: [
      { id: 'empty', label: 'Trống' }, { id: 'walls', label: 'Tường ngẫu nhiên' }, { id: 'maze', label: 'Mê cung' },
      { id: 'terrain', label: 'Địa hình có chi phí' }, { id: 'blocked', label: 'Không có đường' }
    ],
    defaultKind: 'walls',
    manual: {
      label: 'Nhập tay', placeholder: 'VD: S..#/.#../...E', inputMode: 'text', inputLabel: 'Nhập lưới',
      inputHint: 'Mỗi hàng là một dãy ký tự, các hàng cách nhau bởi dấu /. S = bắt đầu, E = đích, # = tường, . = ô trống, ' +
        'chữ số 2–9 = ô có chi phí cao (1 như ô trống). Tối đa 25 hàng × 41 cột.'
    }
  };

  const statKeys = [
    { key: 'closed', label: 'Ô đã duyệt', dom: 'closed', inc: { close: 1 } },
    { key: 'checks', label: 'Ô kề đã xét', dom: 'checks', inc: { check: 1 } },
    { key: 'opens', label: 'Lượt vào tập mở', dom: 'opens', inc: { open: 1 } }
  ];

  // key ánh xạ swatch trong CSS (data-token); tag: chỉ hiện khi thuật toán khai báo legendTags chứa tag đó
  const legend = [
    { key: 'cell-empty', label: 'Ô trống' }, { key: 'cell-wall', label: 'Tường' },
    { key: 'cell-cost', label: 'Ô chi phí cao (số = chi phí)' }, { key: 'cell-open', label: 'Trong tập mở (chờ duyệt)' },
    { key: 'cell-closed', label: 'Đã duyệt' }, { key: 'cell-current', label: 'Ô đang duyệt' },
    { key: 'cell-check', label: 'Ô kề đang xét' }, { key: 'cell-path', label: 'Đường đi tìm được' },
    { key: 'cell-start', label: 'Bắt đầu (S)' }, { key: 'cell-goal', label: 'Đích (E)' },
    { key: 'cell-num-g', label: 'Số trên ô: g (từ S)', tag: 'label-g' },
    { key: 'cell-num-f', label: 'Số trên ô: f = g + h', tag: 'label-f' },
    { key: 'cell-num-h', label: 'Số trên ô: h (Manhattan tới E)', tag: 'label-h' }
  ];

  const stepFilters = [
    { id: 'expand', label: 'Duyệt ô', types: ['close', 'skip'] },
    { id: 'open', label: 'Tập mở', types: ['open'] },
    { id: 'check', label: 'Xét ô kề', types: ['check'] },
    { id: 'result', label: 'Kết quả', types: ['found', 'notFound', 'path', 'done'] }
  ];

  const found = function (s) { return s.outcome === 'found'; };

  // Kết luận so chi phí đường đi tìm được với chi phí nhỏ nhất thật
  function conclusion(s) {
    if (!found(s)) return 'Không có đường';
    return s.pathCost === s.bestCost ? 'Tối ưu' : 'Không tối ưu (nhỏ nhất ' + s.bestCost + ')';
  }

  const resultColumn = [
    {
      label: 'Chi phí đường đi',
      value: function (s) { return found(s) ? s.pathCost : -1; },
      text: function (s) { return found(s) ? String(s.pathCost) : '—'; }
    },
    {
      label: 'Số ô trên đường',
      value: function (s) { return found(s) ? s.path.length : -1; },
      text: function (s) { return found(s) ? String(s.path.length) : '—'; }
    },
    { label: 'Kết luận', text: conclusion }
  ];

  AS.registerCategory({
    id: 'pathfinding', name: 'Tìm đường', icon: 'route', renderer: 'grid-cells', enabled: true,
    canvasLabel: 'Lưới ô vuông mô phỏng thuật toán tìm đường',
    inputSchema: inputSchema, createInput: AS.gridGen.createInput, parseInput: AS.gridData.parseInput,
    sizeOf: function (data) { return data.cols; },
    initState: AS.gridState.initState, applyStep: AS.gridState.applyStep, cloneState: AS.gridState.cloneState,
    statKeys: statKeys, legend: legend,
    infoFields: [
      { key: 'weighted', label: 'Dùng chi phí ô' },
      { key: 'optimal', label: 'Bảo đảm chi phí nhỏ nhất', summary: true },
      { key: 'heuristic', label: 'Dùng heuristic' }
    ],
    resultColumn: resultColumn,
    stepTypes: ['open', 'close', 'skip', 'check', 'found', 'notFound', 'path', 'done'],
    stepFilters: stepFilters,
    test: AS.gridTest
  });
})(window.AlgoSim);
