'use strict';
/* Kiểm thử giao diện xem đơn cho Exponential và Ternary Search (spec v0.8.0) bằng Chrome headless.
   Gọi từ tests/browser-smoke.js nhóm search, sau search2-browser. */
const sleep = require('./cdp').sleep;

module.exports.run = async function (B, check) {
  const ev = B.ev;
  const click = function (sel) { return ev('document.querySelector(' + JSON.stringify(sel) + ').click()'); };
  const errs = function () { return B.logs.filter(function (l) { return /error|exception/.test(l.type); }); };
  const manual = function (v) { return ev("(()=>{const m=document.getElementById('input-manual');m.value=" + JSON.stringify(v) + ";m.dispatchEvent(new Event('input',{bubbles:true}));document.getElementById('btn-apply-manual').click()})()"); };
  const target = function (v) { return ev("(()=>{const m=document.getElementById('input-target');m.value=" + JSON.stringify(v) + ";m.dispatchEvent(new Event('input',{bubbles:true}));document.getElementById('btn-apply-target').click()})()"); };
  const seek = function (k) { return ev("(()=>{const t=document.getElementById('input-timeline');t.value=" + k + ";t.dispatchEvent(new Event('input',{bubbles:true}))})()"); };
  const pick = async function (id) { await click('#btn-select-none'); await click('#algo-list [data-algo-id="' + id + '"] input'); await sleep(250); };
  const total = function () { return ev("Number(document.getElementById('step-total').textContent.replace(/\\./g,''))"); };
  const lines = function () { return ev("[...document.querySelectorAll('#pseudocode-list li')].map((e,i)=>e.classList.contains('is-active')?i+1:0).filter(Boolean).join()"); };
  const single = function () {
    return ev(`({stats:[...document.querySelectorAll('#single-stats .stat')].map(e=>e.querySelector('.stat-label').textContent+'='+e.querySelector('.stat-value').textContent).join('|'),msg:document.getElementById('explain-current').textContent,
      avg:document.getElementById('info-avg').textContent,sorted:document.getElementById('info-requiressorted').textContent,pc:document.querySelectorAll('#pseudocode-list li').length,title:document.getElementById('single-title').textContent})`);
  };
  const panel = async function () {
    await click('#btn-step-panel-open'); await sleep(350);
    const p = await ev(`({open:document.getElementById('step-panel').classList.contains('is-open'),filters:[...document.querySelectorAll('#step-panel-filters input')].map(i=>i.value).join(),
      types:[...new Set([...document.querySelectorAll('#step-panel-rows .step-row')].map(r=>r.dataset.type).filter(Boolean))].sort().join(),rows:document.querySelectorAll('#step-panel-rows .step-row').length})`);
    await B.key('Escape', 'Escape', undefined); await sleep(250);
    p.closed = await ev("!document.getElementById('step-panel').classList.contains('is-open')");
    return p;
  };

  B.logs.length = 0;
  await B.navigate('');
  await click('#category-tabs [data-category-id="searching"]');
  await sleep(400);
  // Exponential ví dụ A: x = 41 trên mảng 14 phần tử, 15 step
  await manual('2 5 8 12 16 23 38 41 45 56 61 72 80 91'); await target('41');
  await pick('exponential-search');
  const et = await total();
  const el = [];
  for (const k of [2, 3, 4, 10, 11, 12, 14]) { await seek(k); el.push(await lines()); }
  await seek(15);
  const ef = await single();
  const ep = await panel();
  check('V080-exp-single', et === 15 && el.join('|') === '2|4|5|7|10|12|10' && ef.stats === 'So sánh=7|Truy cập mảng=7|Bước=15 / 15' && ef.msg === 'Hoàn tất! Tìm thấy x = 41 tại a[7].' &&
    ef.title === 'Exponential Search' && ef.avg === 'O(log n)' && ef.sorted === 'Có' && ef.pc === 15 && ep.open && ep.filters === 'all,compare,region,result' && ep.types === 'compare,done,found,range' && ep.rows >= 15 && ep.closed, JSON.stringify([et, el, ef, ep]));
  await target('85');
  const en = await total(); await seek(en);
  const enf = await single();
  check('V080-exp-notfound', en === 17 && enf.stats === 'So sánh=8|Truy cập mảng=8|Bước=17 / 17' && enf.msg === 'Hoàn tất! Không tìm thấy x = 85 trong mảng (kết quả −1).', JSON.stringify([en, enf]));
  // Ternary ví dụ A: x = 36 trên mảng 13 phần tử, 8 step
  await manual('3 7 11 15 19 24 30 36 42 50 57 63 71'); await target('36');
  await pick('ternary-search');
  const tt = await total();
  const tl = [];
  for (const k of [2, 3, 4, 5, 6, 7]) { await seek(k); tl.push(await lines()); }
  await seek(8);
  const tf = await single();
  const tp = await panel();
  check('V080-ter-single', tt === 8 && tl.join('|') === '4|9|14|4|9|10' && tf.stats === 'So sánh=4|Truy cập mảng=4|Bước=8 / 8' && tf.msg === 'Hoàn tất! Tìm thấy x = 36 tại a[7].' &&
    tf.title === 'Ternary Search' && tf.avg === 'O(log n)' && tf.sorted === 'Có' && tf.pc === 15 && tp.open && tp.filters === 'all,compare,region,result' && tp.types === 'compare,done,found,range' && tp.closed, JSON.stringify([tt, tl, tf, tp]));
  await target('16');
  const tn = await total(); await seek(tn);
  const tnf = await single();
  check('V080-ter-notfound', tn === 9 && tnf.stats === 'So sánh=4|Truy cập mảng=4|Bước=9 / 9' && tnf.msg === 'Hoàn tất! Không tìm thấy x = 16 trong mảng (kết quả −1).', JSON.stringify([tn, tnf]));
  check('V080-console', errs().length === 0, 'sau luồng Exponential/Ternary xem đơn: error/exception=' + errs().length + ' ' + JSON.stringify(errs()));
};
