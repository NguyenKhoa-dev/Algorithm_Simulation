'use strict';
/* Kiểm thử giao diện cho Jump Search và Interpolation Search (spec v0.7.0) bằng Chrome headless.
   Gọi từ tests/browser-smoke.js nhóm search, sau search-browser. */
const sleep = require('./cdp').sleep;
const V = require('./version');
const R1 = require('./search-ref');
const R2 = require('./search2-ref');
const R3 = require('./search3-ref');

// Kết quả kỳ vọng của bảng tổng kết (mô hình tham chiếu): tên → [hạng, tổng bước, so sánh]
function expectedRows(a, x) {
  const refs = { 'linear-search': R1.linear, 'binary-search': R1.binary, 'jump-search': R2.jump, 'interpolation-search': R2.interp, 'exponential-search': R3.exponential, 'ternary-search': R3.ternary };
  const rows = V.SEARCH_IDS.map(function (id) {
    const st = refs[id](a, x);
    return { name: id.split('-').map(function (w) { return w[0].toUpperCase() + w.slice(1); }).join(' '), total: st.length, cmp: st.filter(function (q) { return q.type === 'compare'; }).length };
  });
  rows.forEach(function (r) { r.rank = 1 + rows.filter(function (o) { return o.total < r.total; }).length; });
  return rows;
}
const A10N = [2, 5, 9, 14, 20, 27, 33, 41, 48, 56];

const A10 = '2 5 9 14 20 27 33 41 48 56';
const U10 = '10 20 30 40 50 60 70 80 90 100';

module.exports.run = async function (B, check) {
  const ev = B.ev;
  const click = function (sel) { return ev('document.querySelector(' + JSON.stringify(sel) + ').click()'); };
  const errs = function () { return B.logs.filter(function (l) { return /error|exception/.test(l.type); }); };
  const manual = function (v) { return ev("(()=>{const m=document.getElementById('input-manual');m.value=" + JSON.stringify(v) + ";m.dispatchEvent(new Event('input',{bubbles:true}));document.getElementById('btn-apply-manual').click()})()"); };
  const target = function (v) { return ev("(()=>{const m=document.getElementById('input-target');m.value=" + JSON.stringify(v) + ";m.dispatchEvent(new Event('input',{bubbles:true}));document.getElementById('btn-apply-target').click()})()"); };
  const seek = function (k) { return ev("(()=>{const t=document.getElementById('input-timeline');t.value=" + k + ";t.dispatchEvent(new Event('input',{bubbles:true}))})()"); };
  const pickAlgos = async function (ids) { await click('#btn-select-none'); for (const id of ids) await click('#algo-list [data-algo-id="' + id + '"] input'); await sleep(250); };
  const total = function () { return ev("Number(document.getElementById('step-total').textContent.replace(/\\./g,''))"); };
  const lines = function () { return ev("[...document.querySelectorAll('#pseudocode-list li')].map((e,i)=>e.classList.contains('is-active')?i+1:0).filter(Boolean).join()"); };
  const single = function () {
    return ev(`({stats:[...document.querySelectorAll('#single-stats .stat')].map(e=>e.querySelector('.stat-label').textContent+'='+e.querySelector('.stat-value').textContent).join('|'),msg:document.getElementById('explain-current').textContent,
      avg:document.getElementById('info-avg').textContent,sorted:document.getElementById('info-requiressorted').textContent,pc:document.querySelectorAll('#pseudocode-list li').length,title:document.getElementById('single-title').textContent})`);
  };

  B.logs.length = 0;
  await B.navigate('');
  await click('#category-tabs [data-category-id="searching"]');
  await sleep(400);
  // N1: danh sách có đủ thuật toán (V.SEARCH_IDS); chọn Jump, Interpolation thì chỉ hai ô đó được tick
  const list = await ev("[...document.querySelectorAll('#algo-list [data-algo-id]')].map(e=>e.dataset.algoId+'|'+e.textContent.replace(/\\s+/g,' ').trim().slice(0,40))");
  await pickAlgos(['jump-search', 'interpolation-search']);
  const sel = await ev("[...document.querySelectorAll('#algo-list [data-algo-id]')].map(e=>e.querySelector('input').checked).join()");
  check('N1-list', list.map(function (s) { return s.split('|')[0]; }).join() === V.SEARCH_IDS.join() && /Jump Search/.test(list[2]) && /Interpolation Search/.test(list[3]) && sel === V.SEARCH_IDS.map(function (id) { return id === 'jump-search' || id === 'interpolation-search'; }).join(), JSON.stringify([list, sel]));

  // N2: Jump xem đơn, ví dụ A (x = 41, 11 step)
  await manual(A10); await target('41');
  await pickAlgos(['jump-search']);
  const jt = await total();
  await seek(2); const l2 = await lines();
  await seek(3); const l3 = await lines();
  await seek(7); const l7 = await lines();
  await seek(11);
  const jf = await single();
  check('N2-jump', jt === 11 && l2 === '4' && l3 === '7' && l7 === '9' && jf.title === 'Jump Search' && jf.stats === 'So sánh=5|Truy cập mảng=5|Bước=11 / 11' && jf.msg === 'Hoàn tất! Tìm thấy x = 41 tại a[7].' &&
    jf.avg === 'O(√n)' && jf.sorted === 'Có' && jf.pc === 15, JSON.stringify([jt, l2, l3, l7, jf]));
  await target('30'); await seek(10);
  const jn = await single();
  check('N2-jump-nf', (await total()) === 10 && jn.msg === 'Hoàn tất! Không tìm thấy x = 30 trong mảng (kết quả −1).' && jn.stats === 'So sánh=4|Truy cập mảng=4|Bước=10 / 10', JSON.stringify(jn));

  // N3: Interpolation xem đơn: x=70 trên dãy đều (6 step), x=65 (8 step)
  await manual(U10); await target('70');
  await pickAlgos(['interpolation-search']);
  const it = await total();
  await seek(3); const i3 = await lines();
  await seek(4); const i4 = await lines(); const m4 = await ev("document.getElementById('explain-current').textContent");
  await seek(6);
  const iff = await single();
  await target('65'); await seek(7); const i7 = await lines();
  await seek(8);
  const inf = await single();
  check('N3-interp', it === 6 && i3 === '5' && i4 === '8' && /^pos = 0 \+ ⌊\(70 − 10\) · \(9 − 0\) \/ \(100 − 10\)⌋ = 6\./.test(m4) && iff.title === 'Interpolation Search' && iff.stats === 'So sánh=3|Truy cập mảng=3|Bước=6 / 6' &&
    iff.avg === 'O(log log n)' && iff.sorted === 'Có' && iff.pc === 14 && i7 === '4' && inf.stats === 'So sánh=4|Truy cập mảng=4|Bước=8 / 8' && (await total()) === 8, JSON.stringify([it, i3, i4, m4, iff, i7, inf]));

  // N4: panel "Tất cả các bước" với Jump
  await manual(A10); await target('41');
  await pickAlgos(['jump-search']);
  await seek(11);
  await click('#btn-step-panel-open'); await sleep(350);
  const pn = await ev(`({open:document.getElementById('step-panel').classList.contains('is-open'),filters:[...document.querySelectorAll('#step-panel-filters input')].map(i=>i.value).join(),
    types:[...new Set([...document.querySelectorAll('#step-panel-rows .step-row')].map(r=>r.dataset.type).filter(Boolean))].sort().join(),rows:document.querySelectorAll('#step-panel-rows .step-row').length})`);
  await click('#step-panel-filters input[value="compare"]'); await sleep(150);
  const onlyCmp = await ev("[...document.querySelectorAll('#step-panel-rows .step-row')].map(r=>r.dataset.type).join()");
  await click('#step-panel-filters input[value="all"]'); await sleep(150);
  await ev("document.querySelector('#step-panel-rows .step-row[data-step-index=\"6\"]').click()"); await sleep(200);
  const jump = await ev("document.getElementById('step-current').textContent");
  await B.key('Escape', 'Escape', undefined); await sleep(250);
  const closed = await ev("!document.getElementById('step-panel').classList.contains('is-open')");
  check('N4-panel', pn.open && pn.filters === 'all,compare,region,result' && pn.types === 'compare,done,found,range' && pn.rows >= 11 && /^compare(,compare)+$/.test(onlyCmp) && onlyCmp.split(',').length === 5 && jump === '6' && closed, JSON.stringify([pn, onlyCmp, jump, closed]));

  // N5: so sánh mọi thuật toán Tìm kiếm, x = 41 (có) rồi x = 30 (không có)
  const play = async function () {
    await ev("(()=>{const s=document.getElementById('input-speed');s.value=200;s.dispatchEvent(new Event('input',{bubbles:true}))})()");
    await click('#btn-play'); await sleep(2200);
  };
  const table = function () {
    return ev(`(()=>({head:[...document.querySelectorAll('#summary-table thead th')].map(e=>e.textContent.trim()).join('|'),rows:[...document.querySelectorAll('#summary-body tr')].map(r=>[...r.children].map(c=>c.textContent.trim()).join('|')),
      canv:document.querySelectorAll('#compare-grid canvas').length,show:getComputedStyle(document.querySelector('#summary-table').closest('.card')).display}))()`);
  };
  await target('41');
  await pickAlgos(V.SEARCH_IDS);
  await play();
  const t1 = await table();
  const by = {}; t1.rows.forEach(function (r) { const c = r.split('|'); by[c[1]] = c; });
  const expRows = expectedRows(A10N, 41);
  const okRows = expRows.every(function (e) { const c = by[e.name]; return c && c[0] === String(e.rank) && c[2] === String(e.total) && c[3] === String(e.cmp) && c[4] === String(e.cmp) && c[7] === 'a[7]'; });
  check('N5-compare-found', t1.head === 'Hạng|Thuật toán|Tổng bước|So sánh|Truy cập mảng|Độ phức tạp TB|Cần mảng sắp xếp|Kết quả' && t1.rows.length === V.SEARCH_IDS.length && t1.canv === V.SEARCH_IDS.length && t1.show !== 'none' && okRows &&
    by['Jump Search'][5] === 'O(√n)' && by['Interpolation Search'][5] === 'O(log log n)' && by['Jump Search'][6] === 'Có' && by['Interpolation Search'][6] === 'Có' && by['Linear Search'][6] === 'Không' && by['Exponential Search'][5] === 'O(log n)' && by['Ternary Search'][5] === 'O(log n)' && by['Exponential Search'][6] === 'Có' && by['Ternary Search'][6] === 'Có', JSON.stringify(t1));
  await target('30');
  await play();
  const t2 = await table();
  check('N5-compare-notfound', t2.rows.length === V.SEARCH_IDS.length && t2.rows.every(function (r) { return r.split('|')[7] === 'Không tìm thấy'; }) &&
    expectedRows(A10N, 30).every(function (e) { const c = t2.rows.map(function (r) { return r.split('|'); }).filter(function (r) { return r[1] === e.name; })[0]; return c && c[0] === String(e.rank) && c[2] === String(e.total) && c[3] === String(e.cmp); }), JSON.stringify(t2.rows));
  await ev("document.querySelectorAll('#summary-table thead th button, #summary-table thead th')[7].click()");
  check('N-console', errs().length === 0, 'sau luồng Jump/Interpolation + so sánh 6 thuật toán: error/exception=' + errs().length + ' ' + JSON.stringify(errs()));
};
