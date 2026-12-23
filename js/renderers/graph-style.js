/* Màu và cách vẽ đỉnh đồ thị theo bài toán (AlgoSim.graphStyle): đọc token màu, trạng thái đỉnh, viên nhãn. */
(function (AS) {
  'use strict';

  const FONT = '"Be Vietnam Pro", sans-serif';
  const clamp = function (v, lo, hi) { return Math.min(hi, Math.max(lo, v)); };
  const TOKENS = {
    unvisited: ['--graph-node-unvisited', '--bar-default'], frontier: ['--graph-node-frontier', '--bar-compare'],
    current: ['--graph-node-current', '--bar-compare'], finished: ['--graph-node-finished', '--bar-sorted'],
    unreachable: ['--graph-node-unreachable', '--bar-eliminated'], stuck: ['--graph-node-stuck', '--graph-node-unreachable'],
    text: ['--graph-node-text', '--bar-text'], textOn: ['--graph-node-text-on', '--canvas-bg'], start: ['--graph-start', '--bar-text'],
    edge: ['--graph-edge', '--bar-default'], examined: ['--graph-edge-examined', '--bar-text'],
    active: ['--graph-edge-active', '--bar-compare'], tree: ['--graph-edge-tree', '--bar-sorted'],
    cycle: ['--graph-edge-cycle', '--graph-edge-active'], sideA: ['--graph-side-a', '--bar-compare'], sideB: ['--graph-side-b', '--bar-sorted'],
    mst: ['--graph-edge-mst', '--graph-edge-tree'], rejected: ['--graph-edge-rejected', '--graph-edge-examined'],
    pq: ['--graph-edge-pq', '--graph-node-frontier'], weightText: ['--graph-weight-text', '--graph-node-text'],
    weightBg: ['--graph-weight-bg', '--canvas-bg']
  };

  // Đọc màu từ token CSS; token rỗng thì dùng token --bar-* gần nghĩa. comp: 8 màu thành phần
  function readColors() {
    const cs = getComputedStyle(document.documentElement);
    const get = function (name) { return cs.getPropertyValue(name).trim(); };
    const c = { bg: get('--canvas-bg'), barText: get('--bar-text'), comp: [] };
    Object.keys(TOKENS).forEach(function (k) { c[k] = get(TOKENS[k][0]) || get(TOKENS[k][1]) || c.barText; });
    for (let i = 1; i <= 8; i++) c.comp.push(get('--graph-comp-' + i) || c.finished);
    return c;
  }

  // Prim: current > trong cây > ứng viên (đầu v chưa trong cây của một mục PQ) > chưa thăm
  function mstPrimStatus(s, v) {
    if (s.current === v) return 'current';
    if (s.orderOf[v] >= 0) return 'finished';
    return s.pq.some(function (x) { return x[2] === v; }) ? 'frontier' : 'unvisited';
  }

  // Trạng thái đỉnh: current > frontier > đã thăm > (khi done) không tới được / kẹt > chưa thăm
  function nodeStatus(s, v) {
    if (s.task === 'mst-kruskal') return s.comp[v] > 0 ? 'finished' : 'unvisited';
    if (s.task === 'mst-prim') return mstPrimStatus(s, v);
    if (s.current === v) return 'current';
    if (s.frontier.indexOf(v) >= 0) return 'frontier';
    if (s.orderOf[v] >= 0) return 'finished';
    if (!s.done) return 'unvisited';
    if (!s.wholeGraph) return 'unreachable';
    return s.cycle === null ? 'stuck' : 'unvisited';
  }

  // Màu nhóm (thành phần / phía) của đỉnh đã thăm; null nếu bài toán không tô theo nhóm
  function groupColor(c, s, v) {
    if (s.task === 'mst-kruskal') return s.comp[v] > 0 ? c.comp[(s.comp[v] - 1) % 8] : null;
    if (s.orderOf[v] < 0) return null;
    if (s.task === 'components') return c.comp[(s.comp[v] - 1) % 8];
    if (s.task === 'bipartite') return s.depth[v] % 2 === 0 ? c.sideA : c.sideB;
    return null;
  }

  // Viên nhãn: chữ nhật (thứ tự thăm / nhãn thành phần / A, B), chữ nhật viền (bậc vào), tròn (vị trí trong L)
  function pill(ctx, c, text, x, y, shape) {
    ctx.font = 'bold 10px ' + FONT;
    const w = ctx.measureText(text).width + 6;
    ctx.globalAlpha = 0.9;
    ctx.fillStyle = c.bg;
    if (shape === 'circle') { ctx.beginPath(); ctx.arc(x, y, Math.max(6.5, w / 2), 0, Math.PI * 2); ctx.fill(); } else ctx.fillRect(x - w / 2, y - 6, w, 12);
    ctx.globalAlpha = 1;
    if (shape === 'box') { ctx.strokeStyle = c.unvisited; ctx.lineWidth = 1; ctx.strokeRect(x - w / 2, y - 6, w, 12); }
    ctx.fillStyle = c.text;
    ctx.fillText(text, x, y + 0.5);
  }

  function badge(ctx, c, s, v, p, r) {
    const x = p[0] + 0.75 * r;
    const y = p[1] - 0.85 * r;
    if (s.task === 'topo-kahn') {
      const at = s.popped.indexOf(v);
      if (at >= 0) pill(ctx, c, String(at + 1), x, y, 'circle'); else pill(ctx, c, String(s.indeg[v]), x, y, 'box');
    } else if (s.task === 'mst-kruskal') {
      if (s.comp[v] > 0) pill(ctx, c, String(s.comp.indexOf(s.comp[v])), x, y, 'rect'); // đại diện = đỉnh nhỏ nhất của tập
    } else if (s.orderOf[v] >= 0) {
      const text = s.task === 'components' ? String(s.comp[v]) : s.task === 'bipartite' ? (s.depth[v] % 2 === 0 ? 'A' : 'B') : String(s.orderOf[v] + 1);
      pill(ctx, c, text, x, y, 'rect');
    }
  }

  function paintNode(ctx, c, s, v, p, r) {
    const st = nodeStatus(s, v);
    const group = groupColor(c, s, v);
    const solid = group !== null || st === 'finished' || st === 'current';
    ctx.beginPath();
    ctx.arc(p[0], p[1], r, 0, Math.PI * 2);
    ctx.fillStyle = group || (solid ? c[st] : c.bg);
    ctx.fill();
    if (st === 'frontier' || st === 'stuck') { ctx.globalAlpha = st === 'stuck' ? 0.25 : 0.22; ctx.fillStyle = c[st]; ctx.fill(); ctx.globalAlpha = 1; }
    ctx.strokeStyle = st === 'current' ? c.start : (group && st === 'finished' ? group : c[st]);
    ctx.lineWidth = st === 'current' ? 3 : st === 'frontier' ? 2.5 : st === 'unreachable' || st === 'stuck' ? 2 : 1.5;
    ctx.setLineDash(st === 'frontier' ? [4, 3] : st === 'unreachable' ? [1.5, 3] : []);
    ctx.stroke();
    ctx.setLineDash([]);
    if (st === 'stuck') { ctx.beginPath(); ctx.arc(p[0], p[1], r + 3, 0, Math.PI * 2); ctx.stroke(); }
    if (st === 'unreachable') {
      ctx.beginPath();
      ctx.moveTo(p[0] - r * 0.7, p[1] + r * 0.7);
      ctx.lineTo(p[0] + r * 0.7, p[1] - r * 0.7);
      ctx.stroke();
    }
    if (r >= 8) paintLabel(ctx, c, s, v, p, r, solid, st);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    if (r >= 10) badge(ctx, c, s, v, p, r);
  }

  // Số hiệu đỉnh; đỉnh phía B khi r < 10 có thêm vạch dưới chữ (không có viên nhãn A/B)
  function paintLabel(ctx, c, s, v, p, r, solid, st) {
    const size = clamp(0.95 * r, 8, 13);
    ctx.font = 'bold ' + size + 'px ' + FONT;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.globalAlpha = st === 'unreachable' ? 0.6 : 1;
    ctx.fillStyle = solid ? c.textOn : c.text;
    ctx.fillText(String(v), p[0], p[1] + 0.5);
    if (r < 10 && s.task === 'bipartite' && s.orderOf[v] >= 0 && s.depth[v] % 2 === 1) {
      const w = ctx.measureText(String(v)).width;
      ctx.fillRect(p[0] - w / 2, p[1] + size * 0.5 + 1, w, 1.5);
    }
    ctx.globalAlpha = 1;
  }

  AS.graphStyle = { readColors: readColors, paintNode: paintNode };
})(window.AlgoSim);
