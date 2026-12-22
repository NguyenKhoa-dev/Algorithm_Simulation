'use strict';
/* Panel v0.2.0: theo dõi khi phát (18, 19), responsive (22, 23, 30), hiệu năng N = 40.200 (31-35), console. */
const cdp = require('./cdp');
const sleep = cdp.sleep;

const range = function (a, b) { const r = []; for (let i = a; i >= b; i--) r.push(i); return r; };

module.exports.run = async function (B, check, h) {
  const ev = B.ev, key = B.key, send = B.send;
  const S = h.S;
  const maxRows = function (s) { return Math.ceil(s.ch / s.rh) + 17; };
  const dom = function () {
    return ev("(()=>{const v=document.getElementById('step-panel-viewport');const i=AlgoSim.ui.stepPanel.inspect();return {n:document.querySelectorAll('#step-panel-rows .step-row').length,ch:v.clientHeight,rh:i.rowHeight,rowCount:i.rowCount,top:v.scrollTop,sh:v.scrollHeight,last:[...document.querySelectorAll('#step-panel-rows .step-row')].pop()?.dataset.stepIndex}})()");
  };

  // ---- 18, 19: đang phát 40 số đảo ngược (khoảng 800 bước), tốc độ 50 ----
  await h.manual(range(40, 1).join(' ')); await sleep(300);
  await h.click('btn-step-panel-open'); await sleep(250);
  await h.setSpeed(50); await h.click('btn-play');
  const samples = [];
  for (let i = 0; i < 5; i++) {
    await sleep(350);
    const s = await S();
    const cur = s.rows.filter(function (r) { return r.cur; }).map(function (r) { return r.i; });
    samples.push({ cur: s.cur, count: s.count, curRow: cur.join(','), inView: await h.inView(), follow: s.ins.follow, jump: s.jumpVis });
  }
  check('18', samples.every(function (x) { return x.curRow === x.cur && x.count.indexOf('(' + Number(x.cur).toLocaleString('vi-VN')) === 0; }), JSON.stringify(samples[3]) + ' (5 mẫu, dòng hiện tại và số đếm theo kịp)');
  check('19a', samples.every(function (x) { return x.inView === true && x.follow && !x.jump; }) && Number(samples[4].cur) > 40, 'dòng neo luôn trong khung nhìn khi phát: ' + JSON.stringify(samples.map(function (x) { return [x.cur, x.inView, x.follow]; })));
  await ev("document.getElementById('step-panel-viewport').scrollTop=0"); await sleep(200);
  let s = await S();
  const lostFollow = !s.ins.follow && s.jumpVis && s.playing;
  const pos1 = (await dom()).top;
  await sleep(500);
  const pos2 = (await dom()).top;
  await h.click('btn-step-panel-jump'); await sleep(250);
  s = await S();
  check('19b', lostFollow && pos1 === 0 && pos2 === 0 && s.ins.follow && (await h.inView()) === true && !s.jumpVis, 'cuộn lên: follow=false jump hiện=' + lostFollow + ', scrollTop không bị kéo (' + pos1 + '->' + pos2 + '); bấm Về bước hiện tại: follow=' + s.ins.follow);
  // tạm dừng, cuộn lên: nút vẫn hiện (điểm lệch đã chấp nhận)
  await h.click('btn-play'); await ev("document.getElementById('step-panel-viewport').scrollTop=0"); await sleep(200);
  s = await S();
  const pausedJump = s.jumpVis && !s.playing;
  // cuộn lại đúng chỗ neo bằng tay: follow true, nút ẩn
  await ev("(()=>{const v=document.getElementById('step-panel-viewport');const i=AlgoSim.ui.stepPanel.inspect();v.scrollTop=i.anchorRow*i.rowHeight-100})()"); await sleep(200);
  const s3 = await S();
  check('19c', pausedJump && s3.ins.follow && !s3.jumpVis, 'tạm dừng + cuộn lên: nút hiện=' + pausedJump + '; cuộn lại chỗ neo: follow=' + s3.ins.follow + ' nút hiện=' + s3.jumpVis);
  // 30: cuộn chuột làm dòng đang focus rời cửa sổ vẽ
  await ev("document.querySelector('#step-panel-rows .step-row.is-current').focus()");
  await ev("document.getElementById('step-panel-viewport').scrollTop=0"); await sleep(250);
  s = await S();
  const keptFocus = s.act !== 'BODY' && s.act !== null;
  await key('ArrowDown', 'ArrowDown'); await sleep(150);
  const s4 = await S();
  check('30', keptFocus && s4.act !== 'BODY' && s4.actIdx !== null, 'sau khi cuộn: focus=' + s.act + '/' + s.actIdx + '; ↓ tiếp tục được: focus=' + s4.act + '/' + s4.actIdx + ' (không về body)');
  await h.click('btn-reset'); await sleep(100);

  // ---- 23: desktop không che canvas ----
  const d = await ev("(()=>{const p=document.getElementById('step-panel').getBoundingClientRect();const c=document.getElementById('single-canvas');const r=c.getBoundingClientRect();const b=document.getElementById('btn-play').getBoundingClientRect();const el=document.elementFromPoint(b.x+b.width/2,b.y+b.height/2);return {panelL:Math.round(p.left),canvasR:Math.round(r.right),cw:c.width,cssW:c.clientWidth,dpr:devicePixelRatio,playHit:!!el&&(el.id==='btn-play'||!!el.closest('#btn-play')),sw:document.documentElement.scrollWidth,iw:innerWidth}})()");
  check('23', d.canvasR <= d.panelL + 1 && d.cw === Math.round(d.cssW * d.dpr) && d.playHit && d.sw <= d.iw + 1, 'canvas.right=' + d.canvasR + ' <= panel.left=' + d.panelL + '; canvas khớp dpr=' + (d.cw === Math.round(d.cssW * d.dpr)) + '; nút Phát bấm được=' + d.playHit);

  // ---- 22: 375px ----
  await send('Emulation.setDeviceMetricsOverride', { width: 375, height: 800, deviceScaleFactor: 2, mobile: false }); await sleep(500);
  const m = await ev("(()=>{const p=document.getElementById('step-panel');const r=p.getBoundingClientRect();return {l:r.left,w:r.width,h:r.height,iw:document.documentElement.clientWidth,ih:document.documentElement.clientHeight,rw:innerWidth,modal:p.getAttribute('aria-modal'),sw:document.documentElement.scrollWidth,psw:p.scrollWidth,pcw:p.clientWidth,open:p.classList.contains('is-open')}})()");
  const inside = [];
  for (let i = 0; i < 14; i++) { await key('Tab', 'Tab'); inside.push(await ev("document.getElementById('step-panel').contains(document.activeElement)")); }
  for (let i = 0; i < 14; i++) { await key('Tab', 'Tab', undefined, 8); inside.push(await ev("document.getElementById('step-panel').contains(document.activeElement)")); }
  check('22', m.open && Math.round(m.w) === m.iw && Math.round(m.h) === m.ih && m.l === 0 && m.modal === 'true' && m.psw <= m.pcw + 1 && inside.every(Boolean),
    '375px: panel ' + Math.round(m.w) + 'x' + Math.round(m.h) + ' / vùng hiển thị (trừ thanh cuộn) ' + m.iw + 'x' + m.ih + '; aria-modal=' + m.modal + '; cuộn ngang panel=' + m.psw + '/' + m.pcw + '; Tab/Shift+Tab 28 lần luôn trong panel=' + inside.every(Boolean));
  check('22d', m.sw <= m.rw + 1, 'xem đơn ở 375px (không mô phỏng mobile): documentElement.scrollWidth=' + m.sw + ' innerWidth=' + m.rw + ' (tràn ngang do mã giả white-space:pre trong views.css, có từ bản trước, không do step-panel)');
  await h.click('btn-step-panel-close'); await sleep(350);
  s = await S();
  check('22b', !s.open && s.act === 'btn-step-panel-open', 'nút X đóng ở mobile: open=' + s.open + ' focus=' + s.act);
  await send('Emulation.clearDeviceMetricsOverride'); await sleep(400);
  // đổi ngưỡng 768 khi đang mở
  await h.click('btn-step-panel-open'); await sleep(250);
  const am1 = (await S()).modal;
  await send('Emulation.setDeviceMetricsOverride', { width: 700, height: 700, deviceScaleFactor: 1, mobile: false }); await sleep(400);
  const am2 = (await S()).modal;
  await send('Emulation.clearDeviceMetricsOverride'); await sleep(400);
  const am3 = (await S()).modal;
  check('22c', am1 === 'false' && am2 === 'true' && am3 === 'false', 'aria-modal khi mở: 1280px=' + am1 + ' -> 700px=' + am2 + ' -> 1280px=' + am3);
  await h.click('btn-step-panel-close'); await sleep(300);

  await perf(B, check, h, dom, maxRows);
};

async function perf(B, check, h, dom, maxRows) {
  const ev = B.ev, S = h.S;
  await h.manual(range(200, 1).join(' ')); await sleep(800);
  let s = await S();
  check('perf-N', s.tot === '40.200', 'step-total=' + s.tot);
  await ev("window.__lt=[];window.__ltObs=new PerformanceObserver(l=>l.getEntries().forEach(e=>window.__lt.push(Math.round(e.duration))));window.__ltObs.observe({entryTypes:['longtask']})");
  const tOpen = await ev("(()=>{const t=performance.now();document.getElementById('btn-step-panel-open').click();return performance.now()-t})()");
  await sleep(300);
  let d = await dom();
  check('31', tOpen < 50, 'mở panel (đồng bộ, N=40.200): ' + tOpen.toFixed(1) + ' ms');
  const n1 = d.n;
  const tFilter = await ev("(()=>{const t=performance.now();document.querySelector('#step-panel-filters input[value=compare]').click();return performance.now()-t})()");
  await sleep(200);
  const tFilter2 = await ev("(()=>{document.querySelector('#step-panel-filters input[value=all]').click();const t=performance.now();document.querySelector('#step-panel-filters input[value=compare]').click();return performance.now()-t})()");
  check('32', tFilter < 50, 'lọc compare lần đầu: ' + tFilter.toFixed(1) + ' ms; lần sau (đệm): ' + tFilter2.toFixed(1) + ' ms');
  await h.filter('all'); await sleep(150);
  const lim = maxRows({ ch: d.ch, rh: d.rh });
  await h.seek(40200); await sleep(300); d = await dom(); const n2 = d.n;
  await ev("document.getElementById('step-panel-viewport').scrollTop=0"); await sleep(200); d = await dom(); const n3 = d.n;
  const tFuture = await ev("(()=>{const t=performance.now();document.getElementById('step-panel-show-future').click();return performance.now()-t})()");
  await sleep(300); d = await dom(); const n4 = d.n;
  await ev("document.getElementById('step-panel-viewport').scrollTop=document.getElementById('step-panel-viewport').scrollHeight"); await sleep(300);
  d = await dom(); const n5 = d.n;
  check('33', [n1, n2, n3, n4, n5].every(function (n) { return n <= lim; }) && n1 > 0, 'số .step-row: mở=' + n1 + ', k=N=' + n2 + ', cuộn đầu=' + n3 + ', bật future=' + n4 + ', cuộn đáy=' + n5 + '; giới hạn=' + lim + ' (clientHeight=' + d.ch + ', h=' + d.rh + '); bật future: ' + tFuture.toFixed(1) + ' ms');
  await h.seek(0); await sleep(300);
  await ev("document.getElementById('step-panel-viewport').scrollTop=document.getElementById('step-panel-viewport').scrollHeight"); await sleep(300);
  d = await dom();
  check('34', d.rowCount === 40201 && d.last === '40200', 'future bật, cuộn đáy: số dòng=' + d.rowCount + ', dòng cuối vẽ=#' + d.last + ', scrollHeight=' + d.sh);
  // 35: phát tốc độ 200 trong 3 giây với future bật
  await h.seek(0); await sleep(200);
  if (!(await S()).ins.follow) await h.click('btn-step-panel-jump'); // người dùng đã cuộn xuống đáy => follow=false (đúng spec), bấm Về bước hiện tại
  await h.setSpeed(200); await ev('window.__lt.length=0'); await h.click('btn-play');
  const mark = await ev('performance.now()');
  const durs = [];
  for (let i = 0; i < 6; i++) { await sleep(500); durs.push((await dom()).n); }
  const s2 = await S();
  await h.click('btn-play');
  const lt = await ev('window.__lt.slice()');
  const maxLt = lt.reduce(function (a, b) { return Math.max(a, b); }, 0);
  check('35', lt.filter(function (x) { return x > 50; }).length === 0 && s2.cur !== '0' && s2.ins.follow, 'phát 3 s tốc độ 200 (future bật, panel mở): longtask>50ms=' + lt.filter(function (x) { return x > 50; }).length + ' (mọi longtask: ' + JSON.stringify(lt) + '); bước=' + s2.cur + '; số dòng DOM tối đa=' + Math.max.apply(null, durs) + ' (mốc ' + mark.toFixed(0) + ')');
  // đo thêm: thời gian một lần update trong lúc phát (tick) bằng cách gọi seek từ clock
  const tTick = await ev("(()=>{const out=[];for(let i=0;i<20;i++){const t=performance.now();const tl=document.getElementById('input-timeline');tl.value=1000+i*37;tl.dispatchEvent(new Event('input',{bubbles:true}));out.push(performance.now()-t)}return Math.max(...out)})()");
  check('perf-tick', tTick < 20, 'seek đồng bộ lớn nhất trong 20 lần (cả cập nhật panel): ' + tTick.toFixed(1) + ' ms');
  await h.click('btn-step-panel-close'); await sleep(200);
  const errs = B.logs.filter(function (l) { return /error|exception/.test(l.type); });
  check('console-v2', errs.length === 0, 'sau toàn bộ luồng panel: error/exception=' + errs.length + ' ' + JSON.stringify(errs));
  // 44: dòng info phiên bản đã kiểm ở trên; kiểm lần nữa trên trang mới
  const info = B.logs.filter(function (l) { return l.type === 'info'; });
  check('44b', info.filter(function (l) { return /Mô phỏng thuật toán v/.test(l.text); }).length === 1, 'dòng info phiên bản trên trang mới: ' + JSON.stringify(info.map(function (l) { return l.text; })));
}
