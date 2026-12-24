'use strict';
/* Kiểm thử giao diện nhóm Tìm đường (v0.12.0) bằng Chrome headless: tab, sidebar, legend, thẻ thông tin, bộ đếm, canvas (màu/hình học theo token),
   so sánh + bảng tổng kết, panel "Tất cả các bước", theme, 375px, khung so sánh nhỏ, chuyển nhóm. Gọi từ tests/browser-smoke.js nhóm path1.
   Đặt SHOT_DIR để lưu ảnh chụp cho kiểm tay. */
const fs = require('fs');
const path = require('path');
const V = require('./version');
const sleep = require('./cdp').sleep;

const TOKEN_RGB = "(function(t){const m=/^#([0-9a-f]{6})$/i.exec(t.trim());return m?[0,2,4].map(function(k){return parseInt(m[1].substr(k,2),16)}).join(','):t})";

module.exports.run = async function (B, check) {
  const ev = B.ev;
  const click = function (sel) { return ev('document.querySelector(' + JSON.stringify(sel) + ').click()'); };
  const errs = function () { return B.logs.filter(function (l) { return /error|exception/.test(l.type); }); };
  const manual = function (v) { return ev("(()=>{const m=document.getElementById('input-manual');m.value=" + JSON.stringify(v) + ";m.dispatchEvent(new Event('input',{bubbles:true}));document.getElementById('btn-apply-manual').click()})()"); };
  const seek = function (k) { return ev("(()=>{const t=document.getElementById('input-timeline');t.value=" + k + ";t.dispatchEvent(new Event('input',{bubbles:true}))})()"); };
  const total = function () { return ev("Number(document.getElementById('step-total').textContent.replace(/\\./g,''))"); };
  const pick = async function (ids) { await click('#btn-select-none'); for (const id of ids) await click('#algo-list [data-algo-id="' + id + '"] input'); await sleep(300); };
  const kind = async function (k) { await click('input[name=input-kind][value="' + k + '"]'); await sleep(300); };
  const theme = async function (t) { if (!(await ev("document.documentElement.classList.contains('" + t + "')"))) { await click('#btn-theme'); await sleep(300); } };
  const text = function (sel) { return ev("[...document.querySelectorAll(" + JSON.stringify(sel) + ")].map(e=>e.textContent.trim()).join('|')"); };
  const msg = function () { return ev("document.getElementById('explain-current').textContent"); };
  // Đếm điểm ảnh bằng màu token --grid-<tok> (hoặc --canvas-bg) trên canvas sel
  const px = function (tok, sel) {
    return ev("(()=>{const name=" + JSON.stringify(tok) + "==='bg'?'--canvas-bg':'--grid-'+" + JSON.stringify(tok) + ";const rgb=" + TOKEN_RGB + "(getComputedStyle(document.documentElement).getPropertyValue(name));const c=document.querySelector('" + (sel || '#single-canvas') + "');const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let n=0;for(let i=0;i<d.length;i+=4)if(d[i]+','+d[i+1]+','+d[i+2]===rgb)n++;return n})()");
  };
  // Hộp bao của vùng khác màu nền canvas (điểm ảnh canvas) + cỡ canvas
  const bbox = function (sel) {
    return ev("(()=>{const rgb=" + TOKEN_RGB + "(getComputedStyle(document.documentElement).getPropertyValue('--canvas-bg'));const bg=rgb.split(',').map(Number);const c=document.querySelector('" + (sel || '#single-canvas') + "');const w=c.width,h=c.height;const d=c.getContext('2d').getImageData(0,0,w,h).data;let x0=w,y0=h,x1=-1,y1=-1;for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=(y*w+x)*4;if(Math.abs(d[i]-bg[0])+Math.abs(d[i+1]-bg[1])+Math.abs(d[i+2]-bg[2])>40){if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y}}return {w:w,h:h,x0:x0,y0:y0,x1:x1,y1:y1,cssW:c.clientWidth,cssH:c.clientHeight,dpr:devicePixelRatio}})()");
  };
  const shot = async function (name) {
    if (!process.env.SHOT_DIR) return;
    const r = await B.send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(path.join(process.env.SHOT_DIR, name + '.png'), Buffer.from(r.result.data, 'base64'));
  };

  // ---- Tải trang, tab, phiên bản ----
  B.logs.length = 0;
  await B.navigate('');
  const loadErr = errs();
  const tabs = await ev("[...document.querySelectorAll('#category-tabs .cat-tab')].map(t=>t.dataset.categoryId+':'+t.classList.contains('is-soon')+':'+t.classList.contains('is-active')).join(',')");
  const ver = await ev("document.getElementById('app-version').textContent");
  const infoLog = B.logs.filter(function (l) { return l.type === 'info' && new RegExp('Mô phỏng thuật toán v' + V.VERSION.replace(/\./g, '\\.')).test(l.text); }).length;
  check('PATH-load', loadErr.length === 0 && tabs === 'sorting:false:true,searching:false:false,graph:false:false,pathfinding:false:false' && ver === 'v' + V.VERSION && infoLog === 1,
    'lỗi console=' + JSON.stringify(loadErr) + '; tab=' + tabs + ' (không tab "Sắp ra mắt"); badge=' + ver + '; console.info phiên bản x' + infoLog);

  // ---- T1, T2, T10: vào nhóm Tìm đường ----
  await click('#category-tabs [data-category-id="pathfinding"]');
  await sleep(600);
  const sb = await ev(`(()=>{const q=s=>document.querySelector(s);const vis=id=>getComputedStyle(document.getElementById(id)).display!=='none';const sz=q('#input-size');
    return {sel:q('#category-tabs [data-category-id=pathfinding]').getAttribute('aria-selected'),label:q('#input-size-label').textContent,min:sz.min,max:sz.max,step:sz.step,val:sz.value,
    kinds:[...document.querySelectorAll('#input-kind-list label')].map(l=>l.textContent.trim()+'='+l.querySelector('input').value).join('|'),checked:q('input[name=input-kind]:checked').value,
    target:vis('target-block'),options:vis('options-block'),mlabel:q('#input-manual-label').textContent.trim(),ph:q('#input-manual').placeholder,im:q('#input-manual').getAttribute('inputmode'),
    hint:q('#input-manual-hint').textContent.trim(),hintVis:vis('input-manual-hint'),algos:[...document.querySelectorAll('#algo-list [data-algo-id]')].map(e=>e.dataset.algoId+':'+e.querySelector('input').checked).join(','),
    title:q('#single-title').textContent,aria:q('#single-canvas').getAttribute('aria-label'),count:q('#algo-count').textContent,single:vis('single-view'),compare:vis('compare-view')}})()`);
  check('PATH-T1-T2', sb.sel === 'true' && sb.label === 'Số cột' && sb.min === '9' && sb.max === '41' && sb.step === '2' && sb.val === '21' &&
    sb.kinds === 'Trống=empty|Tường ngẫu nhiên=walls|Mê cung=maze|Địa hình có chi phí=terrain|Không có đường=blocked' && sb.checked === 'walls' && !sb.target && !sb.options &&
    sb.mlabel === 'Nhập lưới' && sb.ph === 'VD: S..#/.#../...E' && sb.im === 'text' && sb.hintVis && /^Mỗi hàng là một dãy ký tự/.test(sb.hint) && sb.algos === 'grid-bfs:true,dijkstra:false,astar:false,greedy-best-first:false,grid-dfs:false' &&
    sb.title === 'Breadth-First Search (BFS)' && sb.aria === 'Lưới ô vuông mô phỏng thuật toán tìm đường' && sb.count === '1/6' && sb.single && !sb.compare, JSON.stringify(sb));
  const leg1 = await text('#legend .legend-item');
  const info = await ev("({dt:[...document.querySelectorAll('.info-grid dt')].map(e=>e.textContent).join('|'),w:document.getElementById('info-weighted').textContent,o:document.getElementById('info-optimal').textContent,h:document.getElementById('info-heuristic').textContent,best:document.getElementById('info-best').textContent})");
  const st0 = await text('#single-stats .stat');
  check('PATH-T10-legend', leg1 === 'Ô trống|Tường|Ô chi phí cao (số = chi phí)|Trong tập mở (chờ duyệt)|Đã duyệt|Ô đang duyệt|Ô kề đang xét|Đường đi tìm được|Bắt đầu (S)|Đích (E)|Số trên ô: g (từ S)' &&
    info.dt === 'Tốt nhất|Trung bình|Xấu nhất|Bộ nhớ|Dùng chi phí ô|Bảo đảm chi phí nhỏ nhất|Dùng heuristic' && info.w === 'Không' && info.o === 'Không' && info.h === 'Không' && info.best === 'O(1)' &&
    /^Ô đã duyệt0\|Ô kề đã xét0\|Lượt vào tập mở0\|Bước0 \/ \d+$/.test(st0), 'legend BFS=' + leg1 + '; info=' + JSON.stringify(info) + '; stats=' + st0);
  await shot('path-single-initial');

  // ---- P1 bằng nhập tay: BFS / Dijkstra / A* ----
  await manual('S5E/...'); await sleep(300);
  const sizeLbl = await ev("document.getElementById('input-size-value').textContent");
  const out = {};
  for (const id of ['grid-bfs', 'dijkstra', 'astar']) {
    await pick([id]);
    const t = await total();
    await seek(t); await sleep(300);
    out[id] = { t: t, msg: await msg(), stats: (await text('#single-stats .stat-value')).replace(/ \/ \d+$/, ''), legend: await text('#legend .legend-item'), info: await ev("['weighted','optimal','heuristic'].map(k=>document.getElementById('info-'+k).textContent).join()"),
      path: await px('path-line'), goal: await px('goal'), start: await px('start'), closed: await px('closed'), wall: await px('wall') };
  }
  const ok1 = out['grid-bfs'].t === 21 && out.dijkstra.t === 27 && out.astar.t === 27 && out['grid-bfs'].stats === '4|7|5|21' && out.dijkstra.stats === '5|9|6|27' && out.astar.stats === '5|9|6|27' &&
    out['grid-bfs'].msg === 'Hoàn tất! Tìm thấy đường đi từ S tới E: 2 bước, 3 ô, đã duyệt 4 ô.' && out.dijkstra.msg === 'Hoàn tất! Tìm thấy đường đi từ S tới E: chi phí 4, 5 ô, đã duyệt 5 ô.' &&
    out['grid-bfs'].info === 'Không,Không,Không' && out.dijkstra.info === 'Có,Có,Không' && out.astar.info === 'Có,Có,Có' &&
    /Số trên ô: g/.test(out.dijkstra.legend) && !/f = g \+ h/.test(out.dijkstra.legend) && /Số trên ô: f = g \+ h/.test(out.astar.legend) && !/Số trên ô: g/.test(out.astar.legend) &&
    Object.keys(out).every(function (k) { return out[k].goal > 0 && out[k].start > 0 && out[k].path > 0; }) && out['grid-bfs'].closed > 0; // Dijkstra/A* trên P1: mọi ô đã duyệt đều nằm trên đường nên không còn ô màu "đã duyệt"
  check('PATH-P1-ui', sizeLbl === '3' && ok1, 'nhãn cột sau nhập tay=' + sizeLbl + '; ' + JSON.stringify(out));
  await shot('path-astar-p1-end');

  // ---- Lùi: skip không hiệu ứng, đường nối co lại, dấu X notFound ----
  await manual('S2#E/...3'); await pick(['astar']); await sleep(300);
  const ta = await total();
  await seek(23); await sleep(200);
  const cur23 = await px('current'); const msg23 = await msg();
  await seek(24); await sleep(200);
  const cur24 = await px('current'); const msg24 = await msg();
  const a24p = await px('path'); // nền ô thuộc đường (đường nối trùng màu ô S ở theme tối nên không đếm theo màu đó)
  await seek(ta); await sleep(200);
  const aEnd = await px('path'); await seek(ta - 3); await sleep(200);
  const aBack = await px('path');
  check('PATH-A1-ui', ta === 37 && cur23 > 0 && cur24 === 0 && /^Lấy \(1, 1\) khỏi PQ: bản ghi cũ \(g = 3\), ô đã duyệt với g = 2 → bỏ qua$/.test(msg24) && /^Xét ô kề bên trái \(1, 1\): đã duyệt → bỏ qua$/.test(msg23) && a24p === 0 && aEnd > aBack && aBack > 0,
    'A* P13: tổng ' + ta + '; #24 ' + msg24 + '; ô "đang duyệt" #23=' + cur23 + ' → #24=' + cur24 + ' (skip xóa current, không hiệu ứng khác); ô thuộc đường cuối=' + aEnd + ', lùi 3 bước=' + aBack);
  await manual('S.x/..E'); await sleep(200);
  const uiErr = await ev("({t:document.getElementById('input-manual-error').textContent,inv:document.getElementById('input-manual').classList.contains('is-invalid'),shown:getComputedStyle(document.getElementById('input-manual-error')).display!=='none'})");
  await manual('S#E'); await pick(['dijkstra']); await sleep(300);
  const uiNote = await ev("({t:document.getElementById('input-manual-note-text').textContent,shown:getComputedStyle(document.getElementById('input-manual-note')).display!=='none'})");
  check('PATH-T4-ui', uiErr.t === 'Ký tự "x" ở hàng thứ 1 không hợp lệ. Chỉ dùng S, E, # (tường), . (ô trống) và chữ số 1–9 (chi phí).' && uiErr.inv && uiErr.shown &&
    uiNote.shown && uiNote.t === 'Không có đường đi từ S tới E: các thuật toán sẽ duyệt hết vùng tới được rồi báo không tìm thấy.', 'lỗi nhập: ' + JSON.stringify(uiErr) + '; ghi chú không có đường: ' + JSON.stringify(uiNote));
  const tn = await total();
  await seek(tn - 1); await sleep(200);
  const x0 = await px('unreach'); await seek(tn); await sleep(200);
  const x1 = await px('unreach'); const mn = await msg(); const sn = await text('#single-stats .stat-value');
  await seek(tn - 2); await sleep(200);
  const x2 = await px('unreach');
  check('PATH-notfound-ui', tn === 4 && x0 > 0 && x1 > 0 && x2 === 0 && mn === 'Hoàn tất! Không có đường đi từ S tới E; đã duyệt 1 ô.' && sn.replace(/ \/ \d+$/, '') === '1|0|1|4',
    'S#E: tổng ' + tn + '; điểm ảnh dấu X sau notFound=' + x0 + ', cuối=' + x1 + ', trước notFound=' + x2 + '; ' + mn + ' ' + sn);

  // ---- T11: so sánh 3 thuật toán trên các kiểu lưới ----
  await manual('S5E/...');
  await pick(['grid-bfs', 'dijkstra', 'astar']); await sleep(400);
  const vis = await ev("({c:getComputedStyle(document.getElementById('compare-view')).display,n:document.querySelectorAll('#compare-grid article').length})");
  const cmp = async function () {
    const t = await total();
    await seek(t); await sleep(500);
    return ev("({head:[...document.querySelectorAll('#summary-table thead th')].map(e=>e.textContent).join('|'),rows:[...document.querySelectorAll('#summary-body tr')].map(r=>[...r.children].map(c=>c.textContent).join('|')),show:getComputedStyle(document.querySelector('#summary-table').closest('.card')).display})");
  };
  const c1 = await cmp();
  check('PATH-T11-table', vis.n === 3 && c1.show !== 'none' && c1.head === 'Hạng|Thuật toán|Tổng bước|Ô đã duyệt|Ô kề đã xét|Lượt vào tập mở|Độ phức tạp TB|Bảo đảm chi phí nhỏ nhất|Chi phí đường đi|Số ô trên đường|Kết luận' &&
    c1.rows.length === 3 && /Không tối ưu \(nhỏ nhất 4\)$/.test(c1.rows[0]) && /\|Tối ưu$/.test(c1.rows[1]) && /\|Tối ưu$/.test(c1.rows[2]), 'bảng tổng kết P1: ' + JSON.stringify(c1));
  await click('#btn-generate'); // ghi nhớ ngẫu nhiên
  await kind('empty'); const ce = await cmp();
  const tot = function (row) { return Number(row.split('|')[2].replace(/\./g, '')); };
  const byName = function (c, n) { return c.rows.filter(function (r) { return r.indexOf('|' + n + '|') > 0; })[0]; };
  const rk = function (c, n) { return byName(c, n).split('|')[0]; };
  check('PATH-T11-empty', tot(byName(ce, 'Breadth-First Search (BFS)')) === tot(byName(ce, 'Dijkstra')) && rk(ce, 'Breadth-First Search (BFS)') === rk(ce, 'Dijkstra') && ce.rows.every(function (r) { return /\|Tối ưu$/.test(r); }), 'kiểu Trống: ' + JSON.stringify(ce.rows));
  await kind('blocked'); const cb = await cmp();
  check('PATH-T11-blocked', cb.rows.length === 3 && cb.rows.every(function (r) { const c = r.split('|'); return c[8] === '—' && c[9] === '—' && c[10] === 'Không có đường'; }), 'kiểu Không có đường: ' + JSON.stringify(cb.rows));
  await kind('terrain'); let ct = await cmp(); let tries = 0;
  while (!/Không tối ưu \(nhỏ nhất \d+\)$/.test(byName(ct, 'Breadth-First Search (BFS)')) && tries++ < 5) { await click('#btn-generate'); await sleep(300); ct = await cmp(); }
  const cost = function (r) { return r.split('|')[8]; };
  check('PATH-T11-terrain', /Không tối ưu \(nhỏ nhất \d+\)$/.test(byName(ct, 'Breadth-First Search (BFS)')) && /\|Tối ưu$/.test(byName(ct, 'Dijkstra')) && /\|Tối ưu$/.test(byName(ct, 'A* (Manhattan)')) && cost(byName(ct, 'Dijkstra')) === cost(byName(ct, 'A* (Manhattan)')), 'kiểu Địa hình: ' + JSON.stringify(ct.rows));
  await shot('path-compare-terrain');

  // ---- Khung so sánh nhỏ + lưới tối đa 41 cột ----
  await ev("(()=>{const s=document.getElementById('input-size');s.value=41;s.dispatchEvent(new Event('input',{bubbles:true}))})()");
  await kind('walls'); await sleep(500);
  const t41 = await total(); await seek(Math.floor(t41 / 2)); await sleep(400);
  const cb41 = await ev("[...document.querySelectorAll('#compare-grid canvas')].map(c=>c.clientWidth+'x'+c.clientHeight).join(',')");
  const boxes = [];
  for (let i = 0; i < 3; i++) boxes.push(await bbox('#compare-grid article:nth-of-type(' + (i + 1) + ') canvas'));
  const sCell = function (b) { return Math.max(2, Math.floor(Math.min(b.cssW / 41, b.cssH / 23))); };
  const fitOk = boxes.every(function (b) { const s = sCell(b) * b.dpr; return b.x0 >= 0 && b.x1 < b.w && b.y1 < b.h && (b.x1 - b.x0 + 1) <= 41 * s + 1 && (b.y1 - b.y0 + 1) <= 23 * s + 1 && (b.x1 - b.x0 + 1) >= 41 * s * 0.9; });
  check('PATH-small-frame', fitOk && boxes.every(function (b) { return b.cssW > 150 && b.cssH > 100; }), 'khung so sánh ' + cb41 + ', lưới 41×23: ' + JSON.stringify(boxes.map(function (b) { return [b.x0, b.x1, b.y0, b.y1, 's=' + sCell(b)]; })));
  await shot('path-compare-41');
  await ev("(()=>{const s=document.getElementById('input-size');s.value=21;s.dispatchEvent(new Event('input',{bubbles:true}))})()");
  await sleep(300);

  // ---- Panel "Tất cả các bước" ----
  await manual('S2#E/...3'); await pick(['astar']); await sleep(300);
  const tp = await total(); await seek(30); await sleep(300);
  await click('#btn-step-panel-open'); await sleep(400);
  const fl = await ev("[...document.querySelectorAll('#step-panel-filters label')].map(l=>l.textContent.trim()+'='+l.querySelector('input').value).join('|')");
  await click('#step-panel-filters input[value="expand"]'); await sleep(300);
  const ex = await ev("[...document.querySelectorAll('#step-panel-rows .step-row')].map(r=>r.dataset.type).join(',')");
  await click('#step-panel-filters input[value="all"]'); await sleep(200);
  await ev("document.getElementById('step-panel-show-future').click()"); await sleep(300);
  await seek(tp); await sleep(300);
  const dots = await ev(`(()=>{const out={};document.querySelectorAll('#step-panel-rows .step-row [data-role=dot]').forEach(d=>{const t=d.dataset.type;if(out[t])return;const c=getComputedStyle(d);out[t]=[c.width,c.height,c.borderTopStyle,c.borderRadius,c.opacity,c.backgroundColor].join('/')});return out})()`);
  await click('#btn-step-panel-close'); await sleep(200);
  const dk = Object.keys(dots);
  const sig = dk.filter(function (k) { return ['open', 'close', 'skip', 'check', 'path'].indexOf(k) >= 0; }).map(function (k) { return dots[k]; });
  check('PATH-T12-panel', fl === 'Tất cả=all|Duyệt ô=expand|Tập mở=open|Xét ô kề=check|Kết quả=result' && /^(close|skip)(,(close|skip))*$/.test(ex) && ex.indexOf('skip') >= 0 && ['open', 'close', 'skip', 'check', 'path'].every(function (k) { return dk.indexOf(k) >= 0; }) &&
    new Set(sig).size === 5 && /dashed/.test(dots.open) && /solid/.test(dots.close) && /0\.55/.test(dots.skip) && /dashed/.test(dots.check) && /^12px\/5px/.test(dots.path),
  'bộ lọc=' + fl + '; lọc "Duyệt ô" = ' + ex + '; kiểu chấm=' + JSON.stringify(dots));

  // ---- Theme sáng/tối: màu canvas + swatch legend theo token; không reset player ----
  await pick(['dijkstra']); await seek(Math.floor((await total()) / 2)); await sleep(300);
  const pre = await ev("document.getElementById('step-current').textContent");
  const wallD = await px('wall'); await theme('light'); await sleep(400);
  const wallL = await px('wall'); const post = await ev("document.getElementById('step-current').textContent");
  const sw = await ev("(()=>{const out={};document.querySelectorAll('#legend .legend-swatch').forEach(s=>{const c=getComputedStyle(s);out[s.dataset.token]=c.backgroundColor+'|'+c.borderTopStyle+'|'+c.borderTopWidth});return {out:out}})()");
  const lightRgb = await ev(TOKEN_RGB + "(getComputedStyle(document.documentElement).getPropertyValue('--grid-wall'))");
  const wallSw = (sw.out['cell-wall'] || '').split('|')[0];
  check('PATH-theme', wallD > 0 && wallL > 0 && pre === post && wallSw === 'rgb(' + lightRgb.split(',').join(', ') + ')' && sw.out['cell-open'].indexOf('dashed') > 0 && sw.out['cell-current'].indexOf('3px') > 0 && Object.keys(sw.out).length === 11,
    'ô tường (dark/light)=' + wallD + '/' + wallL + '; bước giữ nguyên ' + pre + '→' + post + '; swatch tường=' + wallSw + ' token light=' + lightRgb + '; ' + Object.keys(sw.out).length + ' swatch');
  await shot('path-light');
  await theme('dark');

  // ---- Lưới 1 hàng / 1 cột ----
  const lines = {};
  for (const g of ['S.........E', 'S/./././././././E']) {
    await manual(g); await pick(['grid-bfs']); await seek(Math.floor((await total()) / 2)); await sleep(300);
    lines[g] = await bbox();
  }
  const r1 = lines['S.........E'], c1b = lines['S/./././././././E'];
  check('PATH-1d', r1.x1 - r1.x0 > 4 * (r1.y1 - r1.y0) && c1b.y1 - c1b.y0 > 4 * (c1b.x1 - c1b.x0) && Math.abs((r1.x0 + r1.x1) / 2 - r1.w / 2) <= 2 && Math.abs((c1b.y0 + c1b.y1) / 2 - c1b.h / 2) <= 2,
    '1 hàng: ' + JSON.stringify([r1.x0, r1.x1, r1.y0, r1.y1, r1.w, r1.h]) + '; 1 cột: ' + JSON.stringify([c1b.x0, c1b.x1, c1b.y0, c1b.y1, c1b.w, c1b.h]) + ' (căn giữa, ô vuông)');

  // ---- 375px ----
  await manual('S.#.E/..#../.....'); await pick(['astar']); await kind('walls'); await sleep(300);
  await B.send('Emulation.setDeviceMetricsOverride', { width: 375, height: 800, deviceScaleFactor: 2, mobile: true });
  await sleep(700);
  const mob = await ev("({sw:document.documentElement.scrollWidth,iw:innerWidth,cw:document.getElementById('single-canvas').clientWidth})");
  const mb = await bbox();
  const dprOk = mb.w === Math.round(mb.cssW * mb.dpr);
  await click('#btn-select-all'); await sleep(500);
  const mobC = await ev("({sw:document.documentElement.scrollWidth,iw:innerWidth,tw:document.querySelector('#summary-table').closest('.card').scrollWidth<=document.querySelector('#summary-table').closest('.card').clientWidth+1||getComputedStyle(document.querySelector('#summary-table').parentElement).overflowX})");
  await shot('path-375');
  await B.send('Emulation.clearDeviceMetricsOverride'); await sleep(400);
  check('PATH-375', mob.sw <= mob.iw + 1 && mb.x0 >= 0 && mb.x1 < mb.w && mb.y1 < mb.h && dprOk && mobC.sw <= mobC.iw + 1 && mobC.tw, '375px xem đơn: scrollWidth=' + mob.sw + '/' + mob.iw + ', canvas ' + mob.cw + 'px, hộp lưới=' + JSON.stringify([mb.x0, mb.x1, mb.y0, mb.y1, mb.w, mb.h]) + '; so sánh: ' + JSON.stringify(mobC));

  // ---- Chuyển 4 nhóm ----
  const seen = {};
  for (const cat of ['sorting', 'graph', 'searching', 'pathfinding']) {
    await click('#category-tabs [data-category-id="' + cat + '"]'); await sleep(500);
    seen[cat] = await ev("({kinds:document.querySelectorAll('#input-kind-list input').length,target:getComputedStyle(document.getElementById('target-block')).display!=='none',opts:getComputedStyle(document.getElementById('options-block')).display!=='none',leg:document.querySelectorAll('#legend .legend-item').length,algos:document.querySelectorAll('#algo-list [data-algo-id]').length,label:document.getElementById('input-size-label').textContent,pan:[...document.querySelectorAll('#step-panel-filters input')].length})");
  }
  check('PATH-T13-switch', seen.sorting.kinds === 4 && !seen.sorting.target && !seen.sorting.opts && seen.graph.target && seen.graph.opts && seen.graph.label === 'Số đỉnh' && seen.searching.target && !seen.searching.opts && seen.pathfinding.kinds === 5 && !seen.pathfinding.target && !seen.pathfinding.opts && seen.pathfinding.algos === 5 && seen.pathfinding.label === 'Số cột',
    JSON.stringify(seen));
  const st = await ev("AlgoSim.selfTest({verbose:false})");
  const all = errs();
  check('PATH-selftest-browser', st.ok === true && st.algorithms === V.ALL_ALGO_COUNT && st.cases === V.SELFTEST_CASES && all.length === 0, 'selfTest trình duyệt: ok=' + st.ok + ' ' + st.algorithms + ' thuật toán ' + st.cases + ' ca; lỗi console cả luồng=' + all.length + ' ' + JSON.stringify(all));
};
