'use strict';
/* Kiểm thử giao diện 4 thuật toán đợt 1 bằng Chrome headless (spec v0.3.0 §10: U1-U4, U6, W3). Gọi từ tests/browser-smoke.js. */
const E = require('./batch1-expected');
const V = require('./version');
const sleep = require('./cdp').sleep;

const MANUAL = '5 2 4 6 1 3';
const INPUT = [5, 2, 4, 6, 1, 3];

module.exports.run = async function (B, check) {
  const ev = B.ev;
  const click = function (sel) { return ev("document.querySelector(" + JSON.stringify(sel) + ").click()"); };
  const manual = function (v) {
    return ev("(()=>{const m=document.getElementById('input-manual');m.value=" + JSON.stringify(v) + ";m.dispatchEvent(new Event('input',{bubbles:true}));document.getElementById('btn-apply-manual').click()})()");
  };
  const seek = function (k) { return ev("(()=>{const t=document.getElementById('input-timeline');t.value=" + k + ";t.dispatchEvent(new Event('input',{bubbles:true}))})()"); };
  const only = async function (id) {
    await click('#btn-select-none');
    await click('#algo-list [data-algo-id="' + id + '"] input');
    await sleep(150);
  };
  const stats = function () {
    return ev("(()=>{const o={};document.querySelectorAll('#single-stats > *').forEach(c=>{const l=c.querySelector('.stat-label'),v=c.querySelector('.stat-value');if(l&&v)o[l.textContent]=v.textContent});return o})()");
  };

  // W3 + U1: trang mới tải
  B.logs.length = 0;
  await B.navigate('');
  const errs = B.logs.filter(function (l) { return /error|exception/.test(l.type); });
  const infos = B.logs.filter(function (l) { return l.type === 'info' && l.text === 'Mô phỏng thuật toán v' + V.VERSION; });
  const badge = await ev("document.getElementById('app-version').textContent");
  check('W3', V.VERSION === '0.3.0' && badge === 'v0.3.0' && infos.length === 1, 'badge=' + badge + ', dòng info khớp x' + infos.length);
  check('U6a', errs.length === 0, 'console error/exception khi tải: ' + errs.length + ' ' + JSON.stringify(errs));
  const list = await ev("({ids:[...document.querySelectorAll('#algo-list [data-algo-id]')].map(e=>e.dataset.algoId),checked:[...document.querySelectorAll('#algo-list [data-algo-id]')].filter(e=>e.querySelector('input').checked).map(e=>e.dataset.algoId)})");
  check('U1', JSON.stringify(list.ids) === JSON.stringify(E.IDS) && JSON.stringify(list.checked) === '["bubble-sort"]', 'danh sách=' + list.ids.join(',') + '; chọn sẵn=' + list.checked.join(','));

  // U2, U3, U6b: từng thuật toán mới ở xem đơn
  await manual(MANUAL);
  await sleep(200);
  const bad2 = [];
  for (const id of E.NEW_IDS) {
    await only(id);
    const m = E.META[id];
    const info = await ev("({title:document.getElementById('single-title').textContent,li:document.querySelectorAll('#pseudocode-list li').length,stable:document.getElementById('info-stable').textContent,inplace:document.getElementById('info-inplace').textContent})");
    if (info.title !== m.name || info.li !== m.lines || info.stable !== (m.stable ? 'Có' : 'Không') || info.inplace !== 'Có') bad2.push(id + ' ' + JSON.stringify(info));
    const steps = await ev("AlgoSim.utils.collectSteps(AlgoSim.get('" + id + "')," + JSON.stringify(INPUT) + ").steps.map(s=>s.line)");
    const total = steps.length;
    for (const k of [1, 2, 3, Math.floor(total / 2), total - 2, total - 1]) {
      await seek(k);
      const act = await ev("[...document.querySelectorAll('#pseudocode-list li')].map((e,i)=>e.classList.contains('is-active')?i+1:0).filter(Boolean)");
      if (act.length !== 1 || act[0] !== steps[k - 1]) bad2.push(id + ' k=' + k + ' active=' + act + ' line=' + steps[k - 1]);
    }
    // chạy hết bằng Play ở tốc độ 200 rồi kiểm console
    await ev("(()=>{const s=document.getElementById('input-speed');s.value=200;s.dispatchEvent(new Event('input',{bubbles:true}))})()");
    await ev("document.getElementById('btn-reset').click()");
    await ev("document.getElementById('btn-play').click()");
    await sleep(total / 200 * 1000 + 600);
    const fin = await ev("document.getElementById('step-current').textContent + '/' + document.getElementById('step-total').textContent");
    if (fin.split('/')[0] !== fin.split('/')[1]) bad2.push(id + ' chưa chạy hết: ' + fin);
  }
  check('U2', bad2.length === 0, bad2.join(' | ') || '4 thuật toán: tên, số dòng mã giả, Ổn định/Tại chỗ đúng; dòng tô sáng = steps[k-1].line tại 6 bước mỗi thuật toán');
  const errs2 = B.logs.filter(function (l) { return /error|exception/.test(l.type); });
  check('U6b', errs2.length === 0, 'console error/exception sau khi chạy hết 4 thuật toán: ' + errs2.length + ' ' + JSON.stringify(errs2));

  // U3: Insertion bước 3 và panel
  await only('insertion-sort');
  await manual(MANUAL);
  await sleep(200);
  await seek(3);
  const st = await stats();
  check('U3a', st['Ghi'] === '1' && st['Truy cập mảng'] === '3' && st['Hoán đổi'] === '0', 'bước 3: ' + JSON.stringify(st));
  await click('#btn-step-panel-open');
  await sleep(300);
  await click('#step-panel-filters input[value="all"]');
  await seek(32);
  await click('#step-panel-filters input[value="write"]');
  await sleep(300);
  const rows = await ev("[...document.querySelectorAll('#step-panel-rows .step-row')].map(r=>r.dataset.type)");
  check('U3b', rows.length === 13 && rows.every(function (t) { return t === 'set'; }), 'bộ lọc "Hoán đổi / ghi" ở bước 32: ' + rows.length + ' dòng, loại=' + Array.from(new Set(rows)).join(','));
  await ev("document.getElementById('btn-step-panel-open').click()");

  // U4: 6 thuật toán, so sánh
  await click('#btn-select-all');
  await sleep(300);
  await ev("(()=>{const s=document.getElementById('input-speed');s.value=200;s.dispatchEvent(new Event('input',{bubbles:true}))})()");
  await ev("document.getElementById('btn-reset').click()");
  const names = await ev("[...document.querySelectorAll('#compare-grid [data-role=name]')].map(e=>e.textContent)");
  await ev("document.getElementById('btn-play').click()");
  let end = null;
  for (let i = 0; i < 60 && !end; i++) {
    await sleep(1000);
    const done = await ev("document.getElementById('step-current').textContent===document.getElementById('step-total').textContent&&document.getElementById('step-total').textContent!=='0'");
    if (done) end = true;
  }
  const tbl = await ev("[...document.querySelectorAll('#summary-body tr')].map(r=>({name:r.children[1].textContent,rank:r.children[0].textContent,steps:Number(r.children[2].textContent.replace(/\\D/g,''))}))");
  const rank = function (t) { return 1 + tbl.filter(function (x) { return x.steps < t.steps; }).length; };
  const badRank = tbl.filter(function (t) { return Number(String(t.rank).replace(/\D/g, '')) !== rank(t); }).map(function (t) { return t.name + ' hạng ' + t.rank + ' kỳ vọng ' + rank(t); });
  const wantNames = E.IDS.map(function (id) { return id === 'bubble-sort' ? 'Bubble Sort' : id === 'quick-sort' ? 'Quick Sort' : E.META[id].name; });
  check('U4', end && names.join() === wantNames.join() && tbl.length === 6 && badRank.length === 0,
    'khung=' + names.join(',') + '; bảng ' + tbl.length + ' dòng: ' + tbl.map(function (t) { return t.name + '#' + t.rank + '(' + t.steps + ')'; }).join(' ') + (badRank.length ? '; lệch: ' + badRank.join('; ') : ''));
  const errs3 = B.logs.filter(function (l) { return /error|exception/.test(l.type); });
  check('U6c', errs3.length === 0, 'console error/exception sau so sánh 6 thuật toán: ' + errs3.length + ' ' + JSON.stringify(errs3));
};
