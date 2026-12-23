'use strict';
/* Kiểm thử state/applyStep/validateStep/tua và tham chiếu AS.graphRef của bài toán cây khung (v0.11.0: W5, W6, W7). */
const H = require('./harness');
const T2 = require('./graph2-tests');
const Ref = require('./graph2-ref');
const eq = H.eq;

const D = '\u2013';

// Áp danh sách step lên state mới của thuật toán id; trả state (fault = lỗi đầu tiên)
function applyList(AS, id, input, steps) {
  const cat = AS.getCategory('graph');
  const s = cat.initState(input, AS.get(id));
  steps.forEach(function (st) { cat.applyStep(s, st); });
  return s;
}
const vis = function (v, from) { return { type: 'visit', line: 4, v: v, from: from, msg: 'x' }; };
const edge = function (u, v) { return { type: 'edge', line: 14, u: u, v: v, msg: 'x' }; };
const acc = function (u, v, w) { return { type: 'accept', line: 10, u: u, v: v, w: w, msg: 'x' }; };
const rej = function (u, v, w) { return { type: 'reject', line: 8, u: u, v: v, w: w, msg: 'x' }; };

function validateTests(T, env) {
  const AS = env.AS, cat = AS.getCategory('graph');
  const inp = T2.fromText(AS, T2.W);
  const v = function (s) { return cat.test.validateStep(s, inp); };
  const rows = [
    ['accept đúng', v({ type: 'accept', line: 1, msg: 'x', u: 0, v: 2, w: 3 }) === null],
    ['reject đúng (hai chiều u>v)', v({ type: 'reject', line: 1, msg: 'x', u: 2, v: 0, w: 3 }) === null],
    ['accept thiếu w', v({ type: 'accept', line: 1, msg: 'x', u: 0, v: 2 }) !== null],
    ['accept sai w', v({ type: 'accept', line: 1, msg: 'x', u: 0, v: 2, w: 4 }) !== null],
    ['accept cạnh không tồn tại', v({ type: 'accept', line: 1, msg: 'x', u: 0, v: 5, w: 1 }) !== null],
    ['accept ngoài miền', v({ type: 'accept', line: 1, msg: 'x', u: 0, v: 9, w: 1 }) !== null],
    ['reject trường thừa', v({ type: 'reject', line: 1, msg: 'x', u: 0, v: 2, w: 3, ds: 'queue' }) !== null],
    ['reject thiếu u', v({ type: 'reject', line: 1, msg: 'x', v: 2, w: 3 }) !== null],
    ['edge không đổi', v({ type: 'edge', line: 1, msg: 'x', u: 0, v: 1 }) === null]
  ];
  const bad = rows.filter(function (r) { return !r[1]; }).map(function (r) { return r[0]; });
  T.check('W5-validate', bad.length === 0, 'validateStep accept/reject: ' + rows.length + ' ca (sai trường, sai w, cạnh không tồn tại, trường thừa). Sai: ' + (bad.join(' | ') || 'không'));
}

function faultTests(T, env) {
  const AS = env.AS, W = T2.fromText(AS, T2.W);
  const pre = [vis(0, null), edge(0, 1), edge(0, 2)];
  const has = function (s, part) { return s.fault !== null && s.fault.indexOf(part) >= 0; };
  const f = function (id, steps, inp) { return applyList(AS, id, inp || W, steps); };
  const rows = [
    ['hợp lệ: chuỗi đầu Prim không fault', f('prim', pre.concat([acc(0, 2, 3), vis(2, 0)])).fault === null],
    ['Prim: accept không phải min PQ', has(f('prim', pre.concat([acc(0, 1, 4)])), 'không phải cạnh nhỏ nhất của hàng đợi ưu tiên')],
    ['Prim: accept khi PQ rỗng', has(f('prim', [vis(0, null), acc(0, 1, 4)]), 'không phải cạnh nhỏ nhất')],
    ['Prim: reject không phải min', has(f('prim', pre.concat([rej(0, 1, 4)])), 'không phải cạnh nhỏ nhất')],
    ['Prim: thiếu visit sau accept', has(f('prim', pre.concat([acc(0, 2, 3), edge(0, 1)])), 'sau accept phải là visit')],
    ['Prim: visit sai from sau accept', has(f('prim', pre.concat([acc(0, 2, 3), vis(2, 1)])), 'visit')],
    ['Prim: visit gốc khi PQ khác rỗng', has(f('prim', pre.concat([vis(3, null)])), 'visit')],
    ['Prim: push không dùng', has(f('prim', [vis(0, null), { type: 'push', line: 1, v: 1, ds: 'queue', msg: 'x' }]), 'push: không dùng cho bài toán này')],
    ['Prim: pop không dùng', has(f('prim', [vis(0, null), { type: 'pop', line: 1, v: 0, ds: 'queue', msg: 'x' }]), 'pop: không dùng cho bài toán này')],
    ['Prim: cycle không dùng', has(f('prim', [vis(0, null), edge(0, 1), { type: 'cycle', line: 1, u: 0, v: 1, msg: 'x' }]), 'cycle: không dùng cho bài toán này')],
    ['Prim: w ≠ weights[k]', has(f('prim', pre.concat([acc(0, 2, 9)])), 'trọng số 9 khác trọng số cạnh 3')],
    ['Prim: reject khi v chưa thăm', has(f('prim', [vis(0, null), edge(0, 1), rej(0, 1, 4)]), 'reject')],
    ['BFS: accept không dùng', has(f('bfs', [acc(0, 1, 4)]), 'accept: không dùng cho bài toán này')],
    ['BFS: reject không dùng', has(f('bfs', [rej(0, 1, 4)]), 'reject: không dùng cho bài toán này')],
    ['Kruskal: visit không dùng', has(f('kruskal', [vis(0, null)]), 'visit')],
    ['Kruskal: sai thứ tự sorted', has(f('kruskal', [edge(0, 1)]), 'edge')],
    ['Kruskal: edge liên tiếp không quyết định', has(f('kruskal', [edge(1, 2), edge(1, 3)]), 'edge')],
    ['Kruskal: accept không đứng sau edge', has(f('kruskal', [acc(1, 2, 1)]), 'accept')],
    ['Kruskal: accept cùng tập', has(f('kruskal', [edge(1, 2), acc(1, 2, 1), edge(1, 3), acc(1, 3, 2), edge(0, 2), acc(0, 2, 3), edge(0, 1), acc(0, 1, 4)]), 'accept')],
    ['Kruskal: reject khác tập', has(f('kruskal', [edge(1, 2), rej(1, 2, 1)]), 'reject')],
    ['Kruskal: quyết định hai lần', has(f('kruskal', [edge(1, 2), acc(1, 2, 1), acc(1, 2, 1)]), 'accept')],
    ['Kruskal: edge sau khi đủ n−1 cạnh', has(f('kruskal', [edge(1, 2), acc(1, 2, 1), edge(1, 3), acc(1, 3, 2), edge(0, 2), acc(0, 2, 3), edge(0, 1), rej(0, 1, 4), edge(2, 3), rej(2, 3, 5), edge(2, 4), acc(2, 4, 6), edge(3, 4), rej(3, 4, 7), edge(3, 5), acc(3, 5, 8), edge(4, 5)]), 'edge')],
    ['Kruskal: chuỗi đúng không fault', f('kruskal', [edge(1, 2), acc(1, 2, 1), edge(1, 3), acc(1, 3, 2), edge(0, 2), acc(0, 2, 3), edge(0, 1), rej(0, 1, 4)]).fault === null]
  ];
  const bad = rows.filter(function (r) { return !r[1]; }).map(function (r) { return r[0]; });
  T.check('W5-apply', bad.length === 0, 'applyStep: ' + rows.length + ' luật fault/hợp lệ của Prim, Kruskal và type không dùng cho task khác. Sai: ' + (bad.join(' | ') || 'không'));
}

function stateTests(T, env) {
  const AS = env.AS, cat = AS.getCategory('graph'), bad = [];
  // pq luôn sắp (w,u,v); maxFrontier; nhãn tập ≤ 8; totalWeight/cursor theo từng step; tua = chạy thẳng
  T2.randomInputs(AS, 60, 9).forEach(function (inp, k) {
    ['prim', 'kruskal'].forEach(function (id) {
      const steps = T2.stepsOf(AS, id, inp);
      const s = cat.initState(inp, AS.get(id));
      const lt = function (a, b) { return a[0] - b[0] || a[1] - b[1] || a[2] - b[2]; };
      let tot = 0;
      const p = AS.createPlayer({ category: cat, steps: steps, initialState: cat.initState(inp, AS.get(id)) });
      steps.forEach(function (st, i) {
        cat.applyStep(s, st);
        if (st.type === 'accept') tot += st.w;
        for (let j = 1; j < s.pq.length; j++) if (lt(s.pq[j - 1], s.pq[j]) > 0) bad.push(id + '#' + k + ' pq không sắp ở step ' + i);
        if (s.totalWeight !== tot) bad.push(id + '#' + k + ' totalWeight step ' + i);
        if (id === 'kruskal' && Math.max.apply(null, [0].concat(s.comp)) > 8) bad.push(id + '#' + k + ' nhãn > 8');
        if (id === 'kruskal') {
          const same = s.comp.some(function (c, v) { return c > 0 && s.comp.indexOf(c) !== v; });
          if (same && s.mst.length === 0) bad.push('nhãn khi chưa nhận cạnh');
        }
      });
      // tua: nhảy tới các mốc khác nhau rồi so với chạy thẳng
      const idxs = [steps.length, 0, Math.floor(steps.length / 2), 1, steps.length, Math.max(0, steps.length - 3), 60 < steps.length ? 60 : steps.length];
      idxs.forEach(function (t) {
        p.seek(t);
        const ref = cat.initState(inp, AS.get(id));
        for (let i = 0; i < t; i++) cat.applyStep(ref, steps[i]);
        if (JSON.stringify(p.getState()) !== JSON.stringify(ref)) bad.push(id + '#' + k + ' tua ' + t + ' ≠ chạy thẳng');
      });
      const clone = cat.cloneState(s);
      if (JSON.stringify(clone) !== JSON.stringify(s) || (s.pq.length === 0 ? false : clone.pq[0] === s.pq[0]) || clone.mst === s.mst || clone.weights === s.weights || clone.sorted === s.sorted) bad.push(id + '#' + k + ' cloneState không sao sâu');
    });
  });
  // maxFrontier Prim: W = 5, W2 = 2, K = 4
  const mf = [T2.W, T2.W2, T2.K].map(function (t) { return T2.finalOf(AS, 'prim', T2.fromText(AS, t)).state.maxFrontier; });
  if (!eq(mf, [5, 2, 4])) bad.push('maxFrontier ' + mf);
  // Snapshot sao chép sâu pq: > 50 step (đồ thị dày 16) mà tua lùi/tới không đổi pq
  const dense = AS.getCategory('graph').makeInput(AS.getCategory('graph').createInput({ size: 16, kind: 'dense' }, AS.utils.createRng(3)), 0, { directed: false });
  const ds = T2.stepsOf(AS, 'prim', dense);
  const pl = AS.createPlayer({ category: cat, steps: ds, initialState: cat.initState(dense, AS.get('prim')) });
  pl.seek(120); const a = JSON.stringify(pl.getState()); pl.seek(30); pl.seek(120);
  if (a !== JSON.stringify(pl.getState()) || ds.length < 120) bad.push('snapshot pq (dày 16)');
  T.check('W6', bad.length === 0, 'state 120 lượt (60 đồ thị × 2): pq sắp (w,u,v) mỗi step, totalWeight từng bước, nhãn ≤ 8, tua nhiều mốc = chạy thẳng, cloneState sâu, maxFrontier 5/2/4, snapshot dày 16 (' + ds.length + ' step). ' + bad.slice(0, 3).join(' | '));
}

function refTests(T, env) {
  const AS = env.AS, R = AS.graphRef, bad = [];
  T2.randomInputs(AS, 300, 9).forEach(function (inp, k) {
    const p = Ref.prim(inp), q = Ref.kruskal(inp), tag = '#' + k + ' ';
    const msf = Ref.msfByPrimArray(inp);
    if (R.msfWeight(inp) !== msf) bad.push(tag + 'msfWeight ' + R.msfWeight(inp) + ' ≠ ' + msf);
    if (R.componentCount(inp) !== Ref.components(inp)) bad.push(tag + 'componentCount');
    const rp = R.prim(inp), rk = R.kruskal(inp);
    if (!eq(rp.order, p.order) || rp.maxPq !== p.maxPq || rp.accepted.length !== p.mst.length) bad.push(tag + 'graphRef.prim ≠ tham chiếu');
    if (!eq(rk.accepted.map(function (i) { return inp.edges[i].concat(inp.weights[i]); }), q.mst) || rk.examined.length !== q.examined) bad.push(tag + 'graphRef.kruskal ≠ tham chiếu');
    if (R.mstCertificate(inp, rk.accepted) !== null || R.mstCertificate(inp, rp.accepted) !== null) bad.push(tag + 'chứng nhận từ chối cây đúng');
    // Đột biến chứng nhận: bỏ một cạnh, thêm thừa, thay bằng cạnh nặng hơn
    if (rk.accepted.length > 0) {
      if (R.mstCertificate(inp, rk.accepted.slice(1)) === null) bad.push(tag + 'chứng nhận bỏ sót thiếu cạnh');
      if (R.mstCertificate(inp, rk.accepted.concat([rk.accepted[0]])) === null) bad.push(tag + 'chứng nhận bỏ sót cạnh trùng');
    }
    const extra = inp.edges.map(function (_, i) { return i; }).filter(function (i) { return rk.accepted.indexOf(i) < 0; });
    if (extra.length && R.mstCertificate(inp, rk.accepted.concat([extra[0]])) === null) bad.push(tag + 'chứng nhận bỏ sót thừa cạnh/chu trình');
    // Đổi một cạnh trong cây lấy cạnh nặng hơn (nếu tồn tại cây khung khác nặng hơn): chứng nhận phải bắt
    for (let a = 0; a < rk.accepted.length; a++) for (let b = 0; b < extra.length; b++) {
      const t = rk.accepted.slice(); t[a] = extra[b];
      const lab = []; for (let v = 0; v < inp.n; v++) lab.push(v);
      let ok = true;
      t.forEach(function (i) { const x = lab[inp.edges[i][0]], y = lab[inp.edges[i][1]]; if (x === y) ok = false; for (let v = 0; v < inp.n; v++) if (lab[v] === y) lab[v] = x; });
      const w = t.reduce(function (s, i) { return s + inp.weights[i]; }, 0);
      if (ok && w > msf && R.mstCertificate(inp, t) === null) bad.push(tag + 'chứng nhận bỏ sót cây nặng hơn (tổng ' + w + ' > ' + msf + ')');
    }
  });
  T.check('W7', bad.length === 0, 'AS.graphRef: msfWeight, componentCount, prim, kruskal khớp tham chiếu độc lập trên 300 đồ thị; mstCertificate chấp nhận cây đúng và bắt thiếu/thừa/trùng/cây nặng hơn. ' + bad.slice(0, 3).join(' | '));
}

// P7/K8: sửa tay chuỗi step làm hỏng ⇒ fault của applyStep hoặc verify phải báo lỗi
function tamperTests(T, env) {
  const AS = env.AS, cat = AS.getCategory('graph'), bad = [];
  const judge = function (id, inp, steps) {
    const f = applyList(AS, id, inp, steps);
    return f.fault !== null || !!cat.test.verify(inp, f) || !!AS.get(id).verify(inp, f);
  };
  const K4 = T2.fromText(AS, T2.K), W = T2.fromText(AS, T2.W);
  const pk = T2.stepsOf(AS, 'prim', K4), pw = T2.stepsOf(AS, 'prim', W), kw = T2.stepsOf(AS, 'kruskal', W), kk = T2.stepsOf(AS, 'kruskal', K4);
  const swap = function (a, i, j) { const b = a.slice(); const t = b[i]; b[i] = b[j]; b[j] = t; return b; };
  const idx = function (st, type, n) { let c = 0; for (let i = 0; i < st.length; i++) if (st[i].type === type && c++ === n) return i; return -1; };
  const clone = function (a) { return JSON.parse(JSON.stringify(a)); };
  const rows = [];
  rows.push(['hợp lệ không bị báo', !judge('prim', K4, pk) && !judge('kruskal', W, kw)]);
  // (a) Prim: đổi chỗ hai step reject cùng trọng số (K: reject 1 2 và reject 1 3)
  const r0 = idx(pk, 'reject', 0), r1 = idx(pk, 'reject', 1);
  rows.push(['Prim (a) đổi chỗ hai reject cùng trọng số', judge('prim', K4, swap(pk, r0, r1))]);
  // (b) Prim: bỏ một reject
  rows.push(['Prim (b) bỏ một reject', judge('prim', W, pw.filter(function (s, i) { return i !== idx(pw, 'reject', 0); }))]);
  // (c) Prim: nhận cạnh nặng hơn (W: accept 0 2 3 thay bằng accept 0 1 4)
  const c = clone(pw); const a0 = idx(c, 'accept', 0); c[a0].v = 1; c[a0].w = 4;
  rows.push(['Prim (c) nhận cạnh nặng hơn', judge('prim', W, c)]);
  // Kruskal: đảo hai cặp edge/quyết định
  const e0 = idx(kw, 'edge', 0), e1 = idx(kw, 'edge', 1);
  const sw = kw.slice(); sw[e0] = kw[e1]; sw[e0 + 1] = kw[e1 + 1]; sw[e1] = kw[e0]; sw[e1 + 1] = kw[e0 + 1];
  rows.push(['Kruskal: đảo hai cặp edge/quyết định', judge('kruskal', W, sw)]);
  const ac = clone(kw); ac[idx(ac, 'accept', 0)].type = 'reject';
  rows.push(['Kruskal: đổi accept thành reject', judge('kruskal', W, ac)]);
  const more = kw.slice(0, kw.length - 1).concat([{ type: 'edge', line: 4, u: 4, v: 5, msg: 'x' }, { type: 'reject', line: 6, u: 4, v: 5, w: 9, msg: 'x' }, kw[kw.length - 1]]);
  rows.push(['Kruskal: xét thừa cạnh sau khi đủ n−1 (bỏ dừng sớm)', judge('kruskal', W, more)]);
  const wr = clone(kk); wr[idx(wr, 'accept', 0)].w = 2;
  rows.push(['Kruskal: đổi w', judge('kruskal', K4, wr)]);
  rows.push(['Kruskal: bỏ một cặp quyết định', judge('kruskal', W, kw.filter(function (s, i) { return i !== e0 && i !== e0 + 1; }))]);
  const lab = bad;
  rows.forEach(function (r) { if (!r[1]) lab.push(r[0]); });
  T.check('P7-K8-tamper', lab.length === 0, 'sửa tay chuỗi step (' + rows.length + ' ca: Prim đổi chỗ reject cùng w / bỏ reject / nhận cạnh nặng; Kruskal đảo cặp, accept→reject, xét thừa, đổi w, bỏ cặp) đều bị fault/verify bắt, chuỗi gốc không bị báo. Sai: ' + (lab.join(' | ') || 'không'));
}

module.exports = { tamperTests: tamperTests, validateTests: validateTests, faultTests: faultTests, stateTests: stateTests, refTests: refTests, D: D };
