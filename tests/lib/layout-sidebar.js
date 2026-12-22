'use strict';
/* Kiểm thử bố cục sidebar: mục cuối không bị thanh điều khiển che (B1-B5), chạy bằng nhóm --only=layout. */
const sleep = require('./cdp').sleep;

// Cuộn vùng cuộn tới cuối rồi đo mục cuối của danh sách thuật toán
const MEASURE = `(()=>{const sb=document.getElementById('sidebar');sb.scrollTop=sb.scrollHeight;
  const last=document.getElementById('algo-list').lastElementChild;const r=last.getBoundingClientRect();
  const bar=document.getElementById('control-bar').getBoundingClientRect();
  const hit=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);
  return {name:last.textContent.trim().slice(0,24),bottom:Math.round(r.bottom),top:Math.round(r.top),barTop:Math.round(bar.top),gap:Math.round(bar.top-r.bottom),
    inView:r.top>=0&&r.bottom<=innerHeight,hitOk:!!hit&&(last===hit||last.contains(hit)),sw:document.documentElement.scrollWidth,iw:innerWidth,sbSw:sb.scrollWidth,sbCw:sb.clientWidth,
    pad:getComputedStyle(sb).paddingBottom,items:document.getElementById('algo-list').children.length}})()`;

module.exports.run = async function (B, check) {
  const ev = B.ev;
  const view = async function (w, h, mobile) {
    await B.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: !!mobile });
    await sleep(500);
  };
  const open = async function (on) {
    await ev("document.getElementById('" + (on ? 'btn-sidebar-open' : 'btn-sidebar-close') + "').click()");
    await sleep(450);
  };
  B.logs.length = 0;
  await B.navigate('');
  const out = {};
  // B1: desktop, mục cuối cách đỉnh thanh điều khiển >= 16px
  for (const w of [1280, 1024]) {
    await view(w, 700, false);
    out['d' + w] = await ev(MEASURE);
  }
  // Chứng minh test bắt được lỗi cũ: gỡ padding-bottom của rule #sidebar (giả lập p-4 cũ = 1rem)
  await view(1280, 700, false);
  await ev("(()=>{const s=document.createElement('style');s.id='qa-old';s.textContent='#sidebar{padding-bottom:1rem !important}';document.head.appendChild(s)})()");
  await sleep(200);
  const old = await ev(MEASURE);
  await ev("document.getElementById('qa-old').remove()");
  check('B1', ['d1280', 'd1024'].every(function (k) { return out[k].items >= 10 && out[k].inView && out[k].gap >= 16; }),
    'desktop: ' + JSON.stringify({ d1280: out.d1280, d1024: out.d1024 }));
  check('B1-old', old.gap < 16, 'giả lập bản cũ (padding-bottom 1rem) ở 1280px: gap=' + old.gap + 'px (<16 nghĩa là test bắt được lỗi); ' + JSON.stringify(old));

  // B2 + B5: mobile/tablet, mở drawer, mục cuối hiện trọn và không bị che
  const dr = {};
  for (const w of [768, 375]) {
    await view(w, w === 375 ? 700 : 900, true);
    await open(true);
    dr['m' + w] = await ev(MEASURE);
    dr['m' + w].open = await ev("document.getElementById('sidebar').classList.contains('is-open')");
    dr['m' + w].exp = await ev("document.getElementById('btn-sidebar-open').getAttribute('aria-expanded')");
    await open(false);
    dr['m' + w].closedAfterX = await ev("!document.getElementById('sidebar').classList.contains('is-open')");
    await open(true);
    await ev("document.getElementById('sidebar-backdrop').click()");
    await sleep(450);
    dr['m' + w].closedAfterBackdrop = await ev("!document.getElementById('sidebar').classList.contains('is-open')");
  }
  check('B2', ['m768', 'm375'].every(function (k) { return dr[k].items >= 10 && dr[k].inView && dr[k].hitOk; }), 'drawer: ' + JSON.stringify(dr));
  check('B5', ['m768', 'm375'].every(function (k) { return dr[k].open && dr[k].exp === 'true' && dr[k].closedAfterX && dr[k].closedAfterBackdrop; }),
    'mở bằng nút, đóng bằng X và backdrop: ' + JSON.stringify(dr));

  // B3: không cuộn ngang ở 4 bề rộng (trang và sidebar)
  const hs = {};
  for (const w of [1280, 1024, 768, 375]) {
    await view(w, 700, w < 1024);
    if (w < 1024) await open(true);
    hs[w] = await ev(MEASURE);
    if (w < 1024) await open(false);
  }
  check('B3', Object.keys(hs).every(function (w) { return hs[w].sw <= hs[w].iw + 1 && hs[w].sbSw <= hs[w].sbCw + 1; }),
    JSON.stringify(Object.keys(hs).map(function (w) { return w + ':page ' + hs[w].sw + '/' + hs[w].iw + ', sidebar ' + hs[w].sbSw + '/' + hs[w].sbCw; })));

  // B4: padding-bottom của #main-area = 7.5rem = 120px (rem gốc 16px)
  await view(1280, 700, false);
  const b4 = await ev("({main:getComputedStyle(document.getElementById('main-area')).paddingBottom,root:getComputedStyle(document.documentElement).fontSize})");
  check('B4', b4.main === '120px' && b4.root === '16px', JSON.stringify(b4));

  await B.send('Emulation.clearDeviceMetricsOverride');
  const errs = B.logs.filter(function (l) { return /error|exception/.test(l.type); });
  check('layout-console', errs.length === 0, 'error/exception=' + errs.length + ' ' + JSON.stringify(errs));
};
