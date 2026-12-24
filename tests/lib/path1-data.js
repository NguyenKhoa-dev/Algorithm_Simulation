'use strict';
/* Dữ liệu nhóm Tìm đường: nhập tay (T4), sinh tự động (T3), tính chất tất định/BFS không đọc chi phí/không sửa input (P7, P8, B6). */
const H = require('./harness');
const U = require('./path1-util');
const R = require('./path1-ref');
const eq = H.eq;

const LONG = 'S' + '.'.repeat(41) + 'E'; // 43 ô
function parseTests(T, env) {
  const AS = env.AS, cat = AS.getCategory('pathfinding');
  const p = function (t) { return cat.parseInput(t); };
  const err = function (t) { const r = p(t); return r.ok ? 'OK' : r.error; };
  const rows25 = new Array(26).fill('SE').join('/');
  const rows = [
    ['rỗng', err(''), 'Hãy nhập lưới: mỗi hàng là một dãy ký tự, các hàng cách nhau bởi dấu /.'],
    ['chỉ khoảng trắng và /', err('  / / '), 'Hãy nhập lưới: mỗi hàng là một dãy ký tự, các hàng cách nhau bởi dấu /.'],
    ['26 hàng', err(rows25), 'Tối đa 25 hàng (đang có 26).'],
    ['hàng rỗng', err('S.//.E'), 'Hàng thứ 2 đang trống.'],
    ['ký tự lạ x', err('S.x/..E'), 'Ký tự "x" ở hàng thứ 1 không hợp lệ. Chỉ dùng S, E, # (tường), . (ô trống) và chữ số 1–9 (chi phí).'],
    ['ký tự 0', err('S.0E'), 'Ký tự "0" ở hàng thứ 1 không hợp lệ. Chỉ dùng S, E, # (tường), . (ô trống) và chữ số 1–9 (chi phí).'],
    ['hàng 42 ô', err(LONG), 'Mỗi hàng tối đa 41 ô (hàng thứ 1 có 43).'],
    ['độ dài khác', err('S.E/..'), 'Hàng thứ 2 có 2 ô, khác hàng thứ 1 (3 ô). Mọi hàng phải dài bằng nhau.'],
    ['thiếu S', err('..E'), 'Cần đúng một ô bắt đầu S (đang có 0).'],
    ['hai S', err('SSE'), 'Cần đúng một ô bắt đầu S (đang có 2).'],
    ['thiếu E', err('S..'), 'Cần đúng một ô đích E (đang có 0).'],
    ['hai E', err('SEE'), 'Cần đúng một ô đích E (đang có 2).'],
    ['thứ tự kiểm: hàng rỗng trước ký tự lạ', err('S.x//E'), 'Hàng thứ 2 đang trống.'],
    ['thứ tự kiểm: ký tự lạ trước độ dài', err('Sx/E'), 'Ký tự "x" ở hàng thứ 1 không hợp lệ. Chỉ dùng S, E, # (tường), . (ô trống) và chữ số 1–9 (chi phí).'],
    ['thứ tự kiểm: dài quá trước khác độ dài', err(LONG + '/SE'), 'Mỗi hàng tối đa 41 ô (hàng thứ 1 có 43).'],
    ['thứ tự kiểm: độ dài trước S/E', err('S./.'), 'Hàng thứ 2 có 1 ô, khác hàng thứ 1 (2 ô). Mọi hàng phải dài bằng nhau.'],
    ['thiếu S và E báo S trước', err('..'), 'Cần đúng một ô bắt đầu S (đang có 0).']
  ];
  const bad = rows.filter(function (r) { return r[1] !== r[2]; }).map(function (r) { return r[0] + ': «' + r[1] + '»'; });
  T.check('PATH-T4-errors', bad.length === 0, rows.length + ' thông báo lỗi nguyên văn §4.4 và thứ tự kiểm. Sai: ' + (bad.join(' | ') || 'không'));
  const same = function (a, b) { return eq(p(a).value, p(b).value); };
  const ok = p('SE'), tw = p('S . . E'), low = p('s..e'), nl = p('\nS5E\n...\n'), sl = p('//S5E/.../');
  const note = 'Không có đường đi từ S tới E: các thuật toán sẽ duyệt hết vùng tới được rồi báo không tìm thấy.';
  const good = [
    ['SE 1×2', ok.ok && eq(ok.value, { rows: 1, cols: 2, cost: [1, 1], start: 0, goal: 1 }) && ok.note === undefined],
    ['khoảng trắng bị bỏ', tw.ok && eq(tw.value, p('S..E').value)],
    ['s e thường', low.ok && eq(low.value, p('S..E').value)],
    ['ngắt dòng = /', nl.ok && eq(nl.value, p('S5E/...').value)],
    ['/ thừa đầu cuối', sl.ok && eq(sl.value, p('S5E/...').value)],
    ['1 = ô trống', same('S1E', 'S.E')],
    ['S/./E 3×1', eq(p('S/./E').value, { rows: 3, cols: 1, cost: [1, 1, 1], start: 0, goal: 2 })],
    ['S5E/... cost', eq(p('S5E/...').value.cost, [1, 5, 1, 1, 1, 1])],
    ['# = 0', eq(p('S#E').value.cost, [1, 0, 1])],
    ['note khi E không tới được', p('S#E').ok && p('S#E').note === note && p('S.#E/..#.').note === note],
    ['không note khi có đường', p('S5E/...').note === undefined],
    ['25×41 hợp lệ', p(['S' + '.'.repeat(39) + 'E'].concat(new Array(24).fill('.'.repeat(41))).join('/')).ok],
    ['41 ô một hàng hợp lệ', p('S' + '.'.repeat(39) + 'E').ok]
  ];
  const b2 = good.filter(function (r) { return !r[1]; }).map(function (r) { return r[0]; });
  T.check('PATH-T4-valid', b2.length === 0, good.length + ' ca hợp lệ (S . . E, s/e, ngắt dòng, / thừa, 1 = trống, 1×2, 3×1, 25×41) + note. Sai: ' + (b2.join(' | ') || 'không'));
  T.check('PATH-T4-agree', U.manyGrids(AS, 100, 5).every(function (g) {
    const txt = [];
    for (let r = 0; r < g.rows; r++) {
      let line = '';
      for (let c = 0; c < g.cols; c++) { const k = r * g.cols + c; line += k === g.start ? 'S' : k === g.goal ? 'E' : g.cost[k] === 0 ? '#' : g.cost[k] === 1 ? '.' : String(g.cost[k]); }
      txt.push(line);
    }
    return eq(p(txt.join('/')).value, g) && eq(R.parse(txt.join('/')), g);
  }), '100 lưới ngẫu nhiên: ghi thành chuỗi rồi parseInput ra đúng lưới gốc (và bộ phân tích tham chiếu cũng vậy)');
}

function generationTests(T, env) {
  const AS = env.AS, bad = [], gen = AS.gridGen;
  U.KINDS.forEach(function (kind) {
    [9, 21, 41].forEach(function (size) {
      const rows = 2 * Math.floor(7 * size / 25) + 1, cols = size;
      const rS = 2 * Math.floor(Math.floor(rows / 2) / 2), cS = 2 * Math.floor(Math.floor(cols / 4) / 2);
      const S = rS * cols + cS, E = rS * cols + (cols - 1 - cS);
      for (let seed = 1; seed <= 200; seed++) {
        const g = gen.createInput({ size: size, kind: kind }, AS.utils.createRng(seed));
        const tag = kind + size + '#' + seed;
        if (g.rows !== rows || g.cols !== cols || g.cost.length !== rows * cols || g.start !== S || g.goal !== E) { bad.push(tag + ' kích thước/S/E'); break; }
        if (g.cost[S] !== 1 || g.cost[E] !== 1 || g.start === g.goal) { bad.push(tag + ' cost S/E'); break; }
        const reach = R.minCost(g) >= 0, vals = {};
        g.cost.forEach(function (x) { vals[x] = true; });
        const allowed = { empty: [1], walls: [0, 1], maze: [0, 1], terrain: [1, 5], blocked: [0, 1] }[kind];
        if (Object.keys(vals).some(function (x) { return allowed.indexOf(Number(x)) < 0; })) { bad.push(tag + ' giá trị ô ' + Object.keys(vals)); break; }
        if (kind === 'blocked' ? reach : !reach) { bad.push(tag + (reach ? ' blocked có đường' : ' phải có đường')); break; }
        if (kind === 'empty' && g.cost.some(function (x) { return x !== 1; })) { bad.push(tag + ' empty có tường'); break; }
        if (kind === 'terrain' && !g.cost.some(function (x) { return x === 5; })) { bad.push(tag + ' terrain không có vũng'); break; }
        if (kind === 'maze') {
          for (let r = 1; r < rows; r += 2) for (let c = 1; c < cols; c += 2) if (g.cost[r * cols + c] !== 0) { bad.push(tag + ' maze ô lẻ-lẻ không phải tường'); r = rows; break; }
          for (let r = 0; r < rows; r += 2) for (let c = 0; c < cols; c += 2) if (g.cost[r * cols + c] !== 1) { bad.push(tag + ' maze phòng chẵn-chẵn bị tường'); r = rows; break; }
        }
        if (kind === 'blocked') { for (let r = 0; r < rows; r++) if (g.cost[r * cols + (cols - 1) / 2] !== 0) { bad.push(tag + ' blocked thiếu cột chắn'); break; } }
        if (!eq(g, gen.createInput({ size: size, kind: kind }, AS.utils.createRng(seed)))) { bad.push(tag + ' không tất định'); break; }
      }
    });
  });
  const sizes = [[9, 5, 9], [21, 11, 21], [41, 23, 41], [10, 5, 9], [8, 5, 9], [100, 23, 41], [1, 5, 9]];
  const layout = sizes.filter(function (s) { const g = gen.createInput({ size: s[0], kind: 'empty' }, AS.utils.createRng(1)); return g.rows !== s[1] || g.cols !== s[2]; });
  T.check('PATH-T3', bad.length === 0 && layout.length === 0, '5 kiểu × size 9/21/41 × 200 seed: rows/cols/S/E đúng §4.3, cost S = E = 1, giá trị ô cho phép, có/không có đường theo Bellman-Ford độc lập, mê cung ô lẻ-lẻ là tường, cùng seed cùng lưới; kẹp kích thước (10→9, 100→41). Sai: ' + (bad.slice(0, 4).concat(layout.map(String)).join(' | ') || 'không'));
  // Mật độ tường (walls 0.30, blocked 0.20 + cột chắn) và số lối đi của mê cung (rooms − 1 + ⌊rooms/12⌋)
  const dens = function (kind, size) {
    let tot = 0;
    for (let seed = 1; seed <= 30; seed++) { const g = gen.createInput({ size: size, kind: kind }, AS.utils.createRng(seed)); tot += g.cost.filter(function (x) { return x === 0; }).length / g.cost.length; }
    return tot / 30;
  };
  const dw = dens('walls', 41), db = dens('blocked', 41);
  const passages = [9, 21, 41].map(function (size) {
    const g = gen.createInput({ size: size, kind: 'maze' }, AS.utils.createRng(3)), rooms = ((g.rows + 1) / 2) * ((g.cols + 1) / 2);
    let open = 0;
    g.cost.forEach(function (x, kk) { if ((Math.floor(kk / g.cols) + kk % g.cols) % 2 === 1 && x > 0) open++; });
    return open === rooms - 1 + Math.floor(rooms / 12) ? null : 'maze ' + size + ': ' + open + ' lối, kỳ vọng ' + (rooms - 1 + Math.floor(rooms / 12));
  }).filter(Boolean);
  T.check('PATH-T3-density', dw > 0.25 && dw < 0.35 && db > 0.2 && db < 0.28 && passages.length === 0, 'mật độ tường walls(41) = ' + dw.toFixed(3) + ' (≈ 0.30), blocked(41) = ' + db.toFixed(3) + ' (≈ 0.20 + cột chắn); số lối mê cung = rooms − 1 + ⌊rooms/12⌋. ' + passages.join(' | '));
  // size dạng chuỗi/NaN và rng mặc định không ném lỗi
  let threw = null;
  try { gen.createInput({ size: '15', kind: 'walls' }); gen.createInput({}); gen.createInput({ kind: 'nope' }, AS.utils.createRng(2)); } catch (e) { threw = e.message; }
  T.check('PATH-T3-robust', threw === null, 'createInput chịu được size dạng chuỗi, thiếu options, kind lạ, thiếu rng: ' + (threw || 'không ném lỗi'));
  const a = gen.createInput({ size: 21, kind: 'walls' }, AS.utils.createRng(9)), b = gen.createInput({ size: 21, kind: 'walls' }, AS.utils.createRng(10));
  T.check('PATH-T3-seed', !eq(a, b), 'hai seed khác nhau cho lưới khác nhau (walls 21)');
}

// Không sửa input, tất định, BFS không phụ thuộc chi phí (B6), mã nguồn BFS/A* không chạm input.cost trực tiếp
function purityTests(T, env) {
  const AS = env.AS, bad = [];
  U.manyGrids(AS, 60, 31).concat(U.generated(AS, [9], 3).map(function (g) { return g.input; })).forEach(function (g) {
    U.IDS.forEach(function (id) {
      const snap = JSON.stringify(g), a = U.run(AS, id, g), b = U.run(AS, id, g);
      if (JSON.stringify(g) !== snap) bad.push(id + ' sửa input');
      if (JSON.stringify(a) !== JSON.stringify(b)) bad.push(id + ' không tất định');
      a.forEach(function (s) { Object.keys(s).forEach(function (k) { if (typeof s[k] === 'object' && s[k] !== null) bad.push(id + ' step chứa tham chiếu ' + k); }); });
    });
  });
  const flat = function (g) { return Object.assign({}, g, { cost: g.cost.map(function (x) { return x > 0 ? 1 : 0; }) }); };
  const b6 = U.generated(AS, [21], 4).filter(function (g) { return g.kind === 'terrain'; }).map(function (g) { return g.input; })
    .concat([U.fromText('S5E/...'), U.fromText('S98765432E/..........')]);
  b6.forEach(function (g) {
    if (JSON.stringify(U.run(AS, 'grid-bfs', g)) !== JSON.stringify(U.run(AS, 'grid-bfs', flat(g)))) bad.push('B6: BFS đổi theo chi phí ô');
  });
  const src = function (f) { return H.read('js/algorithms/pathfinding/' + f + '.js').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, ''); }; // bỏ comment
  ['grid-bfs', 'astar', 'dijkstra'].forEach(function (f) { if (/input\.cost|\.cost\[/.test(src(f))) bad.push(f + ' chạm .cost trực tiếp'); });
  T.check('PATH-purity', bad.length === 0, 'không sửa input, tất định, step chỉ chứa giá trị nguyên thủy; B6: BFS cho chuỗi (cả msg) y hệt khi đổi mọi chi phí thành 1 (' + b6.length + ' lưới); mã 3 thuật toán không có input.cost / .cost[. Sai: ' + (bad.slice(0, 4).join(' | ') || 'không'));
  // Trống: BFS ≡ Dijkstra về (type, trường, line trừ khác biệt dòng) và tổng step bằng nhau
  const eqs = U.generated(AS, [9, 21, 41], 3).filter(function (g) { return g.kind !== 'terrain'; }).every(function (g) {
    const a = U.run(AS, 'grid-bfs', g.input), d = U.run(AS, 'dijkstra', g.input);
    return U.tokens(a) === U.tokens(d);
  });
  const tr = U.generated(AS, [21], 6).filter(function (g) { return g.kind === 'terrain'; }).some(function (g) {
    const cat = AS.getCategory('pathfinding'), s = cat.initState(g.input, AS.get('grid-bfs'));
    U.run(AS, 'grid-bfs', g.input).forEach(function (st) { cat.applyStep(s, st); });
    return cat.resultColumn[2].text(s).indexOf('Không tối ưu (nhỏ nhất ') === 0;
  });
  T.check('PATH-B8', eqs && tr, 'lưới chi phí 1 (empty/walls/maze/blocked): chuỗi (type, trường) BFS ≡ Dijkstra; terrain: BFS có ca "Không tối ưu (nhỏ nhất …)"');
}

module.exports = { parseTests: parseTests, generationTests: generationTests, purityTests: purityTests };
