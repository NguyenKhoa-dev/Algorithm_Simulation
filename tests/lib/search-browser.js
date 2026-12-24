'use strict';
/* Kiểm thử giao diện nhóm Tìm kiếm bằng Chrome headless (spec v0.6.0: S1-S4, S8-S10, S13, G1-G4, G7-G8, D2-D7).
   Gọi từ tests/browser-smoke.js nhóm search. Chụp ảnh vào thư mục chỉ định bởi biến môi trường SHOT_DIR (nếu có). */
const fs = require('fs');
const path = require('path');
const sleep = require('./cdp').sleep;
const V = require('./version');

const TOKEN_RGB = "(function(t){const m=/^#([0-9a-f]{6})$/i.exec(t.trim());return m?[0,2,4].map(function(k){return parseInt(m[1].substr(k,2),16)}).join(','):t})";
const ARR = '30 3 21 8 15'; // sắp xếp thành 3, 8, 15, 21, 30

module.exports.run = async function (B, check) {
  const ev = B.ev;
  const click = function (sel) { return ev('document.querySelector(' + JSON.stringify(sel) + ').click()'); };
  const errs = function () { return B.logs.filter(function (l) { return /error|exception/.test(l.type); }); };
  const manual = function (v) { return ev("(()=>{const m=document.getElementById('input-manual');m.value=" + JSON.stringify(v) + ";m.dispatchEvent(new Event('input',{bubbles:true}));document.getElementById('btn-apply-manual').click()})()"); };
  const target = function (v) { return ev("(()=>{const m=document.getElementById('input-target');m.value=" + JSON.stringify(v) + ";m.dispatchEvent(new Event('input',{bubbles:true}));document.getElementById('btn-apply-target').click()})()"); };
  const seek = function (k) { return ev("(()=>{const t=document.getElementById('input-timeline');t.value=" + k + ";t.dispatchEvent(new Event('input',{bubbles:true}))})()"); };
  const theme = async function (t) { if (!(await ev("document.documentElement.classList.contains('" + t + "')"))) { await click('#btn-theme'); await sleep(300); } };
  const pickAlgos = async function (ids) { await click('#btn-select-none'); for (const id of ids) await click('#algo-list [data-algo-id="' + id + '"] input'); await sleep(250); };
  const shot = async function (name) {
    if (!process.env.SHOT_DIR) return;
    const r = await B.send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(path.join(process.env.SHOT_DIR, name + '.png'), Buffer.from(r.result.data, 'base64'));
  };
  const total = function () { return ev("Number(document.getElementById('step-total').textContent.replace(/\\./g,''))"); };
  // Đếm điểm ảnh có màu token; tol > 0 cho phép sai số mỗi kênh (nét mảnh bị khử răng cưa)
  const px = function (sel, tok, tol) {
    tol = tol || 0;
    return ev("(()=>{const rgb=" + TOKEN_RGB + "(getComputedStyle(document.documentElement).getPropertyValue('--bar-" + tok + "'));const c=document.querySelector('" + sel + "');const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let n=0;const w=rgb.split(',').map(Number);for(let k=0;k<d.length;k+=4)if(Math.abs(d[k]-w[0])<="+tol+"&&Math.abs(d[k+1]-w[1])<="+tol+"&&Math.abs(d[k+2]-w[2])<="+tol+")n++;return n})()");
  };

  B.logs.length = 0;
  await B.navigate('');
  // S1: tab
  await click('#category-tabs [data-category-id="searching"]');
  await sleep(400);
  const s1 = await ev(`(()=>{const t=[...document.querySelectorAll('#category-tabs .cat-tab')];return {tabs:t.map(x=>x.dataset.categoryId+':'+x.classList.contains('is-active')+':'+x.classList.contains('is-soon')),
    soon:t.map(x=>{const e=x.querySelector('[data-role=soon]');return e?getComputedStyle(e).display!=='none':false}),
    checked:[...document.querySelectorAll('#algo-list input')].map(i=>i.checked),ids:[...document.querySelectorAll('#algo-list [data-algo-id]')].map(e=>e.dataset.algoId),
    title:document.getElementById('single-title').textContent,size:document.getElementById('input-size').value,min:document.getElementById('input-size').min,max:document.getElementById('input-size').max}})()`);
  check('S1', s1.tabs.join() === 'sorting:false:false,searching:true:false,graph:false:false,pathfinding:false:false' && s1.soon.join() === 'false,false,false,false' && s1.ids.join() === V.SEARCH_IDS.join() &&
    s1.checked.join() === V.SEARCH_IDS.map(function (id, k) { return k === 0; }).join() && s1.title === 'Linear Search', JSON.stringify(s1));
  // S2/G3/D3: radio
  const s2 = await ev(`(()=>({radios:[...document.querySelectorAll('input[name=input-kind]')].map(r=>r.value+'|'+r.nextElementSibling.textContent+'|'+r.checked+'|'+r.id),size:document.getElementById('input-size').value,
    tb:!document.getElementById('target-block').classList.contains('hidden'),legend:[...document.querySelectorAll('#legend .legend-item')].map(e=>e.textContent.trim()),
    lastSpan:(()=>{const l=document.querySelectorAll('#input-kind-list label');const a=l[0].getBoundingClientRect(),c=l[2].getBoundingClientRect(),g=document.getElementById('input-kind-list').getBoundingClientRect();return Math.round(c.width)>Math.round(a.width*1.5)&&Math.abs(c.width-g.width)<20})()}))()`);
  check('S2-ui', s2.radios.join() === 'uniform|Phân bố đều|true|input-kind-uniform,skewed|Phân bố lệch|false|input-kind-skewed,duplicates|Nhiều giá trị trùng|false|input-kind-duplicates' && s2.size === '20' && s2.tb && s2.lastSpan &&
    s2.legend.join() === 'Chưa xét,Đang so sánh,Đã loại,Tìm thấy,Vùng tìm kiếm,Giá trị cần tìm (x)', JSON.stringify(s2));
  // Radio đổi kiểu hoạt động
  const kinds = [];
  for (const k of ['skewed', 'duplicates', 'uniform']) { await click('input[name=input-kind][value="' + k + '"]'); await sleep(120); kinds.push(await total() > 0); }
  check('S2-radio', kinds.every(Boolean) && errs().length === 0, 'đổi 3 kiểu dữ liệu: step-total > 0 ' + kinds + '; error=' + errs().length);
  // S4: nút mode kiểm 30 lần trên dữ liệu ngẫu nhiên: lấy mảng qua state của Player không có API → dùng nhập tay để biết mảng
  await manual(ARR);
  const note = await ev("({t:document.getElementById('input-manual-note-text').textContent,vis:!document.getElementById('input-manual-note').classList.contains('hidden'),n:document.getElementById('input-size-value').textContent,role:document.getElementById('input-manual-note').getAttribute('role')})");
  check('S3-ui', note.vis && note.t === 'Dãy đã được tự sắp xếp tăng dần vì tìm kiếm cần mảng có thứ tự.' && note.role === 'status' && note.n === '5', JSON.stringify(note));
  const bad = [];
  for (let k = 0; k < 30; k++) {
    await click('#target-modes [data-mode="present"]');
    const v = Number(await ev("document.getElementById('input-target').value"));
    const pr = await ev("[...document.querySelectorAll('#target-modes button')].map(b=>b.dataset.mode+':'+b.getAttribute('aria-pressed')).join()");
    if ([3, 8, 15, 21, 30].indexOf(v) < 0 || pr !== 'present:true,absent:false') bad.push('present ' + v + ' ' + pr);
    await click('#target-modes [data-mode="absent"]');
    const w = Number(await ev("document.getElementById('input-target').value"));
    const pa = await ev("[...document.querySelectorAll('#target-modes button')].map(b=>b.dataset.mode+':'+b.getAttribute('aria-pressed')).join()");
    if ([3, 8, 15, 21, 30].indexOf(w) >= 0 || w < 0 || w > 35 || pa !== 'present:false,absent:true') bad.push('absent ' + w + ' ' + pa);
  }
  const lbls = await ev("[...document.querySelectorAll('#target-modes button')].map(b=>b.textContent).join('|')");
  check('S4-modes', bad.length === 0 && lbls === 'Có trong mảng|Không có trong mảng', '30 lần mỗi nút: ' + (bad.slice(0, 3).join(';') || 'present ∈ mảng, absent ∉ mảng trong [0,35], aria-pressed đúng') + '; nhãn=' + lbls);
  // Nhập target tay hợp lệ / không hợp lệ
  await target('21');
  const t1 = await ev("({tot:document.getElementById('step-total').textContent,v:document.getElementById('input-target').value,pr:[...document.querySelectorAll('#target-modes button')].map(b=>b.getAttribute('aria-pressed')).join(),cur:document.getElementById('step-current').textContent})");
  await target('abc');
  const t2 = await ev("({tot:document.getElementById('step-total').textContent,err:document.getElementById('input-target-error').textContent,shown:!document.getElementById('input-target-error').classList.contains('hidden'),inv:document.getElementById('input-target').classList.contains('is-invalid'),aria:document.getElementById('input-target').getAttribute('aria-invalid'),role:document.getElementById('input-target-error').getAttribute('role')})");
  await shot('target-error-dark');
  await target('1000');
  const t3 = await ev("document.getElementById('input-target-error').textContent");
  await ev("(()=>{const m=document.getElementById('input-target');m.value='5';m.dispatchEvent(new Event('input',{bubbles:true}))})()");
  const t4 = await ev("({shown:!document.getElementById('input-target-error').classList.contains('hidden'),inv:document.getElementById('input-target').classList.contains('is-invalid')})");
  await target('');
  const t5 = await ev("document.getElementById('input-target-error').textContent");
  await ev("(()=>{const m=document.getElementById('input-target');m.value='21';m.dispatchEvent(new Event('input',{bubbles:true}));m.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true}))})()");
  const t6 = await ev("({v:document.getElementById('input-target').value,tot:document.getElementById('step-total').textContent})");
  check('S4-manual', t1.tot === '7' && t1.v === '21' && t1.pr === 'false,false' && t1.cur === '0' && t2.tot === '7' && t2.err === 'Giá trị "abc" không hợp lệ: chỉ chấp nhận số nguyên.' && t2.shown && t2.inv && t2.aria === 'true' && t2.role === 'alert' &&
    t3 === 'Giá trị "1000" nằm ngoài miền cho phép (0–999).' && !t4.shown && !t4.inv && t5 === 'Vui lòng nhập giá trị cần tìm.' && t6.v === '21' && t6.tot === '7', JSON.stringify([t1, t2, t3, t4, t5, t6]));
  // Rebuild: đổi dữ liệu (nhập tay khác) khi targetMode=manual giữ nguyên số đã nhập
  await manual('1 2 3 4 5 6 7 8 9 10');
  const keep = await ev("({v:document.getElementById('input-target').value,tot:document.getElementById('step-total').textContent})");
  check('S4-keep', keep.v === '21' && keep.tot === '13', 'manual giữ target khi đổi dữ liệu (21 không có trong 1..10 → Linear 13 step): ' + JSON.stringify(keep));
  await manual(ARR); await target('21');

  // Xem đơn: Linear x=21 trên [3,8,15,21,30]
  await seek(3);
  const st3 = await ev("({line:[...document.querySelectorAll('#pseudocode-list li')].map((e,i)=>e.classList.contains('is-active')?i+1:0).filter(Boolean),msg:document.getElementById('explain-current').textContent})");
  await shot('linear-searching-dark');
  await seek(7);
  const fin = await ev(`({stats:[...document.querySelectorAll('#single-stats .stat')].map(e=>e.querySelector('.stat-label').textContent+'='+e.querySelector('.stat-value').textContent).join('|'),msg:document.getElementById('explain-current').textContent,
    dt:[...document.querySelectorAll('.info-grid dt')].map(e=>e.textContent).join(),inf:document.getElementById('info-requiressorted').textContent,stable:!!document.getElementById('info-stable'),inplace:!!document.getElementById('info-inplace'),
    avg:document.getElementById('info-avg').textContent,pc:[...document.querySelectorAll('#pseudocode-list li')].length})`);
  check('S9-L', st3.line.join() === '2' && fin.stats === 'So sánh=4|Truy cập mảng=4|Bước=7 / 7' && fin.msg === 'Hoàn tất! Tìm thấy x = 21 tại a[3].' && fin.dt === 'Tốt nhất,Trung bình,Xấu nhất,Bộ nhớ,Cần mảng sắp xếp' && fin.inf === 'Không' && !fin.stable && !fin.inplace && fin.avg === 'O(n)' && fin.pc === 4, JSON.stringify([st3, fin]));
  await sleep(200); // chờ khung vẽ lại sau khi tua, tránh đọc canvas quá sớm
  const cF = await px('#single-canvas', 'found'), cT = await px('#single-canvas', 'target', 40), cE = await px('#single-canvas', 'eliminated');
  await shot('linear-found-dark');
  check('S8-found', cF > 200 && cT > 20 && cE > 50, 'khung cuối tìm thấy (dark): px found=' + cF + ', target=' + cT + ', eliminated=' + cE);
  await theme('light');
  const lF = await px('#single-canvas', 'found'), lT = await px('#single-canvas', 'target', 40), lE = await px('#single-canvas', 'eliminated');
  await shot('linear-found-light');
  check('S8-theme', lF > 200 && lT > 20 && lE > 50, 'đổi theme sang light vẽ lại đúng màu: found=' + lF + ', target=' + lT + ', eliminated=' + lE);
  await theme('dark');
  // Không thấy: x=10 → mọi ô đã loại, không có found
  await target('10'); await seek(8);
  const nfF = await px('#single-canvas', 'found'), nfE = await px('#single-canvas', 'eliminated'), nfT = await px('#single-canvas', 'target', 40);
  const nfMsg = await ev("document.getElementById('explain-current').textContent");
  await shot('linear-notfound-dark');
  check('S8-notfound', nfF === 0 && nfE > 200 && nfT > 20 && nfMsg === 'Hoàn tất! Không tìm thấy x = 10 trong mảng (kết quả −1).', 'found=' + nfF + ' eliminated=' + nfE + ' target=' + nfT + ' msg=' + nfMsg);

  // Binary: đang tìm (giữa chừng), tìm thấy; vùng tìm kiếm
  await pickAlgos(['binary-search']);
  await target('30');
  const bT = await total();
  await seek(3);
  const bMid = await ev("({line:[...document.querySelectorAll('#pseudocode-list li')].map((e,i)=>e.classList.contains('is-active')?i+1:0).filter(Boolean),msg:document.getElementById('explain-current').textContent,inf:document.getElementById('info-requiressorted').textContent})");
  const bCmp = await px('#single-canvas', 'compare');
  await shot('binary-searching-dark');
  await seek(8);
  const bF = await px('#single-canvas', 'found');
  check('S9-B', bT === 8 && bMid.line.join() === '7' && /^lo = 3: vùng/.test(bMid.msg) && bMid.inf === 'Có' && bCmp === 0 && bF > 200, 'Binary x=30: tổng=' + bT + ' ' + JSON.stringify(bMid) + ' px compare ở bước 3 (range)=' + bCmp + ', found cuối=' + bF);
  await seek(2);
  const bCmp2 = await px('#single-canvas', 'compare');
  check('S8-compare', bCmp2 > 100, 'bước 2 (compare a[2]): px compare=' + bCmp2);

  // Panel Tất cả các bước (S13, G8)
  await seek(8);
  await click('#btn-step-panel-open'); await sleep(350);
  const pn = await ev(`({open:document.getElementById('step-panel').classList.contains('is-open'),filters:[...document.querySelectorAll('#step-panel-filters input')].map(i=>i.value).join(),
    labels:[...document.querySelectorAll('#step-panel-filters label')].map(l=>l.textContent.trim()).join('|'),
    dots:[...new Set([...document.querySelectorAll('#step-panel-rows .step-row')].map(r=>r.dataset.type).filter(Boolean))].sort().join(),count:document.getElementById('step-panel-count').textContent})`);
  await click('#step-panel-filters input[value="region"]'); await sleep(150);
  const reg = await ev("[...document.querySelectorAll('#step-panel-rows .step-row')].map(r=>r.dataset.type).join()");
  await click('#step-panel-filters input[value="result"]'); await sleep(150);
  const rs = await ev("[...document.querySelectorAll('#step-panel-rows .step-row')].map(r=>r.dataset.type).join()");
  await shot('panel-dark');
  await click('#step-panel-filters input[value="all"]'); await sleep(150);
  const dotShapes = await ev(`(()=>{const o={};['found','notFound','range','compare','done'].forEach(t=>{const d=document.querySelector('#step-panel-rows .step-row-dot[data-type="'+t+'"]');if(d){const c=getComputedStyle(d);o[t]=c.width+'|'+c.height+'|'+c.borderRadius+'|'+c.clipPath+'|'+c.backgroundColor}});return o})()`);
  await ev("document.querySelector('#step-panel-rows .step-row[data-step-index=\"4\"]').click()"); await sleep(200);
  const jump = await ev("document.getElementById('step-current').textContent");
  await key(B, 'Escape');
  await sleep(250);
  const closed = await ev("!document.getElementById('step-panel').classList.contains('is-open')");
  check('S13-panel', pn.open && pn.filters === 'all,compare,region,result' && pn.labels.indexOf('Vùng tìm kiếm') >= 0 && pn.dots === 'compare,done,found,range' && /^range(,range)+$/.test(reg) && rs === 'found,done' && jump === '4' && closed &&
    new Set(Object.keys(dotShapes).map(function (t) { return dotShapes[t].split('|').slice(0, 4).join('|'); })).size === Object.keys(dotShapes).length, JSON.stringify([pn, reg, rs, jump, closed, dotShapes]));

  // So sánh Linear + Binary: x=21 → Linear 7 step, Binary 6 step → Binary hạng 1
  await target('21');
  await pickAlgos(['linear-search', 'binary-search']);
  await ev("(()=>{const s=document.getElementById('input-speed');s.value=200;s.dispatchEvent(new Event('input',{bubbles:true}))})()");
  await click('#btn-play');
  await sleep(1800);
  const cmp = await ev(`(()=>({head:[...document.querySelectorAll('#summary-table thead th')].map(e=>e.textContent.trim()).join('|'),rows:[...document.querySelectorAll('#summary-body tr')].map(r=>[...r.children].map(c=>c.textContent.trim()).join('|')),
    ranks:[...document.querySelectorAll('#compare-grid [data-role=rank]')].map(e=>e.textContent.trim()).join('|'),names:[...document.querySelectorAll('#compare-grid [data-role=name]')].map(e=>e.textContent).join(','),
    tbl:getComputedStyle(document.querySelector('#summary-table').closest('.card')).display,canv:document.querySelectorAll('#compare-grid canvas').length}))()`);
  await shot('compare-dark');
  check('S10', cmp.head === 'Hạng|Thuật toán|Tổng bước|So sánh|Truy cập mảng|Độ phức tạp TB|Cần mảng sắp xếp|Kết quả' && cmp.rows.length === 2 && cmp.tbl !== 'none' &&
    cmp.rows[0].split('|').slice(0, 5).join('|') === '1|Binary Search|6|2|2' && cmp.rows[1].split('|').slice(0, 5).join('|') === '2|Linear Search|7|4|4' && cmp.rows[0].split('|')[5] === 'O(log n)' &&
    cmp.rows[0].split('|')[6] === 'Có' && cmp.rows[1].split('|')[6] === 'Không' && cmp.rows.every(function (r) { return r.split('|')[7] === 'a[3]'; }) && cmp.canv === 2, JSON.stringify(cmp));
  // Sắp xếp theo cột Kết quả không lỗi
  await ev("document.querySelectorAll('#summary-table thead th button, #summary-table thead th')[7].click()");
  check('S10-sort', errs().length === 0, 'bấm tiêu đề cột "Kết quả": error=' + errs().length);

  // S13: về Sắp xếp
  await click('#category-tabs [data-category-id="sorting"]'); await sleep(500);
  const back = await ev(`(()=>({radios:[...document.querySelectorAll('input[name=input-kind]')].map(r=>r.value+'|'+r.nextElementSibling.textContent+'|'+r.checked).join(),tb:document.getElementById('target-block').classList.contains('hidden'),
    note:document.getElementById('input-manual-note').classList.contains('hidden'),legend:document.querySelectorAll('#legend .legend-item').length,size:document.getElementById('input-size').value,
    ids:[...document.querySelectorAll('#algo-list [data-algo-id]')].length,title:document.getElementById('single-title').textContent,filters:[...document.querySelectorAll('#step-panel-filters input')].map(i=>i.value).join(),
    dt:[...document.querySelectorAll('.info-grid dt')].map(e=>e.textContent).join(),st:document.getElementById('info-stable').textContent,ip:document.getElementById('info-inplace').textContent,
    stats:[...document.querySelectorAll('#single-stats .stat-label')].map(e=>e.textContent).join(),rs:!!document.getElementById('info-requiressorted'),catFilters:AlgoSim.getCategory('sorting').stepFilters.map(f=>f.id).join()}))()`);
  check('S12-ui', back.radios === 'random|Ngẫu nhiên|true,nearly-sorted|Gần như đã sắp xếp|false,reversed|Đảo ngược|false,duplicates|Nhiều giá trị trùng|false' && back.tb && back.note && back.legend === 7 && back.ids === 10 &&
    back.title === 'Bubble Sort' && back.filters === 'all,' + back.catFilters && back.dt === 'Tốt nhất,Trung bình,Xấu nhất,Bộ nhớ,Ổn định,Tại chỗ' && back.st === 'Có' &&
    back.ip === 'Có' && back.stats === 'So sánh,Hoán đổi,Ghi,Truy cập mảng,Bước' && !back.rs, JSON.stringify(back));
  // Quay lại Tìm kiếm lần 2: mặc định lại
  await click('#category-tabs [data-category-id="searching"]'); await sleep(500);
  const again = await ev("({t:document.getElementById('single-title').textContent,pr:[...document.querySelectorAll('#target-modes button')].map(b=>b.getAttribute('aria-pressed')).join(),n:document.getElementById('input-size').value,v:document.getElementById('input-target').value})");
  check('S13-switch', again.t === 'Linear Search' && again.pr === 'true,false' && again.n === '20' && /^\d+$/.test(again.v) && errs().length === 0, JSON.stringify(again) + '; error=' + errs().length);

  // 375px: không cuộn ngang, drawer, nút mode gọn
  await B.send('Emulation.setDeviceMetricsOverride', { width: 375, height: 800, deviceScaleFactor: 2, mobile: true });
  await sleep(600);
  const m1 = await ev("({sw:document.documentElement.scrollWidth,iw:innerWidth})");
  await click('#btn-sidebar-open'); await sleep(450);
  await ev("document.getElementById('target-block').scrollIntoView()");
  await shot('mobile-drawer-dark');
  const m2 = await ev(`(()=>{const sb=document.getElementById('sidebar');const r=sb.getBoundingClientRect();const b=[...document.querySelectorAll('#target-modes button')].map(x=>x.getBoundingClientRect());
    return {sw:document.documentElement.scrollWidth,sbw:Math.round(r.width),sbsw:sb.scrollWidth,csw:sb.clientWidth,btnW:b.map(x=>Math.round(x.width)),btnH:b.map(x=>Math.round(x.height)),inside:b.every(x=>x.right<=r.right+1&&x.left>=r.left-1)}})()`);
  await click('#btn-sidebar-close'); await sleep(300);
  await manual('3 8 15 21 30'); await target('21'); await seek(5);
  await shot('mobile-canvas-dark');
  const m3 = await ev("({sw:document.documentElement.scrollWidth,iw:innerWidth,lg:document.querySelectorAll('#legend .legend-item').length,cw:document.getElementById('single-canvas').clientWidth})");
  await pickAlgos(['linear-search', 'binary-search']); await seek(4);
  await ev("document.getElementById('summary-table').scrollIntoView()");
  const m4 = await ev("({sw:document.documentElement.scrollWidth,iw:innerWidth})");
  check('D5-375', m1.sw <= m1.iw + 1 && m2.sw <= 376 && m2.sbsw <= m2.csw + 1 && m2.inside && m3.sw <= m3.iw + 1 && m4.sw <= m4.iw + 1, JSON.stringify([m1, m2, m3, m4]));
  await B.send('Emulation.clearDeviceMetricsOverride');
  check('S-console', errs().length === 0, 'sau toàn bộ luồng Tìm kiếm: error/exception=' + errs().length + ' ' + JSON.stringify(errs()));
};

function key(B, k) { return B.key(k, k, undefined); }
