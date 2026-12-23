'use strict';
/* Kiểm thử giao diện đợt Đồ thị đợt 2 (v0.11.0) bằng Chrome headless: legend theo thuật toán, nhập tay có trọng số, Prim/Kruskal trên W,
   thẻ thông tin, bộ đếm, canvas (nhãn trọng số, cạnh cây khung/bị loại/hàng đợi), panel bộ lọc "Nhận / loại cạnh", so sánh, theme, 375px.
   Gọi từ tests/browser-smoke.js nhóm graph2. Đặt biến môi trường SHOT_DIR để lưu ảnh chụp kiểm tay. */
const fs = require('fs');
const path = require('path');
const sleep = require('./cdp').sleep;

const TOKEN_RGB = "(function(t){const m=/^#([0-9a-f]{6})$/i.exec(t.trim());return m?[0,2,4].map(function(k){return parseInt(m[1].substr(k,2),16)}).join(','):t})";
const W = '0-1:4, 0-2:3, 1-2:1, 1-3:2, 2-3:5, 2-4:6, 3-4:7, 3-5:8, 4-5:9';

module.exports.run = async function (B, check) {
  const ev = B.ev;
  const click = function (sel) { return ev('document.querySelector(' + JSON.stringify(sel) + ').click()'); };
  const errs = function () { return B.logs.filter(function (l) { return /error|exception/.test(l.type); }); };
  const input = function (id, v, apply) { return ev("(()=>{const m=document.getElementById('" + id + "');m.value=" + JSON.stringify(v) + ";m.dispatchEvent(new Event('input',{bubbles:true}));document.getElementById('" + apply + "').click()})()"); };
  const seek = function (k) { return ev("(()=>{const t=document.getElementById('input-timeline');t.value=" + k + ";t.dispatchEvent(new Event('input',{bubbles:true}))})()"); };
  const total = function () { return ev("Number(document.getElementById('step-total').textContent.replace(/\\./g,''))"); };
  const pick = async function (ids) { await click('#btn-select-none'); for (const id of ids) await click('#algo-list [data-algo-id="' + id + '"] input'); await sleep(300); };
  const theme = async function (t) { if (!(await ev("document.documentElement.classList.contains('" + t + "')"))) { await click('#btn-theme'); await sleep(300); } };
  const px = function (tok, tol, sel) {
    return ev("(()=>{const rgb=" + TOKEN_RGB + "(getComputedStyle(document.documentElement).getPropertyValue('--graph-" + tok + "'));const c=document.querySelector('" + (sel || '#single-canvas') + "');const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let n=0;const w=rgb.split(',').map(Number);const t=" + (tol || 0) + ";for(let k=0;k<d.length;k+=4)if(Math.abs(d[k]-w[0])<=t&&Math.abs(d[k+1]-w[1])<=t&&Math.abs(d[k+2]-w[2])<=t)n++;return n})()");
  };
  const legend = function () { return ev("[...document.querySelectorAll('#legend .legend-item')].map(e=>e.textContent.trim()).join('|')"); };
  const stats = function () { return ev("[...document.querySelectorAll('#single-stats .stat')].map(e=>e.querySelector('.stat-label').textContent+'='+e.querySelector('.stat-value').textContent).join('|')"); };
  const msg = function () { return ev("document.getElementById('explain-current').textContent"); };
  const shot = async function (name) {
    if (!process.env.SHOT_DIR) return;
    const r = await B.send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(path.join(process.env.SHOT_DIR, name + '.png'), Buffer.from(r.result.data, 'base64'));
  };
  const D = '\u2013';

  B.logs.length = 0;
  await B.navigate('');
  await click('#category-tabs [data-category-id="graph"]');
  await sleep(500);
  const loadErr = errs().length;

  // ---- W10: legend theo thuật toán ----
  await pick(['bfs']); const lb = await legend();
  await pick(['prim']); const lp = await legend();
  await pick(['kruskal']); const lk = await legend();
  await pick(['dfs', 'prim']); const lm = await legend();
  check('V2-legend', lb === 'Chưa thăm|Trong hàng đợi / ngăn xếp|Đang xét|Đã xong|Không tới được|Cạnh đang xét|Cạnh cây duyệt|Đỉnh bắt đầu (s)' &&
    lp === 'Chưa thăm|Trong hàng đợi / ngăn xếp|Đang xét|Đã xong|Cạnh đang xét|Cạnh cây khung|Cạnh bị loại|Cạnh trong hàng đợi ưu tiên|Trọng số (số trên cạnh)' &&
    lk === 'Chưa thăm|Trong hàng đợi / ngăn xếp|Đang xét|Thành phần|Cạnh đang xét|Cạnh cây khung|Cạnh bị loại|Trọng số (số trên cạnh)' && lm.indexOf('Cạnh cây duyệt') > 0 && lm.indexOf('Cạnh cây khung') > 0,
    'BFS: ' + lb + ' | Prim: ' + lp + ' | Kruskal: ' + lk + ' | DFS+Prim: ' + lm);
  // Swatch legend hiển thị (kích thước > 0, có nền/gradient)
  await pick(['prim']);
  const sw = await ev("[...document.querySelectorAll('#legend .legend-swatch')].map(s=>{const c=getComputedStyle(s);return s.dataset.token+':'+Math.round(s.getBoundingClientRect().width)+'x'+Math.round(s.getBoundingClientRect().height)+':'+(c.backgroundImage!=='none'||c.backgroundColor!=='rgba(0, 0, 0, 0)')}).join(',')");
  check('V2-swatch', /mstEdge:\d+x\d+:true/.test(sw) && /rejectedEdge:\d+x\d+:true/.test(sw) && /pqEdge:\d+x\d+:true/.test(sw) && /weight:\d+x\d+:true/.test(sw) && !/:0x/.test(sw), sw);

  // ---- W2: nhập tay có trọng số trong giao diện ----
  await input('input-manual', '0-1:4, 0-2:x', 'btn-apply-manual');
  const e1 = await ev("({t:document.getElementById('input-manual-error').textContent,inv:document.getElementById('input-manual').classList.contains('is-invalid')})");
  await input('input-manual', '0-1:5, 0-1:3, 1-2', 'btn-apply-manual');
  const n1 = await ev("({t:document.getElementById('input-manual-note-text').textContent,sz:document.getElementById('input-size-value').textContent})");
  await input('input-manual', W, 'btn-apply-manual'); await sleep(300);
  check('V2-manual', e1.t === 'Trọng số "x" của cạnh "0-2" không hợp lệ: chỉ dùng số nguyên từ 1 đến 9.' && e1.inv &&
    n1.t === 'Đã bỏ 1 cạnh trùng lặp. Cạnh 0-1 được nhập nhiều lần với trọng số khác nhau: giữ trọng số viết trước (5).' && n1.sz === '3', JSON.stringify([e1, n1]));

  // ---- Prim trên W ----
  await pick(['prim']);
  const infoP = await ev("({dt:[...document.querySelectorAll('.info-grid dt')].map(e=>e.textContent).join(),wt:document.getElementById('info-weighted').textContent,wg:document.getElementById('info-wholegraph').textContent,sp:document.getElementById('info-shortestpath').textContent,pc:document.querySelectorAll('#pseudocode-list li').length,title:document.getElementById('single-title').textContent,space:document.getElementById('info-space').textContent})");
  const tp = await total();
  await seek(20); await sleep(300);
  const pqPx = await px('edge-pq', 12), wMid = await px('weight-bg', 0);
  const m20 = await msg();
  await shot('prim-mid');
  await seek(tp); await sleep(300);
  const pEnd = await msg(), pStats = await stats();
  const mstPx = await px('edge-mst', 12), rejPx = await px('edge-rejected', 12), wPx = await px('weight-bg', 0), wtPx = await px('weight-text', 0);
  await shot('prim-end');
  check('V2-prim-W', infoP.wt === 'Có' && infoP.wg === 'Có' && infoP.sp === 'Không' && /Dùng trọng số/.test(infoP.dt) && infoP.pc === 14 && infoP.space === 'O(E)' && infoP.title === 'Minimum Spanning Tree (Prim)' &&
    tp === 34 && pEnd === 'Hoàn tất! Cây khung nhỏ nhất: 5 cạnh, tổng trọng số 20.' && pStats === 'Đỉnh đã thăm=6|Cạnh đã xét=18|Bước=34 / 34' && mstPx > 200 && rejPx > 30 && pqPx > 50 && wPx > 300 && wtPx > 20,
    JSON.stringify([infoP, tp, pEnd, pStats, 'mst=' + mstPx, 'rej=' + rejPx, 'pq@20=' + pqPx, 'weightBg=' + wPx, 'weightText=' + wtPx, m20]));

  // ---- Kruskal trên W ----
  await pick(['kruskal']);
  const tk = await total();
  await seek(8); await sleep(300);
  const km = await msg();
  await shot('kruskal-mid');
  await seek(tk); await sleep(300);
  const kEnd = await msg(), kStats = await stats();
  const c1 = await px('comp-1', 6), kmst = await px('edge-mst', 12), krej = await px('edge-rejected', 12);
  await shot('kruskal-end');
  check('V2-kruskal-W', tk === 17 && kEnd === 'Hoàn tất! Cây khung nhỏ nhất: 5 cạnh, tổng trọng số 20.' && kStats === 'Đỉnh đã thăm=0|Cạnh đã xét=8|Bước=17 / 17' && c1 > 300 && kmst > 200 && krej > 30 &&
    km === 'Bỏ cạnh 0 ' + D + ' 1 (w = 4): hai đầu đã cùng tập (đại diện 0) → thêm vào sẽ tạo chu trình', JSON.stringify([tk, kEnd, kStats, 'comp1=' + c1, 'mst=' + kmst, 'rej=' + krej, km]));

  // ---- Nhãn trọng số ở thuật toán cũ (BFS) và đổi công tắc không đổi canvas trọng số ----
  await pick(['bfs']); await seek(await total()); await sleep(300);
  const bw = await px('weight-bg', 0);
  await click('#input-opt-directed'); await sleep(300);
  const bwDir = await px('weight-bg', 0);
  await click('#input-opt-directed'); await sleep(300);
  check('V2-weights-old', bw > 300 && bwDir > 300, 'BFS vẫn vẽ nhãn trọng số: vô hướng ' + bw + ', có hướng ' + bwDir + ' px nền nhãn');

  // ---- W10: panel Tất cả các bước, bộ lọc "Nhận / loại cạnh" ----
  await pick(['prim']); await seek(await total()); await sleep(300);
  await ev("document.activeElement&&document.activeElement.blur()");
  await B.key('l', 'KeyL', 'l'); await sleep(500);
  const labels = await ev("[...document.querySelectorAll('#step-panel-filters label')].map(b=>b.textContent.trim()).join('|')");
  await ev("document.querySelector('#step-panel-filters input[value=\"mst\"]').click()"); await sleep(400);
  const rows = await ev("[...document.querySelectorAll('#step-panel-rows .step-row')].map(r=>(r.querySelector('.step-row-dot')||{dataset:{}}).dataset.type)");
  const dots = await ev("(()=>{const f=t=>{const d=document.querySelector('.step-row-dot[data-type='+t+']');if(!d)return null;const c=getComputedStyle(d);return {bg:c.backgroundColor,bs:c.borderStyle,w:c.width,cp:c.clipPath!=='none'}};return {a:f('accept'),r:f('reject')}})()");
  await shot('panel-mst');
  await B.key('Escape', 'Escape'); await sleep(300);
  check('V2-panel', /Nhận \/ loại cạnh/.test(labels) && rows.length === 9 && rows.filter(function (t) { return t === 'accept'; }).length === 5 && rows.filter(function (t) { return t === 'reject'; }).length === 4 &&
    dots.a && dots.a.bg !== 'rgba(0, 0, 0, 0)' && dots.a.cp && dots.r && dots.r.bs === 'dotted' && dots.r.bg === 'rgba(0, 0, 0, 0)', JSON.stringify([labels, rows.join(), dots]));

  // ---- So sánh Prim vs Kruskal vs BFS ----
  await pick(['prim', 'kruskal', 'bfs']); await sleep(500);
  await seek(await total()); await sleep(500);
  const cmp = await ev("({head:[...document.querySelectorAll('#summary-table thead th')].map(t=>t.textContent.trim()).join('|'),rows:[...document.querySelectorAll('#summary-body tr')].map(r=>[...r.children].map(c=>c.textContent.trim())),canv:document.querySelectorAll('#compare-view canvas').length})");
  const byName = {};
  cmp.rows.forEach(function (r) { byName[r[1]] = r; });
  const kr = byName['Minimum Spanning Tree (Kruskal)'], pr = byName['Minimum Spanning Tree (Prim)'];
  await shot('compare');
  check('V2-compare', cmp.canv === 3 && kr && pr && kr[0] === '1' && pr[0] === '2' && kr[2] === '17' && pr[2] === '34' && kr[kr.length - 1] === pr[pr.length - 1] && /Cây khung nhỏ nhất: 5 cạnh, tổng trọng số 20/.test(pr[pr.length - 1]) &&
    kr.slice(-4, -1).filter(function (x) { return x === '—'; }).length === 3 && pr.slice(-4, -1)[0] !== '—', JSON.stringify([cmp.head, cmp.rows]));

  // ---- Theme sáng + 375px + khung so sánh hẹp ----
  await theme('light');
  await pick(['prim']); await seek(await total()); await sleep(300);
  const lm1 = await px('edge-mst', 12), lr = await px('edge-rejected', 12), lw = await px('weight-bg', 0);
  await shot('prim-light');
  check('V2-theme-light', lm1 > 200 && lr > 30 && lw > 300, 'light: edge-mst=' + lm1 + ' edge-rejected=' + lr + ' weight-bg=' + lw);
  await theme('dark');
  await B.send('Emulation.setDeviceMetricsOverride', { width: 375, height: 800, deviceScaleFactor: 1, mobile: true });
  await sleep(600);
  await pick(['kruskal']); await seek(await total()); await sleep(300);
  const m1 = await ev("(()=>{const c=document.getElementById('single-canvas');const r=c.getBoundingClientRect();return {w:Math.round(r.width),h:Math.round(r.height),sw:document.documentElement.scrollWidth,iw:innerWidth}})()");
  await shot('kruskal-375');
  await pick(['prim', 'kruskal']); await sleep(500);
  const m2 = await ev("({sw:document.documentElement.scrollWidth,iw:innerWidth,cw:[...document.querySelectorAll('#compare-view canvas')].map(c=>Math.round(c.getBoundingClientRect().width))})");
  await seek(await total()); await sleep(300);
  await shot('compare-375');
  check('V2-375', m1.sw <= m1.iw && m2.sw <= m2.iw && m2.cw.length === 2 && m2.cw.every(function (w) { return w > 100; }), JSON.stringify([m1, m2]));
  await B.send('Emulation.clearDeviceMetricsOverride'); await sleep(400);
  check('V2-console', loadErr === 0 && errs().length === 0, 'error/exception: khi tải ' + loadErr + ', sau toàn bộ luồng ' + errs().length + ' ' + JSON.stringify(errs()));
};
