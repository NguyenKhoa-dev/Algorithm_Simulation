'use strict';
/* Kiểm thử registry, stats, Player, Clock (spec §10 B-E). */
const H = require('./harness');
const X = require('./expected');
const V = require('./version');

function throwsWith(fn, needle) {
  try { fn(); } catch (e) { return needle ? String(e.message).indexOf(needle) >= 0 : true; }
  return false;
}

// Mẫu thuật toán hợp lệ để biến đổi
function validAlgo(AS, over) {
  const a = Object.assign({
    id: 'fake-x', category: 'sorting', name: 'X', description: 'd',
    complexity: { best: 'a', avg: 'b', worst: 'c', space: 'd' }, stable: true, inPlace: true,
    pseudocode: ['x'], run: function* () { yield { type: 'done', line: null, msg: 'ok' }; }
  }, over || {});
  return a;
}

function mkPlayer(AS, algoId, input) {
  const cat = AS.getCategory('sorting');
  const r = AS.utils.collectSteps(AS.get(algoId), input);
  return AS.createPlayer({ category: cat, steps: r.steps, initialState: cat.initState(input) });
}

function registryTests(T, env) {
  const AS = env.AS;
  const cats = AS.listCategories();
  T.check('8', H.eq(cats.map(function (c) { return c.id; }), ['sorting', 'searching', 'graph', 'pathfinding']) &&
    H.eq(cats.map(function (c) { return c.enabled; }), [true, false, false, false]) &&
    H.eq(cats.slice(1).map(function (c) { return c.name + '/' + c.icon; }), ['Tìm kiếm/search', 'Đồ thị/network', 'Tìm đường/route']),
    JSON.stringify(cats.map(function (c) { return [c.id, c.enabled, c.name, c.icon]; })));
  T.check('9', H.eq(AS.listByCategory('sorting').map(function (a) { return a.id; }), ['bubble-sort', 'quick-sort', 'cocktail-sort', 'selection-sort', 'insertion-sort', 'shell-sort']) &&
    AS.listByCategory('nope').length === 0, 'listByCategory(sorting)=' + AS.listByCategory('sorting').map(function (a) { return a.id; }));
  const dupA = AS.get('bubble-sort');
  const dupC = AS.getCategory('sorting');
  T.check('10', throwsWith(function () { AS.register(dupA); }, 'bubble-sort') &&
    throwsWith(function () { AS.registerCategory({ id: 'sorting', name: 'x', icon: 'x', enabled: false }); }), 'đăng ký trùng ném Error');
  void dupC;
  const bad = [
    ['nhóm không tồn tại', { category: 'khong-co' }], ['thiếu run', { run: undefined }],
    ['run không phải generator', { run: function () { return []; } }],
    ['pseudocode 16 dòng', { pseudocode: new Array(16).fill('x') }]
  ];
  const results = bad.map(function (b) { return b[0] + ':' + throwsWith(function () { AS.register(validAlgo(AS, b[1])); }); });
  T.check('11', results.every(function (r) { return /true$/.test(r); }), results.join('; '));
  T.check('12', AS.get('khong-co') === null && AS.getCategory('khong-co') === null &&
    typeof AS.getRenderer('array-bars').create === 'function', 'get/getCategory null; renderer.create là hàm');
  T.check('49', AS.VERSION === V.VERSION && /^\d+\.\d+\.\d+$/.test(AS.VERSION), 'AlgoSim.VERSION=' + AS.VERSION + ' (kỳ vọng ' + V.VERSION + ')');
}

function statsTests(T, env) {
  const AS = env.AS;
  const cat = AS.getCategory('sorting');
  const keys = cat.statKeys;
  const orderOk = H.eq(keys.map(function (k) { return k.key + '|' + k.label; }),
    ['comparisons|So sánh', 'swaps|Hoán đổi', 'writes|Ghi', 'accesses|Truy cập mảng']);
  const table = { compare: [1, 0, 0, 2], swap: [0, 1, 2, 4], set: [0, 0, 1, 1], pivot: [0, 0, 0, 0], markSorted: [0, 0, 0, 0], range: [0, 0, 0, 0], done: [0, 0, 0, 0] };
  const bad = [];
  Object.keys(table).forEach(function (t) {
    const c = AS.stats.create(keys);
    AS.stats.apply(c, keys, { type: t });
    if (!H.eq(Object.keys(c).map(function (k) { return c[k]; }), table[t])) bad.push(t + '=' + JSON.stringify(c));
  });
  T.check('13', orderOk && bad.length === 0, orderOk ? (bad.join(';') || 'bảng tăng đúng cho 7 loại step') : 'sai thứ tự/nhãn statKeys');
  const b = mkPlayer(AS, 'bubble-sort', X.BUBBLE_INPUT);
  const q = mkPlayer(AS, 'quick-sort', X.QUICK_INPUT);
  T.check('14', b.total === 21 && H.eq(b.getFinalStats(), X.BUBBLE_FINAL) && q.total === 29 && H.eq(q.getFinalStats(), X.QUICK_FINAL),
    'bubble total=' + b.total + ' ' + JSON.stringify(b.getFinalStats()) + '; quick total=' + q.total + ' ' + JSON.stringify(q.getFinalStats()));
}

function playerTests(T, env) {
  const AS = env.AS;
  const cat = AS.getCategory('sorting');
  const input = X.BUBBLE_INPUT;
  const p = mkPlayer(AS, 'bubble-sort', input);
  const zero = AS.stats.create(cat.statKeys);
  T.check('15', p.index === 0 && p.currentStep() === null && H.eq(p.getState(), cat.initState(input)) && H.eq(p.getStats(), zero), 'bước 0 đúng');

  const steps = AS.utils.collectSteps(AS.get('bubble-sort'), input).steps;
  const ref = cat.initState(input);
  const stats = AS.stats.create(cat.statKeys);
  steps.forEach(function (s) { cat.applyStep(ref, s); AS.stats.apply(stats, cat.statKeys, s); });
  p.seek(p.total);
  T.check('16', H.eq(p.getState(), ref) && H.eq(p.getStats(), stats) && H.eq(p.getStats(), p.getFinalStats()), 'seek(total) khớp áp tuần tự');

  // 17: Bubble reversed 60, 50 cặp ngẫu nhiên
  const rng = AS.utils.createRng(777);
  const big = AS.getCategory('sorting').createInput({ size: 60, kind: 'reversed' });
  const pb = mkPlayer(AS, 'bubble-sort', big);
  let badSeek = null;
  let badBack = null;
  for (let r = 0; r < 50; r++) {
    const k = AS.utils.randomInt(rng, 0, pb.total);
    const m = AS.utils.randomInt(rng, 0, pb.total);
    const fresh = mkPlayer(AS, 'bubble-sort', big);
    for (let i = 0; i < m; i++) fresh.stepForward();
    pb.seek(k);
    pb.seek(m);
    if (!H.eq(pb.getState(), fresh.getState()) || !H.eq(pb.getStats(), fresh.getStats())) badSeek = badSeek || ('k=' + k + ' m=' + m);
    pb.seek(Math.max(k, m));
    const lo = Math.min(k, m);
    const fr2 = mkPlayer(AS, 'bubble-sort', big);
    for (let i = 0; i < lo; i++) fr2.stepForward();
    while (pb.index > lo) pb.stepBack();
    if (!H.eq(pb.getState(), fr2.getState()) || !H.eq(pb.getStats(), fr2.getStats())) badBack = badBack || ('từ ' + Math.max(k, m) + ' về ' + lo);
  }
  T.check('17', !badSeek && !badBack && pb.total > 3000, 'total=' + pb.total + ', seek lỗi: ' + badSeek + ', stepBack lỗi: ' + badBack);

  const p2 = mkPlayer(AS, 'bubble-sort', input);
  const a = p2.seek(-5);
  const b = p2.seek(p2.total + 10);
  const snapS = JSON.stringify(p2.getState());
  const f = p2.stepForward();
  const same = JSON.stringify(p2.getState()) === snapS;
  p2.seek(0);
  const s0 = JSON.stringify(p2.getState());
  const bk = p2.stepBack();
  T.check('18', a === 0 && b === p2.total && f === false && same && bk === false && JSON.stringify(p2.getState()) === s0,
    'seek(-5)=' + a + ', seek(total+10)=' + b + ', stepForward cuối=' + f + ', stepBack ở 0=' + bk);

  const stepsBefore = JSON.stringify(steps);
  const init = cat.initState(input);
  const initBefore = JSON.stringify(init);
  const p3 = AS.createPlayer({ category: cat, steps: steps, initialState: init });
  [10, 3, 21, 0, 15, 7].forEach(function (k) { p3.seek(k); });
  T.check('19', JSON.stringify(steps) === stepsBefore && JSON.stringify(init) === initBefore, 'steps và initialState không đổi sau seek');
}

function clockTests(T, env) {
  const AS = env.AS;
  const b = mkPlayer(AS, 'bubble-sort', X.BUBBLE_INPUT);
  const q = mkPlayer(AS, 'quick-sort', X.QUICK_INPUT);
  const clock = AS.createClock({ speed: 20 });
  const seq = [clock.status()];
  let ends = 0;
  clock.on('end', function () { ends++; });
  clock.setPlayers([b, q]);
  seq.push(clock.status());
  const max = clock.maxTime;
  clock.seek(25);
  const a1 = [b.index, q.index];
  clock.stepBack();
  const a2 = [clock.time, b.index, q.index];
  clock.seek(29);
  T.check('20', max === 29 && H.eq(a1, [21, 25]) && H.eq(a2, [24, 21, 24]) && clock.status() === 'ended' && ends === 1,
    'maxTime=' + max + ', seek(25)->' + a1 + ', stepBack->' + a2 + ', status=' + clock.status() + ', end x' + ends);

  clock.reset();
  clock.stepForward();
  seq.push(clock.status());
  clock.seek(29);
  seq.push(clock.status());
  // play khi ended phải về 0 rồi chạy
  clock.play();
  const afterPlay = [clock.time, clock.status()];
  env.pump(160);
  const adv = clock.time;
  clock.pause();
  T.check('21', H.eq(seq, ['empty', 'ready', 'paused', 'ended']) && afterPlay[0] === 0 && afterPlay[1] === 'playing' && adv > 0 && adv < 29,
    'status: ' + seq.join('>') + '; play() lúc ended: time=' + afterPlay[0] + ' ' + afterPlay[1] + '; sau 160ms time=' + adv);

  const sp = [0, 500, 37.6].map(function (v) { clock.setSpeed(v); return clock.getSpeed(); });
  T.check('22', H.eq(sp, [1, 200, 38]), 'setSpeed(0,500,37.6) -> ' + sp);

  // 23 (mô phỏng): 10 bước/giây trong 3 giây ~ 30
  const big = mkPlayer(AS, 'bubble-sort', X.desc(60));
  const c2 = AS.createClock({ speed: 10 });
  c2.setPlayers([big]);
  c2.play();
  env.pump(3000);
  const t10 = c2.time;
  c2.setSpeed(200);
  const before = c2.time;
  env.pump(1000);
  T.check('23s', Math.abs(t10 - 30) <= 5 && c2.time - before >= 190 && c2.time - before <= 210,
    '10 bước/s x 3s -> time=' + t10 + '; 200 bước/s x 1s -> +' + (c2.time - before) + ' (mô phỏng khung giả, không thay cho kiểm tay #23)');

  // tab ẩn: khung cách nhau 10 giây chỉ được tiến tối đa 250ms * speed
  const c3 = AS.createClock({ speed: 20 });
  const pl = mkPlayer(AS, 'bubble-sort', X.desc(60));
  c3.setPlayers([pl]);
  c3.play();
  env.pump(10000, 10000);
  T.check('8-hidden', c3.time <= 6, 'sau khung cách 10s, time=' + c3.time + ' (tối đa 250ms*20/s = 5)');
}

module.exports = { registryTests, statsTests, playerTests, clockTests, mkPlayer, validAlgo, throwsWith };
