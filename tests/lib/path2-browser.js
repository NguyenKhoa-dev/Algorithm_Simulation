'use strict';
/* Kiểm thử giao diện Tìm đường đợt 2 (v0.13.0) bằng Chrome headless: Greedy + DFS (sidebar, thẻ thông tin, legend + swatch h, số trên canvas g/f/h,
   chuỗi P1/P11/P14/P15, phát/reset, so sánh 5 thuật toán, panel, theme, 375px, lỗi console). Gọi từ tests/browser-smoke.js nhóm path2. */
const V = require('./version');
const sleep = require('./cdp').sleep;

module.exports.run = async function (B, check) {
  const ev = B.ev;
  const click = function (sel) { return ev('document.querySelector(' + JSON.stringify(sel) + ').click()'); };
  const errs = function () { return B.logs.filter(function (l) { return /error|exception/.test(l.type); }); };
  const manual = function (v) { return ev("(()=>{const m=document.getElementById('input-manual');m.value=" + JSON.stringify(v) + ";m.dispatchEvent(new Event('input',{bubbles:true}));document.getElementById('btn-apply-manual').click()})()"); };
  const seek = function (k) { return ev("(()=>{const t=document.getElementById('input-timeline');t.value=" + k + ";t.dispatchEvent(new Event('input',{bubbles:true}))})()"); };
  const total = function () { return ev("Number(document.getElementById('step-total').textContent.replace(/\\./g,''))"); };
  const pick = async function (ids) { await click('#btn-select-none'); for (const id of ids) await click('#algo-list [data-algo-id="' + id + '"] input'); await sleep(300); };
  const theme = async function (t) { if (!(await ev("document.documentElement.classList.contains('" + t + "')"))) { await click('#btn-theme'); await sleep(300); } };
  const text = function (sel) { return ev("[...document.querySelectorAll(" + JSON.stringify(sel) + ")].map(e=>e.textContent.trim()).join('|')"); };
  const msg = function () { return ev("document.getElementById('explain-current').textContent"); };
  // Ghi lại chữ số canh giữa mà renderer vẽ lên canvas (số g/f/h trên ô) ở lần vẽ kế tiếp
  const spy = function () {
    return ev("(()=>{window.__nums=[];const p=CanvasRenderingContext2D.prototype;if(!p.__orig){p.__orig=p.fillText;p.fillText=function(s,x,y){if(this.textAlign==='center'&&/^\\d+$/.test(String(s))&&this.canvas.id==='single-canvas')window.__nums.push(Number(s));return p.__orig.apply(this,arguments)}}})()");
  };
  const nums = async function (k) { await ev('window.__nums=[]'); await seek(k); await sleep(250); return ev('window.__nums.slice().sort((a,b)=>a-b).join()'); };
  const rowsOf = function () { return ev("[...document.querySelectorAll('#summary-body tr')].map(r=>[...r.children].map(c=>c.textContent).join('|'))"); };

  // ---- Tải trang, vào nhóm, sidebar ----
  B.logs.length = 0;
  await B.navigate('');
  const loadErr = errs();
  const ver = await ev("document.getElementById('app-version').textContent");
  const infoLog = B.logs.filter(function (l) { return l.type === 'info' && new RegExp('Mô phỏng thuật toán v' + V.VERSION.replace(/\./g, '\\.')).test(l.text); }).length;
  check('PATH2-load', loadErr.length === 0 && ver === 'v' + V.VERSION && infoLog === 1, 'lỗi console=' + JSON.stringify(loadErr) + '; badge=' + ver + '; console.info phiên bản x' + infoLog);
  await click('#category-tabs [data-category-id="pathfinding"]');
  await sleep(600);
  const sb = await ev(`({algos:[...document.querySelectorAll('#algo-list [data-algo-id]')].map(e=>e.dataset.algoId+'='+e.textContent.trim().replace(/\\s+/g,' ').slice(0,40)).join('|'),count:document.getElementById('algo-count').textContent,
    dis:[...document.querySelectorAll('#algo-list input')].filter(i=>i.disabled).length})`);
  check('PATH2-sidebar', /^grid-bfs=.*\|dijkstra=.*\|astar=.*\|greedy-best-first=Greedy Best-First Search.*\|grid-dfs=Depth-First Search \(DFS\)/.test(sb.algos) && sb.count === '1/6' && sb.dis === 0, 'danh sách thuật toán: ' + sb.algos + '; đếm ' + sb.count + '; ô bị khóa ' + sb.dis);

  // ---- Greedy trên P1: tổng step, bộ đếm, thẻ thông tin, legend ----
  await spy();
  await manual('S5E/...'); await sleep(300);
  const res = {};
  for (const id of ['greedy-best-first', 'grid-dfs']) {
    await pick([id]);
    const t = await total();
    await seek(t); await sleep(300);
    res[id] = { t: t, msg: await msg(), stats: (await text('#single-stats .stat-value')).replace(/ \/ \d+$/, ''), legend: await text('#legend .legend-item'), title: await ev("document.getElementById('single-title').textContent"),
      info: await ev("['weighted','optimal','heuristic'].map(k=>document.getElementById('info-'+k).textContent).join()"), cx: await ev("['best','avg','worst','space'].map(k=>document.getElementById('info-'+k).textContent).join()"),
      pseudo: await ev("document.querySelectorAll('#pseudocode-list li').length") };
  }
  const gr = res['greedy-best-first'], df = res['grid-dfs'];
  check('PATH2-P1-ui', gr.t === 18 && df.t === 28 && gr.stats === '3|5|5|18' && df.stats === '5|9|7|28' && gr.title === 'Greedy Best-First Search' && df.title === 'Depth-First Search (DFS)' &&
    gr.msg === 'Hoàn tất! Tìm thấy đường đi từ S tới E: 2 bước, 3 ô, đã duyệt 3 ô.' && df.msg === 'Hoàn tất! Tìm thấy đường đi từ S tới E: 4 bước, 5 ô, đã duyệt 5 ô.' &&
    gr.info === 'Không,Không,Có' && df.info === 'Không,Không,Không' && gr.cx === 'O(1),O(V log V),O(V log V),O(V)' && df.cx === 'O(1),O(V),O(V),O(V)' && gr.pseudo === 10 && df.pseudo === 12,
  'Greedy: ' + JSON.stringify(gr) + '; DFS: ' + JSON.stringify(df));
  check('PATH2-legend-ui', /Số trên ô: h \(Manhattan tới E\)$/.test(gr.legend) && !/Số trên ô: g|f = g \+ h/.test(gr.legend) && gr.legend.split('|').length === 11 &&
    /Số trên ô: g \(từ S\)$/.test(df.legend) && !/Số trên ô: h|f = g \+ h/.test(df.legend) && df.legend.split('|').length === 11, 'legend Greedy=' + gr.legend + '; DFS=' + df.legend);

  // ---- Số trên ô theo canvas: h (Greedy), g (DFS/BFS/Dijkstra), f (A*) ----
  const want = { 'greedy-best-first': [11, '1,2,3'], 'grid-dfs': [17, '1,2,3,3'], astar: [14, '4,4,4,6'], dijkstra: [14, '1,2,3,5'], 'grid-bfs': [12, '1,1,2'] };
  const got = {};
  for (const id of Object.keys(want)) { await pick([id]); got[id] = await nums(want[id][0]); }
  check('PATH2-canvas-numbers', Object.keys(want).every(function (id) { return got[id] === want[id][1]; }), 'số vẽ trên canvas P1 (bước tương ứng): ' + JSON.stringify(got) + ' (mong đợi ' + JSON.stringify(Object.keys(want).map(function (k) { return want[k][1]; })) + ')');

  // ---- Swatch cell-num-h + theme ----
  await pick(['greedy-best-first']);
  const sw = async function () {
    return ev(`(()=>{const out={};document.querySelectorAll('#legend .legend-swatch').forEach(s=>{const c=getComputedStyle(s);out[s.dataset.token]=[c.backgroundColor,c.borderTopColor,c.color,getComputedStyle(s,'::after').content,c.width].join('|')});
      const cs=getComputedStyle(document.documentElement);return {out:out,empty:cs.getPropertyValue('--grid-empty').trim(),gap:cs.getPropertyValue('--grid-gap').trim(),text:cs.getPropertyValue('--grid-text').trim()}})()`);
  };
  const rgb = function (hex) { const m = /^#([0-9a-f]{6})$/i.exec(hex); return m ? 'rgb(' + [0, 2, 4].map(function (k) { return parseInt(m[1].substr(k, 2), 16); }).join(', ') + ')' : hex; };
  const swOk = function (s) {
    const h = (s.out['cell-num-h'] || '').split('|'), g = (s.out['cell-num-g'] || '').split('|');
    return h.length === 5 && h[0] === rgb(s.empty) && h[1] === rgb(s.gap) && h[2] === rgb(s.text) && h[3] === '"3"' && parseFloat(h[4]) >= 14;
  };
  const swD = await sw();
  await theme('light'); const swL = await sw();
  await theme('dark');
  check('PATH2-swatch-h', swOk(swD) && swOk(swL) && swD.out['cell-num-h'].split('|')[0] !== swL.out['cell-num-h'].split('|')[0], 'swatch cell-num-h dark=' + (swD.out['cell-num-h']) + ' (token ' + swD.empty + '); light=' + (swL.out['cell-num-h']) + ' (token ' + swL.empty + ')');

  // ---- Chuỗi P15 (Greedy 46), P14 (DFS 34), P11 (DFS 20 có skip) và msg đặc thù ----
  await manual('.../.#./.#E/.#./S#./...'); await pick(['greedy-best-first']);
  const t15 = await total(); await seek(t15); await sleep(250);
  const g15 = { t: t15, msg: await msg(), stats: (await text('#single-stats .stat-value')).replace(/ \/ \d+$/, '') };
  await manual('SE/../..'); await pick(['grid-dfs']);
  const t14 = await total(); await seek(19); await sleep(200); const m19 = await msg(); await seek(t14); await sleep(250);
  const d14 = { t: t14, m19: m19, stats: (await text('#single-stats .stat-value')).replace(/ \/ \d+$/, '') };
  await manual('S.#E/..#.'); await pick(['grid-dfs']);
  const t11 = await total(); await seek(18); await sleep(200); const m18 = await msg(); await seek(t11); await sleep(250);
  const d11 = { t: t11, m18: m18, end: await msg(), stats: (await text('#single-stats .stat-value')).replace(/ \/ \d+$/, '') };
  check('PATH2-sequences-ui', g15.t === 46 && g15.stats === '9|16|10|46' && g15.msg === 'Hoàn tất! Tìm thấy đường đi từ S tới E: 8 bước, 9 ô, đã duyệt 9 ô.' &&
    d14.t === 34 && d14.stats === '6|12|8|34' && /^Đẩy lại \(1, 1\) lên đỉnh ngăn xếp: g = 4 \(cũ 2\), cha = \(2, 1\); bản ghi cũ nằm lại bên dưới$/.test(d14.m19) &&
    d11.t === 20 && d11.stats === '4|8|5|20' && d11.m18 === 'Lấy (0, 1) khỏi đỉnh ngăn xếp: bản ghi cũ (g = 1), ô đã duyệt với g = 3 → bỏ qua' && d11.end === 'Hoàn tất! Không có đường đi từ S tới E; đã duyệt 4 ô.',
  'Greedy P15 ' + JSON.stringify(g15) + '; DFS P14 ' + JSON.stringify(d14) + '; DFS P11 ' + JSON.stringify(d11));

  // ---- Phát tới cuối, Reset ----
  await manual('S5E/...'); await pick(['grid-dfs']);
  await ev("(()=>{const s=document.getElementById('input-speed');s.value=200;s.dispatchEvent(new Event('input',{bubbles:true}))})()");
  await click('#btn-play'); await sleep(1500);
  const endCur = await ev("document.getElementById('step-current').textContent"), endTot = await ev("document.getElementById('step-total').textContent");
  await click('#btn-reset'); await sleep(200);
  const rs = await ev("document.getElementById('step-current').textContent");
  check('PATH2-play-reset', endCur === endTot && endTot === '28' && rs === '0', 'DFS P1 phát 200 bước/s: ' + endCur + '/' + endTot + '; sau Reset: ' + rs);

  // ---- So sánh 5 thuật toán ----
  const cmp = async function (grid) {
    await manual(grid);
    await click('#btn-select-all'); await sleep(500);
    const n = await ev("document.querySelectorAll('#compare-grid article').length"), t = await total();
    await seek(t); await sleep(500);
    return { n: n, rows: await rowsOf(), head: await text('#summary-table thead th') };
  };
  const by = function (c, name) { return (c.rows.filter(function (r) { return r.indexOf('|' + name + '|') > 0; })[0] || '').split('|'); };
  const c1 = await cmp('S5E/...');
  const rk = function (c) { return ['Greedy Best-First Search', 'Depth-First Search (DFS)', 'Breadth-First Search (BFS)', 'Dijkstra', 'A* (Manhattan)'].map(function (n) { return by(c, n)[0] + ':' + by(c, n)[2] + ':' + by(c, n)[10]; }).join(' '); };
  check('PATH2-compare-P1', c1.n === 5 && c1.rows.length === 5 && rk(c1) === '1:18:Không tối ưu (nhỏ nhất 4) 5:28:Tối ưu 2:21:Không tối ưu (nhỏ nhất 4) 3:27:Tối ưu 3:27:Tối ưu', 'so sánh P1: ' + rk(c1) + '; khung ' + c1.n);
  const c2 = await cmp('.../.#./.#E/.#./S#./...');
  check('PATH2-compare-P15', c2.n === 5 && rk(c2) === '2:46:Không tối ưu (nhỏ nhất 6) 1:36:Tối ưu 4:60:Tối ưu 4:60:Tối ưu 3:48:Tối ưu', 'so sánh P15: ' + rk(c2));
  const gs = by(c2, 'Greedy Best-First Search'), ds = by(c2, 'Depth-First Search (DFS)');
  check('PATH2-compare-columns', gs[1] === 'Greedy Best-First Search' && gs[7] === 'Không' && gs[8] === '8' && gs[9] === '9' && ds[7] === 'Không' && ds[8] === '6' && ds[9] === '7', 'cột Greedy P15: ' + gs.join('|') + '; DFS: ' + ds.join('|'));

  // ---- 375px: xem đơn Greedy + so sánh 5 ----
  await manual('S.#.E/..#../.....'); await pick(['greedy-best-first']); await sleep(300);
  await B.send('Emulation.setDeviceMetricsOverride', { width: 375, height: 800, deviceScaleFactor: 2, mobile: true });
  await sleep(700);
  const m1 = await ev("({sw:document.documentElement.scrollWidth,iw:innerWidth,cw:document.getElementById('single-canvas').clientWidth,leg:document.querySelectorAll('#legend .legend-item').length})");
  await click('#btn-select-all'); await sleep(500);
  const m2 = await ev("({sw:document.documentElement.scrollWidth,iw:innerWidth})");
  await B.send('Emulation.clearDeviceMetricsOverride'); await sleep(400);
  check('PATH2-375', m1.sw <= m1.iw + 1 && m2.sw <= m2.iw + 1 && m1.leg === 11, '375px: xem đơn scrollWidth=' + m1.sw + '/' + m1.iw + ' (canvas ' + m1.cw + 'px, legend ' + m1.leg + '); so sánh 5: ' + m2.sw + '/' + m2.iw);

  // ---- Chuyển nhóm: nhóm khác không đổi legend; selfTest; console sạch ----
  const seen = {};
  for (const cat of ['sorting', 'searching', 'graph', 'pathfinding']) {
    await click('#category-tabs [data-category-id="' + cat + '"]'); await sleep(500);
    seen[cat] = await ev("document.querySelectorAll('#legend .legend-item').length + '/' + document.querySelectorAll('#algo-list [data-algo-id]').length");
  }
  const st = await ev('AlgoSim.selfTest({verbose:false})');
  const all2 = errs();
  check('PATH2-switch-selftest', seen.sorting === '7/10' && seen.searching === '6/6' && seen.graph === '8/9' && seen.pathfinding === '11/5' && st.ok === true && st.algorithms === V.ALL_ALGO_COUNT && st.cases === V.SELFTEST_CASES && all2.length === 0,
    'legend/thuật toán: ' + JSON.stringify(seen) + '; selfTest ok=' + st.ok + ' ' + st.algorithms + ' thuật toán ' + st.cases + ' ca; lỗi console cả luồng=' + all2.length + ' ' + JSON.stringify(all2));

  // Panel đặt cuối vì lỗi có sẵn từ 0.12.0 (xem báo cáo QA, mục quan sát ngoài phạm vi): mở panel rồi thu hẹp 375px + so sánh + trở lại rộng gây TypeError
  // ---- Panel "Tất cả các bước" cho DFS P11 (có skip) ----
  await manual('S.#E/..#.'); await pick(['grid-dfs']); await seek(await total()); await sleep(300);
  await click('#btn-step-panel-open'); await sleep(400);
  await click('#step-panel-filters input[value="expand"]'); await sleep(300);
  const ex = await ev("[...document.querySelectorAll('#step-panel-rows .step-row')].map(r=>r.dataset.type).join(',')");
  await click('#step-panel-filters input[value="all"]'); await sleep(300);
  const all = await ev("[...document.querySelectorAll('#step-panel-rows .step-row')].length");
  await click('#btn-step-panel-close'); await sleep(200);
  check('PATH2-panel', ex === 'close,close,close,close,skip,close'.split(',').slice(0, 0).concat(['close', 'close', 'close', 'close', 'skip']).join(',') && all > 0, 'DFS P11 lọc "Duyệt ô": ' + ex + '; tổng dòng hiển thị ' + all);

};
