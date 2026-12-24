'use strict';
/* Kiểm thử giao diện nhóm Đồ thị bằng Chrome headless (spec nhóm G1-G2, G5-G6, G10-G12, G14-G15; design D2-D6).
   Gọi từ tests/browser-smoke.js nhóm graph. Chụp ảnh vào thư mục SHOT_DIR (nếu có). */
const fs = require('fs');
const path = require('path');
const sleep = require('./cdp').sleep;
const V = require('./version');

const TOKEN_RGB = "(function(t){const m=/^#([0-9a-f]{6})$/i.exec(t.trim());return m?[0,2,4].map(function(k){return parseInt(m[1].substr(k,2),16)}).join(','):t})";
const EDGES = '0-1, 0-2, 1-3, 2-3, 3-4, 5-6'; // thành phần của đỉnh 0 = {0..4}; 5, 6 không tới được

module.exports.run = async function (B, check) {
  const ev = B.ev;
  const click = function (sel) { return ev('document.querySelector(' + JSON.stringify(sel) + ').click()'); };
  const errs = function () { return B.logs.filter(function (l) { return /error|exception/.test(l.type); }); };
  const input = function (id, v, apply) { return ev("(()=>{const m=document.getElementById('" + id + "');m.value=" + JSON.stringify(v) + ";m.dispatchEvent(new Event('input',{bubbles:true}));document.getElementById('" + apply + "').click()})()"); };
  const seek = function (k) { return ev("(()=>{const t=document.getElementById('input-timeline');t.value=" + k + ";t.dispatchEvent(new Event('input',{bubbles:true}))})()"); };
  const theme = async function (t) { if (!(await ev("document.documentElement.classList.contains('" + t + "')"))) { await click('#btn-theme'); await sleep(300); } };
  const pickAlgos = async function (ids) { await click('#btn-select-none'); for (const id of ids) await click('#algo-list [data-algo-id="' + id + '"] input'); await sleep(250); };
  const view = async function (w, h, mobile) { await B.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: !!mobile }); await sleep(500); };
  const shot = async function (name) {
    if (!process.env.SHOT_DIR) return;
    const r = await B.send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(path.join(process.env.SHOT_DIR, name + '.png'), Buffer.from(r.result.data, 'base64'));
  };
  const total = function () { return ev("Number(document.getElementById('step-total').textContent.replace(/\\./g,''))"); };
  const px = function (sel, tok, tol) {
    return ev("(()=>{const rgb=" + TOKEN_RGB + "(getComputedStyle(document.documentElement).getPropertyValue('--graph-" + tok + "'));const c=document.querySelector('" + sel + "');const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let n=0;const w=rgb.split(',').map(Number);const t=" + (tol || 0) + ";for(let k=0;k<d.length;k+=4)if(Math.abs(d[k]-w[0])<=t&&Math.abs(d[k+1]-w[1])<=t&&Math.abs(d[k+2]-w[2])<=t)n++;return n})()");
  };
  const stats = function () { return ev("[...document.querySelectorAll('#single-stats .stat')].map(e=>e.querySelector('.stat-label').textContent+'='+e.querySelector('.stat-value').textContent).join('|')"); };
  const msg = function () { return ev("document.getElementById('explain-current').textContent"); };

  B.logs.length = 0;
  await B.navigate('');
  // G1: tab, chọn sẵn BFS
  await click('#category-tabs [data-category-id="graph"]');
  await sleep(500);
  const g1 = await ev(`(()=>{const t=[...document.querySelectorAll('#category-tabs .cat-tab')];return {tabs:t.map(x=>x.dataset.categoryId+':'+x.classList.contains('is-active')+':'+x.classList.contains('is-soon')),
    soon:t.map(x=>{const e=x.querySelector('[data-role=soon]');return e?getComputedStyle(e).display!=='none':false}),names:t.map(x=>x.textContent.replace(/\\s+/g,' ').trim()),
    ids:[...document.querySelectorAll('#algo-list [data-algo-id]')].map(e=>e.dataset.algoId),checked:[...document.querySelectorAll('#algo-list input')].map(i=>i.checked),title:document.getElementById('single-title').textContent}})()`);
  check('G1', g1.tabs.join() === 'sorting:false:false,searching:false:false,graph:true:false,pathfinding:false:false' && g1.soon.join() === 'false,false,false,false' && g1.ids.join() === 'bfs,dfs,connected-components,cycle-detection,bipartite-check,topo-kahn,topo-dfs,prim,kruskal' &&
    g1.checked.join() === 'true,false,false,false,false,false,false,false,false' && g1.title === 'Breadth-First Search (BFS)', JSON.stringify(g1));
  // G2: sidebar
  const g2 = await ev(`(()=>{const v=function(e){return !e.classList.contains('hidden')};const sz=document.getElementById('input-size');
    return {sizeLabel:document.getElementById('input-size-label').textContent,min:sz.min,max:sz.max,val:sz.value,out:document.getElementById('input-size-value').textContent,
    radios:[...document.querySelectorAll('input[name=input-kind]')].map(r=>r.value+'|'+r.nextElementSibling.textContent+'|'+r.checked).join(),
    opt:v(document.getElementById('options-block')),sw:(()=>{const s=document.getElementById('input-opt-directed');return s?[s.type,s.getAttribute('role'),s.checked,s.getAttribute('aria-describedby')].join('|'):null})(),
    swLabel:document.querySelector('.switch-label').textContent,swState:getComputedStyle(document.querySelector('.switch-state'),'::after').content,hintTxt:document.getElementById('input-opt-directed-hint').textContent,
    mLabel:document.getElementById('input-manual-label').textContent,mPh:document.getElementById('input-manual').placeholder,mMode:document.getElementById('input-manual').getAttribute('inputmode'),
    mHint:v(document.getElementById('input-manual-hint'))?document.getElementById('input-manual-hint').textContent:null,
    tb:v(document.getElementById('target-block')),tLabel:document.getElementById('input-target-label').textContent,tVal:document.getElementById('input-target').value,tPh:document.getElementById('input-target').placeholder,
    tModes:[...document.querySelectorAll('#target-modes button')].map(b=>b.textContent+'|'+b.getAttribute('aria-pressed')).join(),tAria:document.getElementById('target-modes').getAttribute('aria-label'),
    legend:[...document.querySelectorAll('#legend .legend-item')].map(e=>e.textContent.trim()).join()}})()`);
  check('G2', g2.sizeLabel === 'Số đỉnh' && g2.min === '4' && g2.max === '16' && g2.val === '8' && g2.out === '8' &&
    g2.radios === 'sparse|Thưa|true,dense|Dày|false,tree|Cây|false,grid|Lưới|false,disconnected|Không liên thông|false,dag|Phân tầng (DAG)|false' && g2.opt && g2.sw === 'checkbox|switch|false|input-opt-directed-hint' && g2.swLabel === 'Có hướng' &&
    /Tắt/.test(g2.swState) && g2.hintTxt === 'Bật: cạnh u-v chỉ đi từ u sang v' && g2.mLabel === 'Nhập danh sách cạnh' && g2.mPh === 'VD: 0-1:4, 1-2:7, 2-3' && g2.mMode === 'text' && /^Cạnh dạng u-v hoặc u-v:w \(w là trọng số nguyên 1–9/.test(g2.mHint) &&
    g2.tb && g2.tLabel === 'Đỉnh bắt đầu (s)' && g2.tVal === '0' && g2.tPh === 'VD: 0' && g2.tModes === 'Đỉnh 0|true,Ngẫu nhiên|false' && g2.tAria === 'Chọn nhanh đỉnh bắt đầu' &&
    g2.legend === 'Chưa thăm,Trong hàng đợi / ngăn xếp,Đang xét,Đã xong,Không tới được,Cạnh đang xét,Cạnh cây duyệt,Đỉnh bắt đầu (s)', JSON.stringify(g2));
  // G11: xem đơn
  const g11 = await ev(`({dt:[...document.querySelectorAll('.info-grid dt')].map(e=>e.textContent).join(),sp:document.getElementById('info-shortestpath')&&document.getElementById('info-shortestpath').textContent,wg:document.getElementById('info-wholegraph')&&document.getElementById('info-wholegraph').textContent,
    stable:!!document.getElementById('info-stable'),req:!!document.getElementById('info-requiressorted'),avg:document.getElementById('info-avg').textContent,aria:document.getElementById('single-canvas').getAttribute('aria-label'),
    pc:[...document.querySelectorAll('#pseudocode-list li')].length,st:[...document.querySelectorAll('#single-stats .stat')].map(e=>e.querySelector('.stat-label').textContent).join()})`);
  check('G11', g11.dt === 'Tốt nhất,Trung bình,Xấu nhất,Bộ nhớ,Đường đi ngắn nhất,Duyệt toàn đồ thị,Dùng trọng số' && g11.wg === 'Không' && g11.sp === 'Có' && !g11.stable && !g11.req && g11.avg === 'O(V + E)' && g11.aria === 'Đồ thị mô phỏng thuật toán duyệt' && g11.pc === 8 &&
    g11.st === 'Đỉnh đã thăm,Cạnh đã xét,Bước', JSON.stringify(g11));
  // Nhập tay: lỗi và note
  await input('input-manual', '0-1, x', 'btn-apply-manual');
  const e1 = await ev("({t:document.getElementById('input-manual-error').textContent,vis:!document.getElementById('input-manual-error').classList.contains('hidden'),inv:document.getElementById('input-manual').classList.contains('is-invalid'),hint:!document.getElementById('input-manual-hint').classList.contains('hidden')})");
  await input('input-manual', '0-1, 0-2, 1-3, 2-3, 3-4, 5-6, 8', 'btn-apply-manual');
  const m1 = await ev("({n:document.getElementById('input-size-value').textContent,sz:document.getElementById('input-size').value,note:document.getElementById('input-manual-note-text').textContent,err:document.getElementById('input-manual-error').classList.contains('hidden')})");
  check('G4-ui', e1.t === 'Mục "x" không hợp lệ: dùng dạng u-v hoặc u-v:w (vd 0-1 hoặc 0-1:5), hoặc một số đỉnh đơn lẻ.' && e1.vis && e1.inv && e1.hint && m1.n === '9' && m1.sz === '9' && m1.note === 'Đỉnh 7 không có cạnh nào (đỉnh cô lập).' && m1.err, JSON.stringify([e1, m1]));
  await input('input-manual', EDGES, 'btn-apply-manual');
  // G5: đỉnh bắt đầu
  await input('input-target', '99', 'btn-apply-target');
  const t1 = await ev("({e:document.getElementById('input-target-error').textContent,tot:document.getElementById('step-total').textContent,inv:document.getElementById('input-target').classList.contains('is-invalid')})");
  await input('input-target', '2', 'btn-apply-target');
  const t2 = await ev("({tot:document.getElementById('step-total').textContent,pr:[...document.querySelectorAll('#target-modes button')].map(b=>b.getAttribute('aria-pressed')).join()})");
  const bad = [];
  for (let k = 0; k < 20; k++) {
    await click('#target-modes [data-mode="random"]');
    const v = Number(await ev("document.getElementById('input-target').value"));
    if (v < 0 || v > 6) bad.push(v);
  }
  await click('#target-modes [data-mode="first"]');
  const t3 = await ev("({v:document.getElementById('input-target').value,pr:[...document.querySelectorAll('#target-modes button')].map(b=>b.getAttribute('aria-pressed')).join()})");
  check('G5-ui', t1.e === 'Đỉnh "99" không tồn tại: đồ thị có 7 đỉnh (0–6).' && t1.inv && t2.tot === '26' && t2.pr === 'false,false' && bad.length === 0 && t3.v === '0' && t3.pr === 'true,false', JSON.stringify([t1, t2, bad, t3]));
  // Chạy BFS tới cuối: s = 0, 26 step; 5, 6 không tới được
  await seek(26);
  await sleep(200);
  const f1 = await ev("({msg:document.getElementById('explain-current').textContent,tot:document.getElementById('step-total').textContent})");
  const fs1 = await stats();
  const fin = await px('#single-canvas', 'node-finished'), unr = await px('#single-canvas', 'node-unreachable', 30), tree = await px('#single-canvas', 'edge-tree');
  await shot('bfs-end-dark');
  check('G10-end', f1.tot === '26' && f1.msg === 'Hoàn tất! Đã thăm 5/7 đỉnh theo thứ tự: 0 → 1 → 2 → 3 → 4. Không tới được từ đỉnh 0: 5, 6.' && fs1 === 'Đỉnh đã thăm=5|Cạnh đã xét=10|Bước=26 / 26' && fin > 300 && unr > 30 && tree > 100,
    JSON.stringify([f1, fs1]) + ' px finished=' + fin + ' unreachable=' + unr + ' tree=' + tree);
  await seek(9); await sleep(200); // đang duyệt: có đỉnh đang xét, đỉnh trong hàng đợi, cạnh đang xét
  const cur = await px('#single-canvas', 'node-current'), fr = await px('#single-canvas', 'node-frontier', 10), ae = await px('#single-canvas', 'edge-active');
  const unv = await px('#single-canvas', 'node-unreachable', 30);
  await shot('bfs-mid-dark');
  check('G10-mid', cur > 100 && fr > 100 && ae > 30 && unv === 0, 'bước 9 (dark): px current=' + cur + ' frontier=' + fr + ' activeEdge=' + ae + ' unreachable(chưa được tô)=' + unv + '; ' + await msg());
  await theme('light');
  await seek(9); await sleep(200);
  const lcur = await px('#single-canvas', 'node-current'), lae = await px('#single-canvas', 'edge-active');
  await shot('bfs-mid-light');
  await seek(26); await sleep(200);
  const lfin = await px('#single-canvas', 'node-finished'), lunr = await px('#single-canvas', 'node-unreachable', 30);
  await shot('bfs-end-light');
  check('G10-theme', lcur > 100 && lae > 30 && lfin > 300 && lunr > 30, 'light: current=' + lcur + ' activeEdge=' + lae + ' finished=' + lfin + ' unreachable=' + lunr);
  await theme('dark');
  // Có hướng với cạnh hai chiều: nhập 0-1, 1-0, 1-2 → vô hướng 3 đỉnh 13... (0-1, 1-2: V=3, E=4 → 14), có hướng E=3 → 13
  await input('input-manual', '0-1, 1-0, 1-2', 'btn-apply-manual');
  const u1 = await total();
  const nu = await ev("document.getElementById('input-manual-note-text').textContent");
  await click('#input-opt-directed');
  await sleep(300);
  const d1 = await total();
  const st = await ev("({chk:document.getElementById('input-opt-directed').checked,state:getComputedStyle(document.querySelector('.switch-state'),'::after').content,man:document.getElementById('input-manual').value,tv:document.getElementById('input-target').value})");
  await seek(d1);
  const dm = await msg();
  await shot('bfs-directed-bidirectional-dark');
  await click('#input-opt-directed');
  await sleep(300);
  const u2 = await total();
  check('G6-ui', u1 === 14 && d1 === 13 && u2 === 14 && st.chk && /Bật/.test(st.state) && st.tv === '0' && /hai chiều/.test(nu) && /^Hoàn tất! Đã thăm cả 3 đỉnh/.test(dm), JSON.stringify([u1, d1, u2, st, dm]));
  // Công tắc bằng bàn phím: focus + Space đổi trạng thái, có viền focus; selfTest chạy trong trình duyệt
  await input('input-manual', EDGES, 'btn-apply-manual');
  await sleep(300);
  const sw0 = await ev("document.getElementById('input-opt-directed').checked");
  await ev("document.getElementById('input-opt-directed').focus()");
  await B.key(' ', 'Space', ' ');
  await sleep(300);
  const sw1 = await ev("({chk:document.getElementById('input-opt-directed').checked,tot:document.getElementById('step-total').textContent,focus:document.activeElement.id,outline:getComputedStyle(document.querySelector('.switch-input:focus-visible + .switch-track')||document.body).outlineStyle})");
  await click('#input-opt-directed'); await sleep(300);
  const stt = await ev("(()=>{const r=AlgoSim.selfTest({verbose:false});return {ok:r.ok,cases:r.cases}})()");
  check('G3-key', sw0 === false && sw1.chk === true && sw1.focus === 'input-opt-directed' && sw1.tot === '21', 'Space đổi công tắc "Có hướng" (EDGES có hướng s=0: 21 step): ' + JSON.stringify([sw0, sw1]));
  check('G9-browser', stt.ok === true && stt.cases === V.SELFTEST_CASES, 'AlgoSim.selfTest() trong trình duyệt: ' + JSON.stringify(stt));
  // Tự sinh: 5 kiểu × radio, mỗi kiểu chạy được, không lỗi
  const kinds = [];
  for (const k of ['sparse', 'dense', 'tree', 'grid', 'disconnected']) { await click('input[name=input-kind][value="' + k + '"]'); await sleep(150); kinds.push((await total()) > 4); }
  const bigOk = await (async function () { await ev("(()=>{const s=document.getElementById('input-size');s.value=16;s.dispatchEvent(new Event('input',{bubbles:true}))})()"); await sleep(200); return (await total()) > 4; })();
  await click('input[name=input-kind][value="dense"]'); await sleep(200);
  await seek(await total());
  const mid16 = await msg();
  await shot('dense16-end-dark');
  check('G3-ui', kinds.every(Boolean) && bigOk && /^Hoàn tất! Đã thăm cả 16 đỉnh/.test(mid16) && errs().length === 0, '5 kiểu: ' + kinds + '; n=16 dense: ' + mid16.slice(0, 40) + '; error=' + errs().length);
  await ev("(()=>{const s=document.getElementById('input-size');s.value=8;s.dispatchEvent(new Event('input',{bubbles:true}))})()");
  await sleep(500); // thanh kéo kích thước có debounce: chờ nó chạy xong trước khi nhập tay
  await click('input[name=input-kind][value="sparse"]');

  // Panel "Tất cả các bước"
  await input('input-manual', EDGES, 'btn-apply-manual');
  await seek(26);
  await click('#btn-step-panel-open'); await sleep(350);
  const pn = await ev(`(()=>{const f=[...document.querySelectorAll('#step-panel-filters label')].map(e=>e.textContent.trim());return {f:f.join('|'),count:document.getElementById('step-panel-count').textContent,
    rows:document.querySelectorAll('#step-panel-rows .step-row').length}})()`);
  const dots = await ev(`(()=>{const o={};document.querySelectorAll('#step-panel-rows .step-row-dot').forEach(function(d){const t=d.dataset.type;if(!o[t]){const s=getComputedStyle(d);o[t]=[s.width,s.height,s.borderRadius,s.clipPath!=='none',s.backgroundColor,s.transform!=='none'].join('|')}});return o})()`);
  await click('#step-panel-filters input[value="edge"]'); await sleep(200);
  const onlyEdge = await ev("[...document.querySelectorAll('#step-panel-rows .step-row')].length+':'+[...new Set([...document.querySelectorAll('#step-panel-rows .step-row-dot')].map(d=>d.dataset.type))].join()");
  await shot('bfs-panel-dark');
  await click('#step-panel-filters input[value="all"]'); await sleep(300);
  const firstIdx = Number(await ev("document.querySelector('#step-panel-rows .step-row').dataset.stepIndex"));
  await ev("document.querySelector('#step-panel-rows .step-row').click()"); await sleep(250);
  const cur5 = await ev("document.getElementById('step-current').textContent");
  await click('#btn-step-panel-close'); await sleep(250);
  const types = Object.keys(dots).sort().join();
  const shapes = new Set(Object.keys(dots).map(function (t) { return dots[t].split('|').slice(0, 4).join('|'); })).size;
  check('G15-panel', pn.f === 'Tất cả|Thăm đỉnh|Hàng đợi / ngăn xếp|Xét cạnh' && /27/.test(pn.count) && types === 'done,edge,pop,push,visit' && shapes === 5 && /^10:edge$/.test(onlyEdge) && Number(cur5) === firstIdx + 1 || Number(cur5) === firstIdx,
    JSON.stringify([pn, dots, onlyEdge, firstIdx, cur5]));

  // So sánh BFS + DFS: cùng tổng bước, cùng hạng 1
  await pickAlgos(['bfs', 'dfs']);
  await seek(26);
  await ev("(()=>{const s=document.getElementById('input-speed');s.value=200;s.dispatchEvent(new Event('input',{bubbles:true}))})()");
  await click('#btn-play'); await sleep(2200);
  const cmp = await ev(`(()=>({head:[...document.querySelectorAll('#summary-table thead th')].map(e=>e.textContent.trim()).join('|'),rows:[...document.querySelectorAll('#summary-body tr')].map(r=>[...r.children].map(c=>c.textContent.trim()).join('|')),
    ranks:[...document.querySelectorAll('#compare-grid [data-role=rank]')].map(e=>e.textContent.trim()).join('|'),canv:document.querySelectorAll('#compare-grid canvas').length,
    aria:[...document.querySelectorAll('#compare-grid canvas')].map(c=>c.getAttribute('aria-label')).join('|'),tbl:getComputedStyle(document.querySelector('#summary-table').closest('.card')).display,
    wide:[...document.querySelectorAll('#summary-table [data-col=text]')].map(e=>e.tagName).join(),sticky:getComputedStyle(document.querySelector('#summary-body tr td:nth-child(2)')).position}))()`);
  await shot('compare-dark');
  const r0 = (cmp.rows[0] || '').split('|'), r1 = (cmp.rows[1] || '').split('|');
  check('G12', cmp.head === 'Hạng|Thuật toán|Tổng bước|Đỉnh đã thăm|Cạnh đã xét|Độ phức tạp TB|Đường đi ngắn nhất|Thứ tự thăm|Độ sâu cây|Hàng chờ tối đa|Kết luận' && cmp.rows.length === 2 && cmp.tbl !== 'none' && cmp.canv === 2 &&
    r0[0] === '1' && r1[0] === '1' && r0[2] === '26' && r1[2] === '26' && r0[3] === '5' && r0[4] === '10' && r0[6] === 'Có' && r1[6] === 'Không' && r0[7] === '0 → 1 → 2 → 3 → 4' && r1[7] === '0 → 1 → 3 → 2 → 4' &&
    r0[8] === '3' && r1[8] === '3' && r0[9] === '2' && r1[9] === '4' && r0[10] === '—' && r1[10] === '—' && /^Hạng 1/.test(cmp.ranks) && cmp.ranks.split('|').every(function (x) { return /^Hạng 1/.test(x); }) && cmp.aria === 'Đồ thị mô phỏng thuật toán duyệt|Đồ thị mô phỏng thuật toán duyệt' &&
    cmp.wide === 'TH,TH,TD,TD,TD,TD' && cmp.sticky === 'static', JSON.stringify(cmp));
  // Sắp xếp theo cột chữ và cột số không lỗi
  await ev("[...document.querySelectorAll('#summary-table thead th button')].forEach(b=>b.click())");
  check('G12-sort', errs().length === 0, 'bấm lần lượt mọi tiêu đề cột: error=' + errs().length);

  // 375px: bảng cuộn ngang, cột Thuật toán cố định, trang không cuộn ngang
  await view(375, 800, true);
  const mb = await ev(`(()=>{const sc=document.querySelector('#summary-table').closest('.table-scroll')||document.querySelector('#summary-table').parentElement;const td=document.querySelector('#summary-body tr td:nth-child(2)');
    return {doc:document.documentElement.scrollWidth,iw:innerWidth,sc:sc.scrollWidth>sc.clientWidth,pos:getComputedStyle(td).position,bg:getComputedStyle(td).backgroundColor,cvs:[...document.querySelectorAll('#compare-grid canvas')].map(c=>Math.round(c.getBoundingClientRect().width)+'x'+Math.round(c.getBoundingClientRect().height)).join()}})()`);
  await shot('compare-375');
  check('D6', mb.doc <= mb.iw && mb.sc && mb.pos === 'sticky' && mb.bg !== 'rgba(0, 0, 0, 0)', JSON.stringify(mb));
  await pickAlgos(['bfs']);
  await seek(26);
  await shot('bfs-end-375');
  await seek(9);
  await shot('bfs-mid-375');
  await input('input-manual', '0-1, 1-2, 2-3, 3-4, 4-5, 5-6, 6-7, 7-8, 8-9, 9-10, 10-11, 11-12, 12-13, 13-14, 14-15, 0-8, 3-11', 'btn-apply-manual').catch(function () {});
  const sw375 = await ev("document.documentElement.scrollWidth<=innerWidth");
  await view(1280, 900, false);
  check('D3-375', sw375, '375px nhóm Đồ thị không cuộn ngang trang');
  check('G15-err', errs().length === 0, 'console error trong nhóm Đồ thị: ' + errs().map(function (e) { return e.text; }).slice(0, 2).join(' | '));
};
