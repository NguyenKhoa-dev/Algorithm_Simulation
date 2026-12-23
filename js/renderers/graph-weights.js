/* Nhãn trọng số trên cạnh đồ thị (AlgoSim.graphWeights): đặt tất định tránh chồng nhau và tránh đỉnh, vẽ sau cạnh, trước đỉnh. */
(function (AS) {
  'use strict';

  const FONT = '"Be Vietnam Pro", sans-serif';
  const TRY_T = [0.5, 0.4, 0.6, 0.3, 0.7, 0.25, 0.75, 0.2, 0.8]; // tham số t tính từ edges[k][0]
  
  // Điểm ở tham số t trên cạnh from → to (cạnh cong hai chiều: trên đường cong như renderer cạnh)
  function pointAt(from, to, t, curved) {
    const dx = to[0] - from[0];
    const dy = to[1] - from[1];
    if (!curved) return [from[0] + dx * t, from[1] + dy * t];
    const len = Math.hypot(dx, dy) || 1;
    const off = Math.min(16, Math.max(8, 0.18 * len));
    const cx = (from[0] + to[0]) / 2 - dy / len * off;
    const cy = (from[1] + to[1]) / 2 + dx / len * off;
    const a = (1 - t) * (1 - t);
    const b = 2 * t * (1 - t);
    return [a * from[0] + b * cx + t * t * to[0], a * from[1] + b * cy + t * t * to[1]];
  }

  function farFrom(p, list, d) {
    return list.every(function (q) { return Math.hypot(p[0] - q[0], p[1] - q[1]) >= d; });
  }

  // Bán kính viên nhãn theo cỡ đỉnh
  function labelRadius(r) { return r >= 11 ? 8 : 7; }

  // Vị trí nhãn của mọi cạnh (duyệt k tăng dần): t đầu tiên cách nhãn đã đặt ≥ 2·radius + 1 và cách mọi tâm đỉnh ≥ r + radius + 1;
  // không có chỗ hợp lệ thì null (ẩn nhãn cạnh đó). Kết quả cùng độ dài edges.
  function place(s, pts, r) {
    const rad = labelRadius(r);
    const both = {};
    if (s.directed) s.edges.forEach(function (e) { both[e[0] + '-' + e[1]] = true; });
    const placed = [];
    return s.edges.map(function (e) {
      const curved = !!both[e[1] + '-' + e[0]];
      const spots = TRY_T.map(function (t) { return pointAt(pts[e[0]], pts[e[1]], t, curved); });
      const pick = spots.filter(function (p) { return farFrom(p, placed, 2 * rad + 1) && farFrom(p, pts, r + rad + 1); })[0];
      if (pick) placed.push(pick);
      return pick || null;
    });
  }

  // Vẽ viên số trọng số; ẩn khi đỉnh quá nhỏ (r < 8)
  function paint(ctx, c, s, pts, r) {
    if (r < 8 || !s.weights) return;
    const big = r >= 11;
    const radius = labelRadius(r);
    ctx.font = '600 ' + (big ? 11 : 10) + 'px ' + FONT;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.setLineDash([]);
    ctx.globalAlpha = 1;
    place(s, pts, r).forEach(function (p, k) {
      if (!p) return; // nhãn bị ẩn do không còn chỗ
      ctx.beginPath();
      ctx.arc(p[0], p[1], radius, 0, Math.PI * 2);
      ctx.fillStyle = c.weightBg;
      ctx.fill();
      ctx.lineWidth = 1;
      ctx.strokeStyle = c.edge;
      ctx.stroke();
      ctx.fillStyle = c.weightText;
      ctx.fillText(String(s.weights[k]), p[0], p[1] + 0.5);
    });
  }

  AS.graphWeights = { place: place, paint: paint };
})(window.AlgoSim);
