'use strict';
/* Kiểm thử giao diện đợt Đồ thị đợt 1 bằng Chrome headless (spec v0.10.0: T3-T6, T13-T15; design: làm mờ, #algo-drop-note, legend, 375px).
   Gọi từ tests/browser-smoke.js nhóm graph1. */
const sleep = require('./cdp').sleep;

const TOKEN_RGB = "(function(t){const m=/^#([0-9a-f]{6})$/i.exec(t.trim());return m?[0,2,4].map(function(k){return parseInt(m[1].substr(k,2),16)}).join(','):t})";
const U = '0-1, 0-2, 1-3, 2-3, 4-5, 6';
const D = '0->1, 0->2, 1->3, 2->3, 3->4, 5->4';

module.exports.run = async function (B, check) {
  const ev = B.ev;
  const click = function (sel) { return ev('document.querySelector(' + JSON.stringify(sel) + ').click()'); };
  const errs = function () { return B.logs.filter(function (l) { return /error|exception/.test(l.type); }); };
  const input = function (id, v, apply) { return ev("(()=>{const m=document.getElementById('" + id + "');m.value=" + JSON.stringify(v) + ";m.dispatchEvent(new Event('input',{bubbles:true}));document.getElementById('" + apply + "').click()})()"); };
  const seek = function (k) { return ev("(()=>{const t=document.getElementById('input-timeline');t.value=" + k + ";t.dispatchEvent(new Event('input',{bubbles:true}))})()"); };
  const total = function () { return ev("Number(document.getElementById('step-total').textContent.replace(/\\./g,''))"); };
  const pick = async function (ids) { await click('#btn-select-none'); for (const id of ids) await click('#algo-list [data-algo-id="' + id + '"] input'); await sleep(300); };
  const setDirected = async function (want) { if ((await ev("document.getElementById('input-opt-directed').checked")) !== want) { await click('#input-opt-directed'); await sleep(300); } };
  const theme = async function (t) { if (!(await ev("document.documentElement.classList.contains('" + t + "')"))) { await click('#btn-theme'); await sleep(300); } };
  const px = function (tok, tol, sel) {
    return ev("(()=>{const rgb=" + TOKEN_RGB + "(getComputedStyle(document.documentElement).getPropertyValue('--graph-" + tok + "'));const c=document.querySelector('" + (sel || '#single-canvas') + "');const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let n=0;const w=rgb.split(',').map(Number);const t=" + (tol || 0) + ";for(let k=0;k<d.length;k+=4)if(Math.abs(d[k]-w[0])<=t&&Math.abs(d[k+1]-w[1])<=t&&Math.abs(d[k+2]-w[2])<=t)n++;return n})()");
  };
  const legend = function () { return ev("[...document.querySelectorAll('#legend .legend-item')].map(e=>e.textContent.trim()).join('|')"); };
  const list = function () {
    return ev(`[...document.querySelectorAll('#algo-list [data-algo-id]')].map(l=>{const i=l.querySelector('input'),h=l.querySelector('[data-role=hint]');return l.dataset.algoId+':'+(i.checked?1:0)+(i.disabled?'d':'')+(l.classList.contains('is-unavailable')?'u':'')+(l.getAttribute('aria-disabled')==='true'?'a':'')+':'+(h&&!h.classList.contains('hidden')?h.textContent:'')}).join(' ; ')`);
  };
  const note = function () { return ev("(()=>{const e=document.getElementById('algo-drop-note');return {vis:getComputedStyle(e).display!=='none',t:e.textContent,role:e.getAttribute('role'),live:e.getAttribute('aria-live')}})()"); };
  const stats = function () { return ev("[...document.querySelectorAll('#single-stats .stat')].map(e=>e.querySelector('.stat-label').textContent+'='+e.querySelector('.stat-value').textContent).join('|')"); };
  const msg = function () { return ev("document.getElementById('explain-current').textContent"); };

  B.logs.length = 0;
  await B.navigate('');
  await click('#category-tabs [data-category-id="graph"]');
  await sleep(500);

  // ---- T3: làm mờ khi vô hướng ----
  const l0 = await list();
  const hasHint = function (s, id) { return s.indexOf(id) >= 0; };
  check('V-T3-undirected', /bfs:1: ; dfs:0: ; connected-components:0: ; cycle-detection:0: ; bipartite-check:0: ; topo-kahn:0dua:Cần bật "Có hướng" ; topo-dfs:0dua:Cần bật "Có hướng" ; prim:0: ; kruskal:0:$/.test(l0), l0);
  // Tương phản chữ gợi ý và tên thuật toán mờ (>= 4.5:1) ở dark và light
  const CONTRAST = `(()=>{const rgb=c=>c.match(/[\\d.]+/g).map(Number);const lum=c=>{const [r,g,b]=c.slice(0,3).map(v=>{v/=255;return v<=0.03928?v/12.92:Math.pow((v+0.055)/1.055,2.4)});return 0.2126*r+0.7152*g+0.0722*b};
    const bgOf=e=>{for(let x=e;x;x=x.parentElement){const c=rgb(getComputedStyle(x).backgroundColor);if(c.length<4||c[3]>0.99)return c}return [255,255,255]};
    const blend=(f,b,a)=>f.slice(0,3).map((v,i)=>v*a+b[i]*(1-a));const ratio=(a,b)=>{const x=lum(a),y=lum(b);return (Math.max(x,y)+0.05)/(Math.min(x,y)+0.05)};
    const it=document.querySelector('#algo-list [data-algo-id=topo-kahn]');const h=it.querySelector('[data-role=hint]'),n=it.querySelector('[data-role=name]');const bg=bgOf(it);
    const hc=rgb(getComputedStyle(h).color);const nc=rgb(getComputedStyle(n).color);const op=Number(getComputedStyle(n).opacity)*Number(getComputedStyle(it).opacity);
    return {hint:+ratio(hc,bg).toFixed(2),name:+ratio(blend(nc,bg,op),bg).toFixed(2),op:op}})()`;
  const ctD = await ev(CONTRAST);
  await theme('light');
  const ctL = await ev(CONTRAST);
  await theme('dark');
  check('V-contrast', ctD.hint >= 4.5 && ctL.hint >= 4.5 && ctD.name >= 3 && ctL.name >= 3, 'tương phản gợi ý/tên thuật toán mờ: dark=' + JSON.stringify(ctD) + ' light=' + JSON.stringify(ctL));
  await click('#algo-list [data-algo-id="topo-kahn"] input');
  await click('#algo-list [data-algo-id="topo-dfs"] label, #algo-list [data-algo-id="topo-dfs"]');
  await sleep(200);
  const l1 = await list();
  check('V-T3-click-disabled', /topo-kahn:0d/.test(l1) && /topo-dfs:0d/.test(l1) && (await ev("document.getElementById('single-title').textContent")) === 'Breadth-First Search (BFS)', 'bấm vào thuật toán mờ không chọn được: ' + l1);
  // Hết chỗ (6) vẫn không bật lại thuật toán mờ: chọn tất cả (5 hợp)
  await click('#btn-select-all');
  await sleep(300);
  const sa = await ev("[...document.querySelectorAll('#algo-list input:checked')].map(i=>i.closest('[data-algo-id]').dataset.algoId).join()");
  const cnt = await ev("document.getElementById('algo-count').textContent");
  check('V-T5-selectAll-undirected', sa === 'bfs,dfs,connected-components,cycle-detection,bipartite-check,prim' && cnt === '6/6', 'Chọn tất cả (vô hướng, 7 thuật toán hợp, giới hạn 6 nên Kruskal không được chọn: spec W11) = ' + sa + ' ' + cnt);

  // ---- T4: bật Có hướng, bỏ CC + hai phía ----
  await setDirected(true);
  const n1 = await note(), l2 = await list();
  check('V-T4-drop', n1.vis && n1.t === 'Đã bỏ chọn Connected Components (BFS), Bipartite Check (BFS), Minimum Spanning Tree (Prim) vì không dùng được khi bật "Có hướng".' && n1.role === 'status' && n1.live === 'polite' &&
    /connected-components:0dua:Chỉ cho đồ thị vô hướng/.test(l2) && /bipartite-check:0dua:Chỉ cho đồ thị vô hướng/.test(l2) && /prim:0dua:Chỉ cho đồ thị vô hướng/.test(l2) && /kruskal:0dua:Chỉ cho đồ thị vô hướng/.test(l2) && /bfs:1:/.test(l2) && /dfs:1:/.test(l2) && /cycle-detection:1:/.test(l2) && /topo-kahn:0:/.test(l2), JSON.stringify(n1) + ' ' + l2);
  await click('#btn-select-all');
  await sleep(300);
  const sa2 = await ev("[...document.querySelectorAll('#algo-list input:checked')].map(i=>i.closest('[data-algo-id]').dataset.algoId).join()");
  const n2 = await note();
  check('V-T5-selectAll-directed', sa2 === 'bfs,dfs,cycle-detection,topo-kahn,topo-dfs' && !n2.vis, 'Chọn tất cả (có hướng) = ' + sa2 + '; thông báo ẩn=' + !n2.vis);
  // Kahn + tô-pô DFS rồi tắt: thay bằng BFS
  await pick(['topo-kahn', 'topo-dfs']);
  await setDirected(false);
  const n3 = await note(), l3 = await list();
  check('V-T4-replace', n3.t === 'Đã bỏ chọn Topological Sort (Kahn), Topological Sort (DFS) vì không dùng được khi tắt "Có hướng". Đã chọn Breadth-First Search (BFS) thay thế.' && /bfs:1:/.test(l3) && /topo-kahn:0dua/.test(l3) && (await ev("document.getElementById('single-title').textContent")) === 'Breadth-First Search (BFS)', JSON.stringify(n3) + ' ' + l3);
  // Bật lại: không khôi phục, thông báo ẩn
  await setDirected(true);
  const n4 = await note(), l4 = await list();
  check('V-T4-noRestore', !n4.vis && /^bfs:1: ; dfs:0: ; connected-components:0dua:Chỉ cho đồ thị vô hướng ; cycle-detection:0: ; bipartite-check:0dua:Chỉ cho đồ thị vô hướng ; topo-kahn:0: ; topo-dfs:0: ; prim:0dua:Chỉ cho đồ thị vô hướng ; kruskal:0dua:Chỉ cho đồ thị vô hướng$/.test(l4), JSON.stringify(n4) + ' ' + l4);
  // Thông báo ẩn khi đổi lựa chọn thuật toán
  await pick(['topo-kahn']);
  await setDirected(false);
  await click('#algo-list [data-algo-id="dfs"] input');
  await sleep(200);
  const n5 = await note();
  check('V-T4-hideOnChange', !n5.vis && n5.t === '', 'đổi lựa chọn → ẩn thông báo: ' + JSON.stringify(n5));
  // Đổi nhóm rồi quay lại
  await setDirected(true);
  await pick(['topo-kahn']);
  await click('#category-tabs [data-category-id="sorting"]'); await sleep(400);
  await click('#category-tabs [data-category-id="graph"]'); await sleep(500);
  const back = await ev("({d:document.getElementById('input-opt-directed').checked,t:document.getElementById('single-title').textContent})");
  const n6 = await note();
  check('V-T4-category', back.d === false && back.t === 'Breadth-First Search (BFS)' && !n6.vis, JSON.stringify([back, n6]));
  // Sắp xếp / Tìm kiếm: không mục nào bị mờ, Chọn tất cả như cũ
  const old = [];
  for (const c of ['sorting', 'searching']) {
    await click('#category-tabs [data-category-id="' + c + '"]'); await sleep(400);
    const o = await ev("({u:document.querySelectorAll('#algo-list .is-unavailable').length,d:document.querySelectorAll('#algo-list input:disabled').length,h:[...document.querySelectorAll('#algo-list [data-role=hint]')].filter(e=>!e.classList.contains('hidden')).length,n:document.querySelectorAll('#algo-list [data-algo-id]').length,leg:document.querySelectorAll('#legend .legend-item').length})");
    await click('#btn-select-all'); await sleep(300);
    const c6 = await ev("document.querySelectorAll('#algo-list input:checked').length+'|'+document.getElementById('algo-count').textContent");
    old.push(c + ':' + JSON.stringify(o) + ':' + c6);
    await click('#btn-select-none'); await click('#algo-list [data-algo-id] input'); await sleep(200);
  }
  check('V-T17-oldGroups', old[0] === 'sorting:{"u":0,"d":0,"h":0,"n":10,"leg":7}:6|6/6' && old[1] === 'searching:{"u":0,"d":0,"h":0,"n":6,"leg":6}:6|6/6', 'Sắp xếp/Tìm kiếm: không mờ/khóa/gợi ý, legend như cũ, Chọn tất cả = 6: ' + old.join(' ; '));
  await click('#category-tabs [data-category-id="graph"]'); await sleep(500);

  // ---- T6: legend theo thuật toán ----
  const LEG = {
    bfs: 'Chưa thăm|Trong hàng đợi / ngăn xếp|Đang xét|Đã xong|Không tới được|Cạnh đang xét|Cạnh cây duyệt|Đỉnh bắt đầu (s)',
    'connected-components': 'Chưa thăm|Trong hàng đợi / ngăn xếp|Đang xét|Thành phần|Cạnh đang xét|Cạnh cây duyệt',
    'cycle-detection': 'Chưa thăm|Trong hàng đợi / ngăn xếp|Đang xét|Đã xong|Cạnh đang xét|Cạnh cây duyệt|Chu trình / cạnh xung đột',
    'bipartite-check': 'Chưa thăm|Trong hàng đợi / ngăn xếp|Đang xét|Phía A|Phía B|Cạnh đang xét|Cạnh cây duyệt|Chu trình / cạnh xung đột'
  };
  const lg = [];
  for (const id of Object.keys(LEG)) { await pick([id]); const t = await legend(); if (t !== LEG[id]) lg.push(id + ': ' + t); }
  await pick([]); const lnone = await legend();
  await setDirected(true);
  await pick(['topo-kahn']); const lk = await legend();
  await pick(['topo-dfs']); const ld = await legend();
  await pick(['bfs', 'topo-kahn']); const lu = await legend();
  check('V-T6-legend', lg.length === 0 && lnone === 'Chưa thăm|Trong hàng đợi / ngăn xếp|Đang xét|Cạnh đang xét' && lk === 'Chưa thăm|Trong hàng đợi / ngăn xếp|Đang xét|Đã xong|Kẹt do chu trình|Cạnh đang xét' &&
    ld === 'Chưa thăm|Trong hàng đợi / ngăn xếp|Đang xét|Đã xong|Cạnh đang xét|Cạnh cây duyệt|Chu trình / cạnh xung đột' && lu === 'Chưa thăm|Trong hàng đợi / ngăn xếp|Đang xét|Đã xong|Không tới được|Kẹt do chu trình|Cạnh đang xét|Cạnh cây duyệt|Đỉnh bắt đầu (s)',
    'legend: ' + lg.join(' ; ') + ' | không chọn: ' + lnone + ' | kahn: ' + lk + ' | topo-dfs: ' + ld + ' | bfs+kahn: ' + lu);
  await setDirected(false);

  // ---- Thành phần liên thông: ví dụ U ----
  await pick(['connected-components']);
  await input('input-manual', U, 'btn-apply-manual');
  await sleep(300);
  const info = await ev("({dt:[...document.querySelectorAll('.info-grid dt')].map(e=>e.textContent).join(),wg:document.getElementById('info-wholegraph').textContent,sp:document.getElementById('info-shortestpath').textContent,pc:document.querySelectorAll('#pseudocode-list li').length,title:document.getElementById('single-title').textContent})");
  const tot = await total();
  await seek(tot); await sleep(300);
  const ccEnd = await msg(), ccStats = await stats();
  const c1 = await px('comp-1', 6), c2 = await px('comp-2', 6), c3 = await px('comp-3', 6), start = await px('start', 0);
  check('V-CC-U', info.wg === 'Có' && info.sp === 'Không' && /Duyệt toàn đồ thị/.test(info.dt) && tot === 32 && ccEnd === 'Hoàn tất! 3 thành phần: {0, 1, 2, 3}, {4, 5}, {6}.' && ccStats === 'Đỉnh đã thăm=7|Cạnh đã xét=10|Bước=32 / 32' && c1 > 200 && c2 > 100 && c3 > 100 && start < 100,
    JSON.stringify([info, tot, ccEnd, ccStats, c1, c2, c3, 'start px=' + start + ' (<100: chỉ chữ số trọng số trùng màu --graph-start; không có vòng đỉnh bắt đầu)']));
  await input('input-target', '5', 'btn-apply-target'); await sleep(300);
  check('V-T15-start', (await total()) === 32 && !/^$/.test(await msg()), 'đổi s=5: tổng vẫn 32');
  await input('input-target', '0', 'btn-apply-target');

  // ---- Panel: bộ lọc Chu trình / xung đột + chấm cycle, dùng Cycle Detection trên U' ----
  await pick(['cycle-detection']);
  await input('input-manual', U + ', 1-2', 'btn-apply-manual'); await sleep(300);
  const ct = await total();
  await seek(ct); await sleep(300);
  const cyEnd = await msg(), cyPx = await px('edge-cycle', 10);
  await ev("document.activeElement&&document.activeElement.blur()");
  await B.key('l', 'KeyL', 'l'); await sleep(500);
  const pn = await ev("({open:document.getElementById('step-panel').classList.contains('is-open'),f:[...document.querySelectorAll('#step-panel-filters label')].map(b=>b.textContent.trim()).join('|')})");
  await ev("document.querySelector('#step-panel-filters input[value=\"cycle\"]').click()"); await sleep(400);
  const rows = await ev("[...document.querySelectorAll('#step-panel-rows .step-row')].map(r=>(r.querySelector('.step-row-dot')||{dataset:{}}).dataset.type+':'+r.textContent.replace(/\\s+/g,' ').trim().slice(0,60))");
  const dotBg = await ev("(()=>{const d=document.querySelector('.step-row-dot[data-type=cycle]');return d?getComputedStyle(d).backgroundColor+'|'+getComputedStyle(d).width:null})()");
  await B.key('Escape', 'Escape'); await sleep(300);
  check('V-T14-panel', ct === 12 && cyEnd === "Hoàn tất! Có chu trình: 0 – 1 – 2 – 0." && cyPx > 50 && pn.open && /Chu trình \/ xung đột/.test(pn.f) && rows.length === 1 && /^cycle:/.test(rows[0]) && !!dotBg, JSON.stringify([ct, cyEnd, 'cycleEdge px=' + cyPx, pn, rows, dotBg]));

  // ---- Hai phía: sides + xung đột ----
  await pick(['bipartite-check']);
  await input('input-manual', U, 'btn-apply-manual'); await sleep(300);
  await seek(await total()); await sleep(300);
  const bEnd = await msg(), pa = await px('side-a', 8), pb = await px('side-b', 8);
  await input('input-manual', U + ', 1-2', 'btn-apply-manual'); await sleep(300);
  const bt = await total();
  await seek(bt); await sleep(300);
  const bEnd2 = await msg(), bcy = await px('edge-cycle', 10);
  check('V-B-sides', bEnd === 'Hoàn tất! Hai phía: A = {0, 3, 4, 6}, B = {1, 2, 5}.' && pa > 150 && pb > 100 && bt === 14 && bEnd2 === 'Hoàn tất! Không hai phía: chu trình lẻ 2 – 0 – 1 – 2.' && bcy > 50, JSON.stringify([bEnd, pa, pb, bt, bEnd2, bcy]));

  // ---- Có hướng: Kahn / tô-pô DFS / dải đáy hai hàng; ca không có nguồn ----
  await setDirected(true);
  await pick(['topo-kahn']);
  await input('input-manual', D, 'btn-apply-manual'); await sleep(300);
  const kt = await total();
  await seek(kt); await sleep(300);
  const kEnd = await msg(), kStats = await stats();
  await input('input-manual', D + ', 4->1', 'btn-apply-manual'); await sleep(300);
  const kt2 = await total();
  await seek(kt2); await sleep(300);
  const kEnd2 = await msg(), stuck = await px('node-stuck', 10);
  check('V-K-D', kt === 25 && kEnd === 'Hoàn tất! Thứ tự tô-pô: 0 → 5 → 1 → 2 → 3 → 4.' && kStats === 'Đỉnh đã thăm=6|Cạnh đã xét=6|Bước=25 / 25' && kt2 === 14 && kEnd2 === 'Hoàn tất! Không có thứ tự tô-pô: 3 đỉnh kẹt do chu trình {1, 3, 4}.' && stuck > 30, JSON.stringify([kt, kEnd, kStats, kt2, kEnd2, 'stuck px=' + stuck]));
  await input('input-manual', '0->1, 1->2, 2->0', 'btn-apply-manual'); await sleep(300);
  const ns = await total();
  const nsMsg = await msg();
  await click('#btn-play'); await sleep(600);
  await click('#btn-step-panel-open'); await sleep(400);
  await ev("document.querySelector('#step-panel-filters input[value=\"all\"]').click()"); await sleep(300);
  const nsPanel = await ev("document.querySelectorAll('#step-panel-rows .step-row').length");
  await click('#btn-step-panel-open'); await sleep(300);
  await pick(['topo-kahn', 'cycle-detection', 'topo-dfs']);
  await sleep(500);
  const cmp = await ev("({n:document.querySelectorAll('#compare-view canvas').length,rows:[...document.querySelectorAll('#summary-body tr')].map(r=>[...r.children].map(c=>c.textContent.trim()).slice(0,3).join('|')),ranks:[...document.querySelectorAll('.rank-badge, [data-role=rank]')].map(e=>e.textContent.trim()).join('|')})");
  await seek(await total()); await sleep(500);
  const cmp2 = await ev("({rows:[...document.querySelectorAll('#summary-body tr')].map(r=>[...r.children].map(c=>c.textContent.trim()).join('|'))})");
  check('V-K-noSource', ns === 1 && /^Sẵn sàng/.test(nsMsg) && nsPanel === 2 && cmp.n === 3 && cmp2.rows.length === 3 && errs().length === 0, JSON.stringify([ns, nsMsg, nsPanel, cmp, cmp2, errs().length]));

  // ---- So sánh vô hướng: cc + bipartite + cycle (hạng) ----
  await setDirected(false);
  await input('input-manual', U, 'btn-apply-manual'); await sleep(300);
  await pick(['connected-components', 'bipartite-check', 'cycle-detection']);
  await sleep(500);
  await seek(await total()); await sleep(500);
  const cmp3 = await ev("({head:[...document.querySelectorAll('#summary-table thead th')].map(t=>t.textContent.trim()).join('|'),rows:[...document.querySelectorAll('#summary-body tr')].map(r=>[...r.children].map(c=>c.textContent.trim()).join('|')),canv:document.querySelectorAll('#compare-view canvas').length,lg:[...document.querySelectorAll('#legend .legend-item')].map(e=>e.textContent.trim()).join('|')})");
  const rk = cmp3.rows.map(function (r) { return r.split('|').slice(0, 3).join('|'); }).sort().join(' ; ');
  check('V-T6-compare', cmp3.canv === 3 && /Kết luận$/.test(cmp3.head) && /^Hạng|1\|Cycle Detection/.test(cmp3.rows.join()) && cmp3.rows.some(function (r) { return /^1\|Cycle Detection \(DFS\)\|16\|/.test(r); }) && cmp3.rows.filter(function (r) { return /^2\|/.test(r); }).length === 2 &&
    /Thành phần/.test(cmp3.lg) && /Phía A/.test(cmp3.lg) && /Đã xong/.test(cmp3.lg), JSON.stringify([rk, cmp3.head, cmp3.lg]));
  const kc = cmp3.rows.map(function (r) { return r.split('|').slice(-1)[0]; }).join(' ; ');
  check('V-T14-conclusion', /3 thành phần: \{0, 1, 2, 3\}, \{4, 5\}, \{6\}/.test(kc) && /Hai phía: A = \{0, 3, 4, 6\}, B = \{1, 2, 5\}/.test(kc) && /Có chu trình: 0 – 1 – 3 – 2 – 0/.test(kc), kc);

  // ---- Theme + 375px ----
  await theme('light');
  await pick(['connected-components']);
  await seek(await total()); await sleep(300);
  const lc = await px('comp-1', 8);
  await pick(['bipartite-check']); await seek(await total()); await sleep(300);
  const lsa = await px('side-a', 8), lsb = await px('side-b', 8);
  check('V-theme-light', lc > 150 && lsa > 100 && lsb > 80, 'light: comp-1=' + lc + ' side-a=' + lsa + ' side-b=' + lsb);
  await theme('dark');
  await B.send('Emulation.setDeviceMetricsOverride', { width: 375, height: 800, deviceScaleFactor: 1, mobile: true });
  await sleep(600);
  await setDirected(false);
  await click('#btn-sidebar-open'); await sleep(500);
  const mob = await ev(`(()=>{const items=[...document.querySelectorAll('#algo-list [data-algo-id]')];const sb=document.getElementById('sidebar').getBoundingClientRect();
    return {sw:document.documentElement.scrollWidth,iw:innerWidth,over:items.filter(l=>{const r=l.getBoundingClientRect();return r.right>sb.right+1||l.scrollWidth>l.clientWidth+1}).map(l=>l.dataset.algoId),
    hints:items.map(l=>{const h=l.querySelector('[data-role=hint]');if(!h||h.classList.contains('hidden'))return null;const r=h.getBoundingClientRect(),p=l.getBoundingClientRect();return {w:Math.round(r.width),inside:r.right<=p.right+1,h:Math.round(r.height)}}).filter(Boolean)}})()`);
  await setDirected(true);
  const dn = await note();
  const mob2 = await ev(`(()=>{const e=document.getElementById('algo-drop-note');const r=e.getBoundingClientRect();return {vis:getComputedStyle(e).display!=='none',w:Math.round(r.width),inside:r.right<=innerWidth,sw:document.documentElement.scrollWidth}})()`);
  await click('#btn-sidebar-close'); await sleep(400);
  await pick(['topo-kahn']); await seek(await total()); await sleep(300);
  const shot = await ev("(()=>{const c=document.getElementById('single-canvas');const r=c.getBoundingClientRect();return {w:Math.round(r.width),h:Math.round(r.height),sw:document.documentElement.scrollWidth,iw:innerWidth}})()");
  check('V-375', mob.sw <= mob.iw && mob.over.length === 0 && mob.hints.every(function (h) { return h.inside; }) && mob2.inside && mob2.sw <= 375 && shot.sw <= shot.iw, JSON.stringify([mob, dn, mob2, shot]));
  await B.send('Emulation.clearDeviceMetricsOverride'); await sleep(400);
  check('V-console', errs().length === 0, 'error/exception sau toàn bộ luồng đợt 1: ' + JSON.stringify(errs()));
};
