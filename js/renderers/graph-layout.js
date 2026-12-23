/* Bố cục canvas đồ thị (AlgoSim.graphLayout): ánh xạ tọa độ [0, 1]² vào khung vẽ và chọn bán kính đỉnh. */
(function (AS) {
  'use strict';

  const clamp = function (v, lo, hi) { return Math.min(hi, Math.max(lo, v)); };

  // Ánh xạ pos [0,1]² vào hộp (w × h) với lề m (lề trên mt riêng); tỉ lệ hộp trong [1/1.6, 1.6], căn giữa vùng còn lại
  function mapPoints(pos, width, areaH, m, mt) {
    const availH = Math.max(1, areaH - mt - m);
    let w = Math.max(1, width - 2 * m);
    let h = availH;
    if (w / h > 1.6) w = 1.6 * h; else if (w / h < 1 / 1.6) h = 1.6 * w;
    h = Math.min(h, availH);
    const x0 = width / 2 - w / 2;
    const y0 = mt + (availH - h) / 2;
    return pos.map(function (p) { return [x0 + p[0] * w, y0 + p[1] * h]; });
  }

  // Lề trên: có vòng đỉnh bắt đầu + chữ "s" (cao tới ~0.75·(r+4)+9 so với tâm) thì chừa thêm khoảng thở
  // gap = clamp(0.06 · areaH, 6, 18); khung nhỏ co gap, không thấp hơn lề thường r + 6. Không có vòng thì chỉ r + 6
  function topMargin(r, areaH, ring) {
    if (!ring) return r + 6;
    const gap = clamp(0.06 * areaH, 6, 18);
    return Math.max(r + 6, 0.75 * (r + 4) + 9 + gap);
  }

  function minDistance(pts) {
    let d = Infinity;
    for (let i = 0; i < pts.length; i++) {
      for (let j = i + 1; j < pts.length; j++) d = Math.min(d, Math.hypot(pts[i][0] - pts[j][0], pts[i][1] - pts[j][1]));
    }
    return d;
  }

  // Bán kính đỉnh r = clamp(0.38 · d_min, 5, 16); lặp vài lần vì lề phụ thuộc r. ring: có vẽ vòng đỉnh bắt đầu không
  function layout(pos, width, areaH, ring) {
    let r = 16;
    for (let i = 0; i < 3; i++) {
      const d = minDistance(mapPoints(pos, width, areaH, r + 6, topMargin(r, areaH, ring)));
      r = clamp(0.38 * (d === Infinity ? 100 : d), 5, 16);
    }
    return { r: r, pts: mapPoints(pos, width, areaH, r + 6, topMargin(r, areaH, ring)) };
  }

  AS.graphLayout = { layout: layout };
})(window.AlgoSim);
