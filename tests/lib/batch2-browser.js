'use strict';
/* Kiểm thử giao diện Merge Sort và Heap Sort bằng Chrome headless (spec v0.4.0: P2, P5, M1/H1 trên UI, panel, so sánh). Gọi từ tests/browser-smoke.js. */
const E = require('./batch2-expected');
const V = require('./version');
const sleep = require('./cdp').sleep;

const CASES = {
  'merge-sort': { manual: '5 2 4 1 3', input: [5, 2, 4, 1, 3], total: 26, stats: { 'So sánh': '7', 'Hoán đổi': '0', 'Ghi': '9', 'Truy cập mảng': '23' }, write: 9, compare: 7, partition: 8 },
  'heap-sort': { manual: '4 1 3 5 2', input: [4, 1, 3, 5, 2], total: 32, stats: { 'So sánh': '12', 'Hoán đổi': '9', 'Ghi': '18', 'Truy cập mảng': '60' }, write: 9, compare: 12, partition: 5 }
};

module.exports.run = async function (B, check) {
  const ev = B.ev;
  const click = function (sel) { return ev('document.querySelector(' + JSON.stringify(sel) + ').click()'); };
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
  const errCount = function () { return B.logs.filter(function (l) { return /error|exception/.test(l.type); }); };

  // P2 + sidebar: trang mới tải
  B.logs.length = 0;
  await B.navigate('');
  const infos = B.logs.filter(function (l) { return l.type === 'info' && l.text === 'Mô phỏng thuật toán v' + V.VERSION; });
  const allInfo = B.logs.filter(function (l) { return l.type === 'info'; });
  const badge = await ev("document.getElementById('app-version').textContent");
  check('P2', badge === 'v' + V.VERSION && infos.length === 1 && allInfo.length === 1 && errCount().length === 0,
    'badge=' + badge + '; dòng info khớp x' + infos.length + ' (tổng info x' + allInfo.length + '); error/exception=' + errCount().length + ' ' + JSON.stringify(errCount()));
  const list = await ev("({ids:[...document.querySelectorAll('#algo-list [data-algo-id]')].map(e=>e.dataset.algoId),checked:[...document.querySelectorAll('#algo-list [data-algo-id]')].filter(e=>e.querySelector('input').checked).map(e=>e.dataset.algoId),count:document.getElementById('algo-count').textContent})");
  check('P5-ui', JSON.stringify(list.ids) === JSON.stringify(V.ALGO_IDS) && JSON.stringify(list.checked) === '["bubble-sort"]' && list.count === '1/6', 'danh sách=' + list.ids.join(',') + '; chọn sẵn=' + list.checked.join(',') + '; đếm=' + list.count);
  const st = await ev("AlgoSim.selfTest({verbose:false})");
  check('P5-selftest', st.ok === true && st.algorithms === V.ALGO_IDS.length && st.cases === V.SELFTEST_CASES, 'selfTest trong trình duyệt: ok=' + st.ok + ' algorithms=' + st.algorithms + ' cases=' + st.cases);

  // Chọn tất cả với 8 thuật toán: 6 đầu + thông báo giới hạn
  await click('#btn-select-all');
  await sleep(200);
  const sel = await ev("({checked:[...document.querySelectorAll('#algo-list [data-algo-id]')].filter(e=>e.querySelector('input').checked).map(e=>e.dataset.algoId),disabled:[...document.querySelectorAll('#algo-list [data-algo-id]')].filter(e=>e.querySelector('input').disabled).map(e=>e.dataset.algoId),count:document.getElementById('algo-count').textContent,note:getComputedStyle(document.getElementById('algo-limit-note')).display!=='none'})");
  check('SEL', JSON.stringify(sel.checked) === JSON.stringify(V.ALGO_IDS.slice(0, 6)) && sel.disabled.join() === V.ALGO_IDS.slice(6).join() && sel.count === '6/6' && sel.note,
    'Chọn tất cả: chọn=' + sel.checked.join(',') + '; bị khóa=' + sel.disabled.join(',') + '; đếm=' + sel.count + '; thông báo giới hạn hiện=' + sel.note);

  // Xem đơn từng thuật toán mới
  await manual('5 2 4 1 3');
  for (const id of E.NEW_IDS) {
    const c = CASES[id];
    const m = E.META[id];
    await only(id);
    await manual(c.manual);
    await sleep(200);
    const bad = [];
    const info = await ev("({title:document.getElementById('single-title').textContent,li:document.querySelectorAll('#pseudocode-list li').length,stable:document.getElementById('info-stable').textContent,inplace:document.getElementById('info-inplace').textContent,best:document.getElementById('info-best').textContent,avg:document.getElementById('info-avg').textContent,worst:document.getElementById('info-worst').textContent,space:document.getElementById('info-space').textContent,desc:document.getElementById('info-description').textContent,total:document.getElementById('step-total').textContent})");
    if (info.title !== m.name || info.li !== m.lines || info.stable !== (m.stable ? 'Có' : 'Không') || info.inplace !== (m.inPlace ? 'Có' : 'Không')) bad.push('tên/dòng/ổn định/tại chỗ ' + JSON.stringify(info));
    if (info.best !== m.c.best || info.avg !== m.c.avg || info.worst !== m.c.worst || info.space !== m.c.space || info.desc !== m.desc) bad.push('thẻ độ phức tạp/mô tả lệch ' + JSON.stringify(info));
    if (String(info.total) !== String(c.total)) bad.push('tổng bước=' + info.total + ' kỳ vọng ' + c.total);
    const steps = await ev("AlgoSim.utils.collectSteps(AlgoSim.get('" + id + "')," + JSON.stringify(c.input) + ").steps.map(s=>s.line)");
    const ks = [1, 2, 3, 5, Math.floor(steps.length / 2), steps.length - 2, steps.length - 1];
    for (const k of ks) {
      await seek(k);
      const act = await ev("[...document.querySelectorAll('#pseudocode-list li')].map((e,i)=>e.classList.contains('is-active')?i+1:0).filter(Boolean)");
      if (act.length !== 1 || act[0] !== steps[k - 1]) bad.push('k=' + k + ' active=' + act + ' line=' + steps[k - 1]);
    }
    // phát hết ở tốc độ 200
    await ev("(()=>{const s=document.getElementById('input-speed');s.value=200;s.dispatchEvent(new Event('input',{bubbles:true}))})()");
    await ev("document.getElementById('btn-reset').click()");
    await ev("document.getElementById('btn-play').click()");
    await sleep(c.total / 200 * 1000 + 700);
    const fin = await ev("document.getElementById('step-current').textContent + '/' + document.getElementById('step-total').textContent");
    if (fin !== c.total + '/' + c.total) bad.push('chưa chạy hết: ' + fin);
    const s = await stats();
    Object.keys(c.stats).forEach(function (k) { if (s[k] !== c.stats[k]) bad.push('bộ đếm ' + k + '=' + s[k] + ' kỳ vọng ' + c.stats[k]); });
    const canvas = await ev("(()=>{const c=document.getElementById('single-canvas');const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;const t=getComputedStyle(document.documentElement).getPropertyValue('--bar-sorted').trim();const r=[1,3,5].map(k=>parseInt(t.substr(k,2),16)).join(',');let n=0;for(let i=0;i<d.length;i+=4)if(d[i]+','+d[i+1]+','+d[i+2]===r)n++;return {sortedPx:n,token:t}})()");
    if (!(canvas.sortedPx > 500)) bad.push('canvas cuối không có màu --bar-sorted: ' + JSON.stringify(canvas));
    check(id === 'merge-sort' ? 'UI-merge' : 'UI-heap', bad.length === 0, bad.join(' | ') || m.name + ': tên, ' + m.lines + ' dòng mã giả, ổn định/tại chỗ, 4 chỉ số phức tạp + mô tả, tổng ' + c.total + ' bước, dòng tô sáng = steps[k-1].line tại 7 mốc, phát hết ở 200 bước/s, bộ đếm cuối ' + JSON.stringify(c.stats) + ', canvas cuối có màu đã đúng vị trí (' + canvas.sortedPx + ' px)');

    // Panel "Tất cả các bước"
    await click('#btn-step-panel-open');
    await sleep(300);
    await click('#step-panel-filters input[value="all"]');
    const counts = {};
    for (const f of ['compare', 'write', 'partition']) {
      await click('#step-panel-filters input[value="' + f + '"]');
      await sleep(250);
      counts[f] = await ev("[...document.querySelectorAll('#step-panel-rows .step-row')].map(r=>r.dataset.type)");
    }
    const typeOk = counts.compare.every(function (t) { return t === 'compare'; }) && counts.write.every(function (t) { return t === 'set' || t === 'swap'; }) && counts.partition.every(function (t) { return t === 'range' || t === 'pivot'; });
    check('PANEL-' + id, counts.compare.length === c.compare && counts.write.length === c.write && counts.partition.length === c.partition && typeOk,
      'ở bước cuối: lọc So sánh=' + counts.compare.length + ' (kỳ vọng ' + c.compare + '), Hoán đổi/ghi=' + counts.write.length + ' (' + c.write + '), Pivot/đoạn=' + counts.partition.length + ' (' + c.partition + '), đúng loại=' + typeOk);
    // bấm một dòng để tua
    await click('#step-panel-filters input[value="all"]');
    await sleep(200);
    await ev("document.querySelector('#step-panel-rows .step-row[data-index=\"3\"]') ? document.querySelector('#step-panel-rows .step-row[data-index=\"3\"]').click() : 0");
    await ev("document.getElementById('btn-step-panel-open').click()");
    await sleep(200);
  }
  check('UI-console', errCount().length === 0, 'console error/exception sau xem đơn + panel Merge/Heap: ' + errCount().length + ' ' + JSON.stringify(errCount()));

  // So sánh: Bubble + Merge + Heap
  await click('#btn-select-none');
  for (const id of ['bubble-sort', 'merge-sort', 'heap-sort']) await click('#algo-list [data-algo-id="' + id + '"] input');
  await sleep(300);
  await manual('5 2 4 1 3');
  await ev("(()=>{const s=document.getElementById('input-speed');s.value=200;s.dispatchEvent(new Event('input',{bubbles:true}))})()");
  await ev("document.getElementById('btn-reset').click()");
  const names = await ev("[...document.querySelectorAll('#compare-grid [data-role=name]')].map(e=>e.textContent)");
  await ev("document.getElementById('btn-play').click()");
  let end = null;
  for (let i = 0; i < 30 && !end; i++) {
    await sleep(500);
    if (await ev("document.getElementById('step-current').textContent===document.getElementById('step-total').textContent&&document.getElementById('step-total').textContent!=='0'")) end = true;
  }
  const tbl = await ev("[...document.querySelectorAll('#summary-body tr')].map(r=>({name:r.children[1].textContent,rank:Number(r.children[0].textContent.replace(/\\D/g,'')),steps:Number(r.children[2].textContent.replace(/\\D/g,''))}))");
  const want = await ev("({b:AlgoSim.utils.collectSteps(AlgoSim.get('bubble-sort'),[5,2,4,1,3]).steps.length,m:AlgoSim.utils.collectSteps(AlgoSim.get('merge-sort'),[5,2,4,1,3]).steps.length,h:AlgoSim.utils.collectSteps(AlgoSim.get('heap-sort'),[5,2,4,1,3]).steps.length})");
  const rank = function (t) { return 1 + tbl.filter(function (x) { return x.steps < t.steps; }).length; };
  const byName = {};
  tbl.forEach(function (t) { byName[t.name] = t; });
  const okRows = tbl.length === 3 && byName['Merge Sort'] && byName['Merge Sort'].steps === want.m && want.m === 26 && byName['Heap Sort'] && byName['Heap Sort'].steps === want.h && byName['Bubble Sort'] && byName['Bubble Sort'].steps === want.b && tbl.every(function (t) { return t.rank === rank(t); });
  check('CMP', end && names.join() === 'Bubble Sort,Merge Sort,Heap Sort' && okRows, 'khung=' + names.join(',') + '; bảng: ' + tbl.map(function (t) { return t.name + '#' + t.rank + '(' + t.steps + ')'; }).join(' ') + '; kỳ vọng (collectSteps) Bubble=' + want.b + ', Merge=' + want.m + ', Heap=' + want.h);
  check('CMP-console', errCount().length === 0, 'console error/exception sau so sánh Bubble+Merge+Heap: ' + errCount().length + ' ' + JSON.stringify(errCount()));
};
