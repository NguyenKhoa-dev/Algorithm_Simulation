'use strict';
/* W9: nhãn trọng số không chồng nhau và không đè đỉnh ở Thưa/Cây/Lưới/DAG (spec đợt §10 W9, design §2). Tính thuần bằng AS.graphLayout/graphWeights/graphStrip
   (không cần DOM). Khung: xem đơn desktop 888×334, khung so sánh 3 cột 262×150 (kích thước đo từ ảnh chụp thật). Nhãn ẩn (r < 8) thì bỏ qua. */

const FRAMES = [['xem đơn n=8', 888, 334, 8], ['so sánh 262×150 n=8', 262, 150, 8], ['xem đơn n=16', 888, 334, 16]];
const KINDS = ['sparse', 'tree', 'grid', 'dag'];

function measure(AS, kind, n, w, h) {
  const cat = AS.getCategory('graph');
  const r = { labels: 0, shown: 0, pairs: 0, onNode: 0, hidden: 0, badLen: 0, nondet: 0, ex: [] };
  for (let seed = 1; seed <= 30; seed++) {
    const d = cat.createInput({ size: n, kind: kind }, AS.utils.createRng(seed));
    const inp = cat.makeInput(d, 0, { directed: false });
    const s = cat.initState(inp, AS.get('prim'));
    const lay = AS.graphLayout.layout(inp.pos, w, h - AS.graphStrip.height(s, h), false);
    if (lay.r < 8) { r.hidden++; continue; }
    const rad = lay.r >= 11 ? 8 : 7;
    const pl = AS.graphWeights.place(s, lay.pts, lay.r);
    if (!Array.isArray(pl) || pl.length !== s.edges.length) r.badLen++;
    if (JSON.stringify(pl) !== JSON.stringify(AS.graphWeights.place(s, lay.pts, lay.r))) r.nondet++;
    r.labels += s.edges.length;
    pl.forEach(function (p, i) {
      if (!p) return;
      r.shown++;
      for (let j = i + 1; j < pl.length; j++) if (pl[j] && Math.hypot(p[0] - pl[j][0], p[1] - pl[j][1]) < 2 * rad - 0.01) { r.pairs++; if (r.ex.length < 2) r.ex.push('seed ' + seed + ': nhãn ' + i + '/' + j + ' chồng nhau'); }
      lay.pts.forEach(function (q, v) { if (Math.hypot(p[0] - q[0], p[1] - q[1]) < lay.r + rad - 0.01) { r.onNode++; if (r.ex.length < 2) r.ex.push('seed ' + seed + ': nhãn ' + i + ' đè đỉnh ' + v); } });
    });
  }
  return r;
}

function run(T, env) {
  FRAMES.forEach(function (f, idx) {
    const bad = [];
    const rate = [];
    KINDS.forEach(function (k) {
      const m = measure(env.AS, k, f[3], f[1], f[2]);
      rate.push(k + ' ' + (m.labels ? Math.round(100 * m.shown / m.labels) : 0) + '%');
      if (f[1] === 888 && f[3] === 8 && m.shown !== m.labels) bad.push(k + ': xem đơn n=8 chỉ hiện ' + m.shown + '/' + m.labels + ' nhãn (đòi 100%)');
      if (m.badLen > 0) bad.push(k + ': place trả mảng sai độ dài edges');
      if (m.nondet > 0) bad.push(k + ': place không tất định');
      if (m.pairs + m.onNode > 0) bad.push(k + ': ' + m.pairs + ' cặp nhãn chồng nhau, ' + m.onNode + ' nhãn đè đỉnh / ' + m.labels + ' nhãn (' + m.ex.join('; ') + ')');
    });
    T.check('W9-labels-' + (idx + 1), bad.length === 0, 'khung ' + f[0] + ', 30 seed × {Thưa, Cây, Lưới, DAG}: không nhãn hiện nào chồng/đè đỉnh; place đúng độ dài, tất định; tỉ lệ nhãn hiện: ' + rate.join(', ') + '. ' + bad.join(' | '));
  });
}

module.exports = { run: run, measure: measure };
