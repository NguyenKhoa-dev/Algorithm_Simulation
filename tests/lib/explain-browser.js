'use strict';
/* Giao diện "Tìm hiểu thêm" (AC-9..AC-15) bằng Chrome headless: trạng thái đầu, bật/tắt bằng chuột/Enter, giữ trạng thái khi đổi
   thuật toán/nhóm/dữ liệu/so sánh, tải lại thì thu gọn, Space, 375px, dark/light, thuật toán không có explain, lỗi console.
   Gọi từ tests/browser-smoke.js nhóm explain. */
const V = require('./version');
const sleep = require('./cdp').sleep;

const FIRST = { sorting: 'bubble-sort', searching: 'binary-search', graph: 'bfs', pathfinding: 'dijkstra' };

module.exports.run = async function (B, check) {
  const ev = B.ev;
  const click = function (sel) { return ev('document.querySelector(' + JSON.stringify(sel) + ').click()'); };
  const errs = function () { return B.logs.filter(function (l) { return /error|exception/.test(l.type); }); };
  const tab = async function (id) { await click('#category-tabs [data-category-id="' + id + '"]'); await sleep(400); };
  const pick = async function (ids) { await click('#btn-select-none'); for (const id of ids) await click('#algo-list [data-algo-id="' + id + '"] input'); await sleep(350); };
  // Chọn đúng một thuật toán; nếu bị làm mờ vì công tắc "Có hướng" thì đảo công tắc rồi chọn
  const pickAny = async function (id) {
    if (await ev('document.querySelector(\'#algo-list [data-algo-id="' + id + '"] input\').disabled')) { await click('#input-opt-directed'); await sleep(350); }
    await pick([id]);
  };
  const theme = async function (t) { const isLight = await ev("document.documentElement.classList.contains('light')"); if ((t === 'light') !== isLight) { await click('#btn-theme'); await sleep(300); } };
  // Trạng thái khối: nút, vùng mở rộng, nội dung 5 phần
  const state = function () {
    return ev(`(()=>{const q=id=>document.getElementById(id);const t=q('info-more-toggle'),m=q('info-more');
      const lis=id=>[...q(id).children].map(x=>x.tagName+':'+x.textContent);
      return {btnHidden:t.hidden,btnVisible:t.offsetParent!==null,label:q('info-more-label').textContent,exp:t.getAttribute('aria-expanded'),hidden:m.hidden,shown:m.offsetParent!==null,
        idea:q('info-explain-idea').textContent,when:q('info-explain-when').textContent,steps:lis('info-explain-steps'),pros:lis('info-explain-pros'),cons:lis('info-explain-cons'),
        stepsTag:q('info-explain-steps').tagName,focus:document.activeElement&&document.activeElement.id,
        algo:(()=>{const i=document.querySelector('#algo-list input:checked');const r=i&&i.closest('[data-algo-id]');return r?r.dataset.algoId:null})()}})()`);
  };
  const expected = function (id) { return ev('JSON.parse(JSON.stringify(AlgoSim.get(' + JSON.stringify(id) + ').explain||null))'); };
  const same = function (s, e) {
    const li = function (tag, a) { return a.map(function (t) { return 'LI:' + t; }).join('|'); };
    return !!e && s.idea === e.idea && s.when === e.whenToUse && s.steps.join('|') === li('', e.steps) && s.pros.join('|') === li('', e.pros) && s.cons.join('|') === li('', e.cons);
  };

  // ---- AC-9, AC-15: tải trang ----
  B.logs.length = 0;
  await B.navigate('');
  const load = errs();
  const ver = await ev("document.getElementById('app-version').textContent");
  const infoLog = B.logs.filter(function (l) { return l.type === 'info' && new RegExp('Mô phỏng thuật toán v' + V.VERSION.replace(/\./g, '\\.')).test(l.text); }).length;
  check('EXPL-UI-version', ver === 'v' + V.VERSION && infoLog === 1 && (await ev('AlgoSim.VERSION')) === V.VERSION, 'badge=' + ver + '; console.info x' + infoLog + '; AlgoSim.VERSION=' + (await ev('AlgoSim.VERSION')));
  let s = await state();
  check('EXPL-AC9', load.length === 0 && s.btnVisible && !s.btnHidden && s.label === 'Tìm hiểu thêm' && s.exp === 'false' && s.hidden && !s.shown,
    'lỗi console khi tải=' + load.length + '; nút hiện=' + s.btnVisible + '; nhãn="' + s.label + '"; aria-expanded=' + s.exp + '; #info-more hidden=' + s.hidden + '; thuật toán=' + s.algo);
  const order = await ev("(()=>{const d=document.getElementById('info-description'),t=document.getElementById('info-more-toggle');return !!(d.compareDocumentPosition(t)&4)&&t.getAttribute('aria-controls')==='info-more'})()");
  check('EXPL-AC9-vi-tri', order, 'nút nằm sau #info-description, aria-controls=info-more');

  // ---- AC-10: bật/tắt bằng chuột và Enter ----
  await click('#info-more-toggle'); await sleep(250);
  s = await state();
  let e = await expected(s.algo);
  check('EXPL-AC10-mo', s.shown && !s.hidden && s.exp === 'true' && s.label === 'Thu gọn' && s.stepsTag === 'OL' && same(s, e) && s.steps.length === e.steps.length,
    'thuật toán=' + s.algo + '; hiện=' + s.shown + '; nhãn="' + s.label + '"; aria-expanded=' + s.exp + '; nội dung khớp explain=' + same(s, e) + '; danh sách bước là <ol> x' + s.steps.length);
  const secs = await ev("[...document.querySelectorAll('#info-more h4')].map(h=>h.textContent).join('|')");
  check('EXPL-AC10-5-muc', secs === 'Ý tưởng|Cách chạy|Điểm mạnh|Điểm yếu|Khi nào nên dùng', 'tiêu đề: ' + secs);
  await ev("document.getElementById('info-more-toggle').focus()");
  check('EXPL-AC10-focus', (await state()).focus === 'info-more-toggle', 'focus sau khi bấm bằng chuột/gọi focus: ' + (await state()).focus);
  await click('#info-more-toggle'); await sleep(250);
  s = await state();
  check('EXPL-AC10-dong', s.hidden && !s.shown && s.exp === 'false' && s.label === 'Tìm hiểu thêm' && s.focus === 'info-more-toggle', 'sau bấm lại: hidden=' + s.hidden + '; nhãn="' + s.label + '"; focus=' + s.focus);
  await ev("document.getElementById('info-more-toggle').focus()");
  await B.key('Enter', 'Enter', '\r'); await sleep(250);
  s = await state();
  check('EXPL-AC10-enter', s.shown && s.exp === 'true' && s.label === 'Thu gọn' && s.focus === 'info-more-toggle', 'Enter thật: hiện=' + s.shown + '; aria-expanded=' + s.exp + '; focus=' + s.focus);

  // ---- AC-13: Space theo quy ước toàn cục (Phát/Tạm dừng), không bật/tắt vùng ----
  const playLabel = function () { return ev("document.getElementById('btn-play').getAttribute('aria-label')"); };
  const before = await playLabel();
  await B.key(' ', 'Space', ' '); await sleep(300);
  const afterSpace = await playLabel(), sp = await state();
  await B.key(' ', 'Space', ' '); await sleep(300);
  const afterSpace2 = await playLabel(), sp2 = await state();
  check('EXPL-AC13-space', /Phát/.test(before) && /Tạm dừng/.test(afterSpace) && /Phát/.test(afterSpace2) && sp.exp === 'true' && sp2.exp === 'true' && sp.shown && sp2.shown,
    'nhãn nút phát: "' + before + '" -> "' + afterSpace + '" -> "' + afterSpace2 + '"; vùng vẫn mở (aria-expanded ' + sp.exp + ',' + sp2.exp + ')');

  // ---- AC-11: giữ trạng thái khi đổi thuật toán / nhóm / dữ liệu / so sánh ----
  const rows = [];
  let allOk = true;
  for (const c of Object.keys(FIRST)) {
    await tab(c);
    const ids = await ev("[...document.querySelectorAll('#algo-list [data-algo-id]')].map(e=>e.dataset.algoId)");
    for (const id of ids) {
      await pickAny(id);
      const st = await state(), ex = await expected(id);
      const ok = st.algo === id && st.shown && st.exp === 'true' && same(st, ex);
      if (!ok) { allOk = false; rows.push(id + ': shown=' + st.shown + ' khớp=' + same(st, ex)); }
    }
    rows.push(c + ':' + ids.length);
  }
  check('EXPL-AC11-doi-thuat-toan', allOk, 'đang mở -> chọn lần lượt mọi thuật toán của 4 nhóm: vẫn mở, nội dung đúng thuật toán, không sót <li> cũ (' + rows.join(', ') + ')');
  await tab('sorting'); await pick(['merge-sort']);
  await click('#btn-generate'); await sleep(400);
  s = await state();
  check('EXPL-AC11-doi-du-lieu', s.shown && s.exp === 'true', 'sau "Tạo dữ liệu mới": hiện=' + s.shown);
  await click('#btn-select-all'); await sleep(300);
  await click('#view-mode-compare'); await sleep(500);
  const inCompare = await ev("(()=>{const v=document.getElementById('single-view');return v?(v.offsetParent===null||getComputedStyle(v).display==='none'):null})()");
  const cmpVisible = await ev("document.getElementById('info-more').offsetParent!==null");
  await click('#view-mode-single'); await sleep(500);
  await pick(['bubble-sort']);
  s = await state();
  check('EXPL-AC11-so-sanh', inCompare === true && cmpVisible === false && s.shown && s.exp === 'true' && same(s, await expected('bubble-sort')),
    'ở xem so sánh: #single-view ẩn=' + inCompare + ', #info-more hiện=' + cmpVisible + '; quay về xem đơn: hiện=' + s.shown + ', nội dung bubble khớp=' + same(s, await expected('bubble-sort')));
  // Thu gọn rồi đổi thuật toán/nhóm: vẫn thu gọn
  await click('#info-more-toggle'); await sleep(200);
  await tab('graph'); await pick(['dfs']);
  s = await state();
  check('EXPL-AC11-giu-thu-gon', s.hidden && s.exp === 'false' && s.label === 'Tìm hiểu thêm' && !s.btnHidden, 'thu gọn rồi đổi nhóm/thuật toán: hidden=' + s.hidden + '; nút vẫn hiện=' + !s.btnHidden);
  await click('#info-more-toggle'); await sleep(200);
  await B.navigate('');
  s = await state();
  check('EXPL-AC11-tai-lai', s.hidden && s.exp === 'false' && s.label === 'Tìm hiểu thêm', 'đang mở rồi tải lại trang: hidden=' + s.hidden + '; aria-expanded=' + s.exp);

  // ---- Ca biên: thuật toán không có explain (đăng ký thuật toán thử khi chạy) ----
  await ev("(()=>{const b=AlgoSim.get('binary-search');AlgoSim.register(Object.assign({},b,{id:'zz-no-explain',name:'ZZ không explain',explain:undefined}))})()");
  await tab('graph'); await tab('searching');
  await click('#info-more-toggle'); await sleep(200);
  const hasZz = await ev("!!document.querySelector('#algo-list [data-algo-id=\"zz-no-explain\"]')");
  await pick(['zz-no-explain']);
  s = await state();
  check('EXPL-AC8-khong-explain-UI', hasZz && s.btnHidden && !s.btnVisible && s.hidden && s.idea === '' && s.steps.length === 0 && s.pros.length === 0 && s.cons.length === 0 && s.when === '',
    'thuật toán thử hiện trong danh sách=' + hasZz + '; nút ẩn=' + s.btnHidden + '; vùng ẩn=' + s.hidden + '; nội dung cũ đã xóa=' + (s.idea === '' && s.steps.length === 0));
  await pick(['binary-search']);
  s = await state();
  check('EXPL-AC11-khoi-phuc-sau-khong-explain', s.shown && s.exp === 'true' && !s.btnHidden && same(s, await expected('binary-search')), 'đang mở -> chọn thuật toán không explain -> chọn lại binary: vẫn mở, hiện lại nội dung (hiện=' + s.shown + ')');

  // ---- AC-14: 375px, dark và light ----
  const overflow = async function () {
    return ev(`(()=>{const d=document.documentElement,m=document.getElementById('info-more');return {page:d.scrollWidth-d.clientWidth,box:m.scrollWidth-m.clientWidth,
      right:m.getBoundingClientRect().right-d.clientWidth,cols:getComputedStyle(document.querySelector('.explain-pc')).gridTemplateColumns.split(' ').length}})()`);
  };
  const contrast = function () {
    return ev(`(()=>{const lum=c=>{const m=c.match(/[\\d.]+/g).map(Number);const f=v=>{v/=255;return v<=0.03928?v/12.92:Math.pow((v+0.055)/1.055,2.4)};return 0.2126*f(m[0])+0.7152*f(m[1])+0.0722*f(m[2])};
      const bgOf=el=>{while(el){const b=getComputedStyle(el).backgroundColor;const m=b.match(/[\\d.]+/g);if(m&&(m.length<4||Number(m[3])>0.99))return b;el=el.parentElement}return 'rgb(255,255,255)'};
      const ratio=(a,b)=>{const x=lum(a),y=lum(b);return (Math.max(x,y)+0.05)/(Math.min(x,y)+0.05)};
      const pick=(sel)=>{const el=document.querySelector(sel);return +ratio(getComputedStyle(el).color,bgOf(el)).toFixed(2)};
      return {idea:pick('#info-explain-idea'),h4:pick('#info-more h4'),step:pick('#info-explain-steps li'),pro:pick('#info-explain-pros li'),con:pick('#info-explain-cons li'),toggle:pick('#info-more-toggle'),
        plus:+ratio(getComputedStyle(document.querySelector('#info-explain-pros li'),'::before').color,bgOf(document.getElementById('info-more'))).toFixed(2),
        minus:+ratio(getComputedStyle(document.querySelector('#info-explain-cons li'),'::before').color,bgOf(document.getElementById('info-more'))).toFixed(2)}})()`);
  };
  for (const t of ['dark', 'light']) {
    await theme(t);
    await B.send('Emulation.setDeviceMetricsOverride', { width: 375, height: 800, deviceScaleFactor: 2, mobile: true }); await sleep(500);
    const over = [];
    for (const c of Object.keys(FIRST)) {
      await tab(c);
      const ids = await ev("[...document.querySelectorAll('#algo-list [data-algo-id]')].map(e=>e.dataset.algoId).filter(i=>i!=='zz-no-explain')");
      for (const id of ids) {
        await pickAny(id);
        const o = await overflow();
        if ((await state()).algo !== id) over.push(id + ' không chọn được');
        if (o.page > 0 || o.box > 0 || o.right > 0) over.push(id + ' ' + JSON.stringify(o));
      }
    }
    await B.send('Emulation.clearDeviceMetricsOverride'); await sleep(400);
    await theme(t);
    await tab('sorting'); await pick(['merge-sort']);
    const cr = await contrast(), cols = (await overflow()).cols;
    const minC = Math.min(cr.idea, cr.h4, cr.step, cr.pro, cr.con, cr.toggle);
    check('EXPL-AC14-375-' + t, over.length === 0, '30 thuật toán ở 375px (' + t + ') mở rộng: tràn ngang ở ' + (over.slice(0, 3).join(' | ') || 'không có'));
    check('EXPL-AC14-tuong-phan-' + t, minC >= 4.5 && cr.plus >= 3 && cr.minus >= 3, t + ': tỉ lệ tương phản chữ=' + JSON.stringify(cr) + '; hai cột ở desktop=' + cols);
  }
  // 375px: hai cột điểm mạnh/yếu xếp một cột
  await B.send('Emulation.setDeviceMetricsOverride', { width: 375, height: 800, deviceScaleFactor: 1, mobile: true }); await sleep(400);
  const c375 = (await overflow()).cols;
  await B.send('Emulation.clearDeviceMetricsOverride'); await sleep(300);
  check('EXPL-AC14-bo-cuc', c375 === 1, 'ở 375px điểm mạnh/điểm yếu xếp ' + c375 + ' cột (kỳ vọng 1)');

  // ---- AC-15: không lỗi console toàn phiên ----
  const all = errs();
  check('EXPL-AC15-console', all.length === 0, 'lỗi/exception trong toàn bộ thao tác nhóm explain: ' + all.length + ' ' + JSON.stringify(all.slice(0, 3)));
};
