'use strict';
/* Kiểm thử giao diện panel "Tất cả các bước" bằng Chrome headless (tiêu chí M, N của spec). Gọi từ tests/browser-smoke.js. */
const cdp = require('./cdp');
const sleep = cdp.sleep;

const SNAP = `(()=>{const $=id=>document.getElementById(id);const vis=e=>!!e&&e.getClientRects().length>0&&getComputedStyle(e).visibility!=='hidden';
  const p=$('step-panel');const rows=[...document.querySelectorAll('#step-panel-rows .step-row')];
  return {open:p.classList.contains('is-open'),ah:p.getAttribute('aria-hidden'),modal:p.getAttribute('aria-modal'),exp:$('btn-step-panel-open').getAttribute('aria-expanded'),
    keys:$('btn-step-panel-open').getAttribute('aria-keyshortcuts'),btnVis:vis($('btn-step-panel-open')),btnDis:$('btn-step-panel-open').disabled,count:$('step-panel-count').textContent,
    emptyVis:!$('step-panel-empty').hidden,jumpVis:!$('btn-step-panel-jump').hidden,cur:$('step-current').textContent,tot:$('step-total').textContent,
    playing:$('btn-play').classList.contains('is-playing'),tl:$('input-timeline').value,explain:$('explain-current').textContent,
    ins:AlgoSim.ui.stepPanel.inspect(),act:document.activeElement?(document.activeElement.id||document.activeElement.className||document.activeElement.tagName):null,
    actIdx:document.activeElement&&document.activeElement.dataset?document.activeElement.dataset.stepIndex:null,
    rows:rows.map(r=>({i:Number(r.dataset.stepIndex),no:r.querySelector('[data-role=no]').textContent,t:r.dataset.type,dt:r.querySelector('[data-role=dot]').dataset.type,msg:r.querySelector('[data-role=msg]').textContent,
      cur:r.classList.contains('is-current'),fut:r.classList.contains('is-future'),sel:r.getAttribute('aria-selected'),ac:r.getAttribute('aria-current'),tab:r.getAttribute('tabindex'),
      pos:r.getAttribute('aria-posinset'),size:r.getAttribute('aria-setsize'),title:r.title}))}})()`;

module.exports.run = async function (B, check) {
  const ev = B.ev, key = B.key, send = B.send;
  const S = function () { return ev(SNAP); };
  const click = function (id) { return ev("document.getElementById('" + id + "').click()"); };
  const manual = function (v) {
    return ev("(()=>{const m=document.getElementById('input-manual');m.value=" + JSON.stringify(v) + ";m.dispatchEvent(new Event('input',{bubbles:true}));document.getElementById('btn-apply-manual').click()})()");
  };
  const seek = function (k) { return ev("(()=>{const t=document.getElementById('input-timeline');t.value=" + k + ";t.dispatchEvent(new Event('input',{bubbles:true}))})()"); };
  const setSpeed = function (v) { return ev("(()=>{const s=document.getElementById('input-speed');s.value=" + v + ";s.dispatchEvent(new Event('input',{bubbles:true}))})()"); };
  const filter = function (id) { return ev("document.querySelector('#step-panel-filters input[value=\"" + id + "\"]').click()"); };
  const future = function () { return ev("document.getElementById('step-panel-show-future').click()"); };
  const nos = function (s) { return s.rows.map(function (r) { return r.no; }).join(','); };
  const inView = function () {
    return ev("(()=>{const v=document.getElementById('step-panel-viewport').getBoundingClientRect();const c=document.querySelector('#step-panel-rows .step-row.is-current');if(!c)return null;const r=c.getBoundingClientRect();return r.top>=v.top-1&&r.bottom<=v.bottom+1})()");
  };
  const BUBBLE5 = '5 1 4 2 8';
  const steps5 = await ev("AlgoSim.utils.collectSteps(AlgoSim.get('bubble-sort'),[5,1,4,2,8]).steps.map(s=>({type:s.type,msg:s.msg}))");

  B.logs.length = 0;
  await B.navigate('');
  await manual(BUBBLE5); await sleep(200);

  // 11, 12, 13
  let s = await S();
  check('11a', s.btnVis && s.exp === 'false' && s.keys === 'L' && !s.btnDis && !s.open && s.ah === 'true', 'nút mở: hiện=' + s.btnVis + ' exp=' + s.exp + ' keys=' + s.keys + ' panel aria-hidden=' + s.ah);
  await click('btn-step-panel-open'); await sleep(300);
  s = await S();
  const o1 = s.open && s.ah !== 'true' && s.exp === 'true';
  await click('btn-step-panel-open'); await sleep(300);
  const s2 = await S();
  check('12', o1 && !s2.open && s2.ah === 'true' && s2.exp === 'false', 'mở: open=' + s.open + ' aria-hidden=' + s.ah + ' exp=' + s.exp + '; bấm lại: open=' + s2.open + ' exp=' + s2.exp);
  await click('btn-step-panel-open'); await sleep(300);
  s = await S();
  const r0 = s.rows[0] || {};
  check('13', s.rows.length === 1 && r0.i === 0 && r0.cur && r0.sel === 'true' && r0.ac === 'step' && r0.no === '#0' && s.count === '(0 / 21)' && r0.msg === 'Trạng thái ban đầu, chưa áp dụng bước nào.',
    'rows=' + JSON.stringify(s.rows) + ' count=' + s.count);
  // 25: mở xong focus ở dòng neo
  check('25a', s.actIdx === '0', 'focus sau khi mở: activeElement=' + s.act + ' data-step-index=' + s.actIdx);

  // 14, 15 (panel đang mở, bước 0)
  await filter('compare'); await sleep(150);
  s = await S();
  check('15', s.emptyVis && !s.jumpVis && s.rows.length === 0 && s.ins.rowCount === 0, 'bước 0 + compare: empty=' + s.emptyVis + ' jump=' + s.jumpVis + ' rows=' + s.rows.length);
  await filter('all'); await seek(12); await sleep(200);
  s = await S();
  check('14a', nos(s) === Array.from({ length: 13 }, function (_, i) { return '#' + i; }).join(',') && s.rows[12].cur && s.count === '(12 / 21)', 'Tất cả k=12: ' + nos(s) + ' ' + s.count);
  await filter('compare'); await sleep(150); s = await S();
  const okC = nos(s) === '#2,#4,#6,#8,#11,#12' && s.rows[5].cur && s.rows.filter(function (r) { return r.cur; }).length === 1;
  await filter('write'); await sleep(150); const sw = await S();
  const okW = nos(sw) === '#3,#5,#7' && sw.rows.every(function (r) { return !r.cur && r.ac === null && r.sel === 'false'; });
  await future(); await sleep(150); const sf = await S();
  const okF = nos(sf) === '#3,#5,#7,#13' && sf.rows[3].fut && !sf.rows[0].fut && sf.ins.showFuture;
  check('14b', okC && okW && okF, 'compare=' + nos(s) + '; write=' + nos(sw) + '; +future=' + nos(sf) + ' (#13 fut=' + (sf.rows[3] && sf.rows[3].fut) + ')');
  // 17: thuộc tính dòng (Tất cả + future: mọi 22 dòng)
  await filter('all'); await sleep(150); s = await S();
  const bad17 = s.rows.filter(function (r, idx) {
    if (r.i === 0) return r.no !== '#0' || r.t !== '' || r.title !== r.msg;
    const st = steps5[r.i - 1];
    return r.no !== '#' + r.i || r.t !== st.type || r.dt !== st.type || r.msg !== st.msg || r.title !== st.msg || r.pos !== String(idx + 1) || r.size !== '22';
  });
  const tabs = s.rows.filter(function (r) { return r.tab === '0'; }).length;
  check('17', s.rows.length === 22 && bad17.length === 0, '22 dòng đối chiếu steps[m-1]; dòng sai: ' + JSON.stringify(bad17.slice(0, 2)));
  check('29', tabs === 1 && s.rows.every(function (r) { return r.pos && r.size === '22'; }), 'dòng tabindex=0: ' + tabs + '; posinset/setsize có đủ');
  await future(); // tắt lại

  // 16: bấm dòng khi đang phát. Bật future để thấy dòng #5 tương lai
  await seek(0); await future(); await sleep(150);
  await setSpeed(5); await click('btn-play'); await sleep(100);
  await ev("document.querySelector('#step-panel-rows .step-row[data-step-index=\"5\"]').click()"); await sleep(200);
  s = await S();
  check('16', !s.playing && s.cur === '5' && s.tl === '5' && s.explain === steps5[4].msg && s.open && s.ins.follow, 'sau bấm #5: playing=' + s.playing + ' cur=' + s.cur + ' tl=' + s.tl + ' explain khớp=' + (s.explain === steps5[4].msg) + ' open=' + s.open);
  await future(); await filter('all');

  // 27, 28: bàn phím trên dòng
  await future(); await seek(5); await sleep(150);
  await ev("document.querySelector('#step-panel-rows .step-row.is-current').focus()");
  await key('ArrowDown', 'ArrowDown'); await sleep(100);
  s = await S();
  const down = s.actIdx, t1 = s.cur;
  await key('ArrowUp', 'ArrowUp'); await key('ArrowUp', 'ArrowUp'); await sleep(100);
  s = await S();
  const up = s.actIdx, t2 = s.cur;
  await key('Enter', 'Enter', '\r'); await sleep(150);
  s = await S();
  check('27', down === '6' && up === '4' && t1 === '5' && t2 === '5' && s.cur === '4' && s.open, '↓ -> focus #' + down + ' (cur ' + t1 + '); ↑↑ -> #' + up + ' (cur ' + t2 + '); Enter -> cur=' + s.cur);
  await future();
  await ev("document.querySelector('#step-panel-rows .step-row.is-current').focus()");
  const scrollBefore = await ev('window.scrollY');
  await key(' ', 'Space', ' '); await sleep(300);
  const sp1 = await S();
  await key(' ', 'Space', ' '); await sleep(100);
  const sp2 = await S();
  await key('ArrowRight'); const sr = await S();
  await key('ArrowLeft'); const sl = await S();
  await key('r', 'KeyR', 'r'); const rr = await S();
  check('28', sp1.playing && !sp2.playing && Number(sp1.cur) >= 4 && (await ev('window.scrollY')) === scrollBefore && Number(sr.cur) === Number(sp2.cur) + 1 && Number(sl.cur) === Number(sp2.cur) && rr.cur === '0',
    'Space phát=' + sp1.playing + ' dừng=' + !sp2.playing + '; → ' + sp2.cur + '->' + sr.cur + '; ← ->' + sl.cur + '; R ->' + rr.cur + '; scrollY không đổi');

  // 25b, 26: Esc
  await seek(3); await sleep(100);
  await ev("document.querySelector('#step-panel-rows .step-row.is-current').focus()");
  await key('Escape', 'Escape'); await sleep(350);
  s = await S();
  check('25b', !s.open && s.act === 'btn-step-panel-open' && s.exp === 'false', 'Esc trong panel: open=' + s.open + ' focus=' + s.act);
  await key('l', 'KeyL', 'l'); await sleep(300); s = await S();
  const l1 = s.open; 
  await ev("document.getElementById('btn-play').focus()");
  await key('Escape', 'Escape'); await sleep(350); s = await S();
  check('26', l1 && !s.open && s.act === 'btn-play', 'L mở=' + l1 + '; Esc khi focus ở nút Phát: open=' + s.open + ' focus=' + s.act);
  // 24
  await key('l', 'KeyL', 'l'); await sleep(300); s = await S(); const l2 = s.open;
  await key('l', 'KeyL', 'l'); await sleep(300); s = await S(); const l3 = s.open;
  await ev("document.getElementById('input-manual').focus()");
  await key('l', 'KeyL', 'l'); await sleep(300); s = await S(); const l4 = s.open;
  await ev("document.activeElement.blur()");
  await ev("document.querySelectorAll('#algo-list input')[1].click()"); await sleep(300);
  await key('l', 'KeyL', 'l'); await sleep(300); s = await S(); const l5 = s.open;
  check('24', l2 && !l3 && !l4 && !l5, 'L mở=' + l2 + ', L đóng=' + !l3 + ', trong ô nhập tay mở=' + l4 + ', ở so sánh mở=' + l5);
  // 21
  await ev("document.querySelectorAll('#algo-list input')[1].click()"); await sleep(300);
  await click('btn-step-panel-open'); await sleep(250);
  await filter('write');
  await ev("document.querySelectorAll('#algo-list input')[1].click()"); await sleep(300);
  s = await S();
  const cmpClosed = !s.open && s.exp === 'false' && s.ah === 'true' && !s.btnVis;
  await ev("document.querySelectorAll('#algo-list input')[1].click()"); await sleep(300);
  await click('btn-step-panel-open'); await sleep(250);
  await click('btn-select-none'); await sleep(300);
  s = await S();
  check('21', cmpClosed && !s.open && s.exp === 'false', 'sang so sánh: đóng + nút ẩn=' + cmpClosed + '; bỏ chọn hết: open=' + s.open);
  await ev("(()=>{document.getElementById('btn-select-none').click();const b=document.querySelectorAll('#algo-list input');b[0].click();b[1].click()})()"); await sleep(200); // đúng Bubble + Quick (không chọn cả 6)
  await ev("document.querySelectorAll('#algo-list input')[1].click()"); await sleep(300); // còn Bubble
  await sleep(100); s = await S();
  check('11b', s.btnVis && s.exp === 'false' && !s.open, 'quay lại xem đơn: nút hiện=' + s.btnVis);

  // 20: đổi dữ liệu khi panel mở, giữ bộ lọc
  await click('btn-step-panel-open'); await sleep(250); await filter('compare'); await future(); await sleep(100);
  await manual('9 8 7 6 5 4 3'); await sleep(300); s = await S();
  const tot = s.tot;
  check('20', s.open && s.count === '(0 / ' + tot + ')' && s.ins.filterId === 'compare' && s.ins.showFuture && s.ins.follow && s.ins.rowCount > 0,
    'sau áp dụng nhập tay: open=' + s.open + ' count=' + s.count + ' filter=' + s.ins.filterId + ' showFuture=' + s.ins.showFuture + ' rows=' + s.ins.rowCount);
  await future(); await filter('all'); await click('btn-step-panel-open'); await sleep(250);
  return require('./panel-flow').run(B, check, { S, click, manual, seek, setSpeed, filter, future, nos, inView });
};
