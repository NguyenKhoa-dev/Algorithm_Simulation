'use strict';
/* Tái hiện hai lỗi cho bản vá 0.13.1 (nhóm --only=fix0131):
   L1 = TypeError "reading 'steps'" từ panel "Tất cả các bước" khi rời xem đơn sang so sánh rồi đổi cỡ viewport;
   L2 = nhãn/slider kích thước không khớp dữ liệu sau khi nhập tay. */
const sleep = require('./cdp').sleep;

module.exports.run = async function (B, check) {
  const ev = B.ev;
  const click = function (sel) { return ev('document.querySelector(' + JSON.stringify(sel) + ').click()'); };
  const errs = function () { return B.logs.filter(function (l) { return /error|exception/.test(l.type); }); };
  const manual = function (v) { return ev("(()=>{const m=document.getElementById('input-manual');m.value=" + JSON.stringify(v) + ";m.dispatchEvent(new Event('input',{bubbles:true}));document.getElementById('btn-apply-manual').click()})()"); };
  const tab = async function (id) { await click('#category-tabs [data-category-id="' + id + '"]'); await sleep(500); };
  const viewport = async function (w) {
    if (w) await B.send('Emulation.setDeviceMetricsOverride', { width: w, height: 800, deviceScaleFactor: 1, mobile: false });
    else await B.send('Emulation.clearDeviceMetricsOverride');
    await sleep(500);
  };

  // Trình tự: [mở/đóng panel?] -> chuyển so sánh -> đổi cỡ viewport. Trả về số lỗi console mới.
  async function l1(opts) {
    await B.navigate(''); await sleep(400);
    if (opts.cat) await tab(opts.cat);
    B.logs.length = 0;
    await ev("window.__errs=[];window.addEventListener('error',e=>window.__errs.push(String(e.error&&e.error.stack)))");
    if (opts.seekEnd) { await ev("(()=>{const t=document.getElementById('input-timeline');t.value=t.max;t.dispatchEvent(new Event('input',{bubbles:true}))})()"); await sleep(300); }
    if (opts.panel) { await click('#btn-step-panel-open'); await sleep(300); if (opts.panel === 'close') { await click('#btn-step-panel-close'); await sleep(200); } }
    if (opts.manual) { await manual(opts.manual); await sleep(300); }
    if (opts.early) { await viewport(375); }
    if (opts.none) await click('#btn-select-none'); else await click('#btn-select-all');
    await sleep(500);
    if (opts.resize && !opts.early) { await viewport(opts.w || 375); }
    await viewport(0);
    await sleep(400);
    const e = errs(); if (e.length) e.push(await ev('window.__errs[0]')); await viewport(0);
    return e;
  }
  const bad = function (e) { return e.length > 0 && /steps/.test(JSON.stringify(e)); };

  const y1 = await l1({ panel: 'close', seekEnd: true, resize: true });
  check('FIX0131-L1-seek-end', !bad(y1), 'tua tới cuối, mở/đóng panel, so sánh, đổi viewport: ' + JSON.stringify(y1));
  const y2 = await l1({ panel: 'close', seekEnd: true, resize: false });
  check('FIX0131-L1-seek-end-noresize', !bad(y2), 'như trên, không đổi viewport: ' + JSON.stringify(y2));
  const z1 = await l1({ panel: 'close', seekEnd: true, resize: true, w: 1000 });
  check('FIX0131-L1-resize-1000', !bad(z1), 'resize 1000px thay vì 375px: ' + JSON.stringify(z1));
  const z2 = await l1({ panel: 'close', seekEnd: true, resize: true, none: true });
  check('FIX0131-L1-select-none', !bad(z2), 'bỏ chọn hết (trạng thái rỗng) rồi resize: ' + JSON.stringify(z2));
  const z3 = await l1({ panel: 'close', seekEnd: true, resize: true, cat: 'pathfinding' });
  check('FIX0131-L1-seek-end-path', !bad(z3), 'Tìm đường, như L1-seek-end: ' + JSON.stringify(z3));
  const x1 = await l1({ panel: 'close', manual: 'S5E/...', early: true, cat: 'pathfinding' });
  check('FIX0131-L1-exact-path', !bad(x1), 'đúng chuỗi gốc (Tìm đường): ' + JSON.stringify(x1));
  const x2 = await l1({ panel: 'close', manual: '5,3,8,1', early: true });
  check('FIX0131-L1-exact-sort', !bad(x2), 'đúng chuỗi gốc (Sắp xếp): ' + JSON.stringify(x2));
  const x3 = await l1({ panel: 'close', early: true });
  check('FIX0131-L1-no-manual', !bad(x3), 'không nhập tay (Sắp xếp): ' + JSON.stringify(x3));
  const r1 = await l1({ panel: 'close', resize: true });
  check('FIX0131-L1-open-close-then-compare-resize', !bad(r1), 'mở rồi đóng panel, chọn tất cả, đổi viewport 375 rồi về: ' + JSON.stringify(r1));
  const r2 = await l1({ panel: 'open', resize: true });
  check('FIX0131-L1-open-left-open', !bad(r2), 'mở panel, để mở, chọn tất cả, đổi viewport: ' + JSON.stringify(r2));
  const r3 = await l1({ panel: 'close', resize: false });
  check('FIX0131-L1-no-resize', !bad(r3), 'mở rồi đóng panel, chọn tất cả, không đổi viewport: ' + JSON.stringify(r3));
  const r4 = await l1({ resize: true });
  check('FIX0131-L1-never-opened', !bad(r4), 'chưa mở panel, chọn tất cả, đổi viewport: ' + JSON.stringify(r4));
  const r5 = await l1({ panel: 'close', resize: true, cat: 'pathfinding' });
  check('FIX0131-L1-pathfinding', !bad(r5), 'Tìm đường: ' + JSON.stringify(r5));

  // ---- L1 tiêu chí 2, 3: panel mở mà vào so sánh thì tự đóng; quay lại xem đơn mở panel: danh sách đúng, neo đúng bước ----
  for (const cat of ['sorting', 'pathfinding']) {
    await B.navigate(''); await sleep(400); await tab(cat); B.logs.length = 0;
    await ev("(()=>{const t=document.getElementById('input-timeline');t.value=Math.floor(t.max/2);t.dispatchEvent(new Event('input',{bubbles:true}))})()"); await sleep(300);
    const cur = await ev("document.getElementById('step-current').textContent"), tot = await ev("document.getElementById('step-total').textContent");
    await click('#btn-step-panel-open'); await sleep(300);
    const open1 = await ev("document.getElementById('step-panel').classList.contains('is-open')");
    await click('#btn-select-all'); await sleep(500);
    const open2 = await ev("document.getElementById('step-panel').classList.contains('is-open')");
    await click('#btn-select-none'); await sleep(300);
    await click('#algo-list [data-algo-id]'); await sleep(500);
    await ev("(()=>{const t=document.getElementById('input-timeline');t.value=Math.floor(t.max/2);t.dispatchEvent(new Event('input',{bubbles:true}))})()"); await sleep(300);
    const cur2 = await ev("document.getElementById('step-current').textContent");
    await click('#btn-step-panel-open'); await sleep(400);
    const rows = await ev("(()=>{const r=[...document.querySelectorAll('#step-panel-rows .step-row')];return {n:r.length,cur:(document.querySelector('#step-panel-rows .is-current')||{}).textContent||null,cnt:document.getElementById('step-panel-count').textContent}})()");
    const isOpen3 = await ev("document.getElementById('step-panel').classList.contains('is-open')");
    await click('#btn-step-panel-close'); await sleep(200);
    check('FIX0131-L1-auto-close-' + cat, open1 === true && open2 === false, 'mở panel (' + open1 + ') rồi vào so sánh: panel còn mở=' + open2);
    check('FIX0131-L1-reopen-' + cat, isOpen3 === true && rows.n > 0 && rows.cur !== null && rows.cur.replace(/\s+/g, '').indexOf('#' + cur2) === 0 && errs().length === 0, 'quay lại xem đơn (bước ' + cur2 + ', trước đó ' + cur + '/' + tot + '), mở panel: ' + JSON.stringify(rows) + '; lỗi console=' + errs().length);
  }

  // ---- L2: nhãn kích thước phải luôn khớp slider (và slider khớp dữ liệu nếu dữ liệu nằm trong min..max) ----
  const sizeState = function () { return ev("({label:document.getElementById('input-size-value').textContent,slider:document.getElementById('input-size').value,min:document.getElementById('input-size').min,max:document.getElementById('input-size').max})"); };
  const cases = [
    { cat: 'sorting', small: '5,3,1', smallSize: 3, mid: '9,8,7,6,5,4,3,2,1,0', midSize: 10 },
    { cat: 'searching', small: '1 2 3', smallSize: 3, mid: '1 2 3 4 5 6 7 8 9 10 11 12', midSize: 12 },
    { cat: 'graph', small: '0-1, 1-2', smallSize: 3, mid: '0-1, 1-2, 2-3, 3-4, 4-5, 5-6, 6-7, 7-8, 8-9', midSize: 10 },
    { cat: 'pathfinding', small: 'S5E/...', smallSize: 3, mid: 'S........E/........../..........', midSize: 10 }
  ];
  for (const c of cases) {
    await B.navigate(''); await sleep(400);
    B.logs.length = 0;
    await tab(c.cat);
    await manual(c.small); await sleep(300);
    const a = await sizeState();
    await click('#btn-generate'); await sleep(400);
    const b = await sizeState();
    await manual(c.mid); await sleep(300);
    const m = await sizeState();
    await click('#btn-generate'); await sleep(400);
    const d = await sizeState();
    check('FIX0131-L2-' + c.cat + '-small', a.label === String(c.smallSize) && Number(a.slider) === Number(a.min) && b.label === b.slider && Number(b.label) >= Number(b.min),
      'dữ liệu ' + c.smallSize + ' < min=' + a.min + ': sau nhập tay nhãn=' + a.label + ' (kỳ vọng ' + c.smallSize + ') slider=' + a.slider + ' (kẹp về min); sau Tạo mới nhãn=' + b.label + ' slider=' + b.slider);
    check('FIX0131-L2-' + c.cat + '-mid', m.label === String(c.midSize) && d.label === d.slider,
      'dữ liệu ' + c.midSize + ': sau nhập tay nhãn=' + m.label + ' slider=' + m.slider + '; sau Tạo mới nhãn=' + d.label + ' slider=' + d.slider);
    if (c.cat === 'pathfinding') check('FIX0131-L2-pathfinding-10-generate', d.label === d.slider && (d.label === '9' || d.label === '11'), 'nhập tay 10 cột rồi Tạo mới: nhãn=' + d.label + ' slider=' + d.slider);
    check('FIX0131-L2-' + c.cat + '-no-console-error', errs().length === 0, JSON.stringify(errs()));
  }
};
